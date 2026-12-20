import type { Block, Day, Link } from "./types";

/* ---------- links into the lessons and the other apps -------------- */

/** Opens one part of a lesson; the day page embeds it, and full screen links back to the day. */
export const lessonPart = (file: string, week: number, day: number, part: string) =>
  `/course/lesson/${file}?from=/course/week/${week}/day/${day}&part=${part}#${part}`;
export const degrees = (set: string, keys?: string, timbre?: string) =>
  `/chordcraft/ear-training?mode=degrees&set=${set}${keys ? `&keys=${keys}` : ""}${timbre ? `&timbre=${timbre}` : ""}`;
export const chordQuality = (q: string, timbre?: string) =>
  `/chordcraft/ear-training?mode=quality&q=${q}${timbre ? `&timbre=${timbre}` : ""}`;
export const progressionEar = (level: "easy" | "medium" | "hard") => `/chordcraft/ear-training?mode=progression&level=${level}`;
export const playProgression = (key: string, numerals: string, bpm = 80, level?: "basic" | "intermediate") =>
  `/chordcraft?key=${key}&prog=${numerals}&bpm=${bpm}${level ? `&level=${level}` : ""}`;
export const melodyEar = (len: number, top: 5 | 8, keys?: string, timbre?: string) =>
  `/chordcraft/ear-training?mode=melody&len=${len}&top=${top}${keys ? `&keys=${keys}` : ""}${timbre ? `&timbre=${timbre}` : ""}`;
export const modesEar = (set: string, timbre?: string) => `/chordcraft/ear-training?mode=modes&set=${set}${timbre ? `&timbre=${timbre}` : ""}`;
export const metro = (bpm: number, timerSec: number) => `/metronome?bpm=${bpm}&timer=${timerSec}`;
export const DRILL: Link = { label: "Random positions", href: "/course/benchmarks#drill" };

/* ---------- blocks every practice day shares ----------------------- */

export const prime = (goal: string): Block => ({
  id: "prime",
  title: "Prime",
  minutes: 1,
  steps: [
    `Write today's goal on the session card: **${goal}**`,
    "Phone in another room or in a Focus mode. Tuner and drone ready.",
  ],
});

export const anki = (extra?: string): Block => ({
  id: "anki",
  title: "Anki reviews",
  minutes: 10,
  anytime: true,
  steps: [
    "Any time today — morning coffee works well. Do every due card, then the new ones.",
    "Answer out loud before you flip. Grade honestly: **Again** if you hesitated past a few seconds.",
    ...(extra ? [extra] : []),
  ],
});

export const close: Block = {
  id: "close",
  title: "Close",
  minutes: 2,
  steps: [
    "Say out loud, in one sentence, **why** today's idea works — as if teaching it.",
    "Write the three lines below. Tomorrow's first question is shown back to you tomorrow.",
  ],
  journal: true,
};

export const run: Block = {
  id: "run",
  title: "Run (on run days)",
  minutes: 0,
  optional: true,
  steps: [
    "On run days, start **within about 20 minutes** of finishing. Hard efforts helped motor retention most when close to practice.",
    "Easy run? Play this week's song on repeat and listen for its home note.",
  ],
};

/* ---------- a whole practice day from its parts -------------------- */

export interface LoopSpec {
  title: string;
  goal: string;
  recall: string[];
  lesson: { file: string; part: string; title: string; steps: string[] };
  ear: { title: string; steps: string[]; links?: Link[] };
  hands: { title: string; steps: string[]; links?: Link[] };
  music: { title?: string; steps: string[]; links?: Link[] };
  recallLinks?: Link[];
  ankiExtra?: string;
}

/** Days 1–5: prime → recall → lesson part → ear → hands → song → close (+ Anki, + run). */
export function loopDay(week: number, day: number, s: LoopSpec): Day {
  return {
    day,
    kind: "loop",
    title: s.title,
    goal: s.goal,
    blocks: [
      prime(s.goal),
      { id: "retrieve", title: "Cold recall", minutes: 5, showsYesterday: true, steps: ["Yesterday's question (above) first.", ...s.recall], links: s.recallLinks },
      { id: "lesson", title: s.lesson.title, minutes: 7, steps: s.lesson.steps, links: [{ label: s.lesson.title, href: lessonPart(s.lesson.file, week, day, s.lesson.part) }] },
      { id: "ear", title: s.ear.title, minutes: 10, steps: s.ear.steps, links: s.ear.links },
      {
        id: "hands",
        title: s.hands.title,
        minutes: 12,
        steps: ["Three topics, **2 minutes each, twice through** (Metronome timer at 2:00). Rest 10–20 s between topics, hands off.", ...s.hands.steps, "Slow enough to be right. If you miss, stop and fix that exact spot before going on."],
        links: s.hands.links ?? [{ label: "Metronome · 2 min timer", href: metro(60, 120) }],
      },
      { id: "music", title: s.music.title ?? "Song of the week", minutes: 4, steps: s.music.steps, links: s.music.links },
      close,
      anki(s.ankiExtra),
      run,
    ],
  };
}

/** Day 6: real music, no drills. */
export function integrationDay(goal: string, songSteps: string[], recordStep: string): Day {
  return {
    day: 6,
    kind: "integration",
    title: "Integration day: music, no drills",
    goal,
    blocks: [
      { id: "songs", title: "Three songs, by ear", minutes: 25, steps: songSteps },
      { id: "record", title: "Record one minute", minutes: 5, steps: [recordStep] },
      close,
      anki(),
    ],
  };
}

/** Day 7: Anki only, then the weekly review. */
export function restDay(week: number, benchmarkSteps: string[], extra?: Block[]): Day {
  const last = week === 12;
  return {
    day: 7,
    kind: "rest",
    title: "Rest day and weekly review",
    goal: last ? "Reviews, the final exam, and what comes next" : `Reviews only, then plan Week ${week + 1}`,
    blocks: [
      { ...anki(), steps: ["Due cards only, under 10 minutes. No new cards today."] },
      ...(extra ?? []),
      {
        id: "benchmarks",
        title: "Weekly benchmarks",
        minutes: 8,
        steps: benchmarkSteps,
        links: [{ label: "Benchmarks", href: "/course/benchmarks" }],
      },
      ...(last
        ? []
        : [
            {
              id: "rotate",
              title: "Rotate the posters",
              minutes: 6,
              steps: [
                `Print Week ${week + 1}'s prompt cards from the Posters page and swap all five.`,
                "Move Leitner cards and wipe the dry-erase fretboard.",
                `Choose Week ${week + 1}'s song of the week.`,
              ],
              links: [{ label: "Posters", href: "/course/posters" }],
            },
          ]),
      {
        id: "reflect",
        title: "Week reflection",
        minutes: 3,
        steps: [
          last
            ? "In the journal below: what changed most in twelve weeks, the three skills you want to grow next, and the first thing you will practise tomorrow."
            : `In the journal below: the one thing that clicked this week, the one that didn't, and one change for Week ${week + 1}.`,
        ],
        journal: true,
      },
    ],
  };
}
