import type { Card, Day, Week } from "./types";
import { anki, close, degrees, lessonPart, metro, prime, run } from "./days";
import { week2Cards, week2Days } from "./week02";
import { week3Cards, week3Days } from "./week03";
import { week4Cards, week4Days } from "./week04";
import { week5Cards, week5Days } from "./week05";
import { week6Cards, week6Days } from "./week06";
import { week7Cards, week7Days } from "./week07";
import { week8Cards, week8Days } from "./week08";
import { week9Cards, week9Days } from "./week09";
import { week10Cards, week10Days } from "./week10";
import { week11Cards, week11Days } from "./week11";
import { week12Cards, week12Days } from "./week12";
import { fretsOf, majorScale, pcOf } from "@/lib/theory";

const L1 = (day: number, part: string) => lessonPart("ch01-fretboard-scale-degrees.html", 1, day, part);

/* ---------- Week 1 ------------------------------------------------- */

const week1Days: Day[] = [
  {
    day: 1,
    kind: "loop",
    title: "The alphabet and string 6",
    goal: "Natural notes on string 6, frets 0–12",
    blocks: [
      prime("Natural notes on string 6, frets 0–12"),
      {
        id: "retrieve",
        title: "Pretest (guess first)",
        minutes: 5,
        steps: [
          "Before reading anything, write the musical alphabet A–G and **mark where you think the two half steps are**.",
          "Guess the frets of A, C and D on the low E string. Write the guesses down — wrong guesses still help, as long as you check them.",
        ],
      },
      {
        id: "lesson",
        title: "Lesson: chunk 1",
        minutes: 7,
        steps: ["Read **Seven letters, twelve notes, two half steps** and answer checkpoint 1 from memory.", "Then check your pretest guesses."],
        links: [{ label: "Week 1 · chunk 1", href: L1(1, "c1") }],
      },
      {
        id: "ear",
        title: "Ear lab: 1 or 5",
        minutes: 10,
        steps: [
          "ChordCraft Degrees with **1 and 5** only, keys C and G. Before every answer, **sing the note**, then sing down to 1.",
          "Then 3 minutes with the drone app on C: sing **1 – 5 – 1** slowly and watch the tuner. Hold each note until the needle settles.",
        ],
        links: [{ label: "ChordCraft · degrees 1, 5", href: degrees("1,5", "C,G") }],
      },
      {
        id: "hands",
        title: "Hands: string 6",
        minutes: 12,
        steps: [
          "Three topics, **2 minutes each, twice through** (Metronome timer at 2:00). Rest 10–20 s between topics, hands off.",
          "**A.** Play every natural note on string 6 from E (open) to E (fret 12), saying each name. Then back down.",
          "**B.** Random call: think of a letter, find it on string 6, check it against fret 12's octave if it is above fret 6.",
          "**C.** The two half steps: play E–F and B–C on string 6, then a whole step from every other natural. Say “half” or “whole”.",
          "Slow enough to be right. If you miss, stop and fix that exact note before going on.",
        ],
        links: [{ label: "Metronome · 2 min timer", href: metro(60, 120) }],
      },
      {
        id: "music",
        title: "Song of the week",
        minutes: 4,
        steps: [
          "Choose this week's song: one you love, in standard tuning, with a clear bass. Import it into Shreddy.",
          "Play it and **hum the note that feels like home**. Find that note on string 6 and play it along with the recording.",
        ],
        links: [{ label: "Shreddy", href: "/shreddy" }],
      },
      close,
      anki(
        "First day: add the **30 starter cards** (see the Setup page task “Anki” and the list in the Week 1 overview), 10 new per day."
      ),
      run,
    ],
  },
  {
    day: 2,
    kind: "loop",
    title: "String 5 and the octave shape",
    goal: "Natural notes on string 5 + the octave shape",
    blocks: [
      prime("Natural notes on string 5 + the octave shape"),
      {
        id: "retrieve",
        title: "Cold recall",
        minutes: 5,
        showsYesterday: true,
        steps: [
          "Answer yesterday's question (above) first.",
          "On the **dry-erase fretboard**, fill in every natural note on string 6 from memory, in black. Then check and circle mistakes in red.",
        ],
      },
      {
        id: "lesson",
        title: "Lesson: chunk 2",
        minutes: 7,
        steps: [
          "Read **Map the two low strings**. In the model, say each note out loud before reading the readout.",
          "Answer checkpoint 2 from memory.",
        ],
        links: [{ label: "Week 1 · chunk 2", href: L1(2, "c2") }],
      },
      {
        id: "ear",
        title: "Ear lab: 1, 3 or 5",
        minutes: 10,
        steps: [
          "ChordCraft Degrees with **1, 3 and 5**, keys C and G. Sing first, then sing step by step to 1, counting the steps.",
          "Drone on G: sing **1 – 3 – 5 – 3 – 1** (do–mi–sol–mi–do). Log nothing yet; just watch the needle.",
        ],
        links: [{ label: "ChordCraft · degrees 1, 3, 5", href: degrees("1,3,5", "C,G") }],
      },
      {
        id: "hands",
        title: "Hands: string 5 and octaves",
        minutes: 12,
        steps: [
          "Three topics, 2 minutes each, twice through. 10–20 s rests.",
          "**A.** Every natural on string 5, A (open) to A (fret 12), saying names; then back down.",
          "**B.** Octave shape: for each natural on string 6, play it and then its octave **two strings over, two frets up** on string 4.",
          "**C.** Random call at 60 bpm: say a letter on beat 1, find it on string 6 **or** 5 before beat 5.",
        ],
        links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
      },
      {
        id: "music",
        title: "Song of the week",
        minutes: 4,
        steps: ["Find the song's home note on **string 5** as well. Play the root along with the chorus, switching strings."],
      },
      close,
      anki(),
      run,
    ],
  },
  {
    day: 3,
    kind: "loop",
    title: "The major scale pattern",
    goal: "W W H W W W H — C and G major on one string",
    blocks: [
      prime("W W H W W W H — C and G major on one string"),
      {
        id: "retrieve",
        title: "Cold recall",
        minutes: 5,
        showsYesterday: true,
        steps: [
          "Yesterday's question first.",
          "Timed: name 10 random positions on strings 6 and 5 (Benchmarks page → random positions). Note the time; don't log it.",
          "Write the octave-shape rule from memory for strings 6/5 and for 4/3.",
        ],
        links: [{ label: "Random positions", href: "/course/benchmarks#drill" }],
      },
      {
        id: "lesson",
        title: "Lesson: chunk 3",
        minutes: 7,
        steps: ["Read **The major scale is a step pattern**. Switch on the trap in F and see what breaks.", "Answer checkpoint 3."],
        links: [{ label: "Week 1 · chunk 3", href: L1(3, "c3") }],
      },
      {
        id: "ear",
        title: "Ear lab: 1, 3, 5 in any key",
        minutes: 10,
        steps: [
          "ChordCraft Degrees with **1, 3, 5 in all keys** and **changing sounds**. Sing first.",
          "If you are above 80%, stay; below 60%, go back to keys C and G for the second half.",
        ],
        links: [{ label: "ChordCraft · 1, 3, 5 · all keys · mixed sounds", href: degrees("1,3,5", undefined, "vary") }],
      },
      {
        id: "hands",
        title: "Hands: one-string scales",
        minutes: 12,
        steps: [
          "Three topics, 2 minutes each, twice through.",
          "**A.** C major on string 5 from fret 3 to fret 15, saying the note names.",
          "**B.** G major on string 6 from fret 3 to fret 15, saying the **degree numbers** 1–8 instead.",
          "**C.** Start on a random fret of string 5 and play W W H W W W H, naming the scale you just played.",
        ],
        links: [{ label: "Metronome · 2 min timer", href: metro(60, 120) }],
      },
      {
        id: "music",
        title: "Song of the week",
        minutes: 4,
        steps: ["Hum the first three notes of the chorus melody. Try to find them on **one string**, starting from the home note."],
      },
      close,
      anki(),
      run,
    ],
  },
  {
    day: 4,
    kind: "loop",
    title: "Spelling scales, singing degrees",
    goal: "Spell G, D and F major; sing 1-3-5 in any key",
    blocks: [
      prime("Spell G, D and F major; sing 1-3-5 in any key"),
      {
        id: "retrieve",
        title: "Cold recall",
        minutes: 5,
        showsYesterday: true,
        steps: [
          "Yesterday's question first.",
          "On paper, spell **G, D and F major** from memory — one letter per degree. Check them with the scale model afterwards.",
        ],
      },
      {
        id: "lesson",
        title: "Lesson: chunk 4",
        minutes: 7,
        steps: ["Read **Scale degrees: hearing notes as roles**. Use the play button with the same degree in three keys.", "Answer checkpoint 4."],
        links: [{ label: "Week 1 · chunk 4", href: L1(4, "c4") }],
      },
      {
        id: "ear",
        title: "Ear lab: sing-to-home",
        minutes: 10,
        steps: [
          "ChordCraft Degrees, **1, 3, 5, all keys, mixed sounds**. For each note: sing it, then sing **step by step to 1** counting the steps, then answer.",
          "Drone on a random key: sing 1-3-5-3-1, then 5-3-1. Watch the tuner on the 3 — it is the note most people sing flat.",
        ],
        links: [{ label: "ChordCraft · 1, 3, 5 · all keys", href: degrees("1,3,5", undefined, "vary") }],
      },
      {
        id: "hands",
        title: "Hands: degree hunt",
        minutes: 12,
        steps: [
          "Three topics, 2 minutes each, twice through.",
          "**A.** D major on string 5 from fret 5, saying note names.",
          "**B.** Degree hunt in G: find every **1, 3 and 5** (G, B, D) on strings 6 and 5, frets 0–12, in 60 seconds.",
          "**C.** Random call on strings 6 and 5 at 60 bpm, as on Day 2.",
        ],
        links: [{ label: "Metronome · 60 bpm", href: metro(60, 120) }],
      },
      {
        id: "music",
        title: "Drone improvisation",
        minutes: 4,
        steps: [
          "Drone on G. Improvise slowly using only **G, B and D** on strings 6–4, naming each degree aloud as you land on it.",
          "Notice that every note feels at rest. Next week adds the notes that want to move.",
        ],
      },
      close,
      anki(),
      run,
    ],
  },
  {
    day: 5,
    kind: "loop",
    title: "Consolidate and quiz",
    goal: "Week 1 quiz cold; everything interleaved",
    blocks: [
      prime("Week 1 quiz cold; everything interleaved"),
      {
        id: "retrieve",
        title: "Cold recall",
        minutes: 5,
        showsYesterday: true,
        steps: [
          "Yesterday's question first.",
          "Dry-erase fretboard: fill in **all naturals on strings 6 and 5**. Spell **A and B♭ major** in the margin.",
        ],
      },
      {
        id: "lesson",
        title: "Lesson: chapter quiz",
        minutes: 7,
        steps: ["Take the **chapter quiz** without rereading. The score is saved; anything you miss goes into Anki tonight."],
        links: [{ label: "Week 1 · quiz", href: L1(5, "quiz") }],
      },
      {
        id: "ear",
        title: "Ear lab: 20-trial check",
        minutes: 10,
        steps: [
          "ChordCraft Degrees, 1, 3, 5, all keys, mixed sounds: **exactly 20 trials**, singing first. Note the score for Sunday.",
          "Then 3 minutes of drone singing in a key you have not used this week.",
        ],
        links: [{ label: "ChordCraft · 1, 3, 5 · all keys", href: degrees("1,3,5", undefined, "vary") }],
      },
      {
        id: "hands",
        title: "Hands: everything, mixed",
        minutes: 12,
        steps: [
          "Four topics, 3 minutes each, in a **random order** you pick by rolling a die or drawing cards:",
          "**A.** Random naturals on strings 6/5. **B.** Octave shapes from string 6 and 5. **C.** One-string scales: G, C, D, F. **D.** Degree hunt in C (C, E, G).",
        ],
        links: [{ label: "Metronome · 3 min timer", href: metro(60, 180) }],
      },
      {
        id: "music",
        title: "Song of the week",
        minutes: 4,
        steps: ["Play the root along with the whole song on strings 6 and 5, changing note when you hear the bass change. Don't worry about naming the chords yet."],
      },
      close,
      anki("Add a card for each quiz question you missed, in your own words."),
      run,
    ],
  },
  {
    day: 6,
    kind: "integration",
    title: "Integration day: music, no drills",
    goal: "Use the week on real songs",
    blocks: [
      {
        id: "songs",
        title: "Three songs, by ear",
        minutes: 25,
        steps: [
          "Pick three songs (this week's plus two others).",
          "For each: hum the home note, find it on string 6 or 5, and play the root along with the recording.",
          "Pick one moment in each song where the melody rests and ask: does it feel like 1, 3 or 5? Check by singing down to home.",
        ],
      },
      {
        id: "record",
        title: "Record one minute",
        minutes: 5,
        steps: ["Record yourself playing along with this week's song on the phone. Listen back once: where did you lose the root?"],
      },
      close,
      anki(),
    ],
  },
  {
    day: 7,
    kind: "rest",
    title: "Rest day and weekly review",
    goal: "Reviews only, then plan Week 2",
    blocks: [
      { ...anki(), steps: ["Due cards only, under 10 minutes. No new cards today."] },
      {
        id: "benchmarks",
        title: "Weekly benchmarks",
        minutes: 8,
        steps: [
          "Log Week 1: **fretboard naming** (20 random positions, strings 6 and 5), **degrees 1-3-5** (Friday's 20 trials, or a fresh 20), **sing-back** cents on 1-3-5-3-1.",
          "Compare with Week 0. A flat or worse number in week one is normal: interleaved practice often looks worse before it looks better.",
        ],
        links: [{ label: "Benchmarks", href: "/course/benchmarks" }],
      },
      {
        id: "rotate",
        title: "Rotate the posters",
        minutes: 6,
        steps: [
          "Print Week 2's prompt cards from the Posters page and swap all five.",
          "Move Leitner cards and wipe the dry-erase fretboard.",
          "Choose Week 2's song of the week.",
        ],
        links: [{ label: "Posters", href: "/course/posters" }],
      },
      {
        id: "reflect",
        title: "Week reflection",
        minutes: 3,
        steps: ["In the journal below: the one thing that clicked this week, the one that didn't, and one change for Week 2."],
        journal: true,
      },
    ],
  },
];

const g = pcOf("G");
const week1Cards: Card[] = [
  {
    place: "Kettle", kind: "Find them all", title: "Every G on strings 6 and 5",
    hint: "Picture the neck. Find each one before the water boils.",
    answer: [`Frets 0–12: string 6 fret ${fretsOf(6, g, 12).join(", ")} · string 5 fret ${fretsOf(5, g, 12).join(", ")}`],
    fretboard: { note: "G", strings: [5, 6] },
  },
  {
    place: "Mirror", kind: "Sing it", title: "1 – 3 – 5 – 3 – 1",
    hint: "Hum it before brushing. Start on any comfortable note.",
    answer: ["do – mi – sol – mi – do. In C: C E G E C.", "Check the 3 with a tuner sometimes — it is the one most people sing flat."],
  },
  {
    place: "Door", kind: "Song of the week", title: "Where is home on string 6?",
    hint: "Hum the song's home note on the way out. Find the fret by tonight.",
    answer: ["Song: ______________________________", "Home note: _______   string 6 fret ____   string 5 fret ____"],
  },
  {
    place: "Desk", kind: "Spell it", title: "G major · D major · F major",
    hint: "One letter per degree. Spell all three before opening the laptop.",
    answer: ["G", "D", "F"].map((r) => `${r} major:  ${majorScale(r).join("  ")}`),
  },
  {
    place: "Bedside", kind: "Evening recall", title: "Three things I learned today",
    hint: "No peeking. Then one sound you can still hear in your head.",
    answer: ["Lights out at ______.", "Replay today's hardest bit once, slowly, in your head."],
  },
];

/* ---------- the twelve weeks -------------------------------------- */

export const WEEKS: Week[] = [
  {
    week: 1,
    title: "The fretboard, the major scale and degrees 1-3-5",
    phase: "Foundations",
    summary:
      "The musical alphabet and its two half steps, the natural notes on strings 6 and 5, the W W H W W W H pattern, and hearing 1, 3 and 5 inside a key.",
    doneWhen: [
      "You can name any natural note on strings 6 and 5 in under 2 seconds",
      "You can spell G, D and F major, one letter per degree",
      "You score 80%+ on degrees 1, 3, 5 after a cadence, in any key",
    ],
    lesson: { chapter: "ch01", file: "ch01-fretboard-scale-degrees.html", items: 12 },
    cards: week1Cards,
    song: "Your choice: standard tuning, a clear bass line, a song you love.",
    ready: true,
    days: week1Days,
  },
  {
    week: 2,
    title: "Intervals, octave shapes and triads",
    phase: "Foundations",
    summary: "Strings 4 and 3 and the G–B shift, five intervals as movable shapes, major and minor triads on the top three strings, and degrees 1 to 5 plus chord quality by ear.",
    doneWhen: ["Name any natural note on strings 6–3 in under 2 seconds", "Play a major and minor triad from any root on strings 3-2-1", "Hear major vs minor triads at 85%+"],
    lesson: { chapter: "ch02", file: "ch02-intervals-triads.html", items: 12 },
    cards: week2Cards,
    song: "A new song with clear major and minor chords — many pop songs alternate the two in the chorus.",
    ready: true,
    days: week2Days,
  },
  {
    week: 3,
    title: "The whole neck and the chords of a key",
    phase: "Foundations",
    summary: "Strings 2 and 1, triads in every inversion on four string sets, the seven chords of a major key, key signatures, diminished chords, and all seven degrees by ear.",
    doneWhen: ["Name any note on the neck in under 2 seconds", "Spell and play the seven chords of C, G and D", "Hear all 7 degrees at 70%+"],
    lesson: { chapter: "ch03", file: "ch03-whole-neck-chords-of-a-key.html", items: 12 },
    cards: week3Cards,
    song: "A song in G, D or C, so its chords come straight from this week's keys.",
    ready: true,
    days: week3Days,
  },
  {
    week: 4,
    title: "Diatonic chords in five keys",
    phase: "Foundations",
    summary: "Roman numerals in C, G, D, A, E and F, chord function, hearing progressions from the bass, and the first monthly exam.",
    doneWhen: ["Say any diatonic chord in C G D A E F within a second", "Name I, IV, V and vi from the bass line", "Monthly exam recorded and compared with Week 0"],
    lesson: { chapter: "ch04", file: "ch04-diatonic-chords-five-keys.html", items: 12 },
    cards: week4Cards,
    song: "A four-chord pop song — almost all of them use I, IV, V and vi.",
    ready: true,
    days: week4Days,
  },
  {
    week: 5,
    title: "The neck as a map: CAGED",
    phase: "Harmony & function",
    summary: "The five CAGED shapes as movable chords, the major scale around each shape, Progression Detective and weekly transcription, and four-chord progressions by ear.",
    doneWhen: ["Play the five shapes of any major chord in order up the neck", "Play a key's scale in two shape positions, saying degrees", "Transcribe one song's chorus chords"],
    lesson: { chapter: "ch05", file: "ch05-caged-neck-map.html", items: 12 },
    cards: week5Cards,
    song: "A pop or rock song you have not analysed yet — this week you transcribe its chorus.",
    ready: true,
    days: week5Days,
  },
  {
    week: 6,
    title: "Seventh chords",
    phase: "Harmony & function",
    summary: "maj7, 7, m7 and m7♭5: how they are built, two movable grips that play all of them, the seventh chords of a key, and hearing seventh colour.",
    doneWhen: ["Spell and play the four seventh types from any root", "Play the sevenths of C, G and F with the two grips", "Hear maj7 vs 7 vs m7 at 80%"],
    lesson: { chapter: "ch06", file: "ch06-seventh-chords.html", items: 12 },
    cards: week6Cards,
    song: "A song with seventh chords — soul, jazz-pop or bossa nova.",
    ready: true,
    days: week6Days,
  },
  {
    week: 7,
    title: "ii–V–I and chord tones",
    phase: "Harmony & function",
    summary: "ii7–V7–Imaj7 in six keys, the guide tones that move by half steps, and soloing with the pentatonic aimed at chord tones.",
    doneWhen: ["Comp ii – V – I in six keys", "Play the guide tones of ii – V – I in three keys", "Land on chord tones over a ii – V – I loop"],
    lesson: { chapter: "ch07", file: "ch07-two-five-one.html", items: 12 },
    cards: week7Cards,
    song: "A jazz standard or soul tune with ii – V – I in it.",
    ready: true,
    days: week7Days,
  },
  {
    week: 8,
    title: "Melody dictation and bass-first listening",
    phase: "Harmony & function",
    summary: "A method for taking down melodies as degrees, steps and contour, two-pass transcription with the bass first, and the second monthly exam.",
    doneWhen: ["Take down a 4-note melody by ear at 70%+", "Transcribe a chorus's chords and first melody phrase", "Second monthly exam recorded and compared"],
    lesson: { chapter: "ch08", file: "ch08-melody-dictation.html", items: 12 },
    cards: week8Cards,
    song: "A song with a clear, singable melody.",
    ready: true,
    days: week8Days,
  },
  {
    week: 9,
    title: "Modes as colours: Dorian and Mixolydian",
    phase: "Colour & vocabulary",
    summary: "What a mode is, Dorian's raised 6, Mixolydian's lowered 7, their two-chord vamps, and naming them by ear over a drone.",
    doneWhen: ["Spell Dorian and Mixolydian on any home note", "Play the i – IV and I – ♭VII vamps and solo over them", "Tell Dorian from Mixolydian by ear at 80%"],
    lesson: { chapter: "ch09", file: "ch09-dorian-mixolydian.html", items: 12 },
    cards: week9Cards,
    song: "A modal rock, funk or folk tune that sits on a two-chord vamp.",
    ready: true,
    days: week9Days,
  },
  {
    week: 10,
    title: "Lydian, Phrygian and borrowed chords",
    phase: "Colour & vocabulary",
    summary: "Lydian's raised 4, Phrygian's lowered 2, and chords borrowed from the parallel minor: ♭III, iv, ♭VI and ♭VII.",
    doneWhen: ["Name four modes by ear at 70%", "Spell C's and G's four borrowed chords", "Spot a borrowed chord in a song by ear"],
    lesson: { chapter: "ch10", file: "ch10-lydian-phrygian-borrowed.html", items: 12 },
    cards: week10Cards,
    song: "A major-key song with one darker, borrowed chord.",
    ready: true,
    days: week10Days,
  },
  {
    week: 11,
    title: "Secondary dominants and lick vocabulary",
    phase: "Colour & vocabulary",
    summary: "Dominant 7ths that make any chord a temporary home, their outside notes, hearing them, and licks learned as degrees in three keys.",
    doneWhen: ["Spell the five secondary dominants of C and G", "Name a secondary dominant by its target, by ear", "Play this week's lick in three keys, recorded"],
    lesson: { chapter: "ch11", file: "ch11-secondary-dominants-licks.html", items: 12 },
    cards: week11Cards,
    song: "A song with a surprising major or dominant chord.",
    ready: true,
    days: week11Days,
  },
  {
    week: 12,
    title: "Improvising on the changes, and the final exam",
    phase: "Colour & vocabulary",
    summary: "Target lines of 3rds and 7ths, approach notes, phrasing, the final recorded exam, and a plan for after the course.",
    doneWhen: ["Land on 3rds and 7ths on the changes, recorded", "Use enclosures and space in a two-minute solo", "Final exam compared with Weeks 0, 4 and 8"],
    lesson: { chapter: "ch12", file: "ch12-improvising-final.html", items: 12 },
    cards: week12Cards,
    song: "Your favourite song from the twelve weeks.",
    ready: true,
    days: week12Days,
  },
];

export const weekByNumber = (n: number) => WEEKS.find((w) => w.week === n);

/** Ids: "w01d3" for a day, "w01d3:ear" for a block. */
export const dayId = (week: number, day: number) => `w${String(week).padStart(2, "0")}d${day}`;
export const blockId = (week: number, day: number, block: string) => `${dayId(week, day)}:${block}`;

/** The 30 Anki starter cards for Week 1, front → back. */
export const STARTER_CARDS: [string, string][] = [
  ["String 6, fret 0 → ?", "E"], ["String 6, fret 1 → ?", "F"], ["String 6, fret 3 → ?", "G"],
  ["String 6, fret 5 → ?", "A"], ["String 6, fret 7 → ?", "B"], ["String 6, fret 8 → ?", "C"],
  ["String 6, fret 10 → ?", "D"], ["String 6, fret 12 → ?", "E (the open string, an octave up)"],
  ["String 5, fret 0 → ?", "A"], ["String 5, fret 2 → ?", "B"], ["String 5, fret 3 → ?", "C"],
  ["String 5, fret 5 → ?", "D"], ["String 5, fret 7 → ?", "E"], ["String 5, fret 8 → ?", "F"],
  ["String 5, fret 10 → ?", "G"],
  ["Which natural notes are a half step apart?", "E–F and B–C"],
  ["How many frets is a whole step?", "2"],
  ["The major scale step pattern?", "W W H W W W H"],
  ["In a major scale, the half steps fall between which degrees?", "3–4 and 7–8"],
  ["G major: which sharp?", "F♯"], ["D major: which sharps?", "F♯ and C♯"], ["F major: which flat?", "B♭"],
  ["Octave shape from string 6 or 5?", "Two strings over, two frets up"],
  ["Octave shape from string 4 or 3?", "Two strings over, three frets up (the B string)"],
  ["Degree 3 of G major?", "B"], ["Degree 5 of C major?", "G"], ["Degree 5 of G major?", "D"],
  ["Degree 3 of D major?", "F♯"],
  ["Which degrees feel stable in a major key?", "1, 3 and 5"],
  ["Which degree pulls up to 1?", "7, the leading tone"],
];
