import type { Card, Day } from "./types";
import { degrees, integrationDay, loopDay, metro, modesEar, playProgression, restDay } from "./days";
import { modeNotes } from "@/lib/theory";

const F = "ch09-dorian-mixolydian.html";
const DM = modesEar("dorian,mixolydian", "vary");

export const week9Days: Day[] = [
  loopDay(9, 1, {
    title: "A mode is a scale with a different home",
    goal: "C major's notes over a D drone, then a G drone",
    recall: ["Write the seven modes in order with the degree of C major each starts on."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **A mode is a scale with a different home**, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: modes begin",
      steps: ["ChordCraft **Modes**, Dorian vs Mixolydian. Use **Scale over drone** first; answer by the 3rd (minor → Dorian).", "ChordCraft Degrees, all seven, 5 minutes."],
      links: [{ label: "ChordCraft · Dorian vs Mixolydian", href: DM }, { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") }],
    },
    hands: {
      title: "Hands: one scale, two homes",
      steps: [
        "**A.** C major from D to D on strings 4 and 3, over a D drone. End every phrase on D.",
        "**B.** C major from G to G on strings 6 and 5, over a G drone. End on G.",
        "**C.** Switch homes every 30 seconds without changing a note.",
      ],
    },
    music: { steps: ["Choose Week 9's song — a modal rock, funk or folk tune. Find home and decide: does it sound minor or major?"] },
  }),
  loopDay(9, 2, {
    title: "Dorian",
    goal: "Dorian on D, A and E, leaning on the 6",
    recall: ["Spell D Dorian and D natural minor from memory; circle the one note that differs."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Dorian: minor with a bright 6**. Compare Dorian and Aeolian in the model, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: the bright 6",
      steps: ["ChordCraft Modes with **Dorian and Aeolian**: the only difference is the 6.", "Then Dorian vs Mixolydian, 10 trials."],
      links: [{ label: "ChordCraft · Dorian vs Aeolian", href: modesEar("dorian,aeolian", "vary") }, { label: "ChordCraft · Dorian vs Mixolydian", href: DM }],
    },
    hands: {
      title: "Hands: Dorian",
      steps: [
        `**A.** D Dorian (${modeNotes("D", "dorian").join(" ")}) over a D drone, landing on B.`,
        `**B.** A Dorian (${modeNotes("A", "dorian").join(" ")}) in the A-shape position.`,
        `**C.** E Dorian (${modeNotes("E", "dorian").join(" ")}) with the open low E as the drone.`,
      ],
    },
    music: { steps: ["Is the song's home chord minor? If so, does its 6th sound bright (Dorian) or dark (Aeolian)? Find the 6th and play it."] },
  }),
  loopDay(9, 3, {
    title: "Mixolydian and the vamps",
    goal: "The i – IV and I – ♭VII vamps in three keys",
    recall: ["Write the Dorian and Mixolydian vamps on D and G from memory."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Mixolydian: major with a flat 7, and the vamps**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: vamps",
      steps: ["ChordCraft Modes, Dorian vs Mixolydian: this time use **Vamp** before the scale.", "Loop the I – ♭VII – IV progression in G and sing the ♭7 (F) over it."],
      links: [{ label: "ChordCraft · Dorian vs Mixolydian", href: DM }, { label: "ChordCraft · I–♭VII–IV in G", href: playProgression("G", "I-bVII-IV") }],
    },
    hands: {
      title: "Hands: vamp and solo",
      steps: [
        "**A.** Strum Dm – G (D Dorian) and D – C (D Mixolydian), a minute each.",
        `**B.** Over A – G, play A Mixolydian (${modeNotes("A", "mixolydian").join(" ")}), landing on G on the G chord.`,
        "**C.** Over Em – A, play E Dorian, landing on C♯ on the A chord.",
      ],
      links: [{ label: "Metronome · 80 bpm", href: metro(80, 120) }],
    },
    music: { steps: ["Find the song's vamp (the chords it keeps returning to). Which mode does it imply?"] },
  }),
  loopDay(9, 4, {
    title: "Hearing modes over a drone",
    goal: "Dorian vs Mixolydian by ear at 80%",
    recall: ["Write the two-question method for telling Dorian from Mixolydian."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing modes over a drone**, do the guitar task, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: two questions",
      steps: ["ChordCraft Modes, Dorian vs Mixolydian, 20 trials: 3rd first, then confirm the colour by singing it."],
      links: [{ label: "ChordCraft · Dorian vs Mixolydian", href: DM }],
    },
    hands: {
      title: "Hands: random homes",
      steps: [
        "**A.** Call a home note and a mode; play its scale over a drone within 30 seconds.",
        "**B.** Improvise over a D drone switching between Dorian and Mixolydian every 8 bars — only the 3rd and 6th/7th change.",
        "**C.** The song's mode, improvising over its vamp.",
      ],
    },
    music: { steps: ["Improvise for one minute over the song's vamp, leaning on the colour note."] },
  }),
  loopDay(9, 5, {
    title: "Consolidate and quiz",
    goal: "Week 9 quiz cold; modes mixed",
    recall: ["Spell G Dorian and G Mixolydian in the margin of the dry-erase fretboard."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 9 check",
      steps: ["ChordCraft Modes, Dorian vs Mixolydian: exactly 10 trials. Note the score."],
      links: [{ label: "ChordCraft · Dorian vs Mixolydian", href: DM }],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** Dorian scales. **B.** Mixolydian scales. **C.** The two vamps. **D.** The song."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song's vamp and solo over it for two minutes."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Modes in real songs",
    ["Two songs that sit on a vamp. For each: home, major or minor, colour note, mode.", "Improvise over each vamp, leaning on the colour note."],
    "Record one minute of improvising over a Dorian or Mixolydian vamp.",
  ),
  restDay(9, ["Log Week 9: the usual five, plus the **modes** score (10 trials, Dorian vs Mixolydian) in your journal."]),
];

export const week9Cards: Card[] = [
  {
    place: "Kettle", kind: "Spell it", title: "D Dorian and D Mixolydian",
    hint: "Name both before the water boils. Which notes differ?",
    answer: [`Dorian: ${modeNotes("D", "dorian").join(" ")}`, `Mixolydian: ${modeNotes("D", "mixolydian").join(" ")}`],
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – ♭3 – 5 – 6 – 5, then 1 – 3 – 5 – ♭7 – 5",
    hint: "Dorian's bright 6, then Mixolydian's flat 7.",
    answer: ["Dorian: minor 3rd, raised 6.", "Mixolydian: major 3rd, lowered 7."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Which mode is the vamp?",
    hint: "Hum home, then the 3rd, then the colour note.",
    answer: ["Song: ______________________________", "Home: ____  3rd: major / minor  Mode: ____________"],
  },
  {
    place: "Desk", kind: "Know it", title: "The vamps on A",
    hint: "Dorian and Mixolydian, before opening the laptop.",
    answer: ["A Dorian: Am – D (i – IV)", "A Mixolydian: A – G (I – ♭VII)"],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
