import { NextResponse } from "next/server";
import { readFile } from "fs/promises";

/** Serve a short mp3 whole or by byte range (iPad Safari needs Range). */
export async function serveMp3(filePath: string, request: Request): Promise<NextResponse> {
  let buf: Buffer;
  try {
    buf = await readFile(filePath);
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
