import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { helixQuery, putPresetBack } from "@/lib/tone-takes";
import { loadSongPreset } from "@/lib/tone-match";

export const dynamic = "force-dynamic";
const answer = (p: Promise<unknown>) => p.then((o) => NextResponse.json(o), (e: Error) => NextResponse.json({ error: e.message }, { status: 503 }));

/** The loaded preset and setlist names, or one setlist's preset names with ?setlist=N. */
export async function GET(req: NextRequest) {
  const setlist = req.nextUrl.searchParams.get("setlist");
  if (setlist !== null && !/^\d{1,2}$/.test(setlist)) return NextResponse.json({ error: "Invalid setlist" }, { status: 400 });
  return answer(helixQuery(setlist === null ? ["state"] : ["presets", setlist]));
}

const body = z.discriminatedUnion("action", [z.object({ action: z.literal("song-preset"), songId: z.string() }), z.object({ action: z.literal("put-back") })]);

/** Loads the song's preset on Record (made in an unused slot the first time), or puts the previous preset back. */
export async function POST(req: NextRequest) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  return answer(b.data.action === "song-preset" ? loadSongPreset(b.data.songId) : putPresetBack());
}
