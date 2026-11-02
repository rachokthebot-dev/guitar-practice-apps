import * as Tone from "tone";
import { ensureAudioContext } from "./audio-engine";
import { TIMBRES, type Timbre } from "./degrees";

// Chord-quality ear training: hear a triad, name its quality. Each quality
// is a pair of stacked thirds, so the answer is about the sound of the
// thirds, not the root.

export type Quality = "maj" | "min" | "dim" | "aug";
export const QUALITIES: Quality[] = ["maj", "min", "dim", "aug"];
export const QUALITY_SEMIS: Record<Quality, [number, number, number]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
};
export const QUALITY_LABEL: Record<Quality, string> = { maj: "Major", min: "Minor", dim: "Diminished", aug: "Augmented" };
const SUFFIX: Record<Quality, string> = { maj: "", min: "m", dim: "°", aug: "+" };

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Roots named the way chord charts usually name them: flats for major
 *  chords (D♭, A♭), sharps where minor and diminished chords spell cleanly
 *  (C♯m, not D♭m with an F♭). */
const ROOTS_MAJ = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const ROOTS_MIN = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"];
const ROOTS_DIM = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const rootName = (pc: number, q: Quality) => (q === "min" ? ROOTS_MIN : q === "dim" ? ROOTS_DIM : ROOTS_MAJ)[pc];
const mod12 = (n: number) => ((n % 12) + 12) % 12;
const acc = (d: number) => (d === 1 ? "♯" : d === -1 ? "♭" : d === 2 ? "𝄪" : d === -2 ? "𝄫" : "");

/** The triad spelled in thirds: root, the letter two up, the letter four up. */
export function spellTriad(rootPc: number, q: Quality): string[] {
  const root = rootName(rootPc, q);
  const li = LETTERS.indexOf(root[0]);
  return QUALITY_SEMIS[q].map((semi, i) => {
    if (i === 0) return root;
    const letter = LETTERS[(li + 2 * i) % 7];
    let d = mod12(rootPc + semi - LETTER_PC[letter]);
    if (d > 6) d -= 12;
    return letter + acc(d);
  });
}

export const chordName = (rootPc: number, q: Quality) => rootName(rootPc, q) + SUFFIX[q];

export interface QualityQuestion {
  rootPc: number;
  rootMidi: number;
  quality: Quality;
  timbre: Timbre;
}

export function makeQualityQuestion(set: Quality[], timbre: Timbre | "vary"): QualityQuestion {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const rootPc = Math.floor(Math.random() * 12);
  // root between G2 and F♯3, so every chord sits in the same comfortable range
  const rootMidi = 43 + mod12(rootPc - 7);
  return { rootPc, rootMidi, quality: pick(set), timbre: timbre === "vary" ? pick(TIMBRES) : timbre };
}

let synth: Tone.PolySynth | null = null;
let current: Timbre | null = null;
const DB: Record<Timbre, number> = { triangle: -8, sine: -6, square: -18, sawtooth: -18 };

function getSynth(t: Timbre) {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, { envelope: { attack: 0.02, decay: 0.3, sustain: 0.45, release: 0.9 } }).toDestination();
    synth.maxPolyphony = 8;
  }
  if (current !== t) {
    synth.set({ oscillator: { type: t } });
    synth.volume.value = DB[t];
    current = t;
  }
  return synth;
}

/** Up the chord one note at a time, then all three together. */
export async function playQuality(q: QualityQuestion) {
  await ensureAudioContext();
  const s = getSynth(q.timbre);
  const notes = QUALITY_SEMIS[q.quality].map((x) => Tone.Frequency(q.rootMidi + x, "midi").toFrequency());
  const t0 = Tone.now();
  notes.forEach((f, i) => s.triggerAttackRelease(f, 0.5, t0 + i * 0.45));
  s.triggerAttackRelease(notes, 1.6, t0 + 3 * 0.45 + 0.2);
}

export { TIMBRES };
