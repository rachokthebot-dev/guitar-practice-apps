import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { busy, getTake } from "@/lib/tone-takes";
import { chooseVersion, startMatch, startTweak, startWrite } from "@/lib/tone-match";
import { ROLES } from "@/lib/tone-path";

const index = z.number().int().min(0).max(2);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("match") }),
  z.object({ action: z.literal("write") }),
  z.object({ action: z.literal("tweak"), index, gain: z.number().min(0).max(1), comp: z.boolean(), gate: z.boolean(), boost: z.boolean(), delay: z.boolean(), reverb: z.boolean() }),
  z.object({ action: z.literal("choose"), index, role: z.enum(ROLES) }),
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { id } = await params;
  try {
    if (b.data.action === "match") return NextResponse.json(await startMatch(id), { status: 202 });
    if (b.data.action === "tweak") return NextResponse.json(await startTweak(id, b.data), { status: 202 });
    if (b.data.action === "write") return NextResponse.json(await startWrite(id), { status: 202 });
    const t = await getTake(id);
    if (!t) return NextResponse.json({ error: "Take not found" }, { status: 404 });
    if (busy() === id) throw new Error("Wait for this take to finish.");
    return NextResponse.json(await chooseVersion(t, b.data.index, b.data.role));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }
}
