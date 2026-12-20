"use client";

// The library: one folder per song, each listing its decoded parts.

import Link from "next/link";
import { PlusIcon } from "@phosphor-icons/react";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { LibraryShell, useLibrary } from "@/components/library-shell";
import { StatusDot } from "@/components/part-card";

export default function Library() {
  const { songs } = useLibrary();
  return (
    <LibraryShell songs={songs}>
      <header className="flex items-center gap-3 px-4 sm:px-8 pt-6 pb-2">
        <SidebarMenuButton />
        <h1 className="text-xl font-semibold tracking-tight flex-1">Songs</h1>
        <Link href="/new" className="h-11 px-4 rounded-2xl bg-foreground text-background font-semibold flex items-center gap-2 active:scale-95">
          <PlusIcon className="size-5" /> New
        </Link>
      </header>
      <main className="px-4 sm:px-8 pb-16">
        {songs === null ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="mt-16 max-w-md">
            <p className="text-xl font-semibold">No lessons yet</p>
            <p className="text-base text-muted-foreground mt-2">
              In Shreddy, tap a section and choose <b>Explain</b>, or start here: pick the song and section and add screenshots of the tab. Each song gets a folder for
              all its parts.
            </p>
            <Link href="/new" className="inline-flex mt-6 h-12 px-5 rounded-2xl bg-foreground text-background font-semibold items-center gap-2">
              <PlusIcon className="size-5" /> New lesson
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
            {songs.map((s) => (
              <Link key={s.key} href={`/s/${s.key}`} className="rounded-2xl bg-card border border-border p-5 flex flex-col min-h-40 hover:border-sunset/60 active:scale-[0.99] transition-colors">
                <p className="text-sm font-semibold text-muted-foreground">{s.artist}</p>
                <p className="text-xl font-bold mt-0.5">{s.title}</p>
                <p className="text-sm text-muted-foreground">
                  {s.parts.length} part{s.parts.length === 1 ? "" : "s"}
                </p>
                <div className="mt-auto pt-4 flex flex-wrap gap-1.5">
                  {s.parts.map((p) => (
                    <span key={p.slug} className="h-8 px-3 rounded-full bg-muted text-sm font-semibold flex items-center gap-1.5">
                      <StatusDot status={p.status} />
                      {p.shreddy.sectionName}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </LibraryShell>
  );
}
