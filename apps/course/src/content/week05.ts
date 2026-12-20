import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, metro, playProgression, progressionEar, restDay } from "./days";
import { cagedPositions, progression } from "@/lib/theory";

const F = "ch05-caged-neck-map.html";

const shapesOf = (root: string) => cagedPositions(root).map((p) => `${p.shape} (fret ${p.shift})`).join(" → ");

export const week5Days: Day[] = [
  loopDay(5, 1, {
    title: "Five shapes, one chord",
    goal: "The five CAGED shapes of C and G, in order up the neck",
    recall: ["Write the chords of **A** and **E** major from memory. Then I – V – vi – IV in both."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Five shapes, one chord**. Step through all five shapes for C and G in the model, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: progressions and quality",
      steps: ["ChordCraft Progressions, medium: hum the bass first, then answer.", "ChordCraft Chords, major / minor / diminished, 5 minutes."],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: CAGED for C and G",
      steps: [
        `**A.** C's five shapes up the neck: ${shapesOf("C")}. Top three or four strings are enough.`,
        `**B.** G's five shapes: ${shapesOf("G")}.`,
        "**C.** Two neighbouring shapes back to back (e.g. C's A shape at fret 3 and G shape at fret 5): hear that they share notes.",
      ],
    },
    music: { steps: ["Choose Week 5's song — this week you transcribe its chorus chords. Play its I chord in three different CAGED shapes."] },
  }),
  loopDay(5, 2, {
    title: "The scale around each shape",
    goal: "G major in the E-shape and C-shape positions, saying degrees",
    recall: ["From memory: the CAGED order, and which string holds each shape's lowest root."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **The scale around each shape**. In the model, compare the number of chord tones in each window. Do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: degrees and quality",
      steps: ["ChordCraft Degrees, all seven, all keys, mixed sounds.", "ChordCraft Chords, major / minor / diminished."],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: scale positions",
      steps: [
        "**A.** G major around the E shape (frets 2–6): chord, then the scale up and down saying degrees.",
        "**B.** G major around the C shape (frets 6–10), the same way.",
        "**C.** In either position: four-note phrases that end on a 1, 3 or 5.",
      ],
    },
    music: { steps: ["Find the song's key and play its scale in the position nearest its I-chord shape. Hum the melody and find its first three notes there."] },
  }),
  loopDay(5, 3, {
    title: "Progression detective",
    goal: "The song's chorus chords, worked out by ear and then checked",
    recall: ["Write the five steps of Progression Detective from memory."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Progression detective and transcription**, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: progressions",
      steps: ["ChordCraft Progressions, medium, 15 trials. Bass first, every time."],
      links: [{ label: "ChordCraft · progressions, medium", href: progressionEar("medium") }],
    },
    hands: {
      title: "Hands: shapes for the song",
      steps: [
        "**A.** The song's chords in one CAGED area of the neck, so your hand barely moves.",
        "**B.** The same chords in a second area.",
        "**C.** The song's chords as root-position triads on strings 3-2-1.",
      ],
    },
    music: {
      title: "Detective: the chorus",
      steps: [
        "Loop the chorus in Shreddy (slowed, pitch kept). Find home, hum the bass, write degrees, decide each quality, write numerals.",
        "Play your numerals along with the record. Only then check on Hooktheory TheoryTab (if the song is there).",
      ],
      links: [{ label: "Shreddy", href: "/shreddy" }],
    },
  }),
  loopDay(5, 4, {
    title: "Four-chord progressions by ear",
    goal: "Tell I–V–vi–IV, vi–IV–I–V, I–vi–IV–V and I–IV–vi–V apart",
    recall: ["Write the bass degrees of the four common four-chord loops from memory."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Four-chord progressions by ear**, do the guitar task, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: four-chord loops",
      steps: ["ChordCraft Progressions, medium then hard. For each: does it start on I or on vi?"],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · progressions, hard", href: progressionEar("hard") },
      ],
    },
    hands: {
      title: "Hands: loops in one area",
      steps: [
        `**A.** I – V – vi – IV in G around fret 3 (${progression("G", [1, 5, 6, 4]).join(" ")}), CAGED shapes only.`,
        `**B.** vi – IV – I – V in C around fret 8 (${progression("C", [6, 4, 1, 5]).join(" ")}).`,
        "**C.** I – vi – IV – V in D anywhere, naming each chord before you play it.",
      ],
      links: [{ label: "ChordCraft · I–V–vi–IV in G", href: playProgression("G", "I-V-vi-IV") }],
    },
    music: { steps: ["Detective on the song's verse: is it the same loop as the chorus, a different order, or new chords?"] },
  }),
  loopDay(5, 5, {
    title: "Consolidate and quiz",
    goal: "Week 5 quiz cold; first transcription benchmark",
    recall: ["Draw the five CAGED shapes of D on the dry-erase fretboard, with their frets."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 5 check",
      steps: ["ChordCraft Progressions, medium: exactly 10 trials. Note the score.", "ChordCraft Chords, maj / min / dim: exactly 10 trials."],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** CAGED shapes of A. **B.** G major in two positions. **C.** Four-chord loops in G. **D.** The song's chords."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song's chorus from your numerals, all the way through, with the record."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Progression detective on new songs",
    [
      "Two songs you have not analysed. For each: key, chorus bass degrees, qualities, numerals.",
      "Play each chorus with CAGED shapes in one area of the neck. Check on TheoryTab afterwards if they are there.",
    ],
    "Record one chorus played from your numerals.",
  ),
  restDay(5, [
    "Log Week 5: **fretboard naming**, **all seven degrees**, **chords** (maj/min/dim), **sing-back**, and the first **transcription** number: bars of a new song's chords written correctly in 10 minutes.",
    "Transcription is new: this week's number is its baseline.",
  ]),
];

export const week5Cards: Card[] = [
  {
    place: "Kettle", kind: "Find them all", title: "The five shapes of G, up the neck",
    hint: "Name each shape and its fret before the water boils.",
    answer: [cagedPositions("G").map((p) => `${p.shape} @ ${p.shift}`).join("   →   ")],
  },
  {
    place: "Mirror", kind: "Sing it", title: "The bass of I – V – vi – IV",
    hint: "Hum 1 – 5 – 6 – 4, then 6 – 4 – 1 – 5. Same chords, new start.",
    answer: ["I – V – vi – IV: 1 5 6 4", "vi – IV – I – V: 6 4 1 5"],
  },
  {
    place: "Door", kind: "Song of the week", title: "The chorus, by ear",
    hint: "Hum the bass on the way out. Numerals by tonight; check after.",
    answer: ["Song: ______________________________", "Key: ______   Chorus: ____ – ____ – ____ – ____"],
  },
  {
    place: "Desk", kind: "Know it", title: "Which string holds each shape's root?",
    hint: "C, A, G, E, D — before opening the laptop.",
    answer: ["E and G shapes: string 6", "A and C shapes: string 5", "D shape: string 4"],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
