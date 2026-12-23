import { test } from "node:test";
import assert from "node:assert/strict";
import { EFFECTS, closest, delayTime, eqFor, explain, gateFor, guessRole, knobs, pickSections, presetName, shortlist, songPreset, AMPS, type AmpKey, type Try, type Version } from "./tone-path";

const v = (o: Partial<Version> = {}): Version => ({ amp: "Plexi", gain: 0.6, boost: false, delay: false, reverb: false, eq: { low: 0, mid: 0, high: 0 }, score: 0.7, text: "", rmsDb: -26, file: "", ...o });
test("EQ corrects towards the record, gently", () => {
  assert.deepEqual(eqFor([6, 6, 0, 0, -4, -4, -20]), { low: -4, mid: 0, high: 3 });
  assert.deepEqual(eqFor([-30, -30, 1, 1, 30, 30, 0]), { low: 8, mid: 0, high: -8 });
  assert.deepEqual(eqFor([0, 0, 4, 4, 0, 0, 0], { low: 2, mid: -3, high: 0 }), { low: 2, mid: -6, high: 0 }, "a second pass adds to the first");
});
test("a song preset has Record, Clean, Rhythm and Solo; matched parts are level-matched", () => {
  const p = songPreset([{ role: "Rhythm", version: v() }, { role: "Clean", version: v({ amp: "USDeluxe", gain: 0.3, rmsDb: -30 }) }], 120), [rec, clean, rhythm, solo] = p.snapshots;
  assert.deepEqual(p.snapshots.map((s) => s.name), ["Record", "Clean", "Rhythm", "Solo"]);
  assert.equal(rec.set.clean.on, true); assert.equal(rec.set.input.noiseGate, false); for (const b of ["comp", "dirty", "boost", "delay", "reverb"]) assert.equal(rec.set[b].on, false);
  assert.equal(clean.set.eq.Level, 6); assert.equal(rhythm.set.eq.Level, 2); assert.equal(Number(solo.set.eq.Level) - Number(rhythm.set.eq.Level), 6, "solo boost"); assert.equal(solo.set.dirty.on, true);
  assert.equal(p.amps.clean.amp, "HD2_AmpUSDeluxeNrm"); assert.equal(p.amps.dirty.amp, "HD2_AmpBritPlexiBrt");
});
test("before anything is matched the preset still has four usable snapshots", () => {
  const p = songPreset([], null);
  assert.equal(p.snapshots.length, 4); assert.equal(p.snapshots[3].set.boost.on, true); assert.equal(p.amps.dirty.amp, "HD2_AmpBrit2204");
  assert.ok(p.snapshots.every((s) => s.set.clean.on !== s.set.dirty.on));
});
test("delay follows the tempo", () => { assert.equal(knobs(v({ delay: true }), "dirty", 120).delay.Time, 0.5); });
test("the gate sits just above the noise and never high enough to cut notes", () => {
  assert.equal(gateFor(Array(200).fill(-30).map((x, i) => (i < 5 ? -78 : x))), -70); assert.equal(gateFor(Array(200).fill(-30)), -58); assert.equal(gateFor(Array(200).fill(-120)), -75);
});
test("delay time survives a half or double tempo reading", () => { assert.equal(delayTime(178), delayTime(89)); assert.ok(delayTime(143.6) > 0.41 && delayTime(143.6) < 0.42); });
test("the explanation covers what is on, and says what was measured", () => {
  const r = explain(v({ ...EFFECTS.Solo, gateDb: -66 }), "Solo", 120), names = r.map((x) => x.block);
  assert.ok(["Amp", "Gain", "EQ", "Noise gate", "Boost", "Delay", "Reverb"].every((b) => names.includes(b))); assert.ok(!names.includes("Compressor"));
  assert.equal(r.find((x) => x.block === "Reverb")!.measured, false); assert.equal(r.find((x) => x.block === "EQ")!.measured, true);
});
test("roles and names", () => {
  assert.equal(guessRole("Solo 2", v()), "Solo"); assert.equal(guessRole("Verse", v({ amp: "USDouble", gain: 0.4 })), "Clean"); assert.equal(guessRole("Verse", v()), "Rhythm");
  assert.equal(presetName("Led Zeppelin - Immigrant Song (Official Audio)"), "Immigrant Song"); assert.equal(presetName("Toadies   Possum Kingdom"), "Possum Kingdom");
  assert.equal(presetName("Вальс-бостон"), "Vals-boston"); assert.equal(presetName("Мама, это рок-н-ролл"), "Mama, eto rok-n"); assert.equal(presetName("Три окна (Live)"), "Tri okna"); assert.equal(presetName("東京"), "Shreddy song"); assert.ok(presetName("Smells Like Teen Spirit").length <= 16);
});
test("other parts come from the cleanest and heaviest sections and the solo", () => {
  const tries = [{ amp: "USDouble", gain: 0.5, print: [1, 0] }, { amp: "Plexi", gain: 0.5, print: [0.6, 0.8] }, { amp: "SLO", gain: 0.75, print: [0, 1] }, { amp: "SLO", gain: 0.25, print: [0.3, 0.95] }] as const;
  const list = tries.map((t) => ({ ...t, print: [...t.print] })), at = pickSections([{ name: "Verse 1", print: [0.98, 0.2] }, { name: "Chorus", print: [0.1, 0.99] }, { name: "Solo", print: [0.5, 0.86] }], list);
  assert.equal(at.Clean?.name, "Verse 1"); assert.equal(at.Rhythm?.name, "Chorus"); assert.equal(at.Solo?.name, "Solo");
  assert.equal(closest(list, at.Clean!.print).amp, "USDouble"); assert.equal(closest(list, at.Rhythm!.print, "SLO").gain, 0.75); assert.equal(pickSections([], list).Clean, undefined);
});
test("solo stays 6 dB up even when the volume knob runs out", () => {
  const p = songPreset([{ role: "Rhythm", version: v({ rmsDb: -36 }) }, { role: "Solo", version: v({ rmsDb: -36 }) }], 120), l = p.snapshots.map((s) => Number(s.set.eq.Level));
  assert.equal(l[3], 12); assert.equal(l[3] - l[2], 6);
});
test("a known guitar shortlists four amps, an incomplete library doesn't", () => {
  const lib: Try[] = (Object.keys(AMPS) as AmpKey[]).flatMap((amp, i) => [0.25, 0.75].map((gain) => ({ amp, gain, print: [Math.cos(i / 8 + gain / 50), Math.sin(i / 8 + gain / 50)] })));
  const l = shortlist(lib, [1, 0])!; assert.equal(l.length, 4); assert.deepEqual(l[0], { amp: Object.keys(AMPS).sort()[0] === "5150" ? "5150" : l[0].amp, gains: [0.25, 0.5] });
  assert.equal(shortlist(lib.filter((t) => t.amp !== "SLO"), [1, 0]), null);
});
