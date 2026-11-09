# Fret Sprint

Name any note on the neck in under a second. Inspired by FretGenius; runs
in the music-apps hub at `/fret` (port 3008), data in `data/fret.db`.

## Modes

- **Name it** — a fret is marked; pick its note from 2–4 choices (wrong
  choices are the notes a fret or two away, the mistakes people make).
- **Find it** — a note and a string are shown; tap the fret.
- **Play it** — a fret is marked; play it on the guitar. The microphone
  checks the exact pitch (octave included). Wrong notes say what was heard
  and the question stays open; 8 seconds is a miss.

Every answer is stored (`Attempt`). The next position is picked from your
last 8 answers on each position: unseen first, then missed and slow ones,
mastered ones (three right in a row, typically under 1 s) rarely. The
Heatmap page shows typical time per position, recent misses outlined —
across all sessions and modes. **Reset heatmap** starts it (and the picker)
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
- `npm test` — detector checked at every string and fret 0–15 (synthesized
  plucks, 44.1 and 48 kHz, three timbres) and the picker's behaviour.

The microphone needs https on iPhone/iPad: open via the tunnel or
`https://<mac>:8443/fret`, not plain `http://` on the LAN.
