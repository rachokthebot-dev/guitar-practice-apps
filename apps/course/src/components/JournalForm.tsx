"use client";

import { useState } from "react";

type Fields = { learned: string; fixedError: string; nextQuestion: string };

const LABELS: [keyof Fields, string, string][] = [
  ["learned", "What I learned, in one sentence", "e.g. E–F and B–C are the only natural half steps"],
  ["fixedError", "The one error I found and fixed", "e.g. kept calling fret 7 on string 6 an A"],
  ["nextQuestion", "Tomorrow's first question", "e.g. Where are all the C's on strings 6 and 5?"],
];

export function JournalForm({ dayId, initial }: { dayId: string; initial: Fields }) {
  const [f, setF] = useState<Fields>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save() {
    setState("saving");
    const r = await fetch("/api/journal", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dayId, ...f }),
    });
    setState(r.ok ? "saved" : "error");
  }
  return (
    <div className="mt-4 space-y-3">
      {LABELS.map(([k, label, ph]) => (
        <label key={k} className="block">
          <span className="text-sm font-medium">{label}</span>
          <input
            value={f[k]}
            onChange={(e) => { setF({ ...f, [k]: e.target.value }); setState("idle"); }}
            onBlur={save}
            placeholder={ph}
            className="mt-1 w-full h-11 px-4 rounded-2xl bg-background border border-border text-base focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      ))}
      <p className="text-xs text-muted-foreground h-4" aria-live="polite">
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Couldn't save — check the connection" : "Saves when you leave a field"}
      </p>
    </div>
  );
}
