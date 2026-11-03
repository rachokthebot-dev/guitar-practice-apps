import type { Card, Day } from "./types";
import { chordQuality, integrationDay, loopDay, melodyEar, metro, playProgression, progressionEar, restDay } from "./days";
import { diatonicTriads, secondaryDominant } from "@/lib/theory";

const F = "ch11-secondary-dominants-licks.html";
const LICKBANK = { label: "LickBank", href: "/lickbank" };
const secs = (k: string) => diatonicTriads(k).slice(1, 6).map((c) => `${secondaryDominant(c.notes[0])} → ${c.name}`).join(" · ");

export const week11Days: Day[] = [
  loopDay(11, 1, {
    title: "V of V",
    goal: "Hear and play the F♯ pull of D7 → G in C",
    recall: ["Spell C's four borrowed chords, then ii – V – I in G."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Borrowing a dominant: V of V**, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: the outside pull",
      steps: ["Loop I – II – V – I in C (C – D – G – C) and sing the F♯ rising to G.", "ChordCraft Chords, sevenths, 10 trials."],
      links: [{ label: "ChordCraft · I–II–V–I in C", href: playProgression("C", "I-II-V-I") }, { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") }],
    },
    hands: {
      title: "Hands: V of V",
      steps: [
        "**A.** C – D7 – G – C with grips (D7: x 5 7 5 7 x; G7: 3 x 3 4 3 x).",
        "**B.** G – A7 – D – G: find the grips first.",
        "**C.** F – G7 – C – F.",
      ],
    },
    music: { steps: ["Choose Week 11's song — one with a surprising major or dominant chord. Also pick a lick to clip into LickBank this week."], links: [LICKBANK] },
  }),
  loopDay(11, 2, {
    title: "Secondary dominants all over the key",
    goal: "All five secondary dominants in C and G",
    recall: ["Write the recipe for a secondary dominant from memory, then apply it to vi in G."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Secondary dominants all over the key**. Try every target in two keys in the model, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: harder progressions",
      steps: ["ChordCraft Progressions, hard: listen for a chord that should be minor but is major.", "Loop I – III – vi in C (C – E – Am) and sing G♯ rising to A."],
      links: [{ label: "ChordCraft · progressions, hard", href: progressionEar("hard") }, { label: "ChordCraft · I–III–vi in C", href: playProgression("C", "I-III-vi") }],
    },
    hands: {
      title: "Hands: five targets",
      steps: [`**A.** In C: ${secs("C")}.`, `**B.** In G: ${secs("G")}.`, "**C.** C – A7 – Dm – G7 – C, with grips in one area of the neck."],
    },
    music: { steps: ["Find the secondary dominant in the song (if any) and name it by its target."] },
  }),
  loopDay(11, 3, {
    title: "A lick in three keys",
    goal: "This week's lick from LickBank in three keys",
    recall: ["Write the four steps of learning a lick with LickBank."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **A lick in three keys**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: melodies",
      steps: ["ChordCraft Melody, 5 notes, octave range.", "Sing the lick you clipped and write its degrees."],
      links: [{ label: "ChordCraft · melody, 5 notes", href: melodyEar(5, 8, undefined, "vary") }, LICKBANK],
    },
    hands: {
      title: "Hands: your lick",
      steps: ["**A.** The lick in its original key, slowly, from the degrees.", "**B.** The same lick in a key a 4th higher.", "**C.** The same lick in a key a whole step lower."],
    },
    music: { steps: ["Use the lick once over the song's chords."] },
  }),
  loopDay(11, 4, {
    title: "Hearing secondary dominants",
    goal: "Spot a secondary dominant by ear and name its target",
    recall: ["From memory: which chord does each of A7, B7, C7, D7 and E7 lead to in C?"],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing secondary dominants**, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: mixed",
      steps: ["ChordCraft Progressions, hard, 10 trials.", "ChordCraft Chords, sevenths, 10 trials: dominant 7ths are the clue this week."],
      links: [{ label: "ChordCraft · progressions, hard", href: progressionEar("hard") }, { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") }],
    },
    hands: {
      title: "Hands: D and F",
      steps: [`**A.** In D: ${secs("D")}.`, `**B.** In F: ${secs("F")}.`, "**C.** Improvise over C – E7 – Am, landing on G♯ over E7 and A over Am."],
    },
    music: { steps: ["Play the song with its secondary dominants and your lick."] },
  }),
  loopDay(11, 5, {
    title: "Consolidate and quiz",
    goal: "Week 11 quiz cold; record the lick in three keys",
    recall: ["The secondary dominants of G, in the margin of the dry-erase fretboard."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 11 check",
      steps: ["ChordCraft Progressions, hard: exactly 10 trials. Note the score."],
      links: [{ label: "ChordCraft · progressions, hard", href: progressionEar("hard") }],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** Secondary dominants in C. **B.** In G. **C.** The lick in three keys. **D.** The song."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Record the lick in three keys — it is part of Sunday's log."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Secondary dominants in real songs",
    ["Two songs. For each: numerals, with any secondary dominant named by its target (V7/V, V7/vi…).", "Play each, including your lick once."],
    "Record one song's chorus with its secondary dominant.",
  ),
  restDay(11, ["Log Week 11: the usual five. Note the lick-in-three-keys recording in your journal.", "Next week is the last: the final exam on Day 7."]),
];

export const week11Cards: Card[] = [
  {
    place: "Kettle", kind: "In every key", title: "The secondary dominants of C",
    hint: "Each one, and where it leads, before the water boils.",
    answer: [secs("C")],
  },
  {
    place: "Mirror", kind: "Sing it", title: "F♯ → G, then G♯ → A",
    hint: "The borrowed leading tones of D7 → G and E7 → Am.",
    answer: ["Each is a half step up — the pull of a secondary dominant."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Is there a surprise major chord?",
    hint: "Listen for a chord that should be minor but is not.",
    answer: ["Song: ______________________________", "Chord: ______   = V7 of ______"],
  },
  {
    place: "Desk", kind: "Know it", title: "V7/V in G, D and F",
    hint: "A perfect 5th above V, dominant 7th.",
    answer: ["G", "D", "F"].map((k) => { const v = diatonicTriads(k)[4]; return `${k}:  ${secondaryDominant(v.notes[0])} → ${v.name}`; }),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
