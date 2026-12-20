"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PlayIcon, StopIcon, SkipForwardIcon } from "@phosphor-icons/react";
import { makeBandQuestion, spellLoop, type BandQuestion, type BandTrack } from "@/lib/band-quiz";
import { progressions } from "@/lib/progressions";
import { JamPanel } from "@/components/jam-panel";

const BASE = "/chordcraft"; // next.config basePath
const STYLES = ["blues", "rock", "pop", "jazz", "funk", "country"] as const;

const bars = (n: number) => (n === 0.5 ? "½ bar" : n === 1 ? "1 bar" : `${n} bars`);
function lengths(t: BandTrack): string {
  if (t.barsPerChord !== null) return `${bars(t.barsPerChord)} each`;
  return (t.chordBars ?? []).map((n) => (n === 0.5 ? "½" : String(n))).join(" + ") + " bars";
}

/** Band tab: guess a real band's chord loop, or paste chords and get a backing track. */
export function BandMode() {
  const [view, setView] = useState<"quiz" | "jam">("quiz");
  const tab = (on: boolean) =>
    `h-9 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <div className="flex bg-muted rounded-2xl p-1">
          <button onClick={() => setView("quiz")} className={tab(view === "quiz")}>Guess the chords</button>
          <button onClick={() => setView("jam")} className={tab(view === "jam")}>Jam on my chords</button>
        </div>
      </div>
      {view === "quiz" ? <BandQuiz /> : <JamPanel />}
    </div>
  );
}

/** Guess the chord loop a real band (ACE Music backing track) is playing. */
function BandQuiz() {
  const [tracks, setTracks] = useState<BandTrack[] | null>(null);
  const [style, setStyle] = useState<string>("all");
  const [q, setQ] = useState<BandQuestion | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch(`${BASE}/api/backing`).then((r) => r.json()).then(setTracks).catch(() => setTracks([]));
  }, []);

  const stop = useCallback(() => { audio.current?.pause(); setPlaying(false); }, []);

  const next = useCallback(() => {
    stop(); setAnswer(null);
    setQ(tracks ? makeBandQuestion(tracks, style) : null);
  }, [tracks, style, stop]);

  useEffect(() => { next(); }, [tracks, style]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, [stop]);

  function play() {
    if (!q) return;
    if (playing) return stop();
    const el = audio.current ?? (audio.current = new Audio());
    const src = `${BASE}/api/backing/${q.track.file}`;
    if (!el.src.endsWith(src)) el.src = src;
    el.loop = true; el.currentTime = 0;
    el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  function choose(i: number) {
    if (answer !== null || !q) return;
    setAnswer(i);
    const right = q.options[i] === q.track.chords;
    setScore((s) => ({ correct: s.correct + (right ? 1 : 0), total: s.total + 1 }));
  }

  const counts = Object.fromEntries(STYLES.map((s) => [s, tracks?.filter((t) => t.style === s).length ?? 0]));
  const chip = (on: boolean, empty = false) =>
    `h-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"} ${empty ? "opacity-40" : ""}`;
  const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0;
  const named = q?.track.progressionId ? progressions.find((p) => p.id === q.track.progressionId) : null;
  const correctIdx = q ? q.options.indexOf(q.track.chords) : -1;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Style</span>
          <div className="flex flex-wrap bg-muted rounded-2xl p-1">
            <button onClick={() => setStyle("all")} className={chip(style === "all")}>All</button>
            {STYLES.map((s) => (
              <button key={s} onClick={() => setStyle(s)} disabled={!counts[s]} className={chip(style === s, !counts[s])}>
                {s[0].toUpperCase() + s.slice(1)} <span className="text-xs font-normal opacity-60">{counts[s]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">A band loops a chord progression. <span className="text-foreground font-medium">Which chords are they playing?</span></p>
          <span className="shrink-0 tabular-nums font-bold">{score.correct}/{score.total}{score.total > 0 && <span className={`ml-1 text-xs font-normal ${pct >= 80 ? "text-green-400" : pct >= 60 ? "text-yellow-400" : "text-red-400"}`}>({pct}%)</span>}</span>
        </div>
      </div>

      {tracks === null && <p className="text-center text-sm text-muted-foreground">Loading tracks…</p>}
      {tracks !== null && !q && (
        <p className="text-center text-sm text-muted-foreground">No backing tracks yet. Generate some with <code>apps/scripts/backing_harvest.py</code>.</p>
      )}

      {q && (
        <>
          <div className="flex flex-col items-center gap-2">
            <button onClick={play} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-all">
              {playing ? <StopIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />} {playing ? "Stop" : "Play band"}
            </button>
            <p className="text-xs text-muted-foreground">
              {q.track.style} · {q.track.bpm} BPM · {q.track.chords.length} chords, {lengths(q.track)}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {q.options.map((o, i) => {
              const done = answer !== null, right = i === correctIdx;
              const cls = !done ? "bg-card border-border active:scale-[0.98]" : right ? "bg-green-500/15 border-green-500/50 text-green-300" : i === answer ? "bg-red-500/15 border-red-500/50 text-red-300" : "bg-card/50 border-border/50 opacity-50";
              return (
                <button key={i} onClick={() => choose(i)} disabled={done} className={`h-16 rounded-3xl border text-lg font-bold font-mono transition-all ${cls}`}>
                  | {spellLoop(o, q.track.chords).join(" | ")} |
                </button>
              );
            })}
          </div>
          {answer !== null && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`text-lg font-bold ${answer === correctIdx ? "text-green-400" : "text-red-400"}`}>
                {answer === correctIdx ? "Correct" : `It was | ${spellLoop(q.track.chords).join(" | ")} |`}
              </div>
              {named && <p className="text-sm text-muted-foreground">That&apos;s <span className="text-foreground font-semibold">{named.name}</span> ({named.numerals.join(" ")}) in {q.track.progressionKey}</p>}
              <button onClick={next} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><SkipForwardIcon className="w-4 h-4" /> Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
