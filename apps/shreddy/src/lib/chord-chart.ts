// Chord chart: the song's sections snapped to bar lines, one cell per bar, the chords held in each bar.
//
// Inputs come from the chords pipeline (process-chords.ts): Beat This! downbeats and ChordMini chord
// segments with Harte names ("A:min", "F#:7", "D:maj/3", "N" = no chord). The chart is built here, not in
// Python, so it follows section edits instantly and can be transposed along with the player's pitch shift.
//
// Rules (validated on 6 songs, e.g. Hotel California verse = | Bm | F#7 | A | E7 | G | D | Em | F#7 |):
//   - bars run downbeat to downbeat; section boundaries snap to the nearest downbeat
//   - each beat gets the chord covering most of it; chords with the same root merge (Bm + Bm/F# -> Bm)
//   - a chord must hold at least half the bar to show, so a bar shows one or two chords
//   - key = best diatonic fit of the chord durations; relative major/minor ties go to the opening chord

export interface ChordSegment { start: number; end: number; chord: string }
export interface ChartSectionInput { name: string; startSec: number; endSec: number }
export interface ChartBar { start: number; end: number; chords: string[] } // Harte names
export interface ChartSection { name: string; start: number; end: number; firstBar: number; bars: ChartBar[] }
export interface ChordChart { tonic: number; minor: boolean; barSec: number; sections: ChartSection[] }

const NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4, "E#": 5, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11, Cb: 11, "B#": 0,
};
const QUALITY: Record<string, string> = {
  maj: "", min: "m", "7": "7", maj7: "maj7", min7: "m7", dim: "dim", dim7: "dim7", hdim7: "m7b5", aug: "+",
  sus2: "sus2", sus4: "sus4", maj6: "6", min6: "m6", "9": "9", maj9: "maj9", min9: "m9", "11": "11", "13": "13",
  minmaj7: "m(maj7)", "5": "5", "1": "5",
};
const DEGREE: Record<string, number> = {
  "1": 0, b2: 1, "2": 2, b3: 3, "3": 4, "4": 5, "#4": 6, b5: 6, "5": 7, "#5": 8, b6: 8, "6": 9, b7: 10, "7": 11,
};
const HARTE = /^([A-G][#b]?)(?::([^/]+))?(?:\/(.+))?$/;
const isNoChord = (c: string) => !c || c === "N" || c === "X";
const rootOf = (c: string) => c.split(/[:/]/)[0];
const mod12 = (n: number) => ((n % 12) + 12) % 12;

function spell(pc: number, flats: boolean): string {
  const name = NOTES[mod12(pc)];
  if (flats) return ({ "C#": "Db", "F#": "Gb" } as Record<string, string>)[name] ?? name;
  return ({ Eb: "D#", Ab: "G#", Bb: "A#" } as Record<string, string>)[name] ?? name;
}

/** Spelling for a key: flats for F/Bb/Eb/Ab major and D/G/C/F/Bb/Eb minor (and their transpositions). */
export function keyUsesFlats(tonic: number, minor: boolean): boolean {
  const name = NOTES[mod12(tonic)];
  return minor ? ["D", "G", "C", "F", "Bb", "Eb"].includes(name) : ["F", "Bb", "Eb", "Ab"].includes(name);
}

/** "A:min" -> "Am", "F#:7" -> "F#7", "D:maj/3" -> "D/F#", "N" -> "N.C."; optional transposition in semitones. */
export function formatChord(harte: string, flats = false, semitones = 0): string {
  if (isNoChord(harte)) return "N.C.";
  const m = HARTE.exec(harte);
  if (!m) return harte;
  const rpc = (PC[m[1]] ?? 0) + semitones;
  const qual = m[2] ?? "maj";
  let out = spell(rpc, flats) + (QUALITY[qual] ?? qual);
  if (m[3] && m[3] in DEGREE) out += "/" + spell(rpc + DEGREE[m[3]], flats);
  return out;
}

const NUMERAL_MAJOR = ["I", "♭II", "II", "♭III", "III", "IV", "♯IV", "V", "♭VI", "VI", "♭VII", "VII"];
const NUMERAL_MINOR = ["I", "♭II", "II", "III", "♯III", "IV", "♯IV", "V", "VI", "♯VI", "VII", "♯VII"]; // natural-minor degrees

/** Roman numeral of a chord in a key: lower case = minor, ° = diminished, ø = half-diminished, 7 / maj7 kept.
 *  Minor keys count from the minor tonic (Hotel California in B minor: Bm i, F#7 V7, A VII, E7 IV7, G VI, D III, Em iv). */
export function romanNumeral(harte: string, tonic: number, minor: boolean): string {
  if (isNoChord(harte)) return "–";
  const m = HARTE.exec(harte);
  if (!m) return "?";
  const q = m[2] ?? "maj";
  const n = (minor ? NUMERAL_MINOR : NUMERAL_MAJOR)[mod12((PC[m[1]] ?? 0) - tonic)];
  const lower = q.startsWith("min") || q.startsWith("dim") || q.startsWith("hdim");
  const base = lower ? n.toLowerCase() : n;
  const suffix = q === "hdim7" ? "ø7" : q.startsWith("dim") ? "°" + (q === "dim7" ? "7" : "") : q.startsWith("sus") ? "sus"
    : q === "maj7" ? "maj7" : /^(min7|7|9|11|13|min9)$/.test(q) ? (q.endsWith("9") ? "9" : q.endsWith("11") ? "11" : q.endsWith("13") ? "13" : "7") : "";
  return base + suffix;
}

export function formatKey(chart: Pick<ChordChart, "tonic" | "minor">, semitones = 0): string {
  const t = mod12(chart.tonic + semitones);
  return `${spell(t, keyUsesFlats(t, chart.minor))} ${chart.minor ? "minor" : "major"}`;
}

/** Key in Shreddy's musicalKey format ("B Minor", sharps only, as transposeKey expects), from chord segments.
 *  More reliable than librosa's chroma estimate (Hotel California: librosa says F# Minor, chords say B Minor). */
export function songKeyFromChords(chords: ChordSegment[]): string | null {
  if (!chords.some((c) => !isNoChord(c.chord))) return null;
  const { tonic, minor } = estimateKey(chords);
  const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  return `${SHARPS[tonic]} ${minor ? "Minor" : "Major"}`;
}

export function estimateKey(chords: ChordSegment[]): { tonic: number; minor: boolean } {
  const MAJ: Record<number, string> = { 0: "M", 2: "m", 4: "m", 5: "M", 7: "M", 9: "m", 11: "d" };
  const MIN: Record<number, string> = { 0: "m", 2: "d", 3: "M", 5: "m", 7: "Mm", 8: "M", 10: "M" }; // V may be major
  const w = new Map<string, number>(); // "root|quality" -> seconds
  for (const c of chords) {
    const m = /^([A-G][#b]?)(?::([^/]+))?/.exec(c.chord || "");
    if (!m) continue;
    const q = m[2] ?? "maj";
    const kind = q.startsWith("dim") || q.startsWith("hdim") ? "d" : q.startsWith("min") ? "m" : "M";
    const k = `${PC[m[1]]}|${kind}`;
    w.set(k, (w.get(k) ?? 0) + c.end - c.start);
  }
  const entries = [...w].map(([k, d]) => { const [r, q] = k.split("|"); return { r: +r, q, d }; });
  const score = (tonic: number, minor: boolean) => {
    const deg = minor ? MIN : MAJ;
    let s = 0;
    for (const e of entries) {
      if ((deg[mod12(e.r - tonic)] ?? "").includes(e.q)) s += e.d;
      if (e.r === tonic) s += 0.5 * e.d;
    }
    return s;
  };
  let best = { tonic: 0, minor: false, s: -1 };
  for (let tonic = 0; tonic < 12; tonic++)
    for (const minor of [false, true]) {
      const s = score(tonic, minor);
      if (s > best.s) best = { tonic, minor, s };
    }
  let { tonic, minor } = best;
  const rel = minor ? { tonic: mod12(tonic + 3), minor: false } : { tonic: mod12(tonic + 9), minor: true };
  if (score(rel.tonic, rel.minor) > 0.9 * best.s) {
    // relative major/minor too close to call on fit alone
    const held = (t: number, m: boolean) => w.get(`${t}|${m ? "m" : "M"}`) ?? 0;
    const opening = chords.find((c) => !isNoChord(c.chord));
    const op = opening ? PC[rootOf(opening.chord)] : undefined;
    if (opening && op !== undefined && opening.end - opening.start >= 2 && (op === rel.tonic || op === tonic)) {
      if (op === rel.tonic) ({ tonic, minor } = rel); // songs usually open on the tonic
    } else if (held(rel.tonic, rel.minor) > held(tonic, minor)) {
      ({ tonic, minor } = rel); // otherwise whichever tonic chord is held longer
    }
  }
  return { tonic, minor };
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

/** Bar [start, end) pairs from downbeats, extended to the song end with the median bar length. */
function barGrid(downbeats: number[], endTime: number): { bars: [number, number][]; barSec: number } {
  if (downbeats.length < 2) return { bars: [], barSec: 0 };
  const bar = median(downbeats.slice(1).map((d, i) => d - downbeats[i]));
  // Beat This! sometimes marks a downbeat every 2 beats for a passage (Hotel California solo: 1.62 s
  // "bars" in a 3.26 s song). Drop downbeats closer than 3/4 bar to the last kept one; the phase stays.
  const starts = [downbeats[0]];
  for (const d of downbeats.slice(1)) if (d - starts[starts.length - 1] >= 0.75 * bar) starts.push(d);
  while (starts[starts.length - 1] + bar < endTime - 0.25 * bar) starts.push(starts[starts.length - 1] + bar);
  return { bars: starts.map((s, i) => [s, i + 1 < starts.length ? starts[i + 1] : s + bar]), barSec: bar };
}

export function chordsInBar(start: number, end: number, chords: ChordSegment[], beatsPerBar = 4): string[] {
  const step = (end - start) / beatsPerBar;
  const seq: string[] = [];
  for (let k = 0; k < beatsPerBar; k++) {
    const a = start + k * step, b = a + step;
    const cover = new Map<string, number>();
    for (const c of chords) {
      const o = Math.min(b, c.end) - Math.max(a, c.start);
      if (o > 0) cover.set(c.chord, (cover.get(c.chord) ?? 0) + o);
    }
    let top = "N", topV = 0;
    for (const [c, v] of cover) if (v > topV) { top = c; topV = v; }
    seq.push(top);
  }
  // same root (Bm vs Bm/F#, E vs E7) counts as one chord; keep the spelling held longest
  const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
  const beats = count(seq), rootBeats = count(seq.map(rootOf));
  const merged = new Map<string, string>();
  for (const c of seq) {
    const r = rootOf(c), cur = merged.get(r);
    if (cur === undefined || beats.get(c)! > beats.get(cur)!) merged.set(r, c);
  }
  // a chord must hold at least half the bar to show; four different one-beat chords -> the first
  const roots = [...new Set(seq.map(rootOf))].filter((r) => r !== "N");
  let keep = roots.filter((r) => rootBeats.get(r)! >= beatsPerBar / 2);
  if (!keep.length) keep = roots.slice(0, 1);
  return keep.length ? keep.map((r) => merged.get(r)!) : ["N"];
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

export function buildChordChart(
  downbeats: number[], chords: ChordSegment[], sections: ChartSectionInput[], beatsPerBar = 4,
): ChordChart {
  const endTime = Math.max(0, ...chords.map((c) => c.end), ...sections.map((s) => s.endSec), ...downbeats.slice(-1));
  const { bars, barSec } = barGrid(downbeats, endTime);
  const { tonic, minor } = estimateKey(chords);
  if (!bars.length) return { tonic, minor, barSec: 0, sections: [] };
  const nearest = (t: number) => {
    let bi = 0;
    for (let i = 1; i < bars.length; i++) if (Math.abs(bars[i][0] - t) < Math.abs(bars[bi][0] - t)) bi = i;
    return bi;
  };
  const out: ChartSection[] = [];
  for (const s of [...sections].sort((a, b) => a.startSec - b.startSec)) {
    const i0 = nearest(s.startSec);
    let i1 = nearest(s.endSec);
    if (i1 <= i0) i1 = Math.min(i0 + 1, bars.length);
    out.push({
      name: s.name, start: r3(bars[i0][0]), end: r3(bars[i1 - 1][1]), firstBar: i0 + 1,
      bars: bars.slice(i0, i1).map(([a, b]) => ({ start: r3(a), end: r3(b), chords: chordsInBar(a, b, chords, beatsPerBar) })),
    });
  }
  return { tonic, minor, barSec: r3(barSec), sections: out };
}

/** Plain-text chart: "Chords (key: B minor)", then each section, 4 bars per line: "Verse 1  | Bm | F#7 | A | E7 |". */
export function chordChartText(chart: ChordChart, semitones = 0, perLine = 4): string {
  const flats = keyUsesFlats(mod12(chart.tonic + semitones), chart.minor);
  const width = Math.max(0, ...chart.sections.map((s) => s.name.length));
  const lines = [`Chords (key: ${formatKey(chart, semitones)})`];
  const cellsOf = (s: ChartSection) => s.bars.map((b) => b.chords.map((c) => formatChord(c, flats, semitones)).join(" "));
  const cw = Math.max(1, ...chart.sections.flatMap((s) => cellsOf(s).map((c) => c.length))); // one width: bars line up
  for (const s of chart.sections) {
    const cells = cellsOf(s);
    if (!cells.length) continue;
    for (let i = 0; i < cells.length; i += perLine) {
      const row = "| " + cells.slice(i, i + perLine).map((c) => c.padEnd(cw)).join(" | ") + " |";
      lines.push(`${(i === 0 ? s.name : "").padEnd(width)}  ${row}`);
    }
  }
  return lines.join("\n");
}
