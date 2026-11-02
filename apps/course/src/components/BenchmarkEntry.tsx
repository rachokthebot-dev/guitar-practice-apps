"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TrashIcon } from "@phosphor-icons/react";

export function BenchmarkForm({ metric, unit, min, max, step, defaultWeek }: { metric: string; unit: string; min: number; max: number; step: number; defaultWeek: number }) {
  const [week, setWeek] = useState(defaultWeek);
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  async function save() {
    const v = Number(value);
    if (value === "" || !Number.isFinite(v) || v < min || v > max) { setErr(`Enter a number from ${min} to ${max}`); return; }
    setErr("");
    const r = await fetch("/api/benchmarks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ week, metric, value: v }) });
    if (!r.ok) { setErr("Couldn't save"); return; }
    setValue("");
    start(() => router.refresh());
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-muted-foreground">Week
        <select value={week} onChange={(e) => setWeek(Number(e.target.value))} className="mt-1 block h-11 px-3 rounded-2xl bg-background border border-border text-base text-foreground">
          {Array.from({ length: 13 }, (_, i) => <option key={i} value={i}>{i === 0 ? "0 (baseline)" : i}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted-foreground flex-1 min-w-28">Result ({unit})
        <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} step={step}
          className="mt-1 block w-full h-11 px-4 rounded-2xl bg-background border border-border text-base text-foreground" />
      </label>
      <button onClick={save} disabled={pending} className="h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">Log</button>
      {err && <p className="w-full text-sm text-red-500">{err}</p>}
    </div>
  );
}

export function DeleteEntry({ id }: { id: string }) {
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <button
      aria-label="Delete this result"
      onClick={async () => { await fetch(`/api/benchmarks?id=${encodeURIComponent(id)}`, { method: "DELETE" }); start(() => router.refresh()); }}
      className="size-8 grid place-items-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
    >
      <TrashIcon className="size-4" />
    </button>
  );
}
