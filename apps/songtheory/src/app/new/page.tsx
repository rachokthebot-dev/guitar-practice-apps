"use client";

// New lesson: a Shreddy song and section (preset when opened from Shreddy's
// "Explain" button), plus the tab screenshots in order.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, CaretLeftIcon, ImagesIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";

interface Song {
  id: string;
  title: string;
  artist: string;
  processingStatus: string;
}
interface Section {
  id: string;
  name: string;
  startSec: number;
  endSec: number;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function NewLessonPage() {
  return (
    <Suspense>
      <NewLesson />
    </Suspense>
  );
}

function NewLesson() {
  const q = useSearchParams();
  const router = useRouter();
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [songId, setSongId] = useState(q.get("song") ?? "");
  const [song, setSong] = useState<(Song & { sections: Section[] }) | null>(null);
  const [sectionId, setSectionId] = useState(q.get("section") ?? "");
  const [filter, setFilter] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (songId) return;
    fetch("/shreddy/api/songs")
      .then((r) => r.json())
      .then((s: Song[]) => setSongs(s.filter((x) => x.processingStatus === "ready")))
      .catch(() => setError("Couldn't reach Shreddy. Is it running?"));
  }, [songId]);

  useEffect(() => {
    if (!songId) return;
    fetch(`/shreddy/api/songs/${songId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setSong)
      .catch(() => setError("Couldn't load that song from Shreddy."));
  }, [songId]);

  // Paste screenshots straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const imgs = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (imgs.length) setFiles((cur) => [...cur, ...imgs]);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const move = (i: number, d: number) =>
    setFiles((cur) => {
      const next = [...cur];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });

  const submit = async () => {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("songId", songId);
    fd.set("sectionId", sectionId);
    files.forEach((f) => fd.append("files", f));
    const res = await fetch("/songtheory/api/lessons", { method: "POST", body: fd });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(body.error ?? `Failed (HTTP ${res.status})`);
    }
    router.push(`/l/${body.slug}`);
  };

  const shown = (songs ?? []).filter((s) => `${s.title} ${s.artist}`.toLowerCase().includes(filter.toLowerCase())).slice(0, 40);
  const section = song?.sections.find((s) => s.id === sectionId);

  return (
    <div className="min-h-svh">
      <header className="h-14 flex items-center px-2 border-b border-border">
        <Link href="/" className="h-11 px-3 rounded-xl flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <CaretLeftIcon className="size-5" /> Lessons
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8 pb-32 space-y-10">
        <h1 className="text-xl font-semibold tracking-tight">Explain a part</h1>

        {/* 1. Song */}
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">1 · Song in Shreddy</h2>
          {song ? (
            <div className="flex items-center gap-3 rounded-2xl bg-card border border-border p-4">
              <div className="flex-1 min-w-0">
                <p className="text-lg font-semibold truncate">{song.title}</p>
                <p className="text-sm text-muted-foreground">{song.artist}</p>
              </div>
              <button onClick={() => {
                  setSongId("");
                  setSectionId("");
                  setSong(null);
                }} className="h-11 px-3 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground">
                Change
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-card border border-border">
              <label className="flex items-center gap-2 px-4 h-12 border-b border-border">
                <MagnifyingGlassIcon className="size-5 text-muted-foreground" />
                <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search your songs" className="flex-1 bg-transparent outline-none text-base" />
              </label>
              <div className="max-h-80 overflow-y-auto">
                {songs === null && !error && <p className="p-4 text-muted-foreground">Loading…</p>}
                {shown.map((s) => (
                  <button key={s.id} onClick={() => setSongId(s.id)} className="w-full text-left px-4 py-3 hover:bg-muted border-b border-border last:border-0">
                    <span className="block text-base font-semibold truncate">{s.title}</span>
                    <span className="block text-sm text-muted-foreground">{s.artist}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. Section */}
        {song && (
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground mb-2">2 · The solo section</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {song.sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSectionId(s.id)}
                  aria-pressed={s.id === sectionId}
                  className={`rounded-2xl border p-3 text-left active:scale-[0.98] transition-colors ${
                    s.id === sectionId ? "bg-sunset/15 border-sunset ring-1 ring-inset ring-sunset" : "bg-card border-border"
                  }`}
                >
                  <span className="block text-base font-semibold truncate">{s.name}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">
                    {fmt(s.startSec)} – {fmt(s.endSec)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3. Screenshots */}
        {section && (
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground mb-1">3 · Tab screenshots, in order</h2>
            <p className="text-base text-muted-foreground mb-3">
              Screenshots of the lead part for {section.name.toLowerCase()} ({fmt(section.startSec)}–{fmt(section.endSec)}), from Songsterr, Ultimate Guitar or any tab app.
              Keep the bar numbers and the tempo marking in view. You can also paste them.
            </p>
            <label className="flex items-center justify-center gap-2 h-14 rounded-2xl border-2 border-dashed border-border text-base font-semibold cursor-pointer hover:border-sunset active:scale-[0.99]">
              <ImagesIcon className="size-6" /> Add screenshots
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/heic"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const picked = [...(e.target.files ?? [])];
                  setFiles((cur) => [...cur, ...picked]);
                  e.target.value = "";
                }}
              />
            </label>
            {files.length > 0 && (
              <ol className="mt-4 space-y-3">
                {files.map((f, i) => (
                  <li key={previews[i]} className="flex items-center gap-3 rounded-2xl bg-card border border-border p-2">
                    <span className="w-6 text-center text-base font-bold text-muted-foreground">{i + 1}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previews[i]} alt={f.name} className="h-20 w-auto max-w-[55%] rounded-lg object-contain bg-white" />
                    <span className="flex-1 min-w-0 text-sm text-muted-foreground truncate">{f.name}</span>
                    <button disabled={i === 0} onClick={() => move(i, -1)} className="size-11 grid place-items-center rounded-xl disabled:opacity-30" aria-label="Move up">
                      <ArrowUpIcon className="size-5" />
                    </button>
                    <button disabled={i === files.length - 1} onClick={() => move(i, 1)} className="size-11 grid place-items-center rounded-xl disabled:opacity-30" aria-label="Move down">
                      <ArrowDownIcon className="size-5" />
                    </button>
                    <button onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} className="size-11 grid place-items-center rounded-xl text-muted-foreground hover:text-destructive" aria-label="Remove">
                      <XIcon className="size-5" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {error && <p className="rounded-2xl bg-destructive/10 border border-destructive/40 p-4 text-base">{error}</p>}
      </main>

      {section && (
        <div className="fixed inset-x-0 bottom-0 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
          <div className="p-2 rounded-[2rem] bg-card/80 backdrop-blur-2xl backdrop-saturate-150 border border-foreground/10 shadow-2xl shadow-black/30">
            <button
              disabled={!files.length || busy}
              onClick={submit}
              className="h-12 px-6 rounded-full bg-sunset text-[#1d1208] font-bold disabled:opacity-40 active:scale-95 transition-transform"
            >
              {busy ? "Starting…" : files.length ? `Explain from ${files.length} screenshot${files.length === 1 ? "" : "s"}` : "Add screenshots to explain"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
