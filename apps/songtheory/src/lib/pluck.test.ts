import { test } from "node:test";
import assert from "node:assert/strict";
import { pluck } from "./pluck";

/** Fundamental by autocorrelation over a window after the attack. */
function pitchHz(y: Float32Array, sr: number): number {
  const w = y.subarray(Math.floor(sr * 0.1), Math.floor(sr * 0.1) + 4096);
  let best = 0, bestLag = 0;
  for (let lag = Math.floor(sr / 1500); lag < Math.floor(sr / 60); lag++) {
    let s = 0;
    for (let i = 0; i + lag < w.length; i++) s += w[i] * w[i + lag];
    if (s > best) {
      best = s;
      bestLag = lag;
    }
  }
  // Parabolic refinement around the peak.
  const r = (lag: number) => { let s = 0; for (let i = 0; i + lag < w.length; i++) s += w[i] * w[i + lag]; return s; };
  const a = r(bestLag - 1), b = r(bestLag), c = r(bestLag + 1);
  return sr / (bestLag + (0.5 * (a - c)) / (a - 2 * b + c));
}

const cents = (a: number, b: number) => 1200 * Math.log2(a / b);
let seed = 3;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

for (const midi of [40, 52, 64, 71, 76, 83]) {
  test(`pluck is in tune within 10 cents (MIDI ${midi})`, () => {
    const sr = 48000;
    const want = 440 * 2 ** ((midi - 69) / 12);
    const got = pitchHz(pluck(midi, 0.6, sr, rand), sr);
    assert.ok(Math.abs(cents(got, want)) < 10, `${got.toFixed(2)} Hz vs ${want.toFixed(2)} Hz`);
  });
}

test("pluck decays", () => {
  const y = pluck(64, 2, 48000, rand);
  const rms = (a: number, b: number) => Math.sqrt(y.subarray(a, b).reduce((s, v) => s + v * v, 0) / (b - a));
  assert.ok(rms(90000, 96000) < rms(2400, 8400) * 0.6);
});
