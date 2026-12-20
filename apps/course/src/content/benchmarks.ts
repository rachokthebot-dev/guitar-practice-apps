/** The five weekly benchmarks. Same test every time, so the numbers compare. */
export interface Metric {
  id: string;
  label: string;
  unit: string;
  /** Which direction is improvement. */
  better: "lower" | "higher";
  test: string;
  /** Sensible bounds for the input field. */
  min: number;
  max: number;
  step: number;
}

export const METRICS: Metric[] = [
  {
    id: "fretboard_sec",
    label: "Fretboard naming",
    unit: "s / note",
    better: "lower",
    test: "The drill above: 20 random positions (Weeks 1–2 strings 6 and 5; from Week 3 all strings). Add 2 s to the total time for each wrong answer, then divide by 20.",
    min: 0,
    max: 30,
    step: 0.1,
  },
  {
    id: "degree_pct",
    label: "Scale degrees by ear",
    unit: "%",
    better: "higher",
    test: "20 notes after a cadence, random keys, mixed sounds, using this week's degree set. Sing each before answering.",
    min: 0,
    max: 100,
    step: 1,
  },
  {
    id: "chord_pct",
    label: "Chords & progressions by ear",
    unit: "%",
    better: "higher",
    test: "From Week 2: 10 trials of chord quality (major/minor), later progressions. Not tested in Week 1.",
    min: 0,
    max: 100,
    step: 1,
  },
  {
    id: "sing_cents",
    label: "Sing-back accuracy",
    unit: "¢ off",
    better: "lower",
    test: "Over a drone, sing 1-3-5-3-1 (more degrees later). Read the tuner on each note and log the average cents off, ignoring the sign.",
    min: 0,
    max: 200,
    step: 1,
  },
  {
    id: "transcribe_bars",
    label: "Transcription",
    unit: "bars / 10 min",
    better: "higher",
    test: "From Week 5: bars of a new song's chords (later melody) written down correctly in 10 minutes.",
    min: 0,
    max: 64,
    step: 1,
  },
];

export const metricById = (id: string) => METRICS.find((m) => m.id === id);
