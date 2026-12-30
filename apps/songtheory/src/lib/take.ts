import type { TakePlan } from "@music-apps/shared/use-take";
import { type Lick, stepBeats } from "./lesson";
import { midiOf } from "./theory";

/**
 * A lick as something to play along to a click. It starts where it sits in its bar, so the count-in and the accents are right.
 * Chords are checked for timing only; a bend may be heard anywhere between its two notes; hammer-ons, pull-offs and slides have no
 * pick attack, so not hearing one isn't a mistake.
 */
export function takePlan(l: Lick, bpm: number, timeSig: number): TakePlan {
  const { starts, end } = stepBeats(l), lead = ((l.beat ?? 0) + (l.steps[0]?.rest ?? 0) / 2) % timeSig;
  return {
    bpm, bar: timeSig, length: lead + end,
    notes: l.steps.map((s, i) => {
      const m = midiOf(s.n[0]);
      return { beat: lead + starts[i], midi: s.n.length > 1 ? null : s.b ? Array.from({ length: s.b + 1 }, (_, k) => m + k) : m, soft: s.t === "h" || s.t === "p" || s.t === "s" };
    }),
  };
}
