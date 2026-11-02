// Run the study-guide verifier on every chapter as the Course app serves it,
// so the database bridge is tested too (progress must survive a reload).
// The verifier answers questions, so each chapter's saved state is reset
// afterwards. Don't run it mid-week against the database you are using.
//
//   node scripts/verify-lessons.mjs [base]     base defaults to http://localhost:3007
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const base = (process.argv[2] ?? "http://localhost:3007").replace(/\/$/, "");
const lessons = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "lessons");
let failed = 0;
for (const ch of readdirSync(path.join(lessons, "src")).filter((d) => /^ch\d{2}$/.test(d)).sort()) {
  const meta = JSON.parse(readFileSync(path.join(lessons, "src", ch, "meta.json"), "utf8"));
  const r = spawnSync("node", [path.join(lessons, "verify.mjs"), `${base}/course/lesson/${meta.file}`, path.join(lessons, "src", ch, "spec.json")], { stdio: "inherit" });
  if (r.status !== 0) failed++;
  await fetch(`${base}/course/api/lesson-state`, {
    method: "PUT", headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: `course.${ch}.v1`, value: JSON.stringify({ items: {} }) }),
  });
}
console.log(failed ? `\n${failed} chapter(s) failed` : "\nall chapters passed");
process.exit(failed ? 1 : 0);
