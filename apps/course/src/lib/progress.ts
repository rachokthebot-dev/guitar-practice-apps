import { prisma } from "@/lib/prisma";
import { SETUP } from "@/content/setup";
import { WEEKS, blockId, dayId } from "@/content/weeks";
import type { Day, Week } from "@/content/types";

/** The localStorage key the study-guide engine uses for a chapter. */
export const storageKeyFor = (chapter: string) => `course.${chapter}.v1`;
/** Where the reader last was in a chapter: {"section":"c3"}. */
export const positionKeyFor = (chapter: string) => `course.${chapter}.pos`;

/** "c3" → "chunk 3", "quiz" → "the quiz". */
export const sectionLabel = (s: string) => (s === "quiz" ? "the quiz" : s === "ledger" ? "the end" : `chunk ${s.slice(1)}`);

export interface DayProgress {
  week: number;
  day: number;
  id: string;
  done: number;
  total: number;
  complete: boolean;
}

export interface LessonProgress {
  mastery: number; // 0–1, share of checkpoint items answered correctly
  quiz: { right: number; of: number } | null;
  /** The section to resume at, if the reader got past the first. */
  resumeAt: string | null;
}

export interface WeekProgress {
  week: Week;
  days: DayProgress[];
  daysComplete: number;
  lesson: LessonProgress | null;
}

/** Required blocks only: an optional block (the run) never holds a day back. */
export function dayProgress(week: number, d: Day, checked: Set<string>): DayProgress {
  const required = d.blocks.filter((b) => !b.optional);
  const done = required.filter((b) => checked.has(blockId(week, d.day, b.id))).length;
  return { week, day: d.day, id: dayId(week, d.day), done, total: required.length, complete: done === required.length };
}

function readSection(pos: string | undefined): string | null {
  try {
    const s = pos ? (JSON.parse(pos) as { section?: unknown }).section : null;
    return typeof s === "string" && /^(c\d|quiz|ledger)$/.test(s) && s !== "c1" ? s : null;
  } catch {
    return null;
  }
}

function lessonProgress(value: string | undefined, items: number, pos: string | undefined): LessonProgress {
  const resumeAt = readSection(pos);
  if (!value) return { mastery: 0, quiz: null, resumeAt };
  try {
    const db = JSON.parse(value) as { items?: Record<string, { box: number }>; quiz?: { right: number; of: number } };
    const correct = Object.values(db.items ?? {}).filter((it) => it.box >= 2).length;
    return { mastery: Math.min(1, correct / items), quiz: db.quiz ?? null, resumeAt };
  } catch {
    return { mastery: 0, quiz: null, resumeAt };
  }
}

export async function loadProgress() {
  const [checks, lessons] = await Promise.all([prisma.check.findMany(), prisma.lessonState.findMany()]);
  const checked = new Set(checks.map((c) => c.id));
  const lessonByKey = new Map(lessons.map((l) => [l.key, l.value]));

  const weeks: WeekProgress[] = WEEKS.map((w) => {
    const days = w.days.map((d) => dayProgress(w.week, d, checked));
    return {
      week: w,
      days,
      daysComplete: days.filter((d) => d.complete).length,
      lesson: w.lesson
        ? lessonProgress(lessonByKey.get(storageKeyFor(w.lesson.chapter)), w.lesson.items, lessonByKey.get(positionKeyFor(w.lesson.chapter)))
        : null,
    };
  });

  const setupTasks = SETUP.flatMap((s) => s.tasks.filter((t) => !t.optional));
  const setupDone = setupTasks.filter((t) => checked.has(`setup:${t.id}`)).length;

  // Every week has 7 days, written or not, so the course total never shrinks
  // as weeks are added.
  const totalDays = WEEKS.length * 7;
  const completeDays = weeks.reduce((n, w) => n + w.daysComplete, 0);

  // "Today" is the first unfinished day in a written week. No date locking:
  // a missed day just waits.
  let today: DayProgress | null = null;
  for (const w of weeks) {
    const d = w.days.find((x) => !x.complete);
    if (d) { today = d; break; }
  }

  return {
    checked,
    weeks,
    setup: { done: setupDone, total: setupTasks.length },
    course: { complete: completeDays, total: totalDays },
    today,
  };
}
