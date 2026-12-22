import { useSyncExternalStore } from "react";
import * as Tone from "tone";

// A sampled grand piano for chords and ear training (credits: public/samples/piano/README.md).
// The synth plays instead when the user prefers it, or until the samples have loaded.

export type Sound = "piano" | "synth";
const KEY = "chordcraft.sound", EVENT = "chordcraft:sound";
const NOTES = ["F#2", "A2", "C3", "D#3", "F#3", "A3", "C4", "D#4", "F#4", "A4", "C5", "D#5", "F#5", "A5", "C6"];

const read = (): Sound => (typeof window !== "undefined" && localStorage.getItem(KEY) === "synth" ? "synth" : "piano");
export function setSound(s: Sound) {
  localStorage.setItem(KEY, s);
  window.dispatchEvent(new Event(EVENT));
  if (s === "piano") void loadPiano();
}
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
};
export const useSound = () => useSyncExternalStore(subscribe, read, (): Sound => "piano");

let buffers: Record<string, Tone.ToneAudioBuffer> | null = null;
let loading: Promise<void> | null = null;
/** Fetches the samples once (about 1 MB). A failure leaves the synth playing; the next call tries again. */
export function loadPiano(): Promise<void> {
  loading ??= Promise.all(NOTES.map(async (n) => [n, await new Tone.ToneAudioBuffer().load(`/chordcraft/samples/piano/${n.replace("#", "s")}.mp3`)] as const))
    .then((all) => { buffers = Object.fromEntries(all); })
    .catch(() => { loading = null; });
  return loading;
}

/** A piano for one output, or null while the synth should play. All pianos share the same samples. */
export function pianoFor(connect: (s: Tone.Sampler) => void) {
  let sampler: Tone.Sampler | null = null;
  const get = () => {
    if (read() !== "piano") return null;
    if (!buffers) { void loadPiano(); return null; }
    if (!sampler) { sampler = new Tone.Sampler({ urls: buffers, release: 0.6 }); connect(sampler); }
    return sampler;
  };
  return { get, stop: () => sampler?.releaseAll() };
}
/** The ear-training piano: straight to the speakers. */
export const earPiano = pianoFor((s) => { s.volume.value = 3; s.toDestination(); });
