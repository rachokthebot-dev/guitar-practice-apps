import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { BenchmarkChart } from "@/components/BenchmarkChart";
import { BenchmarkForm, DeleteEntry } from "@/components/BenchmarkEntry";
import { PositionDrill } from "@/components/PositionDrill";
import { prisma } from "@/lib/prisma";
import { loadProgress } from "@/lib/progress";
import { METRICS } from "@/content/benchmarks";

export const dynamic = "force-dynamic";

function fmt(v: number, unit: string) {
  const s = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return unit === "%" ? `${s}%` : `${s} ${unit}`;
}

export default async function BenchmarksPage() {
  const [rows, p] = await Promise.all([prisma.benchmark.findMany({ orderBy: { createdAt: "asc" } }), loadProgress()]);
  const currentWeek = p.today?.week ?? 0;

  return (
    <Shell>
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden"><SidebarMenuButton /></header>
        <section>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Benchmarks</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            The same five tests every Sunday, so the numbers compare. Compare yourself with your own baseline only. A flat week is
            normal: mixed practice often looks worse before it looks better.
          </p>
        </section>

        <section id="drill" className="scroll-mt-4">
          <h2 className="text-lg font-semibold tracking-tight mb-3">Fretboard naming drill</h2>
          <PositionDrill />
        </section>

        <section className="grid md:grid-cols-2 gap-3">
          {METRICS.map((m) => {
            const mine = rows.filter((r) => r.metric === m.id);
            // the latest result logged for each week is the one plotted
            const byWeek = new Map<number, number>();
            mine.forEach((r) => byWeek.set(r.week, r.value));
            const points = [...byWeek].map(([week, value]) => ({ week, value })).sort((a, b) => a.week - b.week);
            const first = points[0], last = points[points.length - 1];
            const delta = first && last && last.week !== first.week ? last.value - first.value : null;
            const improved = delta !== null && (m.better === "lower" ? delta < 0 : delta > 0);
            return (
              <article key={m.id} className="p-5 rounded-3xl bg-card border border-border flex flex-col gap-3">
                <header>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-semibold">{m.label}</h3>
                    <span className="text-xs text-muted-foreground shrink-0">{m.better} is better</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-3xl font-semibold tabular-nums">{last ? fmt(last.value, m.unit) : "—"}</span>
                    {delta !== null && (
                      <span className={`text-sm font-medium tabular-nums ${improved ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        {delta > 0 ? "+" : "−"}{fmt(Math.abs(Math.round(delta * 10) / 10), m.unit)} since {first.week === 0 ? "baseline" : `week ${first.week}`}
                        {improved ? " ✓" : ""}
                      </span>
                    )}
                  </div>
                </header>
                <BenchmarkChart points={points} unit={m.unit} fixedMax={m.unit === "%" ? 100 : undefined} label={m.label} />
                <p className="text-xs text-muted-foreground">{m.test}</p>
                <BenchmarkForm metric={m.id} unit={m.unit} min={m.min} max={m.max} step={m.step} defaultWeek={currentWeek} />
                {mine.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-muted-foreground">All {mine.length} results (table)</summary>
                    <table className="mt-2 w-full text-sm">
                      <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Week</th><th>Result</th><th>Logged</th><th /></tr></thead>
                      <tbody>
                        {mine.map((r) => (
                          <tr key={r.id} className="border-t border-border/60">
                            <td className="py-1 tabular-nums">{r.week === 0 ? "base" : r.week}</td>
                            <td className="tabular-nums">{fmt(r.value, m.unit)}</td>
                            <td className="text-muted-foreground">{r.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                            <td className="text-right"><DeleteEntry id={r.id} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </Shell>
  );
}
