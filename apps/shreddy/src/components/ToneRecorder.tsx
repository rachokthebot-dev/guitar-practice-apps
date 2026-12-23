"use client";

import { useEffect, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { CheckCircleIcon, CircleNotchIcon, PlayIcon, RecordIcon, StopIcon } from "@phosphor-icons/react";
import { Slider } from "@music-apps/ui";
import { MatchProgress } from "@/components/MatchProgress";
import { GuitarPicker, useGuitar } from "@/components/GuitarPicker";
import type { Take } from "@/lib/tone-takes";
import { AMPS, ROLES } from "@/lib/tone-path";
import { API, PILL, call, post, usePoll } from "@/lib/tone-client";

const LEVEL_KEY = "shreddy.toneLevel2"; // 2: the first range went down to near silence

// Seconds of transfer per second of recording. Measured on this network each time; the numbers here are for the first one.
const SPEED_KEY = "shreddy.toneTransfer";
const transfer = (): { up: number; down: number } => { try { return { up: 0.14, down: 0.13, ...JSON.parse(localStorage.getItem(SPEED_KEY) ?? "{}") }; } catch { return { up: 0.14, down: 0.13 }; } };
const remember = (o: object) => localStorage.setItem(SPEED_KEY, JSON.stringify({ ...transfer(), ...o }));

/** The song goes to the bridge before it can play. Shows how long that takes, so the countdown isn't a surprise. */
function Sending({ seconds }: { seconds: number }) {
  const [t, setT] = useState(0);
  useEffect(() => { const t0 = performance.now(), i = setInterval(() => setT((performance.now() - t0) / 1000), 200); return () => clearInterval(i); }, []);
  const total = seconds * transfer().up + 1, left = Math.ceil(total - t);
  return (
    <div role="status">
      <div className="flex items-center gap-2 text-base font-semibold">
        <CircleNotchIcon className="size-5 animate-spin" /> Sending the song to the Helix
        <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">{left > 0 ? `about ${left} s` : "any moment"}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-foreground/10 overflow-hidden"><div className="h-full bg-foreground" style={{ width: `${Math.min(1, t / total) * 100}%` }} /></div>
      <p className="mt-2 text-sm text-muted-foreground">Then comes the countdown. Get your hands on the guitar.</p>
    </div>
  );
}

interface ToneRecorderProps {
  songId: string;
  section: { id: string; name: string; startSec: number; endSec: number };
  pitch: number;
  slowed: boolean;
  onTime: (songSec: number) => void; // moves the player's playhead while the Helix plays
  onShow: () => void; // opens the takes and results
  onClose: () => void;
}

/** Takes the place of the transport while recording a part: get ready, countdown, record, what next. */
export function ToneRecorder({ songId, section, pitch, slowed, onTime, onShow, onClose }: ToneRecorderProps) {
  const { mutate: cache } = useSWRConfig();
  const guitar = useGuitar();
  const [takeId, setTakeId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [switching, setSwitching] = useState<"" | "load" | "back">("");
  const [error, setError] = useState("");
  const [making, setMaking] = useState(false); // the take was confirmed
  const [listening, setListening] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [testing, setTesting] = useState(false);
  const [heard, setHeard] = useState("");
  const [leaveAnyway, setLeaveAnyway] = useState(false);
  const [level, setLevel] = useState(() => Number(localStorage.getItem(LEVEL_KEY) ?? -3));
  const [clock, setClock] = useState<number | null>(null); // seconds since the Helix began the count-in
  const { data: hx, error: hxError, isValidating, mutate: recheck } = useSWR<{ name: string; setlist: number; slot: number; edited: boolean; own: boolean }>(takeId || starting ? null : `/helix?song=${songId}`, call, { shouldRetryOnError: false, dedupingInterval: 0 });
  const [preset, setPreset] = useState<{ setlist: number; slot: number; name: string } | null>(null); // this song's preset, once loaded here
  const loaded = !!preset && (!hx || (hx.setlist === preset.setlist && hx.slot === preset.slot));
  const { data: takes, mutate } = useSWR<Take[]>(`/songs/${songId}/takes`, call);
  const take = takes?.find((t) => t.id === takeId);
  const running = !!takeId && (!take || ["preparing", "playing", "comparing"].includes(take.state));
  usePoll(running, 250, mutate);
  const onTimeRef = useRef(onTime);
  useEffect(() => { onTimeRef.current = onTime; });

  // The server says how long ago the count-in began; run on from there with this device's own clock.
  const began = useRef<number | null>(null);
  const isPlaying = take?.state === "playing";
  const asked = useRef(0), whole = take ? take.lead + take.seconds : 0, isReady = take?.state === "ready";
  useEffect(() => {
    const t = (performance.now() - asked.current) / 1000;
    if (!asked.current || !whole) return;
    if (isPlaying) remember({ up: Math.max(0.03, Math.min(1, (t - 0.8) / whole)) });
    if (isReady && !making) { remember({ down: Math.max(0.03, Math.min(1, (t - whole) / whole - transfer().up)) }); asked.current = 0; }
  }, [isPlaying, isReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!take || !isPlaying) { began.current = null; return; }
    began.current ??= performance.now() - (take.elapsedMs ?? 0);
    const tick = () => {
      const t = (performance.now() - began.current!) / 1000, inSong = t - (take.lead ?? 0);
      setClock(t);
      if (inSong >= 0 && inSong <= take.seconds) onTimeRef.current(take.startSec + inSong);
    };
    const timer = setInterval(tick, 80);
    return () => clearInterval(timer);
  }, [take, isPlaying]);

  async function record() {
    setError(""); setStarting(true); setClock(null); onTime(section.startSec); asked.current = performance.now();
    try {
      const t = await post<Take>(`/songs/${songId}/takes`, { sectionId: section.id, pitch, levelDb: level, guitar: guitar.guitar?.name ?? "", pickup: guitar.guitar ? guitar.pickup : "" });
      setTakeId(t.id);
      await mutate();
    } catch (e) { setError((e as Error).message); setTakeId(null); } finally { setStarting(false); }
  }

  async function loadPreset() {
    setError(""); setSwitching("load");
    try { setPreset(await post("/helix", { action: "song-preset", songId })); await recheck(); } catch (e) { setError((e as Error).message); } finally { setSwitching(""); }
  }
  async function playTest() {
    setError(""); setTesting(true); setHeard("");
    try {
      const { guitarDb } = await post<{ guitarDb: number }>("/helix", { action: "test-sound", songId, sectionId: section.id, pitch, levelDb: level });
      setHeard(guitarDb > -50 ? "Your guitar is coming in too." : "");
    } catch (e) { setError((e as Error).message); } finally { setTesting(false); }
  }
  // Separating the record's guitar takes a minute or more the first time for a song: start now.
  useEffect(() => { post(`/songs/${songId}/guitar-stem`, {}).catch(() => {}); }, [songId]);

  // The song's preset loads by itself, unless that would drop unsaved changes to another preset.
  const autoLoad = useRef(false);
  useEffect(() => {
    if (!hx || loaded || autoLoad.current || (hx.edited && !hx.own)) return;
    autoLoad.current = true;
    void loadPreset();
  });

  async function makePreset() {
    setError(""); audio.current?.pause(); setListening(false);
    try { await post(`/takes/${takeId}/match`, { action: "match" }); setMaking(true); await mutate(); } catch (e) { setError((e as Error).message); }
  }
  function listen() {
    if (listening) { audio.current?.pause(); setListening(false); return; }
    const a = (audio.current = new Audio(`${API}/takes/${takeId}/audio?file=di.wav`));
    a.onended = () => setListening(false);
    a.play().then(() => setListening(true), () => setError("Couldn't play the take."));
  }
  useEffect(() => () => audio.current?.pause(), []);

  // Leaving: the preset that was loaded before the song's preset comes back first. If that fails, say so; the next tap closes.
  async function leave(then: () => void) {
    if (loaded && !leaveAnyway) {
      setError(""); setSwitching("back");
      try {
        await post("/helix", { action: "put-back" });
        await cache((k) => typeof k === "string" && k.startsWith("/helix"), undefined, { revalidate: false }); // or the preset picker shows the old name
      } catch (e) {
        setSwitching(""); setLeaveAnyway(true); setError(`${(e as Error).message} Your own preset isn't back yet, so load it on the Helix.`);
        return;
      }
    }
    then();
  }

  const clicks = take?.clicks ?? [], inSong = (clock ?? 0) - (take?.lead ?? 0);
  const beat = clicks.filter((c) => c <= (clock ?? 0)).length;
  const counting = isPlaying && inSong < 0;
  const failed = take?.state === "error" ? take.message : "";
  const done = take?.state === "ready";
  const matching = take?.state === "comparing", match = making && done ? take.match : undefined;
  const waiting = starting || take?.state === "preparing";

  return (
    <>
      {counting && (
        <div aria-hidden="true" className="fixed inset-0 z-40 grid place-items-center bg-background/70 pointer-events-none">
          <span className="text-[min(48vh,60vw)] font-bold leading-none tabular-nums text-foreground">{beat ? clicks.length - beat + 1 : ""}</span>
        </div>
      )}
      <div role="region" aria-label={`Record ${section.name}`} className="fixed left-1/2 -translate-x-1/2 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 w-[calc(100%-1.5rem)] max-w-xl rounded-[2rem] glass p-4 sm:p-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {switching ? (
          <p role="status" className="h-14 flex items-center justify-center gap-3 text-base font-semibold"><CircleNotchIcon className="size-5 animate-spin" /> {switching === "load" ? "Getting this song's preset ready…" : "Putting your preset back…"}</p>
        ) : waiting ? (
          <Sending seconds={take ? take.lead + take.seconds : Math.min(60, section.endSec - section.startSec + 4)} />
        ) : isPlaying ? (
          <div role="status">
            <div className="flex items-center gap-2 text-base font-semibold">
              <RecordIcon className="size-5 text-red-500" weight="fill" />
              {counting ? "Get ready" : inSong < take.seconds ? `Recording ${section.name}` : "Done. Saving your take…"}
              <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">{counting ? "" : inSong < take.seconds ? `${Math.ceil(take.seconds - inSong)} s left` : `about ${Math.max(1, Math.ceil((take.lead + take.seconds) * transfer().down - (inSong - take.seconds)))} s`}</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-foreground/10 overflow-hidden"><div className="h-full bg-red-500" style={{ width: `${Math.max(0, Math.min(1, inSong / take.seconds)) * 100}%` }} /></div>
          </div>
        ) : matching ? (
          <div>
            <MatchProgress take={take} />
            <p className="mt-3 text-sm text-muted-foreground">The Helix is silent and its guitar input is off, so don&apos;t touch it until this is done. You can lock the iPad.</p>
            <button onClick={onClose} className={`${PILL} mt-2 -ml-4 text-muted-foreground`}>Close, it keeps going</button>
          </div>
        ) : done && match?.onHelix ? (
          <div className="space-y-3">
            <div role="status">
              <p className="flex items-center gap-2 text-base font-semibold"><CheckCircleIcon className="size-5 text-emerald-500" weight="fill" /> Preset saved. Play it now</p>
              <p className="mt-1 text-sm text-muted-foreground">{ROLES.map((r) => { const v = r === match.role ? match.versions[match.chosen] : match.others?.[r]; return v ? `${r}: ${AMPS[v.amp].name}` : ""; }).filter(Boolean).join(" · ")}. {match.role} is loaded.{take.message && ` ${take.message}`}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={onClose} className={`${PILL} bg-primary text-primary-foreground`}>Done</button>
              <button onClick={onShow} className={`${PILL} border border-border`}>Compare or adjust</button>
            </div>
          </div>
        ) : done ? (
          <div className="space-y-3">
            <div role="status">
              <p className="flex items-center gap-2 text-base font-semibold">{take.message ? "Check this take" : <><CheckCircleIcon className="size-5 text-emerald-500" weight="fill" /> {section.name} recorded</>}</p>
              <p className={`mt-1 text-sm ${take.message ? "text-foreground" : "text-muted-foreground"}`}>{take.message || "Happy with it? Shreddy matches the record and saves the preset. That sends short clips of your take and the record to TONE3000."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={makePreset} className={`${PILL} ${take.message ? "border border-border" : "bg-primary text-primary-foreground"}`}>Make the preset</button>
              <button onClick={() => { audio.current?.pause(); setListening(false); setMaking(false); setTakeId(null); setClock(null); }} className={`${PILL} ${take.message ? "bg-primary text-primary-foreground" : "border border-border"}`}>Record again</button>
              <button onClick={listen} className={`${PILL} text-muted-foreground`}>{listening ? <StopIcon className="size-4" weight="fill" /> : <PlayIcon className="size-4" weight="fill" />} {listening ? "Stop" : "Listen"}</button>
              <button onClick={() => leave(onClose)} className={`${PILL} text-muted-foreground`}>Later</button>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight">Record {section.name} for tone matching</h2>
            <GuitarPicker g={guitar} />
            <ol className="space-y-1.5 text-sm list-decimal pl-5">
              <li>Turn your guitar&apos;s volume and tone all the way up, and turn off any pedals before the Helix.</li>
              <li>
                Use this song&apos;s preset on its clean Record snapshot.
                <span className="block text-muted-foreground">
                  {hxError ? hxError.message : !hx ? "Reading your Helix…" : loaded
                    ? <><strong className="font-semibold text-foreground">{preset!.name}</strong> is loaded on Record.</>
                    : <>Loaded now: <strong className="font-semibold text-foreground">{hx.name}</strong></>}
                </span>
              </li>
            </ol>
            {(hx || hxError) && !loaded && (
              <div>
                <div className="flex flex-wrap gap-2">
                  {hx && !hxError && <button onClick={loadPreset} className={`${PILL} border border-border`}>Load song preset</button>}
                  <button onClick={() => recheck()} disabled={isValidating} className={`${PILL} text-muted-foreground`}>{isValidating ? "Checking…" : "Check again"}</button>
                </div>
                {hx?.edited && !hx.own && !hxError && <p className="mt-1 text-xs text-muted-foreground">&ldquo;{hx.name}&rdquo; has unsaved changes. They come back if you cancel, but not once a preset is made.</p>}
              </div>
            )}
            <div className="flex items-center gap-4 text-sm">
              <span className="shrink-0">Backing volume</span>
              <Slider aria-label="Backing volume" min={-15} max={0} step={1} value={[level]}
                onValueChange={(v: number | readonly number[]) => { const n = typeof v === "number" ? v : v[0]; setLevel(n); localStorage.setItem(LEVEL_KEY, String(n)); }} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button onClick={playTest} disabled={!hx || !!hxError || testing} className={`${PILL} border border-border`}>{testing ? <><CircleNotchIcon className="size-4 animate-spin" /> Listen to the Helix…</> : "Test sound"}</button>
              <span role="status" className="flex-1 min-w-40 text-xs text-muted-foreground">{testing ? "Starts in about 3 seconds." : heard || "Plays 4 seconds of the backing. Set the volume so you hear it with your guitar."}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              You&apos;ll hear the song through the Helix with the guitar taken out.
              {slowed && " It plays at full speed."}
              {section.endSec - section.startSec > 55 && " This part is long, so recording stops after about 55 seconds."}
            </p>
            {(error || failed) && <p role="alert" className="text-sm text-destructive">{error || failed}</p>}
            <div className="flex gap-2">
              <button onClick={record} disabled={!hx || !!hxError || !!guitar.form || testing || !loaded} className={`${PILL} bg-primary text-primary-foreground`}><RecordIcon className="size-5 text-red-500" weight="fill" /> Record</button>
              <button onClick={() => leave(onClose)} className={`${PILL} text-muted-foreground`}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
