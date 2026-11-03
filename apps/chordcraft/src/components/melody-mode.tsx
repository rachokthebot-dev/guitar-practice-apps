"use client";

import { useCallback, useEffect, useState } from "react";
import { PlayIcon, SkipForwardIcon, ArrowCounterClockwiseIcon, MusicNotesIcon } from "@phosphor-icons/react";
import { DEGREE_KEYS, displayKey, makeMelody, playCadence, playMelody, spellMajor, type Melody, type Timbre } from "@/lib/degrees";

export interface MelodySettings { len: number; top: number; keys: string[]; timbre: Timbre | "vary" }

/** ?len=4&top=5&keys=C,G&timbre=vary — melody length 3–6, highest degree 5 or 8. */
export function parseMelodyParams(q: URLSearchParams): MelodySettings {
  const len = Math.min(6, Math.max(3, Number(q.get("len")) || 3));
  const top = q.get("top") === "8" ? 8 : 5;
  const keys = (q.get("keys") ?? "").split(",").map((k) => k.trim().replace("♯", "#").replace("♭", "b")).filter((k) => DEGREE_KEYS.includes(k));
  const t = q.get("timbre");
  return { len, top, keys, timbre: t === "vary" ? "vary" : "triangle" };
}

const label = (d: number) => (d === 8 ? "1′" : String(d));

export function MelodyMode({ initial }: { initial: MelodySettings }) {
  const [s, setS] = useState(initial);
  const [m, setM] = useState<Melody | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const next = useCallback(() => {
    setTaps([]);
    setM(makeMelody(s.len, s.top, s.keys.length ? s.keys : DEGREE_KEYS, s.timbre));
  }, [s]);
  useEffect(() => { next(); setScore({ correct: 0, total: 0 }); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = m !== null && taps.length === m.degrees.length;
  const right = done && taps.every((d, i) => d === m!.degrees[i]);
  function tap(d: number) {
    if (!m || done) return;
    const t = [...taps, d];
    setTaps(t);
    if (t.length === m.degrees.length) {
      const ok = t.every((x, i) => x === m.degrees[i]);
      setScore((v) => ({ correct: v.correct + (ok ? 1 : 0), total: v.total + 1 }));
    }
  }
  const chip = (on: boolean) => `h-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  const names = m ? spellMajor(m.key) : [];
  const degs = Array.from({ length: s.top }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Notes</span>
          <div className="flex bg-muted rounded-2xl p-1">
            {[3, 4, 5, 6].map((n) => <button key={n} onClick={() => setS({ ...s, len: n })} className={chip(s.len === n)}>{n}</button>)}
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-2">Range</span>
          <div className="flex bg-muted rounded-2xl p-1">
            <button onClick={() => setS({ ...s, top: 5 })} className={chip(s.top === 5)}>1–5</button>
            <button onClick={() => setS({ ...s, top: 8 })} className={chip(s.top === 8)}>Octave</button>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">Cadence, then the melody. <span className="text-foreground font-medium">Sing it back, then tap its degrees in order.</span></p>
          <span className="shrink-0 tabular-nums font-bold">{score.correct}/{score.total}</span>
        </div>
      </div>
      {m && (
        <>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => playMelody(m)} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><PlayIcon className="w-5 h-5" /> Cadence + melody</button>
            <button onClick={() => playMelody(m, false)} className="flex items-center gap-2 h-12 px-5 rounded-full font-semibold text-sm bg-card border border-border active:scale-95"><MusicNotesIcon className="w-4 h-4" /> Melody again</button>
            <button onClick={() => playCadence({ key: m.key, degree: 1, tonicMidi: m.tonicMidi - 12, noteMidi: m.tonicMidi, timbre: m.timbre })} className="flex items-center gap-2 h-12 px-5 rounded-full font-semibold text-sm bg-card border border-border active:scale-95">Cadence</button>
          </div>
          <div className="flex justify-center gap-2 min-h-12" aria-live="polite">
            {m.degrees.map((d, i) => {
              const t = taps[i];
              const cls = t === undefined ? "border-dashed border-border text-muted-foreground" : !done ? "border-border" : t === d ? "bg-green-500/15 border-green-500/50 text-green-300" : "bg-red-500/15 border-red-500/50 text-red-300";
              return <div key={i} className={`size-12 rounded-2xl border grid place-items-center text-lg font-bold ${cls}`}>{t === undefined ? "·" : label(t)}</div>;
            })}
          </div>
          <div className={`grid gap-2 ${s.top === 8 ? "grid-cols-4 sm:grid-cols-8" : "grid-cols-5"}`}>
            {degs.map((d) => (
              <button key={d} onClick={() => tap(d)} disabled={done} className="h-16 rounded-2xl border border-border bg-card text-xl font-bold active:scale-95 disabled:opacity-50">{label(d)}</button>
            ))}
          </div>
          {!done && taps.length > 0 && (
            <div className="flex justify-center"><button onClick={() => setTaps([])} className="flex items-center gap-1.5 text-sm text-muted-foreground"><ArrowCounterClockwiseIcon className="size-4" /> Clear</button></div>
          )}
          {done && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`text-lg font-bold ${right ? "text-green-400" : "text-red-400"}`}>{right ? "Correct" : "Not quite"}</div>
              <p className="text-sm text-muted-foreground">
                In <span className="text-foreground font-semibold">{displayKey(m.key)} major</span>: {m.degrees.map(label).join(" – ")} ={" "}
                <span className="text-foreground font-semibold">{m.degrees.map((d) => names[(d - 1) % 7]).join(" ")}</span>
              </p>
              <button onClick={next} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><SkipForwardIcon className="w-4 h-4" /> Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
