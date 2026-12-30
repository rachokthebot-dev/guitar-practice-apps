import { NextRequest, NextResponse } from "next/server";
import { addTake, isSlug, readLesson, readTakes, type LickTake } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };
const missing = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  return isSlug(slug) ? NextResponse.json(await readTakes(slug)) : missing();
}

/** One checked take of one lick. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const lesson = isSlug(slug) ? await readLesson(slug) : null;
  if (!lesson) return missing();
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const int = (k: string, lo: number, hi: number) => Number.isInteger(b[k]) && (b[k] as number) >= lo && (b[k] as number) <= hi;
  if (!int("lick", 0, lesson.licks.length - 1) || ![0.5, 0.75, 1].includes(b.speed as number) || !int("asked", 1, 400) || !int("played", 0, 400) || !int("onTime", 0, 400) || !int("wrong", 0, 400) || !int("meanMs", -2000, 2000) || !int("spreadMs", 0, 2000))
    return NextResponse.json({ error: "bad take" }, { status: 400 });
  const { lick, speed, asked, played, onTime, wrong, meanMs, spreadMs } = b as unknown as LickTake;
  return NextResponse.json(await addTake(slug, { at: new Date().toISOString(), lick, speed, asked, played, onTime, wrong, meanMs, spreadMs }));
}
