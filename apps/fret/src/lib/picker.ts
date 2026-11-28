// Which position to ask next, and which wrong answers to offer.
//
// Every position keeps its recent answers. Unseen positions come first;
// after that a position is asked more often the more you miss it and the
// slower you are, and rarely once it is mastered (three right in a row,
// typically under the target time). That is the "drill my weak spots"
// loop, built in from the start.

import { NATURAL_PCS, PC_NAMES, mod12, pcAt, posKey, type Position } from "./fretboard";

export interface Answer { correct: boolean; ms: number }
export type History = Record<string, Answer[]>; // posKey → oldest … newest

export const RECENT = 8; // answers per position that count
export const TARGET_MS = 1000;

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export interface PositionStat { n: number; accuracy: number; medianMs: number | null; mastered: boolean }

export function statOf(answers: Answer[] = [], targetMs = TARGET_MS): PositionStat {
  const recent = answers.slice(-RECENT);
  const n = recent.length;
  const right = recent.filter((a) => a.correct);
  const med = median(right.map((a) => a.ms));
  const last3 = recent.slice(-3);
  const mastered = last3.length === 3 && last3.every((a) => a.correct) && med !== null && med <= targetMs;
  return { n, accuracy: n ? right.length / n : 0, medianMs: med, mastered };
}

export function weightOf(answers: Answer[] | undefined, targetMs = TARGET_MS) {
  const s = statOf(answers, targetMs);
  if (!s.n) return 5;
  if (s.mastered) return 0.3;
  const slow = s.medianMs === null ? 3 : Math.min(3, Math.max(0, (s.medianMs - targetMs) / targetMs));
  return 1 + (1 - s.accuracy) * 4 + slow;
}

/**
 * Weighted random pick, never one of the last two positions asked (if there is a choice).
 * The open string and fret 12 are the same note, so each gets half weight:
 * together they come up as often as any one other fret.
 */
export function pickNext(pool: Position[], history: History, recent: string[], rng = Math.random, targetMs = TARGET_MS): Position {
  const fresh = pool.filter((p) => !recent.slice(-2).includes(posKey(p)));
  const from = fresh.length ? fresh : pool;
  const w = from.map((p) => weightOf(history[posKey(p)], targetMs) * (p.fret % 12 === 0 ? 0.5 : 1));
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < from.length; i++) if ((r -= w[i]) <= 0) return from[i];
  return from[from.length - 1];
}

/**
 * The answer buttons for "name that note": the right note plus k−1 wrong
 * ones. Wrong answers are drawn from the notes nearest the right one —
 * a fret either side is the mistake people actually make — so a guess is
 * not given away by an obviously far-off option.
 */
export function choicesFor(p: Position, k: number, accidentals: boolean, rng = Math.random): string[] {
  const right = pcAt(p);
  const pool = (accidentals ? Array.from({ length: 12 }, (_, i) => i) : NATURAL_PCS).filter((pc) => pc !== right);
  const dist = (pc: number) => Math.min(mod12(pc - right), mod12(right - pc));
  const near = [...pool].sort((a, b) => dist(a) - dist(b) || rng() - 0.5).slice(0, Math.max(k - 1, 4));
  const wrong: number[] = [];
  while (wrong.length < k - 1 && near.length) wrong.push(near.splice(Math.floor(rng() * near.length), 1)[0]);
  // shown in note order, so the buttons do not jump around between questions
  return [right, ...wrong].sort((a, b) => a - b).map((pc) => PC_NAMES[pc]);
}

/**
 * "Weak spots": every position you have answered but not mastered — missed
 * at least once recently, or typically slower than the target. Deliberate
 * practice is spent where you fail, not where you are already fast.
 */
export function weakPositions(history: History, targetMs = TARGET_MS): Position[] {
  const out: Position[] = [];
  for (let string = 6; string >= 1; string--)
    for (let fret = 0; fret <= 12; fret++) {
      const s = statOf(history[posKey({ string, fret })], targetMs);
      if (s.n && !s.mastered && (s.accuracy < 1 || s.medianMs === null || s.medianMs > targetMs)) out.push({ string, fret });
    }
  return out;
}
