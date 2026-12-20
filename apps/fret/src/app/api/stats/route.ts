import { NextResponse } from "next/server";
import { loadStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

export async function GET() {
  const { history, sessions } = await loadStats();
  // recent sessions: the summary compares a new session with the last one of its mode
  return NextResponse.json({ history, sessions: sessions.slice(0, 20) });
}
