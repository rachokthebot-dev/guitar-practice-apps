import { test } from "node:test";
import assert from "node:assert/strict";
import { RATE, applyEq, rms, bandProfile, buildBacking, busiestWindow, compareTone, takeProblem, countIn, decodeWav, encodeWav, peak } from "./tone-analysis";

const noise = (n: number) => { let s = 1; return Float32Array.from({ length: n }, () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4); };
const lowpass = (x: Float32Array) => { let y = 0; return x.map((v) => (y += 0.1 * (v - y))); };

test("count-in clicks land on the song's beat grid", () => {
  const beats = Array.from({ length: 100 }, (_, i) => 0.3 + i * 0.6);
  const start = 30.1, c = countIn(beats, start, 100, 4);
  assert.equal(c.clicks.length, 4);
  for (const t of c.clicks) { const song = start - c.lead + t, k = (song - 0.3) / 0.6; assert.ok(Math.abs(k - Math.round(k)) < 1e-6); }
});
test("fast songs get two bars, and a song without beats still gets a count-in", () => {
  assert.equal(countIn([], 10, 180, 4).clicks.length, 8);
  assert.equal(countIn([], 10, null, 3).clicks.length, 3);
});
test("backing never clips and starts after the count-in", () => {
  const c = countIn([], 0, 120, 4), out = buildBacking(new Float32Array(RATE).fill(1), c, 0);
  assert.ok(peak(out) <= 0.8);
  assert.equal(out.length, Math.round(c.lead * RATE) + RATE);
});
test("busiest window skips silence", () => {
  const x = new Float32Array(RATE * 40); x.set(noise(RATE * 15), RATE * 20);
  assert.ok(Math.abs(busiestWindow(x) - 20) <= 0.1);
});
test("volume is ignored; a duller sound reads as less treble", () => {
  const x = noise(RATE * 3);
  assert.ok(compareTone(x.map((v) => v * 0.1), x).distance < 0.01);
  const d = compareTone(lowpass(x), x);
  assert.ok(d.distance > 3); assert.match(d.text, /less treble/i);
});
test("band profile finds a tone's octave", () => {
  const x = Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * 1000 * i) / RATE)), p = bandProfile(x);
  assert.equal(p.indexOf(Math.max(...p)), 3);
});
test("wav round trip", () => {
  const x = noise(500), y = decodeWav(encodeWav(x));
  x.forEach((v, i) => assert.ok(Math.abs(v - y[i]) < 1e-6));
});
test("a bad take is called out, a good one isn't", () => {
  assert.equal(takeProblem(noise(RATE * 12)), ""); assert.match(takeProblem(noise(RATE * 12).map((v) => v * 0.01)), /quietly/);
  assert.match(takeProblem(new Float32Array(RATE * 12).fill(1)), /clipped/); const x = new Float32Array(RATE * 20); x.set(noise(RATE * 2)); assert.match(takeProblem(x), /little playing/);
});
test("the software EQ lifts its band by the asked amount and leaves the far ones", () => {
  const x = noise(RATE * 4), d = compareTone(applyEq(x, [[700, 6]]), x), tone = (hz: number) => Float32Array.from({ length: RATE }, (_, i) => 0.1 * Math.sin((2 * Math.PI * hz * i) / RATE)), lift = (hz: number) => 20 * Math.log10(rms(applyEq(tone(hz), [[700, 6]]).slice(RATE / 2)) / rms(tone(hz)));
  assert.ok(Math.abs(lift(700) - 6) < 0.2); assert.ok(Math.abs(lift(8000)) < 0.5); assert.match(d.text, /more mids/i);
});
