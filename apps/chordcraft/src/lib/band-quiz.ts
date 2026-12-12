// Band mode: guess the chord loop of a real-sounding backing track.
// Tracks come from apps/scripts/backing_harvest.py (ACE Music, chords read back with ChordMini), so the answer is
// what the band actually plays. Wrong answers are near-misses of the right loop.

export interface BandTrack {
  id: string;
  file: string;
  chords: string[]; // e.g. ["C", "Dm", "Am", "F"]
  style: string;
  bpm: number;
  cycles: number;
  barsPerChord: number | null; // null when chords differ in length
  chordBars?: number[]; // bars per chord, in loop order
  seconds: number;
  progressionId: string | null; // set when the loop is one of ChordCraft's named progressions
  progressionKey: string | null;
}

export interface BandQuestion { track: BandTrack; options: string[][] } // options include track.chords

const NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

export function parseChord(name: string): { pc: number; q: "" | "m" | "dim" } {
  const m = /^([A-G][#b]?)(m|dim)?$/.exec(name);
  if (!m) throw new Error(`bad chord ${name}`);
  return { pc: PC[m[1]], q: (m[2] ?? "") as "" | "m" | "dim" };
}
const chordAt = (pc: number, q: string) => NAMES[((pc % 12) + 12) % 12] + q;

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
/** A loop heard from a different bar is the same loop: C Dm Am F == Am F C Dm. */
export function isRotation(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.some((_, k) => same(a, [...b.slice(k), ...b.slice(0, k)]));
}

/** Near-misses: one chord's quality flipped, one chord moved by a 4th/5th/whole step, or two chords swapped. */
export function distractors(correct: string[], count = 3, rand: () => number = Math.random): string[][] {
  const cands: string[][] = [];
  correct.forEach((c, i) => {
    const { pc, q } = parseChord(c);
    const put = (x: string) => cands.push(correct.map((y, j) => (j === i ? x : y)));
    if (q !== "dim") put(chordAt(pc, q === "m" ? "" : "m"));
    for (const step of [5, 7, 2, -2]) put(chordAt(pc + step, q));
  });
  for (let i = 0; i < correct.length; i++) {
    const j = (i + 1) % correct.length;
    if (correct.length > 2 && j !== 0) {
      const s = [...correct]; [s[i], s[j]] = [s[j], s[i]]; cands.push(s);
    }
  }
  const valid = cands.filter((d) => d.every((c, i) => c !== d[(i + 1) % d.length]) && !isRotation(d, correct));
  const out: string[][] = [];
  while (valid.length && out.length < count) {
    const d = valid.splice(Math.floor(rand() * valid.length), 1)[0];
    if (!out.some((o) => isRotation(o, d))) out.push(d);
  }
  return out;
}

export function makeBandQuestion(tracks: BandTrack[], style: string | "all", rand: () => number = Math.random): BandQuestion | null {
  const pool = style === "all" ? tracks : tracks.filter((t) => t.style === style);
  if (!pool.length) return null;
  const track = pool[Math.floor(rand() * pool.length)];
  const options = [track.chords, ...distractors(track.chords, 3, rand)];
  for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
  return { track, options };
}

/** Spell a loop consistently: F# becomes Gb when the loop already uses flats (Gb Db Ab Bbm, not F# Db Ab Bbm). */
export function spellLoop(chords: string[], context: string[] = chords): string[] {
  const flats = context.some((c) => /^[A-G]b/.test(c));
  return flats ? chords.map((c) => c.replace(/^F#/, "Gb")) : chords;
}
