"use client";

// The fretboard. Drawn quieter than the prototype: the lick's notes are thin
// rings, the step being played is the one solid dot, the chord under it is a
// soft band with small labelled dots, and the scale and key ladder only appear
// when switched on. Horizontal like tab, string 1 (high e) on top.

import { useEffect, useRef, useState } from "react";
import { type Lick, chordAt, keyAt } from "@/lib/lesson";
import {
  type Note,
  type ScaleId,
  ROLE,
  SHAPE_COLOR,
  bestShape,
  degreeOf,
  midiOf,
  mod12,
  nameOf,
  parseChord,
  scaleSteps,
  shapeInstances,
} from "@/lib/theory";

export interface Layers {
  shape: boolean;
  scale: ScaleId;
  ladder: boolean;
  labels: "deg" | "note" | "finger";
}

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];

/** Frets to show: the lick's span plus a fret either side, at least 7 wide. */
export function lickRange(l: Lick, full = false): [number, number] {
  if (full) return [0, 20];
  const fs = l.steps.flatMap((s) => s.n.map((n) => n[1]));
  let lo = Math.max(0, Math.min(...fs) - 1);
  let hi = Math.min(22, Math.max(...fs) + 1);
  while (hi - lo < 6) {
    if (lo > 0) lo--;
    if (hi - lo < 6 && hi < 22) hi++;
  }
  return [lo, hi];
}

export function Neck({
  lick,
  step,
  layers,
  full = false,
  height,
  onPick,
}: {
  lick: Lick;
  step: number;
  layers: Layers;
  full?: boolean;
  /** Fixed height in px; without it the neck fills its container's height. */
  height?: number;
  onPick?: (step: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [[W, boxH], setSize] = useState([0, 0]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  const H = height ?? Math.max(160, boxH);
  const S = lick.steps[step];
  const key = keyAt(lick, step);
  const [lo, hi] = lickRange(lick, full);
  const n = hi - lo + 1;
  const ml = lo === 0 ? 4 : 10, mr = 10, mt = 38, mb = 28;
  const w = W ? (W - ml - mr) / n : 40;
  const gap = (H - mt - mb) / 5;
  const X = (f: number) => ml + (f - lo + 0.5) * w;
  const Y = (s: number) => mt + (s - 1) * gap;
  const r = Math.min(w * 0.4, gap * 0.46, 18);
  const fs = (k: number) => Math.max(12, Math.round(r * k));
  const left = lo === 0 ? X(0) + w / 2 : X(lo) - w / 2;
  const right = X(hi) + w / 2;
  const inView = ([, f]: Note) => f >= lo && f <= hi;
  const label = (m: number) => (layers.labels === "note" ? nameOf(m) : degreeOf(m, key));
  const at = new Set<string>(); // positions already drawn with a label

  const [, chordName, roman] = chordAt(lick, step);
  let shape = null as ReturnType<typeof bestShape>;
  try {
    shape = layers.shape ? bestShape(S.n, parseChord(chordName)) : null;
  } catch {
    shape = null;
  }
  const shapeCol = shape ? SHAPE_COLOR[shape.letter] : "#888";

  const out: React.ReactNode[] = [];

  // Key ladder: every CAGED shape of the tonic chord, as faint bands.
  if (layers.ladder) {
    shapeInstances(key.tonic, key.minor)
      .filter((t) => t.hi >= lo && t.lo <= hi)
      .forEach((t, i) => {
        const a = Math.max(t.lo, lo), b = Math.min(t.hi, hi);
        const c = SHAPE_COLOR[t.letter];
        out.push(
          <g key={`ladder${i}`}>
            <rect x={X(a) - w / 2 + 2} y={mt - 14} width={(b - a + 1) * w - 4} height={H - mt - mb + 28} rx={8} fill={c} opacity={0.1} />
            <text x={X(a) - w / 2 + 8} y={H - mb + 4} fontSize={12} fontWeight={700} fill={c} opacity={0.9}>
              {t.letter}
            </text>
          </g>,
        );
      });
  }

  // The current chord's shape: a soft band behind everything.
  if (shape && shape.hi >= lo && shape.lo <= hi) {
    const a = Math.max(shape.lo, lo), b = Math.min(shape.hi, hi);
    out.push(
      <rect key="shapeband" x={X(a) - w / 2 + 1} y={mt - 14} width={(b - a + 1) * w - 2} height={H - mt - mb + 28} rx={10} fill={shapeCol} fillOpacity={0.16} stroke={shapeCol} strokeOpacity={0.7} strokeWidth={2} />,
    );
  }

  // Wood, frets, inlays, strings.
  const board = (
    <g key="board">
      <rect x={left} y={mt - 14} width={right - left} height={H - mt - mb + 28} fill="var(--board)" opacity={0.92} />
      {Array.from({ length: n + 1 }, (_, i) => lo - 1 + i)
        .filter((f) => f >= 0)
        .map((f) => {
          const x = X(f) + w / 2;
          return x < left - 1 ? null : (
            <line key={`f${f}`} x1={x} x2={x} y1={mt - 14} y2={H - mb + 14} stroke={f === 0 ? "#efe6d6" : "#8d857b"} strokeWidth={f === 0 ? 6 : 2} />
          );
        })}
      {INLAYS.filter((f) => f >= lo && f <= hi && f > 0).map((f) => (
        <circle key={`i${f}`} cx={X(f)} cy={(Y(3) + Y(4)) / 2} r={5} fill="#e9dcc6" opacity={0.28} />
      ))}
      {12 >= lo && 12 <= hi && (
        <>
          <circle cx={X(12)} cy={(Y(2) + Y(3)) / 2} r={5} fill="#e9dcc6" opacity={0.28} />
          <circle cx={X(12)} cy={(Y(4) + Y(5)) / 2} r={5} fill="#e9dcc6" opacity={0.28} />
        </>
      )}
      {[1, 2, 3, 4, 5, 6].map((s) => (
        <line key={`s${s}`} x1={lo === 0 ? ml : left} x2={right} y1={Y(s)} y2={Y(s)} stroke="#d8cbb6" strokeWidth={0.7 + s * 0.35} />
      ))}
    </g>
  );
  // The wood goes underneath; the bands above sit on it at low opacity.
  out.unshift(board);

  // Fret numbers along the bottom.
  for (let f = Math.max(lo, 1); f <= hi; f++) {
    if (f === lo || INLAYS.includes(f) || f === 12) {
      out.push(
        <text key={`fn${f}`} x={X(f)} y={H - 6} textAnchor="middle" fontSize={12} fontWeight={600} className="fill-muted-foreground">
          {f}
        </text>,
      );
    }
  }

  // Scale overlay.
  const sc = scaleSteps(layers.scale, key);
  const tonicTones = key.minor ? [0, 3, 7] : [0, 4, 7];
  if (sc.length) {
    for (let s = 1; s <= 6; s++)
      for (let f = lo; f <= hi; f++) {
        const m = midiOf([s, f]);
        const d = mod12(m - key.tonic);
        if (!sc.includes(d)) continue;
        const root = d === 0, ct = tonicTones.includes(d);
        out.push(
          <g key={`sc${s}-${f}`}>
            <circle cx={X(f)} cy={Y(s)} r={r * 0.6} fill={root ? "#fff4e3" : ct ? "#8fe0d2" : "transparent"} stroke={root ? "#ffb48c" : ct ? "none" : "#e9dcc6"} strokeWidth={root ? 2.5 : 1.4} opacity={root || ct ? 0.85 : 0.6} />
            <text x={X(f)} y={Y(s)} dy=".35em" textAnchor="middle" fontSize={12} fontWeight={700} fill={root || ct ? "#1a120c" : "#e9dcc6"} opacity={0.9}>
              {label(m)}
            </text>
          </g>,
        );
        at.add(`${s}-${f}`);
      }
  }

  // Chord shape: thin connecting line and small role dots.
  if (shape) {
    const pts = shape.notes.filter(inView).sort((a, b) => b[0] - a[0]);
    if (pts.length > 1) {
      out.push(
        <path key="shapeline" d={pts.map(([s, f], j) => `${j ? "L" : "M"}${X(f)} ${Y(s)}`).join(" ")} fill="none" stroke={shapeCol} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} />,
      );
    }
    pts.forEach(([s, f]) => {
      const role = ROLE[mod12(midiOf([s, f]) - shape!.root)] ?? "";
      out.push(
        <g key={`sh${s}-${f}`}>
          <circle cx={X(f)} cy={Y(s)} r={r * 0.66} fill={shapeCol} stroke={role === "R" ? "#fff" : "#1a120c"} strokeWidth={role === "R" ? 2.5 : 1} />
          <text x={X(f)} y={Y(s)} dy=".35em" textAnchor="middle" fontSize={fs(0.62)} fontWeight={800} fill="#111">
            {role}
          </text>
        </g>,
      );
      at.add(`${s}-${f}`);
    });
  }

  // Every note of the lick, as a ring. Tap one to jump to it.
  const seen = new Set<string>();
  const finger = (si: number, j: number, m: number) => {
    const x = layers.labels === "finger" ? lick.fingers?.[si]?.[j] : undefined;
    return x === undefined ? label(m) : String(x);
  };
  lick.steps.forEach((st, si) =>
    st.n.forEach(([s, f], j) => {
      const id = `${s}-${f}`;
      if (seen.has(id) || !inView([s, f])) return;
      seen.add(id);
      const showLabel = !at.has(id);
      out.push(
        <g key={`gh${id}`} onClick={onPick ? () => onPick(si) : undefined} style={onPick ? { cursor: "pointer" } : undefined}>
          <circle cx={X(f)} cy={Y(s)} r={r * 0.86} fill={showLabel ? "var(--board)" : "transparent"} stroke="var(--sunset)" strokeWidth={2.2} />
          {showLabel && (
            <text x={X(f)} y={Y(s)} dy=".35em" textAnchor="middle" fontSize={fs(0.64)} fontWeight={700} fill="#f4dccb">
              {finger(si, j, midiOf([s, f]))}
            </text>
          )}
        </g>,
      );
    }),
  );

  // The step being played.
  S.n.forEach(([s, f], j) => {
    if (!inView([s, f])) return;
    const m = midiOf([s, f]);
    out.push(
      <g key={`cur${s}`}>
        <circle className="neck-dot" cx={X(f)} cy={Y(s)} r={r} fill="var(--sunset)" stroke="#fff" strokeWidth={2} />
        <text x={X(f)} y={Y(s)} dy=".35em" textAnchor="middle" fontSize={fs(0.74)} fontWeight={800} fill="#1d1208">
          {finger(step, j, m)}
        </text>
        {S.b ? (
          <text x={X(f)} y={Y(s) - r - 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffd2b8">
            ↑{layers.labels !== "deg" ? nameOf(m + S.b) : degreeOf(m + S.b, key)}
            {S.r ? " ↓" : ""}
          </text>
        ) : null}
      </g>,
    );
  });

  // Chord tag above the shape.
  if (shape) {
    const a = Math.max(shape.lo, lo), b = Math.min(shape.hi, hi);
    const text = `${chordName} (${roman}) · ${shape.letter}-shape`;
    const pw = text.length * 7.2 + 22;
    const cx = Math.min(Math.max((X(a) + X(b)) / 2, pw / 2 + 2), W - pw / 2 - 2);
    out.push(
      <g key="tag">
        <rect x={cx - pw / 2} y={2} width={pw} height={24} rx={12} fill={shapeCol} />
        <text x={cx} y={19} textAnchor="middle" fontSize={13} fontWeight={800} fill="#111">
          {text}
        </text>
      </g>,
    );
  }

  return (
    <div ref={ref} className="w-full h-full select-none" style={height ? { height } : undefined}>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label={`Fretboard, step ${step + 1} of ${lick.steps.length}`}>
          {out}
        </svg>
      )}
    </div>
  );
}
