import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon, ArrowSquareOutIcon, QuestionIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Bar, Rich } from "@/components/bits";
import { CheckToggle } from "@/components/CheckToggle";
import { JournalForm } from "@/components/JournalForm";
import { LessonFrame } from "@/components/LessonFrame";
import { SessionStrip } from "@/components/SessionStrip";
import { SessionPanel } from "@/components/SessionPanel";
import { prisma } from "@/lib/prisma";
import { loadProgress } from "@/lib/progress";
import { blockId, dayId, weekByNumber } from "@/content/weeks";
import { contentFor } from "@/content";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

export const dynamic = "force-dynamic";

/** The same lesson link, shown inside the page: today's part only. */
function embedUrl(href: string) {
  const [path] = href.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}embed=1`;
}

/** The day before this one, across week boundaries. */
function previousDayId(week: number, day: number) {
  if (day > 1) return dayId(week, day - 1);
  if (week > 1) return dayId(week - 1, 7);
  return null;
}

export default async function DayPage({ params }: { params: Promise<{ week: string; day: string }> }) {
  const { week: ws, day: ds } = await params;
  const lang = await getLang();
  const t = UI[lang];
  const week = contentFor(lang).weeks.find((w) => w.week === Number(ws));
  const day = week?.days.find((d) => d.day === Number(ds));
  if (!week || !day) notFound();

  const id = dayId(week.week, day.day);
  const prevId = previousDayId(week.week, day.day);
  const [p, journal, prevJournal] = await Promise.all([
    loadProgress(),
    prisma.journal.findUnique({ where: { dayId: id } }),
    prevId ? prisma.journal.findUnique({ where: { dayId: prevId } }) : Promise.resolve(null),
  ]);
  const dp = p.weeks.find((w) => w.week.week === week.week)!.days.find((d) => d.day === day.day)!;
  const minutes = day.blocks.filter((b) => !b.optional && !b.anytime).reduce((n, b) => n + b.minutes, 0);
  const anytime = day.blocks.filter((b) => b.anytime).reduce((n, b) => n + b.minutes, 0);
  const prev = day.day > 1 ? `/week/${week.week}/day/${day.day - 1}` : null;
  const next = day.day < 7 ? `/week/${week.week}/day/${day.day + 1}` : null;

  return (
    <Shell>
      <div className="flex-1 w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 max-w-3xl xl:max-w-[72rem] xl:grid xl:grid-cols-[minmax(0,48rem)_19rem] xl:gap-8 xl:items-start">
      <div className="min-w-0 space-y-5 pb-24 xl:pb-0">
        <header className="flex items-center gap-1">
          <SidebarMenuButton />
          <Link href={`/week/${week.week}`} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> {t.day.backWeek(week.week)}
          </Link>
        </header>

        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.day.header(week.week, day.day, t.days[day.day - 1], t.kindLong[day.kind], minutes, anytime)}
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mt-1">{day.title}</h1>
          <p className="text-muted-foreground mt-1">{t.day.goal} {day.goal}</p>
          <div className="mt-4 flex items-center gap-3">
            <Bar value={dp.done / dp.total} />
            <span className="text-sm tabular-nums text-muted-foreground shrink-0">{t.home.blocks(dp.done, dp.total)}</span>
          </div>
        </section>

        <SessionStrip t={t} blocks={day.blocks} checked={[...p.checked].filter((c) => c.startsWith(id + ":")).map((c) => c.slice(id.length + 1))} />

        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{t.day.workTop}</span>{t.day.workTopRest}<span className="font-semibold text-foreground">{t.day.workTopDone}</span>{t.day.workTopEnd}
          {day.blocks.some((b) => b.id === "lesson") && t.day.lessonInside}
          {day.blocks.some((b) => b.anytime) && t.day.ankiAnytime}
        </p>

        <ol className="space-y-3">
          {day.blocks.map((b, i) => {
            const bid = blockId(week.week, day.day, b.id);
            const done = p.checked.has(bid);
            return (
              <li key={b.id} id={b.id} className={`p-4 lg:p-5 rounded-3xl bg-card border ${done ? "border-emerald-500/40" : "border-border"}`}>
                {/* phones: the tick sits beside the title and the body takes the card's full width */}
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 items-start">
                  <CheckToggle id={bid} done={done} label={t.day.markDone(b.title)} />
                  <div className="flex items-baseline justify-between gap-3 min-w-0 pt-1 sm:pt-0">
                    <h2 className="font-semibold text-lg leading-snug">
                      <span className="text-muted-foreground tabular-nums mr-2">{i + 1}</span>{b.title}
                    </h2>
                    <span className="text-sm tabular-nums text-muted-foreground shrink-0">
                      {b.optional ? t.day.optional : b.anytime ? t.day.minAny(b.minutes) : t.day.min(b.minutes)}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 sm:col-start-2 min-w-0">

                    {b.showsYesterday && (
                      <div className="mt-3 p-3 rounded-2xl bg-muted flex gap-2 text-sm">
                        <QuestionIcon className="size-5 shrink-0 text-primary" weight="fill" />
                        <span>
                          <span className="font-semibold">{t.day.yesterday}</span>
                          {prevJournal?.nextQuestion || <span className="text-muted-foreground">{t.day.noYesterday}</span>}
                        </span>
                      </div>
                    )}

                    <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-muted-foreground">
                      {b.steps.map((s, k) => (
                        <li key={k}><Rich text={s} /></li>
                      ))}
                    </ul>

                    {b.id === "lesson" && b.links?.[0] && (
                      <>
                        <LessonFrame src={embedUrl(b.links[0].href)} title={b.title} />
                        <a href={b.links[0].href} className="inline-flex items-center gap-1.5 mt-2 text-xs text-muted-foreground hover:text-foreground">
                          {t.day.fullScreen} <ArrowSquareOutIcon className="size-3.5" />
                        </a>
                      </>
                    )}

                    {b.id !== "lesson" && b.links && b.links.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {b.links.map((l) => (
                          <a key={l.href} href={l.href} className="h-10 px-4 rounded-full bg-secondary text-secondary-foreground text-sm font-semibold inline-flex items-center gap-2 active:scale-95 transition-transform">
                            {l.label} <ArrowSquareOutIcon className="size-4" />
                          </a>
                        ))}
                      </div>
                    )}

                    {b.journal && (
                      <JournalForm
                        dayId={id}
                        initial={{ learned: journal?.learned ?? "", fixedError: journal?.fixedError ?? "", nextQuestion: journal?.nextQuestion ?? "" }}
                      />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <nav className="flex justify-between pt-2">
          {prev ? <Link href={prev} className="h-11 px-4 rounded-full border border-border inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeftIcon className="size-4" /> {t.day.navDay(day.day - 1)}</Link> : <span />}
          {next ? <Link href={next} className="h-11 px-4 rounded-full border border-border inline-flex items-center gap-2 text-sm font-semibold">{t.day.navDay(day.day + 1)} <ArrowRightIcon className="size-4" /></Link> : weekByNumber(week.week + 1) ? <Link href={`/week/${week.week + 1}`} className="h-11 px-4 rounded-full border border-border inline-flex items-center gap-2 text-sm font-semibold">{t.day.navWeek(week.week + 1)} <ArrowRightIcon className="size-4" /></Link> : <Link href="/" className="h-11 px-4 rounded-full border border-border inline-flex items-center gap-2 text-sm font-semibold">{t.day.home} <ArrowRightIcon className="size-4" /></Link>}
        </nav>
      </div>
      <SessionPanel
        dayId={id}
        blocks={day.blocks.filter((b) => !b.optional && !b.anytime).map((b) => ({ id: b.id, title: b.title, minutes: b.minutes }))}
        checked={[...p.checked].filter((c) => c.startsWith(id + ":")).map((c) => c.slice(id.length + 1))}
        goal={day.goal}
        yesterday={day.blocks.some((b) => b.showsYesterday) ? prevJournal?.nextQuestion || null : null}
      />
      </div>
    </Shell>
  );
}
