// Lessons live as plain folders, one per solo:
//   <DATA_DIR>/<slug>/meta.json        status + where it came from
//   <DATA_DIR>/<slug>/input/NN.png     the screenshots, in order
//   <DATA_DIR>/<slug>/lesson.json      the lesson (once ready)
//   <DATA_DIR>/<slug>/takes.json      your checked takes, oldest first
//   <DATA_DIR>/<slug>/job.log            what the job did

import { mkdir, readFile, readdir, rename, writeFile } from "fs/promises";
import path from "path";
import type { Lesson } from "./lesson";
import type { LessonCard } from "./library";

export const DATA_DIR = process.env.SONGTHEORY_DATA_DIR ?? path.resolve(process.cwd(), "..", "data", "songtheory");

/** Server-side base URL for Shreddy's API (not the browser's). */
export const SHREDDY_URL = process.env.SHREDDY_URL ?? "http://127.0.0.1:3000/shreddy";

export type Status = "queued" | "working" | "ready" | "error";

export interface Meta {
  slug: string;
  status: Status;
  /** What the job is doing now, in words. */
  stage?: string;
  error?: string;
  warnings?: string[];
  createdAt: string;
  updatedAt: string;
  songTitle: string;
  artist: string;
  shreddy: { songId: string; sectionId: string; sectionName: string };
  inputs: string[];
  /** "session" = written by hand in a Claude session (song-theory skill), not by the background job. */
  source?: "job" | "session";
  /** Claude's run cost, summed over passes, in USD. */
  costUsd?: number;
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const isSlug = (s: string) => SLUG_RE.test(s);

export const lessonDir = (slug: string) => {
  if (!isSlug(slug)) throw new Error("bad slug");
  return path.join(DATA_DIR, slug);
};

export { slugify } from "./library";

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

/** Write via a temp file so a reader never sees half a JSON file. */
export async function writeJson(file: string, data: unknown) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 1));
  await rename(tmp, file);
}

export const readMeta = (slug: string) => readJson<Meta>(path.join(lessonDir(slug), "meta.json"));
export const readLesson = (slug: string) => readJson<Lesson>(path.join(lessonDir(slug), "lesson.json"));

export async function updateMeta(slug: string, patch: Partial<Meta>): Promise<Meta> {
  const cur = await readMeta(slug);
  if (!cur) throw new Error(`no lesson ${slug}`);
  const next = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  await writeJson(path.join(lessonDir(slug), "meta.json"), next);
  return next;
}

/** Every lesson with a summary of its lesson.json, for the library and song folders. */
export async function listCards(): Promise<LessonCard[]> {
  const metas = await listMetas();
  return Promise.all(
    metas.map(async (m) => {
      if (m.status !== "ready") return m;
      const l = await readLesson(m.slug);
      if (!l?.licks?.length) return m;
      return {
        ...m,
        firstBar: Math.min(...l.licks.map((x) => x.bars[0])),
        lastBar: Math.max(...l.licks.map((x) => x.bars[1])),
        licks: l.licks.length,
        bigIdea: l.bigIdea,
      };
    }),
  );
}

export async function listMetas(): Promise<Meta[]> {
  let names: string[] = [];
  try {
    names = await readdir(DATA_DIR);
  } catch {
    return [];
  }
  const metas = await Promise.all(names.filter(isSlug).map((n) => readMeta(n)));
  return metas.filter((m): m is Meta => !!m).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** A free slug: the base, or base-2, base-3 … */
export async function freeSlug(base: string): Promise<string> {
  const taken = new Set((await listMetas()).map((m) => m.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

/** One take of one lick, checked through the microphone. The recording itself isn't kept. */
export interface LickTake {
  at: string;
  lick: number;
  /** Share of full tempo. */
  speed: number;
  asked: number;
  played: number;
  onTime: number;
  wrong: number;
  meanMs: number;
  spreadMs: number;
}

const takesFile = (slug: string) => path.join(lessonDir(slug), "takes.json");
export const readTakes = async (slug: string) => (await readJson<LickTake[]>(takesFile(slug))) ?? [];
export async function addTake(slug: string, t: LickTake) {
  await writeJson(takesFile(slug), [...(await readTakes(slug)), t]);
  return t;
}
