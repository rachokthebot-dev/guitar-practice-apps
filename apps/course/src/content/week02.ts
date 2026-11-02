import type { Card, Day } from "./types";
import { DRILL, chordQuality, degrees, integrationDay, loopDay, metro, restDay } from "./days";
import { fretsOf, pcOf, triadNotes } from "@/lib/theory";

const F = "ch02-intervals-triads.html";

export const week2Days: Day[] = [
  loopDay(2, 1, {
    title: "Strings 4 and 3",
    goal: "Natural notes on strings 4 and 3",
    recall: [
      "On the **dry-erase fretboard**, fill in every natural note on strings 6 and 5 from memory. Then add any you already know on strings 4 and 3.",
    ],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Strings 4 and 3, and the B-string shift**, do its guitar task, and answer checkpoint 1."] },
    ear: {
      title: "Ear lab: adding 2",
      steps: [
        "ChordCraft Degrees with **1, 2 and 3**, keys C and G. Sing first, then sing down to 1. 2 is the first tense note: feel it lean.",
        "Drone on D: sing **1 – 2 – 3 – 2 – 1** slowly, holding each note until the tuner settles.",
      ],
      links: [{ label: "ChordCraft · degrees 1, 2, 3", href: degrees("1,2,3", "C,G") }],
    },
    hands: {
      title: "Hands: strings 4 and 3",
      steps: [
        "**A.** Every natural on string 4, D (open) to D (fret 12), saying names; then back down.",
        "**B.** The same on string 3, G to G.",
        "**C.** Octave shape from strings 4 and 3: **two strings over, three frets up**. Play each natural and its octave.",
      ],
    },
    music: { steps: ["Choose Week 2's song. Find its home note on strings 4 or 3 as well as 6 or 5, and play the root along with the chorus on the higher string."] },
  }),
  loopDay(2, 2, {
    title: "Intervals as shapes",
    goal: "m3, M3, P4, P5 and octave from any note",
    recall: [
      "Name 10 random positions on strings 6–3 (drill below). Don't log it.",
      "Write the semitone size of m3, M3, P4 and P5 from memory.",
    ],
    recallLinks: [DRILL],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Intervals: distances with names**. In the model, say the upper note before you look. Do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: 1 to 5, and a first listen to chord colour",
      steps: [
        "ChordCraft Degrees with **1 to 5**, keys C and G. Sing first.",
        "Then 3 minutes of ChordCraft **Chords**, major vs minor. Just listen for the middle note; don't worry about the score yet.",
      ],
      links: [
        { label: "ChordCraft · degrees 1–5", href: degrees("1,2,3,4,5", "C,G") },
        { label: "ChordCraft · major vs minor", href: chordQuality("maj,min") },
      ],
    },
    hands: {
      title: "Hands: interval shapes",
      steps: [
        "**A.** From every natural on string 6, play the **P4** (same fret) and **P5** (two up) on string 5, naming the upper note first.",
        "**B.** From naturals on string 5, play the **M3** (one back) and **m3** (two back) on string 4.",
        "**C.** Across G–B: from naturals on string 3, play the M3 on string 2 at the **same fret** — one further up than usual.",
      ],
    },
    music: { steps: ["Hum the first two notes of the song's melody. Which interval is it? Find both notes on one pair of strings."] },
  }),
  loopDay(2, 3, {
    title: "Major and minor triads",
    goal: "Build and play major and minor triads on strings 3-2-1",
    recall: ["Spell **C, G, D and A major** triads on paper, then write what changes to make each minor. Check with the lesson's triad model."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Triads: two thirds stacked**, switch the model between major and minor in three keys, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: hearing the 3rd",
      steps: [
        "ChordCraft **Chords**, major vs minor: for each chord, **sing the three notes** from the bottom, then answer. Aim for 20 trials.",
        "Then ChordCraft Degrees, 1 to 5, **all keys, mixed sounds**.",
      ],
      links: [
        { label: "ChordCraft · major vs minor", href: chordQuality("maj,min") },
        { label: "ChordCraft · degrees 1–5, all keys", href: degrees("1,2,3,4,5", undefined, "vary") },
      ],
    },
    hands: {
      title: "Hands: triads on 3-2-1",
      steps: [
        "**A.** C, D and A major on strings 3-2-1 (5·5·3, 7·7·5, 2·2·0), each followed by its minor (lower the middle note one fret).",
        "**B.** E and G major and minor: work out the shapes in the model first, then play them without looking.",
        "**C.** Random call: say a root and a quality, find it on 3-2-1 within four clicks at 60 bpm.",
      ],
      links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
    },
    music: { steps: ["Find the song's first chord on strings 3-2-1. Is it major or minor? Decide by ear first, then check the shape."] },
  }),
  loopDay(2, 4, {
    title: "Hearing 2 and 4, hearing the 3rd",
    goal: "Degrees 1–5 and major vs minor by ear",
    recall: ["From memory, draw the next-string shapes for m3, M3, P4, P5 and the octave. Then spell **F major and F minor**."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing 2 and 4, and hearing the 3rd**, do the guitar task, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: sing-to-home",
      steps: [
        "ChordCraft Degrees, **1 to 5, all keys, mixed sounds**. For each note sing it, then sing step by step to 1, then answer.",
        "ChordCraft Chords, major vs minor, **mixed sounds**.",
      ],
      links: [
        { label: "ChordCraft · degrees 1–5, all keys", href: degrees("1,2,3,4,5", undefined, "vary") },
        { label: "ChordCraft · major vs minor, mixed", href: chordQuality("maj,min", "vary") },
      ],
    },
    hands: {
      title: "Hands: mixed",
      steps: [
        "**A.** Root-position major triads on 3-2-1 for C, G, D, A and E, climbing and descending.",
        "**B.** Interval call: pick a random note on strings 6–3 and play the interval you name (m3, M3, P4, P5, octave).",
        "**C.** Drone on D: improvise slowly on strings 4 and 3 with degrees 1 to 5 only, naming each as you land.",
      ],
    },
    music: { steps: ["Play through the song's chorus and decide, by ear, whether each chord is major or minor. Write the answers down."] },
  }),
  loopDay(2, 5, {
    title: "Consolidate and quiz",
    goal: "Week 2 quiz cold; everything mixed",
    recall: ["Dry-erase fretboard: fill in **every natural on strings 6–3**. Spell the triads of **B♭ and E♭** (major and minor) in the margin."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading. Anything you miss goes into Anki tonight."] },
    ear: {
      title: "Ear lab: the Week 2 check",
      steps: [
        "ChordCraft Degrees, 1 to 5, all keys, mixed sounds: **exactly 20 trials**, singing first. Note the score.",
        "ChordCraft Chords, major vs minor: **exactly 10 trials**. Note the score for Sunday.",
      ],
      links: [
        { label: "ChordCraft · degrees 1–5, all keys", href: degrees("1,2,3,4,5", undefined, "vary") },
        { label: "ChordCraft · major vs minor", href: chordQuality("maj,min", "vary") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: [
        "Four topics in a random order, 3 minutes each: **A.** Naturals on strings 4 and 3. **B.** Interval shapes from random notes. **C.** Major/minor triads on 3-2-1. **D.** Octave shapes from every string.",
      ],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song's chords as triads on strings 3-2-1 along with the recording, even if only on the chorus."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Use the week on real songs",
    [
      "Pick three songs (this week's plus two others).",
      "For each: find home, then decide by ear whether the first three chords are major or minor. Play them as triads on 3-2-1.",
      "Find one melody moment that sits on 2 or 4 and feel it lean toward home.",
    ],
    "Record yourself playing the song's chords on strings 3-2-1. Listen back: did each chord land on time?",
  ),
  restDay(2, [
    "Log Week 2: **fretboard naming** (strings 6–3), **degrees 1–5** (20 trials), **chords major vs minor** (10 trials), **sing-back** cents on 1-2-3-4-5-4-3-2-1.",
    "Compare with Week 1. Chord quality is new: this week's number is its baseline.",
  ]),
];

/* ---------- the week's prompt cards -------------------------------- */

const c = pcOf("C");
export const week2Cards: Card[] = [
  {
    place: "Kettle", kind: "Find them all", title: "Every C on strings 4 and 3",
    hint: "Picture the neck. Find both before the water boils.",
    answer: [`Frets 0–12: string 4 fret ${fretsOf(4, c, 12).join(", ")} · string 3 fret ${fretsOf(3, c, 12).join(", ")}`],
    fretboard: { note: "C", strings: [3, 4] },
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – 2 – 3 – 4 – 5 – 4 – 3 – 2 – 1",
    hint: "Hum it before brushing. Feel which notes lean.",
    answer: ["do – re – mi – fa – sol and back.", "2 leans down to 1; 4 leans down to 3."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Is the first chord major or minor?",
    hint: "Sing its three notes from the bottom on the way out.",
    answer: ["Song: ______________________________", "First chord: _______   major / minor"],
  },
  {
    place: "Desk", kind: "Spell it", title: "C, G and D — major and minor",
    hint: "Two thirds stacked. Spell all six before opening the laptop.",
    answer: ["C", "G", "D"].map((r) => `${r}: ${triadNotes(r).join(" ")}   ·   ${r}m: ${triadNotes(r, true).join(" ")}`),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
