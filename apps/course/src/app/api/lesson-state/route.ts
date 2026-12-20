import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** The lesson bridge mirrors each chapter's engine state here (".v1"), and the reading position (".pos"). */
export async function PUT(req: Request) {
  const { key, value } = (await req.json()) as { key?: unknown; value?: unknown };
  if (typeof key !== "string" || !/^course\.ch\d{2}\.(v1|pos)$/.test(key) || typeof value !== "string") {
    return NextResponse.json({ error: "bad key or value" }, { status: 400 });
  }
  try {
    JSON.parse(value);
  } catch {
    return NextResponse.json({ error: "value is not JSON" }, { status: 400 });
  }
  await prisma.lessonState.upsert({ where: { key }, create: { key, value }, update: { value } });
  return NextResponse.json({ ok: true });
}
