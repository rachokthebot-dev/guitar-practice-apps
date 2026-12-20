import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPitch, noteStabilizer } from "./pitch";
import { OPEN_MIDI, hzToMidi, midiToHz } from "./fretboard";

/**
 * A plucked string, Karplus–Strong style: a burst of noise through a delay
 * line one period long, low-pass filtered each pass. Rich in harmonics like
 * a real guitar, which is what makes octave errors likely.
 */
function pluck(hz: number, sr: number, seconds: number, seed = 1, brightness = 0.5) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) * 2 - 1;
  const period = sr / hz, n = Math.floor(sr * seconds);
  const len = Math.floor(period), frac = period - len;
  const line = new Float32Array(len + 2).map(() => rnd());
  const out = new Float32Array(n);
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const a = line[idx], b = line[(idx + 1) % line.length];
    const v = a * (1 - frac) + b * frac; // fractional delay keeps the tuning exact
    out[i] = v;
    line[idx] = (1 - brightness) * v + brightness * (v + b) * 0.5 * 0.996;
    idx = (idx + 1) % line.length;
  }
  return out;
}

const SR = 48000, WIN = 2048;

test("every position on the neck, frets 0–15, is detected to the exact note", () => {
  const misses: string[] = [];
  // 44.1 kHz is the iPhone's usual rate; brightness changes the harmonic mix
  for (const sr of [48000, 44100])
    for (const brightness of [0.2, 0.5, 0.8])
      for (let string = 1; string <= 6; string++)
        for (let fret = 0; fret <= 15; fret++) {
          const midi = OPEN_MIDI[string] + fret;
          const wave = pluck(midiToHz(midi), sr, 0.4, string * 100 + fret, brightness);
          for (const at of [0.08, 0.2]) {
            const start = Math.floor(at * sr);
            const p = detectPitch(wave.subarray(start, start + WIN), sr);
            const got = p ? hzToMidi(p.hz).midi : null;
            if (got !== midi) misses.push(`${sr} b${brightness} s${string} f${fret} @${at}s: want ${midi}, got ${got}`);
          }
        }
  assert.deepEqual(misses, []);
});

test("detection is within a few cents", () => {
  const p = detectPitch(pluck(110, SR, 0.3).subarray(4800, 4800 + WIN), SR)!;
  assert.ok(Math.abs(hzToMidi(p.hz).cents) <= 5, `off by ${hzToMidi(p.hz).cents} cents`);
});

test("silence and noise give no note", () => {
  assert.equal(detectPitch(new Float32Array(WIN), SR), null);
  let s = 7;
  const noise = new Float32Array(WIN).map(() => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4);
  assert.equal(detectPitch(noise, SR), null);
});

test("the stabilizer fires once per held note, after the hold", () => {
  const st = noteStabilizer(3);
  assert.deepEqual([60, 60, 60, 60, 60].map(st), [null, null, 60, null, null]);
  assert.deepEqual([null, 62, 61, 62, 62, 62].map(st), [null, null, null, null, null, 62]);
});
