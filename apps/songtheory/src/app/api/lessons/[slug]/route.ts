import { NextResponse } from "next/server";
import { rm } from "fs/promises";
import { isRunning } from "@/lib/job";
import { isSlug, lessonDir, readLesson, readMeta } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isSlug(slug)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const meta = await readMeta(slug);
  if (!meta) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // A "working" job that isn't in this process was cut off by a restart.
  const stalled = meta.status === "working" && meta.source !== "session" && !isRunning(slug);
  return NextResponse.json({ meta: { ...meta, stalled }, lesson: meta.status === "ready" ? await readLesson(slug) : null });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isSlug(slug) || !(await readMeta(slug))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (isRunning(slug)) return NextResponse.json({ error: "Still being decoded" }, { status: 409 });
  await rm(lessonDir(slug), { recursive: true, force: true });
  return NextResponse.json({ ok: true });
}
