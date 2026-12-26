// Where a lesson's steps fall on the recording, kept in sync.json next to
// lesson.json. The tab stays the only source of notes: the script only finds
// WHEN each one sounds in Shreddy's guitar stem, using Shreddy's beats.

import { execFile } from "child_process";
import { access, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { SHREDDY_URL, lessonDir, readLesson, writeJson } from "./store";
import type { Sync } from "./sync-types";

const APPS = path.resolve(process.cwd(), "..");
const AUDIO_DIR = process.env.SHREDDY_AUDIO_DIR ?? path.join(APPS, "data", "audio");
const PYTHON = process.env.TAB_ALIGN_PYTHON ?? path.join(APPS, ".venv-sf", "bin", "python");
const SCRIPT = path.join(APPS, "scripts", "tab_align.py");
/** Separating a new song's guitar takes a minute or two. */
const STEM_WAIT_MS = 15 * 60 * 1000;

const running = new Set<string>();
const file = (slug: string) => path.join(lessonDir(slug), "sync.json");

export async function readSync(slug: string): Promise<Sync | null> {
  let s: Sync;
  try {
    s = JSON.parse(await readFile(file(slug), "utf8"));
  } catch {
    return null;
  }
  // Cut off by a restart.
  return s.status === "working" && !running.has(slug) ? { status: "failed", message: "Stopped before it finished. Try again." } : s;
}

/** Line the lesson up with the recording. Never throws: the outcome is in sync.json. */
export async function makeSync(slug: string): Promise<void> {
  if (running.has(slug)) return;
  running.add(slug);
  try {
    await writeJson(file(slug), { status: "working" } satisfies Sync);
    await writeJson(file(slug), await run(slug));
  } catch (e) {
    await writeJson(file(slug), { status: "failed", message: (e as Error).message } satisfies Sync).catch(() => {});
  } finally {
    running.delete(slug);
  }
}

async function run(slug: string): Promise<Sync> {
  const lesson = await readLesson(slug);
  if (!lesson?.shreddy) throw new Error("This lesson isn't linked to a section in Shreddy.");
  const { songId, sectionId } = lesson.shreddy;
  const res = await fetch(`${SHREDDY_URL}/api/songs/${songId}`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res?.ok) throw new Error("Couldn't reach Shreddy.");
  const song = (await res.json()) as { normalizedAudioPath: string | null; beatTimestamps: string | null; sections: { id: string; startSec: number }[] };
  const section = song.sections.find((s) => s.id === sectionId);
  if (!section) throw new Error("That section no longer exists in Shreddy.");
  if (!song.normalizedAudioPath || !song.beatTimestamps) throw new Error("Shreddy hasn't finished analysing this song yet.");

  const stem = path.join(AUDIO_DIR, `${songId}_stem_guitar.mp3`);
  const beats = path.join(os.tmpdir(), `songtheory-beats-${slug}.json`);
  await ensureStem(songId, stem);
  await writeFile(beats, song.beatTimestamps);
  try {
    const out = await new Promise<string>((ok, no) =>
      execFile(PYTHON, [SCRIPT, stem, path.join(lessonDir(slug), "lesson.json"), "--start", String(section.startSec), "--beats", beats], { timeout: 5 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) =>
        stdout.trim() ? ok(stdout) : no(new Error((stderr || err?.message || "The timing script failed").slice(-300))),
      ),
    );
    const r = JSON.parse(out.trim().split("\n").pop()!) as { error?: string; confidence: number; licks: { t: number[]; end: number; ok: boolean }[] };
    if (r.error) throw new Error(r.error);
    if (r.confidence < 1.3) throw new Error("Couldn't find this tab in the recording with confidence. Check that the lesson is linked to the right section in Shreddy.");
    return { status: "ready", audio: path.basename(song.normalizedAudioPath), confidence: r.confidence, licks: r.licks.map((l) => ({ ...l, nudge: 0 })) };
  } finally {
    await rm(beats, { force: true });
  }
}

async function ensureStem(songId: string, stem: string) {
  const there = () => access(stem).then(() => true, () => false);
  if (await there()) return;
  const res = await fetch(`${SHREDDY_URL}/api/songs/${songId}/guitar-stem`, { method: "POST", signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res?.ok) throw new Error("Shreddy couldn't separate this song's guitar.");
  for (const until = Date.now() + STEM_WAIT_MS; Date.now() < until; ) {
    if (await there()) return;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("Separating the guitar took too long.");
}

/** Shift one lick's timing by hand, in seconds. */
export async function nudgeLick(slug: string, lick: number, nudge: number): Promise<Sync | null> {
  const s = await readSync(slug);
  if (s?.status !== "ready" || !s.licks[lick]) return null;
  s.licks[lick].nudge = Math.max(-1, Math.min(1, Math.round(nudge * 1000) / 1000));
  await writeJson(file(slug), s);
  return s;
}
