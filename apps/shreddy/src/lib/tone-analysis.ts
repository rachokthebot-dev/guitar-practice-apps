// Pure helpers for Tone match: count-in, take trimming and the bass-to-treble comparison. No I/O.

export const RATE = 48000;
/** The bridge records at most this long per take, count-in included. */
export const MAX_TAKE_SEC = 60;
export const COMPARE_SEC = 15;
export const BANDS = [125, 250, 500, 1000, 2000, 4000, 8000];

export interface CountIn {
  clicks: number[]; // seconds from the start of the backing
  lead: number;     // when the section starts, same clock
}

/** Clicks on the song's own beats, extended backwards from the first beat of the section. */
export function countIn(beats: number[], start: number, bpm: number | null, beatsPerBar: number): CountIn {
  const near = beats.filter((b) => b >= start - 8 && b <= start + 8);
  const gaps = near.slice(1).map((b, i) => b - near[i]).sort((a, b) => a - b);
  let period = gaps.length ? gaps[gaps.length >> 1] : 60 / (bpm || 90);
  if (!(period > 0.2 && period < 2)) period = 60 / (bpm || 90);
  const first = beats.find((b) => b >= start - 0.05);
  const offset = first !== undefined && first - start < period ? first - start : 0;
  const bars = beatsPerBar * period < 2 ? 2 : 1;
  const n = bars * beatsPerBar, pad = 0.5;
  return { clicks: Array.from({ length: n }, (_, i) => pad + i * period), lead: pad + n * period - offset };
}

export const rms = (x: Float32Array) => {
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / Math.max(1, x.length));
};
export const peak = (x: Float32Array) => {
  let p = 0;
  for (const v of x) p = Math.max(p, Math.abs(v));
  return p;
};
export const db = (v: number) => 20 * Math.log10(v + 1e-12);

/** Count-in clicks followed by the backing, at a level that cannot clip. */
export function buildBacking(audio: Float32Array, count: CountIn, levelDb: number): Float32Array {
  const lead = Math.round(count.lead * RATE), out = new Float32Array(lead + audio.length);
  const gain = Math.min(10 ** ((-20 - db(rms(audio))) / 20), 0.5 / (peak(audio) || 1));
  for (let i = 0; i < audio.length; i++) out[lead + i] = audio[i] * gain;
  count.clicks.forEach((t) => {
    const at = Math.round(t * RATE);
    for (let i = 0; i < 0.03 * RATE && at + i < out.length; i++)
      out[at + i] += 0.25 * Math.sin((2 * Math.PI * 1200 * i) / RATE) * Math.exp(-i / (0.008 * RATE));
  });
  const level = 10 ** (Math.max(-24, Math.min(0, levelDb)) / 20);
  for (let i = 0; i < out.length; i++) out[i] *= level;
  return out;
}

/** Loudness of each 100 ms, in dB. */
export function levels(x: Float32Array): number[] {
  const step = RATE / 10, out: number[] = [];
  for (let i = 0; i + step <= x.length; i += step) out.push(db(rms(x.subarray(i, i + step))));
  return out;
}

/** Something wrong enough with a take to record it again, in words; empty when it's fine. */
export function takeProblem(x: Float32Array): string {
  if (peak(x) > 0.995) return "Your guitar was too loud and clipped. Turn it down a little and record again.";
  const l = levels(x);
  if (db(peak(x)) < -35) return "Your guitar came in very quietly. Turn its volume all the way up.";
  if (l.filter((v) => v > -50).length < Math.min(60, l.length * 0.5)) return "There's little playing in this take. It needs at least 6 seconds.";
  return "";
}

/** Start (s) of the stretch with the most playing in it: most 100 ms blocks within 25 dB of the loudest. */
export function busiestWindow(x: Float32Array, seconds = COMPARE_SEC): number {
  const step = RATE / 10, blocks: number[] = [];
  for (let i = 0; i + step <= x.length; i += step) blocks.push(db(rms(x.subarray(i, i + step))));
  const n = Math.round(seconds * 10);
  if (blocks.length <= n) return 0;
  const floor = blocks.reduce((a, b) => Math.max(a, b), -200) - 25, on = blocks.map((b) => (b > floor ? 1 : 0));
  let sum = on.slice(0, n).reduce<number>((a, b) => a + b, 0), best = sum, at = 0;
  for (let i = n; i < on.length; i++) {
    sum += on[i] - on[i - n];
    if (sum > best) { best = sum; at = i - n + 1; }
  }
  return at / 10;
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let k = 0; k < len / 2; k++) {
      const wr = Math.cos(a * k), wi = Math.sin(a * k);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2, r = re[j] * wr - im[j] * wi, m = re[j] * wi + im[j] * wr;
        re[j] = re[i] - r; im[j] = im[i] - m; re[i] += r; im[i] += m;
      }
    }
  }
}

/** Energy per octave band in dB with the average removed, so only the balance counts and not the volume. */
export function bandProfile(x: Float32Array): number[] {
  const N = 4096, power = new Float64Array(N / 2);
  for (let at = 0; at + N <= x.length; at += N / 2) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[at + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    fft(re, im);
    for (let i = 0; i < N / 2; i++) power[i] += re[i] * re[i] + im[i] * im[i];
  }
  const v = BANDS.map((c) => {
    let s = 0;
    for (let i = 0; i < N / 2; i++) { const f = (i * RATE) / N; if (f >= c / Math.SQRT2 && f < c * Math.SQRT2) s += power[i]; }
    return 10 * Math.log10(s + 1e-12);
  });
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return v.map((d) => d - mean);
}

/** Peaking filters like the sound path's EQ block: [centre in Hz, gain in dB]. Lets the EQ be worked out without the Helix. */
export function applyEq(x: Float32Array, bands: [number, number][], q = 0.7): Float32Array {
  let y = x;
  for (const [hz, gain] of bands) {
    if (!gain) continue;
    const a = 10 ** (gain / 40), w = (2 * Math.PI * hz) / RATE, alpha = Math.sin(w) / (2 * q), c = -2 * Math.cos(w), a0 = 1 + alpha / a;
    const b0 = (1 + alpha * a) / a0, b1 = c / a0, b2 = (1 - alpha * a) / a0, a2 = (1 - alpha / a) / a0, out = new Float32Array(y.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - b1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; out[i] = v; }
    y = out;
  }
  return y;
}

export interface ToneDiff { distance: number; diff: number[]; text: string }

/** How `mine` differs from `ref`. distance = RMS of the band differences in dB (0 = same balance). */
export function compareTone(mine: Float32Array, ref: Float32Array): ToneDiff {
  const a = bandProfile(mine), b = bandProfile(ref), diff = a.map((v, i) => v - b[i]);
  const distance = Math.sqrt(diff.reduce((s, d) => s + d * d, 0) / diff.length);
  const areas: [string, number][] = [["bass", (diff[0] + diff[1]) / 2], ["mids", (diff[2] + diff[3]) / 2], ["treble", (diff[4] + diff[5] + diff[6]) / 3]];
  const said = areas.filter(([, d]) => Math.abs(d) >= 2).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
    .map(([n, d]) => `${d > 0 ? "more" : "less"} ${n} (${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(0)} dB)`);
  const text = said.length ? said.join(", ") : "similar bass, mids and treble";
  return { distance, diff, text: text[0].toUpperCase() + text.slice(1) };
}

/** Mono 24-bit WAV. */
export function encodeWav(x: Float32Array): Buffer {
  const b = Buffer.alloc(44 + x.length * 3);
  b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 3, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 3, 28);
  b.writeUInt16LE(3, 32); b.writeUInt16LE(24, 34); b.write("data", 36); b.writeUInt32LE(x.length * 3, 40);
  for (let i = 0; i < x.length; i++) b.writeIntLE(Math.round(Math.max(-1, Math.min(1, x[i])) * 8388607), 44 + i * 3, 3);
  return b;
}
export function decodeWav(b: Buffer): Float32Array {
  const x = new Float32Array((b.length - 44) / 3);
  for (let i = 0; i < x.length; i++) x[i] = b.readIntLE(44 + i * 3, 3) / 8388607;
  return x;
}
