// Backfill the chord pipeline for songs that don't have it yet (chordsState != "ready").
// Run from apps/shreddy:  node --env-file=.env --import tsx scripts/backfill-chords.mts [--limit N]
// Back up dev.db first: it appends a chord chart to the notes of every song it processes.
import path from "path";
import { prisma } from "../src/lib/prisma";
import { processChords } from "../src/lib/process-chords";
import { AUDIO_DIR } from "../src/lib/paths";

const li = process.argv.indexOf("--limit");
const limit = li > 0 ? Number(process.argv[li + 1]) : undefined;
const songs = await prisma.song.findMany({
  where: { chordsState: { not: "ready" }, normalizedAudioPath: { not: null } },
  select: { id: true, title: true, normalizedAudioPath: true }, take: limit,
});
let ok = 0;
for (const [i, s] of songs.entries()) {
  const t0 = Date.now();
  await processChords(s.id, path.join(AUDIO_DIR, s.normalizedAudioPath!));
  const r = await prisma.song.findUnique({ where: { id: s.id }, select: { chordsState: true, chordsErrorMessage: true } });
  if (r?.chordsState === "ready") ok++;
  console.log(`[${i + 1}/${songs.length}] ${r?.chordsState} ${((Date.now() - t0) / 1000).toFixed(0)}s ${s.title}${r?.chordsErrorMessage ? " — " + r.chordsErrorMessage.slice(0, 160) : ""}`);
}
console.log(`done: ${ok}/${songs.length} ready`);
await prisma.$disconnect();
