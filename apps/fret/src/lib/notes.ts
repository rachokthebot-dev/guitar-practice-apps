// The memory devices from "Moonwalking with Einstein", applied to the neck.
//
// Elaborative encoding: a bare letter is hard to remember, a vivid picture
// is easy — so every natural note is a coloured creature whose name starts
// with its letter. A sharp/flat is the two creatures it sits between.
//
// Memory palace: the inlay dots (frets 3, 5, 7, 9, 12) and the nut are the
// "rooms" of each string, where its creatures live. Every other fret is a
// short count from the nearest room — chunking, instead of counting up from
// the nut every time.

import { NATURAL_PCS, PC_NAMES, mod12, pcAt, type Position } from "./fretboard";

export interface Look { letter: string; creature: string; emoji: string; color: string; ink: string }

/** By natural pitch class. Colours run through the rainbow in note order, so neighbours look related. */
const LOOKS: Record<number, Look> = {
  0: { letter: "C", creature: "Crab", emoji: "🦀", color: "#e5484d", ink: "#ffffff" },
  2: { letter: "D", creature: "Dog", emoji: "🐕", color: "#f76b15", ink: "#1f1300" },
  4: { letter: "E", creature: "Elephant", emoji: "🐘", color: "#ffc53d", ink: "#2b1d00" },
  5: { letter: "F", creature: "Frog", emoji: "🐸", color: "#46a758", ink: "#ffffff" },
  7: { letter: "G", creature: "Ghost", emoji: "👻", color: "#12a594", ink: "#ffffff" },
  9: { letter: "A", creature: "Astronaut", emoji: "🧑‍🚀", color: "#3e63dd", ink: "#ffffff" },
  11: { letter: "B", creature: "Butterfly", emoji: "🦋", color: "#8e4ec6", ink: "#ffffff" },
};
export const CAST: Look[] = NATURAL_PCS.map((pc) => LOOKS[pc]);

/** One look for a natural note; the two neighbours (lower, upper) for a sharp/flat. */
export const looksOf = (pc: number): Look[] => (LOOKS[mod12(pc)] ? [LOOKS[mod12(pc)]] : [LOOKS[mod12(pc - 1)], LOOKS[mod12(pc + 1)]]);

/** CSS background for a note: its colour, or a hard split between the two neighbours. */
export function noteBg(pc: number) {
  const l = looksOf(pc);
  return l.length === 1 ? l[0].color : `linear-gradient(135deg, ${l[0].color} 50%, ${l[1].color} 50%)`;
}
export const noteInk = (pc: number) => (looksOf(pc).length === 1 ? looksOf(pc)[0].ink : "#ffffff");
export const noteEmoji = (pc: number) => looksOf(pc).map((l) => l.emoji).join("");

/** The rooms of every string: the nut and the inlay frets. */
export const ROOMS = [0, 3, 5, 7, 9, 12];

/** How to find a position from the nearest room on its string, as a sentence. */
export function roomHook(p: Position): string {
  const pc = pcAt(p), name = looksOf(pc).length === 1 ? `${looksOf(pc)[0].emoji} ${looksOf(pc)[0].letter}` : null;
  const at = (f: number) => (f === 0 ? "the nut" : `the fret-${f} room`);
  if (ROOMS.includes(p.fret)) {
    return name ? `${name} lives in ${at(p.fret)} of string ${p.string}.` : `It sits in ${at(p.fret)}, between ${looksOf(pc).map((l) => `${l.emoji} ${l.letter}`).join(" and ")}.`;
  }
  // the nearest room, preferring one with a creature in it (a natural note) over a sharp/flat a fret closer
  const cost = (f: number) => Math.abs(f - p.fret) + (looksOf(pcAt({ string: p.string, fret: f })).length === 1 ? 0 : 1.5);
  const room = [...ROOMS].sort((a, b) => cost(a) - cost(b) || a - b)[0];
  const r = pcAt({ string: p.string, fret: room }), d = p.fret - room;
  const roomName = looksOf(r).length === 1 ? `${looksOf(r)[0].emoji} ${looksOf(r)[0].letter}` : PC_NAMES[r].split("/")[0];
  return `${Math.abs(d)} fret${Math.abs(d) === 1 ? "" : "s"} ${d > 0 ? "above" : "below"} ${roomName} at ${at(room)}.`;
}
