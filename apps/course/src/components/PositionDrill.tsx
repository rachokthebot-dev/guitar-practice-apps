"use client";

import { useEffect, useRef, useState } from "react";
import { noteAt } from "@/lib/theory";
import { useT } from "@/i18n/LangProvider";

type Pos = { string: number; fret: number };

function draw(strings: number[], n: number): Pos[] {
  const out: Pos[] = [];
  while (out.length < n) {
    const p = { string: strings[Math.floor(Math.random() * strings.length)], fret: Math.floor(Math.random() * 13) };
    const prev = out[out.length - 1];
    if (!prev || prev.string !== p.string || prev.fret !== p.fret) out.push(p);
  }
  return out;
}

/**
 * The fretboard-naming benchmark: 20 random positions, a stopwatch, then
 * the answers. Name each aloud; the time ÷ 20 is the number to log.
 */
export function PositionDrill() {
  const { t: { drillUi: t } } = useT();
  const [range, setRange] = useState<"low" | "all">("low");
  const [items, setItems] = useState<Pos[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [stop, setStop] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (tick.current) clearInterval(tick.current); }, []);

  function begin() {
    setItems(draw(range === "low" ? [6, 5] : [6, 5, 4, 3, 2, 1], 20));
    const t = Date.now();
    setStart(t); setStop(null); setNow(t);
    if (tick.current) clearInterval(tick.current);
    tick.current = setInterval(() => setNow(Date.now()), 100);
  }
  function end() {
    if (tick.current) clearInterval(tick.current);
    setStop(Date.now());
  }
  const elapsed = start ? ((stop ?? now) - start) / 1000 : 0;

  return (
    <div className="p-5 rounded-3xl bg-card border border-border">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex bg-muted rounded-2xl p-1">
          {(["low", "all"] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`h-11 sm:h-9 px-4 rounded-xl text-sm font-semibold ${range === r ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
              {r === "low" ? t.low : t.all}
            </button>
          ))}
        </div>
        {start && !stop ? (
          <button onClick={end} className="h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">{t.stop}</button>
        ) : (
          <button onClick={begin} className="h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">{start ? t.newSet : t.start}</button>
        )}
        <span className="text-2xl font-semibold tabular-nums ml-auto">{elapsed.toFixed(1)} {t.sec}</span>
      </div>
      {items.length > 0 && (
        <ol className="mt-4 grid grid-cols-4 sm:grid-cols-5 gap-2">
          {items.map((p, i) => (
            <li key={i} className="p-2 rounded-2xl bg-muted text-center">
              <div className="text-xs text-muted-foreground">#{i + 1}</div>
              <div className="font-semibold tabular-nums">{t.pos(p.string, p.fret)}</div>
              <div className={`text-sm h-5 ${stop ? "text-foreground" : "text-transparent"}`}>{noteAt(p.string, p.fret).name}</div>
            </li>
          ))}
        </ol>
      )}
      {stop && (
        <p className="mt-3 text-sm">
          <span className="font-semibold tabular-nums">{t.perNote((elapsed / 20).toFixed(1))}</span>
          <span className="text-muted-foreground">{t.rule(elapsed.toFixed(1))}</span>
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">{t.foot}</p>
    </div>
  );
}
