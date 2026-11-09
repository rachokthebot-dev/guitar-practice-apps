"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { ArrowRightIcon, FireIcon, HandTapIcon, MicrophoneIcon, MusicNotesIcon, SpeakerHighIcon, SpeakerSlashIcon, TargetIcon, TextAaIcon, XIcon } from "@phosphor-icons/react";
import { Fretboard, type Marker } from "./Fretboard";
import { PC_NAMES, PRESETS, isNatural, midiAt, mod12, nameAt, pcAt, positionsIn, posKey, type Position, type Scope } from "@/lib/fretboard";
import { choicesFor, pickNext, TARGET_MS, weakPositions, type History } from "@/lib/picker";
import { IN_KEY, INTERVALS, intervalChoices, intervalKey, intervalOf, intervalPairs, pickInterval, type IntervalQ } from "@/lib/intervals";
import { CAST, ROOMS, noteBg, noteInk, roomHook } from "@/lib/notes";
import type { SessionSummary } from "@/lib/stats";
import { pluck, preloadGuitar } from "@/lib/sound";
import { useMic, type Heard } from "@/lib/useMic";

type Mode = "name" | "find" | "mic" | "interval";
const MODES: { id: Mode; label: string; hint: string; icon: typeof TextAaIcon; accent: string }[] = [
  { id: "name", label: "Name it", hint: "See a fret, pick the note", icon: TextAaIcon, accent: "#3e63dd" },
  { id: "find", label: "Find it", hint: "See a note, tap its fret", icon: HandTapIcon, accent: "#f76b15" },
  { id: "mic", label: "Play it", hint: "See a fret, play it on your guitar", icon: MicrophoneIcon, accent: "#46a758" },
  { id: "interval", label: "Intervals", hint: "See a root and a note, name the interval", icon: MusicNotesIcon, accent: "#8e4ec6" },
];
const MIC_TIMEOUT = 8000;

interface Settings { mode: Mode; preset: string; strings: number[]; accidentals: boolean; choices: number; length: number; sound: boolean; hints: boolean; key: number; inKey: boolean }
const DEFAULTS: Settings = { mode: "name", preset: "low", strings: [6, 5], accidentals: false, choices: 4, length: 20, sound: true, hints: false, key: 0, inKey: true };

interface Q { pos: Position; choices?: string[]; iv?: IntervalQ; ivChoices?: number[]; shownAt: number }
interface Done { pos: Position; correct: boolean; ms: number; semis?: number }
/** final: the answer is recorded. Not final: play-it heard a wrong note, the question stays open. */
interface Feedback { correct: boolean; final: boolean; picked?: string; pickedSemis?: number; tapped?: Position; heard?: Heard }
interface Known { history: History; sessions: SessionSummary[] }

const fmt = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).toLowerCase();
const short = (pc: number) => PC_NAMES[mod12(pc)].split("/")[0];
const keyName = (pc: number) => PC_NAMES[mod12(pc)].replace("/", " / ");

function loadSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("fret.settings") ?? "{}") }; } catch { return DEFAULTS; }
}
async function fetchKnown(): Promise<Known> {
  try { const j = await (await fetch("/api/stats")).json(); return { history: j.history ?? {}, sessions: j.sessions ?? [] }; } catch { return { history: {}, sessions: [] }; }
}

/** The memory-palace rooms of a string (nut and inlay frets), each with its note. */
const rooms = (string: number): Marker[] => ROOMS.map((fret) => {
  const pos = { string, fret }, pc = pcAt(pos);
  return { pos, pc, label: short(pc), tone: "hint" };
});

/** A note as a chip in its colour: the colour is part of how it's remembered. */
export function NoteChip({ pc, className = "" }: { pc: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold align-middle ${className}`} style={{ background: noteBg(pc), color: noteInk(pc) }}>
      {PC_NAMES[pc]}
    </span>
  );
}

export function Trainer() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [known, setKnown] = useState<Known>({ history: {}, sessions: [] });
  useEffect(() => {
    const loaded = loadSettings();
    // "Review weak spots" links here with ?preset=weak
    if (new URLSearchParams(location.search).get("preset") === "weak") {
      loaded.preset = "weak";
      if (loaded.mode === "interval") loaded.mode = "name";
      try { localStorage.setItem("fret.settings", JSON.stringify(loaded)); } catch {}
    }
    setS(loaded);
    fetchKnown().then(setKnown);
  }, []);
  const save = (patch: Partial<Settings>) => setS((old) => {
    const next = { ...old, ...patch };
    try { localStorage.setItem("fret.settings", JSON.stringify(next)); } catch {}
    return next;
  });

  const weak = useMemo(() => weakPositions(known.history), [known]);
  const reviewing = s.mode !== "interval" && s.preset === "weak";
  const pool = useMemo(
    () => (reviewing ? weak : positionsIn({ strings: s.strings, maxFret: 12, accidentals: s.accidentals } satisfies Scope)),
    [reviewing, weak, s.strings.join(), s.accidentals], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // weak spots can be any note, so the wrong answers can be too
  const accidentals = reviewing ? pool.some((p) => !isNatural(pcAt(p))) : s.accidentals;
  const allowed = useMemo(() => (s.inKey ? IN_KEY : INTERVALS.map((i) => i.semis)), [s.inKey]);
  const pairs = useMemo(() => intervalPairs(s.key, allowed), [s.key, allowed]);

  const [phase, setPhase] = useState<"setup" | "run" | "done">("setup");
  const [q, setQ] = useState<Q | null>(null);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [results, setResults] = useState<Done[]>([]);
  const [streak, setStreak] = useState(0);
  const [now, setNow] = useState(0);
  const history = useRef<History>({});
  const recent = useRef<string[]>([]);
  const lastSemis = useRef<number | null>(null);
  const before = useRef<SessionSummary[]>([]);
  const session = useRef("");
  const busy = useRef(false);
  const resultsRef = useRef<Done[]>([]);

  const next = useCallback(() => {
    setFb(null);
    busy.current = false;
    if (s.mode === "interval") {
      const iv = pickInterval(pairs, history.current, lastSemis.current);
      lastSemis.current = iv.semis;
      setQ({ pos: iv.target, iv, ivChoices: intervalChoices(iv.semis, s.choices, allowed), shownAt: performance.now() });
      return;
    }
    const pos = pickNext(pool, history.current, recent.current);
    recent.current.push(posKey(pos));
    setQ({ pos, choices: s.mode === "name" ? choicesFor(pos, s.choices, accidentals) : undefined, shownAt: performance.now() });
  }, [pool, pairs, allowed, accidentals, s.mode, s.choices]);

  const start = async () => {
    if (s.sound && s.mode !== "mic") preloadGuitar(); // inside the tap, so iOS lets audio start
    const k = await fetchKnown();
    history.current = k.history;
    before.current = k.sessions;
    session.current = newId();
    recent.current = [];
    lastSemis.current = null;
    resultsRef.current = [];
    setResults([]);
    setStreak(0);
    setPhase("run");
    if (s.mode === "mic" && mic.state !== "on") await mic.start();
    next();
  };
  const finish = () => { setPhase("done"); setKnown({ history: { ...history.current }, sessions: before.current }); };

  // live timer for the question on screen
  useEffect(() => {
    if (phase !== "run" || !q || fb?.final) return;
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
    setStreak((n) => (correct ? n + 1 : 0));
    if (s.sound && s.mode === "interval" && q.iv) { pluck(midiAt(q.iv.root)); setTimeout(() => pluck(midiAt(q.iv!.target)), 380); }
    else if (s.sound && s.mode !== "mic") pluck(midiAt(q.pos));
    const done: Done = { pos: q.pos, correct, ms, semis: q.iv?.semis };
    (history.current[q.iv ? intervalKey(q.iv.semis) : posKey(q.pos)] ??= []).push({ correct, ms });
    fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: session.current, mode: s.mode, string: q.pos.string, fret: q.pos.fret, correct, ms, ...(q.iv ? { interval: q.iv.semis } : {}) }),
    }).catch(() => {});
    // side effects stay out of the state updater (React may run it twice in development)
    const all = [...resultsRef.current, done];
    resultsRef.current = all;
    setResults(all);
    // a miss stays up long enough to read how to find it next time
    const wait = correct ? (s.mode === "interval" ? 900 : 450) : 2400;
    setTimeout(() => (all.length >= s.length ? finish() : next()), wait);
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

  const quit = () => (results.length ? finish() : setPhase("setup"));

  if (phase === "setup") return <Setup s={s} save={save} poolSize={s.mode === "interval" ? pairs.length : pool.length} weakCount={weak.length} onStart={start} />;
  if (phase === "done") return <Summary mode={s.mode} results={results} before={before.current} onAgain={start} onSetup={() => setPhase("setup")} onReview={() => { save({ preset: "weak", mode: s.mode === "interval" ? "name" : s.mode }); setPhase("setup"); }} />;
  if (!q) return null;

  const ms = now;
  const timeTone = ms < TARGET_MS ? "text-[var(--ok)]" : ms < 2 * TARGET_MS ? "text-amber-500" : "text-[var(--miss)]";
  const rightPc = pcAt(q.pos), rightName = nameAt(q.pos);
  const mode = MODES.find((m) => m.id === s.mode)!;
  // an answer is final once it is recorded; in play-it mode a wrong note is only a hint
  const final = !!fb?.final;
  const asked = (tone: Marker["tone"]): Marker => ({ pos: q.pos, tone, pc: rightPc, label: short(rightPc) });
  const markers: Marker[] = [];
  if (s.hints && !q.iv) markers.push(...rooms(q.pos.string).filter((m) => posKey(m.pos) !== posKey(q.pos)));
  if (q.iv) {
    markers.push({ pos: q.iv.root, tone: "root", pc: s.key, label: short(s.key) });
    markers.push(final ? asked(fb.correct ? "right" : "wrong") : { pos: q.pos, tone: "ask" });
  } else if (s.mode === "find") {
    if (final) {
      markers.push(asked("right"));
      if (fb.tapped && !fb.correct) markers.push({ pos: fb.tapped, tone: "wrong", pc: pcAt(fb.tapped), label: short(pcAt(fb.tapped)) });
    }
  } else {
    markers.push(final ? asked(fb.correct ? "right" : "wrong") : { pos: q.pos, tone: "ask" });
  }

  const prompt = s.mode === "name" ? "What note is this?"
    : s.mode === "find" ? <>Find <NoteChip pc={rightPc} /> on string {q.pos.string}</>
    : s.mode === "mic" ? "Play this note"
    : <>Name the interval from <NoteChip pc={s.key} /></>;

  return (
    // a slim bar, the prompt and clock, the neck, and the answers floating at the bottom.
    // The question rides along as data attributes, for tests.
    <div className="min-h-dvh w-full max-w-3xl mx-auto flex flex-col" data-q={Math.round(q.shownAt)} data-final={final ? "1" : "0"} data-string={q.pos.string} data-fret={q.pos.fret} data-midi={midiAt(q.pos)} data-note={rightName} data-interval={q.iv?.semis}>
      <header className="h-14 shrink-0 flex items-center gap-3 px-3">
        <button onClick={quit} aria-label="End session" className="press size-10 grid place-items-center rounded-full bg-muted"><XIcon className="size-5" weight="bold" /></button>
        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full transition-[width] duration-500 rounded-full" style={{ width: `${(results.length / s.length) * 100}%`, background: mode.accent }} /></div>
        {streak >= 3
          ? <span className="h-7 inline-flex items-center gap-1 rounded-full bg-[#ffd21f] text-[#3a2f00] px-2.5 text-sm font-bold tabular-nums" aria-label={`${streak} in a row`}><FireIcon className="size-4" weight="fill" />{streak}</span>
          : <span className="text-sm font-semibold tabular-nums text-muted-foreground">{results.length}/{s.length}</span>}
      </header>

      {/* the prompt and the clock, big, above the neck */}
      <div className="px-4 pt-2 pb-4 sm:pt-6 text-center">
        <h1 className="text-xl sm:text-3xl font-bold leading-tight tracking-tight">{prompt}</h1>
        <div className={`mt-1 text-6xl sm:text-7xl leading-none font-bold tracking-tight tabular-nums ${timeTone}`} aria-live="off">{fmt(ms)}</div>
      </div>

      <section className={`sheet mx-2 rounded-[28px] px-1.5 py-3 sm:px-4 sm:py-5 transition-shadow ${final ? (fb.correct ? "!shadow-[0_0_0_3px_var(--ok)]" : "!shadow-[0_0_0_3px_var(--miss)] animate-[shake_0.3s]") : ""}`}>
        <Fretboard
          maxFret={12}
          markers={markers}
          liveString={s.mode === "find" ? q.pos.string : undefined}
          onTap={s.mode === "find" && !fb ? (p) => answer(pcAt(p) === rightPc, { correct: pcAt(p) === rightPc, tapped: p }) : undefined}
          ariaLabel={s.mode === "find" ? `Fretboard. Tap the fret of ${rightName} on string ${q.pos.string}.` : q.iv ? `Fretboard with the root ${short(s.key)} on string ${q.iv.root.string}, fret ${q.iv.root.fret} and a second note on string ${q.pos.string}, fret ${q.pos.fret}` : `Fretboard with string ${q.pos.string}, fret ${q.pos.fret} marked`}
        />
      </section>

      <div className="px-4 pt-3 text-center"><Hook q={q} fb={fb} mode={s.mode} keyPc={s.key} /></div>

      {/* the answers in a floating bar at the bottom, in thumb reach (the music-apps transport style) */}
      <section className="mt-auto mx-2 mb-[max(0.75rem,env(safe-area-inset-bottom))] p-2 rounded-[2rem] bg-card/80 backdrop-blur-2xl backdrop-saturate-150 border border-foreground/10 shadow-2xl shadow-black/20">

        {s.mode === "name" && (
          <div className={`grid gap-2 ${q.choices!.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {q.choices!.map((c) => {
              const isRight = c === rightName, picked = fb?.picked === c, pc = PC_NAMES.indexOf(c);
              return (
                <button
                  key={c}
                  disabled={!!fb}
                  onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, picked: c }); }}
                  className={`press h-[60px] rounded-[20px] text-[26px] font-bold flex items-center justify-center gap-2.5 transition-colors ${
                    fb && isRight ? "bg-[var(--ok)] text-white" : picked ? "bg-[var(--miss)] text-white" : "bg-card shadow-[inset_0_0_0_1.5px_var(--line-2)]"
                  }`}
                >
                  <span className="size-3 rounded-full shrink-0" style={{ background: noteBg(pc) }} aria-hidden />
                  {c}
                </button>
              );
            })}
          </div>
        )}

        {s.mode === "interval" && (
          <div className={`grid gap-2 ${q.ivChoices!.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {q.ivChoices!.map((semis) => {
              const iv = intervalOf(semis), isRight = semis === q.iv!.semis, picked = fb?.pickedSemis === semis;
              return (
                <button
                  key={semis}
                  disabled={!!fb}
                  onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, pickedSemis: semis }); }}
                  className={`press h-[60px] rounded-[20px] flex flex-col items-center justify-center transition-colors ${
                    fb && isRight ? "bg-[var(--ok)] text-white" : picked ? "bg-[var(--miss)] text-white" : "bg-card shadow-[inset_0_0_0_1.5px_var(--line-2)]"
                  }`}
                >
                  <span className="text-[24px] font-bold leading-none">{iv.short}</span>
                  <span className={`text-xs mt-1 ${fb && (isRight || picked) ? "text-white/85" : "text-muted-foreground"}`}>{iv.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {s.mode === "find" && <p className="h-[60px] grid place-items-center text-sm text-muted-foreground">{final ? "" : "Tap anywhere along the fret."}</p>}
        {s.mode === "mic" && <MicPanel mic={mic} fb={fb} />}
      </section>
    </div>
  );
}

/** What to remember after an answer: how to find the note from a room, or the interval's song. */
function Hook({ q, fb, mode, keyPc }: { q: Q; fb: Feedback | null; mode: Mode; keyPc: number }) {
  const final = !!fb?.final, pc = pcAt(q.pos);
  let body: React.ReactNode = null;
  if (final && q.iv) {
    const iv = intervalOf(q.iv.semis);
    body = (
      <>
        <span className="font-semibold">{fb.correct ? "Right: " : "It's "}{/^[aeiou]/.test(iv.name) ? "an" : "a"} {iv.name} ({iv.short}), {short(keyPc)} → {short(pc)}.</span>
        <span className="block text-muted-foreground">Sounds like the start of <i>{iv.song}</i>.</span>
      </>
    );
  } else if (final) {
    const wrongTap = mode === "find" && fb.tapped && !fb.correct;
    body = (
      <>
        <span className="font-semibold">{fb.correct ? <>Right: <NoteChip pc={pc} className="text-sm" /></> : wrongTap ? <>That was {PC_NAMES[pcAt(fb.tapped!)]}. <NoteChip pc={pc} className="text-sm" /> is at fret {q.pos.fret}.</> : mode === "mic" ? <>Time&apos;s up: it was <NoteChip pc={pc} className="text-sm" /></> : <>It&apos;s <NoteChip pc={pc} className="text-sm" /></>}</span>
        {!fb.correct && <span className="block text-muted-foreground mt-0.5">{roomHook(q.pos)}</span>}
      </>
    );
  }
  // a fixed height, so the answer buttons never jump
  return <div className="min-h-[46px] text-sm leading-snug" aria-live="polite">{body}</div>;
}

function MicPanel({ mic, fb }: { mic: ReturnType<typeof useMic>; fb: Feedback | null }) {
  if (mic.state === "denied" || mic.state === "unsupported")
    return (
      <p className="text-sm text-[var(--miss)]">
        {mic.state === "denied" ? "Microphone access was refused. Allow it in the browser's site settings, then start again." : "This browser can't use the microphone here. On an iPhone or iPad, open the app over https (the tunnel or https://…:8443/fret)."}
      </p>
    );
  if (mic.state !== "on") return <p className="text-sm text-muted-foreground">Starting the microphone…</p>;
  const heard = mic.heard ? PC_NAMES[mod12(mic.heard.midi)] : null;
  return (
    <div className="flex items-center gap-3 h-[60px] rounded-[20px] bg-muted px-4">
      <MicrophoneIcon className="size-6 text-[var(--ok)] shrink-0" weight="fill" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">
          {fb?.final ? " "
            : fb?.heard ? <span className="text-[var(--miss)]">Heard {PC_NAMES[mod12(fb.heard.midi)]} — try again.</span>
            : heard ? <>Hearing {heard}</>
            : <span className="text-muted-foreground">Play the marked fret — exact octave.</span>}
        </p>
        <div className="mt-1.5 h-1.5 rounded-full bg-card overflow-hidden"><div className="h-full bg-[var(--ok)] transition-[width] duration-75" style={{ width: `${mic.level * 100}%` }} /></div>
      </div>
    </div>
  );
}

function Setup({ s, save, poolSize, weakCount, onStart }: { s: Settings; save: (p: Partial<Settings>) => void; poolSize: number; weakCount: number; onStart: () => void }) {
  const label = "text-[13px] font-semibold text-muted-foreground mb-2.5";
  const reviewing = s.mode !== "interval" && s.preset === "weak";
  const empty = poolSize === 0;
  return (
    <div className="flex-1 w-full max-w-xl mx-auto flex flex-col">
      <div className="px-4 pt-3 lg:pt-8 pb-6 flex flex-col gap-5">
        <header className="flex items-center gap-1 lg:hidden -mb-2 -ml-1"><SidebarMenuButton /></header>
        <section>
          <h1 className="text-[36px] sm:text-[44px] leading-[0.95] font-bold tracking-tight">Fret Sprint</h1>
          <p className="text-muted-foreground mt-2 text-[15px]">Know every note on the neck in under a second. Your weak spots come up more often until they&apos;re fast.</p>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MODES.map((m) => {
            const on = s.mode === m.id, Icon = m.icon;
            return (
              // phones: icon beside the text, so the four cards take two short rows
              <button key={m.id} aria-pressed={on} onClick={() => save({ mode: m.id })} className={`press p-3 sm:p-3.5 rounded-[20px] text-left sheet transition-shadow flex items-start gap-2.5 sm:block ${on ? "!shadow-[0_0_0_2px_var(--foreground)]" : ""}`}>
                <span className="size-8 sm:size-9 shrink-0 rounded-xl grid place-items-center text-white sm:mb-2.5" style={{ background: m.accent }}><Icon className="size-5" weight="bold" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-tight sm:leading-normal">{m.label}</span>
                  <span className="block text-xs text-muted-foreground mt-0.5 leading-snug">{m.hint}</span>
                </span>
              </button>
            );
          })}
        </section>

        <section className="sheet rounded-[28px] p-4 flex flex-col gap-5">
          {s.mode === "interval" ? (
            <div>
              <h2 className={label}>Key (the root)</h2>
              <div className="grid grid-cols-6 gap-1.5">
                {PC_NAMES.map((n, pc) => (
                  <button key={pc} aria-pressed={s.key === pc} aria-label={`Key of ${keyName(pc)}`} onClick={() => save({ key: pc })} className={`press h-11 rounded-[14px] text-sm font-bold transition-shadow ${s.key === pc ? "shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]" : ""}`} style={{ background: noteBg(pc), color: noteInk(pc) }}>
                    {n.split("/")[0]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button aria-pressed={s.inKey} onClick={() => save({ inKey: true })} className="chip">In the key (7)</button>
                <button aria-pressed={!s.inKey} onClick={() => save({ inKey: false })} className="chip">All 12 intervals</button>
              </div>
              <p className="text-xs text-muted-foreground mt-2.5 leading-relaxed">
                The root is a {short(s.key)} anywhere on the neck; the second note sits above it on the same string or one or two strings higher, the shapes you actually play.
                {s.inKey ? ` In the key: the notes of ${short(s.key)} major.` : ""}
              </p>
            </div>
          ) : (
            <div>
              <h2 className={label}>Which notes</h2>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => save({ preset: "weak" })} aria-pressed={reviewing} className={`chip ${reviewing ? "" : "!text-[var(--miss)] !shadow-[inset_0_0_0_1.5px_var(--miss)]"}`}>
                  <TargetIcon className="size-4" weight="bold" /> Weak spots · {weakCount}
                </button>
                {PRESETS.map((p) => (
                  <button key={p.id} aria-pressed={s.preset === p.id} onClick={() => save({ preset: p.id, strings: p.scope.strings, accidentals: p.scope.accidentals })} className="chip">{p.label}</button>
                ))}
              </div>
              {!reviewing && (
                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <span className="text-sm text-muted-foreground mr-1.5">Strings</span>
                  {[6, 5, 4, 3, 2, 1].map((n) => {
                    const on = s.strings.includes(n);
                    return (
                      <button key={n} aria-pressed={on} onClick={() => { const strings = on ? s.strings.filter((x) => x !== n) : [...s.strings, n].sort((a, b) => b - a); if (strings.length) save({ strings, preset: "custom" }); }} className="chip !w-10 !px-0">{n}</button>
                    );
                  })}
                  <button aria-pressed={s.accidentals} onClick={() => save({ accidentals: !s.accidentals, preset: "custom" })} className="chip">♯ / ♭</button>
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-2.5 leading-relaxed">
                {reviewing
                  ? empty ? "No weak spots right now: everything you've answered is right and under 1 s. Practise a new area first." : `${poolSize} positions you've missed or answered slowly lately, anywhere on the neck. Fix them and they drop off the list.`
                  : `${poolSize} positions, frets 0–12.`}
              </p>
            </div>
          )}

          <div className="h-px bg-border -mx-4" />

          <div className="grid grid-cols-2 gap-4">
            {(s.mode === "name" || s.mode === "interval") && (
              <div>
                <h2 className={label}>Answer choices</h2>
                <div role="group" aria-label="Answer choices" className="flex gap-1.5">{[2, 3, 4].map((n) => <button key={n} aria-pressed={s.choices === n} onClick={() => save({ choices: n })} className="chip !w-11 !px-0">{n}</button>)}</div>
              </div>
            )}
            <div>
              <h2 className={label}>Questions</h2>
              <div role="group" aria-label="Questions" className="flex gap-1.5">{[10, 20, 40].map((n) => <button key={n} aria-pressed={s.length === n} onClick={() => save({ length: n })} className="chip !w-11 !px-0">{n}</button>)}</div>
            </div>
          </div>

          <div className="h-px bg-border -mx-4" />

          <div className="flex flex-col gap-1">
            {s.mode !== "interval" && <Toggle on={s.hints} onClick={() => save({ hints: !s.hints })} title="Show the rooms" sub="Notes at frets 0, 3, 5, 7, 9 and 12 stay on the neck" />}
            {s.mode !== "mic" && <Toggle on={s.sound} onClick={() => save({ sound: !s.sound })} title="Hear each answer" sub="An acoustic guitar plays the note" icon={s.sound ? <SpeakerHighIcon className="size-5" /> : <SpeakerSlashIcon className="size-5" />} />}
            {s.mode === "mic" && <p className="text-sm text-muted-foreground leading-relaxed">Play the marked fret, the exact pitch: the same note an octave away doesn&apos;t count. Works best with an acoustic or an amp in the room; tune up first.</p>}
          </div>
        </section>

        <Link href="/palace" className="press flex items-center gap-3 p-3 pr-4 rounded-[20px] sheet">
          <span className="flex -space-x-1">
            {CAST.map((c) => <span key={c.letter} className="size-7 rounded-full grid place-items-center text-xs font-bold ring-2 ring-card" style={{ background: c.color, color: c.ink }}>{c.letter}</span>)}
          </span>
          <span className="text-sm leading-tight"><b>Memory palace</b><span className="block text-muted-foreground text-xs">The colours and the rooms of the neck</span></span>
          <ArrowRightIcon className="size-4 ml-auto text-muted-foreground" />
        </Link>
      </div>

      {/* the action bar floats at the bottom in thumb reach, like Shreddy's transport */}
      <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-auto mx-2 p-2 rounded-[2rem] bg-card/80 backdrop-blur-2xl backdrop-saturate-150 border border-foreground/10 shadow-2xl shadow-black/20">
        <button onClick={onStart} disabled={empty} aria-label="Start" className="press w-full h-[58px] rounded-full bg-primary text-primary-foreground text-[17px] font-semibold flex items-center justify-between pl-7 pr-5 disabled:bg-muted disabled:text-muted-foreground">
          <span>Start · {MODES.find((m) => m.id === s.mode)!.label}</span>
          <ArrowRightIcon className="size-5" weight="bold" />
        </button>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, title, sub, icon }: { on: boolean; onClick: () => void; title: string; sub: string; icon?: React.ReactNode }) {
  return (
    <button role="switch" aria-checked={on} onClick={onClick} className="flex items-center gap-3 py-2 text-left">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <span className="flex-1 min-w-0"><span className="block font-semibold text-[15px]">{title}</span><span className="block text-xs text-muted-foreground">{sub}</span></span>
      <span className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${on ? "bg-[var(--ok)]" : "bg-[var(--line-2)]"}`}>
        <span className={`block size-6 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function Summary({ mode, results, before, onAgain, onSetup, onReview }: { mode: Mode; results: Done[]; before: SessionSummary[]; onAgain: () => void; onSetup: () => void; onReview: () => void }) {
  const right = results.filter((r) => r.correct);
  const med = right.length ? [...right].sort((a, b) => a.ms - b.ms)[right.length >> 1].ms : null;
  const under = right.filter((r) => r.ms <= TARGET_MS).length;
  // the last session of this mode, from before this one started
  const last = before.find((x) => x.mode === mode && x.medianMs !== null);
  const delta = med !== null && last?.medianMs != null ? med - last.medianMs : null;
  const worst = [...results].sort((a, b) => (a.correct === b.correct ? b.ms - a.ms : a.correct ? 1 : -1));
  // intervals: one line per interval, the worst answer for it
  const lines = mode === "interval" ? worst.filter((r, i) => worst.findIndex((x) => x.semis === r.semis) === i).slice(0, 3) : worst.slice(0, 3);
  const perfect = right.length === results.length;
  return (
    <div className="flex-1 w-full max-w-xl mx-auto flex flex-col">
      <div className="px-4 pt-6 pb-6 flex flex-col gap-4">
        <h1 className="text-[40px] leading-none font-bold tracking-tight">Session done</h1>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Right" value={`${right.length}/${results.length}`} />
          <Stat label="Typical time" value={med === null ? "—" : fmt(med)} good={med !== null && med <= TARGET_MS} />
          <Stat label="Under 1 s" value={`${under}`} />
        </div>
        {delta !== null && (
          <p className={`text-sm text-center ${delta < 0 ? "text-[var(--ok)] font-semibold" : "text-muted-foreground"}`}>
            {delta < 0 ? `▲ ${fmt(-delta)} faster than last time.` : delta === 0 ? "Same pace as last time." : `${fmt(delta)} slower than last time. Speed comes back after a few sessions at the edge.`}
          </p>
        )}
        <section className="sheet p-4 rounded-[28px]">
          <h2 className="font-semibold">{perfect ? "Slowest this time" : "Work on these"}</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {lines.map((r, i) => (
              <li key={i} className="flex justify-between items-center gap-3 py-2">
                {r.semis ? (
                  <span><b>{intervalOf(r.semis).short}</b> {intervalOf(r.semis).name} <span className="text-muted-foreground">· {intervalOf(r.semis).song}</span></span>
                ) : (
                  <span className="flex items-center gap-2"><NoteChip pc={pcAt(r.pos)} className="text-xs" /> string {r.pos.string}, fret {r.pos.fret}</span>
                )}
                <span className={r.correct ? "tabular-nums text-muted-foreground" : "text-[var(--miss)] font-semibold"}>{r.correct ? fmt(r.ms) : "missed"}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground mt-2">They&apos;ll come up more often next time.</p>
        </section>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onSetup} className="press h-12 rounded-full bg-muted font-semibold">Change settings</button>
          <Link href="/stats" className="press h-12 rounded-full bg-muted font-semibold grid place-items-center">Heatmap</Link>
        </div>
      </div>
      <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-auto mx-2 p-2 rounded-[2rem] bg-card/80 backdrop-blur-2xl backdrop-saturate-150 border border-foreground/10 shadow-2xl shadow-black/20 flex gap-2">
        {mode !== "interval" && !perfect && (
          <button onClick={onReview} aria-label="Review weak spots" className="press h-[58px] px-5 rounded-full shadow-[inset_0_0_0_1.5px_var(--miss)] text-[var(--miss)] font-semibold inline-flex items-center gap-1.5"><TargetIcon className="size-5" weight="bold" /> Review</button>
        )}
        <button onClick={onAgain} className="press flex-1 h-[58px] rounded-full bg-primary text-primary-foreground text-[17px] font-semibold flex items-center justify-between pl-7 pr-5">
          <span>Again</span><ArrowRightIcon className="size-5" weight="bold" />
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="sheet p-3.5 rounded-[20px] text-center">
      <div className={`text-[28px] leading-none font-bold tabular-nums ${good ? "text-[var(--ok)]" : ""}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1.5">{label}</div>
    </div>
  );
}
