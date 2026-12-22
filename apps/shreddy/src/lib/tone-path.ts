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
export interface Version {
  amp: AmpKey; gain: number; // 0-1
  boost: boolean; delay: boolean; reverb: boolean;
  eq: Eq; score: number; // fingerprint similarity with the record, -1..1
  text: string; rmsDb: number; file: string;
}

/**
 * EQ that moves the take towards the record. diff = take minus record per octave band (125 Hz to 8 kHz), in dB.
 * Only 70% of the difference and at most 6 dB: separating a guitar from a mix colours it. 8 kHz is ignored for the same reason.
 */
export function eqFor(diff: number[]): Eq {
  const fix = (d: number) => { const g = Math.max(-6, Math.min(6, -0.7 * d)); return Math.abs(g) < 0.8 ? 0 : Math.round(g * 2) / 2; };
  return { low: fix((diff[0] + diff[1]) / 2), mid: fix((diff[2] + diff[3]) / 2), high: fix((diff[4] + diff[5]) / 2) };
}

type Knobs = Record<string, Record<string, number | boolean>>;
/** Block settings for one version, with its amp in the clean (DSP 1) or dirty (DSP 2) position. levelDb trims the volume. */
export function knobs(v: Pick<Version, "gain" | "boost" | "delay" | "reverb" | "eq">, amp: "clean" | "dirty", bpm: number | null, levelDb = 0): Knobs {
  const beat = 60 / (bpm && bpm > 30 ? bpm : 120);
  return {
    clean: { on: amp === "clean", ...(amp === "clean" ? { Drive: v.gain } : {}) },
    dirty: { on: amp === "dirty", ...(amp === "dirty" ? { Drive: v.gain } : {}) },
    boost: { on: v.boost, Gain: 0.15, Tone: 0.5, Level: 0.7 },
    eq: { on: true, LowFreq: 180, LowQ: 0.7, LowGain: v.eq.low, MidFreq: 700, MidQ: 0.7, MidGain: v.eq.mid, HighFreq: 2800, HighQ: 0.7, HighGain: v.eq.high, Level: Math.max(-20, Math.min(12, levelDb)) },
    delay: { on: v.delay, Time: beat, Feedback: 0.25, Mix: 0.2 },
    reverb: { on: v.reverb, Decay: 0.4, Mix: 0.2 },
  };
}

/** A first guess at which snapshot a part belongs to; the user can change it. */
export function guessRole(section: string, v: Pick<Version, "amp" | "gain" | "boost">): Role {
  if (/solo|lead/i.test(section)) return "Solo";
  return !v.boost && ((v.amp === "USDouble" || v.amp === "USDeluxe") && v.gain <= 0.6) ? "Clean" : "Rhythm";
}

export interface Part { role: Role; version: Version }
export const SNAPSHOTS = ["Record", ...ROLES] as const;
const TARGET_DB = -22;
const START = { boost: false, delay: false, reverb: false, eq: { low: 0, mid: 0, high: 0 } };

/**
 * The song's preset: Record (clean, no effects), Clean, Rhythm and Solo, at matched volume with Solo 2 dB up. Parts that aren't
 * matched yet get a usable starting point. Rhythm and Solo share the second amp, so Solo takes Rhythm's model when they differ.
 */
export function songPreset(parts: Part[], bpm: number | null) {
  const of = (r: Role) => parts.find((p) => p.role === r)?.version;
  const clean = of("Clean"), rhythm = of("Rhythm"), solo = of("Solo"), level = (v: Version) => TARGET_DB - v.rmsDb;
  const snapshots = [
    knobs({ ...START, gain: 0.3 }, "clean", bpm),
    clean ? knobs(clean, "clean", bpm, level(clean)) : knobs({ ...START, gain: 0.35 }, "clean", bpm),
    rhythm ? knobs(rhythm, "dirty", bpm, level(rhythm)) : solo ? knobs({ ...solo, boost: false }, "dirty", bpm, level(solo)) : knobs({ ...START, gain: 0.5 }, "dirty", bpm),
    solo ? knobs(solo, "dirty", bpm, level(solo) + 2) : rhythm ? knobs(rhythm, "dirty", bpm, level(rhythm) + 2) : knobs({ ...START, gain: 0.6, boost: true }, "dirty", bpm),
  ].map((set, i) => ({ name: SNAPSHOTS[i] as string, set }));
  const pick = (a: AmpKey) => ({ amp: AMPS[a].amp, cab: AMPS[a].cab });
  return { amps: { clean: pick(clean?.amp ?? "USDouble"), dirty: pick((rhythm ?? solo)?.amp ?? "JCM800") }, snapshots };
}

/** Helix preset names are at most 16 characters. "Led Zeppelin - Immigrant Song (Official Audio)" becomes "Immigrant Song". */
export function presetName(title: string): string {
  const t = title.replace(/\s*[([].*$/, "").split(/\s+[-–]\s+|\s{2,}/).at(-1)!.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").trim();
  return /[a-z0-9]/i.test(t) ? t.slice(0, 16).trim() : "Shreddy song";
}
