import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { busy, deleteTake, getTake, startCompare } from "@/lib/tone-takes";

const body = z.object({ targets: z.array(z.object({ setlist: z.number().int().min(0).max(15), slot: z.number().int().min(0).max(127) })).max(16).nullable() });

/** Compares the take through the given presets, or the loaded one when targets is null. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    return NextResponse.json(await startCompare((await params).id, b.data.targets), { status: 202 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (busy() === id) return NextResponse.json({ error: "This take is in use. Wait for it to finish." }, { status: 409 });
  if (!(await getTake(id))) return NextResponse.json({ error: "Take not found" }, { status: 404 });
  await deleteTake(id);
  return NextResponse.json({ ok: true });
}
