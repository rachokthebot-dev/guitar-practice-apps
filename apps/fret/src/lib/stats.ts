import { prisma } from "@/lib/prisma";
import { RECENT, type History } from "@/lib/picker";

export interface SessionSummary { id: string; mode: string; at: string; n: number; right: number; medianMs: number | null }

/** Recent answers per position (for the picker and the heatmap) and a list of past sessions. */
export async function loadStats() {
  const rows = await prisma.attempt.findMany({ orderBy: { createdAt: "asc" } });
  const history: History = {};
  for (const r of rows) (history[`${r.string}:${r.fret}`] ??= []).push({ correct: r.correct, ms: r.ms });
  for (const k in history) history[k] = history[k].slice(-RECENT);

  const bySession = new Map<string, typeof rows>();
  for (const r of rows) bySession.set(r.sessionId, [...(bySession.get(r.sessionId) ?? []), r]);
  const sessions: SessionSummary[] = [...bySession.entries()].map(([id, rs]) => {
    const right = rs.filter((r) => r.correct).map((r) => r.ms).sort((a, b) => a - b);
    return {
      id, mode: rs[0].mode, at: rs[0].createdAt.toISOString(), n: rs.length, right: right.length,
      medianMs: right.length ? right[right.length >> 1] : null,
    };
  }).reverse();
  return { history, sessions, total: rows.length };
}
