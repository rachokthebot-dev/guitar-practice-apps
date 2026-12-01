// Music maths for the fretboard: notes, degrees, intervals, scales and CAGED
// shapes. Pure functions only, shared by the viewer, the validator and the
// analysis prompt's fact sheet.
//
// Strings are numbered like tab: 1 = high e … 6 = low E, standard tuning.

export type Note = [string: number, fret: number];

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

/** MIDI note of each open string, indexed by string number (index 0 unused). */
export const OPEN_MIDI = [0, 64, 59, 55, 50, 45, 40];
export const MAX_FRET = 22;

export const midiOf = ([s, f]: Note) => OPEN_MIDI[s] + f;
export const nameOf = (midi: number) => NOTE_NAMES[((midi % 12) + 12) % 12];
export const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** Pitch class of a note name ("F#", "Bb", "E"). Throws on junk. */
export function pcOf(name: string): number {
  const n = FLATS[name] ?? name;
  const i = NOTE_NAMES.indexOf(n);
  if (i < 0) throw new Error(`Unknown note name "${name}"`);
  return i;
}

/** A key is a tonic plus "m" for minor: "E", "Bm", "F#m". */
export interface Key {
  name: string;
  tonic: number;
  minor: boolean;
}

export function parseKey(name: string): Key {
  const m = /^([A-G][#b]?)(m?)$/.exec(name);
  if (!m) throw new Error(`Bad key "${name}" (use e.g. "E", "Bm", "F#m")`);
  return { name, tonic: pcOf(m[1]), minor: m[2] === "m" };
}

/** Degree labels relative to the tonic, the way a guitarist says them. */
export const DEGREE = ["1", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];
export const degreeOf = (midi: number, key: Key) => DEGREE[mod12(midi - key.tonic)];

export const INTERVAL_NAMES: Record<number, string> = {
  0: "unison",
  1: "minor 2nd",
  2: "major 2nd",
  3: "minor 3rd",
  4: "major 3rd",
  5: "perfect 4th",
  6: "tritone",
  7: "perfect 5th",
  8: "minor 6th",
  9: "major 6th",
  10: "minor 7th",
  11: "major 7th",
  12: "octave",
};

/** Name of the gap between two MIDI notes, folded into one octave above 12. */
export function intervalName(a: number, b: number): string {
  const d = Math.abs(a - b);
  if (d === 0) return "unison";
  if (d === 12 || d === 24) return "octave";
  const base = INTERVAL_NAMES[d > 12 ? d % 12 : d];
  return d > 12 ? `${base} (+8va)` : base;
}

export type ScaleId = "off" | "pent" | "diatonic" | "harmonic" | "blues";

/** Scale steps by mode. "pent" and "diatonic" follow the key's quality. */
export function scaleSteps(id: ScaleId, key: Key): number[] {
  switch (id) {
    case "off":
      return [];
    case "pent":
      return key.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    case "diatonic":
      return key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    case "harmonic":
      return key.minor ? [0, 2, 3, 5, 7, 8, 11] : [0, 2, 4, 5, 7, 8, 11];
    case "blues":
      return key.minor ? [0, 3, 5, 6, 7, 10] : [0, 2, 3, 4, 7, 9];
  }
}

export const SCALE_LABEL: Record<ScaleId, (k: Key) => string> = {
  off: () => "Off",
  pent: (k) => (k.minor ? "Minor pentatonic" : "Major pentatonic"),
  diatonic: (k) => (k.minor ? "Natural minor" : "Major"),
  harmonic: () => "Harmonic minor",
  blues: () => "Blues",
};

/** Normalise the v1 prototype's scale ids. */
export function scaleIdOf(v: string): ScaleId {
  if (v === "major" || v === "minor") return "diatonic";
  if (["off", "pent", "diatonic", "harmonic", "blues"].includes(v)) return v as ScaleId;
  return "off";
}

// ---------------------------------------------------------------- chords

export interface Chord {
  name: string;
  root: number;
  minor: boolean;
  /** Pitch-class offsets from the root that belong to the chord. */
  tones: number[];
}

export const CHORD_RE = /^([A-G][#b]?)(m|maj7|m7|7sus4|7|sus2|sus4|dim|aug|add9|6|m6|5)?$/;

export function parseChord(name: string): Chord {
  const m = CHORD_RE.exec(name);
  if (!m) throw new Error(`Bad chord "${name}"`);
  const q = m[2] ?? "";
  const minor = q === "m" || q === "m7" || q === "m6" || q === "dim";
  const tones: Record<string, number[]> = {
    "": [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "7": [0, 4, 7, 10],
    sus2: [0, 2, 7], sus4: [0, 5, 7], "7sus4": [0, 5, 7, 10], dim: [0, 3, 6], aug: [0, 4, 8], add9: [0, 2, 4, 7],
    "6": [0, 4, 7, 9], m6: [0, 3, 7, 9], "5": [0, 7],
  };
  return { name, root: pcOf(m[1]), minor, tones: tones[q] };
}

export const ROLE: Record<number, string> = { 0: "R", 2: "9", 3: "b3", 4: "3", 5: "4", 6: "b5", 7: "5", 8: "#5", 9: "6", 10: "b7", 11: "7" };

// ---------------------------------------------------------------- CAGED

export type ShapeLetter = "C" | "A" | "G" | "E" | "D";
export const CAGED: ShapeLetter[] = ["C", "A", "G", "E", "D"];

export const SHAPE_COLOR: Record<ShapeLetter, string> = {
  C: "#ef5b7b",
  A: "#f5a623",
  G: "#3cc39a",
  E: "#4aa3ff",
  D: "#b48cff",
};

interface Template {
  pc: number;
  notes: Note[];
}

// Open-position chord grips. Placing one for another root slides every fret
// by the same offset, which is the whole point of CAGED.
const MAJOR: Record<ShapeLetter, Template> = {
  C: { pc: 0, notes: [[5, 3], [4, 2], [3, 0], [2, 1], [1, 0]] },
  A: { pc: 9, notes: [[5, 0], [4, 2], [3, 2], [2, 2], [1, 0]] },
  G: { pc: 7, notes: [[6, 3], [5, 2], [4, 0], [3, 0], [2, 0], [1, 3]] },
  E: { pc: 4, notes: [[6, 0], [5, 2], [4, 2], [3, 1], [2, 0], [1, 0]] },
  D: { pc: 2, notes: [[4, 0], [3, 2], [2, 3], [1, 2]] },
};

const MINOR: Record<ShapeLetter, Template> = {
  C: { pc: 0, notes: [[5, 3], [4, 1], [3, 0], [2, 1]] },
  A: { pc: 9, notes: [[5, 0], [4, 2], [3, 2], [2, 1], [1, 0]] },
  G: { pc: 7, notes: [[6, 3], [5, 1], [4, 0], [3, 0], [2, 3], [1, 3]] },
  E: { pc: 4, notes: [[6, 0], [5, 2], [4, 2], [3, 0], [2, 0], [1, 0]] },
  D: { pc: 2, notes: [[4, 0], [3, 2], [2, 3], [1, 1]] },
};

export interface ShapeInstance {
  letter: ShapeLetter;
  notes: Note[];
  lo: number;
  hi: number;
  root: number;
  minor: boolean;
}

/** Every playable instance (≤ MAX_FRET) of a shape for a chord root. */
export function shapeInstances(root: number, minor: boolean, letters: ShapeLetter[] = CAGED): ShapeInstance[] {
  const lib = minor ? MINOR : MAJOR;
  const out: ShapeInstance[] = [];
  for (const letter of letters) {
    const t = lib[letter];
    const off = mod12(root - t.pc);
    for (const base of [off, off + 12]) {
      const notes = t.notes.map(([s, f]) => [s, f + base] as Note);
      const frets = notes.map((n) => n[1]);
      if (Math.max(...frets) <= MAX_FRET) {
        out.push({ letter, notes, lo: Math.min(...frets), hi: Math.max(...frets), root, minor });
      }
    }
  }
  return out.sort((a, b) => a.lo - b.lo);
}

/**
 * The shape a group of notes sits in, for a given chord: most exact matches
 * wins, then the one nearest the notes' average fret (open strings ignored).
 * This is the prototype's rule, kept so lessons read the same.
 */
export function bestShape(notes: Note[], chord: Chord): ShapeInstance | null {
  const fretted = notes.filter((n) => n[1] > 0);
  const avg = fretted.length ? fretted.reduce((a, n) => a + n[1], 0) / fretted.length : 0;
  let best: { inst: ShapeInstance; v: number } | null = null;
  for (const inst of shapeInstances(chord.root, chord.minor)) {
    const hits = notes.filter(([s, f]) => inst.notes.some(([a, b]) => a === s && b === f)).length;
    const outside = avg < inst.lo ? inst.lo - avg : avg > inst.hi ? avg - inst.hi : 0;
    const dist = outside * 10 + Math.abs((inst.lo + inst.hi) / 2 - avg) * 0.1;
    const v = hits * 100 - dist;
    if (!best || v > best.v) best = { inst, v };
  }
  return best?.inst ?? null;
}
