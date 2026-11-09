"use client";

import { useState } from "react";
import Link from "next/link";
import { Fretboard, type Marker } from "./Fretboard";
import { PC_NAMES, isNatural, pcAt } from "@/lib/fretboard";
import { CAST, ROOMS } from "@/lib/notes";

// The four techniques from "Moonwalking with Einstein", as they apply here.
const TIPS: { title: string; body: string }[] = [
  { title: "Give it a colour", body: "A bare letter slips; a letter with a colour sticks. Every note keeps one colour everywhere: the neck, the answer buttons, the heatmap. After a while a yellow dot already says E." },
  { title: "Put it in a place", body: "The nut and the inlay dots (3, 5, 7, 9, 12) are the rooms of each string. Learn the note in each room first: that's 6 notes per string instead of 13." },
  { title: "Chunk the rest", body: "Every other fret is one or two steps from a room. When you miss, Fret Sprint tells you which room to count from — count from there, not from the nut." },
  { title: "Practise at the edge", body: "Getting comfortable is how progress stalls (the “OK plateau”). Review your weak spots, keep the clock in view and aim to beat your last session." },
];

export function Palace() {
  const [all, setAll] = useState(false);
  const markers: Marker[] = [];
  for (let string = 1; string <= 6; string++)
    for (let fret = 0; fret <= 12; fret++) {
      const pos = { string, fret }, pc = pcAt(pos);
      if (!(all ? isNatural(pc) : ROOMS.includes(fret))) continue;
      markers.push({ pos, pc, tone: "note", label: PC_NAMES[pc].split("/")[0] });
    }
  return (
    <>
      <section>
        <h1 className="text-[40px] leading-none font-bold tracking-tight">Memory palace</h1>
        <p className="text-muted-foreground mt-1">Memory champions don&apos;t have better memories: they attach what they learn to something vivid and put it in places they know. Here every note has a colour, and the neck is a building with a few rooms to start from.</p>
      </section>

      <section>
        <div className="grid grid-cols-7 gap-1.5">
          {CAST.map((c) => (
            <div key={c.letter} className="h-14 rounded-[14px] grid place-items-center text-2xl font-bold" style={{ background: c.color, color: c.ink }}>{c.letter}</div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">A sharp or flat is drawn half in each neighbour&apos;s colour: C♯/D♭ is half C red, half D orange.</p>
      </section>

      <section className="sheet p-3 sm:p-5 rounded-[28px]">
        <div className="flex gap-2 mb-3">
          {[false, true].map((v) => (
            <button key={String(v)} aria-pressed={all === v} onClick={() => setAll(v)} className="chip">
              {v ? "Every natural note" : "The rooms"}
            </button>
          ))}
        </div>
        <Fretboard maxFret={12} markers={markers} ariaLabel={all ? "Every natural note on the neck, frets 0 to 12, each in its colour" : "The notes at the nut and the inlay frets 3, 5, 7, 9 and 12 of every string"} />
        <p className="text-xs text-muted-foreground mt-3">
          {all ? "Spot the patterns: the same note two strings up and two frets over (three when you cross the B string) is an octave, and fret 12 repeating the open strings." : "Start here. Walk each string from the nut and name the note in each room. Strings 6 and 1 have the same notes."}
        </p>
      </section>

      <section className="grid sm:grid-cols-2 gap-3">
        {TIPS.map((t, i) => (
          <div key={t.title} className="sheet p-4 rounded-[20px]">
            <div className="flex items-center gap-2">
              <span className="size-7 rounded-full grid place-items-center text-sm font-bold text-white" style={{ background: CAST[i * 2].color }}>{i + 1}</span>
              <h2 className="font-semibold">{t.title}</h2>
            </div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t.body}</p>
          </div>
        ))}
      </section>

      <Link href="/" className="press h-[58px] rounded-full bg-foreground text-background text-[17px] font-semibold grid place-items-center">Practise</Link>
    </>
  );
}
