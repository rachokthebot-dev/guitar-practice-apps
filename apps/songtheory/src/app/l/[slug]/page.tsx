"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowClockwiseIcon, CaretLeftIcon } from "@phosphor-icons/react";
import { LessonView } from "@/components/lesson-view";
import type { Lesson } from "@/lib/lesson";
import { type LessonCard, groupSongs, songKey } from "@/lib/library";
import type { Meta } from "@/lib/store";

type Data = { meta: Meta & { stalled?: boolean }; lesson: Lesson | null };

export default function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [parts, setParts] = useState<LessonCard[]>([]);

  // The other parts of this song, ready ones only, in song order.
  useEffect(() => {
    if (data?.meta.status !== "ready") return;
    const key = songKey(data.meta);
    fetch("/songtheory/api/lessons")
      .then((r) => r.json())
      .then((cards: LessonCard[]) => setParts(groupSongs(cards.filter((c) => c.status === "ready")).find((s) => s.key === key)?.parts ?? []))
      .catch(() => {});
  }, [data]);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      const res = await fetch(`/songtheory/api/lessons/${slug}`);
      if (res.status === 404) return setMissing(true);
      const d: Data = await res.json();
      if (stop) return;
      setData(d);
      if (d.meta.status === "queued" || (d.meta.status === "working" && !d.meta.stalled)) timer = setTimeout(load, 3000);
    };
    void load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [slug]);

  if (missing) return <Shell><p className="text-xl font-semibold">No such lesson.</p></Shell>;
  if (!data) return <Shell><div className="h-40 rounded-2xl bg-card animate-pulse" /></Shell>;
  if (data.lesson) return <LessonView lesson={data.lesson} meta={data.meta} parts={parts} />;

  const m = data.meta;
  const retry = async () => {
    await fetch(`/songtheory/api/lessons/${slug}/retry`, { method: "POST" });
    location.reload();
  };
  const failed = m.status === "error" || m.stalled;
  return (
    <Shell>
      <p className="text-sm font-semibold text-muted-foreground">
        {m.artist} · {m.shreddy.sectionName}
      </p>
      <h1 className="text-xl font-semibold tracking-tight mt-1">{m.songTitle}</h1>
      {failed ? (
        <div className="mt-8 rounded-2xl border border-destructive/40 bg-destructive/10 p-5">
          <p className="font-semibold">{m.stalled ? "The job stopped (the app restarted while it ran)." : "Decoding failed."}</p>
          {m.error && <p className="text-base mt-1 whitespace-pre-wrap">{m.error}</p>}
          <button onClick={retry} className="mt-4 h-11 px-4 rounded-xl bg-foreground text-background font-semibold flex items-center gap-2 active:scale-95">
            <ArrowClockwiseIcon className="size-4" /> Try again
          </button>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl bg-card border border-border p-6">
          <div className="flex items-center gap-3">
            <span className="size-3 rounded-full bg-loop animate-pulse" />
            <p className="text-lg font-semibold">{m.stage ?? "Queued"}</p>
          </div>
          <p className="text-base text-muted-foreground mt-3">
            This usually takes a few minutes: Claude reads the {m.inputs.length} screenshot{m.inputs.length === 1 ? "" : "s"} and writes the lesson, then
            every claim is checked against the notes. You can leave this page; the lesson appears in the library when it&apos;s ready.
          </p>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh">
      <header className="h-14 flex items-center px-2 border-b border-border">
        <Link href="/" className="h-11 px-3 rounded-xl flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <CaretLeftIcon className="size-5" /> Lessons
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-10">{children}</main>
    </div>
  );
}
