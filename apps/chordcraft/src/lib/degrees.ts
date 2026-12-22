import * as Tone from "tone";
import { ensureAudioContext } from "./audio-engine";
import { earPiano } from "./piano";

// Functional ear training: a cadence sets the key, then one note is played
// and you name its scale degree. The note's role in the key is the skill,
// not its distance from the previous note.

export const MAJOR_DEGREE_SEMIS = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Keys named the way their scales are spelled (no D♯ major, no A♯ major). */
export const DEGREE_KEYS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];

export type Timbre = "triangle" | "sine" | "square" | "sawtooth";
export const TIMBRES: Timbre[] = ["triangle", "sine", "square", "sawtooth"];
const TIMBRE_DB: Record<Timbre, number> = { triangle: -8, sine: -6, square: -18, sawtooth: -18 };

const mod12 = (n: number) => ((n % 12) + 12) % 12;

function pcOf(key: string) {
  let pc = LETTER_PC[key[0]];
  for (const c of key.slice(1)) pc += c === "#" || c === "♯" ? 1 : c === "b" || c === "♭" ? -1 : 0;
  return mod12(pc);
}

/** The key's scale spelled one letter per degree, with ♯/♭ glyphs. */
export function spellMajor(key: string): string[] {
  let pc = pcOf(key);
  const li = LETTERS.indexOf(key[0]);
  return MAJOR_STEPS.map((step, d) => {
    const letter = LETTERS[(li + d) % 7];
    let diff = mod12(pc - LETTER_PC[letter]);
    if (diff > 6) diff -= 12;
    pc = mod12(pc + step);
    return letter + (diff === 1 ? "♯" : diff === -1 ? "♭" : diff === 2 ? "𝄪" : diff === -2 ? "𝄫" : "");
  });
}

export const displayKey = (key: string) => (key[1] === "b" ? key[0] + "♭" : key.replace("#", "♯"));

export interface DegreeQuestion {
  key: string;
  degree: number; // 1–7
  tonicMidi: number; // tonic of the cadence, octave 3
  noteMidi: number;
  timbre: Timbre;
}

export function makeDegreeQuestion(set: number[], keys: string[], timbre: Timbre | "vary", prev?: DegreeQuestion): DegreeQuestion {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  let degree = pick(set);
  // avoid the same answer three times in a row being likely: re-roll once on a repeat
  if (prev && degree === prev.degree && set.length > 1) degree = pick(set);
  const key = pick(keys);
  const tonicMidi = 48 + pcOf(key); // C3..B3
  // the test note sits in the octave above the tonic, or (half the time) the one above that,
  // so the answer cannot be read off the register
  const octaveUp = Math.random() < 0.5 ? 12 : 0;
  const noteMidi = tonicMidi + MAJOR_DEGREE_SEMIS[degree - 1] + octaveUp;
  return { key, degree, tonicMidi, noteMidi, timbre: timbre === "vary" ? pick(TIMBRES) : timbre };
}

let synth: Tone.PolySynth | null = null;
let current: Timbre | null = null;

function getSynth(t: Timbre): Tone.PolySynth | Tone.Sampler {
  const piano = t === "triangle" ? earPiano.get() : null; // the plain sound; the others are for variety
  if (piano) return piano;
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      envelope: { attack: 0.02, decay: 0.3, sustain: 0.45, release: 0.8 },
    }).toDestination();
    synth.maxPolyphony = 8;
  }
  if (current !== t) {
    synth.set({ oscillator: { type: t } });
    synth.volume.value = TIMBRE_DB[t];
    current = t;
  }
  return synth;
}

const f = (m: number) => Tone.Frequency(m, "midi").toFrequency();

/** I – IV – V – I in close voicings around the tonic. Returns its length in seconds. */
export async function playCadence(q: DegreeQuestion, at = 0): Promise<number> {
  await ensureAudioContext();
  const s = getSynth(q.timbre);
  const step = 0.7;
  const t0 = Tone.now() + at;
  const T = q.tonicMidi;
  [[0, 4, 7], [0, 5, 9], [-1, 2, 7], [0, 4, 7]].forEach((ch, i) => {
    s.triggerAttackRelease(ch.map((x) => f(T + x)), step * 0.95, t0 + i * step);
  });
  return 4 * step;
}

export async function playTestNote(q: DegreeQuestion, at = 0) {
  await ensureAudioContext();
  getSynth(q.timbre).triggerAttackRelease(f(q.noteMidi), 1.4, Tone.now() + at);
}

export async function playQuestion(q: DegreeQuestion) {
  const len = await playCadence(q);
  await playTestNote(q, len + 0.5);
}

/** Steps to sing from the degree to 1: down for 2–6, up one for 7. */
export function pathHome(degree: number): string {
  if (degree === 1) return "already home";
  if (degree === 7) return "up one step to 1";
  return `down ${degree - 1} step${degree - 1 === 1 ? "" : "s"}: ` + Array.from({ length: degree }, (_, i) => degree - i).join("–");
}

/* ---------- melody dictation ------------------------------------- */

export interface Melody {
  key: string;
  tonicMidi: number;
  degrees: number[]; // 1–8, 8 = the tonic an octave up
  timbre: Timbre;
}

const degreeSemis = (d: number) => (d === 8 ? 12 : MAJOR_DEGREE_SEMIS[d - 1]);

/**
 * A short diatonic melody: starts on 1, 3 or 5, mostly steps, the
 * occasional leap within the range — the shape of real tunes.
 */
export function makeMelody(len: number, top: number, keys: string[], timbre: Timbre | "vary"): Melody {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const starts = [1, 3, 5].filter((d) => d <= top);
  const out = [pick(starts)];
  while (out.length < len) {
    const prev = out[out.length - 1];
    const options: number[] = [];
    for (let d = 1; d <= top; d++) {
      if (d === prev) continue;
      const dist = Math.abs(d - prev);
      // weight steps over leaps: a step four times as likely as a 3rd, leaps beyond a 5th excluded
      const w = dist === 1 ? 4 : dist === 2 ? 2 : dist <= 4 ? 1 : 0;
      for (let i = 0; i < w; i++) options.push(d);
    }
    out.push(pick(options));
  }
  const key = pick(keys);
  const pc = pcOf(key);
  // tonic between G3 and F♯4, so melodies up to the octave stay singable
  return { key, tonicMidi: 60 + pc - (pc > 6 ? 12 : 0), degrees: out, timbre: timbre === "vary" ? pick(TIMBRES) : timbre };
}

export async function playMelody(m: Melody, withCadence = true) {
  await ensureAudioContext();
  const q: DegreeQuestion = { key: m.key, degree: 1, tonicMidi: m.tonicMidi - 12, noteMidi: m.tonicMidi, timbre: m.timbre };
  const start = withCadence ? (await playCadence(q)) + 0.6 : 0;
  const s = getSynth(m.timbre);
  const t0 = Tone.now() + start;
  m.degrees.forEach((d, i) => s.triggerAttackRelease(f(m.tonicMidi + degreeSemis(d)), 0.5, t0 + i * 0.6));
}
