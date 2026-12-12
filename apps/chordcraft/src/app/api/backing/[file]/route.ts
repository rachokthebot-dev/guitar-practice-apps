import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { BACKING_DIR } from "@/lib/backing-dir";

// Tracks are short (20-60 s mp3), so read whole and slice; Range support is required by iPad Safari.
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{10}\.mp3$/.test(file)) return NextResponse.json({ error: "bad file" }, { status: 400 });
  let buf: Buffer;
  try {
    buf = await readFile(path.join(BACKING_DIR, file));
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400" };
  const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range") ?? "");
  if (!m) return new NextResponse(new Uint8Array(buf), { headers: { ...headers, "Content-Length": String(buf.length) } });
  const start = Number(m[1]), end = m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
  if (start >= buf.length || start > end) {
    return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${buf.length}` } });
  }
  return new NextResponse(new Uint8Array(buf.subarray(start, end + 1)), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${buf.length}`, "Content-Length": String(end - start + 1) },
  });
}
