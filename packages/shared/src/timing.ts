// How well a take sits on the click, worked out from one recording of the room.
//
// The click is a very high tick (CLICK_HZ) and guitar notes are looked for well
// below it, so the two never get confused. The microphone hears both, which
// also measures the device's audio delay: the count-in clicks show up in the
// recording late by exactly that much, and so do the notes.

import { detectPitch } from "./pitch";

export const COUNT_IN = 4;
export const CLICK_HZ = 6000;
/** Length of a click. It swells and fades smoothly: an abrupt one would leak into the guitar's range and pass for a note. */
export const CLICK_SEC = 0.014;
export const clickShape = (n: number) => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
/** Closer to the beat than this counts as on time. */
export const TIGHT_MS = 30;

interface Coef { b0: number; b1: number; b2: number; a1: number; a2: number }

/** Butterworth-style second-order section (RBJ cookbook). */
function section(type: "low" | "high", hz: number, sr: number): Coef {
  const w = (2 * Math.PI * hz) / sr, cos = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al;
  const k = type === "low" ? 1 - cos : 1 + cos;
  return { b0: k / 2 / a0, b1: ((type === "low" ? k : -k)) / a0, b2: k / 2 / a0, a1: (-2 * cos) / a0, a2: (1 - al) / a0 };
}
function filter(x: Float32Array, type: "low" | "high", hz: number, sr: number, times: number): Float32Array {
  const c = section(type, hz, sr);
  let y = x;
  for (let k = 0; k < times; k++) {
    const out = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const v = c.b0 * y[i] + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
      x2 = x1; x1 = y[i]; y2 = y1; y1 = v; out[i] = v;
    }
    y = out;
  }
  return y;
}

const HOP_SEC = 0.002;
/** A pluck takes this much longer than a click to be noticed (measured on recorded guitar notes). */
const BIAS = 0.005;

/** Loudness in dB every 2 ms, over the `win` seconds that follow. */
function loudness(x: Float32Array, sr: number, win: number): Float32Array {
  // `hop` isn't a whole number of samples at 44.1 kHz; rounding it once would make the time creep
  const hop = HOP_SEC * sr, w = Math.round(win * sr), n = Math.max(0, Math.floor((x.length - w) / hop));
  const sum = new Float64Array(x.length + 1);
  for (let i = 0; i < x.length; i++) sum[i + 1] = sum[i] + x[i] * x[i];
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.floor(i * hop);
    out[i] = 10 * Math.log10((sum[k + w] - sum[k]) / w + 1e-12);
  }
  return out;
}

/** Moments (seconds) where the sound jumps up: a pick attack, or a click in the high band. */
function attacks(db: Float32Array, win: number, minGap: number, rise: number, floor: number): number[] {
  const back = Math.round(0.02 / HOP_SEC), jump = new Float32Array(db.length);
  for (let i = back; i < db.length; i++) {
    let low = Infinity;
    for (let j = i - back; j < i; j++) low = Math.min(low, db[j]);
    jump[i] = db[i] > floor ? db[i] - Math.max(low, floor - 10) : 0;
  }
  const out: { t: number; v: number }[] = [], gap = Math.round(minGap / HOP_SEC);
  for (let i = 1; i < jump.length - 1; i++) {
    if (jump[i] < rise || jump[i] < jump[i - 1] || jump[i] <= jump[i + 1]) continue;
    // the attack starts where the window first catches it: halfway up the rise, plus the window's length
    let low = Infinity, k = i;
    for (let j = Math.max(0, i - back); j < i; j++) low = Math.min(low, db[j]);
    const half = (Math.max(low, floor - 10) + db[i]) / 2;
    while (k > 0 && db[k - 1] > half) k--;
    const e = { t: k * HOP_SEC + win * 0.9, v: jump[i] }, last = out[out.length - 1];
    if (last && e.t - last.t < gap * HOP_SEC) { if (e.v > last.v * 1.5) out[out.length - 1] = e; }
    else out.push(e);
  }
  return out.map((e) => e.t);
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; };
const percentile = (v: Float32Array, p: number) => { const s = Float32Array.from(v).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -120; };

/** How strongly the click's own tone sounds, with the click's own shape, around each moment `at` (its middle, in seconds). */
function clickLikeness(x: Float32Array, sr: number, at: number[]): number[] {
  const n = Math.round(CLICK_SEC * sr), shape = clickShape(n), w = (2 * Math.PI * CLICK_HZ) / sr;
  const c = shape.map((v, i) => v * Math.cos(w * i)), q = shape.map((v, i) => v * Math.sin(w * i));
  return at.map((t) => {
    const s = Math.round(t * sr - n / 2);
    let re = 0, im = 0;
    for (let i = Math.max(0, -s); i < n && s + i < x.length; i++) { re += x[s + i] * c[i]; im += x[s + i] * q[i]; }
    return Math.hypot(re, im);
  });
}

/**
 * Delay between scheduling a click and recording it, at any moment of the take. Null when the microphone doesn't hear the
 * clicks (headphones). The first COUNT_IN clicks, with no guitar over them, give the delay; the rest follow its drift, because a
 * microphone's clock can run a little faster or slower than the speaker's. Matching the click's exact tone keeps a pick attack on
 * the same beat from pulling the answer towards the player's own timing.
 */
export function measureDelay(x: Float32Array, sr: number, clicks: number[]): ((t: number) => number) | null {
  const STEP = 0.0005, half = CLICK_SEC / 2;
  // the count-in clicks laid over each other: the delay is where they agree
  const lags = Array.from({ length: 1021 }, (_, i) => i * STEP - 0.01), count = clicks.slice(0, COUNT_IN);
  const each = count.map((c) => clickLikeness(x, sr, lags.map((d) => c + d + half)));
  const all = lags.map((_, k) => Math.min(...each.map((e) => e[k]).sort((a, b) => b - a).slice(0, Math.max(3, count.length - 1))));
  const top = all.reduce((b, v, k) => (v > all[b] ? k : b), 0);
  if (all[top] < 6 * median(all) || all[top] < 1e-4 * CLICK_SEC * sr) return null;
  const pts: { t: number; d: number }[] = [];
  let now = lags[top];
  for (const c of clicks) {
    const near = Array.from({ length: 49 }, (_, i) => now + (i - 24) * STEP), v = clickLikeness(x, sr, near.map((d) => c + d + half));
    const k = v.reduce((b, y, i) => (y > v[b] ? i : b), 0);
    if (k === 0 || k === v.length - 1 || v[k] < 0.2 * all[top]) continue;
    pts.push({ t: c, d: near[k] });
    now = median(pts.slice(-5).map((p) => p.d));
  }
  // Theil–Sen line: a few bad clicks can't bend it
  const slope = median(pts.flatMap((a, k) => pts.slice(k + 1).map((b) => (b.d - a.d) / (b.t - a.t))));
  const base = median(pts.map((p) => p.d - slope * p.t));
  return (t) => base + slope * t;
}

/** `t` in seconds. `midi`: the note to play, several when any of them counts (a bend's start and end), or null when it isn't checked. */
export interface Target { t: number; midi: number | number[] | null; /** No pick attack (hammer-on, slide): not a miss when it isn't heard. */ soft?: boolean }
export interface PlayedNote {
  /** Milliseconds after the click it belongs to; negative = early. Null = not played. */
  ms: number | null;
  /** What was heard, when a pitch could be made out. */
  midi: number | null;
  /** False only when another note than the asked one was clearly heard. */
  right: boolean;
}
export interface TakeResult {
  notes: PlayedNote[];
  /** Notes that count: all but the soft ones that weren't heard. */
  asked: number;
  extra: number;
  /** True: early and late are measured against the click itself. False: against the player's own average. */
  absolute: boolean;
  delayMs: number | null;
  played: number;
  onTime: number;
  wrong: number;
  meanMs: number;
  /** Spread around the average: how even the playing is. */
  spreadMs: number;
}

/** `clicks`: every click, count-in first; `targets`: when each note belongs, both in seconds from the start of the recording. */
export function analyseTake(x: Float32Array, sr: number, clicks: number[], targets: Target[]): TakeResult {
  const delay = measureDelay(x, sr, clicks), win = 0.006;
  // room around each target: up to its neighbours, and never more than a beat's worth of doubt
  const between = targets.slice(1).map((g, i) => g.t - targets[i].t), step = Math.min(1, ...between);
  const before = (i: number) => Math.min(0.5, (between[i - 1] ?? 1) / 2), after = (i: number) => Math.min(0.5, (between[i] ?? 1) / 2);
  const low = filter(x, "low", 2200, sr, 4), db = loudness(low, sr, win);
  const from = Math.max(0, targets[0].t - before(0) + (delay?.(targets[0].t) ?? 0));
  const gap = Math.min(0.09, step * 0.45);
  // A new note over a ringing one barely changes the loudness, but the pick is always bright: look in both bands.
  const inBand = (d: Float32Array, rise: number) => attacks(d, win, gap, rise, Math.max(-70, percentile(d.subarray(Math.floor(from / HOP_SEC)), 0.95) - 30));
  const bright = inBand(loudness(filter(low, "high", 900, sr, 2), sr, win), 7), found: number[] = [];
  for (const t of [...bright, ...inBand(db, 6)].sort((a, b) => a - b)) {
    if (t - BIAS >= from && (!found.length || t - BIAS - found[found.length - 1] > gap)) found.push(t - BIAS);
  }

  // without a heard click, slide the grid to where the playing itself sits
  let shift = 0;
  const due = (g: Target) => g.t + (delay ? delay(g.t) : shift);
  if (delay === null) {
    let most = -1;
    for (let d = -0.05; d <= 0.35; d += 0.005) {
      const fit = targets.reduce((s, g) => s + Math.max(0, 1 - Math.min(...found.map((t) => Math.abs(t - g.t - d))) / 0.06), 0);
      if (fit > most) { most = fit; shift = d; }
    }
  }
  const used = new Set<number>();
  const at = targets.map((g, n) => {
    let k = -1;
    found.forEach((t, i) => { if (!used.has(i) && t - due(g) > -before(n) && t - due(g) < after(n) && (k < 0 || Math.abs(t - due(g)) < Math.abs(found[k] - due(g)))) k = i; });
    if (k >= 0) used.add(k);
    return k < 0 ? null : found[k];
  });
  if (delay === null) { const off = at.flatMap((t, i) => (t === null ? [] : [t - targets[i].t])); if (off.length) shift = median(off); }

  const notes = targets.map((g, i): PlayedNote => {
    const t = at[i];
    if (t === null) return { ms: null, midi: null, right: true };
    // listen after the pick noise, before the next note
    const room = Math.min((between[i] ?? 1) * 0.8, 0.16), start = Math.round((t + Math.min(0.03, room / 4)) * sr), len = Math.min(Math.round(room * 0.75 * sr), 4096);
    const p = len > 900 && start + len < low.length ? detectPitch(low.slice(start, start + len), sr, { rmsGate: 0.0005, minClarity: 0.75 }) : null;
    const midi = p ? Math.round(69 + 12 * Math.log2(p.hz / 440)) : null;
    // an octave off is the detector's usual slip on a bright string, not a wrong note
    const right = g.midi === null || midi === null || [g.midi].flat().some((m) => Math.abs(midi - m) % 12 === 0);
    return { ms: Math.round((t - due(g)) * 1000), midi, right };
  });
  const ms = notes.flatMap((n) => (n.ms === null ? [] : [n.ms])), mean = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 0;
  return {
    notes, asked: targets.filter((g, i) => !g.soft || notes[i].ms !== null).length, extra: found.filter((t, i) => !used.has(i) && t < due(targets[targets.length - 1]) + 0.5).length, absolute: delay !== null, delayMs: delay === null ? null : Math.round(delay(0) * 1000),
    played: ms.length, onTime: ms.filter((v) => Math.abs(v) <= TIGHT_MS).length, wrong: notes.filter((n) => !n.right).length,
    meanMs: Math.round(mean), spreadMs: Math.round(Math.sqrt(ms.reduce((a, v) => a + (v - mean) ** 2, 0) / Math.max(1, ms.length))),
  };
}

export type Score = Pick<TakeResult, "asked" | "played" | "onTime" | "wrong">;

/** Clean = in time and on the right notes: 9 of 10 notes on time, at most 1 in 20 missed or wrong. */
export const isClean = (r: Score) => r.onTime >= 0.9 * r.asked && r.asked - r.played + r.wrong <= 0.05 * r.asked;
