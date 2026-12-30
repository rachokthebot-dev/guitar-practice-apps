import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { MAX_BPM, MIN_BPM, PATTERNS } from "@/lib/patterns";

/** The latest takes, newest first. */
export async function GET() {
  return NextResponse.json(await prisma.timingTake.findMany({ orderBy: { createdAt: "desc" }, take: 200 }));
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const int = (k: string, lo: number, hi: number) => Number.isInteger(b[k]) && (b[k] as number) >= lo && (b[k] as number) <= hi;
  if (!PATTERNS.some((p) => p.id === b.pattern) || !int("bpm", MIN_BPM, MAX_BPM) || !int("per", 1, 4) || !int("notes", 1, 400) || !int("played", 0, 400) ||
    !int("onTime", 0, 400) || !int("wrong", 0, 400) || !int("meanMs", -2000, 2000) || !int("spreadMs", 0, 2000) || typeof b.absolute !== "boolean")
    return NextResponse.json({ error: "bad take" }, { status: 400 });
  const { pattern, bpm, per, notes, played, onTime, wrong, meanMs, spreadMs, absolute } = b as Record<string, never>;
  return NextResponse.json(await prisma.timingTake.create({ data: { pattern, bpm, per, notes, played, onTime, wrong, meanMs, spreadMs, absolute } }));
}
