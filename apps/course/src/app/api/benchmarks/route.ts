import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { METRICS } from "@/content/benchmarks";

/** Log one benchmark result. */
export async function POST(req: Request) {
  const { week, metric, value, note } = (await req.json()) as Record<string, unknown>;
  const ok =
    typeof week === "number" && Number.isInteger(week) && week >= 0 && week <= 12 &&
    typeof metric === "string" && METRICS.some((m) => m.id === metric) &&
    typeof value === "number" && Number.isFinite(value);
  if (!ok) return NextResponse.json({ error: "bad benchmark" }, { status: 400 });
  const row = await prisma.benchmark.create({
    data: { week: week as number, metric: metric as string, value: value as number, note: typeof note === "string" ? note.slice(0, 500) : "" },
  });
  return NextResponse.json(row);
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "no id" }, { status: 400 });
  await prisma.benchmark.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
