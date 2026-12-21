import { NextRequest, NextResponse } from "next/server";
import { bridgeProblem, busy, helixQuery } from "@/lib/tone-takes";

export const dynamic = "force-dynamic";

/** The loaded preset and setlist names, or one setlist's preset names with ?setlist=N. */
export async function GET(req: NextRequest) {
  const setlist = req.nextUrl.searchParams.get("setlist");
  if (setlist !== null && !/^\d{1,2}$/.test(setlist)) return NextResponse.json({ error: "Invalid setlist" }, { status: 400 });
  const problem = busy() ? "The Helix is busy with a take." : await bridgeProblem();
  if (problem) return NextResponse.json({ error: problem }, { status: 503 });
  try {
    return NextResponse.json(await helixQuery(setlist === null ? ["state"] : ["presets", setlist]));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 503 });
  }
}
