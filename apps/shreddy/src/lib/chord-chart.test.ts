import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "fs";
import path from "path";
import { buildChordChart, chordChartText, formatChord, romanNumeral, songKeyFromChords } from "./chord-chart";

const FIX = path.join(__dirname, "__fixtures__", "chords");

// Fixtures: real Beat This! + ChordMini output for 6 songs; expectedText is the validated Python prototype's chart.
for (const f of readdirSync(FIX)) {
  test(`chart matches validated prototype: ${f}`, () => {
    const d = JSON.parse(readFileSync(path.join(FIX, f), "utf-8"));
    assert.equal(chordChartText(buildChordChart(d.downbeats, d.chords, d.sections)), d.expectedText);
  });
}

test("Hotel California verse reads | Bm | F#7 | A | E7 | G | D | Em | F#7 |", () => {
  const d = JSON.parse(readFileSync(path.join(FIX, "hotel.json"), "utf-8"));
  const verse = buildChordChart(d.downbeats, d.chords, d.sections).sections.find((s) => s.name === "Verse 1")!;
  const cells = verse.bars.slice(8, 16).map((b) => b.chords.map((c) => formatChord(c)).join(" "));
  assert.deepEqual(cells, ["Bm", "F#7", "A", "E7", "G", "D", "Em", "F#7"]);
});

test("formatChord spells and transposes", () => {
  assert.equal(formatChord("D:maj/3"), "D/F#");
  assert.equal(formatChord("B:hdim7"), "Bm7b5");
  assert.equal(formatChord("N"), "N.C.");
  assert.equal(formatChord("B:min", false, 2), "C#m");
  assert.equal(formatChord("C#:maj", true), "Db");
});

import { notesWithChart } from "./process-chords";

test("notesWithChart appends once and never rewrites existing notes", () => {
  assert.equal(notesWithChart("", "Chords (key: A minor)\nVerse  | Am |"), "Chords (key: A minor)\nVerse  | Am |");
  assert.equal(notesWithChart("my tips\n", "Chords (key: A minor)"), "my tips\n\nChords (key: A minor)");
  assert.equal(notesWithChart("my tips", "C"), "my tips\n\nC");
  assert.ok(notesWithChart("tips  \n", "C")!.startsWith("tips  \n"));
  assert.equal(notesWithChart("x\nChords (key: E major)\n| E |", "Chords (key: A minor)"), null);
});

test("songKeyFromChords gives Shreddy's key format", () => {
  const key = (f: string) => songKeyFromChords(JSON.parse(readFileSync(path.join(FIX, f), "utf-8")).chords);
  assert.equal(key("hotel.json"), "B Minor");
  assert.equal(key("teen.json"), "F Minor");
  assert.equal(key("werewolf.json"), "G Major");
  assert.equal(songKeyFromChords([{ start: 0, end: 1, chord: "N" }]), null);
});

test("romanNumeral: Hotel California in B minor, pop in G major", () => {
  const b = 11;
  assert.deepEqual(["B:min", "F#:7", "A:maj", "E:7", "G:maj", "D:maj", "E:min", "N"].map((c) => romanNumeral(c, b, true)),
    ["i", "V7", "VII", "IV7", "VI", "III", "iv", "–"]);
  assert.deepEqual(["G:maj", "D:maj", "E:min", "C:maj", "A:min7", "F#:hdim7", "F:maj"].map((c) => romanNumeral(c, 7, false)),
    ["I", "V", "vi", "IV", "ii7", "viiø7", "♭VII"]);
  assert.equal(romanNumeral("A:sus4", 7, false), "IIsus");
});
