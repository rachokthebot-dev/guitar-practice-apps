"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CheckIcon, PauseIcon, PlayIcon, ArrowCounterClockwiseIcon, SpeakerHighIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import { useT } from "@/i18n/LangProvider";
import { playThroughSilentSwitch } from "@/lib/ios-audio";

export interface PanelBlock { id: string; title: string; minutes: number }

const NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

/** A soft two-tone chime when a block's time is up. */
function chime(ctx: AudioContext) {
  [0, 0.25].forEach((at, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = i ? 1046.5 : 784; // G5, then C6
    const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.65);
  });
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

/**
 * The session as something to run, not just read: the current block with a
 * countdown for its minutes, a chime at the end, "done → next" that ticks the
 * block and scrolls to the next one, and a drone for singing drills. A sticky
 * column on wide screens; a compact bar along the bottom elsewhere.
 */
export function SessionPanel({
  dayId, blocks, checked, goal, yesterday,
}: { dayId: string; blocks: PanelBlock[]; checked: string[]; goal: string; yesterday: string | null }) {
  const router = useRouter();
  const { t } = useT();
  const [, start] = useTransition();
  const done = new Set(checked);
  const current = blocks.find((b) => !done.has(b.id)) ?? null;
  const total = blocks.reduce((n, b) => n + b.minutes, 0);
  const doneMin = blocks.filter((b) => done.has(b.id)).reduce((n, b) => n + b.minutes, 0);

  const [left, setLeft] = useState(current ? current.minutes * 60 : 0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const audio = () => {
    playThroughSilentSwitch();
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AC();
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  };

  // a new current block resets the timer
  useEffect(() => {
    setLeft(current ? current.minutes * 60 : 0);
    setRunning(false);
    setFinished(false);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (running && left <= 0) {
      setRunning(false);
      setFinished(true);
      chime(audio());
    }
  }, [left, running]); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the iPad screen awake while a block is timed
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    if (running && nav.wakeLock) nav.wakeLock.request("screen").then((w) => (wake.current = w)).catch(() => {});
    if (!running && wake.current) { wake.current.release().catch(() => {}); wake.current = null; }
  }, [running]);

  const toggle = () => { audio(); setFinished(false); setRunning((r) => !r); };
  const reset = () => { setRunning(false); setFinished(false); setLeft(current ? current.minutes * 60 : 0); };

  const doneNext = useCallback(async () => {
    if (!current) return;
    setRunning(false);
    await fetch("/api/check", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: `${dayId}:${current.id}`, done: true }) });
    const i = blocks.findIndex((b) => b.id === current.id);
    const next = blocks.slice(i + 1).find((b) => !done.has(b.id));
    start(() => router.refresh());
    if (next) document.getElementById(next.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [current, blocks, dayId, done, router]);

  // the drone: a quiet sine on the chosen note, for singing drills
  const [droneOn, setDroneOn] = useState(false);
  const [note, setNote] = useState(0);
  const drone = useRef<{ o: OscillatorNode; g: GainNode } | null>(null);
  useEffect(() => {
    if (!droneOn) return;
    const ctx = audio(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 440 * Math.pow(2, (48 + note - 69) / 12); // octave 3
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.4);
    o.connect(g).connect(ctx.destination);
    o.start();
    drone.current = { o, g };
    return () => {
      const t = ctx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.stop(t + 0.35);
      drone.current = null;
    };
  }, [droneOn, note]); // eslint-disable-line react-hooks/exhaustive-deps

  const timer = current && (
    <div className="flex items-center gap-2">
      <button onClick={toggle} aria-label={running ? t.panel.pause : t.panel.start} className="size-11 rounded-full bg-primary text-primary-foreground grid place-items-center active:scale-95">
        {running ? <PauseIcon className="size-5" weight="fill" /> : <PlayIcon className="size-5" weight="fill" />}
      </button>
      <span className={`text-2xl font-semibold tabular-nums w-16 ${finished ? "text-emerald-600 dark:text-emerald-400" : ""}`} aria-live="polite">{fmt(left)}</span>
      <button onClick={reset} aria-label={t.panel.reset} className="size-11 sm:size-9 rounded-full grid place-items-center text-muted-foreground hover:bg-muted"><ArrowCounterClockwiseIcon className="size-4" /></button>
    </div>
  );
  const nextBtn = current && (
    <button onClick={doneNext} className="h-11 px-4 rounded-full bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95">
      <CheckIcon className="size-4" weight="bold" /> {t.panel.done} <ArrowRightIcon className="size-4" />
    </button>
  );

  return (
    <>
      {/* wide screens: a sticky column beside the blocks */}
      <aside className="hidden xl:block">
        <div className="sticky top-6 space-y-4">
          <div className="p-5 rounded-3xl bg-card border border-border space-y-4">
            {current ? (
              <>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t.panel.now}</p>
                  <a href={`#${current.id}`} className="font-semibold text-lg leading-snug hover:underline">{current.title}</a>
                  <p className="text-sm text-muted-foreground">{t.day.min(current.minutes)}</p>
                </div>
                {timer}
                {finished && <p className="text-sm text-emerald-600 dark:text-emerald-400">{t.panel.timeUp}</p>}
                {nextBtn}
              </>
            ) : (
              <p className="font-semibold">{t.panel.complete}</p>
            )}
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border">
            <div className="flex items-baseline justify-between text-xs text-muted-foreground mb-3">
              <span className="font-semibold uppercase tracking-wider">{t.panel.session}</span>
              <span className="tabular-nums">{doneMin}/{t.day.min(total)}</span>
            </div>
            <ol className="space-y-1">
              {blocks.map((b) => {
                const isDone = done.has(b.id), isNow = current?.id === b.id;
                return (
                  <li key={b.id}>
                    <a href={`#${b.id}`} className={`flex items-center gap-2 px-2 py-1.5 rounded-xl text-sm ${isNow ? "bg-muted font-semibold" : "hover:bg-muted"}`}>
                      <span className={`size-4 rounded-full grid place-items-center shrink-0 ${isDone ? "bg-emerald-500 text-white" : isNow ? "border-2 border-primary" : "border border-border"}`}>
                        {isDone && <CheckIcon className="size-2.5" weight="bold" />}
                      </span>
                      <span className={`flex-1 truncate ${isDone ? "text-muted-foreground line-through" : ""}`}>{b.title}</span>
                      <span className="tabular-nums text-xs text-muted-foreground">{b.minutes}′</span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border space-y-3 text-sm">
            <p><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">{t.panel.goal}</span>{goal}</p>
            {yesterday && <p><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">{t.panel.yesterday}</span>{yesterday}</p>}
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">{t.panel.drone}</span>
              <div className="flex items-center gap-2">
                <select value={note} onChange={(e) => setNote(Number(e.target.value))} aria-label={t.panel.droneNote} className="h-9 px-2 rounded-xl bg-background border border-border">
                  {NOTES.map((n, i) => <option key={n} value={i}>{n}</option>)}
                </select>
                <button onClick={() => { audio(); setDroneOn((d) => !d); }} aria-pressed={droneOn} className={`h-9 px-3 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 ${droneOn ? "bg-primary text-primary-foreground" : "border border-border"}`}>
                  {droneOn ? <SpeakerHighIcon className="size-4" /> : <SpeakerSlashIcon className="size-4" />} {droneOn ? t.panel.on : t.panel.off}
                </button>
              </div>
            </div>
            <a href="/metronome" className="inline-block text-sm font-semibold text-primary">{t.panel.metronome}</a>
          </div>
        </div>
      </aside>

      {/* smaller screens: a compact bar along the bottom */}
      {current && (
        <div className="xl:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:pl-[calc(17rem+1rem)]">
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <a href={`#${current.id}`} className="flex-1 min-w-0">
              <span className="block text-xs text-muted-foreground">{t.panel.nowMin(current.minutes)}</span>
              <span className="block font-semibold truncate">{current.title}</span>
            </a>
            {timer}
            {nextBtn}
          </div>
        </div>
      )}
    </>
  );
}
