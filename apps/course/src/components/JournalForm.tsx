"use client";

import { useState } from "react";
import { useT } from "@/i18n/LangProvider";

type Fields = { learned: string; fixedError: string; nextQuestion: string };

const KEYS: (keyof Fields)[] = ["learned", "fixedError", "nextQuestion"];

export function JournalForm({ dayId, initial }: { dayId: string; initial: Fields }) {
  const [f, setF] = useState<Fields>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const { t } = useT();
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
      {KEYS.map((k, i) => { const [label, ph] = t.journal.fields[i]; return (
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
      ); })}
      <p className="text-xs text-muted-foreground h-4" aria-live="polite">
        {state === "saving" ? t.journal.saving : state === "saved" ? t.journal.saved : state === "error" ? t.journal.error : t.journal.idle}
      </p>
    </div>
  );
}
