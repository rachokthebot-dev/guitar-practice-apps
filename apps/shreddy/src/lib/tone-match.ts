// Match tone: sets the standard sound path to sound like the record. The take is replayed silently through the Helix with one
// amp after another; TONE3000 fingerprints pick the closest three, then gain and EQ are set for each.
import { spawn } from "child_process";
import { readFile, rm, writeFile } from "fs/promises";
import path from "path";
import readline from "readline";
import { prisma } from "./prisma";
import { TAKES_DIR } from "./paths";
import type { Song } from "@/generated/prisma/client";
import { BEFORE, HELIX_SCRIPT, HOST, beginJob, dir, guitarOf, helixTurn, listTakes, referenceClip, save, type Take } from "./tone-takes";
import { RATE, applyEq, busiestWindow, compareTone, db, decodeWav, encodeWav, levels, peak, rms } from "./tone-analysis";
import { AMPS, EFFECTS, EQ_HZ, FLAT, ROLES, eqFor, gateFor, guessRole, isAmp, knobs, NO_NAME, presetName, songPreset, closest, pickSections, shortlist, type AmpKey, type Heard, type Try, type Effects, type Role, type Version } from "./tone-path";
import { toHlx } from "./tone-hlx";
import { fingerprint, similarity } from "./tone3000";

const CLIP_SEC = 4; // as good as 6 s in tests; a try takes little longer than the clip
const NONE: Effects = { comp: false, gate: false, boost: false, delay: false, reverb: false };

/** The Helix with the standard sound path loaded in a scratch slot. Commands go one at a time; end() puts the Helix back. */
class SoundPath {
  private waiting: { ok: (v: unknown) => void; no: (e: Error) => void } | null = null;
  private error = ""; private restored: boolean | null = null;
  private closed: Promise<void>;
  private constructor(private p: ReturnType<typeof spawn>) {
    readline.createInterface({ input: p.stdout! }).on("line", (l) => {
      let o; try { o = JSON.parse(l); } catch { return; }
      if (o.error) { this.error = o.error; return; }
      if (typeof o.restored === "boolean") { this.restored = o.restored; return; }
      const w = this.waiting; this.waiting = null;
      if (o.failed) w?.no(new Error(o.failed)); else w?.ok(o.ok ?? true);
    });
    p.stdin!.on("error", () => {});
    this.closed = new Promise((r) => p.on("close", () => { this.waiting?.no(new Error(this.error || "The Helix connection was lost")); this.waiting = null; r(); }));
  }
  static async open(): Promise<SoundPath> {
    const h = new SoundPath(spawn("node", [HELIX_SCRIPT, "align", path.join(TAKES_DIR, "helix-restore.json")], { stdio: ["pipe", "pipe", "ignore"], env: { ...process.env, HELIX_BRIDGE_HOST: HOST } }));
    await h.answer();
    return h;
  }
  private answer() { return new Promise<unknown>((ok, no) => { this.waiting = { ok, no }; }); }
  send(command: object) { const a = this.answer(); this.p.stdin!.write(JSON.stringify(command) + "\n"); return a; }
  async end(): Promise<boolean> { this.p.stdin!.end(); await this.closed; return this.restored !== false; }
}

async function render(h: SoundPath, t: Take, v: Pick<Version, "amp" | "gain" | "eq" | "gateDb"> & Effects, bpm: number | null): Promise<Float32Array> {
  await h.send({ model: { block: "dirty", amp: AMPS[v.amp].amp, cab: AMPS[v.amp].cab } });
  await h.send({ set: knobs(v, "dirty", bpm) });
  const out = path.join(dir(t.id), "try.f32");
  await h.send({ reamp: { clip: path.join(dir(t.id), "match.f32"), out } });
  const raw = await readFile(out), y = new Float32Array(new Uint8Array(raw).buffer).slice(0, CLIP_SEC * RATE);
  await rm(out);
  if (db(peak(y)) < -70) throw new Error("No sound came back from the Helix");
  return y;
}

/** Runs fn with the sound path and always puts the Helix back, also after a failure. */
async function withPath(t: Take, fn: (h: SoundPath) => Promise<void>) {
  const h = await SoundPath.open();
  let restored = true;
  try { await fn(h); } finally {
    t.message = "Putting your Helix back"; await save(t).catch(() => {});
    restored = await h.end();
  }
  t.state = "ready";
  t.message = restored ? "" : "Your Helix didn't read back exactly as before. Reload the preset if it sounds off.";
}

/** What earlier matches learned about this guitar and pickup. */
async function readLibrary(t: Take): Promise<Try[]> {
  const rows = await prisma.tonePrint.findMany({ where: { guitar: t.guitar, pickup: t.pickup } });
  return rows.filter((r) => isAmp(r.amp)).map((r) => ({ amp: r.amp as AmpKey, gain: r.gain, print: JSON.parse(r.print) }));
}
async function growLibrary(t: Take, tries: Try[]) {
  if (!t.guitar) return; // an unnamed guitar could be any guitar
  await prisma.$transaction(tries.map(({ amp, gain, print }) => {
    const key = { guitar: t.guitar, pickup: t.pickup, amp, gain }, data = { print: JSON.stringify(print.map((v) => +v.toFixed(5))) };
    return prisma.tonePrint.upsert({ where: { guitar_pickup_amp_gain: key }, create: { ...key, ...data }, update: data });
  }));
}

/** Fingerprints of the record's guitar in each section, at its busiest moment. Sections without guitar are left out. */
async function hearSections(t: Take, song: Song): Promise<Heard[]> {
  const out: Heard[] = [];
  for (const s of await prisma.section.findMany({ where: { songId: song.id }, orderBy: { startSec: "asc" } })) {
    if (s.endSec - s.startSec < CLIP_SEC) continue;
    const x = await guitarOf(song, s.startSec, Math.min(40, s.endSec - s.startSec), t.pitch), at = Math.round(busiestWindow(x, CLIP_SEC) * RATE), clip = x.slice(at, at + CLIP_SEC * RATE);
    if (db(rms(clip)) > -45) out.push({ name: s.name, print: await fingerprint(clip) });
  }
  return out;
}

/** Puts a fresh result on the Helix. A problem here must not lose the result, so it only becomes the take's message. */
async function finish(t: Take, song: Song, all: boolean) {
  const note = t.message;
  t.state = "comparing";
  try { await putOnHelix(t, song, all); t.message = note; } catch (e) { t.message = `The match is saved here, but not on your Helix: ${(e as Error).message}`; }
  t.state = "ready";
}

export async function startMatch(id: string): Promise<Take> {
  return beginJob(id, "Separating the record's guitar (a few minutes the first time)…", async (t, song) => {
    const { clip, ref } = await referenceClip(t, song, CLIP_SEC);
    await writeFile(path.join(dir(id), "match.f32"), Buffer.from(clip.buffer, clip.byteOffset, clip.byteLength));
    await writeFile(path.join(dir(id), "match-ref.wav"), encodeWav(ref));
    t.message = "Sending the record's guitar to TONE3000"; await save(t);
    const target = await fingerprint(ref);
    const heard = hearSections(t, song); // meanwhile, the rest of the record
    heard.catch(() => {});
    await withPath(t, async (h) => {
      const amps = Object.keys(AMPS) as AmpKey[], library = await readLibrary(t), likely = shortlist(library, target);
      const first = likely ?? amps, deeper = likely ? 3 : 4, total = first.length + deeper * 2 + 3 + 2;
      let n = 0;
      const tries: { amp: AmpKey; gain: number; y: Float32Array; score: number; print: number[] }[] = [];
      const pending: Promise<void>[] = [];
      const attempt = async (amp: AmpKey, gain: number) => {
        t.message = `Trying ${AMPS[amp].name} (${++n} of ${total})`; await save(t);
        const y = await render(h, t, { amp, gain, ...NONE, eq: FLAT }, song.bpm);
        // fingerprint while the next one plays
        const p = fingerprint(y).then((f) => { tries.push({ amp, gain, y, score: similarity(f, target), print: f }); });
        p.catch(() => {}); pending.push(p);
      };
      const best = () => amps.flatMap((a) => tries.filter((x) => x.amp === a).sort((x, y) => y.score - x.score).slice(0, 1)).sort((x, y) => y.score - x.score);
      // every amp at half gain, then the best ones at low and high gain
      for (const a of first) await attempt(a, 0.5);
      await Promise.all(pending);
      for (const b of best().slice(0, deeper)) for (const gain of [0.25, 0.75]) await attempt(b.amp, gain);
      await Promise.all(pending);
      await growLibrary(t, tries).catch((e) => console.error("[tone library]", e)); // only makes the next match faster

      const top = best().slice(0, 3), role = t.match?.role ?? guessRole(t.sectionName, { amp: top[0].amp, gain: top[0].gain, boost: false });
      const di = decodeWav(await readFile(path.join(dir(id), "di.wav"))), gateDb = gateFor(levels(di));
      const versions: Version[] = [];
      for (const [i, b] of top.entries()) {
        // Work out the EQ on the recording, correcting what is left a few times, then play the result once for real.
        let eq = FLAT, tried = FLAT, least = compareTone(b.y, ref);
        for (let pass = 0, now = least; pass < 4; pass++) {
          tried = eqFor(now.diff, tried);
          now = compareTone(applyEq(b.y, [[EQ_HZ.low, tried.low], [EQ_HZ.mid, tried.mid], [EQ_HZ.high, tried.high]]), ref);
          if (now.distance < least.distance) { least = now; eq = tried; }
        }
        t.message = `Finishing ${AMPS[b.amp].name} (${++n} of ${total})`; await save(t);
        const v = { amp: b.amp, gain: b.gain, ...EFFECTS[role], gateDb, eq }, y = await render(h, t, v, song.bpm);
        const file = `match-${i}-${Date.now()}.wav`;
        await writeFile(path.join(dir(id), file), encodeWav(y));
        // the score stays the amp's own, so effects can't change the order
        versions.push({ ...v, score: b.score, text: compareTone(y, ref).text, rmsDb: db(rms(y)), file });
      }
      // The parts that weren't played: the same tries against other sections of the record. Rhythm and Solo share an amp.
      const known: Try[] = [...tries, ...library], at = pickSections(await heard, known), others: Partial<Record<Role, Version>> = {};
      let dirty = role === "Clean" ? undefined : versions[0].amp;
      for (const other of ROLES) {
        const section = at[other];
        if (other === role || !section) continue;
        const hit = closest(known, section.print, other === "Clean" ? undefined : dirty);
        if (other !== "Clean") dirty ??= hit.amp;
        t.message = `Setting up ${other} from ${section.name} (${++n} of ${total})`; await save(t);
        // the same guitar and pickup need the same correction; a clean amp is too different to borrow it
        const v = { amp: hit.amp, gain: hit.gain, ...EFFECTS[other], gateDb, eq: other === "Clean" ? FLAT : versions[0].eq }, y = await render(h, t, v, song.bpm);
        others[other] = { ...v, score: hit.score, text: "", rmsDb: db(rms(y)), file: "", from: section.name };
      }
      const old = t.match?.versions ?? [];
      t.match = { versions, chosen: 0, role, others };
      await Promise.all(old.map((v) => rm(path.join(dir(id), v.file), { force: true })));
    });
    await finish(t, song, true);
  });
}

export interface Tweak { index: number; gain: number }
/** Renders one version again with the user's own gain. */
export async function startTweak(id: string, k: Tweak): Promise<Take> {
  return beginJob(id, "Playing your changes through the Helix", async (t, song) => {
    const v = t.match?.versions[k.index];
    if (!v || !isAmp(v.amp)) throw new Error("Run Match tone first.");
    await withPath(t, async (h) => {
      const next = { ...v, gain: k.gain }, y = await render(h, t, next, song.bpm);
      const ref = decodeWav(await readFile(path.join(dir(id), "match-ref.wav"))), file = `match-${k.index}-${Date.now()}.wav`;
      await writeFile(path.join(dir(id), file), encodeWav(y));
      await rm(path.join(dir(id), v.file), { force: true });
      Object.assign(v, next, { file, rmsDb: db(rms(y)), text: compareTone(y, ref).text });
      t.match!.chosen = k.index;
    });
    await finish(t, song, false);
  });
}

/** Which version to use for this part, and which snapshot it becomes. */
export async function chooseVersion(t: Take, chosen: number, role: Role): Promise<Take> {
  if (!t.match?.versions[chosen]) throw new Error("Run Match tone first.");
  t.match = { ...t.match, chosen, role, onHelix: false };
  await save(t);
  return t;
}

interface Place { setlist: number; slot: number; name: string }
/** What each snapshot of a song's preset is made of: its newest take, else an estimate from another part's take. */
async function partsOf(songId: string) {
  const takes = (await listTakes(songId)).filter((m) => m.match), parts = new Map<Role, Version>(), played = new Set<Role>();
  for (const m of takes) if (!played.has(m.match!.role)) { played.add(m.match!.role); parts.set(m.match!.role, m.match!.versions[m.match!.chosen]); }
  for (const r of ROLES) if (!played.has(r)) { const v = takes.map((m) => m.match!.others?.[r]).find(Boolean); if (v) parts.set(r, v); }
  return { parts, played };
}

/** Songs with a matched preset, for the HelixBridge editor. */
export async function listPresets() {
  const songs = await prisma.song.findMany({ where: { toneTakes: { some: { state: "ready" } } }, select: { id: true, title: true, artist: true } }), out = [];
  for (const s of songs) {
    const { parts, played } = await partsOf(s.id);
    if (parts.size) out.push({ id: s.id, title: s.title, artist: s.artist, amps: ROLES.filter((r) => parts.has(r)).map((r) => ({ snapshot: r, amp: AMPS[parts.get(r)!.amp].name, estimated: !played.has(r) })) });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
/** One song's preset as an .hlx file, built from its takes. Null if nothing has been matched. */
export async function presetFile(songId: string) {
  const song = await prisma.song.findUnique({ where: { id: songId } }), { parts } = await partsOf(songId);
  if (!song || !parts.size) return null;
  const own = song.tonePreset ? (JSON.parse(song.tonePreset) as Place) : null;
  return toHlx(own && own.name !== NO_NAME ? own.name : presetName(song.title), songPreset([...parts].map(([role, version]) => ({ role, version })), song.bpm));
}

/** Creates or updates the song's preset. `role` = the snapshot to write and show; null only makes sure it exists, on Record. */
async function writePreset(song: Song, role: Role | null, before: string | null, all = false): Promise<Place> {
  const { parts, played } = await partsOf(song.id);
  // A fresh match also sets the snapshots nobody has recorded a take for.
  const apply = role ? ROLES.flatMap((r, i) => (r === role || (all && !played.has(r)) ? [i + 1] : [])) : [];
  const own = song.tonePreset ? (JSON.parse(song.tonePreset) as Place) : null, show = role ? 1 + ROLES.indexOf(role) : 0;
  const h = await SoundPath.open();
  let at: Place;
  try {
    at = (await h.send({ preset: { name: own && own.name !== NO_NAME ? own.name : presetName(song.title), own, ...songPreset([...parts].map(([r, version]) => ({ role: r, version })), song.bpm), apply, show, before } })) as Place;
  } finally { await h.end(); }
  await prisma.song.update({ where: { id: song.id }, data: { tonePreset: JSON.stringify(at) } });
  return at;
}

export async function isSongPreset(songId: string, loaded: Record<string, unknown>): Promise<boolean> {
  const song = await prisma.song.findUnique({ where: { id: songId }, select: { tonePreset: true } }), p = song?.tonePreset ? (JSON.parse(song.tonePreset) as Place) : null;
  return !!p && p.name === loaded.name && p.setlist === loaded.setlist && p.slot === loaded.slot;
}

/** Loads the song's preset on its Record snapshot, making it first if needed. */
export function loadSongPreset(songId: string): Promise<Place> {
  return helixTurn(async () => {
    const song = await prisma.song.findUnique({ where: { id: songId } });
    if (!song) throw new Error("Song not found");
    return writePreset(song, null, BEFORE);
  });
}

/** Writes this take's chosen version into its snapshot of the song's preset and leaves it loaded there. */
export async function startWrite(id: string): Promise<Take> {
  return beginJob(id, "Updating the preset on your Helix", async (t, song) => {
    if (!t.match) throw new Error("Run Match tone first.");
    await putOnHelix(t, song);
    t.state = "ready"; t.message = "";
  });
}
async function putOnHelix(t: Take, song: Song, all = false) {
  t.message = "Writing the song's preset"; t.match!.onHelix = false; await save(t);
  const fresh = await prisma.song.findUniqueOrThrow({ where: { id: song.id } });
  await writePreset(fresh, t.match!.role, null, all);
  t.match!.onHelix = true;
}
