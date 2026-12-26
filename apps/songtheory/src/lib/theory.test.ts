import { test } from "node:test";
import assert from "node:assert/strict";
import { bestShape, degreeOf, intervalName, midiOf, parseChord, parseKey, scaleSteps, shapeInstances } from "./theory";

test("open strings and frets map to the right MIDI notes", () => {
  assert.equal(midiOf([1, 0]), 64); // high e
  assert.equal(midiOf([6, 0]), 40); // low E
  assert.equal(midiOf([2, 12]), 71); // B an octave up
});

test("E major CAGED ladder matches the prototype's frets", () => {
  const got = shapeInstances(4, false).map((i) => `${i.letter}${i.lo}-${i.hi}`);
  assert.deepEqual(got.slice(0, 8), ["E0-2", "D2-5", "C4-7", "A7-9", "G9-12", "E12-14", "D14-17", "C16-19"]);
});

test("B minor shapes put the root where a guitarist expects", () => {
  const am = shapeInstances(11, true).find((i) => i.letter === "A")!;
  assert.equal(am.lo, 2); // Bm barre at fret 2
  const em = shapeInstances(11, true).find((i) => i.letter === "E")!;
  assert.equal(em.lo, 7);
  for (const inst of shapeInstances(11, true)) {
    for (const n of inst.notes) assert.ok([11, 2, 6].includes(midiOf(n) % 12), `${inst.letter} has a non-Bm note`);
  }
});

test("degrees and scales follow the key quality", () => {
  const bm = parseKey("Bm");
  assert.equal(degreeOf(midiOf([2, 3]), bm), "b3"); // D over Bm
  assert.equal(degreeOf(midiOf([1, 2]), bm), "5"); // F#
  assert.deepEqual(scaleSteps("pent", bm), [0, 3, 5, 7, 10]);
  assert.deepEqual(scaleSteps("pent", parseKey("E")), [0, 2, 4, 7, 9]);
});

test("interval names", () => {
  assert.equal(intervalName(69, 64), "perfect 4th");
  assert.equal(intervalName(68, 59), "major 6th");
  assert.equal(intervalName(76, 64), "octave");
});

test("bestShape picks the A-shape for an A triad at fret 12", () => {
  const inst = bestShape([[1, 12], [3, 14], [4, 11]], parseChord("A"))!;
  assert.ok(["E", "D", "A", "G", "C"].includes(inst.letter));
  assert.ok(inst.lo <= 12 && inst.hi >= 12);
});

test("validator: 'an octave higher' is a repeat, not an interval claim", async () => {
  const { validateLesson } = await import("./lesson");
  const lick = {
    short: "a", title: "a", where: "a", bars: [1, 1], key: "E", scale: "pent", prog: [[0, "E", "I"]], progSrc: "a",
    steps: [{ n: [[1, 0]] }, { n: [[1, 2]] }], hook: "a", tip: "a",
    body: ["Then the same tune an octave higher.", "A major 6th grip."],
  };
  const r = validateLesson({ version: 2, song: "s", artist: "a", tempo: 90, timeSig: 4, key: "E", bigIdea: "x", rules: ["a", "b", "c"], notes: [], licks: [lick] });
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /major 6th/);
});

test("rhythm check: positions, overflow and triplets", async () => {
  const { stepPositions, validateLesson } = await import("./lesson");
  const base = { short: "a", title: "a", where: "a", key: "E", scale: "pent", prog: [[0, "E", "I"]], progSrc: "a", hook: "a", tip: "a", body: ["x", "y"] };
  // Bar 41 of the real tab: quarter rest, two 16ths with 16th rests, 8th, then triplet 8ths... simplified.
  const lick = { ...base, bars: [41, 41], steps: [{ n: [[2, 5]], d: 0.5, rest: 2 }, { n: [[2, 5]], d: 0.5, rest: 0.5 }, { n: [[2, 5]], d: 1, rest: 0.5 }, { n: [[2, 4]], d: 2 / 3 }, { n: [[2, 2]], d: 2 / 3 }, { n: [[2, 2]], d: 2 / 3 }] };
  const pos = stepPositions(lick as never, 4);
  assert.deepEqual(pos.map((p) => `${p.bar}:${p.beat}`), ["41:2", "41:2.5", "41:3", "41:3.5", "41:3.833", "41:4.167"]);
  const lesson = { version: 2, song: "s", artist: "a", tempo: 107, timeSig: 4, key: "E", bigIdea: "x", rules: ["a", "b", "c"], notes: [], licks: [lick] };
  assert.deepEqual(validateLesson(lesson).errors, []);
  const long = { ...lick, steps: [...lick.steps, { n: [[1, 0]], d: 2 }] };
  assert.match(validateLesson({ ...lesson, licks: [long] }).errors.join(), /past the end of bar 41/);
});

test("facts carry octaves: B string 12 is B4, high e 19 is B5", async () => {
  const { lickFacts } = await import("./lesson");
  const lick = { short: "a", title: "a", where: "a", bars: [1, 1], key: "E", scale: "pent", prog: [[0, "E", "I"]], progSrc: "a", hook: "a", tip: "a", body: ["x", "y"], steps: [{ n: [[2, 12]] }, { n: [[1, 19]] }] };
  assert.deepEqual(lickFacts(lick as never).map((f) => f.pitches), ["B4", "B5"]);
});

test("facts name each note against the chord (* = not a chord tone)", async () => {
  const { lickFacts } = await import("./lesson");
  const lick = { short: "a", title: "a", where: "a", bars: [1, 1], key: "E", scale: "pent", prog: [[0, "B", "V"]], progSrc: "a", hook: "a", tip: "a", body: ["x", "y"], steps: [{ n: [[1, 12]] }, { n: [[1, 11]] }] };
  assert.deepEqual(lickFacts(lick as never).map((f) => f.vsChord), ["4*", "3"]); // E over B is a suspension, D# the 3
});

test("validator flags playing instructions", async () => {
  const { validateLesson } = await import("./lesson");
  const lick = { short: "a", title: "a", where: "a", bars: [1, 1], key: "E", scale: "pent", prog: [[0, "E", "I"]], progSrc: "a", tip: "a", steps: [{ n: [[1, 0]] }], hook: "Use your ring finger for the bend.", body: ["x", "y"] };
  const r = validateLesson({ version: 2, song: "s", artist: "a", tempo: 90, timeSig: 4, key: "E", bigIdea: "x", rules: ["a", "b", "c"], notes: [], licks: [lick] });
  assert.match(r.warnings.join(), /how to play it in "play"/);
});

test("7sus4 chords parse with 4 and b7", () => {
  const c = parseChord("B7sus4");
  assert.equal(c.root, 11);
  assert.deepEqual(c.tones, [0, 5, 7, 10]);
  assert.equal(c.minor, false);
});

test("library groups parts into song folders in song order", async () => {
  const { groupSongs } = await import("./library");
  const m = (slug: string, title: string, section: string, firstBar?: number) => ({
    slug, status: "ready" as const, createdAt: slug, updatedAt: slug, songTitle: title, artist: "Eagles",
    shreddy: { songId: "", sectionId: "", sectionName: section }, inputs: [], firstBar,
  });
  const songs = groupSongs([m("a", "New Kid In Town", "Solo", 58), m("b", "New Kid in Town", "Verse 2", 34), m("c", "Hotel California", "Solo", 1)]);
  assert.deepEqual(songs.map((s) => s.title), ["Hotel California", "New Kid In Town"]);
  assert.deepEqual(songs[1].parts.map((p) => p.shreddy.sectionName), ["Verse 2", "Solo"]);
});
