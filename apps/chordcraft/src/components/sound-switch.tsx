"use client";

import { useEffect } from "react";
import { loadPiano, setSound, useSound } from "@/lib/piano";

export function SoundSwitch({ className = "" }: { className?: string }) {
  const sound = useSound();
  useEffect(() => { if (sound === "piano") void loadPiano(); }, [sound]);
  return (
    <div role="group" aria-label="Chord sound" className={`flex p-0.5 rounded-full bg-muted text-sm font-semibold ${className}`}>
      {(["piano", "synth"] as const).map((s) => (
        <button key={s} aria-pressed={sound === s} onClick={() => setSound(s)}
          className={`h-10 px-3.5 rounded-full capitalize transition-colors ${sound === s ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
          {s}
        </button>
      ))}
    </div>
  );
}
