"use client";

// Playback for one lick at a time, with the highlight moving along. Two sources:
//   Record: the song itself, from Shreddy, using the times in sync.json.
//   Tab:    generated from the tab, each step for its written length.
//
// The tab sound is a Karplus–Strong plucked string (a noise burst through a
// tuned, slowly damped delay line), rendered once per pitch and length and
// cached. Bends and releases are pitch ramps on the playback node.

import { useCallback, useEffect, useRef, useState } from "react";
import { type Lesson, lickTempo, stepBeats } from "@/lib/lesson";
import { pluck } from "@/lib/pluck";
import { type LickSync, stepAt } from "@/lib/sync-types";
import { midiOf } from "@/lib/theory";

interface Opts {
  lesson: Lesson;
  lick: number;
  speed: number;
  loop: boolean;
  /** Set = play the recording instead of the tab. */
  record: { src: string; sync: LickSync } | null;
  onStep: (lick: number, step: number) => void;
}

/** Heard before the first note, so its attack isn't cut. */
const PREROLL = 0.25;

export function usePlayer({ lesson, lick, speed, loop, record, onStep }: Opts) {
  const [playing, setPlaying] = useState(false);
  const ac = useRef<AudioContext | null>(null);
  const out = useRef<AudioNode | null>(null);
  const cache = useRef(new Map<string, AudioBuffer>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sources = useRef<AudioBufferSourceNode[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const untick = useRef<(() => void) | null>(null);
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    sources.current.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    sources.current = [];
    untick.current?.();
    untick.current = null;
    audio.current?.pause();
    setPlaying(false);
  }, []);

  useEffect(() => stop, [stop]);
  // Switching lick, speed or source ends the current run.
  const recording = !!record;
  useEffect(() => stop(), [lick, speed, recording, stop]);
  // Fetch the song early, so Play answers at once.
  const src = record?.src;
  useEffect(() => {
    if (!src) return;
    const a = (audio.current ??= new Audio());
    a.preload = "auto";
    a.src = src;
  }, [src]);
  const loopRef = useRef(loop);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  const play = useCallback(
    (from: number) => {
      stop();
      const L = lesson.licks[lick];
      const start = from >= L.steps.length - 1 ? 0 : from;

      if (record && audio.current) {
        const a = audio.current, { sync } = record;
        const from0 = Math.max(0, sync.t[0] + sync.nudge - PREROLL), end = sync.end + sync.nudge;
        a.preservesPitch = true;
        a.playbackRate = speed;
        a.currentTime = start ? sync.t[start] + sync.nudge - 0.03 : from0;
        let shown = -1, frame = 0;
        const tick = () => {
          if (a.currentTime >= end) {
            if (!loopRef.current) return stop();
            a.currentTime = from0;
          }
          const i = Math.max(stepAt(sync, a.currentTime + 0.02), a.currentTime < sync.t[start] + sync.nudge && shown < 0 ? start : 0);
          if (i !== shown) onStepRef.current(lick, (shown = i));
        };
        const onFrame = () => {
          tick();
          if (untick.current) frame = requestAnimationFrame(onFrame);
        };
        // Frames stop in a hidden tab; timeupdate still ends the lick.
        a.addEventListener("timeupdate", tick);
        untick.current = () => {
          cancelAnimationFrame(frame);
          a.removeEventListener("timeupdate", tick);
        };
        a.play().then(
          () => untick.current && (frame = requestAnimationFrame(onFrame)),
          () => stop(),
        );
        setPlaying(true);
        return;
      }

      const spb = 60 / lickTempo(lesson, L) / speed;
      const { starts, end } = stepBeats(L);

      const ctx = (ac.current ??= new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());
      void ctx.resume();
      if (!out.current) {
        // A gentle low-pass and compressor so chords don't clip.
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 5200;
        const comp = ctx.createDynamicsCompressor();
        const g = ctx.createGain();
        g.gain.value = 0.8;
        lp.connect(comp).connect(g).connect(ctx.destination);
        out.current = lp;
      }

      const run = (first: number) => {
        const t0 = ctx.currentTime + 0.08;
        const base = starts[first];
        for (let i = first; i < L.steps.length; i++) {
          const s = L.steps[i];
          const at = (starts[i] - base) * spb;
          // A note rings for its written length, then is damped quickly.
          const len = Math.max(0.12, (s.d ?? 1) * 0.5 * spb);
          s.n.forEach((n, j) => {
            const src = ctx.createBufferSource();
            src.buffer = pluckBuffer(ctx, cache.current, midiOf(n), len);
            const g = ctx.createGain();
            const t = t0 + at + j * 0.012; // a slight strum for chords
            g.gain.setValueAtTime(0.5 / Math.sqrt(s.n.length), t);
            g.gain.setValueAtTime(0.5 / Math.sqrt(s.n.length), t + len);
            g.gain.exponentialRampToValueAtTime(0.001, t + len + 0.08);
            if (s.b) {
              src.detune.setValueAtTime(0, t + 0.04);
              src.detune.linearRampToValueAtTime(s.b * 100, t + Math.min(0.18, len * 0.5));
              if (s.r) {
                src.detune.setValueAtTime(s.b * 100, t + len * 0.55);
                src.detune.linearRampToValueAtTime(0, t + len * 0.8);
              }
            }
            src.connect(g).connect(out.current!);
            src.start(t);
            src.stop(t + len + 0.1);
            sources.current.push(src);
          });
          timers.current.push(setTimeout(() => onStepRef.current(lick, i), (t0 - ctx.currentTime + at) * 1000));
        }
        const total = (t0 - ctx.currentTime + (end - base) * spb) * 1000 + 250;
        timers.current.push(
          setTimeout(() => {
            sources.current = [];
            if (loop) run(0);
            else setPlaying(false);
          }, total),
        );
      };
      run(start);
      setPlaying(true);
    },
    [lesson, lick, speed, loop, record, stop],
  );

  return { playing, play, stop };
}

/** A cached AudioBuffer of the pluck for this pitch and (rounded) length. */
function pluckBuffer(ctx: AudioContext, cache: Map<string, AudioBuffer>, midi: number, len: number): AudioBuffer {
  const dur = Math.min(4, Math.ceil((len + 0.2) * 10) / 10);
  const key = `${midi}:${dur}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const samples = pluck(midi, dur, ctx.sampleRate);
  const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buf.getChannelData(0).set(samples);
  cache.set(key, buf);
  return buf;
}
