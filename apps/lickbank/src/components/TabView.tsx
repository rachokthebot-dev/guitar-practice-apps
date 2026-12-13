"use client";

import { useEffect, useMemo, useRef } from "react";
import type { LickTab } from "@/lib/tabs";
import { ROLE_COLOR, useTheory } from "@/components/TheoryCorner";

interface TabViewProps {
  tab: LickTab;
  currentTime: number;
  onSeek: (sec: number) => void;
}

const STRINGS = ["e", "B", "G", "D", "A", "E"];

/** Scrolling tab under the video: the note being played is highlighted and kept in view; tap a note to jump to it. */
export function TabView({ tab, currentTime, onSeek }: TabViewProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const theory = useTheory(tab); // same note columns, in the same order, with the chord heard at each
  const cols = useRef<(HTMLButtonElement | null)[]>([]);

  // chord labels attach to the next note column
  const columns = useMemo(() => {
    const out: { t: number; notes: [number, number | string][]; chord?: string }[] = [];
    let pending: string | undefined;
    for (const e of tab.events) {
      if (e.chord && !e.notes?.length) { pending = e.chord; continue; }
      if (!e.notes?.length) continue;
      out.push({ t: e.t, notes: e.notes, chord: e.chord ?? pending });
      pending = undefined;
    }
    return out;
  }, [tab]);

  // label each column with a chord name: printed in the lesson's tab when there is one, else the detected chord
  const labels = useMemo(() => {
    const printed = columns.some((c) => c.chord);
    let last = "";
    return columns.map((c, i) => {
      if (printed) return c.chord ?? "";
      const name = theory.cols[i]?.chord?.name ?? "";
      const show = name && name !== last ? name : "";
      if (name) last = name;
      return show;
    });
  }, [columns, theory]);

  // last note that has started (small lead so a note lights up as it sounds, not after)
  const current = useMemo(() => {
    let lo = -1;
    for (let i = 0; i < columns.length && columns[i].t <= currentTime + 0.03; i++) lo = i;
    return lo;
  }, [columns, currentTime]);

  useEffect(() => {
    const el = cols.current[current], box = scroller.current;
    if (!el || !box) return;
    const target = el.offsetLeft - box.clientWidth / 3;
    if (Math.abs(box.scrollLeft - target) > box.clientWidth / 4) box.scrollTo({ left: target, behavior: "smooth" });
  }, [current]);

  return (
    <div className="shrink-0 rounded-2xl bg-muted p-3">
      <div className="flex items-center justify-between mb-1.5 text-xs text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider">Tab{theory.keyLabel && <span className="ml-2 normal-case tracking-normal font-normal">key {theory.keyLabel}</span>}</span>
        <span>{tab.source}</span>
      </div>
      <div ref={scroller} className="overflow-x-auto overscroll-x-contain">
        <div className="flex font-mono text-sm select-none">
          <div className="sticky left-0 z-10 flex flex-col pr-1 bg-muted text-muted-foreground">
            <div className="h-8" />
            {STRINGS.map((s) => <div key={s} className="h-6 leading-6 text-xs">{s}</div>)}
          </div>
          {columns.map((c, i) => {
            const frets = new Map(c.notes.map(([s, f]) => [s, String(f)]));
            const on = i === current, past = i < current;
            return (
              <button
                key={i}
                ref={(el) => { cols.current[i] = el; }}
                onClick={() => onSeek(Math.max(0, c.t - 0.05))}
                className={`flex flex-col items-stretch min-w-7 px-0.5 rounded-md transition-colors ${on ? "bg-primary/20" : "hover:bg-background/60"}`}
                aria-label={`Jump to ${c.t.toFixed(1)} s`}
              >
                <div className="h-8 text-[11px] leading-4 font-sans font-semibold text-foreground whitespace-nowrap text-left">
                  {labels[i]}
                  {labels[i] && <div className="font-normal text-muted-foreground">{theory.numeralOf(labels[i])}</div>}
                </div>
                {STRINGS.map((_, s) => {
                  const f = frets.get(s + 1);
                  const tc = theory.cols[i];
                  const rk = tc ? theory.roleOf(tc, s + 1, tc.notes.find((n) => n.s === s + 1)?.f ?? null) : null;
                  return (
                    <div key={s} className="relative h-6 flex items-center justify-center">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                      {f !== undefined && (
                        <span
                          className={`relative px-0.5 leading-none rounded ${on ? "bg-primary text-primary-foreground font-bold" : "bg-muted font-semibold"} ${past && !on ? "opacity-45" : ""}`}
                          style={!on && rk ? { color: ROLE_COLOR[rk] } : undefined}
                        >
                          {f}
                        </span>
                      )}
                    </div>
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
