// The lesson format (lesson.json), its timing and its checks.
//
// Claude writes everything here except `shreddy`, which the job fills in.

import {
  CHORD_RE,
  type Key,
  type Note,
  bestShape,
  degreeOf,
  intervalName,
  midiOf,
  mod12,
  nameOf,
  parseChord,
  parseKey,
  scaleIdOf,
} from "./theory";

export interface Step {
  /** Notes sounding together: [string, fret], string 1 = high e. */
  n: Note[];
  /** Length in eighth notes (fractions allowed: 0.5 = 16th, 2/3 = triplet 8th). Default 1. */
  d?: number;
  /** Silence before this step, in eighth notes. Default 0. */
  rest?: number;
  /** Bend in semitones (on every note of the step). */
  b?: number;
  /** 1 = bend is released back to the fretted note. */
  r?: number;
  /** How the step is reached: h = hammer-on, p = pull-off, s = slide, v = vibrato. */
  t?: "h" | "p" | "s" | "v";
  /** Key override from this step on (a modulation). */
  k?: string;
  /** Short caption shown with the step. */
  c?: string;
}

export interface Paragraph {
  text: string;
  /** Step the neck jumps to when this paragraph scrolls into view. */
  step?: number;
}

export interface Lick {
  short: string;
  title: string;
  /** Source reference, e.g. "Screenshot 2 · bars 9–12". */
  where: string;
  /** First and last bar, numbered as in the screenshots. */
  bars: [number, number];
  /** Beats into bars[0] where the first step (or its rest) starts. Default 0. */
  beat?: number;
  key: string;
  scale: string;
  /** Quarter-note bpm for this lick when it differs from the song's (tempo changes). */
  tempo?: number;
  /** [first step index, chord, roman numeral]. */
  prog: [number, string, string][];
  progSrc: string;
  steps: Step[];
  hook: string;
  body: (string | Paragraph)[];
  tip: string;
  /** How to play it, phrase by phrase. */
  play?: Paragraph[];
  /** Suggested fretting fingers per step, in the order of the step's notes: 1–4, 0 = open string. */
  fingers?: number[][];
}

export interface Lesson {
  version: 2;
  song: string;
  artist: string;
  /** Tab tempo, quarter-note bpm. */
  tempo: number;
  /** Beats per bar. */
  timeSig: number;
  key: string;
  bigIdea: string;
  /** Five things to remember. */
  rules: string[];
  /** Practice plan, from slow to full speed, in order. */
  practice?: string[];
  /** Doubtful readings and other caveats, shown at the end. */
  notes: string[];
  /** Which part of the tab this is, e.g. "Lead guitar 1 (Felder)". */
  part?: string;
  licks: Lick[];
  shreddy?: { songId: string; sectionId: string; sectionName: string; startSec: number; endSec: number };
}

export const paragraphs = (l: Lick): Paragraph[] => l.body.map((p) => (typeof p === "string" ? { text: p } : p));

export const keyAt = (l: Lick, i: number): Key => {
  let k = l.key;
  for (let j = 0; j <= i && j < l.steps.length; j++) if (l.steps[j].k) k = l.steps[j].k!;
  return parseKey(k);
};

export const chordAt = (l: Lick, i: number) => {
  let e = l.prog[0];
  for (const x of l.prog) if (x[0] <= i) e = x;
  return e;
};

// ---------------------------------------------------------------- timing

/** Start of each step and the lick's end, in beats from the lick's first step. */
export function stepBeats(l: Lick): { starts: number[]; end: number } {
  // The first step's rest only places the lick in its bar; playback starts on the first note.
  const starts: number[] = [];
  let t = 0;
  l.steps.forEach((s, i) => {
    if (i > 0) t += (s.rest ?? 0) / 2;
    starts.push(t);
    t += (s.d ?? 1) / 2;
  });
  return { starts, end: t };
}

// ---------------------------------------------------------------- facts

export const lickTempo = (L: Lesson, l: Lick) => l.tempo ?? L.tempo;

const DUR_NAME: Record<string, string> = {
  "0.25": "32nd", "0.5": "16th", "0.75": "dotted 16th", "1": "8th", "1.5": "dotted 8th", "2": "quarter", "3": "dotted quarter",
  "4": "half", "6": "dotted half", "8": "whole", "0.333": "16th triplet", "0.667": "8th triplet", "1.333": "quarter triplet",
};
export const durName = (d: number) => DUR_NAME[String(Math.round(d * 1000) / 1000)] ?? `${d} eighths`;

/** Where each step falls: bar number and 1-based beat, from bars[0], beat and the rhythm. */
export function stepPositions(l: Lick, timeSig: number): { bar: number; beat: number }[] {
  const lead = (l.beat ?? 0) + (l.steps[0]?.rest ?? 0) / 2;
  return stepBeats(l).starts.map((b) => {
    const abs = lead + b;
    const bar = Math.floor(abs / timeSig + 1e-6);
    return { bar: l.bars[0] + bar, beat: Math.round((abs - bar * timeSig + 1) * 1000) / 1000 };
  });
}

/** A note's name against a chord root; "*" in facts marks a non-chord tone. */
export const CHORD_ROLE = ["R", "b9", "9", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];

export interface StepFact {
  i: number;
  /** Scientific pitch, e.g. "B4/G#3", so octaves can't be confused. */
  pitches: string;
  /** Each note against the chord in force: "E=4 (tension), B=R" over a B chord. */
  vsChord: string;
  /** "bar 41 beat 2.5 · 16th (rest 8th before)" */
  when: string;
  notes: string;
  interval: string;
  degrees: string;
  key: string;
  chord: string;
  shape: string;
}

/** What the notes actually are, step by step. Used by the validator and as a fact sheet for Claude. */
export function lickFacts(l: Lick, timeSig = 4): StepFact[] {
  const pos = stepPositions(l, timeSig);
  return l.steps.map((s, i) => {
    const key = keyAt(l, i);
    const ms = s.n.map(midiOf).sort((a, b) => b - a);
    const interval = ms.length === 1 ? "single" : ms.length === 2 ? intervalName(ms[0], ms[1]) : "chord";
    const [, chordName, roman] = chordAt(l, i);
    let shape = "";
    try {
      const inst = bestShape(s.n, parseChord(chordName));
      if (inst) shape = `${inst.letter}-shape ${inst.lo}–${inst.hi}`;
    } catch {
      shape = "?";
    }
    const when = `bar ${pos[i].bar} beat ${pos[i].beat} · ${durName(s.d ?? 1)}${s.rest ? ` (rest ${durName(s.rest)} before)` : ""}`;
    let vsChord = "";
    try {
      const ch = parseChord(chordName);
      vsChord = ms
        .map((m) => {
          const off = mod12(m - ch.root);
          return `${CHORD_ROLE[off]}${ch.tones.includes(off) ? "" : "*"}`;
        })
        .join("/");
    } catch {
      vsChord = "?";
    }
    return {
      i,
      vsChord,
      pitches: ms.map((m) => `${nameOf(m)}${Math.floor(m / 12) - 1}`).join("/"),
      when,
      notes: ms.map(nameOf).join("/") + (s.b ? ` bend→${nameOf(ms[0] + s.b)}${s.r ? " rel" : ""}` : ""),
      interval,
      degrees: ms.map((m) => degreeOf(m, key)).join("/"),
      key: key.name,
      chord: `${chordName} (${roman})`,
      shape,
    };
  });
}

// ---------------------------------------------------------------- validation

export interface Report {
  errors: string[];
  warnings: string[];
}

const INTERVAL_CLAIM = /\b(minor|major|perfect) (2nd|3rd|4th|5th|6th|7th)s?\b|\b(4ths|6ths|3rds|5ths)\b|\boctaves?\b(?! (?:higher|lower|up|down|above|below))/gi;

function claimedSemitones(m: string): number[] {
  const s = m.toLowerCase();
  const table: Record<string, number[]> = {
    "minor 2nd": [1], "major 2nd": [2], "minor 3rd": [3], "major 3rd": [4], "perfect 4th": [5],
    "perfect 5th": [7], "minor 6th": [8], "major 6th": [9], "minor 7th": [10], "major 7th": [11],
    "3rds": [3, 4], "4ths": [5], "5ths": [7], "6ths": [8, 9], octave: [12], octaves: [12],
  };
  return table[s.replace(/s$/, "")] ?? table[s] ?? [];
}

const strip = (html: string) => html.replace(/<[^>]+>/g, "");

export function validateLesson(x: unknown): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const L = x as Lesson;
  const need = (ok: unknown, msg: string) => {
    if (!ok) errors.push(msg);
    return !!ok;
  };

  if (!need(L && typeof L === "object", "lesson is not an object")) return { errors, warnings };
  need(L.version === 2, "version must be 2");
  for (const f of ["song", "artist", "key", "bigIdea"] as const) need(typeof L[f] === "string" && L[f], `${f} missing`);
  need(typeof L.tempo === "number" && L.tempo > 30 && L.tempo < 300, "tempo must be a quarter-note bpm between 30 and 300");
  need([2, 3, 4, 5, 6, 7, 12].includes(L.timeSig), "timeSig must be beats per bar (e.g. 4)");
  try {
    parseKey(L.key);
  } catch (e) {
    errors.push(String((e as Error).message));
  }
  need(Array.isArray(L.rules) && L.rules.length >= 3 && L.rules.length <= 7, "rules: 3–7 items");
  need(Array.isArray(L.notes), "notes must be an array (can be empty)");
  if (L.practice !== undefined) need(Array.isArray(L.practice) && L.practice.length >= 2 && L.practice.length <= 7, "practice: 2–7 steps");
  if (!need(Array.isArray(L.licks) && L.licks.length > 0, "licks missing")) return { errors, warnings };

  L.licks.forEach((l, li) => {
    const at = `lick ${li + 1} (${l?.short ?? "?"})`;
    for (const f of ["short", "title", "where", "hook", "tip", "progSrc"] as const) need(typeof l[f] === "string" && l[f], `${at}: ${f} missing`);
    need(Array.isArray(l.bars) && l.bars.length === 2 && l.bars[0] >= 1 && l.bars[1] >= l.bars[0], `${at}: bars must be [first, last] with first ≥ 1`);
    try {
      parseKey(l.key);
    } catch (e) {
      errors.push(`${at}: ${(e as Error).message}`);
    }
    if (scaleIdOf(l.scale) === "off" && l.scale !== "off") warnings.push(`${at}: unknown scale "${l.scale}"`);
    if (l.tempo !== undefined) need(typeof l.tempo === "number" && l.tempo > 30 && l.tempo < 300, `${at}: tempo must be a quarter-note bpm`);
    if (!need(Array.isArray(l.steps) && l.steps.length > 0, `${at}: no steps`)) return;
    l.steps.forEach((s, si) => {
      const sat = `${at} step ${si}`;
      if (!need(Array.isArray(s.n) && s.n.length > 0, `${sat}: no notes`)) return;
      const strings = new Set<number>();
      s.n.forEach((n) => {
        need(Array.isArray(n) && Number.isInteger(n[0]) && n[0] >= 1 && n[0] <= 6, `${sat}: string must be 1–6`);
        need(Number.isInteger(n[1]) && n[1] >= 0 && n[1] <= 24, `${sat}: fret must be 0–24`);
        if (strings.has(n[0])) errors.push(`${sat}: two notes on string ${n[0]}`);
        strings.add(n[0]);
      });
      if (s.d !== undefined) need(typeof s.d === "number" && s.d > 0 && s.d <= 32, `${sat}: d must be > 0 eighths`);
      if (s.rest !== undefined) need(typeof s.rest === "number" && s.rest >= 0, `${sat}: rest must be ≥ 0`);
      if (s.b !== undefined) need([1, 2, 3, 4].includes(s.b), `${sat}: bend must be 1–4 semitones`);
      if (s.k !== undefined) {
        try {
          parseKey(s.k);
        } catch (e) {
          errors.push(`${sat}: ${(e as Error).message}`);
        }
      }
    });
    if (need(Array.isArray(l.prog) && l.prog.length > 0, `${at}: prog missing`)) {
      need(l.prog[0][0] === 0, `${at}: prog must start at step 0`);
      l.prog.forEach((p, pi) => {
        need(Number.isInteger(p[0]) && p[0] >= 0 && p[0] < l.steps.length, `${at}: prog[${pi}] step out of range`);
        need(CHORD_RE.test(p[1]), `${at}: prog[${pi}] bad chord "${p[1]}"`);
        if (pi > 0) need(p[0] > l.prog[pi - 1][0], `${at}: prog steps must increase`);
      });
    }
    if (need(Array.isArray(l.body) && l.body.length >= 2 && l.body.length <= 6, `${at}: body needs 2–6 paragraphs`)) {
      paragraphs(l).forEach((p, pi) => {
        if (p.step !== undefined) need(Number.isInteger(p.step) && p.step >= 0 && p.step < l.steps.length, `${at}: body[${pi}].step out of range`);
      });
    }
    if (l.play !== undefined && need(Array.isArray(l.play) && l.play.length >= 1 && l.play.length <= 5, `${at}: play needs 1–5 paragraphs`)) {
      l.play.forEach((p, pi) => {
        need(typeof p?.text === "string" && p.text, `${at}: play[${pi}].text missing`);
        if (p?.step !== undefined) need(Number.isInteger(p.step) && p.step >= 0 && p.step < l.steps.length, `${at}: play[${pi}].step out of range`);
      });
    }
    if (l.fingers !== undefined && need(Array.isArray(l.fingers) && l.fingers.length === l.steps.length, `${at}: fingers needs one entry per step`)) {
      l.fingers.forEach((fs, si) => {
        const n = l.steps[si].n;
        if (!need(Array.isArray(fs) && fs.length === n.length, `${at}: fingers[${si}] needs one finger per note`)) return;
        fs.forEach((f, j) => need(Number.isInteger(f) && f >= 0 && f <= 4 && (f === 0) === (n[j][1] === 0), `${at}: fingers[${si}]: use 1–4, and 0 only for an open string`));
      });
    }
    if (errors.length) return;
    // Rhythm check: the notes and rests must fit the bars the lick claims.
    const span = (l.bars[1] - l.bars[0] + 1) * L.timeSig;
    const used = (l.beat ?? 0) + (l.steps[0].rest ?? 0) / 2 + stepBeats(l).end;
    if (used > span + 0.01) {
      errors.push(`${at}: rhythm runs ${+(used - span).toFixed(3)} beats past the end of bar ${l.bars[1]} — check note lengths, rests, ties and triplets`);
    } else if (span - used >= L.timeSig) {
      warnings.push(`${at}: rhythm ends ${+(span - used).toFixed(3)} beats before the end of bar ${l.bars[1]}; is bars[1] right, or is a note length too short?`);
    }
    // Harmony goes in hook, body and tip; technique has its own place in play.
    const HOWTO = /\b(finger(s|ing)?|pinky|thumb|pick(ing)?|strum\w*|fretting hand|pluck|mute|palm|stretch\w*|wrist|alternate picking|hand position)\b/i;
    const allText = strip([l.hook, l.tip, ...paragraphs(l).map((p) => p.text)].join(" "));
    const how = HOWTO.exec(allText);
    if (how) warnings.push(`${at}: says "${how[0]}" — explain the harmony there and put how to play it in "play"`);
    // Music check: every interval the text names must occur in the lick.
    const gaps = new Set<number>();
    const add = (d: number) => {
      gaps.add(d);
      gaps.add(d % 12 === 0 ? 12 : d % 12);
    };
    l.steps.forEach((s, si) => {
      const ms = s.n.map(midiOf);
      // Melodic jumps count too ("climbs a 4th"), from the previous step's top note.
      if (si > 0) add(Math.abs(Math.max(...ms) - Math.max(...l.steps[si - 1].n.map(midiOf))));
      for (let a = 0; a < ms.length; a++) for (let b = a + 1; b < ms.length; b++) {
        add(Math.abs(ms[a] - ms[b]));
      }
    });
    const text = strip([l.hook, l.tip, ...paragraphs(l).map((p) => p.text)].join(" "));
    for (const m of text.matchAll(INTERVAL_CLAIM)) {
      const want = claimedSemitones(m[0]);
      if (want.length && !want.some((w) => gaps.has(w))) {
        warnings.push(`${at}: text says "${m[0]}" but no two notes in the lick (together or one after another) are that far apart`);
      }
    }
  });

  return { errors, warnings };
}
