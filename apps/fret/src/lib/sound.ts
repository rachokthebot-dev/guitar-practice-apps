"use client";

import { midiToHz } from "./fretboard";
import { playThroughSilentSwitch } from "./ios-audio";

let ctx: AudioContext | null = null;

/** A short plucked tone at the note's real pitch, so every answer is also heard. */
export function pluck(midi: number) {
  playThroughSilentSwitch();
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = "sawtooth";
  o.frequency.value = midiToHz(midi);
  f.type = "lowpass";
  f.frequency.setValueAtTime(3200, t);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(f).connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 1.15);
}
