import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { JAM_DIR, JAM_STYLES, SCRIPTS_DIR } from "@/lib/backing-dir";

// Start a jam-track job (apps/scripts/backing_jam.py): exact render in seconds, optional ACE restyle in minutes.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const chart = typeof body?.chart === "string" ? body.chart.slice(0, 4000) : "";
  const style = (JAM_STYLES as readonly string[]).includes(body?.style) ? body.style : null;
  const bpm = Number(body?.bpm), loops = Number(body?.loops ?? 2);
  if (!chart.includes("|") || !style || !(bpm >= 40 && bpm <= 220) || !(loops >= 1 && loops <= 8)) {
    return NextResponse.json({ error: "Need chords between | bars, a style, 40-220 BPM and 1-8 loops." }, { status: 400 });
  }
  const id = randomBytes(5).toString("hex");
  await mkdir(JAM_DIR, { recursive: true });
  const chartFile = path.join(JAM_DIR, `${id}-chart.txt`);
  await writeFile(chartFile, chart);
  const args = [path.join(SCRIPTS_DIR, "backing_jam.py"), "--id", id, "--chart", `@${chartFile}`, "--style", style,
    "--bpm", String(bpm), "--loops", String(Math.round(loops)), "--out", JAM_DIR, ...(body?.ace ? ["--ace"] : [])];
  const env = { ...process.env, PATH: `/opt/homebrew/bin:${path.join(os.homedir(), ".local/bin")}:${process.env.PATH ?? ""}` };
  const child = spawn("python3", args, { detached: true, stdio: "ignore", env });
  child.unref();
  return NextResponse.json({ id });
}
