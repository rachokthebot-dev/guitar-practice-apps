// Print a lesson step by step with computed facts (bar/beat/length, notes,
// degrees, chord, shape) plus the validator report, for reviewing a reading.
//   npx tsx scripts/inspect.mts ../data/songtheory/<slug>/lesson.json
import { readFileSync } from "fs";
import { type Lick, type Paragraph, lickFacts, validateLesson } from "../src/lib/lesson";
const L = JSON.parse(readFileSync(process.argv[2], "utf8"));
console.log(L.song, "| key", L.key, "| tempo", L.tempo, "| part", L.part, "\nBIG:", L.bigIdea);
console.log(validateLesson(L));
L.licks.forEach((l: Lick, i: number) => {
  console.log(`\n## ${i + 1}. ${l.short} | bars ${l.bars} beat ${l.beat ?? 0} | tempo ${l.tempo ?? "-"} | ${l.key} ${l.scale}\nHOOK: ${l.hook}`);
  lickFacts(l, L.timeSig).forEach((f, j) => { const s = l.steps[j]; console.log(`  ${j}: ${JSON.stringify(s.n)}${s.b ? " b" + s.b : ""}${s.r ? "r" : ""}${s.t ? " " + s.t : ""} | ${f.when} | ${f.notes} | ${f.degrees} | ${f.chord} | ${f.shape}`); });
  l.body.forEach((p: string | Paragraph) => console.log("  >", typeof p === "string" ? p : `[${p.step}] ${p.text}`));
  console.log("  TIP:", l.tip);
});
console.log("\nRULES:", L.rules, "\nNOTES:", L.notes);
