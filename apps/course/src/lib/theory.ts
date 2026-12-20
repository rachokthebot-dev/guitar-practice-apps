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

/** A seventh chord spelled in thirds (letters 0, 2, 4, 6 up). */
const SEVENTH_THIRDS: Record<string, number[]> = { maj7: [4, 3, 4], dom7: [4, 3, 3], m7: [3, 4, 3], m7b5: [3, 3, 4] };
const SEVENTH_SYM: Record<string, string> = { maj7: "maj7", dom7: "7", m7: "m7", m7b5: "m7♭5" };

export function seventhNotes(root: string, type: keyof typeof SEVENTH_THIRDS) {
  const li = LETTERS.indexOf(root[0]);
  let semi = 0;
  const out = [root];
  for (let i = 0; i < 3; i++) {
    semi += SEVENTH_THIRDS[type][i];
    const letter = LETTERS[(li + 2 * (i + 1)) % 7];
    let d = mod12(pcOf(root) + semi - LETTER_PC[letter]);
    if (d > 6) d -= 12;
    out.push(letter + (d === 1 ? "♯" : d === -1 ? "♭" : d === 2 ? "𝄪" : d === -2 ? "𝄫" : ""));
  }
  return out;
}

/** The seventh chords of a major key: Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7. */
export function diatonicSevenths(key: string) {
  const s = majorScale(key);
  return s.map((root, i) => {
    const notes = [root, s[(i + 2) % 7], s[(i + 4) % 7], s[(i + 6) % 7]];
    const thirds = [1, 2, 3].map((j) => mod12(pcOf(notes[j]) - pcOf(notes[j - 1]))).join(",");
    const type = (Object.keys(SEVENTH_THIRDS).find((k) => SEVENTH_THIRDS[k].join(",") === thirds) ?? "dom7") as keyof typeof SEVENTH_THIRDS;
    const r = ROMAN[i];
    const roman = type === "maj7" ? r + "maj7" : type === "dom7" ? r + "7" : type === "m7" ? r.toLowerCase() + "7" : r.toLowerCase() + "ø7";
    return { degree: i + 1, notes, type, roman, name: root + SEVENTH_SYM[type] };
  });
}

/** The five open shapes (strings 6→1) and their root string — as in the lessons. */
const CAGED_SHAPES: Record<string, { frets: (number | null)[]; rootString: number }> = {
  C: { frets: [null, 3, 2, 0, 1, 0], rootString: 5 },
  A: { frets: [null, 0, 2, 2, 2, 0], rootString: 5 },
  G: { frets: [3, 2, 0, 0, 0, 3], rootString: 6 },
  E: { frets: [0, 2, 2, 1, 0, 0], rootString: 6 },
  D: { frets: [null, null, 0, 2, 3, 2], rootString: 4 },
};

/** The five CAGED shapes of a major chord, lowest first, with the fret each starts at. */
export function cagedPositions(root: string) {
  const pc = pcOf(root);
  return Object.entries(CAGED_SHAPES)
    .map(([shape, s]) => {
      const openRoot = s.frets[6 - s.rootString]!;
      return { shape, shift: mod12(pc - mod12(OPEN_MIDI[s.rootString] + openRoot)) };
    })
    .sort((a, b) => a.shift - b.shift);
}

/** A mode's notes, from its parent major scale (Dorian = major from degree 2, …). */
const MODE_DEGREE: Record<string, number> = { ionian: 0, dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, aeolian: 5, locrian: 6 };
const MAJOR_KEYS_BY_PC: Record<number, string> = { 0: "C", 7: "G", 2: "D", 9: "A", 4: "E", 11: "B", 6: "F♯", 1: "D♭", 8: "A♭", 3: "E♭", 10: "B♭", 5: "F" };
const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];
export function modeNotes(tonic: string, mode: keyof typeof MODE_DEGREE) {
  const deg = MODE_DEGREE[mode];
  const parent = MAJOR_KEYS_BY_PC[mod12(pcOf(tonic) - MAJOR_SEMIS[deg])];
  const sc = majorScale(parent);
  return [...sc.slice(deg), ...sc.slice(0, deg)];
}

/** The dominant 7th a perfect 5th above `target` — its secondary dominant. */
export function secondaryDominant(target: string) {
  const li = LETTERS.indexOf(target[0]);
  const letter = LETTERS[(li + 4) % 7];
  let d = mod12(pcOf(target) + 7 - LETTER_PC[letter]);
  if (d > 6) d -= 12;
  const root = letter + (d === 1 ? "♯" : d === -1 ? "♭" : "");
  return root + "7";
}
