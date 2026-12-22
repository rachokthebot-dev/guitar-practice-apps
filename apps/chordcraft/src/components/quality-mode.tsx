"use client";

import { useCallback, useEffect, useState } from "react";
import { useSound } from "@/lib/piano";
import { PlayIcon, SkipForwardIcon } from "@phosphor-icons/react";
import { QUALITIES, QUALITY_LABEL, SEVENTHS, TRIADS, chordName, makeQualityQuestion, playQuality, spellTriad, type Quality, type QualityQuestion } from "@/lib/qualities";
import { TIMBRES, type Timbre } from "@/lib/degrees";

export interface QualitySettings {
  set: Quality[];
  timbre: Timbre | "vary";
}

/** ?q=maj,min&timbre=vary — anything missing falls back to major vs minor, soft sound. */
export function parseQualityParams(q: URLSearchParams): QualitySettings {
  const set = (q.get("q") ?? "maj,min").split(",").filter((x): x is Quality => (QUALITIES as string[]).includes(x));
  const t = q.get("timbre");
  const timbre = t === "vary" || (TIMBRES as string[]).includes(t ?? "") ? (t as Timbre | "vary") : "triangle";
  // triads and sevenths are separate drills; if a link mixes them, keep the triads
  const pure = set.every((x) => SEVENTHS.includes(x)) ? set : set.filter((x) => TRIADS.includes(x));
  return { set: pure.length >= 2 ? QUALITIES.filter((x) => pure.includes(x)) : ["maj", "min"], timbre };
}

/** What each quality is made of, for the feedback line. */
const THIRDS: Record<Quality, string> = {
  maj: "major 3rd + minor 3rd",
  min: "minor 3rd + major 3rd",
  dim: "minor 3rd + minor 3rd",
  aug: "major 3rd + major 3rd",
  maj7: "major triad + major 7th",
  dom7: "major triad + minor 7th",
  m7: "minor triad + minor 7th",
  m7b5: "diminished triad + minor 7th",
};

export function QualityMode({ initial }: { initial: QualitySettings }) {
  const [s, setS] = useState<QualitySettings>(initial);
  const sound = useSound();
  const [q, setQ] = useState<QualityQuestion | null>(null);
  const [answer, setAnswer] = useState<Quality | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const next = useCallback(() => { setAnswer(null); setQ(makeQualityQuestion(s.set, s.timbre)); }, [s]);
  useEffect(() => { next(); setScore({ correct: 0, total: 0 }); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(x: Quality) {
    if (!q || answer) return;
    setAnswer(x);
    setScore((v) => ({ correct: v.correct + (x === q.quality ? 1 : 0), total: v.total + 1 }));
  }
  const toggle = (x: Quality) =>
    setS((v) => {
      const set = v.set.includes(x) ? v.set.filter((y) => y !== x) : QUALITIES.filter((y) => y === x || v.set.includes(y));
      // a drill is either triads or sevenths, never a mix
      return set.length >= 2 ? { ...v, set } : v;
    });
  const chip = (on: boolean) =>
    `h-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Kind</span>
          <div className="flex bg-muted rounded-2xl p-1">
            <button onClick={() => setS({ ...s, set: ["maj", "min"] })} className={chip(!s.set.some((x) => SEVENTHS.includes(x)))}>Triads</button>
            <button onClick={() => setS({ ...s, set: ["maj7", "dom7", "m7"] })} className={chip(s.set.some((x) => SEVENTHS.includes(x)))}>Sevenths</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Chords</span>
          <div className="flex bg-muted rounded-2xl p-1">
            {(s.set.some((x) => SEVENTHS.includes(x)) ? SEVENTHS : TRIADS).map((x) => <button key={x} onClick={() => toggle(x)} className={chip(s.set.includes(x))} aria-pressed={s.set.includes(x)}>{QUALITY_LABEL[x]}</button>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Sound</span>
          <div className="flex bg-muted rounded-2xl p-1">
            <button onClick={() => setS({ ...s, timbre: "triangle" })} className={chip(s.timbre === "triangle")}>{sound === "piano" ? "Piano" : "Soft"}</button>
            <button onClick={() => setS({ ...s, timbre: "vary" })} className={chip(s.timbre === "vary")}>Mixed</button>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">One note at a time, then together. <span className="text-foreground font-medium">Sing the notes from the bottom, then answer.</span></p>
          <span className="shrink-0 tabular-nums font-bold">{score.correct}/{score.total}{score.total > 0 && <span className={`ml-1 text-xs font-normal ${pct >= 80 ? "text-green-400" : pct >= 60 ? "text-yellow-400" : "text-red-400"}`}>({pct}%)</span>}</span>
        </div>
      </div>
      {q && (
        <>
          <div className="flex justify-center">
            <button onClick={() => playQuality(q)} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-all">
              <PlayIcon className="w-5 h-5" /> Play chord
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {s.set.map((x) => {
              const done = answer !== null, right = x === q.quality;
              const cls = !done ? "bg-card border-border active:scale-[0.98]" : right ? "bg-green-500/15 border-green-500/50 text-green-300" : x === answer ? "bg-red-500/15 border-red-500/50 text-red-300" : "bg-card/50 border-border/50 opacity-50";
              return <button key={x} onClick={() => choose(x)} disabled={done} className={`h-20 rounded-3xl border text-lg font-bold transition-all ${cls}`}>{QUALITY_LABEL[x]}</button>;
            })}
          </div>
          {answer && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`text-lg font-bold ${answer === q.quality ? "text-green-400" : "text-red-400"}`}>{answer === q.quality ? "Correct" : `It was ${QUALITY_LABEL[q.quality].toLowerCase()}`}</div>
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-semibold">{chordName(q.rootPc, q.quality)}</span> = {spellTriad(q.rootPc, q.quality).join(" ")} · {THIRDS[q.quality]}
              </p>
              <button onClick={next} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><SkipForwardIcon className="w-4 h-4" /> Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
