"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@phosphor-icons/react";

/** A tick box backed by the Check table. Optimistic; the page refreshes to recount progress. */
export function CheckToggle({ id, done, label }: { id: string; done: boolean; label: string }) {
  const [on, setOn] = useState(done);
  // follow the server when something else (the session panel) ticks this block
  useEffect(() => setOn(done), [done]);
  const [, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={async () => {
        const next = !on;
        setOn(next);
        const r = await fetch("/api/check", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id, done: next }),
        });
        if (!r.ok) setOn(!next);
        start(() => router.refresh());
      }}
      className={`size-11 sm:size-9 shrink-0 rounded-full border-2 grid place-items-center transition-all duration-300 ease-spring active:scale-90 ${
        on ? "bg-emerald-500 border-emerald-500 text-white" : "border-border hover:border-muted-foreground"
      }`}
    >
      {on && <CheckIcon className="size-5" weight="bold" />}
    </button>
  );
}
