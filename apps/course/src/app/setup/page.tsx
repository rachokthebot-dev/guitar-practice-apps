import { ArrowSquareOutIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Bar, Rich } from "@/components/bits";
import { CheckToggle } from "@/components/CheckToggle";
import { loadProgress } from "@/lib/progress";
import { SETUP } from "@/content/setup";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const p = await loadProgress();
  return (
    <Shell>
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden">
          <SidebarMenuButton />
        </header>
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Week 0</p>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mt-1">Setup</h1>
          <p className="text-muted-foreground mt-1">Tools, physical artifacts, reminders and a baseline. About an hour, once.</p>
          <div className="mt-4 flex items-center gap-3">
            <Bar value={p.setup.done / p.setup.total} />
            <span className="text-sm tabular-nums text-muted-foreground shrink-0">{p.setup.done}/{p.setup.total} required</span>
          </div>
        </section>

        {SETUP.map((s) => (
          <section key={s.id} id={s.id}>
            <h2 className="text-lg font-semibold tracking-tight">{s.title}</h2>
            <p className="text-sm text-muted-foreground mt-1 mb-3">{s.intro}</p>
            <ol className="space-y-3">
              {s.tasks.map((t) => {
                const id = `setup:${t.id}`;
                return (
                  <li key={t.id} className={`p-4 lg:p-5 rounded-3xl bg-card border ${p.checked.has(id) ? "border-emerald-500/40" : "border-border"}`}>
                    <div className="flex items-start gap-3">
                      <CheckToggle id={id} done={p.checked.has(id)} label={`Mark “${t.title}” done`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-semibold leading-snug">{t.title}</h3>
                          {t.optional && <span className="text-xs text-muted-foreground shrink-0">optional</span>}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 italic">{t.why}</p>
                        <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-muted-foreground list-disc pl-5">
                          {t.steps.map((x, k) => <li key={k}><Rich text={x} /></li>)}
                        </ul>
                        {t.links && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {t.links.map((l) => (
                              <a key={l.href} href={l.href} className="h-10 px-4 rounded-full bg-secondary text-secondary-foreground text-sm font-semibold inline-flex items-center gap-2">
                                {l.label} <ArrowSquareOutIcon className="size-4" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </Shell>
  );
}
