"use client";

import { useMemo, useSyncExternalStore } from "react";
import { EyeSlashIcon, GuitarIcon } from "@phosphor-icons/react";
import type { LickTab } from "@/lib/tabs";
import { boxFor, chordAt, estimateKey, fretOf, keyName, NOTE_NAMES, numeral, pentatonicRoot, pitchClass, role, transposeHarte, type Box, type Chord, type RoleKey } from "@/lib/theory";

// A remembered on/off setting in localStorage, read without a hydration mismatch (server renders the default).
function useStoredFlag(key: string, on: string): [boolean, (v: boolean) => void] {
  const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener(`local:${key}`, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(`local:${key}`, cb); }; };
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key) === on, () => false);
  const set = (v: boolean) => { localStorage.setItem(key, v ? on : ""); window.dispatchEvent(new Event(`local:${key}`)); };
  return [value, set];
}

export const ROLE_COLOR: Record<RoleKey, string> = {
  R: "#e4572e", "3": "#f2a541", "5": "#2a9d8f", "7": "#7b61ff", ext: "#4f86c6", out: "#a0a0aa",
};

export interface TheoryCol { t: number; notes: { s: number; f: number | null; raw: string }[]; chord: Chord | null }

/** Tab columns with the chord heard at each (shifted into the tab's fingering frame when a capo is used). */
export function useTheory(tab: LickTab) {
  return useMemo(() => {
    const capo = tab.capo ?? 0;
    // chords were detected at sounding pitch; the tab is in fingering frame (capo below it)
    const chords = (tab.chords ?? []).map((c) => ({ ...c, chord: transposeHarte(c.chord, -capo) }));
    const cols: TheoryCol[] = tab.events.filter((e) => e.notes?.length).map((e) => ({
      t: e.t,
      notes: e.notes!.map(([s, f]) => ({ s, f: fretOf(f), raw: String(f) })),
      chord: chordAt(chords, e.t),
    }));
    const played = cols.flatMap((c) => c.notes.filter((n) => n.f !== null).map((n) => ({ s: n.s, f: n.f! })));
    const root = pentatonicRoot(played, chords);
    const key = estimateKey(chords);
    const roleOf = (col: TheoryCol, s: number, f: number | null): RoleKey | null =>
      f === null || !col.chord ? null : role(pitchClass(s, f), col.chord).k;
    const numeralOf = (name: string | undefined) => (key && name ? numeral(name, key) : "");
    return { cols, root, capo, roleOf, key, keyLabel: key ? keyName(key) : "", numeralOf };
  }, [tab]);
}

export function currentIndex(cols: { t: number }[], time: number) {
  let i = -1;
  for (let k = 0; k < cols.length && cols[k].t <= time + 0.03; k++) i = k;
  return i;
}

/** Small fretboard window over the video's corner: chord now, scale + box, the box shape, the note being played. */
export function TheoryCorner({ tab, currentTime }: { tab: LickTab; currentTime: number }) {
  const { cols, root, capo, numeralOf, keyLabel } = useTheory(tab);
  const [hidden, setHidden] = useStoredFlag("lickbank.theoryCorner", "off");
  const i = Math.max(0, currentIndex(cols, currentTime));
  const col = cols[i];
  const box: Box | null = useMemo(() => {
    if (!cols.length) return null;
    const pts = (c: TheoryCol) => c.notes.filter((n) => n.f !== null).map((n) => ({ s: n.s, f: n.f! }));
    return boxFor(root, cols.slice(Math.max(0, i - 4), i + 5).flatMap(pts), pts(cols[i]));
  }, [cols, i, root]);

  const toggle = (off: boolean) => setHidden(off);
  if (!col) return null;
  if (hidden) {
    return (
      <button onClick={() => toggle(false)} className="absolute left-3 bottom-3 z-10 size-9 grid place-items-center rounded-full bg-black/55 text-white/80 backdrop-blur" aria-label="Show fretboard">
        <GuitarIcon className="size-5" />
      </button>
    );
  }

  const from = Math.max(0, (box ? box.lo : Math.min(...col.notes.map((n) => n.f ?? 0))) - 1), to = from + 6;
  const W = 220, H = 62, fx = (f: number) => 10 + ((f - from) / (to - from)) * (W - 20), sy = (s: number) => 6 + (s - 1) * ((H - 18) / 5);
  const cx = (f: number) => (f === 0 ? fx(0) - 6 : (fx(f - 1) + fx(f)) / 2);
  const ink = "rgba(255,255,255,.4)";
  const next = cols.slice(i + 1, i + 4);
  const nowKeys = new Set(col.notes.map((n) => `${n.s}:${n.f}`));

  return (
    <div className="absolute left-3 bottom-3 z-10 rounded-2xl bg-black/60 backdrop-blur-md px-3 pt-2 pb-1 text-white select-none">
      <div className="flex items-center gap-2 text-xs mb-1">
        <b className="text-sm">{col.chord?.name ?? "—"}</b>
        {col.chord && <span className="px-1.5 rounded bg-white/15 text-[11px] font-semibold" title={keyLabel ? `in ${keyLabel}` : undefined}>{numeralOf(col.chord.name)}</span>}
        <span className="opacity-80">{NOTE_NAMES[root]} minor pentatonic{box ? ` · box ${box.n}` : ""}{capo ? ` · capo ${capo}` : ""}</span>
        <span className="ml-auto flex gap-0.5 pl-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`size-4 grid place-items-center rounded-full text-[10px] font-semibold ${box?.n === n ? "bg-white text-black" : "bg-white/15"}`}>{n}</span>
          ))}
        </span>
        <button onClick={() => toggle(true)} className="opacity-60 hover:opacity-100" aria-label="Hide fretboard"><EyeSlashIcon className="size-4" /></button>
      </div>
      <svg width={W} height={H + 10} viewBox={`0 0 ${W} ${H + 10}`}>
        {box && [1, 2, 3, 4, 5, 6].map((s) => {
          const fr = box.shape[s].filter((f) => f >= from && f <= to);
          if (!fr.length) return null;
          return <rect key={`b${s}`} x={cx(fr[0]) - 8} y={sy(s) - 6} width={cx(fr[fr.length - 1]) - cx(fr[0]) + 16} height={12} rx={6} fill="rgba(255,255,255,.13)" />;
        })}
        {Array.from({ length: to - from + 1 }, (_, k) => from + k).map((f) => (
          <line key={`f${f}`} x1={fx(f)} x2={fx(f)} y1={sy(1)} y2={sy(6)} stroke={f === 0 ? "#fff" : ink} strokeWidth={f === 0 ? 3 : 1} />
        ))}
        {[1, 2, 3, 4, 5, 6].map((s) => <line key={`s${s}`} x1={fx(from)} x2={fx(to)} y1={sy(s)} y2={sy(s)} stroke={ink} strokeWidth={0.6 + s * 0.15} />)}
        {Array.from({ length: to - from }, (_, k) => from + k + 1).map((f) => (
          <text key={`n${f}`} x={cx(f)} y={H + 7} fontSize={10} textAnchor="middle" fill="rgba(255,255,255,.75)">{f}</text>
        ))}
        {box && [1, 2, 3, 4, 5, 6].flatMap((s) => box.shape[s].filter((f) => f >= from && f <= to).map((f) => (
          <circle key={`r${s}-${f}`} cx={cx(f)} cy={sy(s)} r={4.5} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={1.1} />
        )))}
        {next.flatMap((c, k) => c.notes.filter((n) => n.f !== null && n.f >= from && n.f <= to && !nowKeys.has(`${n.s}:${n.f}`)).map((n) => (
          <g key={`u${k}-${n.s}`} opacity={0.85 - k * 0.2}>
            <circle cx={cx(n.f!)} cy={sy(n.s)} r={6.5} fill="rgba(255,255,255,.25)" />
            <text x={cx(n.f!)} y={sy(n.s) + 3} fontSize={8} textAnchor="middle" fill="#fff">{k + 1}</text>
          </g>
        )))}
        {col.notes.filter((n) => n.f !== null && n.f >= from && n.f <= to).map((n) => {
          const r = col.chord ? role(pitchClass(n.s, n.f!), col.chord) : null;
          return (
            <g key={`c${n.s}`}>
              <circle cx={cx(n.f!)} cy={sy(n.s)} r={8.5} fill={r ? ROLE_COLOR[r.k] : "#fff"} />
              <text x={cx(n.f!)} y={sy(n.s) + 3.5} fontSize={9} fontWeight={700} textAnchor="middle" fill={r ? "#fff" : "#000"}>{r ? r.deg : n.raw}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
