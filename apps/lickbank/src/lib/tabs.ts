import path from "path";

// Per-lick tabs read from the tab shown in the lesson video (~/claude/lab/lick-tabs pipeline), one JSON per lick.
// Kept as files next to the clips so the database is untouched.
export const TABS_DIR = path.resolve(process.cwd(), "..", "data", "tabs");

export interface TabEvent {
  t: number; // seconds from the start of the lick clip
  notes?: [number, number | string][]; // [string 1-6 (1 = high e), fret | "x" | "(9)"]
  chord?: string;
}

export interface LickTab {
  lickId: string;
  source: string; // how it was made, shown in the UI
  events: TabEvent[];
  chords?: { start: number; end: number; chord: string }[]; // detected from the lick's audio (Harte names, sounding pitch)
  capo?: number; // semitones the audio sounds above the tab's frets (capo / transposition)
}
