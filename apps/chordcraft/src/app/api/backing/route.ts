import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { BACKING_DIR } from "@/lib/backing-dir";


export async function GET() {
  try {
    const manifest = JSON.parse(await readFile(path.join(BACKING_DIR, "manifest.json"), "utf-8"));
    return NextResponse.json(manifest, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json([]); // nothing harvested yet
  }
}
