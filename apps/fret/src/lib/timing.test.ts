import { test } from "node:test";
import assert from "node:assert/strict";
import { analyseTake, CLICK_HZ, CLICK_SEC, clickShape, isClean, measureDelay } from "@music-apps/shared/timing";
import { nextBpm, PATTERNS } from "./patterns";
import { midiAt, midiToHz } from "./fretboard";

const SR = 44100;
const add = (x: Float32Array, t: number, hz: number, v: number, decay: number, len: number) => {
  const s = Math.round(t * SR);
  for (let i = 0; i < len * SR && s + i < x.length; i++) x[s + i] += v * Math.exp(-i / (decay * SR)) * (Math.sin((2 * Math.PI * hz * i) / SR) + 0.5 * Math.sin((4 * Math.PI * hz * i) / SR) + 0.3 * Math.sin((6 * Math.PI * hz * i) / SR));
};
let seed = 5;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Notes `off` ms from an eighth-note grid at 80 bpm, heard through a device with `delay` seconds of lag. */
function room(off: (number | null)[], midis: number[], delay: number, click = 0.2) {
  const beat = 0.75, clicks = Array.from({ length: 12 }, (_, i) => 0.2 + i * 0.75), first = 3.2, step = beat / 2, x = new Float32Array(Math.round((first + off.length * step + 1) * SR)).map(() => (rand() - 0.5) * 0.002); // a room is never silent
  for (const c of clicks) if (click) {
    const s = Math.round((c + delay) * SR);
    clickShape(Math.round(CLICK_SEC * SR)).forEach((v, k) => { if (s + k < x.length) x[s + k] += click * v * Math.sin((2 * Math.PI * CLICK_HZ * k) / SR); });
  }
  const targets = midis.map((midi, i) => ({ t: first + i * step, midi }));
  off.forEach((o, i) => o !== null && add(x, targets[i].t + delay + o / 1000, midiToHz(midis[i]), 0.3, 0.12, step * 0.95));
  return { x, clicks, targets };
}
const midis = PATTERNS.find((p) => p.id === "pent")!.notes!.slice(0, 16).map(midiAt);

test("the device's delay comes from the count-in clicks", () => {
  const { x, clicks } = room(Array(16).fill(0), midis, 0.12);
  const d = measureDelay(x, SR, clicks)!(5);
  assert.ok(Math.abs(d - 0.12) < 0.004, String(d));
});

test("playing late doesn't pull the delay along", () => {
  const r = room(Array(16).fill(14), midis, 0.08), got = analyseTake(r.x, SR, r.clicks, r.targets);
  assert.ok(Math.abs(got.delayMs! - 80) <= 2 && Math.abs(got.meanMs - 14) <= 6, `${got.delayMs} ${got.meanMs}`);
});

test("a microphone clock that drifts doesn't make the playing look late", () => {
  const { x, clicks, targets } = room(Array(16).fill(0), midis, 0.08), slow = new Float32Array(Math.floor(x.length * 1.003));
  for (let i = 0; i < slow.length - 1; i++) { const p = i / 1.003, k = Math.floor(p); slow[i] = x[k] + ((x[k + 1] ?? 0) - x[k]) * (p - k); }
  const r = analyseTake(slow, SR, clicks, targets);
  assert.ok(Math.abs(r.meanMs) <= 6 && Math.abs(r.notes[15].ms!) <= 15, `${r.meanMs} ${r.notes[15].ms}`);
});

test("early, late, missed and wrong notes are told apart", () => {
  const off = [0, -50, 40, 0, null, 10, 0, 60, 0, 0, -20, 0, 0, 0, 0, 0], { x, clicks, targets } = room(off, midis, 0.08);
  targets[9].midi! += 1;
  const r = analyseTake(x, SR, clicks, targets);
  assert.equal(r.absolute, true);
  assert.equal(r.played, 15);
  r.notes.forEach((n, i) => (off[i] === null ? assert.equal(n.ms, null) : assert.ok(Math.abs(n.ms! - off[i]!) <= 15, `note ${i}: ${n.ms} vs ${off[i]}`)));
  assert.deepEqual(r.notes.flatMap((n, i) => (n.right ? [] : [i])), [9]);
});

test("without an audible click, timing is measured against the player's own average", () => {
  const { x, clicks, targets } = room(midis.map((_, i) => (i % 2 ? 20 : -20)), midis, 0.1, 0), r = analyseTake(x, SR, clicks, targets);
  assert.equal(r.absolute, false);
  assert.equal(r.played, 16);
  assert.ok(Math.abs(r.meanMs) <= 5 && Math.abs(r.spreadMs - 20) <= 5);
});

test("silence gives no notes", () => {
  const { x, clicks, targets } = room(midis.map(() => null), midis, 0.1), r = analyseTake(x, SR, clicks, targets);
  assert.equal(r.played, 0);
});

test("the tempo goes up only after a clean take", () => {
  assert.equal(isClean({ asked: 20, played: 20, onTime: 18, wrong: 1 }), true);
  assert.equal(nextBpm(80, { asked: 20, played: 20, onTime: 19, wrong: 0 }), 85);
  assert.equal(nextBpm(80, { asked: 20, played: 20, onTime: 15, wrong: 0 }), 80);
  assert.equal(nextBpm(80, { asked: 20, played: 20, onTime: 8, wrong: 0 }), 75);
  assert.equal(nextBpm(80, { asked: 20, played: 14, onTime: 14, wrong: 0 }), 75);
});
