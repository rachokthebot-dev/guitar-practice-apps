import { PrinterIcon } from "@phosphor-icons/react/ssr";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { POSTERS, COLOUR_CODE } from "@/lib/posters";

export default function PostersPage() {
  return (
    <Shell>
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden"><SidebarMenuButton /></header>
        <section>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Posters & cards</h1>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Every sheet is drawn from the same theory code as the lessons, so a printed answer cannot disagree with the course.
            Open one, then Print or Save as PDF to keep an offline copy.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">Colour code:</span>
            {COLOUR_CODE.map(([n, c]) => (
              <span key={n} className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: c }} />{n}</span>
            ))}
          </div>
        </section>
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {POSTERS.map((p) => (
            <a key={p.id} href={`/course/print/${p.id}`} className="rounded-3xl bg-card border border-border overflow-hidden flex flex-col active:scale-[0.99] transition-transform">
              <div className="bg-[#e9e8e3] p-3 h-44 grid place-items-center overflow-hidden [&_svg]:max-h-40 [&_svg]:w-auto [&_svg]:h-auto [&_svg]:max-w-full [&_svg]:bg-white [&_svg]:shadow"
                dangerouslySetInnerHTML={{ __html: p.body().split('<div class="pb"></div>')[0] }} />
              <div className="p-4 flex-1">
                <div className="font-semibold flex items-center gap-2"><PrinterIcon className="size-4" /> {p.title}</div>
                <div className="text-sm text-muted-foreground mt-1">{p.paper}</div>
                <div className="text-xs text-muted-foreground mt-1">Goes: {p.where}</div>
              </div>
            </a>
          ))}
        </section>
      </div>
    </Shell>
  );
}
