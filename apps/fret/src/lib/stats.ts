import { prisma } from "@/lib/prisma";
import { RECENT, type History } from "@/lib/picker";
import { intervalKey } from "@/lib/intervals";

/** A session ended after a few answers isn't one to list, chart or compare the next one with (its answers still count on the heatmap). */
const MIN_ANSWERS = 5;

export interface SessionSummary { id: string; mode: string; at: string; n: number; right: number; medianMs: number | null }

/**
 * Recent answers per position (for the picker and the heatmap), per interval
 * (keyed "i:<semitones>", for the interval picker) and a list of past sessions. The heatmap and picker start again from the latest reset;
 * the session list keeps everything.
 */
export async function loadStats() {
  const [rows, reset] = await Promise.all([
    prisma.attempt.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.reset.findFirst({ orderBy: { at: "desc" } }),
  ]);
  const since = reset?.at ?? null;
  const history: History = {};
  for (const r of rows) {
    if (since && r.createdAt <= since) continue;
    // an interval answer is about the interval, not about knowing the note at that fret
    const k = r.mode === "interval" ? intervalKey(r.interval ?? 0) : `${r.string}:${r.fret}`;
    (history[k] ??= []).push({ correct: r.correct, ms: r.ms });
  }
  for (const k in history) history[k] = history[k].slice(-RECENT);

  const bySession = new Map<string, typeof rows>();
  for (const r of rows) bySession.set(r.sessionId, [...(bySession.get(r.sessionId) ?? []), r]);
  const sessions: SessionSummary[] = [...bySession.entries()].filter(([, rs]) => rs.length >= MIN_ANSWERS).map(([id, rs]) => {
    const right = rs.filter((r) => r.correct).map((r) => r.ms).sort((a, b) => a - b);
    return {
      id, mode: rs[0].mode, at: rs[0].createdAt.toISOString(), n: rs.length, right: right.length,
      medianMs: right.length ? right[right.length >> 1] : null,
    };
  }).reverse();
  const counted = since ? rows.filter((r) => r.createdAt > since).length : rows.length;
  return { history, sessions, total: counted, resetAt: since ? since.toISOString() : null };
}
