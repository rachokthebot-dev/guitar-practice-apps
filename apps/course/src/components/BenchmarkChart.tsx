"use client";

import { useState } from "react";
import { useT } from "@/i18n/LangProvider";

export interface Point { week: number; value: number }

const W = 340, H = 168, L = 36, R = 14, T = 16, B = 26;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function fmt(v: number, unit: string) {
  const s = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return unit === "%" ? `${s}%` : `${s} ${unit}`;
}

/**
 * One metric over the 12 weeks: a single series, so no legend — the
 * card's title names it. Thin line, 8px markers ringed in the surface
 * colour, hairline grid, the latest value labelled at its point, and a
 * tap/hover readout on every point.
 */
export function BenchmarkChart({ points, unit, fixedMax, label }: { points: Point[]; unit: string; fixedMax?: number; label: string }) {
  const t = useT().t.bench;
  const [active, setActive] = useState<number | null>(null);
  const max = fixedMax ?? niceMax(Math.max(...points.map((p) => p.value), 0) * 1.1);
  const x = (w: number) => L + (w / 12) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, max / 2, max];
  const sorted = [...points].sort((a, b) => a.week - b.week);
  const last = sorted[sorted.length - 1];
  const a = active !== null ? sorted[active] : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="viz w-full h-auto" role="img" aria-label={t.chartAria(label, sorted.map((p) => t.chartPt(p.week, fmt(p.value, unit))).join(", "))}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" strokeWidth={1} />
          <text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="var(--viz-text-2)">{Number.isInteger(t) ? t : t.toFixed(1)}</text>
        </g>
      ))}
      {[0, 4, 8, 12].map((w) => (
        <text key={w} x={x(w)} y={H - 8} textAnchor="middle" fontSize={10} fill="var(--viz-text-2)">{w === 0 ? t.base : t.chartWk(w)}</text>
      ))}
      {sorted.length > 1 && (
        <polyline
          points={sorted.map((p) => `${x(p.week)},${y(p.value)}`).join(" ")}
          fill="none" stroke="var(--viz-series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
        />
      )}
      {sorted.map((p, i) => (
        <g key={p.week}>
          <circle cx={x(p.week)} cy={y(p.value)} r={4} fill="var(--viz-series-1)" stroke="var(--viz-surface)" strokeWidth={2} />
          <circle
            cx={x(p.week)} cy={y(p.value)} r={14} fill="transparent"
            onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(active === i ? null : i)}
          />
        </g>
      ))}
      {sorted.length === 0 && (
        <text x={(L + W - R) / 2} y={(T + H - B) / 2} textAnchor="middle" fontSize={11} fill="var(--viz-text-2)">{t.noResults}</text>
      )}
      {last && !a && (
        <text x={Math.min(x(last.week) + 8, W - R)} y={y(last.value) - 8} textAnchor={x(last.week) > W - 70 ? "end" : "start"} fontSize={11} fontWeight={600} fill="var(--viz-text-1)">
          {fmt(last.value, unit)}
        </text>
      )}
      {a && (
        <g pointerEvents="none">
          <line x1={x(a.week)} x2={x(a.week)} y1={T} y2={H - B} stroke="var(--viz-text-2)" strokeWidth={1} />
          <rect x={Math.min(Math.max(x(a.week) - 48, L), W - R - 96)} y={2} width={96} height={20} rx={6} fill="var(--viz-tip)" />
          <text x={Math.min(Math.max(x(a.week), L + 48), W - R - 48)} y={15.5} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--viz-tip-text)">
            {a.week === 0 ? t.base : t.chartWk(a.week)} · {fmt(a.value, unit)}
          </text>
        </g>
      )}
    </svg>
  );
}
