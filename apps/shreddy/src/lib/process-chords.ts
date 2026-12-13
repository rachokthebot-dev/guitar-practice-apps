// Chord chart pipeline: Beat This! (downbeats) + ChordMini Chord-CNN-LSTM (chords), run in the background
// after analysis like the stems job. Raw results are stored on Song; the bar chart is built by chord-chart.ts.
// When done, the chart text is appended to the song's notes once — existing notes text is never changed.
//
// Tools (gitignored, set up during the 2026-12 music-analysis eval):
//   apps/.venv-beat                       beat_this (+ soundfile), checkpoint "final0" in ~/.cache/torch
//   apps/.venv-chord                      ChordMini deps (Python 3.10)
//   apps/data/models/chordmini            ChordMini repo; the chord tool runs from its python_backend/

import { execFile } from "child_process";
import path from "path";
import { mkdir, readFile, rm } from "fs/promises";
import { TMP_DIR } from "./paths";
import { prisma } from "./prisma";
import { buildChordChart, chordChartText, songKeyFromChords, type ChordSegment } from "./chord-chart";

const PROJECT_ROOT = path.resolve(process.cwd(), "..");
const SCRIPTS = path.join(PROJECT_ROOT, "scripts");
const BEAT_PY = path.join(PROJECT_ROOT, ".venv-beat", "bin", "python");
const CHORD_PY = path.join(PROJECT_ROOT, ".venv-chord", "bin", "python");
const CHORDMINI_BACKEND = path.join(PROJECT_ROOT, "data", "models", "chordmini", "python_backend");

/** Marks the auto-appended block in notes; if present, notes are left alone. */
export const CHART_MARKER = "Chords (key:";

function run(bin: string, args: string[], cwd?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // ~10-60 s each per song on an M4; cap at 10 min for long tracks.
    execFile(bin, args, { cwd, timeout: 10 * 60 * 1000 }, (error, _stdout, stderr) => {
      if (error) reject(new Error(`${path.basename(args[0])} failed: ${(stderr || error.message).slice(-500)}`));
      else resolve();
    });
  });
}

/** Append the chart to notes unless an auto chart is already there. Returns the new notes, or null if unchanged. */
export function notesWithChart(notes: string, chartText: string): string | null {
  if (!chartText || notes.includes(CHART_MARKER)) return null;
  if (!notes.trim()) return notes + chartText;
  return notes + (notes.endsWith("\n\n") ? "" : notes.endsWith("\n") ? "\n" : "\n\n") + chartText; // existing text kept byte-for-byte
}

export async function processChords(songId: string, audioPath: string): Promise<void> {
  const work = path.join(TMP_DIR, `chords-${songId}`);
  try {
    await prisma.song.update({ where: { id: songId }, data: { chordsState: "processing", chordsErrorMessage: null } });
    await rm(work, { recursive: true, force: true });
    await mkdir(work, { recursive: true });
    const beatsJson = path.join(work, "beats.json"), chordsJson = path.join(work, "chords.json");

    await run(BEAT_PY, [path.join(SCRIPTS, "beats.py"), audioPath, beatsJson]);
    await run(CHORD_PY, [path.join(SCRIPTS, "chords.py"), audioPath, chordsJson], CHORDMINI_BACKEND);

    const downbeats: number[] = JSON.parse(await readFile(beatsJson, "utf-8")).downbeats ?? [];
    const raw = JSON.parse(await readFile(chordsJson, "utf-8"));
    if (!raw.success) throw new Error(`ChordMini: ${raw.error ?? "no result"}`);
    const chords: ChordSegment[] = (raw.chords ?? []).map((c: ChordSegment) => ({
      start: Math.round(c.start * 1000) / 1000, end: Math.round(c.end * 1000) / 1000, chord: c.chord,
    }));

    const song = await prisma.song.findUnique({
      where: { id: songId },
      include: { sections: { orderBy: { startSec: "asc" } } },
    });
    if (!song) return;
    const chart = buildChordChart(downbeats, chords, song.sections, song.timeSignature || 4);
    const notes = chart.sections.length ? notesWithChart(song.notes, chordChartText(chart)) : null;

    await prisma.song.update({
      where: { id: songId },
      data: {
        downbeats: JSON.stringify(downbeats),
        chords: JSON.stringify(chords),
        chordsState: "ready",
        chordsErrorMessage: null,
        ...(songKeyFromChords(chords) && { musicalKey: songKeyFromChords(chords)! }),
        ...(notes !== null && { notes }),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Chord detection failed";
    console.error(`[chords ${songId}]`, message);
    await prisma.song
      .update({ where: { id: songId }, data: { chordsState: "error", chordsErrorMessage: message } })
      .catch(() => {}); // song may have been deleted mid-run
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => {});
  }
}
