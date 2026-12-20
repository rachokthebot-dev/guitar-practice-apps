import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { TABS_DIR } from "@/lib/tabs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  try {
    return NextResponse.json(JSON.parse(await readFile(path.join(TABS_DIR, `${id}.json`), "utf-8")));
  } catch {
    return NextResponse.json({ error: "no tab" }, { status: 404 });
  }
}
