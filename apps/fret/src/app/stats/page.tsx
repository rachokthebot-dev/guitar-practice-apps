import Link from "next/link";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Fretboard, type HeatCell } from "@/components/Fretboard";
import { ResetHeatmap } from "@/components/ResetHeatmap";
import { NoteChip } from "@/components/Trainer";
import { INTERVALS, intervalKey } from "@/lib/intervals";
import { loadStats, type SessionSummary } from "@/lib/stats";
import { isNatural, nameAt, pcAt, type Position } from "@/lib/fretboard";
import { statOf, TARGET_MS } from "@/lib/picker";

export const dynamic = "force-dynamic";

// One hue, stronger as the typical answer gets slower. The colours are theme tokens (globals.css):
// stronger is darker on a light page and brighter on a dark one.
const RAMP = [
  { max: 1000, fill: "var(--heat-1)", ink: "var(--heat-1-ink)", label: "under 1 s" },
  { max: 2000, fill: "var(--heat-2)", ink: "var(--heat-2-ink)", label: "1–2 s" },
  { max: 3000, fill: "var(--heat-3)", ink: "var(--heat-3-ink)", label: "2–3 s" },
  { max: Infinity, fill: "var(--heat-4)", ink: "var(--heat-4-ink)", label: "over 3 s" },
];
// opaque, so the dark wood behind an unasked cell does not read as "slow"
const UNSEEN = "color-mix(in oklab, var(--muted-foreground) 18%, var(--card))";
// a position that isn't being practised: a faint dot on the bare neck
const OFF = "rgb(216 203 184 / 0.45)";
const TREND_MODES = ["name", "find", "mic", "interval"];
const fmt = (ms: number) => (ms / 1000).toFixed(1);
const MODE_LABEL: Record<string, string> = { name: "Name it", find: "Find it", mic: "Play it", interval: "Intervals" };

export default async function StatsPage() {
  const { history, sessions, total, resetAt } = await loadStats();
  const heat: Record<string, HeatCell> = {};
  const rows: { pos: Position; n: number; acc: number; med: number | null; mastered: boolean }[] = [];
  const all: Position[] = [];
  for (let string = 1; string <= 6; string++) for (let fret = 0; fret <= 12; fret++) all.push({ string, fret });
  // sharps and flats join the map and the mastered count once one has been asked;
  // until then they aren't being practised, which is not the same as unfinished
  const sharps = all.some((p) => !isNatural(pcAt(p)) && history[`${p.string}:${p.fret}`]?.length);
  const inScope = all.filter((p) => sharps || isNatural(pcAt(p))).length;
  for (const pos of all) {
    const { string, fret } = pos, k = `${string}:${fret}`, st = statOf(history[k]);
    if (!st.n) {
      const where = `String ${string}, fret ${fret} (${nameAt(pos)})`;
      heat[k] = sharps || isNatural(pcAt(pos)) ? { fill: UNSEEN, title: `${where}: not asked yet` } : { fill: OFF, small: true, title: `${where}: not practised (sharps and flats are off)` };
      continue;
    }
    rows.push({ pos, n: st.n, acc: st.accuracy, med: st.medianMs, mastered: st.mastered });
    const band = st.medianMs === null ? RAMP[3] : RAMP.find((b) => st.medianMs! <= b.max)!;
    heat[k] = {
      fill: band.fill,
      ink: band.ink,
      missed: st.accuracy < 1,
      text: st.medianMs === null ? "✕" : fmt(st.medianMs),
      title: `String ${string}, fret ${fret} (${nameAt(pos)}): ${st.medianMs === null ? "no right answers yet" : `typical ${fmt(st.medianMs)} s`}, ${Math.round(st.accuracy * 100)}% right of the last ${st.n}`,
    };
  }
  const missed = rows.filter((r) => r.acc < 1);
  const mastered = rows.filter((r) => r.mastered).length;
  const meds = rows.map((r) => r.med).filter((m): m is number => m !== null).sort((a, b) => a - b);
  const typical = meds.length ? meds[meds.length >> 1] : null;
  const intervals = INTERVALS.map((iv) => ({ iv, st: statOf(history[intervalKey(iv.semis)]) }));
  const worst = [...rows].sort((a, b) => (a.acc - b.acc) || ((b.med ?? 1e9) - (a.med ?? 1e9))).slice(0, 8);
  // per mode, the last 20 sessions with a typical time, oldest first; one session is not a trend
  const trends = TREND_MODES.map((m) => ({ m, runs: sessions.filter((x) => x.mode === m && x.medianMs !== null).slice(0, 20).reverse() })).filter((t) => t.runs.length > 1);

  return (
    <Shell>
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <section>
          <header className="flex items-center gap-1 -ml-1">
            <span className="lg:hidden"><SidebarMenuButton /></span>
            <h1 className="text-xl font-semibold tracking-tight">Heatmap</h1>
          </header>
          <p className="text-muted-foreground mt-1">Your typical time on each position, from your last 8 answers there across all sessions and modes. The stronger the colour, the more practice it needs.</p>
        </section>

        <section>
          <div className="grid grid-cols-3 gap-3">
            <Tile label="Typical time" value={typical === null ? "—" : `${fmt(typical)} s`} good={typical !== null && typical <= TARGET_MS} />
            <Tile label="Mastered" value={`${mastered}/${inScope}`} />
            <Tile label="Answers" value={String(total)} />
          </div>
          <p className="text-xs text-muted-foreground mt-2">Mastered: your last three answers on a position were right and your typical time there is under 1 s.{!sharps && ` Counted over the ${inScope} natural notes until you practise sharps and flats.`}</p>
        </section>

        <section className="p-3 sm:p-5 rounded-[28px] sheet">
          <Fretboard maxFret={12} heat={heat} ariaLabel="Heatmap of typical answer time per string and fret; the table below lists the slowest positions" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-muted-foreground">
            {RAMP.map((b) => <span key={b.label} className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: b.fill }} />{b.label}</span>)}
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: UNSEEN }} />not asked yet</span>
            {!sharps && <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded grid place-items-center bg-[#3a2a1e] dark:bg-[#2a1f17]"><span className="size-1.5 rounded-full" style={{ background: OFF }} /></span>sharps and flats, not practised</span>}
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded border-2 border-[#e03131]" />missed recently</span>
            <span className="inline-flex items-center gap-1.5">✕ no right answer yet</span>
          </div>
          {missed.length > 0 && <p className="text-xs text-muted-foreground mt-2">{missed.length} position{missed.length === 1 ? "" : "s"} missed at least once recently.</p>}
          <div className="mt-4"><ResetHeatmap resetAt={resetAt} /></div>
        </section>

        {intervals.some((x) => x.st.n) && (
          <section className="p-5 rounded-[28px] sheet">
            <h2 className="font-semibold">Intervals</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Typical time and how many of your last answers were right, per interval.</p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-3">
              {intervals.map(({ iv, st }) => {
                const band = st.medianMs === null ? null : RAMP.find((b) => st.medianMs! <= b.max)!;
                return (
                  <div key={iv.semis} title={`${iv.name} · ${iv.song}`} className={`rounded-2xl p-2 text-center ${st.n && st.accuracy < 1 ? "ring-2 ring-[#e03131]" : ""}`} style={{ background: st.n ? (band?.fill ?? RAMP[3].fill) : UNSEEN, color: band?.ink ?? (st.n ? RAMP[3].ink : undefined) }}>
                    <div className="font-bold">{iv.short}</div>
                    <div className="text-[11px] tabular-nums opacity-90">{!st.n ? "—" : st.medianMs === null ? "✕" : `${fmt(st.medianMs)} s`}</div>
                    {st.n > 0 && <div className="text-[10px] tabular-nums opacity-80">{Math.round(st.accuracy * 100)}%</div>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {worst.length > 0 && (
          <section className="p-5 rounded-[28px] sheet">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">Slowest and most missed</h2>
              <Link href="/?preset=weak" className="press h-10 px-4 rounded-full bg-foreground text-background text-sm font-semibold grid place-items-center shrink-0">Review weak spots</Link>
            </div>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Position</th><th className="font-medium">Note</th><th className="font-medium text-right">Right</th><th className="font-medium text-right">Typical</th></tr></thead>
              <tbody>
                {worst.map((r) => (
                  <tr key={`${r.pos.string}:${r.pos.fret}`} className="border-t border-border/60">
                    <td className="py-1.5">String {r.pos.string}, fret {r.pos.fret}</td>
                    <td><NoteChip pc={pcAt(r.pos)} className="text-xs" /></td>
                    <td className={`text-right tabular-nums ${r.acc < 1 ? "text-red-500" : ""}`}>{Math.round(r.acc * 100)}%</td>
                    <td className="text-right tabular-nums">{r.med === null ? "—" : `${fmt(r.med)} s`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {trends.length > 0 && (
          <section className="viz p-5 rounded-[28px] sheet">
            <h2 className="font-semibold">Trend</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Typical time per session, oldest on the left, each mode on its own scale. The dashed line is the 1 s target.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-4 mt-3">
              {trends.map((t) => <Trend key={t.m} label={MODE_LABEL[t.m]} runs={t.runs} />)}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-3">Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-muted-foreground">No sessions yet. <Link href="/" className="text-primary font-semibold">Start one →</Link></p>
          ) : (
            // one card of rows; the latest few show, the rest fold away (a long list is a lot of scrolling on a phone)
            <div className="sheet rounded-[20px] px-4">
              <ul className="divide-y divide-border">{sessions.slice(0, 6).map((x) => <SessionRow key={x.id} x={x} />)}</ul>
              {sessions.length > 6 && (
                <details className="group border-t border-border">
                  <summary className="py-3 text-sm font-semibold cursor-pointer list-none text-center text-muted-foreground group-open:hidden">Show all {Math.min(sessions.length, 50)} sessions</summary>
                  <ul className="divide-y divide-border">{sessions.slice(6, 50).map((x) => <SessionRow key={x.id} x={x} />)}</ul>
                </details>
              )}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}

/** One mode's typical time, session by session: is it coming down? */
function Trend({ label, runs }: { label: string; runs: SessionSummary[] }) {
  const W = 160, H = 56, pad = 6, last = runs.length - 1;
  const ms = runs.map((r) => r.medianMs!);
  const top = Math.max(...ms, TARGET_MS * 1.2);
  const x = (i: number) => pad + (i / last) * (W - 2 * pad), y = (v: number) => H - pad - (v / top) * (H - 2 * pad);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{label}</h3>
        <span className="text-sm font-semibold tabular-nums">{fmt(ms[last])} s</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-1 overflow-visible" role="img" aria-label={`${label}: typical time went from ${fmt(ms[0])} s to ${fmt(ms[last])} s over ${runs.length} sessions`}>
        <line x1={0} x2={W} y1={y(TARGET_MS)} y2={y(TARGET_MS)} stroke="var(--viz-text-2)" strokeOpacity={0.6} strokeWidth={1} strokeDasharray="3 3" />
        <polyline points={ms.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="var(--viz-series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(last)} cy={y(ms[last])} r={4} fill="var(--viz-series-1)" stroke="var(--viz-surface)" strokeWidth={2} />
        {runs.map((r, i) => (
          <circle key={r.id} cx={x(i)} cy={y(ms[i])} r={7} fill="transparent">
            <title>{`${new Date(r.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${fmt(ms[i])} s, ${r.right}/${r.n} right`}</title>
          </circle>
        ))}
      </svg>
      <p className="text-xs text-muted-foreground mt-1">{runs.length} sessions, from {fmt(ms[0])} s</p>
    </div>
  );
}

function SessionRow({ x }: { x: { at: string; mode: string; right: number; n: number; medianMs: number | null } }) {
  return (
    <li className="py-3 flex items-center justify-between gap-3 text-sm">
      <span><span className="text-muted-foreground">{new Date(x.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span> · {MODE_LABEL[x.mode] ?? x.mode}</span>
      <span className="tabular-nums text-muted-foreground">{x.right}/{x.n} right · {x.medianMs === null ? "—" : `${fmt(x.medianMs)} s`}</span>
    </li>
  );
}

function Tile({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="p-4 rounded-[28px] sheet text-center">
      <div className={`text-[28px] leading-none font-bold tabular-nums ${good ? "text-[var(--ok)]" : ""}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
