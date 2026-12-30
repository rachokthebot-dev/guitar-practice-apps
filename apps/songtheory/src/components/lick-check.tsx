"use client";

// "Check my playing": the lick to a click, heard through the microphone.

import { useEffect, useRef, useState } from "react";
import { CircleNotchIcon, MicrophoneIcon, StopIcon } from "@phosphor-icons/react";
import { heardEnough, TakeCard } from "@music-apps/shared/take-card";
import { isClean, type TakeResult } from "@music-apps/shared/timing";
import { useTake } from "@music-apps/shared/use-take";
import { type Lesson, type Lick, lickTempo } from "@/lib/lesson";
import type { LickTake } from "@/lib/store";
import { takePlan } from "@/lib/take";
import { midiOf, nameOf } from "@/lib/theory";

const SPEEDS = [0.5, 0.75, 1];

export function LickCheck({ slug, lesson, lick, index, takes, onTake, onStep, onStart }: {
  slug: string; lesson: Lesson; lick: Lick; index: number; takes: LickTake[]; onTake: (t: LickTake) => void; onStep: (step: number) => void; onStart: () => void;
}) {
  const [speed, setSpeed] = useState(0.5);
  const [result, setResult] = useState<TakeResult | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const bpm = Math.round(lickTempo(lesson, lick) * speed);
  const best = Math.max(0, ...takes.filter((t) => t.lick === index && isClean(t)).map((t) => t.speed));

  const take = useTake(async (r) => {
    setResult(r);
    if (!heardEnough(r)) return;
    const { asked, played, onTime, wrong, meanMs, spreadMs } = r;
    try {
      const res = await fetch(`/songtheory/api/lessons/${slug}/takes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lick: index, speed, asked, played, onTime, wrong, meanMs, spreadMs }) });
      if (!res.ok) throw new Error();
      onTake(await res.json());
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  });
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  useEffect(() => {
    if (take.state === "playing") step.current(take.at);
  }, [take.state, take.at]);

  const busy = take.state === "asking" || take.state === "counting" || take.state === "playing" || take.state === "listening";
  const faster = SPEEDS[SPEEDS.indexOf(speed) + 1];
  const begin = (s = speed) => {
    onStart();
    setResult(null);
    setSpeed(s);
    step.current(0);
    void take.start(takePlan(lick, Math.round(lickTempo(lesson, lick) * s), lesson.timeSig));
  };
  const btn = "h-12 px-5 rounded-2xl font-semibold flex items-center gap-2 active:scale-95 transition-transform";

  return (
    <div className="rounded-2xl p-5 bg-card border border-border space-y-4" aria-live="polite">
      <div>
        <h3 className="text-lg font-semibold">Check my playing</h3>
        <p className="text-base text-muted-foreground">
          {take.state === "asking" ? "Allow the microphone." : take.state === "counting" ? `Get ready: ${take.at}` : take.state === "playing" ? "Listening. Play along with the click." : take.state === "listening" ? "Checking your timing." :
            take.state === "denied" ? "The microphone is blocked. Allow it for this page in your browser's settings." : take.state === "unsupported" ? "This page can't use the microphone here. Open it over https (port 8443 at home)." :
            best === 1 ? "You've played this one clean at full speed." : best ? `Clean so far at ${best * 100}%.` : "Play the lick to a click. Keep the sound on, near the microphone."}
        </p>
      </div>
      {result && !busy && <TakeCard r={result} names={lick.steps.map((s) => (s.n.length === 1 ? nameOf(midiOf(s.n[0])) : "chord"))} />}
      {saveFailed && !busy && <p className="text-sm text-destructive">This take couldn&apos;t be saved.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {busy ? (
          <button className={`${btn} bg-muted`} onClick={take.cancel}>
            {take.state === "listening" ? <CircleNotchIcon className="size-5 animate-spin" /> : <StopIcon className="size-5" weight="fill" />} Stop
          </button>
        ) : (
          <>
            <button className={`${btn} bg-foreground text-background`} onClick={() => begin()}>
              <MicrophoneIcon className="size-5" weight="fill" /> {result ? "Again" : "Start"} · {bpm} bpm
            </button>
            {result && isClean(result) && faster && <button className={`${btn} bg-sunset text-[#1d1208]`} onClick={() => begin(faster)}>Clean. Try {faster * 100}%</button>}
            <div className="flex rounded-full bg-muted p-0.5">
              {SPEEDS.map((s) => (
                <button key={s} onClick={() => setSpeed(s)} aria-pressed={speed === s} className={`h-10 min-w-11 px-2 rounded-full text-sm font-semibold ${speed === s ? "bg-foreground text-background" : "text-muted-foreground"}`}>{s * 100}%</button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
