import type { Card, Day } from "./types";
import { integrationDay, loopDay, metro, modesEar, playProgression, progressionEar, restDay } from "./days";
import { modeNotes } from "@/lib/theory";

const F = "ch10-lydian-phrygian-borrowed.html";
const FOUR = modesEar("dorian,phrygian,lydian,mixolydian", "vary");

export const week10Days: Day[] = [
  loopDay(10, 1, {
    title: "Lydian",
    goal: "Hear and play the floating ♯4",
    recall: ["Spell D Dorian, G Mixolydian and their vamps from memory."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Lydian: major with a raised 4**, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: Lydian vs Ionian",
      steps: ["ChordCraft Modes with **Ionian and Lydian**: the only difference is the 4.", "Then Lydian vs Mixolydian."],
      links: [{ label: "ChordCraft · Ionian vs Lydian", href: modesEar("ionian,lydian", "vary") }, { label: "ChordCraft · Lydian vs Mixolydian", href: modesEar("lydian,mixolydian", "vary") }],
    },
    hands: {
      title: "Hands: Lydian",
      steps: [
        `**A.** F Lydian (${modeNotes("F", "lydian").join(" ")}) over F – G, holding B on the F chord.`,
        `**B.** G Lydian (${modeNotes("G", "lydian").join(" ")}) over a G drone.`,
        "**C.** Play a major-scale phrase, then repeat it with the 4th raised.",
      ],
    },
    music: { steps: ["Choose Week 10's song — one that borrows a chord (a ♭VII or a iv in a major song is ideal)."] },
  }),
  loopDay(10, 2, {
    title: "Phrygian",
    goal: "Hear and play the dark ♭2",
    recall: ["Spell E Aeolian and E Phrygian; circle the difference."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Phrygian: minor with a lowered 2**, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: Phrygian vs Aeolian",
      steps: ["ChordCraft Modes with **Phrygian and Aeolian**.", "Then all four colours: Dorian, Phrygian, Lydian, Mixolydian."],
      links: [{ label: "ChordCraft · Phrygian vs Aeolian", href: modesEar("phrygian,aeolian", "vary") }, { label: "ChordCraft · four modes", href: FOUR }],
    },
    hands: {
      title: "Hands: Phrygian",
      steps: [
        `**A.** E Phrygian (${modeNotes("E", "phrygian").join(" ")}) on strings 6 and 5, open E as the drone.`,
        "**B.** Em – F vamp; land on F over the F chord, then fall to E.",
        `**C.** A Phrygian (${modeNotes("A", "phrygian").join(" ")}) with the open A as the drone.`,
      ],
    },
    music: { steps: ["Find home in the song and list its chords. Mark any chord that does not belong to the key."] },
  }),
  loopDay(10, 3, {
    title: "Borrowed chords",
    goal: "♭VII, iv, ♭VI and ♭III in C and G",
    recall: ["Spell C minor's chords on degrees 3, 4, 6 and 7 from memory."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Borrowed chords**. Try all four in two keys in the model, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: the minor shadow",
      steps: ["Loop I – ♭VII – IV – I in C, then I – IV – iv – I, and sing the borrowed note each time (B♭, then A♭).", "ChordCraft Progressions, hard, 5 trials."],
      links: [
        { label: "ChordCraft · I–♭VII–IV–I in C", href: playProgression("C", "I-bVII-IV-I") },
        { label: "ChordCraft · I–IV–iv–I in C", href: playProgression("C", "I-IV-iv-I") },
        { label: "ChordCraft · progressions, hard", href: progressionEar("hard") },
      ],
    },
    hands: {
      title: "Hands: borrowed moves",
      steps: ["**A.** C – B♭ – F – C and G – F – C – G.", "**B.** C – F – Fm – C and G – C – Cm – G.", "**C.** A♭ – B♭ – C and E♭ – F – G."],
    },
    music: { steps: ["Write the song's chords as numerals, marking borrowed chords (♭VII, iv, ♭VI, ♭III)."] },
  }),
  loopDay(10, 4, {
    title: "Hearing four modes and borrowed chords",
    goal: "Name four modes at 70% and spot a borrowed chord in a song",
    recall: ["Write the four colour notes: Dorian, Mixolydian, Lydian, Phrygian."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing four modes and borrowed chords**, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: four colours",
      steps: ["ChordCraft Modes with Dorian, Phrygian, Lydian and Mixolydian: 20 trials. 3rd first, then the colour."],
      links: [{ label: "ChordCraft · four modes", href: FOUR }],
    },
    hands: {
      title: "Hands: mixed modes",
      steps: ["**A.** Call a home and one of the four modes; play it over a drone within 30 seconds.", "**B.** Borrowed moves in D and A.", "**C.** Improvise over the song's chords, leaning on its borrowed note."],
    },
    music: { steps: ["Play the song through with its borrowed chords, naming each as it passes."] },
  }),
  loopDay(10, 5, {
    title: "Consolidate and quiz",
    goal: "Week 10 quiz cold; everything mixed",
    recall: ["Spell F Lydian and E Phrygian; list C's four borrowed chords."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 10 check",
      steps: ["ChordCraft Modes, four modes: exactly 10 trials. Note the score."],
      links: [{ label: "ChordCraft · four modes", href: FOUR }],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** Lydian. **B.** Phrygian. **C.** Borrowed moves. **D.** The song."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song start to finish."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Borrowed chords in the wild",
    ["Two major-key songs. For each: numerals, and any chord borrowed from the parallel minor.", "Play each with the borrowed chord, then replace it with the diatonic one and hear what was lost."],
    "Record one song's chorus with its borrowed chord.",
  ),
  restDay(10, ["Log Week 10: the usual five, plus the **modes** score (four modes, 10 trials) in your journal."]),
];

export const week10Cards: Card[] = [
  {
    place: "Kettle", kind: "Spell it", title: "F Lydian and E Phrygian",
    hint: "Both use C major's notes. Which note gives each its colour?",
    answer: [`F Lydian: ${modeNotes("F", "lydian").join(" ")} — colour B (♯4)`, `E Phrygian: ${modeNotes("E", "phrygian").join(" ")} — colour F (♭2)`],
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – 2 – 3 – ♯4 – 5, then 1 – ♭2 – 1",
    hint: "The Lydian float, then the Phrygian pull.",
    answer: ["Lydian: the ♯4 leans up to 5.", "Phrygian: the ♭2 falls a half step home."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Which chord is borrowed?",
    hint: "Listen for the one chord that darkens a major song.",
    answer: ["Song: ______________________________", "Borrowed chord: ______   numeral: ______"],
  },
  {
    place: "Desk", kind: "Spell it", title: "C's borrowed chords",
    hint: "♭III, iv, ♭VI, ♭VII — from C minor.",
    answer: ["♭III: E♭ G B♭   ·   iv: F A♭ C", "♭VI: A♭ C E♭   ·   ♭VII: B♭ D F"],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
