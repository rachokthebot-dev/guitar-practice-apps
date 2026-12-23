"use client";

import { useEffect, useState } from "react";
import { CircleNotchIcon } from "@phosphor-icons/react";
import type { Take } from "@/lib/tone-takes";

/** How far Match tone is, from the "(5 of 26)" in its message. */
export function MatchProgress({ take }: { take: Take }) {
  const step = take.message.match(/\((\d+) of (\d+)\)/), done = step ? (Number(step[1]) - 1) / Number(step[2]) : 0;
  const percent = step ? Math.round(5 + 90 * done) : /^(Putting|Writing)/.test(take.message) ? 97 : 3;
  // Seconds per try, from the tries seen so far. 10 s until there are two.
  const at = step ? Number(step[1]) : 0, [pace, setPace] = useState<{ first: number; since: number; perTry: number } | null>(null);
  useEffect(() => {
    if (!at) return;
    const now = Date.now(), t = setTimeout(() => setPace((p) => (!p || at < p.first ? { first: at, since: now, perTry: 10 } : at - p.first >= 2 ? { ...p, perTry: (now - p.since) / 1000 / (at - p.first) } : p)));
    return () => clearTimeout(t);
  }, [at]);
  const left = step ? Math.ceil(((Number(step[2]) - at + 1) * (pace?.perTry ?? 10)) / 60) : null;
  return (
    <div role="status">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <CircleNotchIcon className="size-4 animate-spin shrink-0" />
        <span className="min-w-0 truncate">{take.message.replace(/\s*\(.*$/, "")}</span>
        <span className="ml-auto shrink-0 text-muted-foreground font-medium tabular-nums">{left ? `about ${left} min left` : ""}</span>
      </div>
      <div role="progressbar" aria-label="Making the preset" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 rounded-full bg-foreground/10 overflow-hidden"><div className="h-full bg-foreground transition-[width] duration-700" style={{ width: `${percent}%` }} /></div>
    </div>
  );
}
