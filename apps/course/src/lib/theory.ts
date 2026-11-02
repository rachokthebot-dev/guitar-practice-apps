// The same arithmetic as the lessons' music.js, for the app's own drills.
// Standard tuning, strings numbered the guitarist's way (6 = low E).

export const OPEN_MIDI: Record<number, number> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };
const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];

export function noteAt(string: number, fret: number) {
  const pc = (((OPEN_MIDI[string] + fret) % 12) + 12) % 12;
  const natural = SHARP[pc].length === 1;
  return { pc, natural, name: natural ? SHARP[pc] : `${SHARP[pc]}/${FLAT[pc]}` };
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
const mod12 = (n: number) => ((n % 12) + 12) % 12;

export function pcOf(name: string) {
  let pc = LETTER_PC[name[0]];
  for (const c of name.slice(1)) pc += c === "♯" || c === "#" ? 1 : c === "♭" || c === "b" ? -1 : 0;
  return mod12(pc);
}

/** A major scale spelled one letter per degree — the same rule as the lessons. */
export function majorScale(root: string): string[] {
  let pc = pcOf(root);
  const li = LETTERS.indexOf(root[0]);
  const out: string[] = [];
  for (let d = 0; d < 7; d++) {
    const letter = LETTERS[(li + d) % 7];
    let diff = mod12(pc - LETTER_PC[letter]);
    if (diff > 6) diff -= 12;
    out.push(letter + (diff === 1 ? "♯" : diff === 2 ? "𝄪" : diff === -1 ? "♭" : diff === -2 ? "𝄫" : ""));
    pc = mod12(pc + MAJOR_STEPS[d]);
  }
  return out;
}

/** Frets 0..max on a string where pitch class pc sits. */
export function fretsOf(string: number, pc: number, max: number) {
  const out: number[] = [];
  for (let f = 0; f <= max; f++) if (mod12(OPEN_MIDI[string] + f) === pc) out.push(f);
  return out;
}
