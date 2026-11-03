import type { Block } from "@/content/types";

/**
 * The session as a timeline: each block's width is its share of the
 * minutes, ticked blocks fill in. Shows at a glance how the time splits
 * and how far through you are. Hidden on wide screens, where the session
 * panel shows the same timeline.
 */
export function SessionStrip({ blocks, checked }: { blocks: Block[]; checked: string[] }) {
  const timed = blocks.filter((b) => !b.optional && !b.anytime && b.minutes > 0);
  const total = timed.reduce((n, b) => n + b.minutes, 0);
  if (!total) return null;
  const done = new Set(checked);
  return (
    <figure className="m-0 xl:hidden">
      <div className="flex gap-0.5 h-11 rounded-2xl overflow-hidden" role="img" aria-label={`Session plan: ${timed.map((b) => `${b.title} ${b.minutes} min`).join(", ")}`}>
        {timed.map((b) => (
          <a
            key={b.id}
            href={`#${b.id}`}
            title={`${b.title} · ${b.minutes} min`}
            style={{ flexGrow: b.minutes, flexBasis: 0 }}
            className={`min-w-0 px-1.5 flex flex-col justify-center text-[11px] leading-tight ${done.has(b.id) ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"}`}
          >
            <span className="truncate font-semibold">{b.title}</span>
            <span className="tabular-nums opacity-80">{b.minutes}′</span>
          </a>
        ))}
      </div>
      <figcaption className="text-xs text-muted-foreground mt-1.5">Width = minutes. Tap a block to jump to it.</figcaption>
    </figure>
  );
}
