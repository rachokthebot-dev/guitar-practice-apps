import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { AUDIO_DIR } from "@/lib/paths";
import { prisma } from "@/lib/prisma";
import { ensureGuitarStem } from "@/lib/process-stems";

/** Starts separating the record's guitar in the background, so it's ready by the time a take is matched. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, song = await prisma.song.findUnique({ where: { id } });
  if (!song?.normalizedAudioPath) return NextResponse.json({ error: "Song not found" }, { status: 404 });
  ensureGuitarStem(id, path.join(AUDIO_DIR, path.basename(song.normalizedAudioPath))).catch((e) => console.error(`[guitar stem ${id}]`, e)); // the match tries again and reports
  return NextResponse.json({ ok: true }, { status: 202 });
}
