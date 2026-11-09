"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { ArrowRightIcon, MicrophoneIcon, SpeakerHighIcon, SpeakerSlashIcon, XIcon } from "@phosphor-icons/react";
import { Fretboard, type Marker } from "./Fretboard";
import { PC_NAMES, PRESETS, midiAt, mod12, nameAt, pcAt, positionsIn, posKey, type Position, type Scope } from "@/lib/fretboard";
import { choicesFor, pickNext, TARGET_MS, type History } from "@/lib/picker";
import { pluck, preloadGuitar } from "@/lib/sound";
import { useMic, type Heard } from "@/lib/useMic";

type Mode = "name" | "find" | "mic";
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "name", label: "Name it", hint: "See a fret, pick the note" },
  { id: "find", label: "Find it", hint: "See a note, tap its fret" },
  { id: "mic", label: "Play it", hint: "See a fret, play it on your guitar" },
];
const MIC_TIMEOUT = 8000;

interface Settings { mode: Mode; preset: string; strings: number[]; accidentals: boolean; choices: number; length: number; sound: boolean; hints: boolean }
const DEFAULTS: Settings = { mode: "name", preset: "low", strings: [6, 5], accidentals: false, choices: 4, length: 20, sound: true, hints: false };

interface Q { pos: Position; choices?: string[]; shownAt: number }
interface Done { pos: Position; correct: boolean; ms: number }
/** final: the answer is recorded. Not final: play-it heard a wrong note, the question stays open. */
interface Feedback { correct: boolean; final: boolean; picked?: string; tapped?: Position; heard?: Heard }

const fmt = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).toLowerCase();

function loadSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("fret.settings") ?? "{}") }; } catch { return DEFAULTS; }
}

/** Notes at frets 0, 5, 7 and 12 of a string: the landmarks most players count from. */
const landmarks = (string: number): Marker[] => [0, 5, 7, 12].map((fret) => ({ pos: { string, fret }, label: nameAt({ string, fret }).split("/")[0], tone: "hint" }));

export function Trainer() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  useEffect(() => setS(loadSettings()), []);
  const save = (patch: Partial<Settings>) => setS((old) => {
    const next = { ...old, ...patch };
    try { localStorage.setItem("fret.settings", JSON.stringify(next)); } catch {}
    return next;
  });
  const scope: Scope = { strings: s.strings, maxFret: 12, accidentals: s.accidentals };
  const pool = useMemo(() => positionsIn(scope), [s.strings.join(), s.accidentals]); // eslint-disable-line react-hooks/exhaustive-deps

  const [phase, setPhase] = useState<"setup" | "run" | "done">("setup");
  const [q, setQ] = useState<Q | null>(null);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [results, setResults] = useState<Done[]>([]);
  const [now, setNow] = useState(0);
  const history = useRef<History>({});
  const recent = useRef<string[]>([]);
  const session = useRef("");
  const busy = useRef(false);
  const resultsRef = useRef<Done[]>([]);

  const next = useCallback(() => {
    const pos = pickNext(pool, history.current, recent.current);
    recent.current.push(posKey(pos));
    setFb(null);
    busy.current = false;
    setQ({ pos, choices: s.mode === "name" ? choicesFor(pos, s.choices, s.accidentals) : undefined, shownAt: performance.now() });
  }, [pool, s.mode, s.choices, s.accidentals]);

  const start = async () => {
    if (s.sound && s.mode !== "mic") preloadGuitar(); // inside the tap, so iOS lets audio start
    try { history.current = (await (await fetch("/api/stats")).json()).history ?? {}; } catch { history.current = {}; }
    session.current = newId();
    recent.current = [];
    resultsRef.current = [];
    setResults([]);
    setPhase("run");
    if (s.mode === "mic" && mic.state !== "on") await mic.start();
    next();
  };

  // live timer for the question on screen
  useEffect(() => {
    if (phase !== "run" || !q || fb) return;
    let raf = 0;
    const tick = () => { setNow(performance.now() - q.shownAt); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, q, fb]);

  const answer = useCallback((correct: boolean, f: Omit<Feedback, "final">) => {
    if (!q || busy.current) return;
    busy.current = true;
    const ms = Math.round(performance.now() - q.shownAt);
    setNow(ms);
    setFb({ ...f, final: true });
    if (s.sound && s.mode !== "mic") pluck(midiAt(q.pos));
    const done: Done = { pos: q.pos, correct, ms };
    (history.current[posKey(q.pos)] ??= []).push({ correct, ms });
    fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: session.current, mode: s.mode, string: q.pos.string, fret: q.pos.fret, correct, ms }),
    }).catch(() => {});
    // side effects stay out of the state updater (React may run it twice in development)
    const all = [...resultsRef.current, done];
    resultsRef.current = all;
    setResults(all);
    setTimeout(() => (all.length >= s.length ? setPhase("done") : next()), correct ? 450 : 1400);
  }, [q, s.sound, s.mode, s.length, next]);

  // play it: the target note at its exact pitch; wrong notes are shown but don't end the question
  const onNote = useCallback((h: Heard) => {
    if (phase !== "run" || !q || busy.current || s.mode !== "mic") return;
    if (h.midi === midiAt(q.pos)) answer(true, { correct: true, heard: h });
    else setFb({ correct: false, final: false, heard: h });
  }, [phase, q, s.mode, answer]);
  const mic = useMic(onNote);
  useEffect(() => {
    if (phase !== "run" || s.mode !== "mic" || !q) return;
    const t = setTimeout(() => answer(false, { correct: false }), MIC_TIMEOUT);
    return () => clearTimeout(t);
  }, [phase, s.mode, q, answer]);
  useEffect(() => { if (phase !== "run" && mic.state === "on") mic.stop(); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const quit = () => setPhase(results.length ? "done" : "setup");

  if (phase === "setup") return <Setup s={s} save={save} poolSize={pool.length} onStart={start} />;
  if (phase === "done") return <Summary results={results} onAgain={start} onSetup={() => setPhase("setup")} />;
  if (!q) return null;

  const ms = now;
  const timeTone = ms < TARGET_MS ? "text-emerald-500" : ms < 2 * TARGET_MS ? "text-amber-500" : "text-red-500";
  const rightName = nameAt(q.pos);
  // an answer is final once it is recorded; in play-it mode a wrong note is only a hint
  const final = !!fb?.final;
  const short = (p: Position) => nameAt(p).split("/")[0];
  const markers: Marker[] = [];
  if (s.hints) markers.push(...landmarks(q.pos.string).filter((m) => posKey(m.pos) !== posKey(q.pos)));
  if (s.mode === "find") {
    if (final) {
      markers.push({ pos: q.pos, tone: "right", label: short(q.pos) });
      if (fb.tapped && !fb.correct) markers.push({ pos: fb.tapped, tone: "wrong", label: short(fb.tapped) });
    }
  } else {
    markers.push(final ? { pos: q.pos, tone: fb.correct ? "right" : "wrong", label: short(q.pos) } : { pos: q.pos, tone: "ask" });
  }

  const prompt = s.mode === "name" ? "What note is this?" : s.mode === "find" ? <>Find <b className="text-primary">{rightName}</b> on string {q.pos.string}</> : "Play this note";

  return (
    // the question as data attributes, for automated tests
    <div className="flex-1 w-full max-w-xl mx-auto px-4 py-4 flex flex-col gap-4" data-q={Math.round(q.shownAt)} data-final={final ? "1" : "0"} data-string={q.pos.string} data-fret={q.pos.fret} data-midi={midiAt(q.pos)} data-note={rightName}>
      <header className="flex items-center gap-3">
        <button onClick={quit} aria-label="End session" className="size-11 grid place-items-center rounded-full hover:bg-muted"><XIcon className="size-5" /></button>
        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(results.length / s.length) * 100}%` }} /></div>
        <span className="text-sm tabular-nums text-muted-foreground w-12 text-right">{results.length}/{s.length}</span>
      </header>

      <h1 className="text-2xl sm:text-3xl font-bold text-center mt-2">{prompt}</h1>
      <div className={`text-center text-6xl sm:text-7xl font-bold tabular-nums ${timeTone}`} aria-live="off">{fmt(ms)}</div>

      <Fretboard
        maxFret={12}
        markers={markers}
        liveString={s.mode === "find" ? q.pos.string : undefined}
        onTap={s.mode === "find" && !fb ? (p) => answer(pcAt(p) === pcAt(q.pos), { correct: pcAt(p) === pcAt(q.pos), tapped: p }) : undefined}
        ariaLabel={s.mode === "find" ? `Fretboard. Tap the fret of ${rightName} on string ${q.pos.string}.` : `Fretboard with string ${q.pos.string}, fret ${q.pos.fret} marked`}
      />

      {s.mode === "name" && (
        <div className={`grid gap-3 ${q.choices!.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {q.choices!.map((c) => {
            const isRight = c === rightName, picked = fb?.picked === c;
            return (
              <button
                key={c}
                disabled={!!fb}
                onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, picked: c }); }}
                className={`h-16 rounded-2xl border text-2xl font-bold transition-colors ${
                  fb && isRight ? "bg-emerald-500 border-emerald-500 text-white" : picked ? "bg-red-500 border-red-500 text-white" : "bg-card border-border active:bg-muted"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      )}

      {s.mode === "find" && <p className="text-center text-sm text-muted-foreground">{fb ? (fb.correct ? "Right." : `That was ${nameAt(fb.tapped!)}. ${rightName} is at fret ${q.pos.fret}.`) : "Tap anywhere along the fret."}</p>}

      {s.mode === "mic" && <MicPanel mic={mic} fb={fb} target={rightName} />}
    </div>
  );
}

function MicPanel({ mic, fb, target }: { mic: ReturnType<typeof useMic>; fb: Feedback | null; target: string }) {
  if (mic.state === "denied" || mic.state === "unsupported")
    return (
      <p className="text-center text-sm text-red-500">
        {mic.state === "denied" ? "Microphone access was refused. Allow it in the browser's site settings, then start again." : "This browser can't use the microphone here. On an iPhone or iPad, open the app over https (the tunnel or https://…:8443/fret)."}
      </p>
    );
  if (mic.state !== "on") return <p className="text-center text-sm text-muted-foreground">Starting the microphone…</p>;
  const heard = mic.heard ? PC_NAMES[mod12(mic.heard.midi)] : null;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <MicrophoneIcon className="size-5 text-emerald-500" weight="fill" />
        <div className="w-32 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-emerald-500 transition-[width] duration-75" style={{ width: `${mic.level * 100}%` }} /></div>
      </div>
      <p className="text-center text-sm min-h-5">
        {fb?.correct ? <span className="text-emerald-600 font-semibold">{target} — right.</span>
          : fb?.heard ? <span className="text-red-500">Heard {PC_NAMES[mod12(fb.heard.midi)]} — try again.</span>
          : fb ? <span className="text-red-500">Time&apos;s up: it was {target}.</span>
          : heard ? <span className="text-muted-foreground">Hearing {heard}</span>
          : <span className="text-muted-foreground">Play the marked fret — exact octave.</span>}
      </p>
    </div>
  );
}

function Setup({ s, save, poolSize, onStart }: { s: Settings; save: (p: Partial<Settings>) => void; poolSize: number; onStart: () => void }) {
  const chip = (on: boolean) => `h-11 px-4 rounded-full border text-sm font-semibold transition-colors ${on ? "bg-foreground text-background border-foreground" : "bg-card border-border"}`;
  return (
    <div className="flex-1 w-full max-w-xl mx-auto px-4 py-4 lg:py-6 flex flex-col gap-6">
      <header className="flex items-center gap-1 lg:hidden -mb-4"><SidebarMenuButton /></header>
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Fret Sprint</h1>
        <p className="text-muted-foreground mt-1">Know every note on the neck in under a second. Your weak spots come up more often until they&apos;re fast.</p>
      </section>

      <section className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => save({ mode: m.id })} className={`p-3 rounded-2xl border text-left transition-colors ${s.mode === m.id ? "border-foreground bg-card shadow-sm" : "border-border"}`}>
            <span className="block font-semibold">{m.label}</span>
            <span className="block text-xs text-muted-foreground mt-0.5 leading-snug">{m.hint}</span>
          </button>
        ))}
      </section>

      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Which notes</h2>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => save({ preset: p.id, strings: p.scope.strings, accidentals: p.scope.accidentals })} className={chip(s.preset === p.id)}>{p.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-sm text-muted-foreground mr-1">Strings</span>
          {[6, 5, 4, 3, 2, 1].map((n) => {
            const on = s.strings.includes(n);
            return (
              <button key={n} aria-pressed={on} onClick={() => { const strings = on ? s.strings.filter((x) => x !== n) : [...s.strings, n].sort((a, b) => b - a); if (strings.length) save({ strings, preset: "custom" }); }} className={`size-11 rounded-full border text-sm font-semibold ${on ? "bg-foreground text-background border-foreground" : "border-border"}`}>{n}</button>
            );
          })}
          <button aria-pressed={s.accidentals} onClick={() => save({ accidentals: !s.accidentals, preset: "custom" })} className={chip(s.accidentals)}>♯ / ♭</button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{poolSize} positions, frets 0–12.</p>
      </section>

      <section className="grid grid-cols-2 gap-4">
        {s.mode === "name" && (
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Answer choices</h2>
            <div className="flex gap-2">{[2, 3, 4].map((n) => <button key={n} onClick={() => save({ choices: n })} className={chip(s.choices === n)}>{n}</button>)}</div>
          </div>
        )}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Questions</h2>
          <div className="flex gap-2">{[10, 20, 40].map((n) => <button key={n} onClick={() => save({ length: n })} className={chip(s.length === n)}>{n}</button>)}</div>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        <button aria-pressed={s.hints} onClick={() => save({ hints: !s.hints })} className={chip(s.hints)}>Landmarks (frets 0, 5, 7, 12)</button>
        {s.mode !== "mic" && (
          <button aria-pressed={s.sound} onClick={() => save({ sound: !s.sound })} className={`${chip(s.sound)} inline-flex items-center gap-1.5`}>
            {s.sound ? <SpeakerHighIcon className="size-4" /> : <SpeakerSlashIcon className="size-4" />} Hear each answer (acoustic guitar)
          </button>
        )}
      </section>

      {s.mode === "mic" && (
        <p className="text-sm text-muted-foreground -mt-2">
          Play the marked fret — the exact pitch, so the same note an octave away doesn&apos;t count. Works best with an acoustic or an amp in the room; tune up first.
        </p>
      )}

      <button onClick={onStart} className="h-14 rounded-full bg-emerald-500 text-white text-lg font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
        Start <ArrowRightIcon className="size-5" weight="bold" />
      </button>
    </div>
  );
}

function Summary({ results, onAgain, onSetup }: { results: Done[]; onAgain: () => void; onSetup: () => void }) {
  const right = results.filter((r) => r.correct);
  const med = right.length ? [...right].sort((a, b) => a.ms - b.ms)[right.length >> 1].ms : null;
  const under = right.filter((r) => r.ms <= TARGET_MS).length;
  const slowest = [...results].sort((a, b) => (a.correct === b.correct ? b.ms - a.ms : a.correct ? 1 : -1)).slice(0, 3);
  return (
    <div className="flex-1 w-full max-w-xl mx-auto px-4 py-6 flex flex-col gap-5">
      <h1 className="text-3xl font-bold tracking-tight">Session done</h1>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Right" value={`${right.length}/${results.length}`} />
        <Stat label="Typical time" value={med === null ? "—" : fmt(med)} good={med !== null && med <= TARGET_MS} />
        <Stat label="Under 1 s" value={`${under}`} />
      </div>
      <section className="p-4 rounded-3xl bg-card border border-border">
        <h2 className="font-semibold">Work on these</h2>
        <ul className="mt-2 space-y-1.5 text-sm">
          {slowest.map((r, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>String {r.pos.string}, fret {r.pos.fret} — <b>{nameAt(r.pos)}</b></span>
              <span className={r.correct ? "tabular-nums text-muted-foreground" : "text-red-500 font-semibold"}>{r.correct ? fmt(r.ms) : "missed"}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground mt-3">They&apos;ll come up more often next time.</p>
      </section>
      <div className="flex flex-col gap-2">
        <button onClick={onAgain} className="h-14 rounded-full bg-emerald-500 text-white text-lg font-bold">Again</button>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onSetup} className="h-12 rounded-full border border-border font-semibold">Change settings</button>
          <Link href="/stats" className="h-12 rounded-full border border-border font-semibold grid place-items-center">Heatmap</Link>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="p-4 rounded-3xl bg-card border border-border text-center">
      <div className={`text-2xl font-bold tabular-nums ${good ? "text-emerald-500" : ""}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}
