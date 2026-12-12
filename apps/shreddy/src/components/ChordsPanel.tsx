"use client";

import { useState } from "react";
import { CaretDownIcon, CaretUpIcon, MusicNotesIcon } from "@phosphor-icons/react";
import { formatChord, formatKey, keyUsesFlats, type ChordChart } from "@/lib/chord-chart";

interface ChordsPanelProps {
  chart: ChordChart | null;
  state: string; // pending | processing | ready | error
  semitones: number; // the player's pitch shift, so chords match what you hear
  currentTime: number;
  onSeek: (sec: number) => void;
  onLoopBar: (startSec: number, endSec: number) => void;
}

const LONG_PRESS_MS = 450;

/** Bar chart per section: tap a bar to jump there, press and hold to loop it. Follows pitch shift. */
export function ChordsPanel({ chart, state, semitones, currentTime, onSeek, onLoopBar }: ChordsPanelProps) {
  const [open, setOpen] = useState(true);
  const [pressTimer, setPressTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const ready = state === "ready" && chart && chart.sections.length > 0;
  const flats = chart ? keyUsesFlats(chart.tonic + semitones, chart.minor) : false;

  function press(start: number, end: number) {
    setPressTimer(setTimeout(() => { setPressTimer(null); onLoopBar(start, end); }, LONG_PRESS_MS));
  }
  function release(start: number) {
    if (pressTimer) { clearTimeout(pressTimer); setPressTimer(null); onSeek(start); } // short tap; a hold already looped
  }
  function cancel() {
    if (pressTimer) { clearTimeout(pressTimer); setPressTimer(null); }
  }

  return (
    <div className="bg-card border border-border rounded-xl p-3">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 text-sm font-semibold text-foreground w-full">
        <MusicNotesIcon className="size-4 text-muted-foreground" />
        Chords
        {ready && (
          <span className="text-xs text-muted-foreground font-normal ml-1">
            key {formatKey(chart, semitones)}
            {semitones !== 0 && ` (${semitones > 0 ? "+" : ""}${semitones})`}
          </span>
        )}
        {open ? <CaretUpIcon className="size-4 text-muted-foreground ml-auto" /> : <CaretDownIcon className="size-4 text-muted-foreground ml-auto" />}
      </button>

      {open && !ready && (
        <p className="mt-3 text-xs text-muted-foreground">
          {state === "processing" ? "Detecting chords…" : state === "error" ? "Chord detection failed — try Re-analyze." : "No chords yet — Re-analyze the song to detect them."}
        </p>
      )}

      {open && ready && (
        <div className="mt-3 space-y-3">
          {chart.sections.map((s) => (
            <div key={`${s.name}-${s.start}`}>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">{s.name}</div>
              <div className="grid grid-cols-4 gap-1">
                {s.bars.map((b) => {
                  const now = currentTime >= b.start && currentTime < b.end;
                  return (
                    <button
                      key={b.start}
                      onPointerDown={() => press(b.start, b.end)}
                      onPointerUp={() => release(b.start)}
                      onPointerLeave={cancel}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`h-10 rounded-md border px-1 font-mono text-sm select-none touch-manipulation transition-colors ${
                        now ? "bg-primary/15 border-primary text-foreground" : "border-border bg-background text-foreground hover:bg-muted/50"
                      }`}
                    >
                      {b.chords.map((c) => formatChord(c, flats, semitones)).join("  ")}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground">Tap a bar to jump · hold to loop it</p>
        </div>
      )}
    </div>
  );
}
