// Talks to the Helix through the HelixBridge for Shreddy's Tone match. Only play-along ever saves to the Helix, once.
//   node helix_tone.mjs state                 loaded preset, its snapshots, setlist names
//   node helix_tone.mjs presets <setlist>     preset names in a setlist
//   node helix_tone.mjs compare <job.json>    {clip, outDir, targets: [{setlist, slot}] | null, restore}
//   node helix_tone.mjs play-along <before>   loads the clean "Play along" preset, first saving it to an unused slot if the
//                                             Helix has none; keeps the current preset, unsaved edits included, in <before>
//   node helix_tone.mjs put-back <before>     back to that preset, if Play along is still loaded
// Prints one JSON object per line. Env: HELIX_BRIDGE_HOST, HELIX_WEB_DIR (the editor's web/ folder, for its protocol code).
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HOST = process.env.HELIX_BRIDGE_HOST || "helixbridge.local";
const WEB = process.env.HELIX_WEB_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../helix-lt-wireless-editor/web");
const load = (f) => import(pathToFileURL(path.join(WEB, f)));
const say = (o) => console.log(JSON.stringify(o));
const USB78_IN = 16, USB12_OUT = 10, MULTI_OUT = 1; // Input From / Output To values on the Helix LT

const { HelixSession } = await load("src/proto.js");
const { TCPPipe } = await load("test/tcppipe.mjs");
const { parsePreset, setIoBlob, KIND } = await load("src/preset.js");
const { decodeAll } = await load("src/mp.js");

const PLAY_ALONG = "Play along";
// Same preset? The Helix lists a preset's controllers in a different order after each write, so order is ignored there.
const meaning = (bytes) => {
  const tone = decodeAll(bytes)[2], get = (m, k) => (Array.isArray(m) ? m[k] : m?.pairs?.find(([x]) => x === k)?.[1]);
  const table = get(tone, 4);
  for (const list of Array.isArray(table) ? table : (table?.pairs ?? []).map(([, l]) => l)) if (Array.isArray(list)) list.sort((x, y) => (get(x, 0) ?? 0) - (get(y, 0) ?? 0));
  return JSON.stringify(tone, (_, v) => (v instanceof Uint8Array ? Buffer.from(v).toString("hex") : v));
};
const same = (a, b) => meaning(a) === meaning(b);
const ioOf = (b) => JSON.stringify(parsePreset(b).slots.filter((x) => x.ioSelect !== undefined).map((x) => [x.number, x.ioSelect]));
const named = (doc) => {
  const all = doc.snapshots.map((x, k) => ({ k, name: (x.name || "").trim() }));
  const used = all.filter((x) => x.name && !/^snapshot \d+$/i.test(x.name));
  return used.length ? used : [all[doc.activeSnapshot ?? 0]];
};

async function putBack(s, saved) {
  const orig = new Uint8Array(Buffer.from(saved.doc, "base64")), now = await s.presetInfo();
  if (now.setlist !== saved.setlist || now.slot !== saved.slot) await s.selectPreset(saved.setlist, saved.slot);
  await s.writeCurrent(orig, (x) => ioOf(x) === ioOf(orig));
  const active = parsePreset(orig).activeSnapshot ?? 0;
  if ((parsePreset(await s.readCurrent()).activeSnapshot ?? 0) !== active) await s.selectSnapshot(active);
  return same(await s.readCurrent(), orig);
}

async function reamp(clip) {
  const r = await fetch(`http://${HOST}/reamp?out=7&rec=1&tail=300`, { method: "POST", body: clip, signal: AbortSignal.timeout(120000) });
  if (!r.ok) throw new Error(`The bridge refused to replay: ${(await r.text()).trim()}`);
  return Buffer.from(await r.arrayBuffer());
}

async function compare(s, job) {
  // Left over from a compare that was cut off (power, Wi-Fi): undo it first, if that preset is still loaded.
  const info = await s.presetInfo();
  if (existsSync(job.restore)) {
    const old = JSON.parse(readFileSync(job.restore, "utf8"));
    if (old.setlist === info.setlist && old.slot === info.slot) await putBack(s, old);
    rmSync(job.restore);
  }
  const saved = { setlist: info.setlist, slot: info.slot, doc: Buffer.from(await s.readCurrent()).toString("base64") };
  keep(job.restore, saved);
  const clip = readFileSync(job.clip), targets = job.targets?.length ? job.targets : [{ setlist: info.setlist, slot: info.slot }];
  let failed = null;
  try {
    for (const [i, t] of targets.entries()) {
      const now = await s.presetInfo();
      if (now.setlist !== t.setlist || now.slot !== t.slot) await s.selectPreset(t.setlist, t.slot);
      const { name: preset } = await s.presetInfo(), doc = await s.readCurrent(), p = parsePreset(doc);
      const ins = p.slots.filter((x) => x.kind === KIND.input && x.ioSelect), outs = p.slots.filter((x) => x.kind === KIND.output && x.ioSelect === MULTI_OUT);
      if (!ins.length || !outs.length) { say({ skipped: preset, why: "its input or output isn't set to the usual Multi" }); continue; }
      let silent = doc;
      for (const x of ins) silent = setIoBlob(silent, x.number, USB78_IN);
      for (const x of outs) silent = setIoBlob(silent, x.number, USB12_OUT);
      await s.writeCurrent(silent, (x) => ioOf(x) === ioOf(silent));
      const snaps = named(p);
      for (const [j, sn] of snaps.entries()) {
        say({ progress: `${preset} · ${sn.name}`, preset: i + 1, presets: targets.length, snapshot: j + 1, snapshots: snaps.length });
        await s.selectSnapshot(sn.k);
        const file = `cmp-${t.setlist}-${t.slot}-${sn.k}.f32`;
        writeFileSync(path.join(job.outDir, file), await reamp(clip));
        say({ result: { setlist: t.setlist, slot: t.slot, preset, k: sn.k, snapshot: sn.name, file } });
      }
    }
  } catch (e) { failed = e; }
  say({ progress: "Putting your Helix back" });
  const exact = await putBack(s, saved);
  rmSync(job.restore);
  say({ restored: exact });
  if (failed) throw failed;
}

const keep = (file, o) => { writeFileSync(`${file}.tmp`, JSON.stringify(o)); renameSync(`${file}.tmp`, file); };

/** An unused slot in the last user setlist that has one: named "New Preset" and with no blocks in it. */
async function unusedSlot(s, lists) {
  for (const [setlist, names] of [...lists].reverse()) for (const [slot, name] of names.entries()) {
    if (name !== "New Preset") continue;
    const doc = await s.readStored(setlist, slot);
    if (!doc || !parsePreset(doc).slots.some((x) => x.kind === KIND.block)) return { setlist, slot };
  }
  throw new Error("There's no unused preset slot in your user setlists. Empty one, then try again.");
}

async function playAlong(s, before) {
  const info = await s.presetInfo();
  if (info.name === PLAY_ALONG) return say({ loaded: info.name });
  keep(before, { setlist: info.setlist, slot: info.slot, doc: Buffer.from(await s.readCurrent()).toString("base64") });
  const lists = [];
  for (const l of await s.setlists()) if (!/factory|template/i.test(l.name)) lists.push([l.index, await s.presets(l.index)]);
  const home = lists.find(([, names]) => names.includes(PLAY_ALONG));
  if (home) await s.selectPreset(home[0], home[1].indexOf(PLAY_ALONG));
  else {
    const { planHlx, applyHlx } = await load("src/hlx.js"), { useCatalog } = await load("src/catalog.js");
    useCatalog(JSON.parse(readFileSync(path.join(WEB, "src/catalog.json"), "utf8")));
    const plan = planHlx({ meta: { name: PLAY_ALONG }, tone: { dsp0: {
      block0: { "@model": "HD2_AmpUSDeluxeNrm", "@position": 3, "@path": 0, "@enabled": true, "@cab": "cab0", Drive: 0.3 },
      cab0: { "@model": "HD2_Cab1x12USDeluxe" },
    } } });
    if (plan.skipped.length || plan.blocks.length !== 1) throw new Error("Couldn't build the Play along preset");
    try {
      const slot = await unusedSlot(s, lists);
      await applyHlx(s, slot.setlist, slot.slot, plan);
      const doc = parsePreset(await s.readCurrent()), now = await s.presetInfo();
      if (now.name !== PLAY_ALONG || !doc.slots.some((x) => x.kind === KIND.block)) throw new Error("The Play along preset didn't save properly");
    } catch (e) { await putBack(s, JSON.parse(readFileSync(before, "utf8"))); rmSync(before); throw e; }
  }
  say({ loaded: PLAY_ALONG, created: !home });
}

const [cmd, arg] = process.argv.slice(2);
let pipe, s, alive;
try {
  // Right after another client (the editor) lets go, the Helix can ignore the first session.
  for (let tries = 1; !s; tries++) {
    pipe = await TCPPipe.connect(HOST);
    try { s = await HelixSession.open(pipe); } catch (e) {
      pipe.close?.();
      if (tries === 3) throw new Error(`The Helix didn't answer (${e.message}). Close the HelixBridge editor and try again.`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  alive = setInterval(() => s.poll().catch(() => {}), 1000); // keeps the session open while audio plays
  if (cmd === "state") {
    const info = await s.presetInfo(), doc = parsePreset(await s.readCurrent());
    say({ setlist: info.setlist, slot: info.slot, name: info.name, snapshots: named(doc), setlists: await s.setlists() });
  } else if (cmd === "presets") say({ presets: await s.presets(Number(arg)) });
  else if (cmd === "compare") await compare(s, JSON.parse(readFileSync(arg, "utf8")));
  else if (cmd === "play-along") await playAlong(s, arg);
  else if (cmd === "put-back") {
    const there = existsSync(arg) && (await s.presetInfo()).name === PLAY_ALONG;
    const exact = !there || (await putBack(s, JSON.parse(readFileSync(arg, "utf8"))));
    if (existsSync(arg)) rmSync(arg);
    say({ name: (await s.presetInfo()).name, exact });
  } else throw new Error(`unknown command ${cmd}`);
} catch (e) {
  say({ error: e.message }); process.exitCode = 1;
} finally {
  clearInterval(alive);
  await s?.close().catch(() => {});
  pipe?.close?.(); // also when opening the session failed, or this process would keep the bridge to itself
}
