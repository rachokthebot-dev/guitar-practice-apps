/** A link out of a module — to another music app, a lesson, or a page here. */
export interface Link {
  label: string;
  /** Root-absolute on the proxy origin: "/chordcraft/ear-training?…", "/course/lesson/…". */
  href: string;
}

/** One timed part of a day's session. Ticking every non-optional block completes the day. */
export interface Block {
  id: string; // unique within the day: "ear", "hands"
  title: string;
  minutes: number;
  steps: string[]; // **bold** is rendered
  links?: Link[];
  optional?: boolean;
  /** Done any time of day, outside the session (Anki). Counted, but not in the session's minutes. */
  anytime?: boolean;
  /** Shows the journal form (the close-of-session lines) under this block. */
  journal?: boolean;
  /** Shows the previous day's "tomorrow's first question" above the steps. */
  showsYesterday?: boolean;
}

export type DayKind = "loop" | "integration" | "rest";

export interface Day {
  day: number; // 1–7
  kind: DayKind;
  title: string;
  goal: string;
  blocks: Block[];
}

export interface Week {
  week: number; // 1–12
  title: string;
  phase: string;
  summary: string;
  doneWhen: string[];
  lesson?: { chapter: string; file: string; items: number };
  posters: string[];
  song: string;
  /** False until the week's day modules are written. */
  ready: boolean;
  days: Day[];
}
