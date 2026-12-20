"use client";

import { useCallback, useEffect, useState } from "react";
import { PlayIcon, SkipForwardIcon, MusicNotesIcon } from "@phosphor-icons/react";
import { MODES, MODE_COLOUR, MODE_LABEL, makeModeQuestion, playModeScale, playModeVamp, spellMode, vampLabel, type Mode, type ModeQuestion } from "@/lib/modes";
import { TIMBRES, type Timbre } from "@/lib/degrees";

export interface ModeSettings { set: Mode[]; timbre: Timbre | "vary" }

/** ?set=dorian,mixolydian&timbre=vary — at least two modes; defaults to Dorian vs Mixolydian. */
export function parseModeParams(q: URLSearchParams): ModeSettings {
  const set = (q.get("set") ?? "").split(",").filter((x): x is Mode => (MODES as string[]).includes(x));
  const t = q.get("timbre");
  return {
    set: set.length >= 2 ? MODES.filter((m) => set.includes(m)) : ["dorian", "mixolydian"],
    timbre: t === "vary" || (TIMBRES as string[]).includes(t ?? "") ? (t as Timbre | "vary") : "triangle",
  };
}

export function ModeMode({ initial }: { initial: ModeSettings }) {
  const [s, setS] = useState(initial);
  const [q, setQ] = useState<ModeQuestion | null>(null);
  const [answer, setAnswer] = useState<Mode | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const next = useCallback(() => { setAnswer(null); setQ(makeModeQuestion(s.set, s.timbre)); }, [s]);
  useEffect(() => { next(); setScore({ correct: 0, total: 0 }); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (m: Mode) => setS((v) => {
    const set = v.set.includes(m) ? v.set.filter((x) => x !== m) : MODES.filter((x) => x === m || v.set.includes(x));
    return set.length >= 2 ? { ...v, set } : v;
  });
  function choose(m: Mode) {
    if (!q || answer) return;
    setAnswer(m);
    setScore((v) => ({ correct: v.correct + (m === q.mode ? 1 : 0), total: v.total + 1 }));
  }
  const chip = (on: boolean) => `h-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  const spelled = q ? spellMode(q) : null;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Modes</span>
          <div className="flex flex-wrap bg-muted rounded-2xl p-1">
            {MODES.map((m) => <button key={m} onClick={() => toggle(m)} className={chip(s.set.includes(m))} aria-pressed={s.set.includes(m)}>{MODE_LABEL[m].split(" ")[0]}</button>)}
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">A drone holds the tonic. <span className="text-foreground font-medium">Listen for the colour note, sing it, then answer.</span></p>
          <span className="shrink-0 tabular-nums font-bold">{score.correct}/{score.total}</span>
        </div>
      </div>
      {q && (
        <>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => playModeScale(q)} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><PlayIcon className="w-5 h-5" /> Scale over drone</button>
            <button onClick={() => playModeVamp(q)} className="flex items-center gap-2 h-12 px-5 rounded-full font-semibold text-sm bg-card border border-border active:scale-95"><MusicNotesIcon className="w-4 h-4" /> Vamp</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {s.set.map((m) => {
              const done = answer !== null, right = m === q.mode;
              const cls = !done ? "bg-card border-border active:scale-[0.98]" : right ? "bg-green-500/15 border-green-500/50 text-green-300" : m === answer ? "bg-red-500/15 border-red-500/50 text-red-300" : "bg-card/50 border-border/50 opacity-50";
              return (
                <button key={m} onClick={() => choose(m)} disabled={done} className={`h-20 rounded-3xl border transition-all flex flex-col items-center justify-center ${cls}`}>
                  <span className="text-lg font-bold">{MODE_LABEL[m]}</span>
                  <span className="text-xs text-muted-foreground">{MODE_COLOUR[m]}</span>
                </button>
              );
            })}
          </div>
          {answer && spelled && (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className={`text-lg font-bold ${answer === q.mode ? "text-green-400" : "text-red-400"}`}>{answer === q.mode ? "Correct" : `It was ${MODE_LABEL[q.mode]}`}</div>
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-semibold">{spelled.notes[0]} {MODE_LABEL[q.mode].split(" ")[0]}</span> = {spelled.notes.join(" ")} · the notes of {spelled.parent} major · vamp {vampLabel(q.mode)}
              </p>
              <button onClick={next} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95"><SkipForwardIcon className="w-4 h-4" /> Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
