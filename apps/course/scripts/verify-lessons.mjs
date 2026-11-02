// Run the study-guide verifier on every built chapter, served as plain
// static files — never through the app. The verifier answers questions and
// resets chapters, so it must not touch data/course.db: an earlier version
// ran against the live app and wiped real progress.
//
//   node scripts/verify-lessons.mjs
import { readdirSync, readFileSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

const lessons = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "lessons");
const PORT = 8766;
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: lessons, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

let failed = 0;
try {
  for (const ch of readdirSync(path.join(lessons, "src")).filter((d) => /^ch\d{2}$/.test(d)).sort()) {
    const meta = JSON.parse(readFileSync(path.join(lessons, "src", ch, "meta.json"), "utf8"));
    const r = spawnSync("node", [path.join(lessons, "verify.mjs"), `http://127.0.0.1:${PORT}/${meta.file}`, path.join(lessons, "src", ch, "spec.json")], { stdio: "inherit" });
    if (r.status !== 0) failed++;
  }
} finally {
  server.kill();
}
console.log(failed ? `\n${failed} chapter(s) failed` : "\nall chapters passed");
process.exit(failed ? 1 : 0);
