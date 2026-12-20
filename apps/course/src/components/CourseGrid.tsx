import Link from "next/link";
import type { WeekProgress } from "@/lib/progress";
import type { Dict } from "@/i18n/ui";

/**
 * The whole course at a glance: one row per week, one square per day.
 * Complete = solid green; started = a bar filled to the share of blocks
 * ticked; not started = an outline; not yet written = dashed.
 */
export function CourseGrid({ weeks, titles, today, t }: { weeks: WeekProgress[]; titles: string[]; today: string | null; t: Dict }) {
  return (
    <div className="rounded-3xl bg-card border border-border p-3 lg:p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,2.25rem)_2.75rem] gap-1.5 items-center text-xs">
        <div />
        {t.days.map((d) => (
          <div key={d} className="text-center text-muted-foreground font-medium">{d.slice(0, 2)}</div>
        ))}
        <div className="text-right text-muted-foreground font-medium">{t.grid.done}</div>

        {weeks.map((w, i) => (
          <Row key={w.week.week} w={w} title={titles[i] ?? w.week.title} today={today} t={t} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 px-1 text-xs text-muted-foreground">
        <Legend cls="bg-emerald-500" label={t.grid.complete} />
        <Legend cls="border-2 border-primary" label={t.grid.today} />
        <Legend cls="border border-border bg-gradient-to-t from-primary/25 from-50% to-transparent to-50%" label={t.grid.started} />
        <Legend cls="border border-border" label={t.grid.notStarted} />
        <Legend cls="border border-dashed border-border" label={t.grid.notWritten} />
      </div>
    </div>
  );
}

function Row({ w, title, today, t }: { w: WeekProgress; title: string; today: string | null; t: Dict }) {
  const ready = w.week.ready;
  return (
    <>
      <Link href={`/week/${w.week.week}`} className="min-w-0 flex items-baseline gap-2 py-1 pr-2 rounded-lg hover:bg-muted">
        <span className="font-semibold tabular-nums w-5 text-right shrink-0">{w.week.week}</span>
        <span className="truncate text-muted-foreground">{title}</span>
      </Link>
      {Array.from({ length: 7 }, (_, i) => {
        const d = w.days[i];
        const cell = (
          <div
            className={`relative size-9 rounded-lg overflow-hidden ${
              !ready ? "border border-dashed border-border" : d?.complete ? "bg-emerald-500" : "border border-border"
            } ${d && d.id === today ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : ""}`}
            title={d ? t.grid.dayTitle(i + 1, d.done, d.total) : t.grid.notWrittenTitle}
          >
            {d && !d.complete && d.done > 0 && (
              <div className="absolute bottom-0 left-0 right-0 bg-primary/25" style={{ height: `${(d.done / d.total) * 100}%` }} />
            )}
          </div>
        );
        return ready && d ? (
          <Link key={i} href={`/week/${w.week.week}/day/${i + 1}`} aria-label={t.grid.aria(w.week.week, i + 1)}>
            {cell}
          </Link>
        ) : (
          <div key={i}>{cell}</div>
        );
      })}
      <div className="text-right tabular-nums text-muted-foreground">{ready ? `${w.daysComplete}/7` : "—"}</div>
    </>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-3 rounded ${cls}`} /> {label}
    </span>
  );
}
