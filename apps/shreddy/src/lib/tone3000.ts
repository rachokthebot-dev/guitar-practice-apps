// TONE3000's Tone2Vec: turns a guitar clip into a "fingerprint" of its tone, so two sounds can be compared.
// Uploads the clip to TONE3000. The key stays outside the project: ~/.config/tone3000/key, or TONE3000_KEY.
import { readFile } from "fs/promises";
import os from "os";
import path from "path";
import { encodeWav, peak, rms } from "./tone-analysis";

const API = process.env.TONE3000_API || "https://www.tone3000.com/api/v1";

async function key(): Promise<string> {
  const k = process.env.TONE3000_KEY || (await readFile(path.join(os.homedir(), ".config/tone3000/key"), "utf8").catch(() => "")).trim();
  if (!k) throw new Error("There's no TONE3000 key on this Mac. Save one in ~/.config/tone3000/key.");
  return k;
}
async function api<T>(route: string, body: unknown): Promise<T> {
  const auth = await key();
  for (let tries = 1; ; tries++) {
    const r = await fetch(API + route, {
      method: "POST", signal: AbortSignal.timeout(60000),
      headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json", "User-Agent": "shreddy" }, body: JSON.stringify(body),
    });
    if (r.ok) return r.json() as Promise<T>;
    if ((r.status === 429 || r.status >= 500) && tries < 5) { await new Promise((k) => setTimeout(k, 5000 * tries)); continue; }
    throw new Error(r.status === 401 || r.status === 403 ? "TONE3000 didn't accept the key." : `TONE3000 answered with error ${r.status}.`);
  }
}

/** Fingerprint of a mono 48 kHz clip, scaled to length 1. The volume is evened out first so it can't be a clue. */
export async function fingerprint(x: Float32Array): Promise<number[]> {
  const g = Math.min(0.1 / (rms(x) + 1e-12), 0.95 / (peak(x) + 1e-12)), wav = encodeWav(x.map((v) => v * g));
  const up = await api<{ url: string; upload_id: string; headers?: Record<string, string> }>("/uploads", { kind: "audio", filename: "clip.wav", size_bytes: wav.length });
  const put = await fetch(up.url, { method: "PUT", body: new Uint8Array(wav), headers: up.headers ?? {}, signal: AbortSignal.timeout(60000) });
  if (!put.ok) throw new Error(`TONE3000 didn't take the clip (error ${put.status}).`);
  const { embedding } = await api<{ embedding: number[] }>("/embeddings", { audio: { upload_id: up.upload_id } });
  const n = Math.hypot(...embedding) || 1;
  return embedding.map((v) => v / n);
}
export const similarity = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
