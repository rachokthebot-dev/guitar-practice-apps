# Fret Sprint

Name any note on the neck in under a second. Inspired by FretGenius; runs
in the music-apps hub at `/fret` (port 3008), data in `data/fret.db`.

## Modes

- **Name it** — a fret is marked; pick its note from 2, 4, 7 or 12 choices (wrong
  choices are the notes a fret or two away, the mistakes people make). 7 and
  12 are a piano keypad: naturals in a row, sharps above the gaps, every
  note always in the same slot.
- **Find it** — a note and a string are shown; tap the fret.
- **Play it** — "Play E on string 5": find the fret and play it on the
  guitar. Nothing is marked until you play; the microphone checks the exact
  pitch (the open note and its fret-12 octave both count, another octave
  doesn't). Wrong notes say what was heard and the question stays open;
  8 seconds is a miss.
- **Intervals** — pick a key; its root and a second note above it are
  marked inside one shaded scale box (four frets, one finger per fret, any
  string, the way a scale is played in one position). Name the interval.
  "In the key" asks only the major-scale intervals. Each interval comes
  with a song to hear it by; weak intervals come up more often.
- **Which frets**: pick the strings and Naturals or All notes. The **Weak
  only** switch (first three modes) narrows that to positions you have
  missed or answered slowly lately; the heatmap's Review link opens it on
  the whole neck.

## Memory devices ("Moonwalking with Einstein")

- Every natural note has its own colour, the same everywhere (neck, answer
  buttons, heatmap); a sharp/flat is half of each neighbour. Colours show
  after an answer, never on the question.
- The nut and inlay frets (0, 3, 5, 7, 9, 12) are each string's landmarks
  (the memory palace's "rooms"). "Landmarks" keeps their notes on the neck;
  a miss tells you which landmark to count from (`src/lib/notes.ts`).
- The summary compares your typical time with your last session of the mode.

Every answer is stored (`Attempt`). The next position is picked from your
last 8 answers on each position: unseen first, then missed and slow ones,
mastered ones (three right in a row, typically under 1 s) rarely. The
Heatmap page shows typical time per position, recent misses outlined —
across all sessions and modes. The colours are theme tokens (`--heat-1…4`
in `globals.css`): the slower a position, the stronger its colour, which is
darker on a light page and brighter on a dark one. Sharps and flats show as
dots, and stay out of the mastered count, until one has been asked. Below
it, a trend line per mode of typical time per session. A session of fewer
than five answers is not listed, charted or compared with (its answers
still count on the heatmap). **Reset heatmap** starts it (and the picker)
from scratch without deleting anything: a `Reset` row marks the moment,
session history keeps every answer, and Undo deletes the row.

Answers play recorded acoustic guitar (`public/samples/guitar-acoustic/`,
one note per semitone D2–D5, CC BY 3.0 — see `CREDITS.txt`); notes above D5
play the nearest recording sped up, and a plain tone stands in if a
recording fails to load.

## Code

- `src/lib/pitch.ts` — McLeod pitch detection + a note stabilizer (a note
  counts after 4 steady frames, so a pluck's attack or a note still ringing
  from the last question cannot answer).
- `src/lib/picker.ts` — adaptive position choice and answer choices.
- `src/lib/fretboard.ts` — notes on the neck, scope presets.
- `src/lib/intervals.ts` — interval shapes, picker and answer choices.
- `src/components/Fretboard.tsx` — one horizontal neck (string 1 on top,
  like tab); phones get wider string spacing and larger text.
- A phone on its side (the `land:` variant in `globals.css`) puts the neck
  on the left and the answers on the right, and setup and the summary in
  two columns. On an iPad the answers keep to a hand's width, just under
  the neck.

The look follows the music-apps house style (elayadesign/ai-design-skills,
as in Shreddy): the shared theme, nothing under 12px, pressed states, and
the answers in a floating bar at the bottom.
- `npm test` — detector checked at every string and fret 0–15 (synthesized
  plucks, 44.1 and 48 kHz, three timbres) and the picker's behaviour.

The microphone needs https on iPhone/iPad: open via the tunnel or
`https://<mac>:8443/fret`, not plain `http://` on the LAN.
