"use client";

import { useCallback, useEffect, useState } from "react";
import { useSound } from "@/lib/piano";
import { PlayIcon, SkipForwardIcon, MusicNotesIcon, SpeakerHighIcon } from "@phosphor-icons/react";
import {
  DEGREE_KEYS, TIMBRES, displayKey, makeDegreeQuestion, pathHome, playCadence, playQuestion, playTestNote, spellMajor,
  type DegreeQuestion, type Timbre,
} from "@/lib/degrees";

export interface DegreeSettings {
  set: number[];
  keys: string[]; // empty = all keys
  timbre: Timbre | "vary";
}

/** ?set=1,3,5&keys=C,G&timbre=vary — anything missing falls back to 1-3-5, all keys, triangle. */
export function parseDegreeParams(q: URLSearchParams): DegreeSettings {
  const set = (q.get("set") ?? "1,3,5").split(",").map(Number).filter((n) => n >= 1 && n <= 7);
  const keys = (q.get("keys") ?? "").split(",").map((k) => k.trim().replace("♯", "#").replace("♭", "b")).filter((k) => DEGREE_KEYS.includes(k));
  const t = q.get("timbre");
  const timbre = t === "vary" || (TIMBRES as string[]).includes(t ?? "") ? (t as Timbre | "vary") : "triangle";
  return { set: set.length >= 2 ? [...new Set(set)].sort() : [1, 3, 5], keys, timbre };
}

const TIMBRE_LABEL: Record<Timbre | "vary", string> = { triangle: "Soft", sine: "Pure", square: "Hollow", sawtooth: "Bright", vary: "Mixed" };

export function DegreeMode({ initial }: { initial: DegreeSettings }) {
  const [s, setS] = useState<DegreeSettings>(initial);
  const sound = useSound();
  const [q, setQ] = useState<DegreeQuestion | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);

  const keys = s.keys.length ? s.keys : DEGREE_KEYS;
  const next = useCallback((prev?: DegreeQuestion | null) => {
    setAnswer(null);
    setQ(makeDegreeQuestion(s.set, keys, s.timbre, prev ?? undefined));
  }, [s.set, keys, s.timbre]); // eslint-disable-line react-hooks/exhaustive-deps

  // new settings → new question, fresh score
  useEffect(() => {
    next(null);
    setScore({ correct: 0, total: 0 });
    setStreak(0);
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(d: number) {
    if (!q || answer !== null) return;
    setAnswer(d);
    const ok = d === q.degree;
    setScore((x) => ({ correct: x.correct + (ok ? 1 : 0), total: x.total + 1 }));
    setStreak((x) => (ok ? x + 1 : 0));
  }

  const toggleDegree = (d: number) =>
    setS((x) => {
      const has = x.set.includes(d);
      const set = has ? x.set.filter((n) => n !== d) : [...x.set, d].sort();
      return set.length >= 2 ? { ...x, set } : x; // need at least two to choose between
    });

  const spelled = q ? spellMajor(q.key) : [];
  const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0;
  const chip = (on: boolean) =>
    `h-9 min-w-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Degrees</span>
          <div className="flex bg-muted rounded-2xl p-1">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} onClick={() => toggleDegree(d)} className={chip(s.set.includes(d))} aria-pressed={s.set.includes(d)}>{d}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Keys</span>
          <div className="flex bg-muted rounded-2xl p-1">
            <button onClick={() => setS({ ...s, keys: ["C", "G"] })} className={chip(s.keys.join() === "C,G")}>C &amp; G</button>
            <button onClick={() => setS({ ...s, keys: [] })} className={chip(s.keys.length === 0)}>All 12</button>
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-2">Sound</span>
          <div className="flex bg-muted rounded-2xl p-1">
            {(["triangle", "vary"] as const).map((t) => (
              <button key={t} onClick={() => setS({ ...s, timbre: t })} className={chip(s.timbre === t)}>{t === "triangle" && sound === "piano" ? "Piano" : TIMBRE_LABEL[t]}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">A cadence sets the key, then one note. <span className="text-foreground font-medium">Sing it, sing down to 1, then answer.</span></p>
          <span className="shrink-0 tabular-nums">
            <span className="font-bold">{score.correct}/{score.total}</span>
            {score.total > 0 && <span className={`ml-1 text-xs ${pct >= 80 ? "text-green-400" : pct >= 60 ? "text-yellow-400" : "text-red-400"}`}>({pct}%)</span>}
            {streak > 1 && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-xs">{streak} streak</span>}
          </span>
        </div>
      </div>

      {q && (
        <>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => playQuestion(q)} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-all">
              <PlayIcon className="w-5 h-5" /> Cadence + note
            </button>
            <button onClick={() => playTestNote(q)} className="flex items-center gap-2 h-12 px-5 rounded-full font-semibold text-sm bg-card border border-border active:scale-95 transition-all">
              <SpeakerHighIcon className="w-4 h-4" /> Note again
            </button>
            <button onClick={() => playCadence(q)} className="flex items-center gap-2 h-12 px-5 rounded-full font-semibold text-sm bg-card border border-border active:scale-95 transition-all">
              <MusicNotesIcon className="w-4 h-4" /> Cadence
            </button>
          </div>

          <div className={`grid gap-3 ${s.set.length <= 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-4 sm:grid-cols-7"}`}>
            {s.set.map((d) => {
              const answered = answer !== null;
              const right = d === q.degree;
              const cls = !answered
                ? "bg-card border-border active:scale-[0.98]"
                : right
                  ? "bg-green-500/15 border-green-500/50 text-green-300"
                  : d === answer
                    ? "bg-red-500/15 border-red-500/50 text-red-300"
                    : "bg-card/50 border-border/50 opacity-50";
              return (
                <button key={d} onClick={() => choose(d)} disabled={answered} className={`h-20 rounded-3xl border text-2xl font-bold transition-all ${cls}`}>
                  {d}
                </button>
              );
            })}
          </div>

          {answer !== null && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`text-lg font-bold ${answer === q.degree ? "text-green-400" : "text-red-400"}`}>
                {answer === q.degree ? "Correct" : `It was ${q.degree}`}
              </div>
              <p className="text-sm text-muted-foreground">
                Key of <span className="text-foreground font-semibold">{displayKey(q.key)} major</span> · degree {q.degree} is{" "}
                <span className="text-foreground font-semibold">{spelled[q.degree - 1]}</span> · to get home, sing {pathHome(q.degree)}
              </p>
              <button onClick={() => next(q)} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-colors">
                <SkipForwardIcon className="w-4 h-4" /> Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
