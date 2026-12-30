import { isClean, type Score } from "@music-apps/shared/timing";
import type { Position } from "./fretboard";

export interface Pattern { id: string; label: string; hint: string; notes: Position[] | null } // null = any note

const run = (strings: [number, number[]][]): Position[] => {
  const up = strings.flatMap(([string, frets]) => frets.map((fret) => ({ string, fret })));
  return [...up, ...up.slice(1, -1).reverse()]; // up and back, ready to repeat
};

export const PATTERNS: Pattern[] = [
  { id: "one", label: "One note", hint: "Any note, over and over. Just the timing.", notes: null },
  { id: "spider", label: "1-2-3-4", hint: "Frets 5 to 8, one finger per fret", notes: run([6, 5, 4, 3, 2, 1].map((s) => [s, [5, 6, 7, 8]])) },
  { id: "pent", label: "A minor pentatonic", hint: "Box 1, up and down", notes: run([[6, [5, 8]], [5, [5, 7]], [4, [5, 7]], [3, [5, 7]], [2, [5, 8]], [1, [5, 8]]]) },
  { id: "major", label: "G major scale", hint: "Second position, up and down", notes: run([[6, [3, 5]], [5, [2, 3, 5]], [4, [2, 4, 5]], [3, [2, 4, 5]], [2, [3, 5]], [1, [2, 3]]]) },
];

export const FEELS = [{ per: 1, label: "Quarters" }, { per: 2, label: "Eighths" }, { per: 3, label: "Triplets" }, { per: 4, label: "Sixteenths" }];

export const MIN_BPM = 40, MAX_BPM = 200;

/** Tempo for the next take: up when clean, down when it fell apart, else the same again. */
export function nextBpm(bpm: number, r: Score): number {
  const step = isClean(r) ? 5 : r.onTime < 0.6 * r.asked || r.asked - r.played + r.wrong > 0.2 * r.asked ? -5 : 0;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, bpm + step));
}
