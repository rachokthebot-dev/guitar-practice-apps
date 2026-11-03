import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, BookOpenTextIcon, CheckCircleIcon, MusicNoteIcon, PushPinIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Bar, Ring } from "@/components/bits";
import { loadProgress } from "@/lib/progress";
import { contentFor } from "@/content";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

export const dynamic = "force-dynamic";

export default async function WeekPage({ params }: { params: Promise<{ week: string }> }) {
  const n = Number((await params).week);
  const lang = await getLang();
  const t = UI[lang], c = contentFor(lang);
  const week = c.weeks.find((w) => w.week === n);
  if (!week) notFound();
  const p = await loadProgress();
  const wp = p.weeks.find((w) => w.week.week === n)!;
  const mastery = wp.lesson ? Math.round(wp.lesson.mastery * 100) : 0;

  return (
    <Shell>
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1">
          <SidebarMenuButton />
          <Link href="/" className="hidden lg:flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> {t.week.back}
          </Link>
        </header>

        <section className="flex items-start gap-5">
          <Ring value={wp.daysComplete / 7} size={72} stroke={7} label={t.pctComplete(Math.round((wp.daysComplete / 7) * 100))} />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t.week.eyebrow(week.week, week.phase)}</p>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mt-1">{week.title}</h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">{week.summary}</p>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-3">
          <div className="p-5 rounded-3xl bg-card border border-border">
            <h2 className="font-semibold flex items-center gap-2"><CheckCircleIcon className="size-5 text-emerald-500" weight="fill" /> {t.week.doneWhen}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {week.doneWhen.map((d) => <li key={d} className="flex gap-2"><span className="text-muted-foreground">·</span>{d}</li>)}
            </ul>
          </div>
          {week.lesson && wp.lesson && (
            <a href={`/course/lesson/${week.lesson.file}`} className="p-5 rounded-3xl bg-card border border-border flex items-center gap-4 active:scale-[0.99] transition-transform">
              <Ring value={wp.lesson.mastery} size={56} stroke={6} label={t.pctComplete(mastery)} />
              <div className="min-w-0">
                <h2 className="font-semibold flex items-center gap-2"><BookOpenTextIcon className="size-5" /> {t.week.wholeLesson}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {t.week.lessonStats(mastery, wp.lesson.quiz ? `${wp.lesson.quiz.right}/${wp.lesson.quiz.of}` : t.home.notTaken)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {wp.lesson.resumeAt ? <span className="font-semibold text-foreground">{t.week.opensAt(t.section(wp.lesson.resumeAt))}</span> : null}
                  {t.week.meetIt}
                </p>
              </div>
            </a>
          )}
        </section>

        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-3">{t.week.sevenDays}</h2>
          <div className="space-y-2">
            {week.days.map((d) => {
              const dp = wp.days.find((x) => x.day === d.day)!;
              const isToday = p.today?.id === dp.id;
              return (
                <Link
                  key={d.day}
                  href={`/week/${week.week}/day/${d.day}`}
                  className={`flex items-center gap-4 p-4 rounded-3xl bg-card border active:scale-[0.99] transition-transform ${isToday ? "border-primary" : "border-border"}`}
                >
                  <div className={`size-12 rounded-2xl grid place-items-center shrink-0 text-sm font-semibold ${dp.complete ? "bg-emerald-500 text-white" : "bg-muted"}`}>
                    {t.days[d.day - 1]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold truncate">{d.title}</span>
                      {isToday && <span className="text-xs font-semibold text-primary shrink-0">{t.week.today}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground">{t.kindShort[d.kind]} · {d.goal}</div>
                    <div className="mt-2 flex items-center gap-3">
                      <Bar value={dp.done / dp.total} />
                      <span className="text-xs tabular-nums text-muted-foreground shrink-0">{dp.done}/{dp.total}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-3">
          <div className="p-5 rounded-3xl bg-card border border-border">
            <h2 className="font-semibold flex items-center gap-2"><PushPinIcon className="size-5" /> {t.week.cards}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {week.cards.map((cd) => (
                <li key={cd.place}><span className="font-semibold">{cd.place}</span> <span className="text-muted-foreground">· {cd.kind}:</span> {cd.title}</li>
              ))}
            </ul>
            <a href={`/course/print/week-${String(week.week).padStart(2, "0")}-cards`} className="inline-block mt-3 text-sm font-semibold text-primary">{t.week.printCards}</a>
          </div>
          <div className="p-5 rounded-3xl bg-card border border-border">
            <h2 className="font-semibold flex items-center gap-2"><MusicNoteIcon className="size-5" /> {t.week.song}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{week.song}</p>
          </div>
        </section>

        {week.week === 1 && (
          <section className="p-5 rounded-3xl bg-card border border-border">
            <h2 className="font-semibold">{t.week.starter}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t.week.starterSub}</p>
            <div className="mt-3 grid sm:grid-cols-2 gap-x-6 text-sm">
              {c.starterCards.map(([q, a]) => (
                <div key={q} className="flex justify-between gap-3 py-1.5 border-b border-border/60">
                  <span>{q}</span><span className="font-medium text-right">{a}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
