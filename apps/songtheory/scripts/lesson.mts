// Make a lesson by hand (in a Claude session) instead of the background job.
// Used by the song-theory skill; the format, rules and checks are the app's own.
//
//   npx tsx scripts/lesson.mts new --song "New Kid in Town" --artist Eagles --section Solo \
//       [--part "Lead guitar 1"] [--shreddy-song <id> --shreddy-section <id>] img1.png img2.png
//   npx tsx scripts/lesson.mts guide            # format + rhythm guide + teaching rules
//   npx tsx scripts/lesson.mts check  <slug>    # validator report + fact sheet
//   npx tsx scripts/lesson.mts finish <slug>    # link Shreddy, line up with the recording, mark ready
//   npx tsx scripts/lesson.mts list             # song folders and their parts

import { execFileSync } from "child_process";
import { copyFile, mkdir, readFile } from "fs/promises";
import path from "path";
import { type Lesson, lickFacts, validateLesson } from "../src/lib/lesson";
import { FORMAT, RHYTHM, TEACHING, sheetOf } from "../src/lib/prompt";
import { makeSync, readSync } from "../src/lib/sync";
import { groupSongs } from "../src/lib/library";
import { SHREDDY_URL, freeSlug, lessonDir, listCards, readMeta, slugify, updateMeta, writeJson, type Meta } from "../src/lib/store";

const [cmd, ...rest] = process.argv.slice(2);

function flags(args: string[]) {
  const f: Record<string, string> = {};
  const files: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) f[args[i].slice(2)] = args[++i] ?? "";
    else files.push(args[i]);
  }
  return { f, files };
}

async function readLesson(slug: string): Promise<Lesson> {
  return JSON.parse(await readFile(path.join(lessonDir(slug), "lesson.json"), "utf8"));
}

async function cmdNew() {
  const { f, files } = flags(rest);
  if (!f.song || !f.section) throw new Error("need --song and --section (and the image files)");
  if (!files.length) throw new Error("no image files given");
  const slug = await freeSlug(slugify(f.song, f.section));
  const dir = lessonDir(slug);
  await mkdir(path.join(dir, "input"), { recursive: true });
  const inputs: string[] = [];
  for (const [i, src] of files.entries()) {
    const ext = path.extname(src).toLowerCase();
    const base = String(i + 1).padStart(2, "0");
    if (ext === ".heic" || ext === ".heif") {
      execFileSync("sips", ["-s", "format", "png", src, "--out", path.join(dir, "input", `${base}.png`)], { stdio: "ignore" });
      inputs.push(`${base}.png`);
    } else if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
      const name = base + (ext === ".jpeg" ? ".jpg" : ext);
      await copyFile(src, path.join(dir, "input", name));
      inputs.push(name);
    } else throw new Error(`${src}: use PNG, JPEG, WebP or HEIC`);
  }
  const now = new Date().toISOString();
  const meta: Meta = {
    slug,
    status: "working",
    stage: "Being written in a Claude session",
    createdAt: now,
    updatedAt: now,
    songTitle: f.song,
    artist: f.artist ?? "",
    shreddy: { songId: f["shreddy-song"] ?? "", sectionId: f["shreddy-section"] ?? "", sectionName: f.section },
    inputs,
    source: "session",
  };
  await writeJson(path.join(dir, "meta.json"), meta);
  console.log(JSON.stringify({ slug, dir, inputs: inputs.map((x) => path.join(dir, "input", x)) }, null, 1));
}

async function cmdCheck(slug: string) {
  const L = await readLesson(slug);
  const r = validateLesson(L);
  console.log(`errors: ${r.errors.length}, warnings: ${r.warnings.length}`);
  [...r.errors.map((e) => "ERROR " + e), ...r.warnings.map((w) => "WARN  " + w)].forEach((x) => console.log(x));
  if (r.errors.length) process.exit(1);
  console.log("\nFacts (bar/beat/length | notes (octave) | interval | degrees in key | role over chord, * = non-chord tone | CAGED shape):\n");
  console.log(sheetOf(L.licks.map((l) => ({ lick: l.short, steps: lickFacts(l, L.timeSig) }))));
}

async function cmdFinish(slug: string) {
  const meta = await readMeta(slug);
  if (!meta) throw new Error(`no lesson ${slug}`);
  const L = await readLesson(slug);
  const r = validateLesson(L);
  if (r.errors.length) {
    r.errors.forEach((e) => console.log("ERROR " + e));
    throw new Error("fix the errors first (lesson.mts check)");
  }
  const { songId, sectionId, sectionName } = meta.shreddy;
  if (songId && sectionId) {
    let startSec = 0, endSec = 0;
    try {
      const res = await fetch(`${SHREDDY_URL}/api/songs/${songId}`, { signal: AbortSignal.timeout(5000) });
      const song = (await res.json()) as { sections: { id: string; startSec: number; endSec: number }[] };
      const s = song.sections.find((x) => x.id === sectionId);
      if (s) ({ startSec, endSec } = s);
    } catch {
      console.log("(Shreddy not reachable; linking without section times)");
    }
    L.shreddy = { songId, sectionId, sectionName, startSec, endSec };
    await writeJson(path.join(lessonDir(slug), "lesson.json"), L);
  }
  await updateMeta(slug, { status: "ready", stage: undefined, error: undefined, warnings: r.warnings });
  if (L.shreddy) {
    await makeSync(slug);
    const s = await readSync(slug);
    if (s?.status === "ready") {
      console.log(`lined up with the recording (confidence ${s.confidence})`);
      s.licks.forEach((l, i) => l.ok || console.log(`  lick ${i + 1} (${L.licks[i].short}): notes hard to hear, timing may be off`));
    } else console.log(`not lined up with the recording: ${s?.status === "failed" ? s.message : "unknown"}`);
  }
  console.log(`ready: /songtheory/l/${slug}${r.warnings.length ? ` (${r.warnings.length} warning(s) shown in the lesson's notes)` : ""}`);
}

switch (cmd) {
  case "new":
    await cmdNew();
    break;
  case "guide":
    console.log(FORMAT, "\n", RHYTHM, "\n", TEACHING);
    break;
  case "check":
    await cmdCheck(rest[0]);
    break;
  case "finish":
    await cmdFinish(rest[0]);
    break;
  case "list":
    // Song folders, then their parts: reuse a folder's exact artist + title so a new part joins it.
    for (const song of groupSongs(await listCards())) {
      console.log(`${song.artist} — ${song.title}  (folder /songtheory/s/${song.key})`);
      for (const p of song.parts) console.log(`  ${p.slug}\t${p.status}\t${p.shreddy.sectionName}${p.firstBar ? `\tbars ${p.firstBar}–${p.lastBar}` : ""}`);
    }
    break;
  default:
    console.log("usage: lesson.mts new|guide|check|finish|list (see the header of this file)");
    process.exit(1);
}
