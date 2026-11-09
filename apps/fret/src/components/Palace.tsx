"use client";

import { useState } from "react";
import Link from "next/link";
import { Fretboard, type Marker } from "./Fretboard";
import { PC_NAMES, isNatural, pcAt } from "@/lib/fretboard";
import { CAST, ROOMS, looksOf } from "@/lib/notes";

// The four techniques from "Moonwalking with Einstein", as they apply here.
const TIPS: { title: string; body: string }[] = [
  { title: "Make it a picture", body: "Letters slip; images stick — the stranger the better. A yellow elephant at fret 7 of string 5 is easier to recall than “E”. Say the creature in your head as you answer." },
  { title: "Put it in a place", body: "The nut and the inlay dots (3, 5, 7, 9, 12) are the rooms of each string. Learn who lives in each room first: that's 6 notes per string instead of 13." },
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
      markers.push({ pos, pc, tone: "note", label: PC_NAMES[pc].split("/")[0], emoji: !all && looksOf(pc).length === 1 ? looksOf(pc)[0].emoji : undefined }); // creatures only where there is room for them
    }
  return (
    <>
      <section>
        <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Memory palace</h1>
        <p className="text-muted-foreground mt-1">Memory champions don&apos;t have better memories — they turn what they learn into vivid pictures and put them in places they know. Here, every note is a creature, and the neck is the building it lives in.</p>
      </section>

      <section className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {CAST.map((c) => (
          <div key={c.letter} className="rounded-2xl p-2 text-center" style={{ background: c.color, color: c.ink }}>
            <div className="text-3xl leading-none" aria-hidden>{c.emoji}</div>
            <div className="text-xl font-extrabold mt-1">{c.letter}</div>
            <div className="text-[11px] font-semibold opacity-90">{c.creature}</div>
          </div>
        ))}
        <div className="rounded-2xl p-2 text-center bg-card border border-border sm:hidden grid place-items-center">
          <div className="text-[11px] text-muted-foreground leading-snug"><b className="text-foreground block text-sm">♯ / ♭</b>half one, half the other</div>
        </div>
      </section>
      <p className="hidden sm:block -mt-3 text-xs text-muted-foreground">A sharp or flat is drawn half in each neighbour&apos;s colour: C♯/D♭ is half crab, half dog.</p>

      <section className="p-3 sm:p-5 rounded-3xl bg-card border border-border">
        <div className="flex gap-2 mb-3">
          {[false, true].map((v) => (
            <button key={String(v)} aria-pressed={all === v} onClick={() => setAll(v)} className={`h-10 px-4 rounded-full border text-sm font-semibold ${all === v ? "bg-foreground text-background border-foreground" : "border-border"}`}>
              {v ? "Every natural note" : "The rooms"}
            </button>
          ))}
        </div>
        <Fretboard maxFret={12} markers={markers} ariaLabel={all ? "Every natural note on the neck, frets 0 to 12, each in its colour" : "The notes at the nut and the inlay frets 3, 5, 7, 9 and 12 of every string"} />
        <p className="text-xs text-muted-foreground mt-3">
          {all ? "Spot the patterns: the same note two strings up and two frets over (three when you cross the B string) is an octave, and fret 12 repeating the open strings." : "Start here. Walk each string from the nut and say who lives in each room. Strings 6 and 1 have the same residents."}
        </p>
      </section>

      <section className="grid sm:grid-cols-2 gap-3">
        {TIPS.map((t, i) => (
          <div key={t.title} className="p-4 rounded-3xl bg-card border border-border">
            <div className="flex items-center gap-2">
              <span className="size-7 rounded-full grid place-items-center text-sm font-bold text-white" style={{ background: CAST[i * 2].color }}>{i + 1}</span>
              <h2 className="font-semibold">{t.title}</h2>
            </div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t.body}</p>
          </div>
        ))}
      </section>

      <Link href="/" className="h-14 rounded-full bg-emerald-500 text-white text-lg font-bold grid place-items-center">Practise</Link>
    </>
  );
}
