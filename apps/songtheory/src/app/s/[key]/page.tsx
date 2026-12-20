"use client";

// A song's folder: all its decoded parts, in the order they come in the song.

import Link from "next/link";
import { use } from "react";
import { ArrowSquareOutIcon, PlusIcon } from "@phosphor-icons/react";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { LibraryShell, useLibrary } from "@/components/library-shell";
import { PartCard } from "@/components/part-card";

export default function SongPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = use(params);
  const { songs, reload } = useLibrary();
  const song = songs?.find((s) => s.key === key);
  const addHref = song?.shreddySongId ? `/new?song=${song.shreddySongId}` : "/new";

  return (
    <LibraryShell songs={songs} active={key}>
      <header className="flex items-center gap-3 px-4 sm:px-8 pt-6 pb-2">
        <SidebarMenuButton />
        <div className="flex-1 min-w-0">
          {song && <p className="text-sm font-semibold text-muted-foreground">{song.artist}</p>}
          <h1 className="text-xl font-semibold tracking-tight truncate">{song?.title ?? (songs ? "Song not found" : " ")}</h1>
        </div>
        {song?.shreddySongId && (
          <a href={`/shreddy/songs/${song.shreddySongId}`} className="h-11 px-3 rounded-2xl border border-border font-semibold hidden sm:flex items-center gap-2 active:scale-95">
            <ArrowSquareOutIcon className="size-5" /> Shreddy
          </a>
        )}
        <Link href={addHref} className="h-11 px-4 rounded-2xl bg-foreground text-background font-semibold flex items-center gap-2 active:scale-95">
          <PlusIcon className="size-5" /> Add a part
        </Link>
      </header>
      <main className="px-4 sm:px-8 pb-16">
        {songs === null ? (
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {[0, 1].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        ) : !song ? (
          <p className="mt-10 text-base text-muted-foreground">
            No lessons for this song. <Link href="/" className="underline">Back to all songs</Link>
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {song.parts.map((p) => (
              <PartCard key={p.slug} part={p} onChange={reload} />
            ))}
          </div>
        )}
      </main>
    </LibraryShell>
  );
}
