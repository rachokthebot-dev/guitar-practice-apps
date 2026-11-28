import { test } from "node:test";
import assert from "node:assert/strict";
import { choicesFor, pickNext, statOf, weakPositions, weightOf, type History } from "./picker";
import { nameAt, positionsIn, posKey, PRESETS } from "./fretboard";

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

test("the low-strings preset is the 16 natural notes on strings 6 and 5, frets 0–12", () => {
  const pool = positionsIn(PRESETS[0].scope);
  assert.equal(pool.length, 16);
  assert.ok(pool.every((p) => !nameAt(p).includes("♯")));
});

test("mastery needs three right in a row at or under the target time", () => {
  assert.equal(statOf([{ correct: true, ms: 900 }, { correct: true, ms: 800 }]).mastered, false);
  assert.equal(statOf([{ correct: true, ms: 900 }, { correct: true, ms: 800 }, { correct: true, ms: 950 }]).mastered, true);
  assert.equal(statOf([{ correct: true, ms: 900 }, { correct: false, ms: 800 }, { correct: true, ms: 950 }]).mastered, false);
  assert.equal(statOf([{ correct: true, ms: 1900 }, { correct: true, ms: 1800 }, { correct: true, ms: 1700 }]).mastered, false);
});

test("weights: unseen > missed > slow > fast > mastered", () => {
  const missed = weightOf([{ correct: false, ms: 3000 }, { correct: true, ms: 2500 }]);
  const slow = weightOf([{ correct: true, ms: 2500 }, { correct: true, ms: 2600 }]);
  const fast = weightOf([{ correct: true, ms: 1100 }, { correct: true, ms: 1000 }]);
  const mastered = weightOf([{ correct: true, ms: 700 }, { correct: true, ms: 800 }, { correct: true, ms: 600 }]);
  assert.ok(weightOf(undefined) > missed && missed > slow && slow > fast && fast > mastered, `${missed} ${slow} ${fast} ${mastered}`);
});

test("weak spots come up far more often than mastered ones", () => {
  const pool = positionsIn(PRESETS[0].scope);
  const history: History = {};
  for (const p of pool) history[`${p.string}:${p.fret}`] = [{ correct: true, ms: 600 }, { correct: true, ms: 600 }, { correct: true, ms: 600 }];
  history["6:8"] = [{ correct: false, ms: 3000 }, { correct: false, ms: 2800 }]; // C on string 6, always missed
  const rng = seeded(3), counts: Record<string, number> = {};
  const recent: string[] = [];
  for (let i = 0; i < 2000; i++) {
    const p = pickNext(pool, history, recent, rng);
    const k = `${p.string}:${p.fret}`;
    counts[k] = (counts[k] ?? 0) + 1;
    recent.push(k);
  }
  const others = Object.entries(counts).filter(([k]) => k !== "6:8").map(([, v]) => v);
  assert.ok(counts["6:8"] > 4 * Math.max(...others), `weak ${counts["6:8"]} vs others up to ${Math.max(...others)}`);
});

test("never repeats either of the last two positions", () => {
  const pool = positionsIn(PRESETS[0].scope), rng = seeded(9), recent: string[] = [];
  for (let i = 0; i < 500; i++) {
    const k = (({ string, fret }) => `${string}:${fret}`)(pickNext(pool, {}, recent, rng));
    assert.ok(!recent.slice(-2).includes(k));
    recent.push(k);
  }
});

test("open string and fret 12 together come up about as often as one other fret", () => {
  const pool = positionsIn({ strings: [1, 2, 3, 4, 5, 6], maxFret: 12, accidentals: false }), rng = seeded(11), recent: string[] = [];
  const counts: Record<number, number> = {};
  for (let i = 0; i < 20000; i++) {
    const p = pickNext(pool, {}, recent, rng);
    counts[p.fret] = (counts[p.fret] ?? 0) + 1;
    recent.push(`${p.string}:${p.fret}`);
  }
  const per = (f: number) => pool.filter((p) => p.fret === f).length;
  const ends = (counts[0] + counts[12]) / per(0), mid = Object.entries(counts).filter(([f]) => +f % 12).reduce((a, [f, v]) => a + v / per(+f), 0) / Object.keys(counts).filter((f) => +f % 12).length;
  assert.ok(Math.abs(ends / mid - 1) < 0.2, `open+12 ${ends} vs other frets ~${Math.round(mid)}`);
});

test("choices: the right note plus near misses, no duplicates, in note order", () => {
  const rng = seeded(5);
  for (const k of [2, 4, 7, 12]) {
    for (let i = 0; i < 200; i++) {
      const p = { string: 1 + (i % 6), fret: i % 13 };
      const acc = i % 2 === 0;
      if (!acc && nameAt(p).includes("♯")) continue;
      const c = choicesFor(p, k, acc, rng);
      // naturals only have 7 notes to offer, so 12 shows all 7
      const n = Math.min(k, acc ? 12 : 7);
      assert.equal(c.length, n);
      assert.equal(new Set(c).size, n);
      assert.ok(c.includes(nameAt(p)));
      if (!acc) assert.ok(c.every((n) => !n.includes("♯")), c.join(","));
    }
  }
});

test("weak spots: missed or slow positions, never mastered or unseen ones", () => {
  const ok = { correct: true, ms: 600 }, slow = { correct: true, ms: 2500 }, miss = { correct: false, ms: 900 };
  const h = { "6:1": [ok, ok, ok], "6:3": [ok, miss, ok], "5:2": [slow, slow, slow], "4:0": [ok, ok] };
  const w = weakPositions(h).map(posKey).sort();
  assert.deepEqual(w, ["5:2", "6:3"]);
});
