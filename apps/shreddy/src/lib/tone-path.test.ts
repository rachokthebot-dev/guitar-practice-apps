import { test } from "node:test";
import assert from "node:assert/strict";
import { eqFor, guessRole, knobs, presetName, songPreset, type Version } from "./tone-path";

const v = (o: Partial<Version> = {}): Version => ({ amp: "Plexi", gain: 0.6, boost: false, delay: false, reverb: false, eq: { low: 0, mid: 0, high: 0 }, score: 0.7, text: "", rmsDb: -26, file: "", ...o });
test("EQ corrects towards the record, gently", () => {
  assert.deepEqual(eqFor([6, 6, 0, 0, -4, -4, -20]), { low: -4, mid: 0, high: 3 });
  assert.deepEqual(eqFor([-30, -30, 1, 1, 30, 30, 0]), { low: 6, mid: 0, high: -6 });
});
test("a song preset has Record, Clean, Rhythm and Solo; matched parts are level-matched", () => {
  const p = songPreset([{ role: "Rhythm", version: v() }, { role: "Clean", version: v({ amp: "USDeluxe", gain: 0.3, rmsDb: -30 }) }], 120), [rec, clean, rhythm, solo] = p.snapshots;
  assert.deepEqual(p.snapshots.map((s) => s.name), ["Record", "Clean", "Rhythm", "Solo"]);
  assert.equal(rec.set.clean.on, true); for (const b of ["dirty", "boost", "delay", "reverb"]) assert.equal(rec.set[b].on, false);
  assert.equal(clean.set.eq.Level, 8); assert.equal(rhythm.set.eq.Level, 4); assert.equal(solo.set.eq.Level, 6); assert.equal(solo.set.dirty.on, true);
  assert.equal(p.amps.clean.amp, "HD2_AmpUSDeluxeNrm"); assert.equal(p.amps.dirty.amp, "HD2_AmpBritPlexiBrt");
});
test("before anything is matched the preset still has four usable snapshots", () => {
  const p = songPreset([], null);
  assert.equal(p.snapshots.length, 4); assert.equal(p.snapshots[3].set.boost.on, true); assert.equal(p.amps.dirty.amp, "HD2_AmpBrit2204");
  assert.ok(p.snapshots.every((s) => s.set.clean.on !== s.set.dirty.on));
});
test("delay follows the tempo", () => { assert.equal(knobs(v({ delay: true }), "dirty", 120).delay.Time, 0.5); });
test("roles and names", () => {
  assert.equal(guessRole("Solo 2", v()), "Solo"); assert.equal(guessRole("Verse", v({ amp: "USDouble", gain: 0.4 })), "Clean"); assert.equal(guessRole("Verse", v()), "Rhythm");
  assert.equal(presetName("Led Zeppelin - Immigrant Song (Official Audio)"), "Immigrant Song"); assert.equal(presetName("Toadies   Possum Kingdom"), "Possum Kingdom");
  assert.equal(presetName("Вальс-бостон"), "Shreddy song"); assert.ok(presetName("Smells Like Teen Spirit").length <= 16);
});
