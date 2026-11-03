import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, metro, playProgression, progressionEar, restDay } from "./days";
import { diatonicSevenths, seventhNotes } from "@/lib/theory";

const F = "ch06-seventh-chords.html";
const SEV = chordQuality("maj7,dom7,m7", "vary");

export const week6Days: Day[] = [
  loopDay(6, 1, {
    title: "A triad plus a 7th",
    goal: "Spell and hear maj7, 7, m7 and m7♭5",
    recall: ["Spell the triads of C, F and G (major and minor). Then the CAGED shapes of F with their frets."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **A triad plus a 7th**. Play each type in the model, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: first sevenths",
      steps: ["ChordCraft Chords, **Sevenths**: maj7, 7 and m7. Sing the top note, then the root above it.", "ChordCraft Degrees, all seven, 5 minutes."],
      links: [
        { label: "ChordCraft · maj7 / 7 / m7", href: SEV },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: sevenths from open chords",
      steps: [
        "**A.** Open C, then C7 (add B♭ on string 3, fret 3). Name each before playing.",
        "**B.** Open Am, then Am7 (x 0 2 0 1 0). Open E, then E7 (0 2 0 1 0 0).",
        "**C.** Open D, then D7 (x x 0 2 1 2) and Dmaj7 (x x 0 2 2 2).",
      ],
    },
    music: { steps: ["Choose Week 6's song — one with seventh chords if you can (soul, jazz-pop, bossa). Find home and its first chord's quality."] },
  }),
  loopDay(6, 2, {
    title: "Two movable grips",
    goal: "All four sevenths with the root on string 6 and on string 5",
    recall: ["Spell Gmaj7, G7, Gm7 and Gm7♭5 from memory."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Two movable grips**. Switch type and grip in the model and watch which fingers move. Do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: sevenths",
      steps: ["ChordCraft Chords, Sevenths: maj7 / 7 / m7, 20 trials."],
      links: [{ label: "ChordCraft · maj7 / 7 / m7", href: SEV }],
    },
    hands: {
      title: "Hands: the grips",
      steps: [
        "**A.** Root on 6 at fret 3: Gmaj7, G7, Gm7, Gm7♭5.",
        "**B.** Root on 5 at fret 3: Cmaj7, C7, Cm7, Cm7♭5.",
        "**C.** Random call: a root and a type, either grip, within four clicks at 60 bpm.",
      ],
      links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
    },
    music: { steps: ["Play the song's chords as seventh grips — guess the type by ear for each."] },
  }),
  loopDay(6, 3, {
    title: "The seventh chords of a key",
    goal: "Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7 in C and G",
    recall: ["Write the seventh-chord pattern of a major key from memory, then apply it to C."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **The seventh chords of a key**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: sevenths in context",
      steps: ["Play I – vi – ii – V in C with sevenths in ChordCraft and sing each chord's top note.", "ChordCraft Chords, Sevenths: 10 trials."],
      links: [
        { label: "ChordCraft · I–vi–ii–V in C, 7ths", href: playProgression("C", "I-vi-ii-V", 70, "intermediate") },
        { label: "ChordCraft · maj7 / 7 / m7", href: SEV },
      ],
    },
    hands: {
      title: "Hands: sevenths of C and G",
      steps: [
        `**A.** The seven of C with the grips: ${diatonicSevenths("C").map((c) => c.name).join(" ")}.`,
        `**B.** The seven of G: ${diatonicSevenths("G").map((c) => c.name).join(" ")}.`,
        "**C.** Random numeral call in C or G (“V7 in G”), either grip.",
      ],
    },
    music: { steps: ["Write the song's chorus as seventh-chord numerals (Imaj7, ii7, V7…)."] },
  }),
  loopDay(6, 4, {
    title: "Hearing seventh colour",
    goal: "maj7 vs 7 vs m7 by ear at 80%",
    recall: ["Write the two-question method for naming a seventh chord by ear."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing seventh colour**, do the guitar task, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: two questions",
      steps: [
        "ChordCraft Chords, Sevenths: for each — minor triad? Then m7. Major? Then half or whole step from the top note to the root?",
        "ChordCraft Progressions, medium, 5 trials.",
      ],
      links: [
        { label: "ChordCraft · maj7 / 7 / m7", href: SEV },
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
      ],
    },
    hands: {
      title: "Hands: F and B♭",
      steps: [
        `**A.** The sevenths of F: ${diatonicSevenths("F").map((c) => c.name).join(" ")}.`,
        `**B.** The sevenths of B♭: ${diatonicSevenths("B♭").map((c) => c.name).join(" ")}.`,
        "**C.** One grip, change only the type: maj7 → 7 → m7 → m7♭5 on a random root.",
      ],
    },
    music: { steps: ["Play along with the song using your seventh-chord numerals."] },
  }),
  loopDay(6, 5, {
    title: "Consolidate and quiz",
    goal: "Week 6 quiz cold; everything mixed",
    recall: ["Spell the sevenths of **D** major in the margin of the dry-erase fretboard."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 6 check",
      steps: ["ChordCraft Chords, Sevenths: exactly 10 trials. Note the score.", "ChordCraft Degrees, all seven: 10 trials."],
      links: [
        { label: "ChordCraft · maj7 / 7 / m7", href: SEV },
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** Grips, random root and type. **B.** Sevenths of C. **C.** Sevenths of F. **D.** The song."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song start to finish with seventh grips."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Sevenths in real songs",
    [
      "Two songs with seventh chords. For each: key, chorus numerals, and the type of every seventh chord by ear.",
      "Play each chorus with the two grips. Check on TheoryTab afterwards if they are there.",
    ],
    "Record one chorus played with seventh grips.",
  ),
  restDay(6, [
    "Log Week 6: **fretboard**, **degrees**, **chords** on sevenths (maj7/7/m7, 10 trials), **sing-back**, **transcription** (bars in 10 minutes).",
    "The chord score switched from triads to sevenths, so a dip this week is expected.",
  ]),
];

export const week6Cards: Card[] = [
  {
    place: "Kettle", kind: "Spell it", title: "Cmaj7 · C7 · Cm7 · Cm7♭5",
    hint: "Four sevenths on one root, before the water boils.",
    answer: (["maj7", "dom7", "m7", "m7b5"] as const).map((t) => `C${t === "maj7" ? "maj7" : t === "dom7" ? "7" : t === "m7" ? "m7" : "m7♭5"}:  ${seventhNotes("C", t).join(" ")}`),
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – 3 – 5 – 7, then 1 – 3 – 5 – ♭7",
    hint: "The first is maj7, the second a dominant 7. Feel the top note.",
    answer: ["maj7: the 7th sits a half step under the octave.", "7: the ♭7 sits a whole step under — it wants to move."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Which chords are sevenths?",
    hint: "Name each chord's type by ear on the way out.",
    answer: ["Song: ______________________________", "Chorus: ________  ________  ________  ________"],
  },
  {
    place: "Desk", kind: "Spell it", title: "The seventh chords of G",
    hint: "Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7.",
    answer: [diatonicSevenths("G").map((c) => c.name).join("  ")],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
