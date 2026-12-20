import { test } from "node:test";
import assert from "node:assert/strict";
import { distractors, isRotation, makeBandQuestion, spellLoop, type BandTrack } from "./band-quiz";

const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("rotations are the same loop", () => {
  assert.ok(isRotation(["C", "Dm", "Am", "F"], ["Am", "F", "C", "Dm"]));
  assert.ok(!isRotation(["C", "Dm", "Am", "F"], ["C", "Am", "Dm", "F"]));
});

test("distractors: 3 distinct near-misses, never the answer or a rotation of it", () => {
  for (const loop of [["C", "Dm", "Am", "F"], ["Gm", "Cm"], ["Db", "Ab", "Gb"]]) {
    for (let s = 1; s < 50; s++) {
      const ds = distractors(loop, 3, seeded(s));
      assert.equal(ds.length, 3);
      for (const d of ds) {
        assert.equal(d.length, loop.length);
        assert.ok(!isRotation(d, loop));
        assert.ok(d.every((c, i) => c !== d[(i + 1) % d.length]), `repeated neighbour in ${d}`);
      }
      assert.ok(!isRotation(ds[0], ds[1]) && !isRotation(ds[0], ds[2]) && !isRotation(ds[1], ds[2]));
    }
  }
});

test("question includes the answer among 4 options, filtered by style", () => {
  const t = (id: string, style: string, chords: string[]): BandTrack =>
    ({ id, file: id + ".mp3", chords, style, bpm: 100, cycles: 2, barsPerChord: 1, seconds: 20, progressionId: null, progressionKey: null });
  const tracks = [t("a", "rock", ["C", "Dm", "Am", "F"]), t("b", "funk", ["Gm", "Cm"])];
  const q = makeBandQuestion(tracks, "funk", seeded(3))!;
  assert.equal(q.track.id, "b");
  assert.equal(q.options.length, 4);
  assert.ok(q.options.some((o) => o.join() === "Gm,Cm"));
  assert.equal(makeBandQuestion(tracks, "jazz"), null);
});

test("spellLoop uses Gb next to flats, keeps F# otherwise", () => {
  assert.deepEqual(spellLoop(["F#", "Db", "Ab", "Bbm"]), ["Gb", "Db", "Ab", "Bbm"]);
  assert.deepEqual(spellLoop(["D", "F#m", "G"]), ["D", "F#m", "G"]);
  assert.deepEqual(spellLoop(["F#", "Ab"], ["Db", "Ab"]), ["Gb", "Ab"]);
});
