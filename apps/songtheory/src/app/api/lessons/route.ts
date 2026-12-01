import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { mkdir, rm, writeFile } from "fs/promises";
import path from "path";
import { promisify } from "util";
import { startJob } from "@/lib/job";
import { SHREDDY_URL, freeSlug, lessonDir, listCards, slugify, writeJson, type Meta } from "@/lib/store";

const run = promisify(execFile);
const MAX_FILES = 12;
const MAX_BYTES = 15 * 1024 * 1024;
const EXT: Record<string, string> = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/heic": ".heic", "image/heif": ".heic" };

/** All lessons (with a summary), newest first; ?song=<shreddy id> narrows to one song (Shreddy's badges). */
export async function GET(req: NextRequest) {
  const song = req.nextUrl.searchParams.get("song");
  const cards = await listCards();
  return NextResponse.json(song ? cards.filter((m) => m.shreddy.songId === song) : cards);
}

/** multipart: songId, sectionId, files (in order). Starts the job and returns its meta. */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const songId = String(form.get("songId") ?? "");
  const sectionId = String(form.get("sectionId") ?? "");
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!songId || !sectionId) return NextResponse.json({ error: "Pick a song and a section" }, { status: 400 });
  if (!files.length) return NextResponse.json({ error: "Add at least one screenshot" }, { status: 400 });
  if (files.length > MAX_FILES) return NextResponse.json({ error: `Up to ${MAX_FILES} screenshots` }, { status: 400 });
  for (const f of files) {
    if (!EXT[f.type]) return NextResponse.json({ error: `${f.name}: use PNG, JPEG, WebP or HEIC` }, { status: 400 });
    if (f.size > MAX_BYTES) return NextResponse.json({ error: `${f.name} is over 15 MB` }, { status: 400 });
  }

  let song: { title: string; artist: string; sections: { id: string; name: string }[] };
  try {
    const res = await fetch(`${SHREDDY_URL}/api/songs/${encodeURIComponent(songId)}`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    song = await res.json();
  } catch (e) {
    return NextResponse.json({ error: `Couldn't reach Shreddy (${(e as Error).message}). Is it running?` }, { status: 502 });
  }
  const section = song.sections.find((s) => s.id === sectionId);
  if (!section) return NextResponse.json({ error: "Section not found in Shreddy" }, { status: 404 });

  const title = cleanTitle(song.title, song.artist);
  const slug = await freeSlug(slugify(title, section.name));
  const dir = lessonDir(slug);
  try {
    await mkdir(path.join(dir, "input"), { recursive: true });
    const inputs: string[] = [];
    for (const [i, f] of files.entries()) {
      const base = String(i + 1).padStart(2, "0");
      const file = path.join(dir, "input", base + EXT[f.type]);
      await writeFile(file, Buffer.from(await f.arrayBuffer()));
      if (EXT[f.type] === ".heic") {
        // Claude reads PNG/JPEG/WebP, not HEIC; macOS sips converts.
        await run("sips", ["-s", "format", "png", file, "--out", path.join(dir, "input", base + ".png")]);
        await rm(file);
        inputs.push(base + ".png");
      } else inputs.push(base + EXT[f.type]);
    }
    const now = new Date().toISOString();
    const meta: Meta = {
      slug,
      status: "queued",
      createdAt: now,
      updatedAt: now,
      songTitle: title,
      artist: song.artist,
      shreddy: { songId, sectionId, sectionName: section.name },
      inputs,
    };
    await writeJson(path.join(dir, "meta.json"), meta);
    startJob(slug);
    return NextResponse.json(meta, { status: 201 });
  } catch (e) {
    await rm(dir, { recursive: true, force: true });
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** "Eagles - Hotel California (Official Audio)" → "Hotel California". */
function cleanTitle(title: string, artist: string): string {
  let t = title.replace(/\s*[([][^)\]]*(official|audio|video|remaster|lyrics?)[^)\]]*[)\]]/gi, "").trim();
  if (artist && t.toLowerCase().startsWith(artist.toLowerCase() + " - ")) t = t.slice(artist.length + 3);
  return t.trim() || title;
}
