"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { detectPitch, noteStabilizer } from "./pitch";
import { hzToMidi } from "./fretboard";
import { playThroughSilentSwitch } from "./ios-audio";

export type MicState = "off" | "asking" | "on" | "denied" | "unsupported";
export interface Heard { midi: number; cents: number }

/**
 * Listens to the guitar. `heard` is the note sounding right now (for the
 * live readout); `onNote` fires once per newly played note, after it has
 * held steady for a few frames — so the attack of a pluck can't answer,
 * and a note still ringing from the last question doesn't fire again
 * (re-plucking it does).
 */
export function useMic(onNote: (h: Heard) => void) {
  const [state, setState] = useState<MicState>("off");
  const [heard, setHeard] = useState<Heard | null>(null);
  const [level, setLevel] = useState(0);
  const cb = useRef(onNote);
  useEffect(() => { cb.current = onNote; });
  const stop = useRef<() => void>(() => {});

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setState("unsupported"); return; }
    setState("asking");
    playThroughSilentSwitch();
    let stream: MediaStream;
    try {
      // no echo cancelling, noise suppression or auto gain: they smear the pitch
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch {
      setState("denied");
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const stable = noteStabilizer(4);
    let raf = 0, last: number | null = null;
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      const p = detectPitch(buf, ctx.sampleRate);
      const h = p ? hzToMidi(p.hz) : null;
      setLevel(p ? Math.min(1, p.rms * 8) : 0);
      if ((h?.midi ?? null) !== last) { last = h?.midi ?? null; setHeard(h); }
      const fired = stable(h ? h.midi : null);
      if (fired !== null && h) cb.current(h);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setState("on");
    stop.current = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
      setState("off");
      setHeard(null);
      setLevel(0);
    };
  }, []);

  useEffect(() => () => stop.current(), []);
  return { state, heard, level, start, stop: () => stop.current() };
}
