import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, metro, playProgression, progressionEar, restDay } from "./days";
import { progression } from "@/lib/theory";

const F = "ch04-diatonic-chords-five-keys.html";

export const week4Days: Day[] = [
  loopDay(4, 1, {
    title: "Roman numerals",
    goal: "I – V – vi – IV in G, D, C and A",
    recall: ["Write the seven chords of **G** and of **D** from memory, with numerals."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Roman numerals: one progression, every key**. Play each progression in the model in three keys, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: progressions begin",
      steps: [
        "ChordCraft **Progressions**, easy. Before answering, hum the bass line and name its degrees.",
        "Then ChordCraft Degrees, all seven, all keys — 5 minutes.",
      ],
      links: [
        { label: "ChordCraft · progressions, easy", href: progressionEar("easy") },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: one progression, four keys",
      steps: [
        `**A.** I – V – vi – IV in G (${progression("G", [1, 5, 6, 4]).join(" ")}) along with ChordCraft at 80 bpm.`,
        `**B.** The same in D (${progression("D", [1, 5, 6, 4]).join(" ")}).`,
        `**C.** The same in C and A, naming each chord before you play it.`,
      ],
      links: [
        { label: "ChordCraft · I–V–vi–IV in G", href: playProgression("G", "I-V-vi-IV") },
        { label: "Metronome · 2 min timer", href: metro(60, 120) },
      ],
    },
    music: { steps: ["Choose Week 4's song. Write its chorus chords, then rewrite them as numerals."] },
  }),
  loopDay(4, 2, {
    title: "Function: home, away, tension",
    goal: "Hear and play T → PD → D → T, and the deceptive V → vi",
    recall: ["Write I – IV – V – I and ii – V – I in **E** and **F** from memory."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Function: home, away, tension**. In the model, count shared notes for vi and vii°. Do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: where does it land?",
      steps: [
        "ChordCraft Progressions, easy then medium. For each, ask first: **does it end at home?**",
        "ChordCraft Chords, maj / min / dim, 5 minutes.",
      ],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: cadences",
      steps: [
        `**A.** ii – V – I in C, G and F (${progression("F", [2, 5, 1]).join(" ")} in F).`,
        `**B.** I – IV – V – I, then I – IV – V – vi (the deceptive ending), in G and D.`,
        "**C.** Play V in any key, pause, and sing the root of I before you play it.",
      ],
      links: [{ label: "ChordCraft · ii–V–I in C", href: playProgression("C", "ii-V-I") }],
    },
    music: { steps: ["Find the moment in the song where it lands home most strongly. Which chord comes just before it?"] },
  }),
  loopDay(4, 3, {
    title: "Hearing progressions from the bass",
    goal: "Name a progression's numerals from its bass line",
    recall: ["Sing the bass of I – IV – V – I and I – V – vi – IV as degrees, then write the semitone moves."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Hearing progressions from the bass**, do the guitar task with this week's song, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: bass first",
      steps: [
        "ChordCraft Progressions, medium: for each one, **hum the bass, sing its degrees, then answer**.",
        "ChordCraft Degrees, all seven, mixed sounds: 5 minutes.",
      ],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: bass lines",
      steps: [
        "**A.** Play only the bass of I – V – vi – IV in G and A on strings 6 and 5, singing the degree numbers.",
        "**B.** Bass then chord: bass note on string 6 or 5, then the triad on 3-2-1, for I – IV – V – I in C.",
        "**C.** Call a numeral in E or F, play its bass note within four clicks.",
      ],
    },
    music: { steps: ["Hum the song's chorus bass, find it on strings 6 and 5, and write the degrees. Turn them into numerals."] },
  }),
  loopDay(4, 4, {
    title: "Five keys, automatic",
    goal: "Any diatonic chord in C, G, D, A, E or F within a second",
    recall: ["Speed round: someone (or a random generator) calls a key and a numeral; say the chord. 20 calls."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **The first monthly exam** so you know what Sunday asks, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: mixed",
      steps: [
        "ChordCraft Progressions, medium, 10 trials.",
        "ChordCraft Chords, maj / min / dim, 10 trials. ChordCraft Degrees, all seven, 10 trials.",
      ],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: E and F",
      steps: [
        `**A.** The seven chords of E (${progression("E", [1, 2, 3, 4, 5, 6, 7]).join(" ")}).`,
        `**B.** The seven chords of F (${progression("F", [1, 2, 3, 4, 5, 6, 7]).join(" ")}).`,
        "**C.** I – vi – IV – V in E and F with close inversions.",
      ],
    },
    music: { steps: ["Play the whole song's chord progression from your numerals, in its own key, then in one other key."] },
  }),
  loopDay(4, 5, {
    title: "Consolidate and quiz",
    goal: "Week 4 quiz cold; month-one review",
    recall: ["Dry-erase fretboard: all six strings. In the margin, the chords of **E** and **F**."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** — it mixes in Weeks 1–3."] },
    ear: {
      title: "Ear lab: rehearse the exam",
      steps: [
        "ChordCraft Degrees, all seven: 10 trials. Chords, maj/min/dim: 10 trials. Progressions, medium: 5 trials.",
      ],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** I – IV – V – I in all six keys. **B.** ii – V – I in three keys. **C.** Bass lines with degrees. **D.** Inversions on 3-2-1."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play along with the song all the way through, chords from your numerals."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Progression detective on real songs",
    [
      "Three songs you have not analysed before. For each: find home, hum the bass of the chorus, write the numerals.",
      "Play each chorus from your numerals. If it sounds wrong, check the bass first, then the chord quality.",
    ],
    "Record one song's chorus from your numerals — this is rehearsal for tomorrow's exam.",
  ),
  restDay(
    4,
    [
      "Log Week 4: **fretboard naming** (all strings), **all seven degrees** (20), **chords** (10), **sing-back** cents, and the exam's **progression** score.",
      "Compare with Week 0 on the Benchmarks page. Look at the chart's whole line, not the last week.",
    ],
    [
      {
        id: "exam",
        title: "Monthly exam (recorded)",
        minutes: 20,
        steps: [
          "Same room and time of day as the Week 0 baseline. Phone on a stand, recording.",
          "**1.** Name 10 notes anywhere on the neck, aloud. **2.** I – IV – V – I in G, D and F, naming each chord first. **3.** Sing 1–7–1 and 5–3–1 over a drone (note the cents).",
          "**4.** ChordCraft: 10 degrees (all seven) and 10 chords (maj/min/dim). **5.** Find the key and numerals of an unheard song's chorus.",
          "Watch the Week 0 video and today's back to back.",
        ],
      },
    ],
  ),
];

/* ---------- the week's prompt cards -------------------------------- */

export const week4Cards: Card[] = [
  {
    place: "Kettle", kind: "In every key", title: "I – V – vi – IV in D, A and F",
    hint: "Say all three before the water boils.",
    answer: ["D", "A", "F"].map((k) => `${k}:  ${progression(k, [1, 5, 6, 4]).join("  ")}`),
  },
  {
    place: "Mirror", kind: "Sing it", title: "The bass of I – IV – V – I",
    hint: "Hum 1 – 4 – 5 – 1 before brushing. Then 1 – 5 – 6 – 4.",
    answer: ["I – IV – V – I: up a 4th, up a step, down a 5th.", "I – V – vi – IV: down a 4th, up a step, down a 3rd."],
  },
  {
    place: "Door", kind: "Song of the week", title: "The chorus, in numerals",
    hint: "Hum the bass on the way out; write the numerals tonight.",
    answer: ["Song: ______________________________", "Key: ______   Chorus: ____ – ____ – ____ – ____"],
  },
  {
    place: "Desk", kind: "Spell it", title: "ii – V – I in C, G and F",
    hint: "Say the chords, then the notes of each V.",
    answer: ["C", "G", "F"].map((k) => `${k}:  ${progression(k, [2, 5, 1]).join("  ")}`),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
