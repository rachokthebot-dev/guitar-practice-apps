// The analysis job: screenshots + a Shreddy section → lesson.json.
//
//   1. Ask Shreddy for the song and section (title and name only, for the
//      link back and the prompt).
//   2. Headless Claude, pass 1: read the screenshots, write lesson.json.
//   3. Pass 2: hand it the computed facts and the validator report to fix.
//      More passes only while there are hard errors.
//
//   4. Line the finished tab up with the recording (sync.ts). A failure there
//      only costs the "Record" playback; the lesson is still ready.
//
// The recording never changes a note: it only says when each one sounds.
//
// Runs inside the Next server process; status lives in meta.json. A job cut
// off by a restart shows as "working" with a stale stage — the library offers
// a retry for anything not ready.

import { execFile } from "child_process";
import { appendFile, readFile } from "fs/promises";
import path from "path";
import { type Lesson, type Lick, lickFacts, validateLesson } from "./lesson";

/** The parts of a lick that came from the tab. */
const notesOf = (l: Lick) => ({ bars: l.bars, beat: l.beat, tempo: l.tempo, steps: l.steps });
import { fixPrompt, pass1Prompt, pass2Prompt, reteachPrompt, type SoloContext } from "./prompt";
import { makeSync } from "./sync";
import { SHREDDY_URL, lessonDir, readMeta, updateMeta, writeJson } from "./store";

const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "claude";
const CLAUDE_MODEL = process.env.SONGTHEORY_MODEL ?? "opus";
const running = new Set<string>();

interface ShreddySong {
  id: string;
  title: string;
  artist: string;
  sections: { id: string; name: string; startSec: number; endSec: number }[];
}

interface ClaudeOut {
  is_error: boolean;
  result: string;
  session_id: string;
  total_cost_usd?: number;
}

function claude(dir: string, prompt: string, resume?: string): Promise<ClaudeOut> {
  const args = [
    "-p", prompt,
    "--model", CLAUDE_MODEL,
    "--output-format", "json",
    // The user's own hooks and MCP servers stay out of these runs.
    "--setting-sources", "project",
    "--strict-mcp-config",
    "--allowedTools", "Read", "Write", "Edit",
    "--permission-mode", "acceptEdits",
  ];
  if (resume) args.push("--resume", resume);
  return new Promise((resolve, reject) => {
    execFile(CLAUDE_BIN, args, { cwd: dir, timeout: 30 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      try {
        const out = JSON.parse(stdout) as ClaudeOut;
        if (out.is_error) return reject(new Error(`Claude: ${out.result}`));
        resolve(out);
      } catch {
        reject(new Error(`Claude run failed: ${(stderr || err?.message || stdout).slice(-800)}`));
      }
    });
  });
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 30_000): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `${url} → HTTP ${res.status}`);
  return body as T;
}

async function readLessonFile(dir: string): Promise<Lesson | null> {
  try {
    return JSON.parse(await readFile(path.join(dir, "lesson.json"), "utf8"));
  } catch {
    return null;
  }
}

/**
 * "full": read the screenshots and write the lesson from scratch.
 * "reteach": keep the checked notes and rhythm, rewrite only the teaching text.
 */
export type JobMode = "full" | "reteach";

export function startJob(slug: string, mode: JobMode = "full") {
  if (running.has(slug)) return;
  running.add(slug);
  runJob(slug, mode)
    .catch(async (e) => {
      await updateMeta(slug, { status: "error", error: (e as Error).message, stage: undefined }).catch(() => {});
    })
    .finally(() => running.delete(slug));
}

export const isRunning = (slug: string) => running.has(slug);

async function runJob(slug: string, mode: JobMode) {
  const dir = lessonDir(slug);
  const meta = await readMeta(slug);
  if (!meta) throw new Error("lesson folder missing");
  const log = (line: string) => appendFile(path.join(dir, "job.log"), `${new Date().toISOString()} ${line}\n`);
  const stage = async (s: string) => {
    await log(s);
    await updateMeta(slug, { status: "working", stage: s, error: undefined });
  };
  const warnings: string[] = [];
  let cost = 0;

  // 1. Shreddy context
  await stage("Reading the song from Shreddy");
  const song = await fetchJson<ShreddySong>(`${SHREDDY_URL}/api/songs/${meta.shreddy.songId}`);
  const section = song.sections.find((s) => s.id === meta.shreddy.sectionId);
  if (!section) throw new Error("That section no longer exists in Shreddy");

  // 2. Claude, pass 1
  const ctx: SoloContext = {
    songTitle: song.title,
    artist: song.artist,
    sectionName: section.name,
    inputs: meta.inputs.map((f) => `input/${f}`),
  };
  // In reteach mode the notes are frozen: snapshot them to restore after every pass.
  const before = mode === "reteach" ? await readLessonFile(dir) : null;
  if (mode === "reteach" && !before) throw new Error("No lesson to rewrite yet; make it first");
  const frozen = before?.licks.map((l) => JSON.stringify(notesOf(l)));

  let p1;
  if (before) {
    await stage("Claude is rewriting the explanations (notes stay as checked)");
    p1 = await claude(dir, reteachPrompt(before.licks.map((l) => ({ lick: l.short, steps: lickFacts(l, before.timeSig) }))));
  } else {
    await stage("Claude is reading the tab and writing the lesson");
    p1 = await claude(dir, pass1Prompt(ctx));
  }
  cost += p1.total_cost_usd ?? 0;
  await log(`pass 1 (${mode}): ${p1.result}`);
  let session = p1.session_id;
  const guard = async () => {
    if (!frozen) return;
    const now = await readLessonFile(dir);
    if (!now || now.licks.length !== frozen.length || now.licks.some((l, i) => JSON.stringify(notesOf(l)) !== frozen[i])) {
      // Put the checked notes back rather than trust a rewrite that touched them.
      if (now && now.licks.length === before!.licks.length) {
        now.licks.forEach((l, i) => Object.assign(l, notesOf(before!.licks[i])));
        await writeJson(path.join(dir, "lesson.json"), now);
        await log("restored the checked notes after a rewrite changed them");
      } else {
        await writeJson(path.join(dir, "lesson.json"), before);
        throw new Error("The rewrite changed the licks themselves; kept the previous lesson");
      }
    }
  };
  await guard();

  // 3. Fix hard errors first; once the lesson is valid, one fact-check pass.
  let checked = false;
  for (let pass = 0; pass < 4; pass++) {
    const lesson = await readLessonFile(dir);
    if (!lesson) throw new Error("Claude didn't write a readable lesson.json");
    const report = validateLesson(lesson);
    let prompt: string;
    if (report.errors.length) {
      await stage(`Fixing ${report.errors.length} problem(s) in the lesson`);
      prompt = fixPrompt(report);
    } else if (!checked) {
      await stage("Checking every claim against the notes");
      prompt = pass2Prompt(lesson.licks.map((l) => ({ lick: l.short, steps: lickFacts(l, lesson.timeSig) })), report);
      checked = true;
    } else break;
    const out = await claude(dir, prompt, session);
    cost += out.total_cost_usd ?? 0;
    session = out.session_id;
    await log(`pass ${pass + 2}: ${out.result}`);
    await guard();
  }

  const lesson = await readLessonFile(dir);
  if (!lesson) throw new Error("lesson.json went missing");
  const report = validateLesson(lesson);
  if (report.errors.length) throw new Error(`Lesson still invalid: ${report.errors.slice(0, 3).join("; ")}`);
  warnings.push(...report.warnings);

  lesson.shreddy = { songId: song.id, sectionId: section.id, sectionName: section.name, startSec: section.startSec, endSec: section.endSec };
  await writeJson(path.join(dir, "lesson.json"), lesson);

  // A rewrite keeps the notes, so its timing (and any nudges) still fits.
  if (mode === "full") {
    await stage("Lining the tab up with the recording");
    await makeSync(slug);
  }
  await updateMeta(slug, { status: "ready", stage: undefined, warnings, costUsd: Math.round(cost * 100) / 100 });
}
