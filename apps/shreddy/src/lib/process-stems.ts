// R5 Vocal Integration — stem separation pipeline.
//
// The four mixer stems come from Meta's Stem Fission (v1-Small), run on the
// GPU by ../scripts/split_stems.py in its own venv (setup is in that file).
// It replaced htdemucs in Dec 2026: clearly cleaner to the ear on three songs,
// about twice as slow. Stem Fission leaves guitar in `other`; Demucs then takes
// it out of there.
//
// Output naming:
//   <songId>_stem_vocals.mp3
//   <songId>_stem_drums.mp3
//   <songId>_stem_bass.mp3
//   <songId>_stem_other.mp3
//   <songId>_stem_guitar.mp3, <songId>_stem_rest.mp3   (together = other)
//
// Stored in AUDIO_DIR so the existing /api/media/<filename> route serves
// them with range-request support (no new media route needed).

import { execFile } from "child_process";
import path from "path";
import { mkdir, rename, rm, access } from "fs/promises";
import { AUDIO_DIR } from "./paths";
import { prisma } from "./prisma";

const PROJECT_ROOT = path.resolve(process.cwd(), "..");
const DEMUCS_PYTHON = path.join(PROJECT_ROOT, ".venv-sf", "bin", "python");
const GUITAR_SCRIPT = path.join(PROJECT_ROOT, "scripts", "guitar_stem.py");
const SPLIT_PYTHON = path.join(PROJECT_ROOT, ".venv-stems", "bin", "python");
const SPLIT_SCRIPT = path.join(PROJECT_ROOT, "scripts", "split_stems.py");

export const STEM_NAMES = ["vocals", "drums", "bass", "other"] as const;
export type StemName = (typeof STEM_NAMES)[number];

/** guitar + rest = other. */
export type StemFile = StemName | "guitar" | "rest";

export function stemFilename(songId: string, stem: StemFile): string {
  return `${songId}_stem_${stem}.mp3`;
}

const exists = (songId: string, stem: StemFile) => access(path.join(AUDIO_DIR, stemFilename(songId, stem))).then(() => true, () => false);

/** True when the song's guitar can be muted on its own. */
export const hasGuitarSplit = async (songId: string) => (await exists(songId, "guitar")) && (await exists(songId, "rest"));

// --- guitar stem (scripts/guitar_stem.py) -----------------------------------
//
// Demucs' 6-source model takes the guitar out of the `other` stem. Made after
// the four stems of a new song, or on demand for songs that don't have it yet
// (tab extraction, tone match, solo lessons). About 15 s per minute of music.

/**
 * Ensure the song's guitar and rest stems exist. Returns the guitar's path.
 * Idempotent; throws on failure so the caller can surface a real error (unlike
 * processStems, which is fire-and-forget).
 */
export function ensureGuitarStem(songId: string): Promise<string> {
  // Callers for the same song share one run: they would overwrite each other's scratch folder.
  const g = globalThis as unknown as { guitarStems?: Map<string, Promise<string>> }, runs = (g.guitarStems ??= new Map());
  const p = runs.get(songId) ?? separateGuitar(songId).finally(() => runs.delete(songId));
  runs.set(songId, p);
  return p;
}
async function separateGuitar(songId: string): Promise<string> {
  const dst = path.join(AUDIO_DIR, stemFilename(songId, "guitar"));
  if (await hasGuitarSplit(songId)) return dst;
  if (!(await exists(songId, "other"))) throw new Error("This song's stems aren't ready yet.");
  const scratch = path.join(AUDIO_DIR, `.guitar-tmp-${songId}`);
  await rm(scratch, { recursive: true, force: true });
  try {
    await new Promise<void>((resolve, reject) => {
      execFile(DEMUCS_PYTHON, [GUITAR_SCRIPT, path.join(AUDIO_DIR, stemFilename(songId, "other")), scratch], { timeout: 20 * 60 * 1000 }, (error, _stdout, stderr) => {
        if (error) reject(new Error(`guitar_stem failed: ${(stderr || error.message).slice(-600)}`));
        else resolve();
      });
    });
    await rename(path.join(scratch, "rest.mp3"), path.join(AUDIO_DIR, stemFilename(songId, "rest")));
    await rename(path.join(scratch, "guitar.mp3"), dst);
    return dst;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

/**
 * Return whether all 4 stems already exist on disk for this song.
 * Useful for backfill (skip work) and for the runtime status route.
 */
export async function stemsExist(songId: string): Promise<boolean> {
  const checks = STEM_NAMES.map((s) =>
    access(path.join(AUDIO_DIR, stemFilename(songId, s)))
      .then(() => true)
      .catch(() => false)
  );
  const results = await Promise.all(checks);
  return results.every(Boolean);
}

/**
 * Split a song's normalized audio into the 4 stems. On success, the 4 stems
 * land in AUDIO_DIR and stemsState='ready'. On failure, stemsState='error'
 * and stemsErrorMessage is populated. Never throws — callers fire-and-forget.
 *
 * About 25 s per minute of music on an M4 mini.
 */
export async function processStems(songId: string, audioPath: string): Promise<void> {
  try {
    // Idempotency: skip if already complete.
    if (await stemsExist(songId)) {
      await prisma.song.update({
        where: { id: songId },
        data: { stemsState: "ready", stemsErrorMessage: null, stemsCompletedAt: new Date() },
      });
      return;
    }

    await prisma.song.update({
      where: { id: songId },
      data: { stemsState: "processing", stemsErrorMessage: null },
    });

    // Split into a scratch directory, then move the stems into AUDIO_DIR under
    // our id-prefixed names.
    const scratch = path.join(AUDIO_DIR, `.stems-tmp-${songId}`);
    await rm(scratch, { recursive: true, force: true });
    await mkdir(scratch, { recursive: true });

    await new Promise<void>((resolve, reject) => {
      // Hard cap at 20 min so a hung process doesn't block the song forever.
      execFile(SPLIT_PYTHON, [SPLIT_SCRIPT, audioPath, scratch], { timeout: 20 * 60 * 1000 }, (error, _stdout, stderr) => {
        if (error) reject(new Error(`split_stems failed: ${(stderr || error.message).slice(-600)}`));
        else resolve();
      });
    });

    for (const stem of STEM_NAMES) {
      await rename(path.join(scratch, `${stem}.mp3`), path.join(AUDIO_DIR, stemFilename(songId, stem)));
    }

    await rm(scratch, { recursive: true, force: true });

    await prisma.song.update({
      where: { id: songId },
      data: {
        stemsState: "ready",
        stemsErrorMessage: null,
        stemsCompletedAt: new Date(),
      },
    });
    // The four stems are usable now; the separate guitar follows.
    await ensureGuitarStem(songId).catch((e) => console.error(`[guitar stem ${songId}]`, e));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stem separation failed";
    console.error(`[stems ${songId}]`, message);
    await prisma.song
      .update({
        where: { id: songId },
        data: { stemsState: "error", stemsErrorMessage: message },
      })
      .catch(() => {
        // Song row may have been deleted mid-render; ignore.
      });
  }
}
