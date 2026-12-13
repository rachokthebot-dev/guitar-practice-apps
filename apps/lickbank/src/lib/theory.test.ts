import { test } from "node:test";
import assert from "node:assert/strict";
import { boxFor, boxShape, estimateKey, numeral, parseChord, pentatonicRoot, pitchClass, role, transposeHarte } from "./theory";

test("chord parsing and roles", () => {
  const em = parseChord("E:min")!, d = parseChord("D:maj")!;
  assert.deepEqual([em.root, em.minor, em.name], [4, true, "Em"]);
  assert.equal(role(pitchClass(5, 7), em).k, "R");      // E over Em
  assert.equal(role(pitchClass(3, 7), em).deg, "♭7");   // G string 7th fret = D over Em
  assert.equal(role(pitchClass(4, 5), em).deg, "♭3");   // D string 5th fret = G
  assert.equal(role(pitchClass(2, 10), d).deg, "5");    // B string 10th fret = A over D
  assert.equal(parseChord("N"), null);
});

test("E minor pentatonic box 3 matches the standard shape", () => {
  const b = boxShape(4, 3, 5);
  assert.deepEqual(b.shape, { 1: [5, 7], 2: [5, 8], 3: [4, 7], 4: [5, 7], 5: [5, 7], 6: [5, 7] });
});

test("box 1 sits at the root, and an octave up when the hand is there", () => {
  assert.deepEqual(boxShape(4, 1, 0).shape[6], [0, 3]);
  assert.deepEqual(boxShape(4, 1, 12).shape[6], [12, 15]);
  assert.deepEqual(boxShape(9, 1, 5).shape[6], [5, 8]); // A minor pentatonic box 1 at the 5th fret
});

test("pentatonic root and box follow the notes", () => {
  const notes = [{ s: 5, f: 7 }, { s: 4, f: 5 }, { s: 4, f: 7 }, { s: 3, f: 4 }, { s: 3, f: 7 }, { s: 2, f: 5 }];
  assert.equal(pentatonicRoot(notes, [{ start: 0, end: 4, chord: "E:min" }]), 4);
  assert.equal(boxFor(4, notes, [{ s: 5, f: 7 }])!.n, 3);
  assert.equal(boxFor(4, [{ s: 2, f: 8 }, { s: 2, f: 10 }, { s: 3, f: 7 }, { s: 3, f: 9 }], [{ s: 2, f: 10 }])!.n, 4);
});

test("transposeHarte handles sharps and flats", () => {
  assert.equal(transposeHarte("D:maj", -2), "C:maj");
  assert.equal(transposeHarte("C#:min", -2), "B:min");
  assert.equal(transposeHarte("A#:7", 2), "C:7");
  assert.equal(transposeHarte("N", 2), "N");
});

test("numerals for printed chord names", () => {
  const bMinor = { tonic: 11, minor: true }, gMajor = { tonic: 7, minor: false };
  assert.deepEqual(["Bm", "F#7", "A", "E7", "G", "D", "Em"].map((c) => numeral(c, bMinor)), ["i", "V7", "VII", "IV7", "VI", "III", "iv"]);
  assert.deepEqual(["Cadd9", "Bm", "Em", "Asus2", "A13", "Dmaj7", "F#m7b5", "G5", "Esus9"].map((c) => numeral(c, gMajor)),
    ["IV", "iii", "vi", "IIsus", "II7", "Vmaj7", "viiø7", "I", "VIsus"]);
});

test("estimateKey from detected chords", () => {
  const segs = (xs: [string, number][]) => { let t = 0; return xs.map(([c, d]) => ({ start: t, end: (t += d), chord: c })); };
  assert.deepEqual(estimateKey(segs([["E:min", 4], ["D:maj", 2], ["E:min", 4], ["D:maj", 2]])), { tonic: 4, minor: true });
  assert.deepEqual(estimateKey(segs([["G:maj", 3], ["D:maj", 3], ["E:min", 3], ["C:maj", 3]])), { tonic: 7, minor: false });
});
