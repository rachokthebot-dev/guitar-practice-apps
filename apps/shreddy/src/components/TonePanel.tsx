"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { CaretDownIcon, CaretUpIcon, CircleNotchIcon, GuitarIcon, PlayIcon, RecordIcon, StopIcon, TrashIcon } from "@phosphor-icons/react";
import { Slider } from "@music-apps/ui";
import { getAudioContext } from "@/lib/audio-context";
import type { HelixTarget, Take, ToneResult } from "@/lib/tone-takes";

const API = "/shreddy/api";
const LEVEL_KEY = "shreddy.toneLevel";
const PILL = "h-11 px-4 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold active:scale-95 transition-transform disabled:opacity-40";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${url}`, init);
  const b = await r.json().catch(() => ({ error: `Error ${r.status}` }));
  if (!r.ok) throw new Error(b.error ?? `Error ${r.status}`);
  return b as T;
}
const post = <T,>(url: string, body: unknown) => call<T>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Loops one or two clips in sync at matched volume; `side` picks which one is heard. */
function useABPlayer() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [side, setSide] = useState(0);
  const [error, setError] = useState("");
  const nodes = useRef<{ src: AudioBufferSourceNode; gain: GainNode; level: number }[]>([]);
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    nodes.current.forEach((n) => { n.src.stop(); n.src.disconnect(); n.gain.disconnect(); });
    nodes.current = [];
    setPlaying(null);
  }, []);
  useEffect(() => stop, [stop]);

  const play = useCallback(async (key: string, urls: string[], first = 0) => {
    stop();
    const mine = turn.current, ctx = getAudioContext();
    setError(""); setPlaying(key); setSide(first);
    try {
      void ctx.resume(); // inside the tap, or iOS stays silent
      const bufs = await Promise.all(urls.map(async (u) => {
        const r = await fetch(u);
        if (!r.ok) throw new Error("Couldn't load the recording");
        return ctx.decodeAudioData(await r.arrayBuffer());
      }));
      if (mine !== turn.current) return;
      const at = ctx.currentTime + 0.05, loopEnd = Math.min(...bufs.map((b) => b.duration));
      nodes.current = bufs.map((b, i) => {
        const x = b.getChannelData(0);
        let sum = 0, peak = 1e-6;
        for (const v of x) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
        const level = Math.min(0.12 / Math.sqrt(sum / x.length + 1e-12), 0.95 / peak);
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = b; src.loop = true; src.loopEnd = loopEnd;
        gain.gain.value = i === first ? level : 0;
        src.connect(gain).connect(ctx.destination); src.start(at);
        return { src, gain, level };
      });
    } catch (e) {
      if (mine === turn.current) { setPlaying(null); setError((e as Error).message); }
    }
  }, [stop]);

  const listen = useCallback((i: number) => {
    setSide(i);
    nodes.current.forEach((n, k) => n.gain.gain.setTargetAtTime(k === i ? n.level : 0, getAudioContext().currentTime, 0.01));
  }, []);
  return { playing, side, error, play, stop, listen };
}

interface HelixState extends HelixTarget { name: string; snapshots: { name: string }[]; setlists: { index: number; name: string }[] }

/** Choose what to replay the take through: the loaded preset, or several from a setlist. */
function PresetPicker({ onStart, onCancel }: { onStart: (t: HelixTarget[] | null) => void; onCancel: () => void }) {
  const opts = { revalidateOnFocus: false, shouldRetryOnError: false };
  const { data: hx, error, mutate, isValidating } = useSWR<HelixState>("/helix", call, opts);
  const [setlist, setSetlist] = useState<number | null>(null);
  const [slots, setSlots] = useState<number[]>([]);
  const { data: names, error: namesError } = useSWR<{ presets: string[] }>(setlist === null ? null : `/helix?setlist=${setlist}`, call, opts);

  if (error) return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">{error.message}</p>
      <div className="flex gap-2">
        <button onClick={() => mutate()} disabled={isValidating} className={`${PILL} bg-primary text-primary-foreground`}>{isValidating ? "Checking…" : "Try again"}</button>
        <button onClick={onCancel} className={`${PILL} text-muted-foreground`}>Cancel</button>
      </div>
    </div>
  );
  if (!hx) return <p className="text-sm text-muted-foreground flex items-center gap-2"><CircleNotchIcon className="size-4 animate-spin" /> Reading your Helix…</p>;
  return (
    <div className="space-y-3 text-sm">
      <select aria-label="Presets to compare" value={setlist ?? ""} onChange={(e) => { setSlots([]); setSetlist(e.target.value === "" ? null : Number(e.target.value)); }}
        className="h-11 w-full max-w-sm rounded-lg border border-border bg-background px-3 text-base">
        <option value="">Loaded preset: {hx.name}</option>
        {hx.setlists.map((s) => <option key={s.index} value={s.index}>Choose from {s.name}</option>)}
      </select>
      {setlist !== null && (namesError ? <p className="text-destructive">{namesError.message}</p> : !names ? <p className="text-muted-foreground">Loading presets…</p> : (
        <div className="max-h-64 overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-x-3 border border-border rounded-lg px-3 py-1">
          {names.presets.map((n, i) => ({ n: (n ?? "").trim(), i })).filter((p) => p.n && !/^new preset$/i.test(p.n)).map(({ n, i }) => (
            <label key={i} className="h-11 flex items-center gap-3 min-w-0">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={slots.includes(i)} disabled={!slots.includes(i) && slots.length >= 16}
                onChange={() => setSlots(slots.includes(i) ? slots.filter((x) => x !== i) : [...slots, i])} />
              <span className="truncate">{n}</span>
            </label>
          ))}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Your take plays silently through each named snapshot. Don&apos;t play until it&apos;s done. Your Helix is put back afterwards and nothing is saved to it.</p>
      <div className="flex gap-2">
        <button onClick={() => onStart(setlist === null ? null : slots.map((slot) => ({ setlist, slot })))} disabled={setlist !== null && !slots.length} className={`${PILL} bg-primary text-primary-foreground`}>
          {setlist === null ? "Compare" : `Compare ${slots.length || ""} preset${slots.length === 1 ? "" : "s"}`}
        </button>
        <button onClick={onCancel} className={`${PILL} text-muted-foreground`}>Cancel</button>
      </div>
    </div>
  );
}

function PlayingBar({ take }: { take: Take }) {
  // the server's clock and this device's may differ, so count from when we first saw the take playing
  const [since] = useState(() => Date.now());
  const [now, setNow] = useState(since);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(t); }, []);
  const lead = take.lead ?? 0, t = (now - since) / 1000 - lead;
  return (
    <div role="status">
      <p className="text-base font-semibold">{t < 0 ? "Count-in…" : t < take.seconds ? "Play along" : "Saving…"}</p>
      <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-red-500" style={{ width: `${Math.max(0, Math.min(1, t / take.seconds)) * 100}%` }} /></div>
    </div>
  );
}

interface TonePanelProps {
  songId: string;
  section: { id: string; name: string; startSec: number; endSec: number } | null;
  pitch: number;
  slowed: boolean;
  stemsReady: boolean;
  onBeforeAudio: () => void; // pauses the song
}

const subscribeLevel = (cb: () => void) => { window.addEventListener("storage", cb); return () => window.removeEventListener("storage", cb); };

/** Tone match: play along with a section, record the dry guitar, compare Helix presets with the record. */
export function TonePanel({ songId, section, pitch, slowed, stemsReady, onBeforeAudio }: TonePanelProps) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const storedLevel = useSyncExternalStore(subscribeLevel, () => Number(localStorage.getItem(LEVEL_KEY) ?? -9), () => -9);
  const [draftLevel, setLevel] = useState<number | null>(null);
  const level = draftLevel ?? storedLevel;
  const { data: takes = [], mutate } = useSWR<Take[]>(open ? `/songs/${songId}/takes` : null, call, {
    refreshInterval: (d) => (d?.some((t) => ["preparing", "playing", "comparing"].includes(t.state)) ? 500 : 0),
  });
  const ab = useABPlayer();
  const active = takes.find((t) => ["preparing", "playing", "comparing"].includes(t.state));
  const file = (t: Take, f: string) => `${API}/takes/${t.id}/audio?file=${f}`;

  async function act(fn: () => Promise<unknown>) {
    setError(""); ab.stop(); onBeforeAudio(); setStarting(true);
    try { await fn(); await mutate(); } catch (e) { setError((e as Error).message); } finally { setStarting(false); }
  }
  function listen(key: string, urls: string[], first = 0) {
    if (ab.playing === key) { ab.stop(); return; }
    onBeforeAudio();
    void ab.play(key, urls, first);
  }

  const resultRow = (t: Take, r: ToneResult, i: number) => {
    const key = `${t.id}:${r.file}`, on = ab.playing === key;
    return (
      <li key={r.file} className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="w-5 text-sm text-muted-foreground tabular-nums">{i + 1}</span>
        <div className="flex-1 min-w-40">
          <p className="text-sm font-semibold break-words">{r.preset} · {r.snapshot}</p>
          <p className="text-xs text-muted-foreground">{r.text}</p>
        </div>
        {on && (
          <div className="flex bg-muted rounded-lg p-0.5 text-sm font-semibold" role="group" aria-label="Listen to">
            {["Original", "Mine"].map((n, k) => (
              <button key={n} aria-pressed={ab.side === k} onClick={() => ab.listen(k)} className={`h-10 px-3.5 rounded-md ${ab.side === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{n}</button>
            ))}
          </div>
        )}
        <button onClick={() => listen(key, [file(t, "ref.wav"), file(t, r.file)], 1)} disabled={!!active} aria-label={on ? "Stop" : `Compare ${r.preset} ${r.snapshot} with the record`} className={`${PILL} border border-border`}>
          {on ? <StopIcon className="size-4" weight="fill" /> : <PlayIcon className="size-4" weight="fill" />} {on ? "Stop" : "A/B"}
        </button>
      </li>
    );
  };

  return (
    <div className="bg-card border border-border rounded-xl p-3 mb-3">
      <button onClick={() => { if (open) ab.stop(); setOpen(!open); }} aria-expanded={open} className="flex items-center gap-2 text-sm font-semibold text-foreground w-full">
        <GuitarIcon className="size-4 text-muted-foreground" />
        Tone match
        {!open && <span className="text-xs text-muted-foreground font-normal truncate">Play along and compare your presets</span>}
        {open ? <CaretUpIcon className="size-4 text-muted-foreground ml-auto" /> : <CaretDownIcon className="size-4 text-muted-foreground ml-auto" />}
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          {active?.state === "playing" ? <PlayingBar key={active.id} take={active} /> : active ? (
            <p role="status" className="text-sm flex items-center gap-2"><CircleNotchIcon className="size-4 animate-spin shrink-0" /> {active.message}</p>
          ) : !stemsReady ? (
            <p className="text-sm text-muted-foreground">The song&apos;s stems are needed to take the guitar out of the backing. They aren&apos;t ready yet.</p>
          ) : !section ? (
            <p className="text-sm text-muted-foreground">Select one section above to record it.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <button
                  onClick={() => act(() => post(`/songs/${songId}/takes`, { sectionId: section.id, pitch, levelDb: level }))}
                  disabled={starting} className={`${PILL} bg-primary text-primary-foreground`}
                >
                  <RecordIcon className="size-5 text-red-500" weight="fill" /> Record {section.name}
                </button>
                <div className="flex items-center gap-3 text-sm text-muted-foreground w-full sm:w-64">
                  <span className="shrink-0">Backing volume</span>
                  <Slider aria-label="Backing volume" min={-24} max={0} step={1} value={[level]}
                    onValueChange={(v: number | readonly number[]) => { const n = typeof v === "number" ? v : v[0]; setLevel(n); localStorage.setItem(LEVEL_KEY, String(n)); }} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                The backing plays through the Helix, without guitar, after a count-in.
                {slowed && " It plays at full speed."}
                {section.endSec - section.startSec > 55 && " Long sections stop at about 55 seconds."}
              </p>
            </div>
          )}
          {(error || ab.error) && <p role="alert" className="text-sm text-destructive">{error || ab.error}</p>}

          {takes.filter((t) => t !== active).map((t) => (
            <div key={t.id} className="border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1 min-w-36">
                  <p className="text-sm font-semibold">{t.sectionName}</p>
                  <p className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · {Math.round(t.seconds)} s</p>
                </div>
                {t.state === "ready" && (
                  <>
                    <button onClick={() => listen(t.id, [file(t, "di.wav")])} disabled={!!active} className={`${PILL} border border-border`}>
                      {ab.playing === t.id ? <StopIcon className="size-4" weight="fill" /> : <PlayIcon className="size-4" weight="fill" />} {ab.playing === t.id ? "Stop" : "Dry take"}
                    </button>
                    <button onClick={() => setPicking(picking === t.id ? null : t.id)} disabled={!!active} className={`${PILL} border border-border`}>Compare presets</button>
                  </>
                )}
                <button
                  onClick={() => { if (confirm(`Delete this ${t.sectionName} take?`)) void act(() => call(`/takes/${t.id}`, { method: "DELETE" })); }}
                  disabled={!!active} aria-label={`Delete ${t.sectionName} take`} className="size-11 grid place-items-center rounded-full text-muted-foreground hover:text-destructive disabled:opacity-40"
                >
                  <TrashIcon className="size-4" />
                </button>
              </div>
              {t.message && <p className={`mt-1 text-sm ${t.state === "error" ? "text-destructive" : "text-muted-foreground"}`}>{t.message}</p>}
              {picking === t.id && !active && (
                <div className="mt-3"><PresetPicker onCancel={() => setPicking(null)} onStart={(targets) => { setPicking(null); void act(() => post(`/takes/${t.id}`, { targets })); }} /></div>
              )}
              {t.results.length > 0 && (
                <>
                  <p className="mt-3 text-xs text-muted-foreground">Closest bass-to-treble balance first. It doesn&apos;t judge gain, so trust your ears.</p>
                  <ol className="divide-y divide-border">{t.results.map((r, i) => resultRow(t, r, i))}</ol>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
