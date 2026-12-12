import { NextResponse } from "next/server";
import path from "path";
import { BACKING_DIR } from "@/lib/backing-dir";
import { serveMp3 } from "@/lib/serve-mp3";

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9]{10}\.mp3$/.test(file)) return NextResponse.json({ error: "bad file" }, { status: 400 });
  return serveMp3(path.join(BACKING_DIR, file), request);
}
