// Karplus–Strong plucked string: a burst of noise through a tuned delay line
// that averages neighbouring samples, so the tone darkens and decays like a
// string. Pure, so it can be tested without an AudioContext.

export function pluck(midi: number, seconds: number, sampleRate: number, rand: () => number = Math.random): Float32Array {
  const f = 440 * 2 ** ((midi - 69) / 12);
  const n = Math.floor(sampleRate * seconds);
  const y = new Float32Array(n);
  // The two-tap average adds half a sample of delay; take it off the line.
  const period = sampleRate / f - 0.5;
  const p = Math.floor(period);
  const frac = period - p;
  // Higher strings lose energy faster per cycle; keep sustain roughly even.
  const decay = 0.996 - Math.min(0.004, f / 400000);
  // Excitation: one period of softened noise (a pick, not a hammer).
  let prev = 0;
  for (let i = 0; i <= p + 1 && i < n; i++) {
    prev = prev * 0.5 + (rand() * 2 - 1) * 0.5;
    y[i] = prev;
  }
  // Fractional delay (linear interpolation) keeps high notes in tune.
  for (let i = p + 2; i < n; i++) {
    const a = y[i - p] * (1 - frac) + y[i - p - 1] * frac;
    const b = y[i - p - 1] * (1 - frac) + y[i - p - 2] * frac;
    y[i] = decay * 0.5 * (a + b);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(y[i]));
  if (peak > 0) for (let i = 0; i < n; i++) y[i] /= peak;
  return y;
}
