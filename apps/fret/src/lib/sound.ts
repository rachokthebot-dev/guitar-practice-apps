"use client";

import { midiToHz } from "./fretboard";
import { playThroughSilentSwitch } from "./ios-audio";

// Recorded acoustic guitar, one note per semitone from D2 (MIDI 38) to D5
// (74) — see public/samples/guitar-acoustic/CREDITS.txt. A note outside that
// range (E♭5 and E5, frets 11–12 on the top string) plays the nearest
// recording sped up, at most two semitones.
const LOW = 38, HIGH = 74;
const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];
const url = (m: number) => `/fret/samples/guitar-acoustic/${NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`;

let ctx: AudioContext | null = null;
const buffers = new Map<number, Promise<AudioBuffer | null>>();

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function load(m: number) {
  if (!buffers.has(m)) {
    const c = audio();
    buffers.set(m, fetch(url(m))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => c.decodeAudioData(b))
      .catch(() => null));
  }
  return buffers.get(m)!;
}

/** Fetch and decode every sample, so the first answer of a session isn't late. Call from a tap. */
export function preloadGuitar() {
  playThroughSilentSwitch();
  for (let m = LOW; m <= HIGH; m++) load(m);
}

/** A plucked acoustic guitar note at the answer's pitch, so every answer is also heard. */
export async function pluck(midi: number) {
  playThroughSilentSwitch();
  const c = audio();
  const src = Math.min(HIGH, Math.max(LOW, midi));
  const buf = await load(src);
  if (!buf) return synth(c, midi); // the recording didn't load: a plain tone beats silence
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf;
  s.playbackRate.value = Math.pow(2, (midi - src) / 12);
  g.gain.value = 0.9;
  s.connect(g).connect(c.destination);
  s.start();
  // keep the decay short so it doesn't ring over the next question
  g.gain.setValueAtTime(0.9, c.currentTime + 1.2);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.6);
  s.stop(c.currentTime + 1.65);
}

function synth(c: AudioContext, midi: number) {
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
  o.type = "sawtooth";
  o.frequency.value = midiToHz(midi);
  f.type = "lowpass";
  f.frequency.setValueAtTime(3200, t);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(f).connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 1.15);
}
