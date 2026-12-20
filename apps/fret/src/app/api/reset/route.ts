import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Reset the heatmap: from now on only new answers count. Nothing is deleted. */
export async function POST() {
  const r = await prisma.reset.create({ data: {} });
  return NextResponse.json({ ok: true, at: r.at.toISOString() });
}

/** Undo the latest reset: the answers before it count again. */
export async function DELETE() {
  const last = await prisma.reset.findFirst({ orderBy: { at: "desc" } });
  if (last) await prisma.reset.delete({ where: { id: last.id } });
  return NextResponse.json({ ok: true });
}
