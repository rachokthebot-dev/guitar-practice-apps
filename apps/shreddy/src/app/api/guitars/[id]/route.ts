import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isLayout } from "@/lib/guitars";

const body = z.object({ name: z.string().trim().min(1).max(60), layout: z.string().refine(isLayout) });
const missing = () => NextResponse.json({ error: "Guitar not found" }, { status: 404 });

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Give the guitar a name and pickups" }, { status: 400 });
  const { id } = await params;
  const { count } = await prisma.guitar.updateMany({ where: { id }, data: b.data });
  return count ? NextResponse.json({ id, ...b.data }) : missing();
}

/** Takes keep the guitar's name as text, so they aren't affected. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { count } = await prisma.guitar.deleteMany({ where: { id: (await params).id } });
  return count ? NextResponse.json({ ok: true }) : missing();
}
