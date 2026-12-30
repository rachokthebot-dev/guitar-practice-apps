#!/usr/bin/env node
//
// backfill-stems.mjs — Split songs into stems across the library.
//
// Iterates Song rows where stemsState != 'ready' (and the normalized audio
// exists on disk) and runs the same split_stems.py the runtime pipeline uses at
// import time. Sequential by design — one split already fills the GPU.
//
// Flags:
//   --dry-run         Print the queue and exit; no splitting.
//   --only=<songId>   Backfill a single song (overrides state filter).
//   --include-errors  Also re-run songs with stemsState='error'.
//   --redo            Replace the stems of songs that are already 'ready' (after a
//                     model change). The old ones move to data/backups/stems-old;
//                     songs found there are skipped, so it can be stopped and
//                     resumed. Undo: move the files back.
//   --guitar          Make the separate guitar and rest stems for songs without them.
//                     An older guitar stem moves to data/backups/stems-old.
//
// Safety:
//   * File lock at /tmp/shreddy-backfill-stems.lock prevents two
//     simultaneous backfill runs from clobbering the same _stems-tmp dirs.
//   * SIGINT trap completes the in-flight song's DB update before exit so
//     the lock and stemsState don't get stuck in 'processing'.
//
// DB access bypasses the generated Prisma client (which Prisma 7 ships as
// .ts) and talks directly to the SQLite file via @libsql/client. We touch
// only Song.stems* columns, so raw SQL is cleaner than dragging the type
// runtime in here.
//
// Usage:
//   node apps/scripts/backfill-stems.mjs --dry-run
//   node apps/scripts/backfill-stems.mjs
//   node apps/scripts/backfill-stems.mjs --only=<songId>

import { execFile } from "child_process";
import { mkdir, readdir, rename, rm, access, writeFile, unlink, readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@libsql/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPS_DIR = path.resolve(__dirname, "..");
const AUDIO_DIR = path.join(APPS_DIR, "data", "audio");
// DB lives at apps/shreddy/dev.db (Shreddy's .env points at `file:./dev.db`
// resolved from the shreddy workspace). The apps/data/shreddy.db file is
// vestigial from an earlier layout — do not use it.
const DB_FILE = path.join(APPS_DIR, "shreddy", "dev.db");
const SPLIT_PYTHON = path.join(APPS_DIR, ".venv-stems", "bin", "python");
const SPLIT_SCRIPT = path.join(__dirname, "split_stems.py");
const DEMUCS_PYTHON = path.join(APPS_DIR, ".venv-sf", "bin", "python");
const GUITAR_SCRIPT = path.join(__dirname, "guitar_stem.py");
const OLD_STEMS = path.join(APPS_DIR, "data", "backups", "stems-old");
const LOCK_FILE = "/tmp/shreddy-backfill-stems.lock";

const STEM_NAMES = ["vocals", "drums", "bass", "other"];

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const REDO = args.includes("--redo");
const GUITAR = args.includes("--guitar");
const INCLUDE_ERRORS = args.includes("--include-errors");
const ONLY = args.find((a) => a.startsWith("--only="))?.slice("--only=".length);

function stemFilename(songId, stem) {
  return `${songId}_stem_${stem}.mp3`;
}

async function acquireLock() {
  try {
    await access(LOCK_FILE);
    const existing = await readFile(LOCK_FILE, "utf8");
    throw new Error(
      `Backfill is already running (lock at ${LOCK_FILE} held by pid ${existing.trim()}). ` +
        `If you're sure no other backfill is running, rm ${LOCK_FILE} and retry.`
    );
  } catch (e) {
    if (e?.code === "ENOENT") {
      /* good — lock is free */
    } else {
      throw e;
    }
  }
  await writeFile(LOCK_FILE, String(process.pid));
}

async function releaseLock() {
  try {
    await unlink(LOCK_FILE);
  } catch {
    /* already gone */
  }
}

async function stemsExist(songId) {
  for (const s of STEM_NAMES) {
    try {
      await access(path.join(AUDIO_DIR, stemFilename(songId, s)));
    } catch {
      return false;
    }
  }
  return true;
}

function runPython(python, script, ...rest) {
  return new Promise((resolve, reject) => {
    execFile(python, [script, ...rest], { timeout: 30 * 60 * 1000 }, (error, _stdout, stderr) => {
      if (error) reject(new Error(`${path.basename(script)} failed: ${(stderr || error.message).slice(-600)}`));
      else resolve();
    });
  });
}
const splitStems = (audioPath, outDir) => runPython(SPLIT_PYTHON, SPLIT_SCRIPT, audioPath, outDir);

async function guitarOne(song) {
  const file = (s) => path.join(AUDIO_DIR, stemFilename(song.id, s));
  const there = (f) => access(f).then(() => true, () => false);
  if (await there(file("rest"))) return console.log(`[have ${song.id}] ${song.title}`);
  const scratch = path.join(AUDIO_DIR, `.guitar-tmp-${song.id}`);
  const t0 = Date.now();
  try {
    await runPython(DEMUCS_PYTHON, GUITAR_SCRIPT, file("other"), scratch);
    const old = path.join(OLD_STEMS, stemFilename(song.id, "guitar"));
    if ((await there(file("guitar"))) && !(await there(old))) await rename(file("guitar"), old);
    await rename(path.join(scratch, "guitar.mp3"), file("guitar"));
    await rename(path.join(scratch, "rest.mp3"), file("rest"));
    console.log(`[guitar ${song.id}] ${song.title} (${Math.round((Date.now() - t0) / 1000)} s)`);
  } catch (err) {
    console.error(`[fail ${song.id}] ${song.title}: ${err?.message || err}`);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

/** Swap in new stems for a song that already has them. The song stays usable: files only change at the end. */
async function redoOne(song) {
  const old = STEM_NAMES.map((s) => stemFilename(song.id, s));
  const kept = await readdir(OLD_STEMS);
  if (old.every((f) => kept.includes(f))) return console.log(`[have ${song.id}] ${song.title}`);
  const scratch = path.join(AUDIO_DIR, `.stems-tmp-${song.id}`);
  const t0 = Date.now();
  try {
    await mkdir(scratch, { recursive: true });
    await splitStems(path.join(AUDIO_DIR, song.normalizedAudioPath), scratch);
    for (const s of STEM_NAMES) await access(path.join(scratch, `${s}.mp3`));
    for (const [i, s] of STEM_NAMES.entries()) {
      if (!kept.includes(old[i])) await rename(path.join(AUDIO_DIR, old[i]), path.join(OLD_STEMS, old[i]));
      await rename(path.join(scratch, `${s}.mp3`), path.join(AUDIO_DIR, old[i]));
    }
    // The separate guitar came from the old `other`; --guitar makes it again.
    for (const s of ["guitar", "rest"]) {
      const f = stemFilename(song.id, s);
      if (!kept.includes(f)) await rename(path.join(AUDIO_DIR, f), path.join(OLD_STEMS, f)).catch(() => {});
    }
    // Pitch-shifted copies were made from the old stems; Shreddy makes them again when asked.
    for (const f of await readdir(AUDIO_DIR)) {
      if (STEM_NAMES.some((s) => f.startsWith(`${song.id}_stem_${s}_pitch_`))) await rename(path.join(AUDIO_DIR, f), path.join(OLD_STEMS, f));
    }
    console.log(`[redo ${song.id}] ${song.title} (${Math.round((Date.now() - t0) / 1000)} s)`);
  } catch (err) {
    console.error(`[fail ${song.id}] ${song.title}: ${err?.message || err}`);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

function nowIso() {
  return new Date().toISOString();
}

async function processOne(db, song) {
  const audioPath = path.join(AUDIO_DIR, song.normalizedAudioPath);
  try {
    await access(audioPath);
  } catch {
    console.warn(`[skip ${song.id}] normalized audio missing at ${audioPath}`);
    return;
  }

  if (await stemsExist(song.id)) {
    console.log(`[hit  ${song.id}] stems already on disk — marking ready`);
    await db.execute({
      sql: `UPDATE Song SET stemsState='ready', stemsErrorMessage=NULL, stemsCompletedAt=? WHERE id=?`,
      args: [nowIso(), song.id],
    });
    return;
  }

  console.log(`[run  ${song.id}] ${song.title}`);
  await db.execute({
    sql: `UPDATE Song SET stemsState='processing', stemsErrorMessage=NULL WHERE id=?`,
    args: [song.id],
  });

  const scratch = path.join(AUDIO_DIR, `.stems-tmp-${song.id}`);
  await rm(scratch, { recursive: true, force: true });
  await mkdir(scratch, { recursive: true });

  try {
    await splitStems(audioPath, scratch);
    for (const stem of STEM_NAMES) {
      await rename(
        path.join(scratch, `${stem}.mp3`),
        path.join(AUDIO_DIR, stemFilename(song.id, stem))
      );
    }
    await rm(scratch, { recursive: true, force: true });
    await db.execute({
      sql: `UPDATE Song SET stemsState='ready', stemsErrorMessage=NULL, stemsCompletedAt=? WHERE id=?`,
      args: [nowIso(), song.id],
    });
    console.log(`[done ${song.id}]`);
  } catch (err) {
    const message = err?.message || String(err);
    console.error(`[fail ${song.id}] ${message}`);
    await db
      .execute({
        sql: `UPDATE Song SET stemsState='error', stemsErrorMessage=? WHERE id=?`,
        args: [message, song.id],
      })
      .catch(() => {});
  }
}

async function main() {
  const db = createClient({ url: `file:${DB_FILE}` });

  let interrupted = false;
  const onSig = () => {
    if (interrupted) {
      console.error("\nSecond SIGINT — exiting hard.");
      process.exit(130);
    }
    interrupted = true;
    console.error("\nSIGINT received — finishing in-flight song then exiting.");
  };
  process.on("SIGINT", onSig);
  process.on("SIGTERM", onSig);

  await acquireLock();

  try {
    let sql;
    let argsList = [];
    if (REDO || GUITAR) {
      sql = `SELECT id, title, normalizedAudioPath, stemsState FROM Song
             WHERE normalizedAudioPath IS NOT NULL AND stemsState='ready' ${ONLY ? "AND id=?" : ""}
             ORDER BY createdAt DESC`;
      argsList = ONLY ? [ONLY] : [];
      await mkdir(OLD_STEMS, { recursive: true });
    } else if (ONLY) {
      sql = `SELECT id, title, normalizedAudioPath, stemsState FROM Song WHERE id=?`;
      argsList = [ONLY];
    } else if (INCLUDE_ERRORS) {
      sql = `SELECT id, title, normalizedAudioPath, stemsState FROM Song
             WHERE normalizedAudioPath IS NOT NULL
               AND processingStatus='ready'
               AND stemsState != 'ready'
             ORDER BY createdAt ASC`;
    } else {
      sql = `SELECT id, title, normalizedAudioPath, stemsState FROM Song
             WHERE normalizedAudioPath IS NOT NULL
               AND processingStatus='ready'
               AND stemsState IN ('pending', 'processing')
             ORDER BY createdAt ASC`;
    }
    const result = await db.execute({ sql, args: argsList });
    const songs = result.rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      normalizedAudioPath: String(r.normalizedAudioPath),
      stemsState: String(r.stemsState),
    }));

    console.log(`Found ${songs.length} song(s) to backfill.`);
    if (DRY_RUN) {
      for (const s of songs) {
        console.log(`  [${s.stemsState}] ${s.id}  ${s.title}`);
      }
      return;
    }

    for (const song of songs) {
      if (interrupted) break;
      await (GUITAR ? guitarOne(song) : REDO ? redoOne(song) : processOne(db, song));
    }
  } finally {
    await releaseLock();
    db.close();
  }
}

main().catch((err) => {
  console.error(err);
  releaseLock().finally(() => process.exit(1));
});
