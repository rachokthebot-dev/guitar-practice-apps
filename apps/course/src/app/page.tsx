import Link from "next/link";
import { ArrowRightIcon, BookOpenTextIcon, WrenchIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Bar, DAY_NAMES, Ring } from "@/components/bits";
import { CourseGrid } from "@/components/CourseGrid";
import { loadProgress, sectionLabel } from "@/lib/progress";
import { weekByNumber } from "@/content/weeks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const p = await loadProgress();
  const todayWeek = p.today ? weekByNumber(p.today.week) : null;
  const todayDay = p.today && todayWeek ? todayWeek.days.find((d) => d.day === p.today!.day) : null;
  const setupOpen = p.setup.done < p.setup.total;

  return (
    <Shell>
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden">
          <SidebarMenuButton />
          <h1 className="text-xl font-semibold tracking-tight">Course</h1>
        </header>

        <section className="flex items-center gap-5">
          <Ring value={p.course.complete / p.course.total} size={76} stroke={7} label={`Course ${Math.round((p.course.complete / p.course.total) * 100)}% complete`} />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Guitar theory & ear · 12 weeks</p>
            <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight">
              {p.course.complete} of {p.course.total} days done
            </h2>
          </div>
        </section>

        {setupOpen && (
          <Link href="/setup" className="flex items-center gap-4 p-4 rounded-3xl bg-card border border-dashed border-border active:scale-[0.99] transition-transform">
            <div className="size-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 grid place-items-center shrink-0">
              <WrenchIcon className="size-6" weight="fill" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold">Finish setup before Week 1</div>
              <div className="text-sm text-muted-foreground">{p.setup.done} of {p.setup.total} tasks · apps, posters, reminders, baseline</div>
            </div>
            <ArrowRightIcon className="size-5 text-muted-foreground" />
          </Link>
        )}

        <details open={p.course.complete === 0} className="group p-5 rounded-3xl bg-card border border-border">
          <summary className="cursor-pointer font-semibold list-none flex items-center justify-between">
            How it works
            <span className="text-sm font-normal text-muted-foreground group-open:hidden">show</span>
          </summary>
          <ol className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
            {[
              ["Set up once", "Apps, posters, reminders and a baseline test, from the Setup page. About an hour."],
              ["Open Today, every day", "Tap Start and work the day page top to bottom: recall → today\u2019s lesson part (it\u2019s inside the page) → ear → hands → song → close. That page is the whole session."],
              ["Review on Sunday", "Day 7 is rest: Anki only, then benchmarks, new prompt cards and next week's song."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="size-7 shrink-0 rounded-full bg-muted grid place-items-center text-sm font-semibold">{i + 1}</span>
                <span><span className="font-semibold block">{t}</span><span className="text-muted-foreground">{d}</span></span>
              </li>
            ))}
          </ol>
        </details>

        {p.today && todayWeek && todayDay ? (
          <Link
            href={`/week/${p.today.week}/day/${p.today.day}`}
            className="block p-5 lg:p-6 rounded-3xl bg-card border border-border active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Today · Week {p.today.week} · Day {p.today.day} ({DAY_NAMES[p.today.day - 1]})
                </p>
                <h3 className="text-xl lg:text-2xl font-semibold tracking-tight mt-1">{todayDay.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{todayDay.goal}</p>
              </div>
              <div className="h-12 shrink-0 px-5 rounded-full bg-primary text-primary-foreground flex items-center gap-2 text-sm font-semibold">
                Start <ArrowRightIcon className="size-4" weight="bold" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Bar value={p.today.done / p.today.total} />
              <span className="text-xs tabular-nums text-muted-foreground shrink-0">{p.today.done}/{p.today.total} blocks</span>
            </div>
          </Link>
        ) : (
          <div className="p-5 rounded-3xl bg-card border border-border">
            <p className="font-semibold">Every written module is done.</p>
            <p className="text-sm text-muted-foreground">The next weeks' modules are on their way.</p>
          </div>
        )}

        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-lg font-semibold tracking-tight">Twelve weeks</h3>
            <span className="text-xs text-muted-foreground">each square is a day · filled when every block is ticked</span>
          </div>
          <CourseGrid weeks={p.weeks} today={p.today?.id ?? null} />
        </section>

        <section>
          <h3 className="text-lg font-semibold tracking-tight">Lessons, for review</h3>
          <p className="text-sm text-muted-foreground mb-3">
            You meet each lesson one part a day, inside the day modules. Open a whole chapter only to look something up or review.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
          {p.weeks.filter((w) => w.lesson).map((w) => (
            <a
              key={w.week.week}
              href={`/course/lesson/${w.week.lesson!.file}`}
              className="min-w-0 flex items-center gap-4 p-4 rounded-3xl bg-card border border-border active:scale-[0.99] transition-transform"
            >
              <Ring value={w.lesson!.mastery} label={`Lesson mastery ${Math.round(w.lesson!.mastery * 100)}%`} />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5"><BookOpenTextIcon className="size-4" /> Week {w.week.week} · whole chapter</div>
                <div className="font-semibold truncate">{w.week.title}</div>
                <div className="text-xs text-muted-foreground">
                  mastery {Math.round(w.lesson!.mastery * 100)}% · quiz {w.lesson!.quiz ? `${w.lesson!.quiz.right}/${w.lesson!.quiz.of}` : "not taken"}
                  {w.lesson!.resumeAt && <> · <span className="font-semibold text-foreground">resume at {sectionLabel(w.lesson!.resumeAt)}</span></>}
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
