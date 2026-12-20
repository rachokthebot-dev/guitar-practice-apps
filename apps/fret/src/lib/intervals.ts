// Intervals from a root: which pairs of frets to ask and which answers to offer.
//
// Both notes sit in one scale box: four frets, one finger per fret, any of
// the six strings, the way a scale is played in one position. The second
// note is always above the root, up to an octave. Each interval carries the
// song most people hear it in (an elaborative-encoding hook, like the
// colours for notes).

import { midiAt, pcAt, type Position } from "./fretboard";
import { weightOf, type History } from "./picker";

export interface Interval { semis: number; short: string; name: string; song: string }
export const INTERVALS: Interval[] = [
  { semis: 1, short: "m2", name: "minor 2nd", song: "Jaws" },
  { semis: 2, short: "M2", name: "major 2nd", song: "Happy Birthday" },
  { semis: 3, short: "m3", name: "minor 3rd", song: "Greensleeves" },
  { semis: 4, short: "M3", name: "major 3rd", song: "When the Saints Go Marching In" },
  { semis: 5, short: "P4", name: "perfect 4th", song: "Here Comes the Bride" },
  { semis: 6, short: "TT", name: "tritone", song: "The Simpsons" },
  { semis: 7, short: "P5", name: "perfect 5th", song: "Star Wars" },
  { semis: 8, short: "m6", name: "minor 6th", song: "The Entertainer" },
  { semis: 9, short: "M6", name: "major 6th", song: "My Bonnie Lies Over the Ocean" },
  { semis: 10, short: "m7", name: "minor 7th", song: "Star Trek (original theme)" },
  { semis: 11, short: "M7", name: "major 7th", song: "Take On Me (chorus)" },
  { semis: 12, short: "P8", name: "octave", song: "Somewhere Over the Rainbow" },
];
export const intervalOf = (semis: number) => INTERVALS[semis - 1];

/** The intervals inside a major key, counted from its root. */
export const IN_KEY = [2, 4, 5, 7, 9, 11, 12];

/** box: the first fret of the four-fret position both notes are in. */
export interface IntervalQ { root: Position; target: Position; semis: number; box: number }
export const BOX_FRETS = 4;
export const intervalKey = (semis: number) => `i:${semis}`;

/** Every (root, target) pair inside one four-fret box, frets 0–maxFret. */
export function intervalPairs(rootPc: number, allowed: number[], maxFret = 12): IntervalQ[] {
  const out: IntervalQ[] = [];
  for (let rs = 6; rs >= 1; rs--)
    for (let rf = 0; rf <= maxFret; rf++) {
      const root = { string: rs, fret: rf };
      if (pcAt(root) !== rootPc) continue;
      for (let ts = 6; ts >= 1; ts--)
        for (let tf = Math.max(0, rf - (BOX_FRETS - 1)); tf <= Math.min(maxFret, rf + BOX_FRETS - 1); tf++) {
          const target = { string: ts, fret: tf }, semis = midiAt(target) - midiAt(root);
          // the lowest box that holds both notes (the box at the nut includes the open strings)
          if (allowed.includes(semis)) out.push({ root, target, semis, box: Math.max(0, Math.max(rf, tf) - (BOX_FRETS - 1)) });
        }
    }
  return out;
}

/**
 * The next question: an interval weighted by your history with it (missed
 * and slow ones more often, the same way as positions), not the one just
 * asked, then a random shape for it.
 */
export function pickInterval(pairs: IntervalQ[], history: History, last: number | null, rng = Math.random): IntervalQ {
  const semis = [...new Set(pairs.map((p) => p.semis))];
  const from = semis.length > 1 ? semis.filter((s) => s !== last) : semis;
  const w = from.map((s) => weightOf(history[intervalKey(s)]));
  let r = rng() * w.reduce((a, b) => a + b, 0), pick = from[from.length - 1];
  for (let i = 0; i < from.length; i++) if ((r -= w[i]) <= 0) { pick = from[i]; break; }
  const shapes = pairs.filter((p) => p.semis === pick);
  return shapes[Math.floor(rng() * shapes.length)];
}

/** The right interval and k−1 of its nearest neighbours (the ones that get confused), in size order. */
export function intervalChoices(semis: number, k: number, allowed: number[], rng = Math.random): number[] {
  const near = allowed.filter((s) => s !== semis).sort((a, b) => Math.abs(a - semis) - Math.abs(b - semis) || rng() - 0.5).slice(0, Math.max(k - 1, 3));
  const wrong: number[] = [];
  while (wrong.length < k - 1 && near.length) wrong.push(near.splice(Math.floor(rng() * near.length), 1)[0]);
  return [semis, ...wrong].sort((a, b) => a - b);
}
