"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { analyseTake, CLICK_HZ, CLICK_SEC, clickShape, type TakeResult, type Target } from "./timing";

export type TakeState = "idle" | "asking" | "counting" | "playing" | "listening" | "denied" | "unsupported";
/** `beats`: where each note falls, in beats after the count-in; `length`: beats until the end. */
export interface TakePlan { bpm: number; length: number; /** Beats per bar, 4 by default. */ bar?: number; notes: { beat: number; midi: Target["midi"]; soft?: boolean }[] }

// Posts the microphone's raw samples with the audio clock's time of the first one.
const WORKLET = `registerProcessor("tap", class extends AudioWorkletProcessor {
  process(inputs) { const ch = inputs[0][0]; if (ch) this.port.postMessage({ t: currentTime, x: ch.slice() }); return true; }
});`;

function tick(ctx: AudioContext, t: number, strong: boolean) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = CLICK_HZ;
  g.gain.value = 0;
  g.gain.setValueCurveAtTime(clickShape(64).map((v) => v * (strong ? 1 : 0.6)), t, CLICK_SEC);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + CLICK_SEC);
}

/** Plays the click, records the guitar with the microphone and works out the timing. The recording never leaves the page. */
export function useTake(onResult: (r: TakeResult) => void) {
  const [state, setState] = useState<TakeState>("idle");
  /** Counting: beats left. Playing: index of the note due now. */
  const [at, setAt] = useState(0);
  const cancel = useRef<() => void>(() => {});
  const cb = useRef(onResult);
  useEffect(() => { cb.current = onResult; });

  const start = useCallback(async ({ bpm, length, bar = 4, notes }: TakePlan) => {
    cancel.current();
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") { setState("unsupported"); return; }
    setState("asking");
    let gone = false, stream: MediaStream | null = null, raf = 0;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC({ latencyHint: "interactive" }); // made inside the tap, or iOS keeps it silent
    const done = (s: TakeState) => { gone = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); void ctx.close().catch(() => {}); setState(s); };
    cancel.current = () => { if (!gone) done("idle"); };
    void ctx.resume();
    // iOS: sound out and microphone in at the same time
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    try { if (nav.audioSession) nav.audioSession.type = "play-and-record"; } catch {}
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (gone) return stream.getTracks().forEach((t) => t.stop());
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
    } catch {
      if (!gone) done("denied");
      return;
    }
    if (gone) return;
    const chunks: { t: number; x: Float32Array }[] = [], tap = new AudioWorkletNode(ctx, "tap", { numberOfOutputs: 1 });
    tap.port.onmessage = (e) => chunks.push(e.data);
    // Safari only runs nodes that lead to the output; the tap itself is silent
    ctx.createMediaStreamSource(stream).connect(tap).connect(ctx.destination);

    const beat = 60 / bpm, t0 = ctx.currentTime + 0.4, lead = bar < 3 ? 2 * bar : bar, first = t0 + lead * beat, end = first + length * beat;
    const clicks = Array.from({ length: lead + Math.ceil(length - 0.01) }, (_, i) => t0 + i * beat);
    clicks.forEach((t, i) => tick(ctx, t, i % bar === 0));
    const targets: Target[] = notes.map((n) => ({ t: first + n.beat * beat, midi: n.midi, soft: n.soft }));
    setAt(lead);
    setState("counting");
    let shown = "";
    const show = (s: TakeState, n: number) => { if (shown !== s + n) { shown = s + n; setState(s); setAt(n); } };
    const frame = () => {
      const t = ctx.currentTime;
      const due = Math.max(0, notes.findLastIndex((n) => first + n.beat * beat <= t + 0.03));
      if (t < first - 0.05) show("counting", Math.min(lead, Math.max(1, Math.ceil((first - t) / beat))));
      else if (t < end) show("playing", due);
      else if (t > end + 0.6) { // room for the audio delay
        const start = chunks[0]?.t ?? 0, x = new Float32Array(chunks.reduce((n, c) => n + c.x.length, 0));
        let n = 0;
        for (const c of chunks) { x.set(c.x, n); n += c.x.length; }
        const sr = ctx.sampleRate;
        done("listening");
        // let "listening" paint first; the maths takes a moment
        setTimeout(() => { cb.current(analyseTake(x, sr, clicks.map((c) => c - start), targets.map((g) => ({ ...g, t: g.t - start })))); setState("idle"); }, 30);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }, []);

  useEffect(() => () => cancel.current(), []);
  return { state, at, start, cancel: () => cancel.current() };
}
