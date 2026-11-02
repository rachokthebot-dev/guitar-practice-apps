import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Tick or untick one box: a day block ("w01d1:ear") or a setup task ("setup:anki"). */
export async function PUT(req: Request) {
  const { id, done } = (await req.json()) as { id?: unknown; done?: unknown };
  if (typeof id !== "string" || !/^(w\d{2}d\d:[a-z0-9-]+|setup:[a-z0-9-]+)$/.test(id) || typeof done !== "boolean") {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }
  if (done) await prisma.check.upsert({ where: { id }, create: { id }, update: {} });
  else await prisma.check.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
