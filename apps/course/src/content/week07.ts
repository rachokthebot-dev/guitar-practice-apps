import type { Card, Day } from "./types";
import { chordQuality, degrees, integrationDay, loopDay, metro, playProgression, progressionEar, restDay } from "./days";
import { diatonicSevenths, majorScale } from "@/lib/theory";

const F = "ch07-two-five-one.html";
const twoFiveOne = (k: string) => { const s = diatonicSevenths(k); return [s[1], s[4], s[0]]; };
const iiVI = (k: string) => twoFiveOne(k).map((c) => c.name).join(" – ");

export const week7Days: Day[] = [
  loopDay(7, 1, {
    title: "ii – V – I with sevenths",
    goal: "ii7 – V7 – Imaj7 in C, F and B♭ with the two grips",
    recall: ["Spell the seventh chords of **F** from memory, with numerals."],
    lesson: { file: F, part: "c1", title: "Lesson: chunk 1", steps: ["Read **ii – V – I with sevenths**, do the guitar task, then answer checkpoint 1."] },
    ear: {
      title: "Ear lab: hearing it go home",
      steps: ["Loop ii – V – I in C with sevenths in ChordCraft. Sing the root of each chord, then the top note.", "ChordCraft Chords, Sevenths, 10 trials."],
      links: [
        { label: "ChordCraft · ii–V–I in C, 7ths", href: playProgression("C", "ii-V-I", 70, "intermediate") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
      ],
    },
    hands: {
      title: "Hands: ii – V – I in three keys",
      steps: [
        `**A.** C: ${iiVI("C")} — Dm7 root on 5 (x 5 7 5 6 x), G7 root on 6 (3 x 3 4 3 x), Cmaj7 root on 5 (x 3 5 4 5 x).`,
        `**B.** F: ${iiVI("F")} — the same three grips, 5 frets higher.`,
        `**C.** B♭: ${iiVI("B♭")} — work out the frets with the Week 6 grip model first.`,
      ],
      links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
    },
    music: { steps: ["Choose Week 7's song — a jazz standard or soul tune with ii – V – I in it is ideal. Find where the ii – V's are."] },
  }),
  loopDay(7, 2, {
    title: "Guide tones",
    goal: "Play ii – V – I as two-note guide tones in C, F and G",
    recall: ["From memory: the 3rd and 7th of Dm7, G7 and Cmaj7."],
    lesson: { file: F, part: "c2", title: "Lesson: chunk 2", steps: ["Read **Guide tones: the notes that move**. Play the lines in three keys in the model, do the guitar task, then answer checkpoint 2."] },
    ear: {
      title: "Ear lab: the falling line",
      steps: ["Loop ii – V – I in F (7ths) and sing the guide-tone line 7 → 3 → 7 over it (F → E → E).", "ChordCraft Progressions, medium, 10 trials."],
      links: [
        { label: "ChordCraft · ii–V–I in F, 7ths", href: playProgression("F", "ii-V-I", 70, "intermediate") },
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
      ],
    },
    hands: {
      title: "Hands: guide-tone dyads",
      steps: [
        "**A.** C on strings 4 and 3: F + C → F + B → E + B.",
        "**B.** The same in F and G — find the dyads from the lines in the model.",
        "**C.** Bass note on string 6 or 5, then the dyad: a complete-sounding ii – V – I with three notes.",
      ],
    },
    music: { steps: ["In the song's ii – V's, find and play just the guide tones along with the record."] },
  }),
  loopDay(7, 3, {
    title: "The pentatonic over the changes",
    goal: "Land on a target note as each chord of ii – V – I arrives",
    recall: ["Write the C major pentatonic and, under it, the targets over Dm7, G7 and Cmaj7."],
    lesson: { file: F, part: "c3", title: "Lesson: chunk 3", steps: ["Read **The pentatonic over the changes**, do the guitar task, then answer checkpoint 3."] },
    ear: {
      title: "Ear lab: degrees in context",
      steps: ["ChordCraft Degrees, all seven, all keys.", "ChordCraft Chords, Sevenths, 5 minutes."],
      links: [
        { label: "ChordCraft · all 7 degrees", href: degrees("1,2,3,4,5,6,7", undefined, "vary") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
      ],
    },
    hands: {
      title: "Hands: target practice",
      steps: [
        "**A.** Over a C ii – V – I loop: one note per chord — D, then G, then E.",
        "**B.** Two notes per chord, the second always a target.",
        "**C.** Free phrases in one CAGED position of C, ending each on a target as the chord changes.",
      ],
      links: [{ label: "ChordCraft · ii–V–I in C, 7ths", href: playProgression("C", "ii-V-I", 60, "intermediate") }],
    },
    music: { steps: ["Improvise for one minute over the song's chorus using the key's pentatonic, aiming at chord tones."] },
  }),
  loopDay(7, 4, {
    title: "Hearing ii – V – I",
    goal: "Pick ii – V – I out of four-chord progressions by ear",
    recall: ["Write ii – V – I in G, D and A from memory."],
    lesson: { file: F, part: "c4", title: "Lesson: chunk 4", steps: ["Read **Hearing ii – V – I**, then answer checkpoint 4."] },
    ear: {
      title: "Ear lab: harder progressions",
      steps: ["ChordCraft Progressions, hard: listen for the m7 → 7 → home pattern.", "ChordCraft Chords, Sevenths, 10 trials."],
      links: [
        { label: "ChordCraft · progressions, hard", href: progressionEar("hard") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
      ],
    },
    hands: {
      title: "Hands: three more keys",
      steps: [`**A.** G: ${iiVI("G")}.`, `**B.** D: ${iiVI("D")}.`, `**C.** A: ${iiVI("A")}.`],
    },
    music: { steps: ["Write the song's chorus as numerals and mark every ii – V."] },
  }),
  loopDay(7, 5, {
    title: "Consolidate and quiz",
    goal: "Week 7 quiz cold; ii – V – I in six keys",
    recall: ["Write ii – V – I in all six keys (C F B♭ G D A) in the margin."],
    lesson: { file: F, part: "quiz", title: "Lesson: chapter quiz", steps: ["Take the **chapter quiz** without rereading."] },
    ear: {
      title: "Ear lab: the Week 7 check",
      steps: ["ChordCraft Progressions, medium: exactly 10 trials.", "ChordCraft Chords, Sevenths: exactly 10 trials."],
      links: [
        { label: "ChordCraft · progressions, medium", href: progressionEar("medium") },
        { label: "ChordCraft · maj7 / 7 / m7", href: chordQuality("maj7,dom7,m7", "vary") },
      ],
    },
    hands: {
      title: "Hands: everything, mixed",
      steps: ["Four topics in a random order, 3 minutes each: **A.** ii – V – I, random key. **B.** Guide-tone dyads. **C.** Target-note phrases. **D.** The song."],
      links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
    },
    music: { steps: ["Comp the song's chorus with seventh grips, then improvise one chorus over it."] },
    ankiExtra: "Add a card for each quiz question you missed, in your own words.",
  }),
  integrationDay(
    "ii – V – I in the wild",
    ["Two songs. For each: key, chorus numerals, and every ii – V you can find.", "Play the guide tones of each ii – V along with the record."],
    "Record one minute of improvising over a ii – V – I loop, aiming at targets.",
  ),
  restDay(7, [
    "Log Week 7: **fretboard**, **degrees**, **chords** (sevenths), **sing-back**, **transcription**, and the **progressions** score.",
    "Next week ends with the second monthly exam.",
  ]),
];

const cPent = [0, 1, 2, 4, 5].map((i) => majorScale("C")[i]);
export const week7Cards: Card[] = [
  {
    place: "Kettle", kind: "In every key", title: "ii – V – I in F, B♭ and D",
    hint: "All three before the water boils.",
    answer: ["F", "B♭", "D"].map((k) => `${k}:  ${iiVI(k)}`),
  },
  {
    place: "Mirror", kind: "Sing it", title: "The guide tones in C",
    hint: "Hum C – B – B, then F – F – E. Two lines, two half steps.",
    answer: ["7 → 3 → 7:  C → B → B", "3 → 7 → 3:  F → F → E"],
  },
  {
    place: "Door", kind: "Song of the week", title: "Where are the ii – V's?",
    hint: "Hum the chorus bass on the way out; mark each 2 → 5.",
    answer: ["Song: ______________________________", "ii – V at: ________________________"],
  },
  {
    place: "Desk", kind: "Target it", title: "C pentatonic over Dm7, G7, Cmaj7",
    hint: "Which notes land on each chord?",
    answer: twoFiveOne("C").map((c) => `${c.name}:  ${cPent.filter((n) => c.notes.includes(n)).join(" ")}`),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];
