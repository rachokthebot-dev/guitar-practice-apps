import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { helixQuery, putPresetBack, testSound } from "@/lib/tone-takes";
import { isSongPreset, loadSongPreset } from "@/lib/tone-match";

export const dynamic = "force-dynamic";
const answer = (p: Promise<unknown>) => p.then((o) => NextResponse.json(o), (e: Error) => NextResponse.json({ error: e.message }, { status: 503 }));

/** The loaded preset and setlist names (own: is it the preset of ?song=ID), or one setlist's preset names with ?setlist=N. */
export async function GET(req: NextRequest) {
  const setlist = req.nextUrl.searchParams.get("setlist");
  if (setlist !== null && !/^\d{1,2}$/.test(setlist)) return NextResponse.json({ error: "Invalid setlist" }, { status: 400 });
  if (setlist !== null) return answer(helixQuery(["presets", setlist]));
  const songId = req.nextUrl.searchParams.get("song");
  return answer(helixQuery(["state"]).then(async (o) => ({ ...o, own: songId ? await isSongPreset(songId, o) : false })));
}

const body = z.discriminatedUnion("action", [z.object({ action: z.literal("song-preset"), songId: z.string() }), z.object({ action: z.literal("put-back") }),
  z.object({ action: z.literal("test-sound"), songId: z.string(), sectionId: z.string(), pitch: z.number().int().min(-12).max(12), levelDb: z.number().min(-24).max(0) })]);

/** Loads the song's preset on Record (made in an unused slot the first time), or puts the previous preset back. */
export async function POST(req: NextRequest) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (b.data.action === "test-sound") return answer(testSound(b.data.songId, b.data.sectionId, b.data.pitch, b.data.levelDb));
  return answer(b.data.action === "song-preset" ? loadSongPreset(b.data.songId) : putPresetBack());
}
