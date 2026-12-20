"use client";

import { useState, useSyncExternalStore } from "react";
import { CaretDownIcon, CaretUpIcon, MusicNotesIcon } from "@phosphor-icons/react";
import { formatChord, formatKey, keyUsesFlats, romanNumeral, type ChordChart } from "@/lib/chord-chart";

interface ChordsPanelProps {
  chart: ChordChart | null;
  state: string; // pending | processing | ready | error
  semitones: number; // the player's pitch shift, so chords match what you hear
  currentTime: number;
  onSeek: (sec: number) => void;
  onLoopBar: (startSec: number, endSec: number) => void;
}

const LONG_PRESS_MS = 450;

// A remembered on/off setting in localStorage, read without a hydration mismatch (server renders the default).
function useStoredFlag(key: string, on: string): [boolean, (v: boolean) => void] {
  const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener(`local:${key}`, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(`local:${key}`, cb); }; };
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key) === on, () => false);
  const set = (v: boolean) => { localStorage.setItem(key, v ? on : ""); window.dispatchEvent(new Event(`local:${key}`)); };
  return [value, set];
}


/** Bar chart per section: tap a bar to jump there, press and hold to loop it. Follows pitch shift. */
export function ChordsPanel({ chart, state, semitones, currentTime, onSeek, onLoopBar }: ChordsPanelProps) {
  // collapsed by default; opening it is remembered across songs
  const [open, setOpen] = useStoredFlag("shreddy.chordsOpen", "open");
  // chord names or their roles in the key (I–V); remembered across songs
  const [roman, setLabels] = useStoredFlag("shreddy.chordLabels", "roman");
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
    <div className="bg-card border border-border rounded-xl p-3 mb-3">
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
      {open && ready && (
        <div className="mt-2 flex">
          <div className="flex bg-muted rounded-lg p-0.5 text-xs font-semibold">
            <button onClick={() => setLabels(false)} className={`h-7 px-2.5 rounded-md ${!roman ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Chords</button>
            <button onClick={() => setLabels(true)} className={`h-7 px-2.5 rounded-md ${roman ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>I–V</button>
          </div>
        </div>
      )}

      {open && !ready && (
        <p className="mt-3 text-xs text-muted-foreground">
          {state === "processing" ? "Detecting chords…" : state === "error" ? "Chord detection failed — try Re-analyze." : "No chords yet — Re-analyze the song to detect them."}
        </p>
      )}

      {open && ready && (
        <div className="mt-3">
          {/* Lead-sheet layout: section name on the left, bars in a fixed grid (4 per row, 8 on wide screens) so bar
              lines line up across sections; thin rows, chords left-aligned after each bar line. */}
          <div className="space-y-1.5 font-mono text-sm">
            {chart.sections.map((s) => (
              <div key={`${s.name}-${s.start}`} className="flex items-start gap-2">
                <div className="w-20 md:w-24 shrink-0 pt-1 font-sans text-[11px] leading-5 uppercase tracking-wide text-muted-foreground truncate" title={s.name}>
                  {s.name}
                </div>
                <div className="flex-1 grid grid-cols-4 md:grid-cols-8 gap-y-1 pl-px">
                  {s.bars.map((b) => {
                    const now = currentTime >= b.start && currentTime < b.end;
                    return (
                      <button
                        key={b.start}
                        onPointerDown={() => press(b.start, b.end)}
                        onPointerUp={() => release(b.start)}
                        onPointerLeave={cancel}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`-ml-px h-7 border-x border-border/80 pl-1.5 pr-1 text-left whitespace-nowrap overflow-hidden text-ellipsis select-none touch-manipulation transition-colors ${
                          now ? "bg-primary/15 font-semibold text-foreground" : "text-foreground hover:bg-muted/60"
                        }`}
                      >
                        {b.chords.map((c) => (roman ? romanNumeral(c, chart.tonic, chart.minor) : formatChord(c, flats, semitones))).join(" ")}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">Tap a bar to jump · hold to loop it</p>
        </div>
      )}
    </div>
  );
}
