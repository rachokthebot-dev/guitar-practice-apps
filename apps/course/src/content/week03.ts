import type { Card, Day } from "./types";
import { DRILL, chordQuality, degrees, integrationDay, loopDay, metro, restDay } from "./days";
import { diatonicTriads, fretsOf, pcOf } from "@/lib/theory";

const F = "ch03-whole-neck-chords-of-a-key.html";

export const week3Days: Day[] = [
  loopDay(3, 1, {
    title: "Strings 2 and 1: the whole neck",
    goal: "Natural notes on strings 2 and 1",
    recall: ["Dry-erase fretboard: fill in **every natural on strings 6–3** from memory, in black. Circle mistakes in red after checking."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Strings 2 and 1: the whole neck**, do its guitar task, and answer checkpoint 1."] },
    ear: {
      title: "Ear lab: adding 6",
      steps: [
        "ChordCraft Degrees with **1 to 6**, keys C and G. Sing first; 6 leans down to 5.",
        "Drone on A: sing **1 – 3 – 5 – 6 – 5 – 3 – 1**.",
      ],
      links: [{ label: "ChordCraft · degrees 1–6", href: degrees("1,2,3,4,5,6", "C,G") }],
    },
    hands: {
      title: "Hands: the top strings",
      steps: [
        "**A.** Every natural on string 2, B (open) to B (fret 12), saying names.",
        "**B.** String 1: call a note, play it on string 6 **and** string 1 at the same fret.",
        "**C.** Octave shapes landing on strings 2 and 1 (from strings 4 and 3: two over, three up).",
      ],
    },
    music: { steps: ["Choose Week 3's song. Find its home note on all six strings within frets 0–12."] },
  }),
  loopDay(3, 2, {
    title: "Inversions",
    goal: "Any major or minor triad in all three inversions on strings 3-2-1",
    recall: ["Name 10 random positions on **all six strings** (drill). Don't log it.", "Spell D major, A minor and E major from memory."],
    recallLinks: [DRILL],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Inversions: the same chord, re-stacked**. Try every inversion of C and G on two string sets in the model, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: adding 7",
      steps: [
        "ChordCraft Degrees with **all seven**, keys C and G. 7 pulls **up** to 1 — sing it home one step up.",
        "Then 3 minutes of ChordCraft Chords with **major, minor and diminished**. Diminished sounds tight: two small thirds.",
      ],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", "C,G") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim") },
      ],
    },
    hands: {
      title: "Hands: inversions",
      steps: [
        "**A.** C on strings 3-2-1: root position (5·5·3), 1st inversion (9·8·8), 2nd inversion (0·1·0). Name the bass note before each.",
        "**B.** G on strings 3-2-1: find all three in the model first, then play them without looking.",
        "**C.** C on strings 4-3-2: root position (10·9·8), 1st (2·0·1), 2nd (5·5·5).",
      ],
    },
    music: { steps: ["Play the song's first chord in two different inversions and pick the one that sounds closest to the record."] },
  }),
  loopDay(3, 3, {
    title: "The chords of a key",
    goal: "Spell and play the seven chords of C and G",
    recall: ["Write **I ii iii IV V vi vii°** and the quality of each from memory. Then spell the chords of C."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **The chords of a key**. Step through all seven degrees of G in the model, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: all seven, any key",
      steps: [
        "ChordCraft Degrees, **all seven, all keys, mixed sounds**. Sing first; for 7 sing up, for the rest sing down.",
        "ChordCraft Chords, major / minor / diminished: 10 trials.",
      ],
      links: [
        { label: "ChordCraft · all 7, all keys", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: chords of a key",
      steps: [
        "**A.** The seven chords of C as triads on strings 3-2-1, climbing the neck, saying each numeral.",
        "**B.** The same in G.",
        "**C.** Random numeral call in C or G: say “IV in G”, play it within four clicks.",
      ],
      links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
    },
    music: { steps: ["Which of the seven chords of the song's key appear in its chorus? Write the numerals you hear, even as guesses."] },
  }),
  loopDay(3, 4, {
    title: "Key signatures, 6 and 7, diminished",
    goal: "Name any key's sharps or flats; hear 6 and 7; resolve vii° to I",
    recall: ["Write the key signatures of **G, D, A, E, F and B♭** from memory, in order (F C G D… / B E A…)."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Key signatures, all seven degrees, and diminished**, do the guitar task, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: 6 and 7 in focus",
      steps: [
        "ChordCraft Degrees with **5, 6, 7 and 1** only, all keys — the notes around home. Sing each one to 1.",
        "ChordCraft Chords, major / minor / diminished, mixed sounds.",
      ],
      links: [
        { label: "ChordCraft · degrees 5, 6, 7, 1", href: degrees("1,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: tension and release",
      steps: [
        "**A.** B° → C on strings 3-2-1 (4·3·1 → 5·5·3). Then F♯° → G and C♯° → D: find them in the model first.",
        "**B.** The seven chords of D on strings 3-2-1.",
        "**C.** Drone improvisation in G with all seven degrees: lean on 7 and resolve it to 1.",
      ],
    },
    music: { steps: ["Work out the song's key: count its sharps or flats from the chords you found. Write the key signature."] },
  }),
  loopDay(3, 5, {
    title: "Consolidate and quiz",
    goal: "Week 3 quiz cold; everything mixed",
    recall: ["Dry-erase fretboard: **every natural on all six strings**. In the margin, the chords of **A major**."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 3 check",
      steps: [
        "ChordCraft Degrees, all seven, all keys, mixed sounds: **exactly 20 trials**. Note the score.",
        "ChordCraft Chords, major / minor / diminished: **exactly 10 trials**.",
      ],
      links: [
        { label: "ChordCraft · all 7, all keys", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj / min / dim", href: chordQuality("maj,min,dim", "vary") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** Naturals on strings 2 and 1. **B.** Inversions of C, G, D on 3-2-1. **C.** Chords of C, G or D by numeral. **D.** vii° → I in three keys."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song's chorus chords using inversions so your hand barely moves between them."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "Use the week on real songs",
    [
      "Pick three songs. For each: find home, work out the key, and write the chorus chords as numerals (guesses are fine).",
      "Play each chorus with inversions on strings 3-2-1 or 4-3-2, choosing shapes that sit close together.",
    ],
    "Record the song's chorus played with close inversions. Listen back: are the chord changes smooth?",
  ),
  restDay(3, [
    "Log Week 3: **fretboard naming** (all six strings from now on), **all seven degrees** (20 trials), **chords maj/min/dim** (10 trials), **sing-back** cents on 1-3-5-6-5-3-1 and 7-1.",
    "Next week ends with the first monthly exam; this week's numbers are the ones it is compared against, alongside Week 0.",
  ]),
];

/* ---------- the week's prompt cards -------------------------------- */

const f = pcOf("F");
const g = diatonicTriads("G");
export const week3Cards: Card[] = [
  {
    place: "Kettle", kind: "Find them all", title: "Every F on strings 2 and 1",
    hint: "Then the same on strings 6 and 5 — the high and low E match.",
    answer: [`Frets 0–12: string 2 fret ${fretsOf(2, f, 12).join(", ")} · string 1 fret ${fretsOf(1, f, 12).join(", ")}`],
    fretboard: { note: "F", strings: [1, 2] },
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – 7 – 1, then 5 – 6 – 5",
    hint: "Hum each pair and feel which way it pulls.",
    answer: ["7 is the leading tone: it pulls up to 1.", "6 leans down to 5."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Which key — and how many sharps or flats?",
    hint: "Find home on the way out; work out the signature by tonight.",
    answer: ["Song: ______________________________", "Key: _______   sharps/flats: _______________"],
  },
  {
    place: "Desk", kind: "Spell it", title: "The seven chords of G major",
    hint: "I ii iii IV V vi vii° — say them before opening the laptop.",
    answer: [g.map((c) => c.roman).join("   "), g.map((c) => c.name).join("   ")],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
