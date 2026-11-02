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

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const pcName = (n: string) => pcOf(n);

/** A triad's quality from the sizes of its two thirds. */
function qualityOf(a: string, b: string, c: string) {
  const t1 = mod12(pcName(b) - pcName(a)), t2 = mod12(pcName(c) - pcName(b));
  return t1 === 4 && t2 === 3 ? "maj" : t1 === 3 && t2 === 4 ? "min" : t1 === 3 && t2 === 3 ? "dim" : "aug";
}

/** The seven chords of a major key — every other scale note, stacked. Same rule as the lessons. */
export function diatonicTriads(key: string) {
  const s = majorScale(key);
  return s.map((root, i) => {
    const notes = [root, s[(i + 2) % 7], s[(i + 4) % 7]];
    const q = qualityOf(notes[0], notes[1], notes[2]);
    return {
      degree: i + 1,
      notes,
      quality: q,
      roman: q === "maj" ? ROMAN[i] : ROMAN[i].toLowerCase() + (q === "dim" ? "°" : ""),
      name: root + (q === "min" ? "m" : q === "dim" ? "°" : ""),
    };
  });
}

/** Chords for a list of degrees in a key, e.g. [1, 5, 6, 4] in G → G D Em C. */
export const progression = (key: string, degrees: number[]) => degrees.map((d) => diatonicTriads(key)[d - 1].name);

/** A major or minor triad spelled in thirds. */
export function triadNotes(root: string, minor = false) {
  const li = LETTERS.indexOf(root[0]);
  return [0, minor ? 3 : 4, 7].map((semi, i) => {
    if (i === 0) return root;
    const letter = LETTERS[(li + 2 * i) % 7];
    let d = mod12(pcOf(root) + semi - LETTER_PC[letter]);
    if (d > 6) d -= 12;
    return letter + (d === 1 ? "♯" : d === -1 ? "♭" : d === 2 ? "𝄪" : d === -2 ? "𝄫" : "");
  });
}
