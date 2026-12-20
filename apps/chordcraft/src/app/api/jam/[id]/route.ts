import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { JAM_DIR } from "@/lib/backing-dir";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{10}$/.test(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  try {
    return NextResponse.json(JSON.parse(await readFile(path.join(JAM_DIR, `${id}.json`), "utf-8")), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ id, state: "starting" }, { headers: { "Cache-Control": "no-store" } });
  }
}
