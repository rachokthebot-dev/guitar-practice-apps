import { test } from "node:test";
import assert from "node:assert/strict";
import { IN_KEY, INTERVALS, intervalChoices, intervalKey, intervalPairs, pickInterval } from "./intervals";
import { midiAt, pcAt } from "./fretboard";
import { roomHook } from "./notes";

const all = INTERVALS.map((i) => i.semis);

test("every interval is reachable from every root, both notes in one four-fret box", () => {
  for (let pc = 0; pc < 12; pc++) {
    const pairs = intervalPairs(pc, all);
    assert.deepEqual([...new Set(pairs.map((p) => p.semis))].sort((a, b) => a - b), all, `root ${pc}`);
    for (const p of pairs) {
      assert.equal(pcAt(p.root), pc);
      assert.equal(midiAt(p.target) - midiAt(p.root), p.semis);
      for (const f of [p.root.fret, p.target.fret]) assert.ok(f >= p.box && f <= p.box + 3, `fret ${f} outside box ${p.box}–${p.box + 3}`);
      assert.ok(p.target.fret >= 0 && p.target.fret <= 12 && p.box >= 0 && p.box <= 9);
    }
  }
});

test("in-key mode only asks the intervals of the major scale", () => {
  assert.ok(intervalPairs(9, IN_KEY).every((p) => IN_KEY.includes(p.semis)));
});

test("weak intervals come up more often, and never twice in a row", () => {
  const pairs = intervalPairs(0, all), miss = { correct: false, ms: 3000 }, ok = { correct: true, ms: 500 };
  const h = Object.fromEntries(all.map((s) => [intervalKey(s), s === 6 ? [miss, miss, miss] : [ok, ok, ok]]));
  let last: number | null = null, tt = 0;
  for (let i = 0; i < 600; i++) {
    const q = pickInterval(pairs, h, last);
    assert.notEqual(q.semis, last);
    if (q.semis === 6) tt++;
    last = q.semis;
  }
  assert.ok(tt > 150, `tritone asked ${tt}/600`);
});

test("interval choices: k distinct options, the right one included, from the allowed set", () => {
  for (const k of [2, 4, 7, 12])
    for (const set of [IN_KEY, all])
      for (const s of set) {
        // in the key there are 7 intervals, so 12 shows all 7
        const c = intervalChoices(s, k, set), n = Math.min(k, set.length);
        assert.equal(c.length, n);
        assert.equal(new Set(c).size, n);
        assert.ok(c.includes(s) && c.every((x) => set.includes(x)));
      }
});

test("hooks count from the nearest landmark on the string", () => {
  assert.equal(roomHook({ string: 6, fret: 1 }), "1 fret above E at the nut.");
  assert.equal(roomHook({ string: 5, fret: 7 }), "E is on the fret-7 dot of string 5.");
  assert.equal(roomHook({ string: 6, fret: 10 }), "2 frets below E at fret 12.");
  assert.match(roomHook({ string: 3, fret: 4 }), /1 fret below C at fret 5/);
});
