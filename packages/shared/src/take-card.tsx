"use client";

// What a take sounded like: a sentence, four numbers, and one dot per note.

import { TIGHT_MS, type PlayedNote, type TakeResult } from "./timing";

export const heardEnough = (r: TakeResult) => r.played >= r.asked / 4 && r.played > 0;

const NOTE = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

function verdict(r: TakeResult): string {
  if (!heardEnough(r)) return "I couldn't hear enough notes. Move closer to the microphone or turn up.";
  const missed = r.asked - r.played;
  if (missed > 0.15 * r.asked) return `${missed} notes didn't come through. Pick a little harder, or slow down.`;
  if (r.wrong > 0.1 * r.asked) return `Your timing holds, but ${r.wrong} notes were different from the ones asked for.`;
  if (r.absolute && Math.abs(r.meanMs) > 15 && r.spreadMs <= 25) return r.meanMs < 0 ? "Even, but ahead of the click. Relax into it." : "Even, but behind the click. Lean forward a little.";
  if (r.onTime < 0.6 * r.asked || r.spreadMs > 25) return "The gaps between your notes vary. Slower and even beats fast.";
  return "Steady and in the pocket.";
}

/** `barEvery`: notes per bar, when every bar has the same number. */
export function TakeCard({ r, names, barEvery }: { r: TakeResult; names: string[] | null; barEvery?: number }) {
  return (
    <>
      <p className="text-2xl font-semibold leading-snug text-balance">{verdict(r)}</p>
      {heardEnough(r) && (
        <>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="On time" value={`${Math.round((100 * r.onTime) / r.asked)}%`} />
            <Stat label="Average" value={!r.absolute ? "–" : r.meanMs === 0 ? "On the click" : `${Math.abs(r.meanMs)} ms ${r.meanMs < 0 ? "early" : "late"}`} />
            <Stat label="Unevenness" value={`±${r.spreadMs} ms`} />
            <Stat label="Missed or wrong" value={String(r.asked - r.played + r.wrong)} />
          </dl>
          <Strip notes={r.notes} barEvery={barEvery} names={names} />
          {!r.absolute && <p className="text-sm text-muted-foreground">I didn&apos;t hear the click, so early and late are compared with your own average. Use the speaker to measure against the click.</p>}
        </>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** One dot per note: above the line = early, below = late. The band is "on time". */
function Strip({ notes, barEvery, names }: { notes: PlayedNote[]; barEvery?: number; names: string[] | null }) {
  const gap = notes.length > 48 ? 14 : 20, W = Math.max(300, notes.length * gap + 72), H = 150, mid = 70, y = (ms: number) => mid + (Math.max(-90, Math.min(90, ms)) / 90) * 58;
  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <svg width={W} height={H} role="img" aria-label="Every note, early above the line and late below">
          <rect x={0} width={W} y={y(-TIGHT_MS)} height={y(TIGHT_MS) - y(-TIGHT_MS)} fill="var(--ok, #157f45)" opacity={0.12} />
          <line x1={0} x2={W} y1={mid} y2={mid} stroke="var(--border)" />
          <text x={8} y={18} fontSize={13} className="fill-muted-foreground">Early</text>
          <text x={8} y={132} fontSize={13} className="fill-muted-foreground">Late</text>
          {notes.map((n, i) => {
            const x = 60 + i * gap, bar = !!barEvery && i % barEvery === 0;
            const what = names?.[i] ? ` ${names[i]}` : "";
            return (
              <g key={i}>
                {bar && <line x1={x - gap / 2} x2={x - gap / 2} y1={8} y2={H - 8} stroke="var(--border)" />}
                {n.ms === null ? (
                  <text x={x} y={mid + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--miss, #c8371d)"><title>{`Note ${i + 1}${what}: not heard`}</title>–</text>
                ) : (
                  <circle cx={x} cy={y(n.ms)} r={5.5} fill={Math.abs(n.ms) <= TIGHT_MS ? "var(--ok, #157f45)" : "#de6c3c"} stroke={n.right ? "none" : "var(--miss, #c8371d)"} strokeWidth={3}>
                    <title>{`Note ${i + 1}${what}: ${Math.abs(n.ms)} ms ${n.ms < 0 ? "early" : "late"}${n.right || n.midi === null ? "" : `, heard ${NOTE[n.midi % 12]}`}`}</title>
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-sm text-muted-foreground mt-2">Green: on time. Orange: early or late. A dash wasn&apos;t heard{names ? "; a red ring was another note" : ""}.</p>
    </div>
  );
}
