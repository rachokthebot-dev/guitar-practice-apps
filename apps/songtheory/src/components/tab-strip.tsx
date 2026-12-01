"use client";

// The lick as tab, spaced by rhythm, with bar lines. The current step is lit
// and kept in view; tap a column to jump there.

import { useEffect, useMemo, useRef } from "react";
import { type Lick, stepBeats } from "@/lib/lesson";

const PX_PER_BEAT = 64;
const MIN_GAP = 30;
const LINE_GAP = 14;
const TOP = 22;

export function TabStrip({ lick, step, timeSig, onPick }: { lick: Lick; step: number; timeSig: number; onPick: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { xs, width, bars } = useMemo(() => {
    const { starts, end } = stepBeats(lick);
    const xs: number[] = [];
    starts.forEach((b, i) => xs.push(Math.max(24 + b * PX_PER_BEAT, i ? xs[i - 1] + MIN_GAP : 24)));
    const endX = Math.max(24 + end * PX_PER_BEAT, xs[xs.length - 1] + MIN_GAP);
    // Beat → x, piecewise linear through the step positions.
    const xAt = (beat: number) => {
      const pts = [...starts.map((b, i) => [b, xs[i]]), [end, endX]];
      if (beat <= pts[0][0]) return pts[0][1] - (pts[0][0] - beat) * PX_PER_BEAT;
      for (let i = 1; i < pts.length; i++) {
        if (beat <= pts[i][0]) {
          const [b0, x0] = pts[i - 1], [b1, x1] = pts[i];
          return x0 + ((beat - b0) / (b1 - b0 || 1)) * (x1 - x0);
        }
      }
      return endX;
    };
    // The first step sits `offset` beats after the downbeat of bars[0].
    const offset = (lick.beat ?? 0) + (lick.steps[0]?.rest ?? 0) / 2;
    const bars: { x: number; n: number }[] = [];
    for (let b = 0, n = lick.bars[0]; n <= lick.bars[1] + 1; b += timeSig, n++) {
      const beat = b - offset;
      if (beat > 0.01 && beat < end - 0.01) bars.push({ x: xAt(beat) - 10, n });
    }
    return { xs, width: endX + 16, bars };
  }, [lick, timeSig]);

  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTo({ left: xs[step] - el.clientWidth / 2, behavior: "smooth" });
  }, [step, xs]);

  const H = TOP + LINE_GAP * 5 + 14;
  return (
    <div ref={box} className="overflow-x-auto no-scrollbar rounded-xl bg-card border border-border">
      <svg width={Math.max(width, 200)} height={H} className="block font-mono">
        <text x={6} y={14} fontSize={12} className="fill-muted-foreground" fontWeight={600}>
          {lick.bars[0]}
        </text>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={0} x2={Math.max(width, 200)} y1={TOP + i * LINE_GAP} y2={TOP + i * LINE_GAP} className="stroke-border" strokeWidth={1} />
        ))}
        {bars.map((b) => (
          <g key={b.n}>
            <line x1={b.x} x2={b.x} y1={TOP} y2={TOP + 5 * LINE_GAP} className="stroke-muted-foreground" strokeWidth={1.2} />
            <text x={b.x + 4} y={14} fontSize={12} className="fill-muted-foreground" fontWeight={600}>
              {b.n}
            </text>
          </g>
        ))}
        {lick.steps.map((s, i) => {
          const cur = i === step;
          return (
            <g key={i} onClick={() => onPick(i)} style={{ cursor: "pointer" }}>
              <rect x={xs[i] - 14} y={TOP - 10} width={28} height={LINE_GAP * 5 + 20} rx={8} fill={cur ? "var(--sunset)" : "transparent"} opacity={cur ? 0.22 : 0} />
              {s.t && s.t !== "v" && (
                <text x={xs[i] - 15} y={TOP - 4} fontSize={12} fontWeight={700} className="fill-muted-foreground">
                  {s.t}
                </text>
              )}
              {s.n.map(([str, f]) => {
                const t = `${f}${s.b ? "b" : ""}${s.r ? "r" : ""}${s.t === "v" ? "~" : ""}`;
                return (
                  <g key={str}>
                    <rect x={xs[i] - t.length * 4 - 2} y={TOP + (str - 1) * LINE_GAP - 7} width={t.length * 8 + 4} height={14} className="fill-card" />
                    <text
                      x={xs[i]}
                      y={TOP + (str - 1) * LINE_GAP}
                      dy=".35em"
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={cur ? 800 : 600}
                      fill={cur ? "var(--sunset-ink)" : "currentColor"}
                    >
                      {t}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
