# Song Theory

Guitar parts, explained. Pick a solo section in Shreddy, add screenshots of the tab, and headless Claude turns it into a lesson you scroll through: CAGED shapes, scale degrees, intervals and one memorable hook per lick, and a "Play it" side with fingering, bends and shifts. Each lick plays from the record itself, in time with the tab and the neck, or from the tab with a plucked-string synth.

Runs on port 3009 at `/songtheory` behind the music-apps proxy. Needs Shreddy running (`SHREDDY_URL`, default `http://127.0.0.1:3000/shreddy`) and the `claude` CLI signed in.

## Library

One folder per song (`/songtheory/s/<artist-title>`), holding all its decoded parts (Verse 2 fills, Solo, …) in bar order. Folders are derived from each lesson's artist + title, so nothing on disk moves; a lesson links to the song's other parts.

## How a lesson is made

1. **Shreddy → Explain.** Select a section in Shreddy and tap *Explain*, or start at `/songtheory/new`. Add the tab screenshots in order; keep the bar numbers and tempo marking in view.
2. **Claude, pass 1** (`claude -p`, model `SONGTHEORY_MODEL`, default `opus`) reads the screenshots and writes `lesson.json`.
3. **Fact check.** Code computes every step's notes, interval, degrees and CAGED shape (`src/lib/lesson.ts`), and the validator flags any interval the text claims that the notes don't have. Claude gets the fact sheet and fixes the lesson; more passes only while there are hard errors.
4. **Lining up with the record** (`src/lib/sync.ts`, `../scripts/tab_align.py`). The tab stays the only source of notes. Its beats go through Shreddy's beat grid, the offset where the tab's own pitches start in Shreddy's guitar stem wins, and each step moves at most 80 ms to its onset. The times go in `sync.json`. If no place clearly wins, the lesson keeps only the tab sound and says why. Under Layers a lick can be shifted by hand.
5. **Tab sound** (`src/lib/pluck.ts`, `src/components/use-player.ts`): Karplus–Strong plucked string, bends as pitch ramps, every step for its written length.

**By hand in a Claude session:** the `song-theory` skill (`~/.claude/skills/song-theory/`) does the same from pasted tab screenshots plus your context, using `scripts/lesson.mts` (`new`, `guide`, `check`, `finish`, `list`), which wraps the same format, rules, validator and fact sheet.

The headless runs use `--setting-sources project --strict-mcp-config`, so your own hooks and MCP servers stay out of them.

## Check my playing

On the "Play it" side each lick can be played to a click and checked through the microphone: how early or late every note is, and whether it was the right one. The listening code is shared with Fret Sprint's "In time" page (`packages/shared/src/timing.ts`, `use-take.ts`, `take-card.tsx`); it measures the device's audio delay from the clicks it hears. Recordings stay in the page.

## Files

Lessons are folders under `apps/data/songtheory/<slug>/` (`SONGTHEORY_DATA_DIR` to override): `meta.json`, `input/NN.png`, `lesson.json`, `sync.json`, `takes.json`, `job.log`. No database.

| Path | What |
|---|---|
| `src/lib/theory.ts` | notes, degrees, scales (major and minor keys), CAGED shapes |
| `src/lib/lesson.ts` | lesson format, timing, facts, validator |
| `src/lib/sync.ts` | timing on the recording |
| `src/lib/pluck.ts` | the plucked-string synth |
| `src/lib/library.ts` | song folders (grouping, order) |
| `src/lib/job.ts`, `prompt.ts` | the analysis job and its prompts |
| `src/components/` | neck, tab strip, player, lesson page |
| `scripts/lesson.mts` | make a lesson in a Claude session (the song-theory skill) |
| `scripts/inspect.mts` | print a lesson step by step with its facts |

`npm test` runs the theory, validator and synth-tuning tests.
