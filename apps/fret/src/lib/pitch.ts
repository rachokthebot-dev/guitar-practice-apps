// Pitch of a single plucked note, from a window of microphone samples.
//
// McLeod Pitch Method: the normalised square difference function (NSDF)
// peaks at lags that are whole periods. Take the first peak that is nearly
// as high as the highest one — picking the highest outright jumps an octave
// down on guitar tones, whose second period often correlates as well as the
// first. Parabolic interpolation refines the lag between samples.

export interface Pitch { hz: number; clarity: number; rms: number }

export interface PitchOptions {
  minHz?: number; // lowest pitch looked for (low E is 82.4 Hz)
  maxHz?: number; // highest (fret 15 on the high E is 523 Hz; harmonics go higher)
  rmsGate?: number; // quieter than this is silence
  minClarity?: number; // NSDF peak height below this is noise, not a note
  peakRatio?: number; // first peak at least this share of the highest
}

export function detectPitch(buf: Float32Array, sampleRate: number, o: PitchOptions = {}): Pitch | null {
  const minHz = o.minHz ?? 70, maxHz = o.maxHz ?? 1100, gate = o.rmsGate ?? 0.01;
  const minClarity = o.minClarity ?? 0.8, ratio = o.peakRatio ?? 0.9;
  const n = buf.length;

  // remove any DC offset first: with one, the NSDF never crosses zero and no
  // period is found (some interfaces and the synthetic test plucks both have it)
  let mean = 0;
  for (let i = 0; i < n; i++) mean += buf[i];
  mean /= n;
  const x = new Float32Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) { x[i] = buf[i] - mean; sum += x[i] * x[i]; }
  const rms = Math.sqrt(sum / n);
  if (rms < gate) return null;

  const maxTau = Math.min(n - 1, Math.floor(sampleRate / minHz));
  const minTau = Math.max(2, Math.floor(sampleRate / maxHz));
  const nsdf = new Float32Array(maxTau + 1);
  for (let tau = 0; tau <= maxTau; tau++) {
    let acf = 0, m = 0;
    for (let j = 0; j < n - tau; j++) {
      const a = x[j], b = x[j + tau];
      acf += a * b;
      m += a * a + b * b;
    }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }

  // one maximum per positive lobe, after the first downward zero crossing
  const peaks: number[] = [];
  let tau = 1;
  while (tau < maxTau && nsdf[tau] > 0) tau++;
  while (tau < maxTau) {
    while (tau < maxTau && nsdf[tau] <= 0) tau++;
    let best = -1;
    while (tau < maxTau && nsdf[tau] > 0) {
      if (best < 0 || nsdf[tau] > nsdf[best]) best = tau;
      tau++;
    }
    if (best >= minTau) peaks.push(best);
  }
  if (!peaks.length) return null;

  const highest = Math.max(...peaks.map((p) => nsdf[p]));
  const pick = peaks.find((p) => nsdf[p] >= ratio * highest)!;
  if (nsdf[pick] < minClarity) return null;

  // parabola through the peak and its neighbours
  const a = nsdf[pick - 1], b = nsdf[pick], c = nsdf[pick + 1] ?? b;
  const den = a - 2 * b + c;
  const shift = den !== 0 ? (0.5 * (a - c)) / den : 0;
  const period = pick + shift;
  return { hz: sampleRate / period, clarity: b, rms };
}

/**
 * Turns a stream of per-frame pitches into note events: a note counts once
 * it has held the same MIDI number for `hold` frames in a row, so the
 * scratchy attack of a pluck and the last frame of the previous note
 * cannot trigger an answer.
 */
export function noteStabilizer(hold = 3) {
  let last: number | null = null, run = 0, fired = false;
  return (midi: number | null): number | null => {
    if (midi === null) { last = null; run = 0; fired = false; return null; }
    if (midi === last) run++;
    else { last = midi; run = 1; fired = false; }
    if (run >= hold && !fired) { fired = true; return midi; }
    return null;
  };
}
