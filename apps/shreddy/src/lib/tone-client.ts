// Browser-side helpers shared by the Tone match recorder and panel.
import { useEffect } from "react";

export const API = "/shreddy/api";
export const PILL = "h-11 px-4 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold active:scale-95 transition-transform disabled:opacity-40";

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${url}`, init);
  const b = await r.json().catch(() => ({ error: `Error ${r.status}` }));
  if (!r.ok) throw new Error(b.error ?? `Error ${r.status}`);
  return b as T;
}
export const post = <T,>(url: string, body: unknown) => call<T>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/**
 * Refreshes while `on`, each check waiting for the one before. (SWR's own refreshInterval stalls when the page
 * redraws faster than it polls, and overlapping refreshes cancel each other when replies are slow.)
 */
export function usePoll(on: boolean, ms: number, refresh: () => Promise<unknown>) {
  useEffect(() => {
    if (!on) return;
    let live = true;
    void (async () => {
      while (live) {
        await new Promise((r) => setTimeout(r, ms));
        if (live) await refresh().catch(() => {});
      }
    })();
    return () => { live = false; };
  }, [on, ms, refresh]);
}
