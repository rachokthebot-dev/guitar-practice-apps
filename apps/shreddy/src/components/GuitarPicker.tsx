"use client";

import { useState } from "react";
import useSWR from "swr";
import { Input } from "@music-apps/ui";
import { LAYOUTS, pickupsOf, type Guitar, type Layout } from "@/lib/guitars";
import { PILL, call, post } from "@/lib/tone-client";

const KEY = "shreddy.toneGuitar"; // {guitar: id, pickups: {id: pickup}}
const SELECT = "h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-base";
interface Saved { guitar?: string; pickups?: Record<string, string> }
const read = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };

/** The guitar and pickup for the next take, remembered on this device. */
export function useGuitar() {
  const { data: guitars, mutate, error } = useSWR<Guitar[]>("/guitars", call);
  const [saved, setSaved] = useState<Saved>(read);
  const [form, setForm] = useState<"" | "add" | "edit">("");
  const guitar = guitars?.find((g) => g.id === saved.guitar) ?? guitars?.[0];
  const options = guitar ? pickupsOf(guitar) : [], kept = guitar && saved.pickups?.[guitar.id];
  const pickup = kept && options.includes(kept) ? kept : options[0];
  function choose(id: string, p?: string) {
    const next = { guitar: id, pickups: { ...saved.pickups, ...(p ? { [id]: p } : {}) } };
    setSaved(next); localStorage.setItem(KEY, JSON.stringify(next));
  }
  return { guitars, guitar, pickup, options, choose, mutate, error, form, setForm };
}

function GuitarForm({ guitar, onDone, onSaved }: { guitar?: Guitar; onDone: () => void; onSaved: (g?: Guitar) => Promise<void> }) {
  const [name, setName] = useState(guitar?.name ?? "");
  const [layout, setLayout] = useState<Layout>(guitar?.layout ?? "SSS");
  const [error, setError] = useState("");
  async function run(fn: () => Promise<Guitar | undefined>) {
    setError("");
    try { await onSaved(await fn()); onDone(); } catch (e) { setError((e as Error).message); }
  }
  const put = (g: Guitar) => call<Guitar>(`/guitars/${g.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, layout }) });
  return (
    <form className="space-y-3 rounded-2xl border border-border bg-background/60 p-3" onSubmit={(e) => { e.preventDefault(); void run(() => (guitar ? put(guitar) : post<Guitar>("/guitars", { name, layout }))); }}>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-medium space-y-1"><span>Name</span><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Strat" maxLength={60} autoFocus className="h-11 text-base" /></label>
        <label className="text-sm font-medium space-y-1"><span>Pickups</span>
          <select value={layout} onChange={(e) => setLayout(e.target.value as Layout)} className={SELECT}>
            {Object.entries(LAYOUTS).map(([k, l]) => <option key={k} value={k}>{l.name}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={!name.trim()} className={`${PILL} bg-primary text-primary-foreground`}>Save guitar</button>
        <button type="button" onClick={onDone} className={`${PILL} text-muted-foreground`}>Cancel</button>
        {guitar && <button type="button" onClick={() => { if (confirm(`Delete ${guitar.name}? Takes you recorded with it stay.`)) void run(async () => { await call(`/guitars/${guitar.id}`, { method: "DELETE" }); return undefined; }); }} className={`${PILL} text-destructive ml-auto`}>Delete</button>}
      </div>
    </form>
  );
}

export function GuitarPicker({ g }: { g: ReturnType<typeof useGuitar> }) {
  const { form, setForm } = g;
  if (g.error) return <p className="text-sm text-destructive">Couldn&apos;t load your guitars.</p>;
  if (!g.guitars) return <p className="h-11 text-sm text-muted-foreground">Loading your guitars…</p>;
  if (form) return <GuitarForm key={form} guitar={form === "edit" ? g.guitar : undefined} onDone={() => setForm("")} onSaved={async (saved) => { if (saved) g.choose(saved.id); await g.mutate(); }} />;
  if (!g.guitar) return <button onClick={() => setForm("add")} className={`${PILL} border border-border`}>Add your guitar</button>;
  return (
    <div className="grid grid-cols-[2fr_3fr] gap-2">
      <label className="min-w-0 text-xs text-muted-foreground"><span>Guitar</span>
        <select value={g.guitar.id} onChange={(e) => (e.target.value === "add" || e.target.value === "edit" ? setForm(e.target.value) : g.choose(e.target.value))} className={`${SELECT} text-foreground`}>
          {g.guitars.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          <option value="edit">Edit {g.guitar.name}…</option>
          <option value="add">Add a guitar…</option>
        </select>
      </label>
      <label className="min-w-0 text-xs text-muted-foreground"><span>Pickup</span>
        <select value={g.pickup} onChange={(e) => g.choose(g.guitar!.id, e.target.value)} className={`${SELECT} text-foreground`}>
          {g.options.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
    </div>
  );
}
