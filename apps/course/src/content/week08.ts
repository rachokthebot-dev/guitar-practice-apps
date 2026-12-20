import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, melodyEar, metro, progressionEar, restDay } from "./days";
import { majorScale } from "@/lib/theory";

const F = "ch08-melody-dictation.html";
const inKey = (key: string, degs: number[]) => degs.map((d) => majorScale(key)[d - 1]).join(" ");

export const week8Days: Day[] = [
  loopDay(8, 1, {
    title: "How to take down a melody",
    goal: "Three-note melodies by ear, sung back first",
    recall: ["Write ii – V – I in C, F and G from memory."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **How to take down a melody**, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: Melody mode begins",
      steps: ["ChordCraft **Melody**, 3 notes, range 1–5, keys C and G: sing each back before tapping.", "ChordCraft Degrees, all seven, 5 minutes."],
      links: [
        { label: "ChordCraft · melody, 3 notes", href: melodyEar(3, 5, "C,G") },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: play what you heard",
      steps: [
        "**A.** Play each Melody-mode answer on string 3, starting from the key's root.",
        "**B.** The same melodies on strings 6 and 5 in one position.",
        "**C.** Make up three-note melodies from degrees (e.g. 3 2 1, 5 4 3) in G and play them.",
      ],
    },
    music: { steps: ["Choose Week 8's song — one with a clear sung melody. Sing its first phrase back until you can do it without the record."] },
  }),
  loopDay(8, 2, {
    title: "Steps, skips and contour",
    goal: "Four-note melodies; known tunes from degrees in any key",
    recall: ["Write the five steps of the dictation method from memory."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Steps, skips and contour**. Play all four tunes in the model in two keys, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: four notes",
      steps: ["ChordCraft Melody, 4 notes, range 1–5, all keys, mixed sounds."],
      links: [{ label: "ChordCraft · melody, 4 notes", href: melodyEar(4, 5, undefined, "vary") }],
    },
    hands: {
      title: "Hands: tunes from degrees",
      steps: [
        `**A.** Ode to Joy in G from its degrees: ${inKey("G", [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2])}.`,
        `**B.** Mary Had a Little Lamb in D: ${inKey("D", [3, 2, 1, 2, 3, 3, 3])}.`,
        "**C.** A tune you know but have never played: sing, write degrees, play in G.",
      ],
    },
    music: { steps: ["Write the song's first chorus phrase as degrees. Play it."] },
  }),
  loopDay(8, 3, {
    title: "Bass first, then the melody",
    goal: "A two-pass transcription of the song's chorus",
    recall: ["List the chord tones (as degrees) of I, IV, V and vi."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Bass first, then the melody**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: across the octave",
      steps: ["ChordCraft Melody, 4 notes, **octave** range.", "ChordCraft Progressions, medium, 5 trials."],
      links: [
        { label: "ChordCraft · melody, octave", href: melodyEar(4, 8, undefined, "vary") },
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
      ],
    },
    hands: {
      title: "Hands: melody over chords",
      steps: [
        "**A.** Play the song's chorus chords, then sing the melody over them.",
        "**B.** Play the melody's downbeat notes only, checking each is a chord tone.",
        "**C.** Play the full melody phrase from your degrees.",
      ],
    },
    music: {
      title: "Two-pass transcription",
      steps: ["Pass 1: chorus bass → numerals (if not done already). Pass 2: the chorus melody's first 8 notes as degrees. Check by playing both."],
      links: [{ label: "Shreddy", href: "/shreddy" }],
    },
  }),
  loopDay(8, 4, {
    title: "Rehearse the exam",
    goal: "Every exam task once, untimed",
    recall: ["Name 10 random positions on all strings (drill), then ii – V – I in G aloud."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **The second monthly exam** so you know what Sunday asks, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: mixed",
      steps: ["10 degrees, 10 sevenths, 5 melodies (4 notes). Note the scores."],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
        { label: "ChordCraft · melody, 4 notes", href: melodyEar(4, 5, undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: exam pieces",
      steps: ["**A.** ii – V – I in C, F and G with grips, naming chords first.", "**B.** Ten random notes on the neck, aloud.", "**C.** A 5-note melody from Melody mode, played back."],
    },
    music: { steps: ["Play the song with its melody and chords, as far as you have transcribed them."] },
  }),
  loopDay(8, 5, {
    title: "Consolidate and quiz",
    goal: "Week 8 quiz cold — it reviews Weeks 5–7 too",
    recall: ["Dry-erase fretboard: the CAGED shapes of A, with frets."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** — it mixes in Weeks 5–7."] },
    ear: {
      title: "Ear lab: light",
      steps: ["ChordCraft Melody, 3 and 4 notes, 10 minutes. Keep it relaxed before Sunday."],
      links: [{ label: "ChordCraft · melody, 4 notes", href: melodyEar(4, 5, undefined, "vary") }],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** CAGED. **B.** Seventh grips. **C.** ii – V – I. **D.** Melodies from degrees."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song through once for fun. No fixing."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Melodies in real songs",
    ["Two songs. For each: the chorus numerals and the chorus melody's first phrase as degrees.", "Play melody and chords together, even if slowly."],
    "Record one chorus melody played from your degrees.",
  ),
  restDay(
    8,
    [
      "Log Week 8: **fretboard**, **degrees**, **chords** (sevenths), **sing-back**, **transcription**, and the exam's melody score.",
      "Compare with Weeks 0 and 4 on the Benchmarks page — look at the whole line.",
    ],
    [
      {
        id: "exam",
        title: "Monthly exam (recorded)",
        minutes: 25,
        steps: [
          "Same room and time of day as before. Phone recording.",
          "**1.** Name 10 notes anywhere on the neck. **2.** ii – V – I in C, F and G with seventh grips, naming each chord first. **3.** Sing 1–7–1, 5–3–1 and a 5-note melody back over a drone (cents).",
          "**4.** ChordCraft: 10 degrees, 10 sevenths, 5 melodies (4 notes). **5.** An unheard song: key, chorus numerals, and its melody's first 8 notes as degrees.",
          "Watch the Week 0, Week 4 and today's videos back to back.",
        ],
      },
    ],
  ),
];

export const week8Cards: Card[] = [
  {
    place: "Kettle", kind: "From degrees", title: "Ode to Joy in G",
    hint: "3 3 4 5 5 4 3 2 1 1 2 3 3 2 2 — name the notes.",
    answer: [inKey("G", [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2])],
  },
  {
    place: "Mirror", kind: "Sing it", title: "Frère Jacques as degrees",
    hint: "Sing it with numbers instead of words.",
    answer: ["1 2 3 1 · 1 2 3 1 · 3 4 5 · 3 4 5"],
  },
  {
    place: "Door", kind: "Song of the week", title: "The chorus melody's first 8 notes",
    hint: "Sing them on the way out; degrees by tonight.",
    answer: ["Song: ______________________________", "Degrees: __ __ __ __ __ __ __ __"],
  },
  {
    place: "Desk", kind: "From degrees", title: "3 2 1 2 3 3 3 in D, A and F",
    hint: "Mary Had a Little Lamb in three keys.",
    answer: ["D", "A", "F"].map((k) => `${k}:  ${inKey(k, [3, 2, 1, 2, 3, 3, 3])}`),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
