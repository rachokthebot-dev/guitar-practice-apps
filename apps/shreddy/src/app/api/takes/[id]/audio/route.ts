import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { TAKES_DIR } from "@/lib/paths";
import { ID, TAKE_FILE } from "@/lib/tone-takes";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, file = req.nextUrl.searchParams.get("file") ?? "";
  if (!ID.test(id) || !TAKE_FILE.test(file)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    return new NextResponse(new Uint8Array(await readFile(path.join(TAKES_DIR, id, file))), { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
