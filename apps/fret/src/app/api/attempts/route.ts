import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PC_NAMES, pcAt } from "@/lib/fretboard";

const MODES = ["name", "find", "mic"];

/** Record one answer. The note is derived here from string and fret, not trusted from the client. */
export async function POST(req: Request) {
  const b = (await req.json()) as Record<string, unknown>;
  const { sessionId, mode, string, fret, correct, ms } = b;
  if (
    typeof sessionId !== "string" || !/^[a-z0-9-]{8,64}$/.test(sessionId) ||
    typeof mode !== "string" || !MODES.includes(mode) ||
    !Number.isInteger(string) || (string as number) < 1 || (string as number) > 6 ||
    !Number.isInteger(fret) || (fret as number) < 0 || (fret as number) > 24 ||
    typeof correct !== "boolean" || !Number.isFinite(ms) || (ms as number) < 0 || (ms as number) > 600000
  ) {
    return NextResponse.json({ error: "bad attempt" }, { status: 400 });
  }
  const p = { string: string as number, fret: fret as number };
  await prisma.attempt.create({
    data: { sessionId, mode, string: p.string, fret: p.fret, note: PC_NAMES[pcAt(p)], correct, ms: Math.round(ms as number) },
  });
  return NextResponse.json({ ok: true });
}
