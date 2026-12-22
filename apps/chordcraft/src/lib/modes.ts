import * as Tone from "tone";
import { ensureAudioContext } from "./audio-engine";
import { earPiano } from "./piano";
import { DEGREE_KEYS, TIMBRES, spellMajor, type Timbre } from "./degrees";

// Modes heard as colours: a drone on the tonic, the scale over it, and a
// two-chord vamp built on the mode's characteristic chord.

export type Mode = "ionian" | "dorian" | "phrygian" | "lydian" | "mixolydian" | "aeolian";
export const MODES: Mode[] = ["ionian", "dorian", "phrygian", "lydian", "mixolydian", "aeolian"];
export const MODE_STEPS: Record<Mode, number[]> = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
};
/** Which degree of its parent major scale each mode starts on (semitones). */
const PARENT_OFFSET: Record<Mode, number> = { ionian: 0, dorian: 2, phrygian: 4, lydian: 5, mixolydian: 7, aeolian: 9 };
export const MODE_LABEL: Record<Mode, string> = {
  ionian: "Ionian (major)", dorian: "Dorian", phrygian: "Phrygian", lydian: "Lydian", mixolydian: "Mixolydian", aeolian: "Aeolian (minor)",
};
/** The note that gives each mode its colour, compared with plain major or minor. */
export const MODE_COLOUR: Record<Mode, string> = {
  ionian: "the major scale itself",
  dorian: "minor with a raised 6 (♮6)",
  phrygian: "minor with a lowered 2 (♭2)",
  lydian: "major with a raised 4 (♯4)",
  mixolydian: "major with a lowered 7 (♭7)",
  aeolian: "the natural minor scale",
};
/** The second chord of each vamp: the chord that contains the colour note (degree index, quality). */
const VAMP: Record<Mode, { degree: number; label: string }> = {
  ionian: { degree: 4, label: "I – V" },
  dorian: { degree: 3, label: "i – IV" },
  phrygian: { degree: 1, label: "i – ♭II" },
  lydian: { degree: 1, label: "I – II" },
  mixolydian: { degree: 6, label: "I – ♭VII" },
  aeolian: { degree: 5, label: "i – ♭VI" },
};

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const KEY_BY_PC: Record<number, string> = {};
DEGREE_KEYS.forEach((k) => { KEY_BY_PC[mod12(["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"].indexOf(k) * 7)] = k; });

export interface ModeQuestion { tonicPc: number; mode: Mode; timbre: Timbre }

/** The mode's notes spelled from its parent major scale. */
export function spellMode(q: { tonicPc: number; mode: Mode }) {
  const parent = KEY_BY_PC[mod12(q.tonicPc - PARENT_OFFSET[q.mode])];
  const scale = spellMajor(parent);
  const start = [0, 2, 4, 5, 7, 9, 11].indexOf(PARENT_OFFSET[q.mode]);
  return { parent: parent.replace("#", "♯").replace(/^([A-G])b$/, "$1♭"), notes: [...scale.slice(start), ...scale.slice(0, start)] };
}

export function makeModeQuestion(set: Mode[], timbre: Timbre | "vary"): ModeQuestion {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return { tonicPc: Math.floor(Math.random() * 12), mode: pick(set), timbre: timbre === "vary" ? pick(TIMBRES) : timbre };
}

let synth: Tone.PolySynth | null = null;
let drone: Tone.PolySynth | null = null;
const DB: Record<Timbre, number> = { triangle: -8, sine: -6, square: -18, sawtooth: -18 };
function voices(t: Timbre) {
  if (!synth) { synth = new Tone.PolySynth(Tone.Synth).toDestination(); synth.maxPolyphony = 8; }
  synth.set({ oscillator: { type: t }, envelope: { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.6 } });
  synth.volume.value = DB[t];
  // polyphonic, so a second press can start a new drone while the last one rings out
  if (!drone) { drone = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sine" }, envelope: { attack: 0.2, decay: 0, sustain: 1, release: 0.8 } }).toDestination(); drone.volume.value = -14; }
  return { synth: (t === "triangle" && earPiano.get()) || synth, drone };
}
const f = (m: number) => Tone.Frequency(m, "midi").toFrequency();

/** Drone on the tonic, the scale up and back over it. */
export async function playModeScale(q: ModeQuestion) {
  await ensureAudioContext();
  const { synth: s, drone: d } = voices(q.timbre);
  const t0 = Tone.now() + 0.05, tonic = 57 + mod12(q.tonicPc - 9); // tonic between A3 and G♯4
  const run = [...MODE_STEPS[q.mode], 12, ...[...MODE_STEPS[q.mode]].reverse()];
  d.triggerAttackRelease(f(tonic - 24), run.length * 0.38 + 0.6, t0);
  run.forEach((x, i) => s.triggerAttackRelease(f(tonic + x), 0.34, t0 + 0.4 + i * 0.38));
}

/** Tonic chord ↔ the chord holding the colour note, twice, over the drone. */
export async function playModeVamp(q: ModeQuestion) {
  await ensureAudioContext();
  const { synth: s, drone: d } = voices(q.timbre);
  const steps = MODE_STEPS[q.mode], t0 = Tone.now() + 0.05, tonic = 48 + mod12(q.tonicPc - 7);
  const triad = (deg: number) => [0, 2, 4].map((k) => { const i = deg + k; return steps[i % 7] + (i >= 7 ? 12 : 0); });
  const a = triad(0), b = triad(VAMP[q.mode].degree);
  d.triggerAttackRelease(f(tonic - 12), 4 * 1.1 + 0.5, t0);
  [a, b, a, b].forEach((ch, i) => s.triggerAttackRelease(ch.map((x) => f(tonic + x)), 1.0, t0 + i * 1.1));
}

export const vampLabel = (m: Mode) => VAMP[m].label;
