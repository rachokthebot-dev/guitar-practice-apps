// Tone match takes: record the dry guitar over a song section through the HelixBridge, then replay the take
// through Helix presets and rank them against the record's guitar.
//
// Each take is a folder in data/takes/<id>: take.json (this file's Take), di.wav (dry guitar, starts at the
// section start), ref.wav (the record's guitar) and cmp-*.wav (the take through one snapshot). No database.

import { execFile, spawn } from "child_process";
import { randomUUID } from "crypto";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "fs/promises";
import http from "http";
import path from "path";
import readline from "readline";
import { prisma } from "./prisma";
import { AUDIO_DIR, TAKES_DIR } from "./paths";
import { ensureGuitarStem, stemFilename } from "./process-stems";
import { COMPARE_SEC, MAX_TAKE_SEC, RATE, bandProfile, buildBacking, busiestWindow, compareTone, countIn, db, decodeWav, encodeWav, peak } from "./tone-analysis";

const HOST = process.env.HELIX_BRIDGE_HOST || "helixbridge.local";
const HELIX_SCRIPT = process.env.HELIX_TONE_SCRIPT || path.resolve(process.cwd(), "..", "scripts", "helix_tone.mjs");
export const ID = /^[0-9a-f-]{36}$/;
export const TAKE_FILE = /^(di|ref|cmp-\d+-\d+-\d+)\.wav$/;

export interface HelixTarget { setlist: number; slot: number }
export interface ToneResult extends HelixTarget {
  k: number; preset: string; snapshot: string; file: string;
  distance: number; diff: number[]; text: string;
}
export interface Take {
  id: string; songId: string; sectionId: string; sectionName: string;
  startSec: number; seconds: number; pitch: number; createdAt: string;
  state: "preparing" | "playing" | "ready" | "comparing" | "error";
  message: string;
  playingSince?: number; lead?: number; // playing: when the count-in began (server clock), and how long it lasts
  windowStart?: number; refBands?: number[];
  results: ToneResult[];
}

// One job at a time: there is one Helix. On globalThis so a dev reload doesn't forget a running job.
const g = globalThis as unknown as { toneJob?: string | null };
export const busy = () => g.toneJob ?? null;

const dir = (id: string) => path.join(TAKES_DIR, id);
async function save(t: Take) {
  const f = path.join(dir(t.id), "take.json");
  await writeFile(`${f}.tmp`, JSON.stringify(t, null, 1));
  await rename(`${f}.tmp`, f);
}
export async function getTake(id: string): Promise<Take | null> {
  if (!ID.test(id)) return null;
  try {
    const t = JSON.parse(await readFile(path.join(dir(id), "take.json"), "utf8")) as Take;
    // The app restarted mid-job: a recorded take is still good, an unfinished recording is not.
    if (["preparing", "playing", "comparing"].includes(t.state) && busy() !== id) {
      const recorded = t.state === "comparing";
      t.state = recorded ? "ready" : "error";
      t.message = recorded ? "The last comparison was interrupted. Run it again." : "Recording was interrupted.";
    }
    return t;
  } catch { return null; }
}
export async function listTakes(songId: string): Promise<Take[]> {
  const ids = await readdir(TAKES_DIR).catch(() => [] as string[]);
  const all = await Promise.all(ids.map(getTake));
  return all.filter((t): t is Take => t?.songId === songId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function deleteTake(id: string) { await rm(dir(id), { recursive: true, force: true }); }

export async function bridgeProblem(): Promise<string | null> {
  try {
    const r = await fetch(`http://${HOST}/status.json`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    const s = (await r.json()) as { helix?: boolean; client?: string };
    if (!s.helix) return "The HelixBridge is on, but the Helix isn't. Switch it on and check the USB cable.";
    if (s.client && s.client !== "none") return "The HelixBridge editor is open. Close it, then try again.";
    return null;
  } catch { return "Can't reach the HelixBridge. Check that it has power and is on the Wi-Fi."; }
}

function helix(args: string[], onLine: (o: Record<string, unknown>) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn("node", [HELIX_SCRIPT, ...args], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, HELIX_BRIDGE_HOST: HOST } });
    let error = "", stderr = "";
    const lines = readline.createInterface({ input: p.stdout });
    lines.on("line", (l) => {
      try { const o = JSON.parse(l); if (o.error) error = o.error; else onLine(o); } catch { /* not ours */ }
    });
    p.stderr.on("data", (d) => { stderr = (stderr + d).slice(-500); });
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(error || stderr || "The Helix connection failed"))));
  });
}
export async function helixQuery(args: string[]) {
  let out: Record<string, unknown> = {};
  await helix(args, (o) => { out = o; });
  return out;
}

const pitchFilter = (n: number) => { const f = 2 ** (n / 12); return `asetrate=44100*${f},aresample=44100,atempo=${1 / f}`; };
/** Part of one or more audio files, mixed to mono 48 kHz samples. */
function readAudio(files: string[], start: number, seconds: number, pitch: number): Promise<Float32Array> {
  const inputs = files.flatMap((f) => ["-ss", String(start), "-t", String(seconds), "-i", f]);
  const mix = `${files.map((_, i) => `[${i}:a]`).join("")}amix=inputs=${files.length}:duration=longest:normalize=0${pitch ? `,${pitchFilter(pitch)}` : ""}`;
  return new Promise((resolve, reject) => {
    execFile("ffmpeg", ["-v", "error", ...inputs, "-filter_complex", mix, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "pipe:1"],
      { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 },
      (e, out) => (e ? reject(new Error("Couldn't read the song's audio")) : resolve(new Float32Array(new Uint8Array(out).buffer, 0, out.length >> 2))));
  });
}

/** Plays `body` to the Helix's headphones and speakers while recording the dry guitar. onSent = upload finished, so playback starts. */
function playAndRecord(body: Float32Array, onSent: () => void): Promise<Float32Array> {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(body.buffer, body.byteOffset, body.byteLength);
    const req = http.request({ host: HOST.split(":")[0], port: HOST.split(":")[1] || 80, path: "/reamp?out=1&rec=7&tail=0", method: "POST", headers: { "Content-Length": data.length }, timeout: 120000 }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (d) => parts.push(d));
      res.on("error", reject);
      res.on("end", () => {
        const b = Buffer.concat(parts);
        if (res.statusCode !== 200) reject(new Error(`The bridge refused to record: ${b.toString().trim()}`));
        else resolve(new Float32Array(new Uint8Array(b).buffer, 0, b.length >> 2));
      });
    });
    req.on("timeout", () => req.destroy(new Error("The bridge stopped answering")));
    req.on("error", reject);
    req.on("finish", onSent);
    req.end(data);
  });
}

async function run(t: Take, job: () => Promise<void>, onError: (m: string) => void) {
  try { await job(); } catch (e) { onError(e instanceof Error ? e.message : String(e)); } finally {
    try { await save(t); } catch (e) { console.error(`[take ${t.id}]`, e); }
    g.toneJob = null;
  }
}

export async function startTake(songId: string, sectionId: string, pitch: number, levelDb: number): Promise<Take> {
  if (busy()) throw new Error("Another take or comparison is still running.");
  const id = randomUUID();
  g.toneJob = id; // claimed before the first await, so two taps can't both start
  try {
    const section = await prisma.section.findUnique({ where: { id: sectionId }, include: { song: true } });
    if (!section || section.songId !== songId) throw new Error("Section not found");
    const song = section.song;
    if (song.stemsState !== "ready") throw new Error("This song's stems aren't ready yet.");
    const problem = await bridgeProblem();
    if (problem) throw new Error(problem);
    const beats = song.beatTimestamps ? (JSON.parse(song.beatTimestamps) as number[]) : [];
    const count = countIn(beats, section.startSec, song.bpm, song.timeSignature);
    const seconds = Math.min(section.endSec - section.startSec, MAX_TAKE_SEC - count.lead - 0.1);
    const t: Take = {
      id, songId, sectionId, sectionName: section.name, startSec: section.startSec, seconds, pitch,
      createdAt: new Date().toISOString(), state: "preparing", message: "Sending the backing to the Helix…", lead: count.lead, results: [],
    };
    await mkdir(dir(id), { recursive: true });
    await save(t);
    void run(t, async () => {
      const files = (["drums", "bass", "vocals"] as const).map((s) => path.join(AUDIO_DIR, stemFilename(songId, s)));
      const audio = await readAudio(files, t.startSec, seconds, pitch);
      let sent = Promise.resolve();
      const di = (await playAndRecord(buildBacking(audio, count, levelDb), () => {
        t.state = "playing"; t.message = "Play along"; t.playingSince = Date.now(); sent = save(t);
      })).slice(Math.round(count.lead * RATE));
      await sent;
      if (di.length < RATE || db(peak(di)) < -60) throw new Error("No guitar came in. Check that it's plugged into the Helix's Guitar input and its volume is up.");
      await writeFile(path.join(dir(id), "di.wav"), encodeWav(di));
      t.state = "ready"; t.message = "";
    }, (m) => { t.state = "error"; t.message = m; });
    return t;
  } catch (e) { g.toneJob = null; throw e; }
}

export async function startCompare(id: string, targets: HelixTarget[] | null): Promise<Take> {
  if (busy()) throw new Error("Another take or comparison is still running.");
  g.toneJob = id;
  try {
    const t = await getTake(id);
    if (!t || (t.state !== "ready")) throw new Error("Take not found");
    const song = await prisma.song.findUnique({ where: { id: t.songId } });
    if (!song?.normalizedAudioPath) throw new Error("Song audio not found");
    const audioPath = path.join(AUDIO_DIR, path.basename(song.normalizedAudioPath));
    const problem = await bridgeProblem();
    if (problem) throw new Error(problem);
    t.state = "comparing"; t.message = "Separating the record's guitar (a few minutes the first time)…";
    await save(t);
    void run(t, async () => {
      const di = decodeWav(await readFile(path.join(dir(id), "di.wav")));
      const at = busiestWindow(di), n = COMPARE_SEC * RATE;
      const clip = di.slice(Math.round(at * RATE), Math.round(at * RATE) + n);
      const stem = await ensureGuitarStem(t.songId, audioPath);
      const ref = await readAudio([stem], t.startSec + at, clip.length / RATE, t.pitch);
      if (db(peak(ref)) < -50) throw new Error("The record has almost no guitar in this section, so there's nothing to compare with.");
      await writeFile(path.join(dir(id), "ref.wav"), encodeWav(ref));
      await writeFile(path.join(dir(id), "clip.f32"), Buffer.from(clip.buffer, clip.byteOffset, clip.byteLength));
      await writeFile(path.join(dir(id), "job.json"), JSON.stringify({ clip: path.join(dir(id), "clip.f32"), outDir: dir(id), targets, restore: path.join(TAKES_DIR, "helix-restore.json") }));
      const results: ToneResult[] = [], skipped: string[] = [];
      let restored = false, work = Promise.resolve(), failure: Error | null = null;
      await helix(["compare", path.join(dir(id), "job.json")], (o) => {
        work = work.then(async () => {
          if (typeof o.progress === "string") { t.message = o.progress; await save(t); }
          if (o.skipped) skipped.push(`${o.skipped} (${o.why})`);
          if (typeof o.restored === "boolean") restored = o.restored;
          if (o.result) {
            const r = o.result as HelixTarget & { k: number; preset: string; snapshot: string; file: string };
            const raw = await readFile(path.join(dir(id), r.file));
            const y = new Float32Array(new Uint8Array(raw).buffer).slice(0, clip.length), file = r.file.replace(".f32", ".wav");
            await rm(path.join(dir(id), r.file));
            if (db(peak(y)) < -70) { skipped.push(`${r.preset} · ${r.snapshot} (silent)`); return; }
            await writeFile(path.join(dir(id), file), encodeWav(y));
            results.push({ ...r, file, ...compareTone(y, ref) });
          }
        });
        work.catch(() => {}); // reported by the await below
      }).catch((e: Error) => { failure = e; });
      await work; // let the progress updates finish first, or they overwrite the error
      if (failure) throw failure;
      if (!results.length) throw new Error(`Nothing to compare: ${skipped.join("; ") || "no sound came back"}`);
      t.results = results.sort((a, b) => a.distance - b.distance);
      t.windowStart = at; t.refBands = bandProfile(ref); t.state = "ready";
      t.message = [skipped.length ? `Skipped: ${skipped.join("; ")}.` : "", restored ? "" : "Your Helix didn't read back exactly as before. Reload the preset if it sounds off."].filter(Boolean).join(" ");
    }, (m) => { t.state = "ready"; t.message = m; });
    return t;
  } catch (e) { g.toneJob = null; throw e; }
}
