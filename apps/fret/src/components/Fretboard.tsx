"use client";

import { posKey, type Position } from "@/lib/fretboard";
import { looksOf } from "@/lib/notes";

/**
 * ask: the question ("?"). right / wrong: an answer, rung green or red.
 * hint: a landmark note (nut or inlay fret). root: the interval's root. note: a plain note.
 * pc colours the marker by note; leave it off where the colour would give the answer away.
 */
export interface Marker { pos: Position; label?: string; tone: "ask" | "right" | "wrong" | "hint" | "root" | "note"; pc?: number }
/** small: a position that isn't being practised, drawn as a dot rather than a cell. */
export interface HeatCell { fill: string; text?: string; ink?: string; title: string; missed?: boolean; small?: boolean }

const INLAYS = [3, 5, 7, 9, 15];

// Coordinates are worked out along the neck (u: label, open strings, frets)
// and across it (v: strings), then mapped: horizontal draws u → x like tab,
// string 1 on top; vertical would draw u → y.
interface Geo { vertical: boolean; label: number; open: number; fret: number; end: number; sg: number; v0: number; fretLabelV: number; acrossLen: number; r: number; font: number; heatFont: number }
const HORIZONTAL: Geo = { vertical: false, label: 16, open: 30, fret: 346 / 12, end: 8, sg: 26, v0: 14, fretLabelV: 14 + 5 * 26 + 28, acrossLen: 14 + 5 * 26 + 34, r: 11, font: 11, heatFont: 9.5 };
// phones: the same neck with the strings further apart, so the markers are bigger to read and tap
// and the text larger: a phone draws this 400-wide neck at about 370px, and nothing should end up under ~12px
const PHONE: Geo = { ...HORIZONTAL, sg: 44, fretLabelV: 14 + 5 * 44 + 28, acrossLen: 14 + 5 * 44 + 34, r: 12.5, font: 13.5, heatFont: 12.5 };

/**
 * The neck. Strings are labelled by number, not letter: a letter beside the
 * open string would give away frets 0 and 12. The same drawing serves the
 * drill (a "?" marker), find-the-fret taps (one string live, the whole fret
 * is the target), intervals and the heatmap. Always
 * horizontal, like tab; phones get the strings further apart.
 */
export function Fretboard(props: {
  maxFret?: number;
  markers?: Marker[];
  liveString?: number; // find mode: only this string is tappable, the others dim
  focusString?: number; // the question's string: glows, so it's obvious which string the note is on
  onTap?: (p: Position) => void;
  heat?: Record<string, HeatCell>;
  box?: number; // intervals: shade the four-fret position starting at this fret
  ariaLabel: string;
}) {
  const size = "w-full h-auto";
  return (
    <>
      <Neck {...props} g={PHONE} className={`sm:hidden ${size}`} />
      <Neck {...props} g={HORIZONTAL} className={`hidden sm:block ${size}`} />
    </>
  );
}

function Neck({ maxFret = 12, markers = [], liveString, focusString, onTap, heat, box, ariaLabel, g, className }: Parameters<typeof Fretboard>[0] & { g: Geo; className: string }) {
  const nut = g.label + g.open;
  const alongLen = nut + maxFret * g.fret + g.end;
  const along = (f: number) => (f === 0 ? g.label + g.open / 2 : nut + (f - 0.5) * g.fret); // centre of a fret
  const across = (s: number) => g.v0 + (g.vertical ? 6 - s : s - 1) * g.sg;
  const vFirst = g.v0, vLast = g.v0 + 5 * g.sg;
  // map neck coordinates to the screen
  const xy = (u: number, v: number) => (g.vertical ? { x: v, y: u } : { x: u, y: v });
  const rectAt = (u: number, v: number, du: number, dv: number) => (g.vertical ? { x: v, y: u, width: dv, height: du } : { x: u, y: v, width: du, height: dv });
  const line = (u1: number, v1: number, u2: number, v2: number) => { const a = xy(u1, v1), b = xy(u2, v2); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }; };
  const [W, H] = g.vertical ? [g.acrossLen, alongLen] : [alongLen, g.acrossLen];
  const dim = (s: number) => liveString !== undefined && s !== liveString;
  const dot = (u: number, v: number) => { const p = xy(u, v); return <circle cx={p.x} cy={p.y} r={g.vertical ? 5 : 4} className="fill-[#d8cbb8]/70" />; };
  const cellU = Math.min(g.fret, g.open) - 3, cellV = g.sg - 4;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`${className} overflow-visible select-none touch-manipulation`} role="img" aria-label={ariaLabel}>
      <rect {...rectAt(nut, vFirst - 10, alongLen - nut - g.end, vLast - vFirst + 20)} rx={5} className="fill-[#3a2a1e] dark:fill-[#2a1f17]" />
      {box !== undefined && (() => {
        // the position: from the nut (open strings included) or the fret wire before `box`, to the wire after box + 3
        const u0 = box === 0 ? g.label + 2 : nut + (box - 1) * g.fret, u1 = nut + Math.min(maxFret, box + 3) * g.fret;
        return <rect {...rectAt(u0, vFirst - 13, u1 - u0, vLast - vFirst + 26)} rx={7} fill="#8e4ec6" fillOpacity={0.28} stroke="#b98ae6" strokeWidth={2} />;
      })()}
      {/* the heatmap's cells cover the inlays, and the dots would poke out between them */}
      {!heat && INLAYS.filter((f) => f <= maxFret).map((f) => <g key={f}>{dot(along(f), (across(3) + across(4)) / 2)}</g>)}
      {!heat && maxFret >= 12 && [2, 4].map((s) => <g key={s}>{dot(along(12), (across(s) + across(s + 1)) / 2)}</g>)}
      {Array.from({ length: maxFret }, (_, i) => i + 1).map((f) => (
        <line key={f} {...line(nut + f * g.fret, vFirst - 10, nut + f * g.fret, vLast + 10)} className="stroke-[#a99a86]" strokeWidth={1.4} />
      ))}
      <rect {...rectAt(nut - 4, vFirst - 10, 5, vLast - vFirst + 20)} className="fill-[#efe6d6]" />
      {focusString !== undefined && <rect {...rectAt(nut, across(focusString) - g.sg * 0.32, alongLen - g.end - nut, g.sg * 0.64)} rx={g.sg * 0.32} fill="#ffd21f" fillOpacity={0.28} />}
      {[1, 2, 3, 4, 5, 6].map((s) => {
        const t = xy(g.label / 2, across(s));
        const focus = s === focusString;
        return (
          <g key={s} opacity={dim(s) ? 0.3 : 1}>
            <line {...line(nut, across(s), alongLen - g.end, across(s))} stroke={focus ? "#ffd21f" : undefined} className={focus ? undefined : "stroke-[#e9e1d3]"} strokeWidth={(0.8 + (s - 1) * 0.35) * (focus ? 2 : 1)} />
            {focus && <circle cx={t.x} cy={t.y} r={g.font * 0.8} fill="#ffd21f" />}
            <text x={t.x} y={t.y + 4} textAnchor="middle" fontSize={g.font - 1} className={focus ? "fill-[#3a2f00] font-bold" : "fill-muted-foreground font-semibold"}>{s}</text>
          </g>
        );
      })}
      {Array.from({ length: maxFret }, (_, i) => i + 1).map((f) => {
        const t = xy(along(f), g.fretLabelV);
        return <text key={f} x={t.x} y={t.y + 4} textAnchor="middle" fontSize={g.font - 1} className={INLAYS.includes(f) || f === 12 ? "fill-foreground font-semibold" : "fill-muted-foreground"}>{f}</text>;
      })}

      {heat && [1, 2, 3, 4, 5, 6].flatMap((s) => Array.from({ length: maxFret + 1 }, (_, f) => {
        const h = heat[posKey({ string: s, fret: f })];
        if (!h) return null;
        const c = xy(along(f), across(s));
        if (h.small) return <g key={`${s}:${f}`}><title>{h.title}</title><rect {...rectAt(along(f) - cellU / 2, across(s) - cellV / 2, cellU, cellV)} fill="transparent" /><circle cx={c.x} cy={c.y} r={3} fill={h.fill} /></g>;
        return (
          <g key={`${s}:${f}`}>
            <title>{h.title}</title>
            <rect {...rectAt(along(f) - cellU / 2, across(s) - cellV / 2, cellU, cellV)} rx={5} fill={h.fill} stroke={h.missed ? "#e03131" : "var(--card)"} strokeWidth={h.missed ? 2.5 : 1} />
            {h.text && <text x={c.x} y={c.y + 3.5} textAnchor="middle" fontSize={g.heatFont} fontWeight={600} fill={h.ink ?? "#fff"}>{h.text}</text>}
          </g>
        );
      }))}

      {markers.map((m, i) => {
        const { x, y } = xy(along(m.pos.fret), across(m.pos.string));
        const looks = m.pc === undefined ? null : looksOf(m.pc);
        const ask = m.tone === "ask", r = g.r;
        const ring = m.tone === "right" ? "#2f9e44" : m.tone === "wrong" ? "#e03131" : ask ? "#141413" : "var(--card)";
        const flat = m.tone === "wrong" && !looks ? "#e03131" : ask ? "#fff" : looks ? looks[0].color : "#5c7c5f";
        const ink = ask ? "#141413" : looks?.length === 1 ? looks[0].ink : "#fff";
        const label = m.label ?? "?";
        return (
          <g key={i} className={ask || m.tone === "root" ? "animate-in zoom-in-50 duration-200" : undefined} style={{ transformOrigin: `${x}px ${y}px` }}>
            {m.tone === "right" || m.tone === "wrong" ? <circle cx={x} cy={y} r={r + 3.5} fill="none" stroke={ring} strokeWidth={3} /> : null}
            <circle cx={x} cy={y} r={r} fill={flat} stroke={m.tone === "right" || m.tone === "wrong" ? "var(--card)" : ring} strokeWidth={ask ? 2.5 : 1.5} />
            {/* a sharp/flat: the upper neighbour's colour on the right half */}
            {looks?.length === 2 && <path d={`M ${x} ${y - r} A ${r} ${r} 0 0 1 ${x} ${y + r} Z`} fill={looks[1].color} />}
            {m.tone === "root" && <circle cx={x} cy={y} r={r - 3} fill="none" stroke="#fff" strokeWidth={1.5} strokeDasharray="3 2" />}
            <text x={x} y={y + (label.length > 2 ? 3 : 4.5)} textAnchor="middle" fontSize={label.length > 2 ? g.font - 3.5 : g.font} fontWeight={700} fill={ink} style={looks?.length === 2 ? { paintOrder: "stroke", stroke: "#0006", strokeWidth: 2 } : undefined}>{label}</text>
          </g>
        );
      })}

      {onTap && liveString !== undefined && Array.from({ length: maxFret + 1 }, (_, f) => (
        // the whole fret is the target: only one string is live, so the other direction is free
        <rect
          key={f}
          {...rectAt(f === 0 ? 0 : nut + (f - 1) * g.fret, 0, f === 0 ? nut : g.fret, g.acrossLen)}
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
