// Talks to the Helix through the HelixBridge for Shreddy's Tone match. Only align's preset
// command saves anything to the Helix.
//   node helix_tone.mjs state                 loaded preset, its snapshots, setlist names
//   node helix_tone.mjs presets <setlist>     preset names in a setlist
//   node helix_tone.mjs compare <job.json>    {clip, outDir, targets: [{setlist, slot}] | null, restore}
//   node helix_tone.mjs put-back <before>     back to the preset that was loaded before a song's preset, if that is still loaded
//   node helix_tone.mjs align <restore>       the standard sound path, driven by JSON commands on stdin (see align below)
// Prints one JSON object per line. Env: HELIX_BRIDGE_HOST, HELIX_WEB_DIR (the editor's web/ folder, for its protocol code).
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const HOST = process.env.HELIX_BRIDGE_HOST || "helixbridge.local";
const WEB = process.env.HELIX_WEB_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../helix-lt-wireless-editor/web");
const load = (f) => import(pathToFileURL(path.join(WEB, f)));
const say = (o) => console.log(JSON.stringify(o));
const USB78_IN = 16, USB12_OUT = 10, MULTI_OUT = 1; // Input From / Output To values on the Helix LT

const { HelixSession } = await load("src/proto.js");
const { TCPPipe } = await load("test/tcppipe.mjs");
const { parsePreset, setIoBlob, KIND } = await load("src/preset.js");
const { decodeAll, Reader } = await load("src/mp.js");
const skip = (doc, pos) => { const r = new Reader(doc, pos); r.read(); return r.pos; }; // the end of the value at pos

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

/** Unsaved changes in the loaded preset? Being on another snapshot than the stored one doesn't count. */
function isEdited(now, was) {
  const k = now.activeSnapshot, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), fromStart = k === was.activeSnapshot;
  const snapshot = was.snapshots[k];
  if (now.snapshots.some((x, i) => i !== k && i !== was.activeSnapshot && !eq([x.name, x.enabled, [...x.values]], [was.snapshots[i].name, was.snapshots[i].enabled, [...was.snapshots[i].values]]))) return true;
  return now.slots.some((x, i) => {
    const y = was.slots[i];
    if (x.number !== y.number || x.kind !== y.kind || x.model !== y.model || x.ioSelect !== y.ioSelect) return true;
    if (x.kind === KIND.empty) return false;
    if (x.kind === KIND.block && x.enabled !== (fromStart ? y.enabled : snapshot.enabled[x.number])) return true;
    return (x.values ?? []).some((v, p) => { const place = was.controlled.get(`${x.number}:${p}`); return !eq(v, fromStart || place === undefined ? y.values[p] : snapshot.values.get(place)); });
  });
}

async function putBack(s, saved) {
  const orig = new Uint8Array(Buffer.from(saved.doc, "base64")), now = await s.presetInfo();
  if (now.setlist !== saved.setlist || now.slot !== saved.slot) await s.selectPreset(saved.setlist, saved.slot);
  await s.writeCurrent(orig, (x) => ioOf(x) === ioOf(orig));
  const active = parsePreset(orig).activeSnapshot ?? 0;
  if ((parsePreset(await s.readCurrent()).activeSnapshot ?? 0) !== active) await s.selectSnapshot(active);
  return same(await s.readCurrent(), orig);
}

let fast = null, kept = null; // does the bridge take 16-bit audio and remember a clip? which clip has it got?
/** Plays float32 audio through the Helix and returns what comes back, as float32. The same clip is only sent once. */
async function reamp(clip) {
  fast ??= await fetch(`http://${HOST}/status.json`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).then((o) => o.reamp >= 2, () => false);
  const ask = (query, body) => fetch(`http://${HOST}/reamp?out=7&rec=1&tail=300${query}`, { method: "POST", body, signal: AbortSignal.timeout(120000) });
  let r;
  if (!fast) r = await ask("", clip);
  else {
    if (kept?.equals(clip)) r = await ask("&fmt=16&reuse=1");
    if (!r || r.status === 410) { // not sent yet, or the bridge restarted
      const x = new Float32Array(new Uint8Array(clip).buffer);
      r = await ask("&fmt=16&keep=1", Buffer.from(Int16Array.from(x, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32768)))).buffer));
    }
  }
  if (!r.ok) throw new Error(`The bridge refused to replay: ${(await r.text()).trim()}`);
  const back = Buffer.from(await r.arrayBuffer());
  if (!fast) return back;
  kept = Buffer.from(clip);
  const y = new Int16Array(new Uint8Array(back).buffer);
  return Buffer.from(Float32Array.from(y, (v) => v / 32768).buffer);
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

/** Where a value sits in a preset document. path: map keys and array positions, from the third top-level item down. */
function find(doc, path) {
  let pos = skip(doc, skip(doc, 0));
  for (const key of path) {
    const t = doc[pos], map = (t & 0xf0) === 0x80 || t === 0xde, list = (t & 0xf0) === 0x90 || t === 0xdc;
    if (!map && !list) return -1;
    const long = t === 0xde || t === 0xdc, n = long ? (doc[pos + 1] << 8) | doc[pos + 2] : t & 0x0f;
    let at = pos + (long ? 3 : 1), hit = -1;
    for (let i = 0; i < n && hit < 0; i++) {
      if (map) { const value = skip(doc, at); if ((doc[at] <= 0x7f ? doc[at] : doc[at] === 0xcc ? doc[at + 1] : -1) === key) hit = value; else at = skip(doc, value); }
      else if (i === key) hit = at; else at = skip(doc, at);
    }
    if (hit < 0) return -1;
    pos = hit;
  }
  return pos;
}
/**
 * The document with one snapshot's knobs and on/off states filled in, or null if it can't be done in place. Not for the active
 * snapshot, whose live state is kept elsewhere. Sending this once replaces hundreds of single-knob messages.
 */
function fillSnapshot(doc, k, set, index) {
  const p = parsePreset(doc), out = doc.slice(), view = new DataView(out.buffer), snap = p.snapshots[k];
  if (!snap || p.activeSnapshot === k) return null;
  const places = [...snap.values.keys()];
  for (const [block, vals] of Object.entries(set)) for (const [key, v] of Object.entries(vals)) {
    const n = at(block), place = key === "on" ? null : p.controlled.get(`${n}:${index(block, key)[0]}`);
    const pos = key === "on" ? find(out, [10, 10, k, 3, n, 1]) : place === undefined ? -1 : find(out, [10, 10, k, 2, places.indexOf(place), 2]);
    if (pos < 0) return null;
    if (typeof v === "boolean" && (out[pos] === 0xc2 || out[pos] === 0xc3)) out[pos] = v ? 0xc3 : 0xc2;
    else if (typeof v === "number" && out[pos] === 0xca) view.setFloat32(pos + 1, v);
    else return null;
  }
  return out;
}
const snapshotState = (doc, k) => { const x = parsePreset(doc).snapshots[k]; return JSON.stringify([x.enabled, [...x.values]]); };

/** An unused slot in the last user setlist that has one: named "New Preset" and with no blocks in it. */
async function unusedSlot(s, lists) {
  for (const [setlist, names] of [...lists].reverse()) for (const [slot, name] of names.entries()) {
    if (name !== "New Preset") continue;
    const doc = await s.readStored(setlist, slot);
    if (!doc || !parsePreset(doc).slots.some((x) => x.kind === KIND.block)) return { setlist, slot };
  }
  throw new Error("There's no unused preset slot in your user setlists. Empty one, then try again.");
}

// The standard sound path: [block position, model]. DSP 1 holds the first five, DSP 2 the rest. Amp models change per song.
const PATH = {
  wah: [1, "HD2_WahFasselMono"], comp: [2, "HD2_CompressorLAStudioCompMono"], boost: [3, "HD2_DistScream808Mono"], drive: [4, "HD2_DistMinotaurMono"],
  clean: [5, "HD2_AmpUSDoubleNrm", "HD2_Cab2x12DoubleC12N"], dirty: [21, "HD2_AmpBrit2204", "HD2_Cab4x121960T75"],
  eq: [22, "HD2_EQParametricStereo"], mod: [23, "HD2_ChorusStereo"], delay: [24, "HD2_DelaySimpleDelayStereo"], reverb: [25, "HD2_ReverbPlateStereo"],
};
const SNAPSHOTS = 19; // controller source: a value per snapshot
const INPUT = { input: [0, "HD2_AppDSPFlow1Input"] }; // the noise gate lives in the Input block
const at = (block) => (PATH[block] ?? INPUT[block])[0];

/**
 * Builds the path in the edit buffer of an unused slot, silently, and tries settings on it. One JSON command per line:
 *   {model: {block, amp, cab}}  {set: {block: {on, Param: value}}}  {reamp: {clip, out}}
 *   {preset: {name, own, amps: {clean, dirty}, snapshots: [{name, set}], apply: [index], show, before}}
 * The first two work on a scratch copy. preset writes the song's own preset: a new one in an unused slot, or, when `own` still
 * holds a preset with this name, only the snapshots in `apply`. It stays loaded on snapshot `show`; what was loaded goes to `before`.
 * Each is answered with {ok}. When stdin ends the Helix goes back to where it was, unless the song's preset was loaded.
 */
async function align(s, restore) {
  const { useCatalog } = await load("src/catalog.js"), { renameSnapshotBlob } = await load("src/preset.js");
  const catalog = JSON.parse(readFileSync(path.join(WEB, "src/catalog.json"), "utf8")); useCatalog(catalog);
  const id = (sym) => { const i = catalog.syms.indexOf(sym); if (i < 0 || !catalog.models[i]) throw new Error(`The Helix editor doesn't know ${sym}`); return i; };
  const models = { input: INPUT.input[1] };
  const info = await s.presetInfo();
  if (existsSync(restore)) {
    const old = JSON.parse(readFileSync(restore, "utf8"));
    if (/^new preset$/i.test(info.name)) await putBack(s, old); // a run was cut off with the scratch slot loaded
    rmSync(restore);
  }
  const was = await s.presetInfo(), saved = { setlist: was.setlist, slot: was.slot, doc: Buffer.from(await s.readCurrent()).toString("base64") };
  keep(restore, saved);
  const freeSlot = async () => {
    const lists = [];
    for (const l of await s.setlists()) if (!/factory|template/i.test(l.name)) lists.push([l.index, await s.presets(l.index), l.name]);
    // song presets live together: in a setlist the user has named for them, else in the last user setlist
    lists.sort((a, b) => /shreddy|tone match/i.test(a[2]) - /shreddy|tone match/i.test(b[2]));
    return unusedSlot(s, lists);
  };
  let done = false, built = false;

  const index = (block, key) => {
    const p = catalog.models[id(models[block])][2], i = p.findIndex((x) => x[0] === key);
    if (i < 0) throw new Error(`${models[block]} has no ${key}`);
    return [i, p[i][2] === 1];
  };
  const sent = new Map(); // scratch copy: what each knob was last set to, so only changes are sent
  const model = async (block, amp, cab) => { if (models[block] === amp) return; await s.setModel(PATH[block][0], id(amp), cab ? id(cab) : null); models[block] = amp; for (const k of sent.keys()) if (k.startsWith(`${block}:`)) sent.delete(k); };
  const set = async (all) => {
    for (const [block, vals] of Object.entries(all)) for (const [k, v] of Object.entries(vals)) {
      if (built && sent.get(`${block}:${k}`) === v) continue;
      if (k === "on") await s.setEnabled(at(block), v);
      else { const [i, isFloat] = index(block, k); await s.setParam(at(block), i, v, isFloat); }
      if (built) sent.set(`${block}:${k}`, v);
    }
  };
  const build = async (slot, silent) => {
    await s.selectPreset(slot.setlist, slot.slot);
    for (const k of Object.keys(PATH)) delete models[k];
    sent.clear();
    // routing first: from here on a scratch copy ignores the guitar and stays off the speakers
    await s.setRouting(0, silent ? USB78_IN : 1, false); await s.setRouting(29, silent ? USB12_OUT : MULTI_OUT, true); await s.setRouting(9, 2, true);
    for (const [block, [n, sym, cab]] of Object.entries(PATH)) { await model(block, sym, cab); await s.setEnabled(n, false); }
  };
  const preset = async ({ name, own, amps, snapshots, apply, show, before }) => {
    // Loading a preset also undoes unsaved changes to it and leaves it on Record, its first snapshot.
    if (own && own.name !== name && (await s.presets(own.setlist))[own.slot] === own.name) { await s.renamePreset(own.setlist, own.slot, name); if (was.setlist === own.setlist && was.slot === own.slot) was.name = name; }
    // To record on a preset that's already loaded, only switch to Record, so unsaved changes to it stay.
    if (own && !apply.length && was.name === name && was.setlist === own.setlist && was.slot === own.slot) {
      await s.selectSnapshot(show); done = true; rmSync(restore);
      return { ...own, name };
    }
    const exists = !!own && (await s.selectPreset(own.setlist, own.slot)).name === name;
    const slot = exists ? { setlist: own.setlist, slot: own.slot } : await freeSlot();
    let doc = exists ? await s.readCurrent() : null;
    let todo = apply;
    if (exists) {
      const now = parsePreset(doc).slots;
      for (const [block, [n, sym]] of Object.entries(PATH)) {
        const m = now.find((x) => x.number === n)?.model;
        if (m === undefined || (!amps[block] && m !== id(sym) && block !== "clean" && block !== "dirty")) throw new Error(`"${name}" no longer has the standard sound path. Rename it on the Helix to keep it, and Shreddy will make a new one.`);
        models[block] = catalog.syms[m];
      }
    } else await build(slot, false);
    for (const [block, a] of Object.entries(amps)) if (models[block] !== a.amp) {
      await model(block, a.amp, a.cab);
      doc = null;
      todo = snapshots.map((_, i) => i).filter((i) => todo.includes(i) || snapshots[i].set[block].on); // a new amp resets its own knobs
    }
    if (!exists) todo = snapshots.map((_, i) => i);
    if (todo.length) {
      doc ??= await s.readCurrent();
      const { assigned } = parsePreset(doc);
      const knobs = new Set(snapshots.flatMap((x) => Object.entries(x.set).flatMap(([b, v]) => Object.keys(v).filter((k) => k !== "on").map((k) => `${b}:${k}`))));
      for (const k of knobs) {
        const [block, key] = k.split(":"), n = at(block), [i] = index(block, key);
        if (assigned.get(`${n}:${i}`) === SNAPSHOTS) continue;
        try { await s.setSnapshotControlled(n, i, true); doc = null; } catch (e) {
          if (block !== "input") throw e;
          for (const x of snapshots) delete x.set.input; // no gate per snapshot on this Helix: leave the gate alone
        }
      }
      if (exists) doc ??= await s.readCurrent(); else doc = null;
      // A swapped amp comes switched on in the active snapshot, which is Record here. Record's amps must stay clean only.
      if (doc) for (const block of ["clean", "dirty"]) {
        const on = snapshots[0].set[block].on;
        if (parsePreset(doc).slots.find((x) => x.number === PATH[block][0])?.enabled !== on) { await s.setEnabled(PATH[block][0], on); doc = await s.readCurrent(); }
      }
      const slow = [];
      for (const i of todo) { const next = doc && fillSnapshot(doc, i, snapshots[i].set, index); if (next) doc = next; else slow.push(i); }
      if (doc && slow.length < todo.length) {
        const fast = todo.filter((i) => !slow.includes(i)), want = fast.map((i) => snapshotState(doc, i));
        await s.writeCurrent(doc, (b) => fast.every((i, n) => snapshotState(b, i) === want[n]));
      }
      for (const i of slow) {
        await s.selectSnapshot(i);
        // each snapshot has its own on/off per block, and a new preset starts with them on
        if (!exists) for (const [n] of Object.values(PATH)) await s.setEnabled(n, false);
        await set(snapshots[i].set);
      }
      if (!exists) {
        doc = await s.readCurrent();
        snapshots.forEach((x, i) => { doc = renameSnapshotBlob(doc, i, x.name); });
        await s.writeCurrent(doc, (b) => snapshots.every((x, i) => parsePreset(b).snapshots[i].name === x.name));
      }
      if (slow.length || !exists) await s.selectSnapshot(0); // the preset always opens on Record
      await s.save(slot.setlist, slot.slot, name);
      const now = await s.presetInfo();
      if (now.name !== name || now.slot !== slot.slot) throw new Error("The preset didn't save properly");
    }
    if (show || !todo.length) await s.selectSnapshot(show);
    if (before && !(saved.setlist === slot.setlist && saved.slot === slot.slot)) keep(before, { ...saved, loaded: slot });
    done = true; rmSync(restore);
    return { ...slot, name };
  };

  try {
    say({ ready: true });
    for await (const line of createInterface({ input: process.stdin })) {
      const c = JSON.parse(line);
      try {
        let ok = true;
        if (!built && !c.preset) { await build(await freeSlot(), true); built = true; }
        if (c.model) await model(c.model.block, c.model.amp, c.model.cab);
        if (c.set) await set(c.set);
        if (c.reamp) { await new Promise((r) => setTimeout(r, 250)); writeFileSync(c.reamp.out, await reamp(readFileSync(c.reamp.clip))); }
        if (c.preset) ok = await preset(c.preset);
        say({ ok });
      } catch (e) { say({ failed: e.message }); }
    }
  } finally {
    if (!done) { const exact = await putBack(s, saved); rmSync(restore); say({ restored: exact }); }
  }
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
    const info = await s.presetInfo(), bytes = await s.readCurrent(), stored = await s.readStored(info.setlist, info.slot);
    say({ setlist: info.setlist, slot: info.slot, name: info.name, edited: !stored || isEdited(parsePreset(bytes), parsePreset(stored)), snapshots: named(parsePreset(bytes)), setlists: await s.setlists() });
  } else if (cmd === "presets") say({ presets: await s.presets(Number(arg)) });
  else if (cmd === "compare") await compare(s, JSON.parse(readFileSync(arg, "utf8")));
  else if (cmd === "align") await align(s, arg);
  else if (cmd === "put-back") {
    const before = existsSync(arg) ? JSON.parse(readFileSync(arg, "utf8")) : null, now = await s.presetInfo();
    const exact = !before || now.setlist !== before.loaded.setlist || now.slot !== before.loaded.slot || (await putBack(s, before));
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
