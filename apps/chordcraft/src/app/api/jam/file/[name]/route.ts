import { NextResponse } from "next/server";
import path from "path";
import { JAM_DIR } from "@/lib/backing-dir";
import { serveMp3 } from "@/lib/serve-mp3";

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{10}-(exact|ace)\.mp3$/.test(name)) return NextResponse.json({ error: "bad file" }, { status: 400 });
  return serveMp3(path.join(JAM_DIR, name), request);
}
