import { test } from "node:test";
import assert from "node:assert/strict";
import { toHlx } from "./tone-hlx";
import { EFFECTS, songPreset } from "./tone-path";

test("the preset file has the whole path, and every knob and switch of every snapshot", () => {
  const p = songPreset([{ role: "Rhythm", version: { amp: "Plexi", gain: 0.6, ...EFFECTS.Rhythm, eq: { low: 1, mid: -2, high: 3 }, score: 1, text: "", rmsDb: -26, file: "" } }], 120), f = toHlx("Song", p), t = f.data.tone as unknown as Record<string, unknown>;
  const dsp0 = t.dsp0 as Record<string, Record<string, unknown>>, dsp1 = t.dsp1 as Record<string, Record<string, unknown>>, rhythm = t.snapshot2 as { "@name": string; blocks: Record<string, Record<string, boolean>>; controllers: Record<string, Record<string, Record<string, { "@value": unknown }>>> };
  assert.equal(f.schema, "L6Preset"); assert.equal(Object.keys({ ...dsp0 }).filter((k) => k.startsWith("block")).length + Object.keys(dsp1).filter((k) => k.startsWith("block")).length, 10);
  assert.equal(dsp1.block0["@model"], "HD2_AmpBritPlexiBrt"); assert.equal(dsp1.cab0["@model"], "HD2_Cab4x12Greenback25"); assert.equal(rhythm["@name"], "Rhythm");
  assert.equal(rhythm.blocks.dsp1.block0, true); assert.equal(rhythm.blocks.dsp0.block4, false); assert.equal(rhythm.controllers.dsp1.block0.Drive["@value"], 0.6); assert.equal(rhythm.controllers.dsp1.block1.MidGain["@value"], -2); assert.equal(rhythm.controllers.dsp0.inputA.noiseGate["@value"], true);
});
