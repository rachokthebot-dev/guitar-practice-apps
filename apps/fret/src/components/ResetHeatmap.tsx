"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";

/**
 * Two-step reset (a stray tap can't wipe weeks of practice), and an undo
 * while the reset is the latest one. Session history is never touched.
 */
export function ResetHeatmap({ resetAt }: { resetAt: string | null }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const call = async (method: "POST" | "DELETE") => {
    await fetch("/api/reset", { method });
    setConfirming(false);
    start(() => router.refresh());
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {confirming ? (
        <>
          <span className="text-muted-foreground">Start the heatmap from scratch? Your session history stays.</span>
          <button disabled={pending} onClick={() => call("POST")} className="h-11 px-4 rounded-full bg-red-500 text-white font-semibold">Reset</button>
          <button onClick={() => setConfirming(false)} className="h-11 px-4 rounded-full border border-border font-semibold">Cancel</button>
        </>
      ) : (
        <button onClick={() => setConfirming(true)} className="h-11 px-4 rounded-full border border-border font-semibold inline-flex items-center gap-1.5">
          <ArrowCounterClockwiseIcon className="size-4" /> Reset heatmap
        </button>
      )}
      {resetAt && !confirming && (
        <span className="text-muted-foreground">
          Counting from {new Date(resetAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.{" "}
          <button disabled={pending} onClick={() => call("DELETE")} className="font-semibold text-primary underline-offset-2 hover:underline">Undo reset</button>
        </span>
      )}
    </div>
  );
}
