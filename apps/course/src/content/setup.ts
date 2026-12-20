import type { Link } from "./types";

/** Chapter 0: everything to set up before Week 1. Each task is a tickable box ("setup:<id>"). */
export interface SetupTask {
  id: string;
  title: string;
  why: string;
  steps: string[];
  links?: Link[];
  optional?: boolean;
}

export interface SetupSection {
  id: string;
  title: string;
  intro: string;
  tasks: SetupTask[];
}

export const SETUP: SetupSection[] = [
  {
    id: "tools",
    title: "Apps and tools",
    intro: "One app per job. More apps than this spreads your reviews thin.",
    tasks: [
      {
        id: "home-screen",
        title: "Add this course to the iPad Home Screen",
        why: "One tap to today's module, and it opens full-screen like an app.",
        steps: [
          "Open the course in Safari at the same address you will always use (for example **http://192.168.1.18:8080/course**).",
          "Tap **Share → Add to Home Screen**, name it “Course”.",
          "Progress is saved in the database, so it is the same on every device.",
        ],
      },
      {
        id: "anki",
        title: "Anki, with the FSRS scheduler",
        why: "It schedules day-to-day reviews of facts and sounds, so spacing happens without planning.",
        steps: [
          "Install **AnkiMobile** on the iPad (or AnkiDroid / Anki desktop) and create a free AnkiWeb account so cards sync.",
          "Create a deck called **Guitar Theory**.",
          "Open the deck's **Options → FSRS** and switch it on. Leave **Desired retention at 0.90**.",
          "Set **New cards/day to 10** for Week 1.",
          "Add the 30 starter cards listed in Week 1, Day 1. One fact per card.",
        ],
      },
      {
        id: "ear-trainer",
        title: "Ear trainer: ChordCraft's Degrees mode",
        why: "Functional training: a cadence sets the key, then you name the note's degree. That is the skill music uses.",
        steps: [
          "Open the link below. It starts in Degrees mode with 1 and 5, which is Week 1, Day 1.",
          "Each module links to the exact setting for that day.",
          "Optional extra: **Functional Ear Trainer** (iOS, free) uses the same method if you want a second sound source.",
        ],
        links: [{ label: "ChordCraft · Degrees 1 and 5", href: "/chordcraft/ear-training?mode=degrees&set=1,5&keys=C,G" }],
      },
      {
        id: "drone",
        title: "A tuner with drone tones",
        why: "The drone is home for singing drills; the tuner tells you how many cents off you sang.",
        steps: [
          "Install a tuner that can hold a **drone** (sustained note) and show **cents** — for example TonalEnergy.",
          "Check you can start a drone on C and see your sung pitch in cents.",
        ],
      },
      {
        id: "metronome",
        title: "Metronome and rotation timer",
        why: "Tempo ladders, and the short rotations in the hands block.",
        steps: ["Open the link once so it is in your history. Module links set the tempo and timer for you."],
        links: [{ label: "Metronome · 60 bpm, 2 min timer", href: "/metronome?bpm=60&timer=120" }],
      },
      {
        id: "shreddy",
        title: "Shreddy for the song of the week",
        why: "Slow down and loop recordings with the pitch kept, for transcription.",
        steps: [
          "Import your first song of the week (Week 1, Day 1 helps you pick one).",
          "Known issue: muting a stem when the tempo is not 1.0× shifts the pitch. Slow down the full mix, or keep stems at 1.0×.",
        ],
        links: [{ label: "Open Shreddy", href: "/shreddy" }],
      },
      {
        id: "theorytab",
        title: "Bookmark Hooktheory TheoryTab",
        why: "The answer key for Progression Detective from Week 5: songs analysed in Roman numerals.",
        steps: ["Bookmark **hooktheory.com/theorytab**. You will not need it before Week 5."],
        optional: true,
      },
      {
        id: "moises",
        title: "Moises (optional)",
        why: "Separates bass and drums from a mix, which makes bass lines and chords easier to hear when transcribing.",
        steps: ["Install only when you reach Week 5. The free tier is enough."],
        optional: true,
      },
    ],
  },
  {
    id: "physical",
    title: "Physical artifacts",
    intro:
      "Each one asks a question rather than showing an answer, and sits where a daily routine already makes you pause. The Posters page has print-ready versions of everything printable.",
    tasks: [
      {
        id: "stand",
        title: "Guitar stand in the practice corner",
        why: "A guitar in its case is a guitar not played. Removing that step is the cheapest habit lever there is.",
        steps: ["Keep the guitar tuned, on the stand, with a pick and capo on the stand."],
      },
      {
        id: "fretboard-poster",
        title: "Dry-erase blank fretboard (practice corner)",
        why: "You fill it in from memory before each session — drawing it is retrieval, reading it would not be.",
        steps: [
          "Print the **blank fretboard poster** at 11×17 in (A3) and laminate it, or put it in a sheet protector.",
          "Mount it at eye level next to the guitar.",
        ],
        links: [{ label: "Posters", href: "/course/posters" }],
      },
      {
        id: "markers",
        title: "Dry-erase markers in the five course colours",
        why: "One colour code everywhere ties the fretboard, cards and diagrams together.",
        steps: [
          "Buy fine-tip dry-erase markers: **red, blue, green, orange, purple**, plus black.",
          "Root = red · 3rd = blue · 5th = green · 7th = orange · tensions = purple. Black for everything else.",
        ],
      },
      {
        id: "leitner",
        title: "Leitner box and index cards",
        why: "Physical spaced repetition for theory you write by hand. Writing the card is itself retrieval.",
        steps: [
          "A small box (or shoebox) with **five dividers** numbered 1–5, and 100 blank 3×5 in index cards.",
          "Right answer: the card moves forward one box. Wrong: back to box 1. Review box 1 daily, box 2 every 2 days, box 3 twice a week, box 4 weekly, box 5 every two weeks.",
        ],
      },
      {
        id: "session-card",
        title: "Laminated session card (practice corner)",
        why: "The same ritual every session turns the card itself into the cue to start.",
        steps: ["Print the **session card** from the Posters page, laminate it, and stand it on the music stand."],
        links: [{ label: "Posters", href: "/course/posters" }],
      },
      {
        id: "cards",
        title: "Five rotating prompt cards around the house",
        why: "Two-minute retrievals spread across the day, tied to places you already stop.",
        steps: [
          "Kettle or coffee machine: **“Find them all”** card (a note to find everywhere on the neck in your head).",
          "Bathroom mirror: **“Sing it”** card (a degree sequence to hum before brushing).",
          "Front door: **song of the week** card with one question to answer during the day.",
          "Desk: **“Spell it”** sticky with three chords or scales.",
          "Bedside: **evening recall** card — three things you learned today, no peeking.",
          "Print this week's set from the Posters page. They change every Sunday.",
        ],
        links: [{ label: "Posters", href: "/course/posters" }],
      },
      {
        id: "progress-wall",
        title: "12-week progress wall",
        why: "A visible chain of sessions, and your benchmark numbers where you will see them.",
        steps: ["Print the **12-week grid**, mark each completed day, and write benchmark scores in its margin every Sunday."],
        links: [{ label: "Posters", href: "/course/posters" }],
      },
      {
        id: "second-spot",
        title: "A second practice spot",
        why: "Practising in a second place once or twice a week makes recall depend less on one room.",
        steps: ["A stool and music stand in another room. Use it for one or two sessions a week."],
        optional: true,
      },
      {
        id: "earplugs",
        title: "Musician's earplugs",
        why: "Hearing is the instrument you are training. Protect it at loud rehearsals and gigs.",
        steps: ["Flat-response musician's earplugs (about −15 dB). Keep earbud volume moderate on runs."],
      },
    ],
  },
  {
    id: "reminders",
    title: "Reminders",
    intro:
      "Set these in the iOS Reminders or Clock app. Make each one specific. If you ignore one three days running, change its time or wording.",
    tasks: [
      {
        id: "rem-session",
        title: "Daily session time",
        why: "A fixed time is the trigger. Choose one you can keep that is followed by your run on run days.",
        steps: ["Daily at your session time: **“Guitar: card → recall → sing first.”**"],
      },
      {
        id: "rem-home",
        title: "Arriving home (location-based)",
        why: "Catches the days the timed reminder misses.",
        steps: ["When arriving home: **“Guitar's on the stand. 12 minutes counts.”**"],
      },
      {
        id: "rem-micro",
        title: "Three micro-prompts a day",
        why: "Short retrievals spread through the day are spacing for free.",
        steps: ["At about 10:15, 13:40 and 20:30: **“Look at the nearest prompt card and answer it.”**"],
      },
      {
        id: "rem-run",
        title: "Run straight after practice",
        why: "Hard exercise soon after motor practice helped retention in lab studies; the benefit shrank with delay.",
        steps: ["On run days, when the session ends: **“Out the door within 20 minutes.”**"],
      },
      {
        id: "rem-bed",
        title: "Bedtime",
        why: "Sleep is when practice consolidates.",
        steps: ["At 22:00: **“Bedside recall card. Screens down.”**"],
      },
      {
        id: "rem-sunday",
        title: "Sunday weekly review",
        why: "Benchmarks, poster rotation, next week's song.",
        steps: ["Sundays at 18:00: **“Weekly review in the Course app.”**"],
      },
    ],
  },
  {
    id: "baseline",
    title: "Baseline",
    intro: "Measure before you start, so every later number has something to beat.",
    tasks: [
      {
        id: "baseline-bench",
        title: "Run the baseline benchmarks",
        why: "Week 0 numbers. Set targets after this, not before.",
        steps: [
          "Open Benchmarks and log Week 0 for: fretboard naming (strings 6 and 5), scale degrees 1-3-5, and sing-back cents.",
          "Low scores are the point. This is the line you will beat.",
        ],
        links: [{ label: "Benchmarks", href: "/course/benchmarks" }],
      },
      {
        id: "baseline-video",
        title: "Record a baseline video",
        why: "Your sense of progress is unreliable; video is not.",
        steps: [
          "Two minutes on the phone: play everything you know on the low strings, sing 1-3-5 over a drone, and name five notes on the neck aloud.",
          "Keep it. You will watch it again at Weeks 4, 8 and 12.",
        ],
      },
      {
        id: "read-ch00",
        title: "Read Chapter 0: how this course works",
        why: "Ten minutes on why each part of the plan is there, with checkpoints.",
        steps: ["Read it once. The checkpoints save to the database like every chapter."],
        links: [{ label: "Chapter 0", href: "/course/lesson/ch00-how-this-course-works.html" }],
      },
    ],
  },
];
