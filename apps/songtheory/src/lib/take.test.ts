import { test } from "node:test";
import assert from "node:assert/strict";
import type { Lick } from "./lesson";
import { takePlan } from "./take";

test("a lick keeps its place in the bar, and only what can be heard is checked", () => {
  const l = { bars: [1, 1], beat: 2, steps: [{ n: [[1, 12]], d: 1, rest: 1 }, { n: [[2, 12]], d: 1, b: 2 }, { n: [[2, 10]], d: 1, t: "p" }, { n: [[1, 0], [2, 0]], d: 1 }] } as unknown as Lick;
  const p = takePlan(l, 60, 4);
  assert.deepEqual(p.notes.map((n) => n.beat), [2.5, 3, 3.5, 4]);
  assert.equal(p.length, 4.5);
  assert.deepEqual(p.notes.map((n) => n.midi), [76, [71, 72, 73], 69, null]);
  assert.deepEqual(p.notes.map((n) => n.soft), [false, false, true, false]);
});
