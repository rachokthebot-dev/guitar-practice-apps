import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isLayout } from "@/lib/guitars";

export const dynamic = "force-dynamic";
const body = z.object({ name: z.string().trim().min(1).max(60), layout: z.string().refine(isLayout) });

export async function GET() {
  return NextResponse.json(await prisma.guitar.findMany({ orderBy: { createdAt: "asc" } }));
}

export async function POST(req: NextRequest) {
  const b = body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Give the guitar a name and pickups" }, { status: 400 });
  return NextResponse.json(await prisma.guitar.create({ data: b.data }), { status: 201 });
}
