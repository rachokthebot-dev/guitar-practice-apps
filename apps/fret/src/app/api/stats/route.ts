import { NextResponse } from "next/server";
import { loadStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

export async function GET() {
  const { history } = await loadStats();
  return NextResponse.json({ history });
}
