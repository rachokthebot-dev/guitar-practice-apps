# Course

Twelve weeks of guitar music theory and ear training, one module a day. Part of the music-apps suite at `/course` (port 3007).

## What it does

- **Today** — the next unfinished day, the 12-week grid (one square per day), lesson mastery.
- **Week pages** — the week's goals, its lesson, seven day modules, prompt cards and song of the week.
- **Day modules** — the session as timed blocks (prime, recall, lesson, ear lab, hands, song, close), each with a tick box, exact instructions and links that open ChordCraft, Metronome or Shreddy in the right setting. The close block saves three journal lines; the next day's recall block shows "tomorrow's question" back.
- **Setup** (Week 0) — apps, physical artifacts, reminders and baseline, as a checklist.
- **Benchmarks** — five weekly tests with a chart each, and a random-position drill for fretboard naming.
- **Posters & cards** — print-ready sheets (`/course/print/<id>`): blank dry-erase fretboard with real fret spacing, session card, weekly fold-over prompt cards, 12-week progress wall, answer key, Anki starter list.

Progress (ticks, journal, benchmarks, lesson answers) lives in `data/course.db`, so it is the same on every device.

## Lessons

`lessons/` holds the chapter source, built with the `interactive-study-guide` skill: short chunks, live models that compute real theory, spaced checkpoints and a quiz.

```
lessons/course.json        course name and hub copy
lessons/src/engine.js      the skill's engine, helpers.js and guide.css — unchanged
lessons/src/music.js       course addition: theory + Web Audio, inlined by build.py
lessons/src/chNN/          one chapter: meta.json, body.html, models.js, bank.js, spec.json
lessons/chNN-*.html        built output (npm run lessons)
```

The engine keeps progress in localStorage. Instead of editing it, `/course/lesson/<file>` serves the built chapter with a bridge script (`src/lib/lesson-bridge.ts`) that seeds localStorage from the database and mirrors every write back — one request at a time, newest value last.

## Develop

```bash
npm run dev:course                 # from the repo root → http://localhost:3007/course
npm run lessons -w apps/course     # rebuild lessons after editing lessons/src
npx prisma migrate dev             # from apps/course, after schema changes
```

Verify the lessons:

```bash
node scripts/verify-lessons.mjs
```

It runs the skill's verifier on every chapter, served as static files on a private port: no console errors, a well-formed item bank, every slider moves its model, hand-computed values pinned in `spec.json`, spaced recall surviving a reload, the quiz grading its own key, and a 375px phone width. **It never touches `data/course.db`**: the verifier answers and resets chapters, and an earlier version that ran through the app wiped real progress. Test the database bridge by hand, on a copy of the database.

## Visuals

Every diagram is computed from the same theory code, never typed in by hand: `lessons/src/music.js` for lessons, `src/lib/theory.ts` for the app and posters (same rules: one letter per scale degree, standard tuning, A4 = 440 Hz). The printed fretboard uses real fret spacing (fret *n* at 1 − 2^(−n/12) of the scale length). Charts follow the dataviz reference palette's first series colour, single series per chart, with a table view.

## Content

`src/content/` — `weeks.ts` (12 weeks; Week 1 written in full, Weeks 2–12 outlined), `setup.ts`, `benchmarks.ts`. All learner-facing text lives here and in the lessons, so a translation touches no page code.

## Deep links into other apps

| Link | Opens |
|---|---|
| `/chordcraft/ear-training?mode=degrees&set=1,3,5&keys=C,G&timbre=vary` | Degrees mode: cadence, then a note to name |
| `/chordcraft/ear-training?mode=progression&level=easy` | Progression ear training |
| `/chordcraft?key=G&prog=I-V-vi-IV&bpm=80` | A progression in a key |
| `/metronome?bpm=60&timer=120` | Tempo and timer |
