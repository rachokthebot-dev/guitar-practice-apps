import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Save the close-of-session lines for one day. */
export async function PUT(req: Request) {
  const body = (await req.json()) as Record<string, unknown>;
  const dayId = body.dayId;
  if (typeof dayId !== "string" || !/^w\d{2}d\d$/.test(dayId)) {
    return NextResponse.json({ error: "bad dayId" }, { status: 400 });
  }
  const text = (k: string) => (typeof body[k] === "string" ? (body[k] as string).slice(0, 2000) : "");
  const data = { learned: text("learned"), fixedError: text("fixedError"), nextQuestion: text("nextQuestion") };
  await prisma.journal.upsert({ where: { dayId }, create: { dayId, ...data }, update: data });
  return NextResponse.json({ ok: true });
}
