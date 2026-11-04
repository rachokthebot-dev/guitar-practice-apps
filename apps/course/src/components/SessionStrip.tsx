import type { Block } from "@/content/types";
import type { Dict } from "@/i18n/ui";

/**
 * The session as a timeline: each block's width is its share of the
 * minutes, ticked blocks fill in. Shows at a glance how the time splits
 * and how far through you are. Hidden on wide screens, where the session
 * panel shows the same timeline.
 */
export function SessionStrip({ blocks, checked, t }: { blocks: Block[]; checked: string[]; t: Dict }) {
  const timed = blocks.filter((b) => !b.optional && !b.anytime && b.minutes > 0);
  const total = timed.reduce((n, b) => n + b.minutes, 0);
  if (!total) return null;
  const done = new Set(checked);
  return (
    <figure className="m-0 xl:hidden">
      <div className="flex gap-0.5 h-11 rounded-2xl overflow-hidden" role="img" aria-label={t.strip.aria(timed.map((b) => `${b.title} ${t.day.min(b.minutes)}`).join(", "))}>
        {timed.map((b) => (
          <a
            key={b.id}
            href={`#${b.id}`}
            title={`${b.title} · ${t.day.min(b.minutes)}`}
            style={{ flexGrow: b.minutes, flexBasis: 0 }}
            className={`min-w-0 px-1.5 flex flex-col justify-center items-center sm:items-start text-[11px] leading-tight ${done.has(b.id) ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"}`}
          >
            <span className="hidden sm:block truncate font-semibold max-w-full">{b.title}</span>
            <span className="tabular-nums opacity-80">{b.minutes}′</span>
          </a>
        ))}
      </div>
      <figcaption className="text-xs text-muted-foreground mt-1.5">{t.strip.caption}</figcaption>
    </figure>
  );
}
