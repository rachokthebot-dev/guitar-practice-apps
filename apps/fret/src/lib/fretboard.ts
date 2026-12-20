// Notes on the neck. Standard tuning, strings numbered the guitarist's way:
// 1 = high E (drawn on top), 6 = low E.

export const OPEN_MIDI: Record<number, number> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };

/** Note names by pitch class. Black keys get both spellings: "F♯/G♭". */
export const PC_NAMES = ["C", "C♯/D♭", "D", "D♯/E♭", "E", "F", "F♯/G♭", "G", "G♯/A♭", "A", "A♯/B♭", "B"];
export const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

export interface Position { string: number; fret: number }
export const posKey = (p: Position) => `${p.string}:${p.fret}`;

export const midiAt = (p: Position) => OPEN_MIDI[p.string] + p.fret;
export const pcAt = (p: Position) => mod12(midiAt(p));
export const nameAt = (p: Position) => PC_NAMES[pcAt(p)];
export const isNatural = (pc: number) => NATURAL_PCS.includes(pc);

export interface Scope {
  strings: number[]; // which strings are asked about
  maxFret: number; // 0..maxFret
  accidentals: boolean; // include sharps/flats, or natural notes only
}

/** Every position the scope asks about. */
export function positionsIn(scope: Scope): Position[] {
  const out: Position[] = [];
  for (const string of scope.strings)
    for (let fret = 0; fret <= scope.maxFret; fret++) {
      const p = { string, fret };
      if (scope.accidentals || isNatural(pcAt(p))) out.push(p);
    }
  return out;
}

/** Frequency of a MIDI note, A4 = 440 Hz. */
export const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
/** Nearest MIDI note and how many cents off, from a frequency. */
export function hzToMidi(hz: number) {
  const exact = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(exact);
  return { midi, cents: Math.round((exact - midi) * 100) };
}

/** The scopes most people step through, in order (the same order as FretGenius and the Course). */
export const PRESETS: { id: string; label: string; scope: Scope }[] = [
  { id: "low", label: "Strings 6 & 5 · naturals", scope: { strings: [6, 5], maxFret: 12, accidentals: false } },
  { id: "mid", label: "Strings 4 & 3 · naturals", scope: { strings: [4, 3], maxFret: 12, accidentals: false } },
  { id: "top", label: "Strings 2 & 1 · naturals", scope: { strings: [2, 1], maxFret: 12, accidentals: false } },
  { id: "all-nat", label: "All strings · naturals", scope: { strings: [6, 5, 4, 3, 2, 1], maxFret: 12, accidentals: false } },
  { id: "all", label: "All strings · all notes", scope: { strings: [6, 5, 4, 3, 2, 1], maxFret: 12, accidentals: true } },
];
