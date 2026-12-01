"use client";

// One decoded part of a song, on the song's folder page.

import Link from "next/link";
import { ArrowClockwiseIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { LessonCard } from "@/lib/library";
import type { Status } from "@/lib/store";

export function StatusDot({ status }: { status: Status }) {
  if (status === "ready") return <span className="size-2 rounded-full bg-sunset shrink-0" aria-label="Ready" />;
  if (status === "error") return <span className="size-2 rounded-full bg-destructive shrink-0" aria-label="Failed" />;
  return <span className="size-2 rounded-full bg-loop animate-pulse shrink-0" aria-label="Being decoded" />;
}

export function PartCard({ part, onChange }: { part: LessonCard; onChange: () => void }) {
  const retry = async () => {
    await fetch(`/songtheory/api/lessons/${part.slug}/retry`, { method: "POST" });
    onChange();
  };
  const remove = async () => {
    if (!confirm(`Delete the ${part.shreddy.sectionName} lesson?`)) return;
    await fetch(`/songtheory/api/lessons/${part.slug}`, { method: "DELETE" });
    onChange();
  };
  const busy = part.status === "working" || part.status === "queued";
  return (
    <div className="relative rounded-2xl bg-card border border-border p-5 flex flex-col gap-2 min-h-36">
      <Link href={`/l/${part.slug}`} className="absolute inset-0 rounded-2xl" aria-label={`Open ${part.shreddy.sectionName}`} />
      <div className="flex items-baseline gap-2">
        <p className="text-xl font-bold">{part.shreddy.sectionName}</p>
        {part.firstBar !== undefined && (
          <p className="text-sm text-muted-foreground tabular-nums">
            bars {part.firstBar}–{part.lastBar} · {part.licks} lick{part.licks === 1 ? "" : "s"}
          </p>
        )}
      </div>
      {part.bigIdea && <p className="text-base text-muted-foreground line-clamp-3">{part.bigIdea}</p>}
      <div className="mt-auto flex items-center gap-2">
        {part.status === "error" ? (
          <>
            <WarningCircleIcon className="size-5 text-destructive shrink-0" />
            <span className="text-sm text-destructive line-clamp-2 flex-1">{part.error}</span>
            {part.source !== "session" && (
              <button onClick={retry} className="relative z-10 h-11 px-3 rounded-xl border border-border text-sm font-semibold flex items-center gap-1.5 active:scale-95">
                <ArrowClockwiseIcon className="size-4" /> Retry
              </button>
            )}
          </>
        ) : busy ? (
          <>
            <StatusDot status={part.status} />
            <span className="text-sm text-muted-foreground line-clamp-2 flex-1">{part.stage ?? "Queued"}</span>
          </>
        ) : (
          <span className="flex-1" />
        )}
        {!busy && (
          <button onClick={remove} className="relative z-10 size-11 grid place-items-center rounded-xl text-muted-foreground hover:text-destructive" aria-label="Delete lesson">
            <TrashIcon className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}
