/** Seconds into the recording for each step of a lick. */
export interface LickSync {
  t: number[];
  end: number;
  /** False when the tab's notes are hard to hear there, so the timing may be off. */
  ok: boolean;
  /** Set by hand, in seconds; added to every time. */
  nudge: number;
}

export type Sync =
  | { status: "working" }
  | { status: "failed"; message: string }
  | { status: "ready"; audio: string; confidence: number; licks: LickSync[] };

/** A lick's timing only fits while the lesson still has the same steps. */
export const syncFits = (s: Sync | null, licks: { steps: unknown[] }[]) =>
  s?.status === "ready" && s.licks.length === licks.length && s.licks.every((l, i) => l.t.length === licks[i].steps.length);

/** The step sounding at `now`: the last one that has started. */
export function stepAt(l: LickSync, now: number): number {
  let i = 0;
  while (i + 1 < l.t.length && l.t[i + 1] + l.nudge <= now) i++;
  return i;
}
