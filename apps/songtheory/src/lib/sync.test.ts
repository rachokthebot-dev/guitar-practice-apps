import { test } from "node:test";
import assert from "node:assert/strict";
import { stepAt, syncFits } from "./sync-types";
import { validateLesson } from "./lesson";

const l = { t: [10, 11, 12], end: 13, ok: true, nudge: 0 };

test("the lit step is the last one that has started, with the nudge applied", () => {
  assert.deepEqual([9, 10, 10.99, 11, 12.5].map((t) => stepAt(l, t)), [0, 0, 0, 1, 2]);
  assert.equal(stepAt({ ...l, nudge: 0.1 }, 11.05), 0);
});

test("timing is ignored once the lesson's steps have changed", () => {
  const s = { status: "ready" as const, audio: "a.mp3", confidence: 2, licks: [l] };
  assert.ok(syncFits(s, [{ steps: [1, 2, 3] }]));
  assert.ok(!syncFits(s, [{ steps: [1, 2] }]));
  assert.ok(!syncFits({ status: "failed", message: "" }, [{ steps: [1, 2, 3] }]));
});

test("fingers need one per note, and 0 only on open strings", () => {
  const lick = { short: "a", title: "a", where: "a", bars: [1, 1], key: "E", scale: "pent", prog: [[0, "E", "I"]], progSrc: "a", hook: "a", tip: "a", body: ["x", "y"], steps: [{ n: [[1, 0], [2, 5]], d: 8 }] };
  const check = (fingers: unknown) => validateLesson({ version: 2, song: "s", artist: "a", tempo: 90, timeSig: 4, key: "E", bigIdea: "x", rules: ["a", "b", "c"], notes: [], licks: [{ ...lick, fingers }] }).errors.length;
  assert.equal(check([[0, 1]]), 0);
  assert.ok(check([[1, 1]]));
  assert.ok(check([[0]]));
  assert.ok(check([[0, 1], [1]]));
});
