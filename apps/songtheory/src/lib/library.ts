// Song folders: one song can have several decoded parts (Verse 2 fills, Solo,
// Bridge…). Folders are derived from the lessons, not stored, so nothing on
// disk moves; a lesson's song is its artist + title, case-insensitive.
// Client-safe (no fs).

import type { Meta } from "./store";

/** A lesson as the library lists it: its meta plus a summary of lesson.json. */
export interface LessonCard extends Meta {
  firstBar?: number;
  lastBar?: number;
  licks?: number;
  bigIdea?: string;
}

export interface SongFolder {
  key: string;
  title: string;
  artist: string;
  shreddySongId?: string;
  parts: LessonCard[];
}

export function slugify(...parts: string[]): string {
  return (
    parts
      .join(" ")
      .toLowerCase()
      .replace(/\(.*?\)|\[.*?\]/g, " ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "lesson"
  );
}

export const songKey = (m: Pick<Meta, "artist" | "songTitle">) => slugify(m.artist, m.songTitle);

/** Songs A–Z; parts in song order (first bar), then oldest first. */
export function groupSongs(cards: LessonCard[]): SongFolder[] {
  const by = new Map<string, SongFolder>();
  for (const c of cards) {
    const key = songKey(c);
    let f = by.get(key);
    if (!f) by.set(key, (f = { key, title: c.songTitle, artist: c.artist, parts: [] }));
    f.parts.push(c);
    if (c.shreddy.songId) f.shreddySongId ??= c.shreddy.songId;
  }
  const songs = [...by.values()];
  for (const s of songs) {
    s.parts.sort((a, b) => (a.firstBar ?? 1e9) - (b.firstBar ?? 1e9) || a.createdAt.localeCompare(b.createdAt));
  }
  return songs.sort((a, b) => a.title.localeCompare(b.title));
}
