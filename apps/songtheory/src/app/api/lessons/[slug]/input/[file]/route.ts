import { readFile } from "fs/promises";
import path from "path";
import { isSlug, lessonDir } from "@/lib/store";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };

/** The screenshots a lesson was made from, so the reader can check the reading. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const { slug, file } = await params;
  const type = TYPES[path.extname(file)];
  if (!isSlug(slug) || !type || path.basename(file) !== file) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(lessonDir(slug), "input", file));
    return new Response(new Uint8Array(buf), { headers: { "content-type": type, "cache-control": "private, max-age=3600" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
