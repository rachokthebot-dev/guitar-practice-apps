import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, melodyEar, metro, modesEar, playProgression, restDay } from "./days";

const F = "ch12-improvising-final.html";

export const week12Days: Day[] = [
  loopDay(12, 1, {
    title: "Land on 3rds and 7ths",
    goal: "A target line through I – vi – ii – V in C and G",
    recall: ["Spell the seventh chords of I – vi – ii – V in C and G."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **Land on 3rds and 7ths**, try all three progressions in the model, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: the line over the loop",
      steps: ["Loop I – vi – ii – V in C (7ths) and sing E – G – F – F over it, one note per bar.", "ChordCraft Degrees, all seven, 5 minutes."],
      links: [{ label: "ChordCraft · I–vi–ii–V in C, 7ths", href: playProgression("C", "I-vi-ii-V", 70, "intermediate") }, { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") }],
    },
    hands: {
      title: "Hands: target lines",
      steps: ["**A.** E – G – F – F over I – vi – ii – V in C, as whole notes.", "**B.** The same line two areas of the neck apart.", "**C.** The G version from the model: B – D – C – C."],
      links: [{ label: "ChordCraft · I–vi–ii–V in G, 7ths", href: playProgression("G", "I-vi-ii-V", 70, "intermediate") }],
    },
    music: { steps: ["Choose Week 12's song — your favourite from the twelve weeks. Find a target line through its chorus."] },
  }),
  loopDay(12, 2, {
    title: "Approach notes",
    goal: "Arrive at every target with an enclosure",
    recall: ["Write the target line for ii – V – I in F from memory."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Approach notes**, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: melodies",
      steps: ["ChordCraft Melody, 5 notes, octave range: listen for approach-like half steps."],
      links: [{ label: "ChordCraft · melody, 5 notes", href: melodyEar(5, 8, undefined, "vary") }],
    },
    hands: {
      title: "Hands: approach",
      steps: ["**A.** Half step below each target on the I – vi – ii – V line.", "**B.** Scale step above each target.", "**C.** Enclosures: F – D♯ – E, A – F♯ – G, and so on."],
    },
    music: { steps: ["Solo over the song's chorus with targets and one enclosure per phrase."] },
  }),
  loopDay(12, 3, {
    title: "Phrasing",
    goal: "Phrases with space, off-beat starts and call-and-response",
    recall: ["List the five phrasing habits from memory."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **Phrasing: rhythm and space**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: mixed review",
      steps: ["10 degrees, 10 sevenths, 5 modes (four colours)."],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
        { label: "ChordCraft · four modes", href: modesEar("dorian,phrygian,lydian,mixolydian", "vary") },
      ],
    },
    hands: {
      title: "Hands: phrasing",
      steps: ["**A.** Two bars playing, two bars resting, over ii – V – I.", "**B.** Start every phrase on beat 2 for a minute.", "**C.** Call and response: a three-note idea, then its answer."],
      links: [{ label: "ChordCraft · ii–V–I in C, 7ths", href: playProgression("C", "ii-V-I", 70, "intermediate") }],
    },
    music: { steps: ["Two minutes of soloing over the song, using all five habits."] },
  }),
  loopDay(12, 4, {
    title: "Rehearse the final exam",
    goal: "Every exam part once, untimed",
    recall: ["Ten random positions (drill), then ii – V – I in D aloud."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **The final exam, and keeping it going**, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: exam rehearsal",
      steps: ["Degrees, sevenths, melodies (5 notes) and modes — 5 trials each."],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
        { label: "ChordCraft · melody, 5 notes", href: melodyEar(5, 8, undefined, "vary") },
        { label: "ChordCraft · four modes", href: modesEar("dorian,phrygian,lydian,mixolydian", "vary") },
      ],
    },
    hands: {
      title: "Hands: exam pieces",
      steps: ["**A.** ii – V – I in three keys; I – vi – ii – V in one.", "**B.** Ten notes on the neck, aloud.", "**C.** Two minutes improvising over ii – V – I."],
    },
    music: { steps: ["Play the song from top to bottom — the version you will remember the course by."] },
  }),
  loopDay(12, 5, {
    title: "Final quiz",
    goal: "The final quiz, cold",
    recall: ["Dry-erase fretboard: anything you choose, from memory."],
    lesson: { file: F, part: "quiz", title: "Lesson: final quiz", steps: ["Take the **final quiz** — it spans all twelve weeks."] },
    ear: {
      title: "Ear lab: light",
      steps: ["Ten minutes of whichever ChordCraft mode you enjoy most."],
      links: [{ label: "ChordCraft · ear training", href: "/chordcraft/ear-training" }],
    },
    hands: {
      title: "Hands: free",
      steps: ["Twelve minutes of anything from the course you want to keep — your choice is information about what stuck."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Play the song for fun."] },
    ankiExtra: "Add a card for each quiz question you missed — the deck continues after the course.",
  }),
  integrationDay(
    "Music, all of it",
    ["Play three songs from across the course, end to end, using everything: chords from numerals, the melody, and a short solo landing on targets."],
    "Record one complete performance.",
  ),
  restDay(
    12,
    [
      "Log Week 12: all five benchmarks.",
      "On the Benchmarks page, compare Weeks 0, 4, 8 and 12 for every line.",
    ],
    [
      {
        id: "exam",
        title: "Final exam (recorded)",
        minutes: 30,
        steps: [
          "Same room and time of day as every exam. Phone recording.",
          "**1.** Ten notes anywhere on the neck. **2.** ii – V – I in three keys with grips; I – vi – ii – V in one. **3.** Sing 1–7–1, 5–3–1 and a 6-note melody back over a drone (cents).",
          "**4.** ChordCraft: degrees, sevenths, melodies (5 notes) and modes. **5.** An unheard song: key, chorus numerals, the first melody phrase as degrees. **6.** Two minutes of improvising over ii – V – I, landing on targets.",
          "Watch the Week 0, 4, 8 and 12 videos back to back.",
        ],
      },
      {
        id: "next",
        title: "Plan what comes next",
        minutes: 10,
        steps: [
          "Keep Anki daily. Keep one transcription and one lick a week. Put the monthly exam on the first of every month.",
          "Write the plan in the Week reflection below: three skills to grow next, and a 10-minute daily practice for each.",
        ],
      },
    ],
  ),
];

export const week12Cards: Card[] = [
  {
    place: "Kettle", kind: "Target it", title: "The line through I – vi – ii – V in C",
    hint: "One 3rd or 7th per chord, each the nearest.",
    answer: ["Cmaj7 Am7 Dm7 G7  →  E  G  F  F"],
  },
  {
    place: "Mirror", kind: "Sing it", title: "F – D♯ – E",
    hint: "An enclosure: above, below, target.",
    answer: ["The target, E, lands on the beat; F and D♯ come just before it."],
  },
  {
    place: "Door", kind: "Song of the week", title: "A target line through the chorus",
    hint: "Hum it on the way out.",
    answer: ["Song: ______________________________", "Targets: ____ ____ ____ ____"],
  },
  {
    place: "Desk", kind: "Know it", title: "The five phrasing habits",
    hint: "Name all five before opening the laptop.",
    answer: ["Leave space · start off the beat · call and response", "repeat with a change · end on a target"],
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
