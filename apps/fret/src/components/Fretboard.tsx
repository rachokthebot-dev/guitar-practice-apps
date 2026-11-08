"use client";

import { posKey, type Position } from "@/lib/fretboard";

export interface Marker { pos: Position; label?: string; tone: "ask" | "right" | "wrong" | "hint" }
export interface HeatCell { fill: string; text?: string; ink?: string; title: string; missed?: boolean }

// LABEL: the string numbers; OPEN: the open-string spot left of the nut
const W = 400, LABEL = 16, OPEN = 30, RIGHT = 8, TOP = 14, SG = 26;
const INLAYS = [3, 5, 7, 9, 15];

/**
 * The neck, string 1 (high E) on top as in tab, frets evenly spaced so the
 * high frets stay big enough to tap on a phone. Open strings sit left of the
 * nut. Strings are labelled by number, not letter: a letter beside the open
 * string would give away the answer for frets 0 and 12. The same drawing serves the drill (a "?" marker), the find-the-fret
 * taps (one string live, the whole column is the target) and the heatmap.
 */
export function Fretboard({
  maxFret = 12, markers = [], liveString, onTap, heat, ariaLabel,
}: {
  maxFret?: number;
  markers?: Marker[];
  liveString?: number; // find mode: only this string is tappable, the others dim
  onTap?: (p: Position) => void;
  heat?: Record<string, HeatCell>;
  ariaLabel: string;
}) {
  const nut = LABEL + OPEN;
  const fw = (W - nut - RIGHT) / maxFret;
  const cx = (f: number) => (f === 0 ? LABEL + OPEN / 2 : nut + (f - 0.5) * fw);
  const sy = (s: number) => TOP + (s - 1) * SG;
  const H = sy(6) + 34;
  const dim = (s: number) => liveString !== undefined && s !== liveString;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none touch-manipulation" role="img" aria-label={ariaLabel}>
      <rect x={nut} y={sy(1) - 10} width={W - nut - RIGHT} height={sy(6) - sy(1) + 20} rx={4} className="fill-[#3a2a1e] dark:fill-[#2a1f17]" />
      {INLAYS.filter((f) => f <= maxFret).map((f) => (
        <circle key={f} cx={cx(f)} cy={(sy(3) + sy(4)) / 2} r={4} className="fill-[#d8cbb8]/70" />
      ))}
      {maxFret >= 12 && [2, 4].map((s) => <circle key={s} cx={cx(12)} cy={(sy(s) + sy(s + 1)) / 2} r={4} className="fill-[#d8cbb8]/70" />)}
      {Array.from({ length: maxFret }, (_, i) => i + 1).map((f) => (
        <line key={f} x1={nut + f * fw} x2={nut + f * fw} y1={sy(1) - 10} y2={sy(6) + 10} className="stroke-[#a99a86]" strokeWidth={1.4} />
      ))}
      <rect x={nut - 4} y={sy(1) - 10} width={5} height={sy(6) - sy(1) + 20} className="fill-[#efe6d6]" />
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <g key={s} opacity={dim(s) ? 0.3 : 1}>
          <line x1={nut} x2={W - RIGHT} y1={sy(s)} y2={sy(s)} className="stroke-[#e9e1d3]" strokeWidth={0.8 + (s - 1) * 0.35} />
          <text x={LABEL / 2} y={sy(s) + 4} textAnchor="middle" fontSize={11} className="fill-muted-foreground font-semibold">{s}</text>
        </g>
      ))}
      {Array.from({ length: maxFret }, (_, i) => i + 1).map((f) => (
        <text key={f} x={cx(f)} y={sy(6) + 28} textAnchor="middle" fontSize={11} className={INLAYS.includes(f) || f === 12 ? "fill-foreground font-semibold" : "fill-muted-foreground"}>{f}</text>
      ))}

      {heat && [1, 2, 3, 4, 5, 6].flatMap((s) => Array.from({ length: maxFret + 1 }, (_, f) => {
        const h = heat[posKey({ string: s, fret: f })];
        if (!h) return null;
        return (
          <g key={`${s}:${f}`}>
            <title>{h.title}</title>
            <rect x={cx(f) - Math.min(fw, OPEN) / 2 + 1.5} y={sy(s) - SG / 2 + 2} width={Math.min(fw, OPEN) - 3} height={SG - 4} rx={5} fill={h.fill} stroke={h.missed ? "#e03131" : "var(--card)"} strokeWidth={h.missed ? 2.5 : 1} />
            {h.text && <text x={cx(f)} y={sy(s) + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={600} fill={h.ink ?? "#fff"}>{h.text}</text>}
          </g>
        );
      }))}

      {markers.map((m, i) => {
        const x = cx(m.pos.fret), y = sy(m.pos.string);
        const fill = m.tone === "right" ? "#2f9e44" : m.tone === "wrong" ? "#e03131" : m.tone === "hint" ? "#5c7c5f" : "#fff";
        return (
          <g key={i} className={m.tone === "ask" ? "animate-in zoom-in-50 duration-200" : undefined} style={{ transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y} r={11} fill={fill} stroke={m.tone === "ask" ? "#141413" : "var(--card)"} strokeWidth={m.tone === "ask" ? 2.5 : 1.5} opacity={m.tone === "hint" ? 0.85 : 1} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={m.label && m.label.length > 2 ? 8.5 : 11} fontWeight={700} fill={m.tone === "ask" ? "#141413" : "#fff"}>{m.label ?? "?"}</text>
          </g>
        );
      })}

      {onTap && liveString !== undefined && Array.from({ length: maxFret + 1 }, (_, f) => (
        // the whole column is the target: only one string is live, so height is free
        <rect
          key={f}
          x={f === 0 ? 0 : nut + (f - 1) * fw}
          y={0}
          width={f === 0 ? nut : fw}
          height={H}
          fill="transparent"
          className="cursor-pointer"
          onPointerDown={(e) => { e.preventDefault(); onTap({ string: liveString, fret: f }); }}
        >
          <title>{`Fret ${f}`}</title>
        </rect>
      ))}
    </svg>
  );
}
