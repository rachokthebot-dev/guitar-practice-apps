"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { ArrowRightIcon, FireIcon, HandTapIcon, MicrophoneIcon, MusicNotesIcon, TargetIcon, TextAaIcon, XIcon } from "@phosphor-icons/react";
import { Fretboard, type Marker } from "./Fretboard";
import { NATURAL_PCS, PC_NAMES, isNatural, midiAt, mod12, nameAt, pcAt, positionsIn, posKey, type Position, type Scope } from "@/lib/fretboard";
import { choicesFor, pickNext, TARGET_MS, weakPositions, type History } from "@/lib/picker";
import { IN_KEY, INTERVALS, intervalChoices, intervalKey, intervalOf, intervalPairs, pickInterval, type IntervalQ } from "@/lib/intervals";
import { ROOMS, noteBg, noteInk, roomHook } from "@/lib/notes";
import type { SessionSummary } from "@/lib/stats";
import { pluck, preloadGuitar } from "@/lib/sound";
import { useMic, type Heard } from "@/lib/useMic";

type Mode = "name" | "find" | "mic" | "interval";
const MODES: { id: Mode; label: string; hint: string; icon: typeof TextAaIcon; accent: string }[] = [
  { id: "name", label: "Name it", hint: "See a fret, pick the note", icon: TextAaIcon, accent: "#3e63dd" },
  { id: "find", label: "Find it", hint: "See a note, tap its fret", icon: HandTapIcon, accent: "#f76b15" },
  { id: "mic", label: "Play it", hint: "See a note, play it on your guitar", icon: MicrophoneIcon, accent: "#46a758" },
  { id: "interval", label: "Intervals", hint: "See a root and a note, name the interval", icon: MusicNotesIcon, accent: "#8e4ec6" },
];
const MIC_TIMEOUT = 8000;

/** preset: "weak" reviews weak spots on the chosen strings and notes; anything else asks them all. */
interface Settings { mode: Mode; preset: string; strings: number[]; accidentals: boolean; choices: number; length: number; sound: boolean; hints: boolean; key: number; inKey: boolean }
const DEFAULTS: Settings = { mode: "name", preset: "custom", strings: [6, 5], accidentals: false, choices: 4, length: 20, sound: true, hints: false, key: 0, inKey: true };

interface Q { pos: Position; choices?: string[]; iv?: IntervalQ; ivChoices?: number[]; shownAt: number }
interface Done { pos: Position; correct: boolean; ms: number; semis?: number }
/** final: the answer is recorded. Not final: play-it heard a wrong note, the question stays open. */
/** at: where the answer was actually played (play it: the open note or its fret-12 octave both count), when it differs from the question's position. */
interface Feedback { correct: boolean; final: boolean; picked?: string; pickedSemis?: number; tapped?: Position; heard?: Heard; at?: Position }
interface Known { history: History; sessions: SessionSummary[] }

const fmt = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).toLowerCase();
const short = (pc: number) => PC_NAMES[mod12(pc)].split("/")[0];
const keyName = (pc: number) => PC_NAMES[mod12(pc)].replace("/", " / ");

/** How many answers to offer. 7 is every natural note (or every in-key interval), 12 every note. */
const CHOICES = [2, 4, 7, 12];
/** The answer keypad is a piano, 14 half-key columns wide: a natural's column, or a sharp's, above the gap after its natural. */
const pianoCol = (pc: number) => (isNatural(pc) ? 2 * NATURAL_PCS.indexOf(pc) + 1 : 2 * NATURAL_PCS.indexOf(pc - 1) + 2);

function loadSettings(): Settings {
  try {
    const s: Settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem("fret.settings") ?? "{}") };
    // a count saved before the choices changed (3) moves to the nearest one offered now
    if (!CHOICES.includes(s.choices)) s.choices = CHOICES.reduce((a, b) => (Math.abs(b - s.choices) < Math.abs(a - s.choices) ? b : a));
    return s;
  } catch { return DEFAULTS; }
}
async function fetchKnown(): Promise<Known> {
  try { const j = await (await fetch("/api/stats")).json(); return { history: j.history ?? {}, sessions: j.sessions ?? [] }; } catch { return { history: {}, sessions: [] }; }
}

/** The landmarks ("rooms") of a string: the nut and the inlay frets, each with its note. */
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
      // the heatmap's weak spots are the whole neck's, so open the review on all strings and notes
      Object.assign(loaded, { preset: "weak", strings: [6, 5, 4, 3, 2, 1], accidentals: true });
      if (loaded.mode === "interval") loaded.mode = "name";
      try { localStorage.setItem("fret.settings", JSON.stringify(loaded)); } catch {}
    } else loaded.preset = "custom"; // "Weak only" is never remembered: each visit starts with it off
    setS(loaded);
    fetchKnown().then(setKnown);
  }, []);
  const save = (patch: Partial<Settings>) => setS((old) => {
    const next = { ...old, ...patch };
    try { localStorage.setItem("fret.settings", JSON.stringify(next)); } catch {}
    return next;
  });

  const scope = useMemo(() => positionsIn({ strings: s.strings, maxFret: 12, accidentals: s.accidentals } satisfies Scope), [s.strings.join(), s.accidentals]); // eslint-disable-line react-hooks/exhaustive-deps
  // weak spots, limited to the chosen strings and notes
  const weak = useMemo(() => { const inScope = new Set(scope.map(posKey)); return weakPositions(known.history).filter((p) => inScope.has(posKey(p))); }, [known, scope]);
  const reviewing = s.mode !== "interval" && s.preset === "weak";
  const pool = reviewing ? weak : scope;
  const accidentals = s.accidentals;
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
    const pos = f.at ?? q.pos;
    const done: Done = { pos, correct, ms, semis: q.iv?.semis };
    (history.current[q.iv ? intervalKey(q.iv.semis) : posKey(pos)] ??= []).push({ correct, ms });
    fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: session.current, mode: s.mode, string: pos.string, fret: pos.fret, correct, ms, ...(q.iv ? { interval: q.iv.semis } : {}) }),
    }).catch(() => {});
    // side effects stay out of the state updater (React may run it twice in development)
    const all = [...resultsRef.current, done];
    resultsRef.current = all;
    setResults(all);
    // a miss stays up long enough to read how to find it next time
    const wait = correct ? (s.mode === "interval" ? 900 : 450) : 3000;
    setTimeout(() => (all.length >= s.length ? finish() : next()), wait);
  }, [q, s.sound, s.mode, s.length, next]);

  // play it: the named note on the named string, at the exact pitch of a fret that has it (the fret isn't shown, so an
  // open note and its fret-12 octave both count); wrong notes are shown but don't end the question
  const onNote = useCallback((h: Heard) => {
    if (phase !== "run" || !q || busy.current || s.mode !== "mic") return;
    const at = Array.from({ length: 13 }, (_, fret) => ({ string: q.pos.string, fret })).find((p) => pcAt(p) === pcAt(q.pos) && midiAt(p) === h.midi);
    if (at) answer(true, { correct: true, heard: h, at });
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
  const asked = (tone: Marker["tone"]): Marker => ({ pos: fb?.at ?? q.pos, tone, pc: rightPc, label: short(rightPc) });
  const markers: Marker[] = [];
  // play it names the note and string, like find it; the fret is the answer, so nothing is marked until it's played
  const hideUntilPlayed = s.mode === "mic" && !final;
  if (s.hints && !q.iv) markers.push(...rooms(q.pos.string).filter((m) => posKey(m.pos) !== posKey(q.pos)));
  if (q.iv) {
    markers.push({ pos: q.iv.root, tone: "root", pc: s.key, label: short(s.key) });
    markers.push(final ? asked(fb.correct ? "right" : "wrong") : { pos: q.pos, tone: "ask" });
  } else if (s.mode === "find") {
    if (final) {
      markers.push(asked("right"));
      if (fb.tapped && !fb.correct) markers.push({ pos: fb.tapped, tone: "wrong", pc: pcAt(fb.tapped), label: short(pcAt(fb.tapped)) });
    }
  } else if (!hideUntilPlayed) {
    markers.push(final ? asked(fb.correct ? "right" : "wrong") : { pos: q.pos, tone: "ask" });
  }

  const keypad = (s.mode === "name" || s.mode === "interval") && s.choices > 4;
  const prompt = s.mode === "name" ? "What note is this?"
    : s.mode === "find" ? <>Find <NoteChip pc={rightPc} /> on string {q.pos.string}</>
    : s.mode === "mic" ? <>Play <NoteChip pc={rightPc} /> on string {q.pos.string}</>
    : <>Name the interval from <NoteChip pc={s.key} /></>;

  // on an iPad the bar keeps to a width a hand covers, centred, instead of stretching across the screen
  const place = `row-start-6 land:row-start-3 land:col-start-2 land:self-end sm:w-full sm:mx-auto land:w-auto land:mx-0 land:mr-2 land:max-w-none ${keypad ? "sm:max-w-xl" : "sm:max-w-md"}`;
  return (
    // upright: a slim bar, the prompt and clock, the neck with what to remember in the space between (nearer the prompt), and the answers floating at the bottom.
    // An iPad has height to spare: the answers sit just under the neck and the spare is split above and below.
    // A phone on its side: the neck on the left, as tall as the screen allows, and the answers in a column beside it.
    // The question rides along as data attributes, for tests.
    <div
      className={`min-h-dvh w-full max-w-3xl mx-auto grid grid-cols-1 grid-rows-[auto_1fr_auto_auto_2fr_auto] sm:grid-rows-[auto_1fr_auto_auto_1rem_auto_1fr] land:max-w-none land:grid-rows-[auto_auto_1fr] land:gap-x-2 land:pl-[env(safe-area-inset-left)] land:pr-[env(safe-area-inset-right)] ${keypad ? "land:grid-cols-[minmax(0,1fr)_20rem]" : "land:grid-cols-[minmax(0,1fr)_15rem]"}`}
      data-q={Math.round(q.shownAt)} data-final={final ? "1" : "0"} data-string={q.pos.string} data-fret={q.pos.fret} data-midi={midiAt(q.pos)} data-note={rightName} data-interval={q.iv?.semis}
    >
      {/* upright the prompt and clock wrap onto their own line; on its side they sit in the bar */}
      <header className="row-start-1 land:col-span-2 flex flex-wrap items-center gap-x-3 px-3">
        <button onClick={quit} aria-label="End session" className="press size-10 my-2 land:size-9 land:my-1 grid place-items-center rounded-full bg-muted"><XIcon className="size-5" weight="bold" /></button>
        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden land:order-3"><div className="h-full transition-[width] duration-500 rounded-full" style={{ width: `${(results.length / s.length) * 100}%`, background: mode.accent }} /></div>
        {streak >= 3
          ? <span className="h-7 inline-flex items-center gap-1 rounded-full bg-[#ffd21f] text-[#3a2f00] px-2.5 text-sm font-bold tabular-nums land:order-4" aria-label={`${streak} in a row`}><FireIcon className="size-4" weight="fill" />{streak}</span>
          : <span className="text-sm font-semibold tabular-nums text-muted-foreground land:order-4">{results.length}/{s.length}</span>}
        <div className="basis-full land:basis-auto land:order-2 flex items-center justify-between gap-3 px-1 pt-1 pb-3 sm:pt-4 sm:pb-5 land:p-0">
          <h1 className="min-w-0 text-xl sm:text-3xl land:text-base font-bold leading-tight tracking-tight">{prompt}</h1>
          <div className={`text-2xl sm:text-4xl land:text-base leading-none font-bold tracking-tight tabular-nums ${timeTone}`} aria-live="off">{fmt(ms)}</div>
        </div>
      </header>

      <section className={`row-start-3 land:row-start-2 land:row-span-2 land:col-start-1 land:self-center sheet mx-2 rounded-[28px] px-1.5 py-3 sm:px-4 sm:py-5 land:mr-0 land:mb-2 land:rounded-[20px] land:px-2 land:py-2 land:[&_svg]:max-h-[calc(100dvh-4.75rem)] transition-shadow ${final ? (fb.correct ? "!shadow-[0_0_0_3px_var(--ok)]" : "!shadow-[0_0_0_3px_var(--miss)] animate-[shake_0.3s]") : ""}`}>
        <Fretboard
          maxFret={12}
          markers={markers}
          liveString={s.mode === "find" || s.mode === "mic" ? q.pos.string : undefined}
          focusString={q.iv ? undefined : q.pos.string}
          box={q.iv?.box}
          onTap={s.mode === "find" && !fb ? (p) => answer(pcAt(p) === rightPc, { correct: pcAt(p) === rightPc, tapped: p }) : undefined}
          ariaLabel={s.mode === "find" ? `Fretboard. Tap the fret of ${rightName} on string ${q.pos.string}.` : q.iv ? `Fretboard, the box at frets ${q.iv.box}–${q.iv.box + 3}: the root ${short(s.key)} on string ${q.iv.root.string}, fret ${q.iv.root.fret} and a second note on string ${q.pos.string}, fret ${q.pos.fret}` : hideUntilPlayed ? `Fretboard, string ${q.pos.string} highlighted` : `Fretboard with string ${q.pos.string}, fret ${q.pos.fret} marked`}
        />
      </section>

      {/* find it and play it answer on the neck or the guitar, so they have no answer bar: what to do sits here instead */}
      <div className="row-start-4 land:row-start-2 land:col-start-2 px-4 pt-3 text-center land:pl-1 land:pr-3 land:pt-1 land:text-left">
        <Hook q={q} fb={fb} mode={s.mode} keyPc={s.key} />
        {s.mode === "mic" && <MicPanel mic={mic} fb={fb} />}
      </div>

      {/* the answers in a floating bar at the bottom, in thumb reach (the music-apps transport style, in Liquid Glass) */}
      {s.mode === "name" && (
        <section className={`${place} relative mx-2 mb-[max(0.75rem,env(safe-area-inset-bottom))] p-2 rounded-[2rem] glass land:ml-0 land:rounded-[1.5rem]`}>
          {keypad ? (
            // 7 or 12 answers: a piano, the sharps above the gaps between the naturals, so every note keeps its place.
            // A note not offered this time stays as a faint label, so nothing moves. Naturals only: one row.
            <div data-answers className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-x-1 gap-y-2">
              {PC_NAMES.map((c, pc) => {
                const natural = isNatural(pc);
                if (!natural && !accidentals) return null;
                const at = { gridColumn: `${pianoCol(pc)} / span 2`, gridRow: natural && accidentals ? 2 : 1 };
                const [sharp, flat] = c.split("/");
                if (!q.choices!.includes(c)) return <div key={c} aria-hidden data-answer={c} style={at} className={`grid place-items-center font-bold text-muted-foreground/40 ${natural ? "h-14 text-[20px]" : "h-12 text-[15px]"}`}>{sharp}</div>;
                const isRight = c === rightName, picked = fb?.picked === c, lit = fb && (isRight || picked);
                return (
                  <button
                    key={c}
                    data-answer={c}
                    aria-label={c}
                    style={at}
                    disabled={!!fb}
                    onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, picked: c }); }}
                    className={`press font-bold flex flex-col items-center justify-center rounded-[14px] transition-colors ${natural ? "h-14 text-[20px]" : "h-12 text-[15px]"} ${
                      fb && isRight ? "bg-[var(--ok)] text-white" : picked ? "bg-[var(--miss)] text-white" : "glass-btn"
                    }`}
                  >
                    <span className="flex items-center gap-1 leading-none"><span className="size-2 rounded-full shrink-0" style={{ background: noteBg(pc) }} aria-hidden />{sharp}</span>
                    {flat && <span className={`text-xs leading-none mt-1 font-semibold ${lit ? "text-white/85" : "text-muted-foreground"}`}>{flat}</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div data-answers className="grid gap-2 grid-cols-2">
              {q.choices!.map((c) => {
                const isRight = c === rightName, picked = fb?.picked === c, pc = PC_NAMES.indexOf(c);
                return (
                  <button
                    key={c}
                    data-answer={c}
                    disabled={!!fb}
                    onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, picked: c }); }}
                    className={`press font-bold flex items-center justify-center transition-colors h-[60px] rounded-[20px] text-[26px] gap-2.5 ${
                      fb && isRight ? "bg-[var(--ok)] text-white" : picked ? "bg-[var(--miss)] text-white" : "glass-btn"
                    }`}
                  >
                    <span className="size-3 rounded-full shrink-0" style={{ background: noteBg(pc) }} aria-hidden />
                    {c}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {s.mode === "interval" && (
        <section className={`${place} relative mx-2 mb-[max(0.75rem,env(safe-area-inset-bottom))] p-2 rounded-[2rem] glass land:ml-0 land:rounded-[1.5rem]`}>
          {/* 7 or 12 answers: a fixed keypad of the intervals in play, each always in the same slot */}
          <div data-answers className={`grid gap-2 ${keypad ? "grid-cols-4" : "grid-cols-2"}`}>
            {(keypad ? allowed : q.ivChoices!).map((semis) => {
              const iv = intervalOf(semis);
              if (!q.ivChoices!.includes(semis)) return <div key={semis} aria-hidden data-answer={iv.short} className="h-[52px] grid place-items-center text-[19px] font-bold text-muted-foreground/40">{iv.short}</div>;
              const isRight = semis === q.iv!.semis, picked = fb?.pickedSemis === semis;
              return (
                <button
                  key={semis}
                  data-answer={iv.short}
                  disabled={!!fb}
                  onPointerDown={(e) => { e.preventDefault(); answer(isRight, { correct: isRight, pickedSemis: semis }); }}
                  className={`press flex flex-col items-center justify-center transition-colors ${keypad ? "h-[52px] rounded-[16px]" : "h-[60px] rounded-[20px]"} ${
                    fb && isRight ? "bg-[var(--ok)] text-white" : picked ? "bg-[var(--miss)] text-white" : "glass-btn"
                  }`}
                >
                  <span className={`font-bold leading-none ${keypad ? "text-[19px]" : "text-[24px]"}`}>{iv.short}</span>
                  <span className={`text-xs mt-1 whitespace-nowrap ${fb && (isRight || picked) ? "text-white/85" : "text-muted-foreground"}`}>{iv.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

/** Before an answer, what to do (find it); after it, what to remember: how to find the note from a room, or the interval's song. */
function Hook({ q, fb, mode, keyPc }: { q: Q; fb: Feedback | null; mode: Mode; keyPc: number }) {
  const final = !!fb?.final, pc = pcAt(q.pos);
  let body: React.ReactNode = null;
  if (final && q.iv) {
    const iv = intervalOf(q.iv.semis);
    body = (
      <>
        <span className="font-semibold">{fb.correct ? "Right: " : "It's "}{/^[aeiou]/.test(iv.name) ? "an" : "a"} {iv.name} ({iv.short}), {short(keyPc)} → {short(pc)}.</span>
        <span className="block text-sm text-muted-foreground mt-0.5">Sounds like the start of <i>{iv.song}</i>.</span>
      </>
    );
  } else if (final) {
    const wrongTap = mode === "find" && fb.tapped && !fb.correct;
    body = (
      <>
        <span className="font-semibold">{fb.correct ? <>Right: <NoteChip pc={pc} /></> : wrongTap ? <>That was {PC_NAMES[pcAt(fb.tapped!)]}. <NoteChip pc={pc} /> is at fret {q.pos.fret}.</> : mode === "mic" ? <>Time&apos;s up: it was <NoteChip pc={pc} /></> : <>It&apos;s <NoteChip pc={pc} /></>}</span>
        {!fb.correct && <span className="block text-sm text-muted-foreground mt-1">{roomHook(q.pos)}</span>}
      </>
    );
  }
  // a fixed height, so the neck and the answer buttons never jump
  return (
    <div className="min-h-[58px] text-[17px] leading-snug">
      <div aria-live="polite">{body}</div>
      {mode === "find" && !final && <p className="text-sm text-muted-foreground">Tap anywhere along the fret.</p>}
    </div>
  );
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
    <div className="flex items-center gap-3 h-[60px] rounded-[20px] bg-muted px-4 text-left">
      <MicrophoneIcon className="size-6 text-[var(--ok)] shrink-0" weight="fill" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">
          {fb?.final ? " "
            : fb?.heard ? <span className="text-[var(--miss)]">Heard {PC_NAMES[mod12(fb.heard.midi)]} — try again.</span>
            : heard ? <>Hearing {heard}</>
            : <span className="text-muted-foreground">Find it on the neck and play it.</span>}
        </p>
        <div className="mt-1.5 h-1.5 rounded-full bg-card overflow-hidden"><div className="h-full bg-[var(--ok)] transition-[width] duration-75" style={{ width: `${mic.level * 100}%` }} /></div>
      </div>
    </div>
  );
}

function Setup({ s, save, poolSize, weakCount, onStart }: { s: Settings; save: (p: Partial<Settings>) => void; poolSize: number; weakCount: number; onStart: () => void }) {
  const label = "text-[13px] font-semibold text-muted-foreground mb-2";
  const row = "w-12 shrink-0 text-xs text-muted-foreground"; // names a row of chips
  const reviewing = s.mode !== "interval" && s.preset === "weak";
  const empty = poolSize === 0;
  const mode = MODES.find((m) => m.id === s.mode)!;
  // compact enough to fit an iPhone screen without scrolling: one row per decision
  return (
    // a phone on its side: the modes and Start on the left, the settings on the right, nothing covered
    <div className="min-h-dvh w-full max-w-xl mx-auto flex flex-col land:max-w-4xl land:grid land:grid-cols-2 land:grid-rows-[auto_auto_1fr] land:gap-x-4 land:gap-y-3 land:py-2 land:pl-[max(1rem,env(safe-area-inset-left))] land:pr-[max(1rem,env(safe-area-inset-right))]">
      <div className="px-4 pt-2 lg:pt-8 pb-4 flex flex-col gap-4 land:contents">
        <header className="flex items-center gap-1 -ml-1 land:col-start-1">
          <span className="lg:hidden"><SidebarMenuButton /></span>
          <h1 className="text-[28px] sm:text-[40px] leading-none font-bold tracking-tight">Fret Sprint</h1>
        </header>

        <section className="land:col-start-1">
          <div role="group" aria-label="Mode" className="grid grid-cols-4 gap-1.5">
            {MODES.map((m) => {
              const on = s.mode === m.id, Icon = m.icon;
              return (
                <button key={m.id} aria-pressed={on} aria-label={`${m.label}: ${m.hint}`} onClick={() => save({ mode: m.id })} className={`press h-[68px] rounded-[18px] sheet flex flex-col items-center justify-center gap-1.5 transition-shadow ${on ? "!shadow-[0_0_0_2px_var(--foreground)]" : ""}`}>
                  <span className="size-8 rounded-[10px] grid place-items-center text-white" style={{ background: m.accent }}><Icon className="size-[18px]" weight="bold" /></span>
                  <span className="text-[13px] font-semibold leading-none">{m.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground mt-2 text-center">{mode.hint}.</p>
        </section>

        <section className="sheet rounded-[24px] p-4 flex flex-col gap-4 land:col-start-2 land:row-start-1 land:row-span-3 land:self-start land:p-3 land:gap-2">
          {s.mode === "interval" ? (
            <div>
              <h2 className={label}>Key</h2>
              <div className="grid grid-cols-6 gap-1.5">
                {PC_NAMES.map((n, pc) => (
                  <button key={pc} aria-pressed={s.key === pc} aria-label={`Key of ${keyName(pc)}`} onClick={() => save({ key: pc })} className={`press h-10 rounded-[12px] text-sm font-bold transition-shadow ${s.key === pc ? "shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]" : ""}`} style={{ background: noteBg(pc), color: noteInk(pc) }}>
                    {n.split("/")[0]}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <button aria-pressed={s.inKey} onClick={() => save({ inKey: true })} className="chip flex-1">In the key (7)</button>
                <button aria-pressed={!s.inKey} onClick={() => save({ inKey: false })} className="chip flex-1">All 12</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 land:gap-2">
              <h2 className={`${label} !mb-0`}>Which frets</h2>
              <div role="group" aria-label="Strings" className="flex items-center gap-1.5">
                <span className={row}>Strings</span>
                {[6, 5, 4, 3, 2, 1].map((n) => {
                  const on = s.strings.includes(n);
                  return (
                    <button key={n} aria-pressed={on} aria-label={`String ${n}`} onClick={() => { const strings = on ? s.strings.filter((x) => x !== n) : [...s.strings, n].sort((a, b) => b - a); if (strings.length) save({ strings }); }} className="chip flex-1 !px-0">{n}</button>
                  );
                })}
              </div>
              <div role="group" aria-label="Notes" className="flex items-center gap-1.5">
                <span className={row}>Notes</span>
                <button aria-pressed={!s.accidentals} onClick={() => save({ accidentals: false })} className="chip flex-1 !px-2">Naturals</button>
                <button aria-pressed={s.accidentals} onClick={() => save({ accidentals: true })} className="chip flex-1 !px-2">All notes</button>
              </div>
              {/* what that adds up to, and a switch that narrows it: Weak is a filter on the rows above, not a third kind of note */}
              <div className="flex items-center gap-3">
                <p className="flex-1 text-xs text-muted-foreground leading-snug">
                  {reviewing
                    ? empty ? "No weak spots on these strings right now." : `${poolSize} positions, missed or slow lately.`
                    : `${poolSize} positions, frets 0–12.`}
                </p>
                <Toggle on={reviewing} onClick={() => save({ preset: reviewing ? "custom" : "weak" })} title={<span className="inline-flex items-center gap-1.5"><TargetIcon className="size-4 text-[var(--miss)]" weight="bold" /> Weak only · {weakCount}</span>} fit />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {(s.mode === "name" || s.mode === "interval") && (
              <div>
                <h2 className={label}>Answer choices</h2>
                <div role="group" aria-label="Answer choices" className="flex gap-1.5">{CHOICES.map((n) => <button key={n} aria-pressed={s.choices === n} onClick={() => save({ choices: n })} className="chip !w-10 !px-0">{n}</button>)}</div>
              </div>
            )}
            <div>
              <h2 className={label}>Questions</h2>
              <div role="group" aria-label="Questions" className="flex gap-1.5">{[10, 20, 40].map((n) => <button key={n} aria-pressed={s.length === n} onClick={() => save({ length: n })} className="chip !w-10 !px-0">{n}</button>)}</div>
            </div>
          </div>

          {s.mode === "mic" ? (
            <p className="text-xs text-muted-foreground leading-relaxed">Find the note on the string shown and play it; the same note an octave away on another string doesn&apos;t count. Tune up first.</p>
          ) : (
            <div className="flex gap-2">
              {s.mode !== "interval" && <Toggle on={s.hints} onClick={() => save({ hints: !s.hints })} title="Landmarks" />}
              <Toggle on={s.sound} onClick={() => save({ sound: !s.sound })} title="Guitar sound" />
            </div>
          )}
        </section>
      </div>

      {/* the action bar floats at the bottom in thumb reach, like Shreddy's transport */}
      <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-auto mx-2 p-2 rounded-[2rem] glass land:static land:col-start-1 land:row-start-3 land:self-start land:m-0">
        <button onClick={onStart} disabled={empty} aria-label="Start" className="press w-full h-[56px] rounded-full bg-primary text-primary-foreground text-[17px] font-semibold flex items-center justify-between pl-7 pr-5 disabled:bg-muted disabled:text-muted-foreground">
          <span>Start · {mode.label}</span>
          <ArrowRightIcon className="size-5" weight="bold" />
        </button>
      </div>
    </div>
  );
}

/** A switch with its name inside, half a row wide (fit: as wide as its name). */
function Toggle({ on, onClick, title, fit }: { on: boolean; onClick: () => void; title: React.ReactNode; fit?: boolean }) {
  return (
    <button role="switch" aria-checked={on} onClick={onClick} className={`press ${fit ? "shrink-0" : "flex-1"} h-11 rounded-full bg-muted pl-4 pr-1.5 flex items-center justify-between gap-2 text-sm font-semibold`}>
      {title}
      <span className={`w-11 h-8 rounded-full p-0.5 transition-colors shrink-0 ${on ? "bg-[var(--ok)]" : "bg-[var(--line-2)]"}`}>
        <span className={`block size-7 rounded-full bg-white shadow transition-transform ${on ? "translate-x-3" : ""}`} />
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
    // a phone on its side: the result and the buttons on the left, what to work on on the right, nothing covered
    <div className="flex-1 w-full max-w-xl mx-auto flex flex-col land:max-w-4xl land:grid land:grid-cols-2 land:grid-rows-[auto_auto_auto_auto_1fr] land:gap-x-4 land:gap-y-2 land:py-2 land:pl-[max(1rem,env(safe-area-inset-left))] land:pr-[max(1rem,env(safe-area-inset-right))]">
      <div className="px-4 pt-6 pb-6 flex flex-col gap-4 land:contents">
        <h1 className="text-[40px] land:text-[28px] leading-none font-bold tracking-tight land:col-start-1 land:row-start-1">Session done</h1>
        <div className="grid grid-cols-3 gap-2 land:col-start-1 land:row-start-2">
          <Stat label="Right" value={`${right.length}/${results.length}`} />
          <Stat label="Typical time" value={med === null ? "—" : fmt(med)} good={med !== null && med <= TARGET_MS} />
          <Stat label="Under 1 s" value={`${under}`} />
        </div>
        {delta !== null && (
          <p className={`text-sm text-center land:col-start-1 land:row-start-3 ${delta < 0 ? "text-[var(--ok)] font-semibold" : "text-muted-foreground"}`}>
            {delta < 0 ? `▲ ${fmt(-delta)} faster than last time.` : delta === 0 ? "Same pace as last time." : `${fmt(delta)} slower than last time. Speed comes back after a few sessions at the edge.`}
          </p>
        )}
        <section className="sheet p-4 rounded-[28px] land:col-start-2 land:row-start-1 land:row-span-5 land:self-start land:rounded-[20px]">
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
        <div className="grid grid-cols-2 gap-2 land:col-start-1 land:row-start-4">
          <button onClick={onSetup} className="press h-12 rounded-full bg-muted font-semibold">Change settings</button>
          <Link href="/stats" className="press h-12 rounded-full bg-muted font-semibold grid place-items-center">Heatmap</Link>
        </div>
      </div>
      <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] mt-auto mx-2 p-2 rounded-[2rem] glass flex gap-2 land:static land:col-start-1 land:row-start-5 land:self-start land:m-0">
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
