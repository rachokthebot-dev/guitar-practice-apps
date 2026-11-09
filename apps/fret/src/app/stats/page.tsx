import Link from "next/link";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Fretboard, type HeatCell } from "@/components/Fretboard";
import { ResetHeatmap } from "@/components/ResetHeatmap";
import { loadStats } from "@/lib/stats";
import { nameAt, type Position } from "@/lib/fretboard";
import { statOf, TARGET_MS } from "@/lib/picker";

export const dynamic = "force-dynamic";

// One hue, light → dark as the typical answer gets slower (dataviz: sequential = one hue).
const RAMP = [
  { max: 1000, fill: "#fbe3d3", ink: "#5a2a14", label: "under 1 s" },
  { max: 2000, fill: "#f3ad86", ink: "#4a200d", label: "1–2 s" },
  { max: 3000, fill: "#de6c3c", ink: "#ffffff", label: "2–3 s" },
  { max: Infinity, fill: "#a63c16", ink: "#ffffff", label: "over 3 s" },
];
const UNSEEN = "color-mix(in oklab, var(--muted-foreground) 18%, transparent)";
const fmt = (ms: number) => (ms / 1000).toFixed(1);

export default async function StatsPage() {
  const { history, sessions, total, resetAt } = await loadStats();
  const heat: Record<string, HeatCell> = {};
  const rows: { pos: Position; n: number; acc: number; med: number | null; mastered: boolean }[] = [];
  for (let string = 1; string <= 6; string++)
    for (let fret = 0; fret <= 12; fret++) {
      const pos = { string, fret }, k = `${string}:${fret}`, st = statOf(history[k]);
      if (!st.n) { heat[k] = { fill: UNSEEN, title: `String ${string}, fret ${fret} (${nameAt(pos)}): not asked yet` }; continue; }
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
  const worst = [...rows].sort((a, b) => (a.acc - b.acc) || ((b.med ?? 1e9) - (a.med ?? 1e9))).slice(0, 8);

  return (
    <Shell>
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden"><SidebarMenuButton /></header>
        <section>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Heatmap</h1>
          <p className="text-muted-foreground mt-1">Your typical time on each position, from your last 8 answers there across all sessions and modes. The darker it is, the more practice it gets.</p>
        </section>

        <section className="grid grid-cols-3 gap-3">
          <Tile label="Typical time" value={typical === null ? "—" : `${fmt(typical)} s`} good={typical !== null && typical <= TARGET_MS} />
          <Tile label="Mastered" value={`${mastered}/78`} />
          <Tile label="Answers" value={String(total)} />
        </section>

        <section className="p-3 sm:p-5 rounded-3xl bg-card border border-border">
          <Fretboard maxFret={12} heat={heat} ariaLabel="Heatmap of typical answer time per string and fret; the table below lists the slowest positions" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-muted-foreground">
            {RAMP.map((b) => <span key={b.label} className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: b.fill }} />{b.label}</span>)}
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: UNSEEN }} />not asked yet</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded border-2 border-[#e03131]" />missed recently</span>
            <span className="inline-flex items-center gap-1.5">✕ no right answer yet</span>
          </div>
          {missed.length > 0 && <p className="text-xs text-muted-foreground mt-2">{missed.length} position{missed.length === 1 ? "" : "s"} missed at least once recently.</p>}
          <div className="mt-4"><ResetHeatmap resetAt={resetAt} /></div>
        </section>

        {worst.length > 0 && (
          <section className="p-5 rounded-3xl bg-card border border-border">
            <h2 className="font-semibold">Slowest and most missed</h2>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Position</th><th className="font-medium">Note</th><th className="font-medium text-right">Right</th><th className="font-medium text-right">Typical</th></tr></thead>
              <tbody>
                {worst.map((r) => (
                  <tr key={`${r.pos.string}:${r.pos.fret}`} className="border-t border-border/60">
                    <td className="py-1.5">String {r.pos.string}, fret {r.pos.fret}</td>
                    <td className="font-semibold">{nameAt(r.pos)}</td>
                    <td className={`text-right tabular-nums ${r.acc < 1 ? "text-red-500" : ""}`}>{Math.round(r.acc * 100)}%</td>
                    <td className="text-right tabular-nums">{r.med === null ? "—" : `${fmt(r.med)} s`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-3">Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-muted-foreground">No sessions yet. <Link href="/" className="text-primary font-semibold">Start one →</Link></p>
          ) : (
            <ul className="space-y-2">
              {sessions.slice(0, 20).map((x) => (
                <li key={x.id} className="p-3 rounded-2xl bg-card border border-border flex items-center justify-between gap-3 text-sm">
                  <span>{new Date(x.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {x.mode === "name" ? "Name it" : x.mode === "find" ? "Find it" : "Play it"}</span>
                  <span className="tabular-nums text-muted-foreground">{x.right}/{x.n} right · {x.medianMs === null ? "—" : `${fmt(x.medianMs)} s`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Shell>
  );
}

function Tile({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="p-4 rounded-3xl bg-card border border-border text-center">
      <div className={`text-2xl font-semibold tabular-nums ${good ? "text-emerald-500" : ""}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
