import { NextResponse } from "next/server";
import { isRunning, startJob } from "@/lib/job";
import { isSlug, readMeta, updateMeta } from "@/lib/store";

/** Re-run a lesson's job. ?mode=reteach keeps the notes and rewrites only the explanations. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSlug(slug) || !(await readMeta(slug))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (isRunning(slug)) return NextResponse.json({ error: "Already running" }, { status: 409 });
  await updateMeta(slug, { status: "queued", error: undefined, stage: undefined });
  startJob(slug, new URL(req.url).searchParams.get("mode") === "reteach" ? "reteach" : "full");
  return NextResponse.json({ ok: true });
}
