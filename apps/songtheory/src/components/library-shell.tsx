"use client";

// The library's frame: the shared AppShell with every song as a folder in the
// sidebar, plus the data both library pages need.

import { useCallback, useEffect, useState } from "react";
import { BooksIcon, FolderIcon, FolderOpenIcon, PlusIcon } from "@phosphor-icons/react";
import { AppShell, SidebarItem, SidebarSection } from "@music-apps/shared/app-shell";
import { type LessonCard, type SongFolder, groupSongs } from "@/lib/library";

/** All lessons, grouped into songs; refreshes while anything is being decoded. */
export function useLibrary() {
  const [cards, setCards] = useState<LessonCard[] | null>(null);
  const load = useCallback(() => {
    fetch("/songtheory/api/lessons")
      .then((r) => r.json())
      .then(setCards)
      .catch(() => setCards([]));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!cards?.some((m) => m.status === "working" || m.status === "queued")) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [cards, load]);
  return { cards, songs: cards ? groupSongs(cards) : null, reload: load };
}

export function LibraryShell({ songs, active, children }: { songs: SongFolder[] | null; active?: string; children: React.ReactNode }) {
  return (
    <AppShell
      appId="songtheory"
      title="Song Theory"
      sidebar={
        <>
          <SidebarItem active={!active} icon={<BooksIcon className="size-5" />} label="All songs" count={songs?.length} href="/" />
          <SidebarItem icon={<PlusIcon className="size-5" />} label="New lesson" href="/new" />
          {songs && songs.length > 0 && <SidebarSection label="Songs" />}
          {songs?.map((s) => (
            <SidebarItem
              key={s.key}
              active={active === s.key}
              icon={active === s.key ? <FolderOpenIcon className="size-5" /> : <FolderIcon className="size-5" />}
              label={s.title}
              count={s.parts.length}
              href={`/s/${s.key}`}
            />
          ))}
        </>
      }
    >
      {children}
    </AppShell>
  );
}
