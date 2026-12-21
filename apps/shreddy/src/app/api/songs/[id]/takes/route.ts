import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listTakes, startTake } from "@/lib/tone-takes";

export const dynamic = "force-dynamic";
const body = z.object({ sectionId: z.string(), pitch: z.number().int().min(-12).max(12), levelDb: z.number().min(-24).max(0) });

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return NextResponse.json(await listTakes((await params).id));
}

/** Starts recording; poll GET for its state. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    return NextResponse.json(await startTake((await params).id, b.data.sectionId, b.data.pitch, b.data.levelDb), { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }
}
