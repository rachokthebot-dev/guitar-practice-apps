// Music theory for tabs: each note's role over the chord, the lick's pentatonic scale and which box it sits in.
// Standard tuning. Strings are numbered as in tab: 1 = high e ... 6 = low E.

export const TUNING = [0, 64, 59, 55, 50, 45, 40]; // MIDI of each open string (index 0 unused)
export const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};
const mod12 = (n: number) => ((n % 12) + 12) % 12;

export interface ChordSeg { start: number; end: number; chord: string } // Harte names: "E:min", "D:maj", "A:7", "N"
export interface Chord { root: number; minor: boolean; name: string }
export type RoleKey = "R" | "3" | "5" | "7" | "ext" | "out";
export interface Role { k: RoleKey; deg: string }

/** "E:min7" -> {root 4, minor, "Em"}; power chords and "N" give null. */
export function parseChord(harte: string): Chord | null {
  const m = /^([A-G][#b]?)(?::([^/]+))?/.exec(harte || "");
  if (!m || !(m[1] in PC)) return null;
  const q = m[2] ?? "maj";
  const minor = q.startsWith("min") || q.startsWith("dim") || q.startsWith("hdim");
  return { root: PC[m[1]], minor, name: m[1] + (minor ? "m" : "") };
}

export function chordAt(chords: ChordSeg[], t: number): Chord | null {
  const seg = chords.find((c) => c.start <= t && t < c.end);
  return seg ? parseChord(seg.chord) : null;
}

/** Interval of a pitch class over a chord root, as a role (for colour) and a degree label. */
export function role(pc: number, chord: Chord): Role {
  const d = mod12(pc - chord.root);
  const deg = ["R", "♭9", "9", "♭3", "3", "11", "♭5", "5", "♭13", "13", "♭7", "7"][d];
  if (d === 0) return { k: "R", deg };
  if (d === 3 || d === 4) return { k: "3", deg };
  if (d === 7) return { k: "5", deg };
  if (d === 10 || d === 11) return { k: "7", deg };
  return { k: d === 2 || d === 5 || d === 9 ? "ext" : "out", deg };
}

export const pitchClass = (string: number, fret: number) => mod12(TUNING[string] + fret);
export function fretOf(f: number | string): number | null {
  const m = /\d+/.exec(String(f));
  return m ? Number(m[0]) : null;
}

const MINOR_PENT = [0, 3, 5, 7, 10];

/** Minor pentatonic root that covers the most notes (ties go to the chord root heard most). */
export function pentatonicRoot(notes: { s: number; f: number }[], chords: ChordSeg[]): number {
  const roots = new Map<number, number>();
  for (const c of chords) { const p = parseChord(c.chord); if (p) roots.set(p.root, (roots.get(p.root) ?? 0) + c.end - c.start); }
  let best = { r: 0, fit: -1, w: -1 };
  for (let r = 0; r < 12; r++) {
    const fit = notes.filter((n) => MINOR_PENT.includes(mod12(pitchClass(n.s, n.f) - r))).length;
    const w = roots.get(r) ?? 0;
    if (fit > best.fit || (fit === best.fit && w > best.w)) best = { r, fit, w };
  }
  return best.r;
}

export interface Box { n: number; shape: Record<number, number[]>; lo: number; hi: number }
const BOX_START = [0, 3, 5, 7, 10]; // on the low E string, box n starts on R, ♭3, 4, 5, ♭7

/** Box n (1-5) of the minor pentatonic on `root`, in the octave where its first low-E note is near `nearFret`. */
export function boxShape(root: number, n: number, nearFret: number): Box {
  const rootOnE = mod12(root - TUNING[6]);
  const base = rootOnE + BOX_START[n - 1];
  const candidates = [base - 12, base, base + 12].filter((a) => a >= 0);
  const a = candidates.reduce((x, y) => (Math.abs(y - nearFret) < Math.abs(x - nearFret) ? y : x));
  const shape: Record<number, number[]> = {};
  for (let s = 1; s <= 6; s++) {
    const frets: number[] = [];
    for (let f = Math.max(0, a - 1); f <= a + 4; f++) if (MINOR_PENT.includes(mod12(pitchClass(s, f) - root))) frets.push(f);
    shape[s] = frets.sort((x, y) => Math.abs(x - a - 1.5) - Math.abs(y - a - 1.5)).slice(0, 2).sort((x, y) => x - y);
  }
  const all = Object.values(shape).flat();
  return { n, shape, lo: Math.min(...all), hi: Math.max(...all) };
}

/** The box that holds the most of these notes (the current one counts triple), boxes overlap so this follows the hand. */
export function boxFor(root: number, around: { s: number; f: number }[], current: { s: number; f: number }[]): Box | null {
  const pts = around.length ? around : current;
  if (!pts.length) return null;
  const near = Math.min(...pts.map((p) => p.f));
  let best: { box: Box; score: number } | null = null;
  for (let n = 1; n <= 5; n++) {
    for (const off of [-3, 0, 3]) {
      const box = boxShape(root, n, near + off);
      const has = (p: { s: number; f: number }) => box.shape[p.s]?.includes(p.f);
      const score = around.filter(has).length + 2 * current.filter(has).length;
      if (!best || score > best.score) best = { box, score };
    }
  }
  return best && best.score > 0 ? best.box : null;
}

/** Move a Harte chord by semitones, keeping its quality: ("D:maj", -2) -> "C:maj". */
export function transposeHarte(harte: string, semis: number): string {
  const m = /^([A-G][#b]?)(.*)$/.exec(harte);
  if (!m || !(m[1] in PC) || !semis) return harte;
  return NOTE_NAMES[mod12(PC[m[1]] + semis)] + m[2];
}

// ---- key + Roman numerals ---------------------------------------------------------------------------------------
// Same rules as Shreddy's chord-chart.ts (kept in step by hand): duration-weighted diatonic fit over the 24 keys,
// relative major/minor ties go to the opening chord (held >= 2 s) or else the longer-held tonic chord.
export interface Key { tonic: number; minor: boolean }

export function estimateKey(chords: ChordSeg[]): Key | null {
  const MAJ: Record<number, string> = { 0: "M", 2: "m", 4: "m", 5: "M", 7: "M", 9: "m", 11: "d" };
  const MIN: Record<number, string> = { 0: "m", 2: "d", 3: "M", 5: "m", 7: "Mm", 8: "M", 10: "M" };
  const w = new Map<string, number>();
  for (const c of chords) {
    const m = /^([A-G][#b]?)(?::([^/]+))?/.exec(c.chord || "");
    if (!m || !(m[1] in PC)) continue;
    const q = m[2] ?? "maj";
    const kind = q.startsWith("dim") || q.startsWith("hdim") ? "d" : q.startsWith("min") ? "m" : "M";
    const k = `${PC[m[1]]}|${kind}`;
    w.set(k, (w.get(k) ?? 0) + c.end - c.start);
  }
  if (!w.size) return null;
  const entries = [...w].map(([k, d]) => { const [r, q] = k.split("|"); return { r: +r, q, d }; });
  const score = (t: number, minor: boolean) => entries.reduce((s, e) =>
    s + (((minor ? MIN : MAJ)[mod12(e.r - t)] ?? "").includes(e.q) ? e.d : 0) + (e.r === t ? 0.5 * e.d : 0), 0);
  let best = { tonic: 0, minor: false, s: -1 };
  for (let t = 0; t < 12; t++) for (const minor of [false, true]) { const sc = score(t, minor); if (sc > best.s) best = { tonic: t, minor, s: sc }; }
  let { tonic, minor } = best;
  const rel = minor ? { tonic: mod12(tonic + 3), minor: false } : { tonic: mod12(tonic + 9), minor: true };
  if (score(rel.tonic, rel.minor) > 0.9 * best.s) {
    const held = (t: number, mi: boolean) => w.get(`${t}|${mi ? "m" : "M"}`) ?? 0;
    const opening = chords.find((c) => parseChord(c.chord));
    const op = opening ? parseChord(opening.chord)!.root : undefined;
    if (opening && op !== undefined && opening.end - opening.start >= 2 && (op === rel.tonic || op === tonic)) {
      if (op === rel.tonic) ({ tonic, minor } = rel);
    } else if (held(rel.tonic, rel.minor) > held(tonic, minor)) ({ tonic, minor } = rel);
  }
  return { tonic, minor };
}

const NUMERAL_MAJOR = ["I", "♭II", "II", "♭III", "III", "IV", "♯IV", "V", "♭VI", "VI", "♭VII", "VII"];
const NUMERAL_MINOR = ["I", "♭II", "II", "III", "♯III", "IV", "♯IV", "V", "VI", "♯VI", "VII", "♯VII"];

/** Roman numeral for a chord name as printed in lessons ("Bm", "F#7", "Cadd9", "A13", "Dmaj7", "G5", "Bm7b5"). */
export function numeral(name: string, key: Key): string {
  const m = /^([A-G][#b]?)(.*)$/.exec(name.trim());
  if (!m || !(m[1] in PC)) return "";
  const rest = m[2].split("/")[0];
  const minor = /^m(?!aj)/.test(rest) || /^min/.test(rest);
  const half = /m7b5|ø/.test(rest), dim = !half && /dim|°/.test(rest);
  const n = (key.minor ? NUMERAL_MINOR : NUMERAL_MAJOR)[mod12(PC[m[1]] - key.tonic)];
  const base = minor || dim || half ? n.toLowerCase() : n;
  const suffix = half ? "ø7" : dim ? "°" : /sus/.test(rest) ? "sus" : /maj7|Δ/.test(rest) ? "maj7" : /^(m)?(7|9|11|13)/.test(rest) ? "7" : "";
  return base + suffix;
}

export function keyName(key: Key): string {
  return `${NOTE_NAMES[key.tonic]} ${key.minor ? "minor" : "major"}`;
}
