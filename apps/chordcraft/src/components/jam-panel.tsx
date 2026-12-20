"use client";

import { useEffect, useRef, useState } from "react";
import { DownloadSimpleIcon, SparkleIcon, WaveformIcon } from "@phosphor-icons/react";

const BASE = "/chordcraft"; // next.config basePath
const STYLES = ["blues", "rock", "pop", "jazz", "funk", "country"] as const;

interface JamStatus {
  id: string;
  state: "starting" | "rendering" | "exact" | "restyling" | "done" | "error";
  exact: string | null;
  ace: string | null;
  aceMatch: number | null;
  message: string;
  bars?: number;
}

/** Paste a chord chart (e.g. a part copied from Shreddy's notes) and get a backing track in a style. */
export function JamPanel() {
  const [chart, setChart] = useState("");
  const [style, setStyle] = useState<(typeof STYLES)[number]>("rock");
  const [bpm, setBpm] = useState(90);
  const [loops, setLoops] = useState(2);
  const [ace, setAce] = useState(true);
  const [job, setJob] = useState<JamStatus | null>(null);
  const [error, setError] = useState("");
  const [which, setWhich] = useState<"exact" | "ace">("exact");
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (poll.current) clearInterval(poll.current); }, []);

  async function generate() {
    setError(""); setJob(null); setWhich("exact");
    if (poll.current) clearInterval(poll.current);
    const res = await fetch(`${BASE}/api/jam`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chart, style, bpm, loops, ace }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Could not start"); return; }
    setJob({ id: data.id, state: "starting", exact: null, ace: null, aceMatch: null, message: "" });
    poll.current = setInterval(async () => {
      const s: JamStatus = await fetch(`${BASE}/api/jam/${data.id}`).then((r) => r.json());
      setJob(s);
      if (s.ace) setWhich("ace");
      if (s.state === "done" || s.state === "error") { if (poll.current) clearInterval(poll.current); }
    }, 2000);
  }

  const busy = job !== null && job.state !== "done" && job.state !== "error";
  const file = job && (which === "ace" && job.ace ? job.ace : job.exact);
  const chip = (on: boolean) =>
    `h-9 px-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-spring ${on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="space-y-4">
      <textarea
        value={chart}
        onChange={(e) => setChart(e.target.value)}
        placeholder={"Paste chords, e.g. from Shreddy notes:\nVerse 1  | Bm | F#7 | A | E7 |\n         | G  | D   | Em | F#7 |"}
        rows={5}
        spellCheck={false}
        className="w-full p-3 rounded-2xl border border-border bg-background text-sm leading-6 focus:outline-none focus:ring-2 focus:ring-primary/30"
        style={{ fontFamily: "'Courier New', Courier, monospace" }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground w-14">Style</span>
        <div className="flex flex-wrap bg-muted rounded-2xl p-1">
          {STYLES.map((s) => <button key={s} onClick={() => setStyle(s)} className={chip(style === s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">BPM
          <input type="number" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-20 h-9 px-2 rounded-xl border border-border bg-background tabular-nums" />
        </label>
        <label className="flex items-center gap-2">Repeats
          <select value={loops} onChange={(e) => setLoops(Number(e.target.value))} className="h-9 px-2 rounded-xl border border-border bg-background">
            {[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n}×</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={ace} onChange={(e) => setAce(e.target.checked)} className="size-4" />
          Real band (ACE, ~3 min; kept only if the chords still match)
        </label>
      </div>
      <div className="flex justify-center">
        <button onClick={generate} disabled={busy || !chart.includes("|")} className="flex items-center gap-2 h-12 px-6 rounded-full font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-all disabled:opacity-40">
          <SparkleIcon className="w-5 h-5" /> {busy ? "Working…" : "Make backing track"}
        </button>
      </div>
      {error && <p className="text-center text-sm text-red-400">{error}</p>}

      {job && (
        <div className="rounded-3xl border border-border bg-card p-4 space-y-3">
          {!job.exact && job.state !== "error" && <p className="text-sm text-muted-foreground text-center">Rendering…</p>}
          {job.state === "error" && <p className="text-sm text-red-400 text-center">{job.message}</p>}
          {job.exact && (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex bg-muted rounded-2xl p-1">
                  <button onClick={() => setWhich("exact")} className={chip(which === "exact")}><WaveformIcon className="inline size-4 mr-1" />Exact</button>
                  <button onClick={() => setWhich("ace")} disabled={!job.ace} className={`${chip(which === "ace")} ${job.ace ? "" : "opacity-40"}`}><SparkleIcon className="inline size-4 mr-1" />Real band</button>
                </div>
                {file && <a href={`${BASE}/api/jam/file/${file}`} download className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><DownloadSimpleIcon className="size-4" /> Download</a>}
              </div>
              {file && <audio key={file} src={`${BASE}/api/jam/file/${file}`} controls loop className="w-full" />}
              <p className="text-xs text-muted-foreground text-center">
                {job.state === "restyling" ? "Real band version on the way (about 2-3 min)…"
                  : job.message ? job.message
                  : job.ace ? `Real band version plays your chords (${Math.round((job.aceMatch ?? 0) * 100)}% match).`
                  : `${job.bars ?? ""} bars, exactly your chords.`}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
