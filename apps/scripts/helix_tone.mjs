// Talks to the Helix through the HelixBridge for Shreddy's Tone match. Edit buffer only: nothing is ever saved.
//   node helix_tone.mjs state                 loaded preset, its snapshots, setlist names
//   node helix_tone.mjs presets <setlist>     preset names in a setlist
//   node helix_tone.mjs compare <job.json>    {clip, outDir, targets: [{setlist, slot}] | null, restore}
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

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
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
  writeFileSync(`${job.restore}.tmp`, JSON.stringify(saved)); renameSync(`${job.restore}.tmp`, job.restore);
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

const [cmd, arg] = process.argv.slice(2);
let s, alive;
try {
  s = await HelixSession.open(await TCPPipe.connect(HOST));
  alive = setInterval(() => s.poll().catch(() => {}), 1000); // keeps the session open while audio plays
  if (cmd === "state") {
    const info = await s.presetInfo(), doc = parsePreset(await s.readCurrent());
    say({ setlist: info.setlist, slot: info.slot, name: info.name, snapshots: named(doc), setlists: await s.setlists() });
  } else if (cmd === "presets") say({ presets: await s.presets(Number(arg)) });
  else if (cmd === "compare") await compare(s, JSON.parse(readFileSync(arg, "utf8")));
  else throw new Error(`unknown command ${cmd}`);
} catch (e) {
  say({ error: e.message }); process.exitCode = 1;
} finally { clearInterval(alive); await s?.close().catch(() => {}); }
