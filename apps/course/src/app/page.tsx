import Link from "next/link";
import { ArrowRightIcon, BookOpenTextIcon, WrenchIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Bar, Ring } from "@/components/bits";
import { CourseGrid } from "@/components/CourseGrid";
import { loadProgress } from "@/lib/progress";
import { contentFor } from "@/content";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const lang = await getLang();
  const t = UI[lang], c = contentFor(lang);
  const p = await loadProgress();
  const todayWeek = p.today ? c.weeks.find((w) => w.week === p.today!.week) : null;
  const todayDay = p.today && todayWeek ? todayWeek.days.find((d) => d.day === p.today!.day) : null;
  const setupOpen = p.setup.done < p.setup.total;
  const pct = Math.round((p.course.complete / p.course.total) * 100);

  return (
    <Shell>
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden">
          <SidebarMenuButton />
          <h1 className="text-xl font-semibold tracking-tight">{t.appTitle}</h1>
        </header>

        <section className="flex items-center gap-5">
          <Ring value={p.course.complete / p.course.total} size={76} stroke={7} label={t.pctComplete(pct)} />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{t.home.eyebrow}</p>
            <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight">{t.home.daysDone(p.course.complete, p.course.total)}</h2>
          </div>
        </section>

        {setupOpen && (
          <Link href="/setup" className="flex items-center gap-4 p-4 rounded-3xl bg-card border border-dashed border-border active:scale-[0.99] transition-transform">
            <div className="size-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 grid place-items-center shrink-0">
              <WrenchIcon className="size-6" weight="fill" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold">{t.home.setupTitle}</div>
              <div className="text-sm text-muted-foreground">{t.home.setupSub(p.setup.done, p.setup.total)}</div>
            </div>
            <ArrowRightIcon className="size-5 text-muted-foreground" />
          </Link>
        )}

        <details open={p.course.complete === 0} className="group p-5 rounded-3xl bg-card border border-border">
          <summary className="cursor-pointer font-semibold list-none flex items-center justify-between">
            {t.home.how}
            <span className="text-sm font-normal text-muted-foreground group-open:hidden">{t.home.show}</span>
          </summary>
          <ol className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
            {t.home.steps.map(([title, d], i) => (
              <li key={title} className="flex gap-3">
                <span className="size-7 shrink-0 rounded-full bg-muted grid place-items-center text-sm font-semibold">{i + 1}</span>
                <span><span className="font-semibold block">{title}</span><span className="text-muted-foreground">{d}</span></span>
              </li>
            ))}
          </ol>
        </details>

        {p.today && todayWeek && todayDay ? (
          <Link href={`/week/${p.today.week}/day/${p.today.day}`} className="block p-5 lg:p-6 rounded-3xl bg-card border border-border active:scale-[0.99] transition-transform">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t.home.todayLabel(p.today.week, p.today.day, t.days[p.today.day - 1])}</p>
                <h3 className="text-xl lg:text-2xl font-semibold tracking-tight mt-1">{todayDay.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{todayDay.goal}</p>
              </div>
              <div className="h-12 shrink-0 px-5 rounded-full bg-primary text-primary-foreground flex items-center gap-2 text-sm font-semibold">
                {t.home.start} <ArrowRightIcon className="size-4" weight="bold" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Bar value={p.today.done / p.today.total} />
              <span className="text-xs tabular-nums text-muted-foreground shrink-0">{t.home.blocks(p.today.done, p.today.total)}</span>
            </div>
          </Link>
        ) : (
          <div className="p-5 rounded-3xl bg-card border border-border">
            <p className="font-semibold">{t.home.allDone}</p>
            <p className="text-sm text-muted-foreground">{t.home.allDoneSub}</p>
          </div>
        )}

        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-lg font-semibold tracking-tight">{t.home.twelve}</h3>
            <span className="text-xs text-muted-foreground">{t.home.gridHint}</span>
          </div>
          <CourseGrid weeks={p.weeks} titles={c.weeks.map((w) => w.title)} today={p.today?.id ?? null} t={t} />
        </section>

        <section>
          <h3 className="text-lg font-semibold tracking-tight">{t.home.lessons}</h3>
          <p className="text-sm text-muted-foreground mb-3">{t.home.lessonsSub}</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {p.weeks.filter((w) => w.lesson).map((w, i) => (
              <a
                key={w.week.week}
                href={`/course/lesson/${w.week.lesson!.file}`}
                className="min-w-0 flex items-center gap-4 p-4 rounded-3xl bg-card border border-border active:scale-[0.99] transition-transform"
              >
                <Ring value={w.lesson!.mastery} label={t.pctComplete(Math.round(w.lesson!.mastery * 100))} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5"><BookOpenTextIcon className="size-4" /> {t.home.wholeChapter(w.week.week)}</div>
                  <div className="font-semibold truncate">{c.weeks[i]?.title ?? w.week.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {t.home.mastery(Math.round(w.lesson!.mastery * 100), w.lesson!.quiz ? `${w.lesson!.quiz.right}/${w.lesson!.quiz.of}` : t.home.notTaken)}
                    {w.lesson!.resumeAt && <> · <span className="font-semibold text-foreground">{t.home.resumeAt(t.section(w.lesson!.resumeAt))}</span></>}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </Shell>
  );
}
