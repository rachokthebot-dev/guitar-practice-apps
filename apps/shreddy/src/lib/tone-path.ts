// The standard sound path's settings for Tone match: which amps to try, and how a version's choices become Helix knobs. Pure.
export const AMPS = {
  USDouble: { name: "Fender Twin", amp: "HD2_AmpUSDoubleNrm", cab: "HD2_Cab2x12DoubleC12N" },
  USDeluxe: { name: "Fender Deluxe", amp: "HD2_AmpUSDeluxeNrm", cab: "HD2_Cab1x12USDeluxe" },
  AC30: { name: "Vox AC30", amp: "HD2_AmpEssexA30", cab: "HD2_Cab2x12SilverBell" },
  WhoWatt: { name: "Hiwatt", amp: "HD2_AmpWhoWatt100", cab: "HD2_Cab4x12WhoWatt100" },
  JTM45: { name: "Marshall JTM45", amp: "HD2_AmpBritJ45Brt", cab: "HD2_Cab4x12Greenback20" },
  Plexi: { name: "Marshall Plexi", amp: "HD2_AmpBritPlexiBrt", cab: "HD2_Cab4x12Greenback25" },
  JCM800: { name: "Marshall JCM800", amp: "HD2_AmpBrit2204", cab: "HD2_Cab4x121960T75" },
  Rectifier: { name: "Mesa Rectifier", amp: "HD2_AmpCaliRectifire", cab: "HD2_Cab4X12CaliV30" },
  SLO: { name: "Soldano SLO", amp: "HD2_AmpSoloLeadOD", cab: "HD2_Cab4x12SoloLeadEM" },
  "5150": { name: "Peavey 5150", amp: "HD2_AmpPVPanama", cab: "HD2_Cab4x12XXLV30" },
} as const;
export type AmpKey = keyof typeof AMPS;
export const isAmp = (x: string): x is AmpKey => Object.hasOwn(AMPS, x);
export const ROLES = ["Clean", "Rhythm", "Solo"] as const;
export type Role = (typeof ROLES)[number];

export interface Eq { low: number; mid: number; high: number } // dB
export const FLAT: Eq = { low: 0, mid: 0, high: 0 };
export interface Version {
  amp: AmpKey; gain: number; // 0-1
  boost: boolean; delay: boolean; reverb: boolean;
  comp?: boolean; gate?: boolean; gateDb?: number; // missing on matches made before these existed
  eq: Eq; score: number; // fingerprint similarity with the record, -1..1
  text: string; rmsDb: number; file: string;
  from?: string; // set when this was estimated from another part's take: the section of the record it was compared with
}

/**
 * EQ that moves the take towards the record. diff = take minus record per octave band (125 Hz to 8 kHz), in dB.
 * Only 70% of the difference per pass and at most 8 dB in all: separating a guitar from a mix colours it. 8 kHz is ignored for
 * the same reason. `from` is the EQ the take was measured with, so a second pass adds to the first.
 */
export function eqFor(diff: number[], from: Eq = FLAT): Eq {
  const fix = (d: number, was: number) => { const g = Math.max(-8, Math.min(8, was - 0.7 * d)); return Math.abs(g) < 0.8 ? 0 : Math.round(g * 2) / 2; };
  return { low: fix((diff[0] + diff[1]) / 2, from.low), mid: fix((diff[2] + diff[3]) / 2, from.mid), high: fix((diff[4] + diff[5]) / 2, from.high) };
}

export type Effects = Pick<Version, "boost" | "delay" | "reverb" | "comp" | "gate">;
export const EQ_HZ = { low: 180, mid: 700, high: 2800 };
/** What each kind of part starts with. */
export const EFFECTS: Record<Role, Effects> = {
  Clean: { comp: true, gate: false, boost: false, delay: false, reverb: true },
  Rhythm: { comp: false, gate: true, boost: false, delay: false, reverb: true },
  Solo: { comp: false, gate: true, boost: true, delay: true, reverb: true },
};

/** Gate threshold just above the quietest moments of the take. Never above -58 dB, so it can't cut off ringing notes. */
export function gateFor(blocksDb: number[]): number {
  const s = [...blocksDb].sort((a, b) => a - b);
  return Math.round(Math.max(-75, Math.min(-58, (s[Math.floor(s.length * 0.01)] ?? -90) + 8)));
}
/** One beat of the song, kept between 0.3 and 0.6 s in case the tempo was read at half or double speed. */
export function delayTime(bpm: number | null): number {
  let t = 60 / (bpm && bpm > 30 ? bpm : 120);
  while (t > 0.6) t /= 2;
  while (t < 0.3) t *= 2;
  return t;
}

type Knobs = Record<string, Record<string, number | boolean>>;
/** Block settings for one version, with its amp in the clean (DSP 1) or dirty (DSP 2) position. levelDb trims the volume. */
export function knobs(v: Pick<Version, "gain" | "eq" | "gateDb"> & Effects, amp: "clean" | "dirty", bpm: number | null, levelDb = 0): Knobs {
  return {
    input: { noiseGate: !!v.gate, threshold: v.gateDb ?? -60 },
    comp: { on: !!v.comp, PeakReduction: 0.35 },
    clean: { on: amp === "clean", ...(amp === "clean" ? { Drive: v.gain } : {}) },
    dirty: { on: amp === "dirty", ...(amp === "dirty" ? { Drive: v.gain } : {}) },
    boost: { on: v.boost, Gain: 0.15, Tone: 0.5, Level: 0.7 },
    eq: { on: true, LowFreq: EQ_HZ.low, LowQ: 0.7, LowGain: v.eq.low, MidFreq: EQ_HZ.mid, MidQ: 0.7, MidGain: v.eq.mid, HighFreq: EQ_HZ.high, HighQ: 0.7, HighGain: v.eq.high, Level: Math.max(-20, Math.min(12, levelDb)) },
    delay: { on: v.delay, Time: delayTime(bpm), Feedback: 0.25, Mix: 0.2 },
    reverb: { on: v.reverb, Decay: 0.4, Mix: 0.2 },
  };
}

export interface Try { amp: AmpKey; gain: number; print: number[] } // one amp setting and its fingerprint
export interface Heard { name: string; print: number[] } // a section of the record
const like = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const CLEAN_AMPS: readonly AmpKey[] = ["USDouble", "USDeluxe"];

/** Which sections of the record to use for the parts that weren't played: its cleanest, its heaviest, and its solo if it has one. */
export function pickSections(sections: Heard[], tries: Try[]): Partial<Record<Role, Heard>> {
  const isSolo = (s: Heard) => /solo|lead/i.test(s.name), best = (s: Heard, clean: boolean) => Math.max(-1, ...tries.filter((t) => CLEAN_AMPS.includes(t.amp) === clean && (!clean || t.gain <= 0.5)).map((t) => like(t.print, s.print)));
  const byDrive = sections.filter((s) => !isSolo(s)).map((s) => ({ s, drive: best(s, false) - best(s, true) })).sort((a, b) => a.drive - b.drive);
  return { Clean: byDrive[0]?.s, Rhythm: byDrive.at(-1)?.s, Solo: sections.find(isSolo) };
}
/** The try closest to a section, among one amp's tries when `amp` is given. */
export function closest(tries: Try[], print: number[], amp?: AmpKey): Try & { score: number } {
  return tries.filter((t) => !amp || t.amp === amp).map((t) => ({ ...t, score: like(t.print, print) })).sort((a, b) => b.score - a.score)[0];
}

/** The likeliest amps for a record, from how this guitar sounded before, each with two gains to try. Null if any amp is missing. */
export function shortlist(library: Try[], target: number[], size = 4): { amp: AmpKey; gains: number[] }[] | null {
  const amps = Object.keys(AMPS) as AmpKey[];
  if (amps.some((a) => !library.some((t) => t.amp === a))) return null;
  return amps.map((a) => closest(library, target, a)).sort((a, b) => b.score - a.score).slice(0, size)
    .map((t) => ({ amp: t.amp, gains: [t.gain, Math.round((t.gain >= 0.5 ? t.gain - 0.25 : t.gain + 0.25) * 100) / 100] }));
}

/** A first guess at which snapshot a part belongs to; the user can change it. */
export function guessRole(section: string, v: Pick<Version, "amp" | "gain" | "boost">): Role {
  if (/solo|lead/i.test(section)) return "Solo";
  return !v.boost && ((v.amp === "USDouble" || v.amp === "USDeluxe") && v.gain <= 0.6) ? "Clean" : "Rhythm";
}

export interface Part { role: Role; version: Version }
export const SNAPSHOTS = ["Record", ...ROLES] as const;
const TARGET_DB = -24;
/** How much louder Solo is than the other snapshots. */
export const SOLO_DB = 6;
const DRY: Effects & { eq: Eq } = { comp: false, gate: false, boost: false, delay: false, reverb: false, eq: FLAT };

/**
 * The song's preset: Record (clean, no effects), Clean, Rhythm and Solo, at matched volume with Solo SOLO_DB up. Parts that aren't
 * matched yet get a usable starting point. Rhythm and Solo share the second amp, so Solo takes Rhythm's model when they differ.
 */
export function songPreset(parts: Part[], bpm: number | null) {
  const of = (r: Role) => parts.find((p) => p.role === r)?.version;
  const clean = of("Clean"), rhythm = of("Rhythm"), solo = of("Solo"), level = (v: Version) => TARGET_DB - v.rmsDb;
  const snapshots = [
    knobs({ ...DRY, gain: 0.3 }, "clean", bpm),
    clean ? knobs(clean, "clean", bpm, level(clean)) : knobs({ ...DRY, ...EFFECTS.Clean, gain: 0.35 }, "clean", bpm),
    rhythm ? knobs(rhythm, "dirty", bpm, level(rhythm)) : solo ? knobs({ ...solo, ...EFFECTS.Rhythm }, "dirty", bpm, level(solo)) : knobs({ ...DRY, ...EFFECTS.Rhythm, gain: 0.5 }, "dirty", bpm),
    solo ? knobs(solo, "dirty", bpm, level(solo) + SOLO_DB) : rhythm ? knobs({ ...rhythm, ...EFFECTS.Solo }, "dirty", bpm, level(rhythm) + SOLO_DB) : knobs({ ...DRY, ...EFFECTS.Solo, gain: 0.6 }, "dirty", bpm, SOLO_DB),
  ].map((set, i) => ({ name: SNAPSHOTS[i] as string, set }));
  // The volume knob ends at +12 dB. If a snapshot needs more, all of them come down, so the differences stay.
  const wanted = [0, clean ? level(clean) : 0, rhythm ? level(rhythm) : solo ? level(solo) : 0, solo ? level(solo) + SOLO_DB : rhythm ? level(rhythm) + SOLO_DB : SOLO_DB], over = Math.max(0, Math.max(...wanted) - 12);
  if (over) snapshots.forEach((x, i) => { if (i) x.set.eq.Level = Math.max(-20, wanted[i] - over); });
  const pick = (a: AmpKey) => ({ amp: AMPS[a].amp, cab: AMPS[a].cab });
  return { amps: { clean: pick(clean?.amp ?? "USDouble"), dirty: pick((rhythm ?? solo)?.amp ?? "JCM800") }, snapshots };
}

// The Helix only shows plain Latin letters.
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", і: "i", ї: "yi", є: "ye", ґ: "g" };
const latin = (t: string) => [...t].map((c) => { const l = LATIN[c.toLowerCase()]; return l === undefined ? c : c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1); }).join("").normalize("NFKD").replace(/[^\x20-\x7e]/g, "");
export const NO_NAME = "Shreddy song";

/** Helix preset names are at most 16 characters. "Led Zeppelin - Immigrant Song (Official Audio)" becomes "Immigrant Song". */
export function presetName(title: string): string {
  const t = latin(title.replace(/\s*[([].*$/, "").split(/\s+[-–]\s+|\s{2,}/).at(-1)!).trim().slice(0, 16).replace(/[\s,.;:&-]+$/, "");
  return /[a-z0-9]/i.test(t) ? t : NO_NAME;
}

export interface Reason { block: string; setting: string; why: string; measured: boolean }
/** Every setting of a version in plain words, and where it came from. */
export function explain(v: Version, role: Role, bpm: number | null): Reason[] {
  const n = (x: number) => (x * 10).toFixed(1), sign = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "0"), level = TARGET_DB - v.rmsDb + (role === "Solo" ? SOLO_DB : 0);
  const rows: (Reason | false | undefined)[] = [
    { block: "Amp", setting: AMPS[v.amp].name, why: v.from ? `The closest amp to ${v.from}, by TONE3000's comparison${role === "Solo" ? ". Rhythm and Solo share an amp" : ""}` : "One of the three closest of 10 amps, by TONE3000's comparison with the record", measured: true },
    { block: "Gain", setting: n(v.gain), why: "The closest of the gains tried, unless you moved it", measured: true },
    { block: "Amp tone knobs", setting: "Helix defaults", why: "Bass, mid, treble, presence and master stay put. The EQ does the shaping", measured: false },
    { block: "EQ", setting: `bass ${sign(v.eq.low)}, mids ${sign(v.eq.mid)}, treble ${sign(v.eq.high)} dB`, why: v.from ? "Estimated, because your take is a different part. Record this part for a closer match" : "From how your take differs from the record, at 180 Hz, 700 Hz and 2.8 kHz", measured: true },
    { block: "Volume", setting: `${sign(Math.round(Math.max(-20, Math.min(12, level))))} dB`, why: `Evens out the snapshots${role === "Solo" ? ", with solos 6 dB louder" : ""}`, measured: true },
    v.gate && { block: "Noise gate", setting: `${v.gateDb ?? -60} dB`, why: "Just above the quietest moments of your take", measured: true },
    v.comp && { block: "Compressor", setting: "LA Studio, 3.5", why: "A light setting, the same for every clean part", measured: false },
    v.boost && { block: "Boost", setting: "Scream 808: gain 1.5, tone 5, level 7", why: "A usual solo boost, the same for every song", measured: false },
    v.delay && { block: "Delay", setting: `${Math.round(delayTime(bpm) * 1000)} ms, feedback 25%, mix 20%`, why: "The time is one beat of the song. The rest is the same for every song", measured: false },
    v.reverb && { block: "Reverb", setting: "Plate: decay 4, mix 20%", why: "The same for every song, not taken from the record", measured: false },
  ];
  return rows.filter((r): r is Reason => !!r);
}
