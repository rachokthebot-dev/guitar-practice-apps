import { PrinterIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { postersFor, colourCode } from "@/lib/posters";
import { getLang } from "@/i18n/lang";
import { UI } from "@/i18n/ui";

export default async function PostersPage() {
  const lang = await getLang();
  const t = UI[lang].posters;
  return (
    <Shell>
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden"><SidebarMenuButton /></header>
        <section>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">{t.intro}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">{t.colour}</span>
            {colourCode(lang).map(([n, c]) => (
              <span key={n} className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: c }} />{n}</span>
            ))}
          </div>
        </section>
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {postersFor(lang).map((p) => (
            <a key={p.id} href={`/course/print/${p.id}`} className="rounded-3xl bg-card border border-border overflow-hidden flex flex-col active:scale-[0.99] transition-transform">
              <div className="bg-[#e9e8e3] p-3 h-44 grid place-items-center overflow-hidden [&_svg]:max-h-40 [&_svg]:w-auto [&_svg]:h-auto [&_svg]:max-w-full [&_svg]:bg-white [&_svg]:shadow"
                dangerouslySetInnerHTML={{ __html: p.body().split('<div class="pb"></div>')[0] }} />
              <div className="p-4 flex-1">
                <div className="font-semibold flex items-center gap-2"><PrinterIcon className="size-4" /> {p.title}</div>
                <div className="text-sm text-muted-foreground mt-1">{p.paper}</div>
                <div className="text-xs text-muted-foreground mt-1">{t.goes} {p.where}</div>
              </div>
            </a>
          ))}
        </section>
      </div>
    </Shell>
  );
}
