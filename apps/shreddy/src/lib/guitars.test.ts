import { test } from "node:test";
import assert from "node:assert/strict";
import { LAYOUTS, isLayout, pickupsOf } from "./guitars";

test("an HSS guitar has a bridge humbucker and a neck single coil", () => {
  const p = pickupsOf({ id: "1", name: "Strat", layout: "HSS" });
  assert.equal(p[0], "Bridge humbucker"); assert.equal(p.at(-1), "Neck single coil"); assert.equal(p.length, 5);
});
test("pickup names are unique within a layout, and junk is not a layout", () => {
  for (const l of Object.values(LAYOUTS)) assert.equal(new Set(l.pickups).size, l.pickups.length);
  assert.equal(isLayout("toString"), false); assert.equal(isLayout("HH"), true);
});
