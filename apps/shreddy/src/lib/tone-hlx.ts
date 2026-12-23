// A song's preset as HX Edit's .hlx data, for loading in the HelixBridge editor. Same sound path as scripts/helix_tone.mjs.
import type { songPreset } from "./tone-path";

type Preset = ReturnType<typeof songPreset>;
type Node = Record<string, unknown>;
// block name: [dsp, position, model, cab]; the amp models come from the preset
const PATH: Record<string, [0 | 1, number, string?]> = {
  wah: [0, 0, "HD2_WahFasselMono"], comp: [0, 1, "HD2_CompressorLAStudioCompMono"], boost: [0, 2, "HD2_DistScream808Mono"], drive: [0, 3, "HD2_DistMinotaurMono"], clean: [0, 4],
  dirty: [1, 0], eq: [1, 1, "HD2_EQParametricStereo"], mod: [1, 2, "HD2_ChorusStereo"], delay: [1, 3, "HD2_DelaySimpleDelayStereo"], reverb: [1, 4, "HD2_ReverbPlateStereo"],
};
const PER_SNAPSHOT = 19; // HX Edit's controller number for "Snapshots"

export function toHlx(name: string, p: Preset) {
  const dsps: Record<string, Node>[] = [{ inputA: { "@input": 1 }, outputA: { "@output": 2 } }, { inputA: { "@input": 0 }, outputA: { "@output": 1 } }];
  const key = (block: string) => (block === "input" ? "inputA" : `block${PATH[block][1]}`), dsp = (block: string) => (block === "input" ? 0 : PATH[block][0]);
  for (const [block, [d, position, model]] of Object.entries(PATH)) {
    const amp = block === "clean" || block === "dirty" ? p.amps[block] : null;
    dsps[d][`block${position}`] = { "@model": amp?.amp ?? model, "@position": position, "@path": 0, "@enabled": !!p.snapshots[0].set[block]?.on, ...(amp ? { "@cab": "cab0" } : {}) };
    if (amp) dsps[d].cab0 = { "@model": amp.cab };
  }
  const controller: Record<string, Record<string, Node>> = {}, tone: Node = {};
  p.snapshots.forEach((s, i) => {
    const blocks: Record<string, Record<string, boolean>> = { dsp0: {}, dsp1: {} }, controllers: Record<string, Record<string, Node>> = { dsp0: {}, dsp1: {} };
    for (const block of Object.keys(PATH)) blocks[`dsp${dsp(block)}`][key(block)] = !!s.set[block]?.on;
    for (const [block, knobs] of Object.entries(s.set)) for (const [knob, value] of Object.entries(knobs)) {
      if (knob === "on") continue;
      const d = `dsp${dsp(block)}`, k = key(block);
      (controllers[d][k] ??= {})[knob] = { "@value": value };
      ((controller[d] ??= {})[k] ??= {})[knob] = { "@controller": PER_SNAPSHOT };
      dsps[dsp(block)][k][knob] ??= value;
    }
    tone[`snapshot${i}`] = { "@name": s.name, blocks, controllers };
  });
  return { schema: "L6Preset", version: 6, data: { meta: { name, application: "Shreddy" }, tone: { ...tone, dsp0: dsps[0], dsp1: dsps[1], controller, global: { "@current_snapshot": 0 } } } };
}
