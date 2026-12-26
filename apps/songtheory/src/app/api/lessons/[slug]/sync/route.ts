import { NextRequest, NextResponse } from "next/server";
import { isSlug, readMeta } from "@/lib/store";
import { makeSync, nudgeLick, readSync } from "@/lib/sync";

type Ctx = { params: Promise<{ slug: string }> };
const missing = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  return isSlug(slug) ? NextResponse.json(await readSync(slug)) : missing();
}

/** Line the lesson up with the recording, in the background; poll GET. */
export async function POST(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!isSlug(slug) || (await readMeta(slug))?.status !== "ready") return missing();
  void makeSync(slug);
  return NextResponse.json({ status: "working" }, { status: 202 });
}

/** { lick, nudge }: shift one lick's timing. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const { lick, nudge } = await req.json().catch(() => ({}));
  if (!isSlug(slug)) return missing();
  if (!Number.isInteger(lick) || !Number.isFinite(nudge)) return NextResponse.json({ error: "Need lick and nudge" }, { status: 400 });
  const s = await nudgeLick(slug, lick, nudge);
  return s ? NextResponse.json(s) : missing();
}
