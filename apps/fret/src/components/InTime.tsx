"use client";

// Play a pattern along to a click; see how early or late every note was and
// whether it was the right one. The next tempo follows from the result.

import { useEffect, useMemo, useState } from "react";
import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { CircleNotchIcon, MinusIcon, PlayIcon, PlusIcon, StopIcon } from "@phosphor-icons/react";
import { Fretboard, type Marker } from "./Fretboard";
import { midiAt, PC_NAMES, mod12 } from "@/lib/fretboard";
import { FEELS, MAX_BPM, MIN_BPM, nextBpm, PATTERNS } from "@/lib/patterns";
import { heardEnough, TakeCard } from "@music-apps/shared/take-card";
import { isClean, TIGHT_MS, type TakeResult } from "@music-apps/shared/timing";
import { useTake } from "@music-apps/shared/use-take";

interface Saved { id: string; pattern: string; bpm: number; per: number; notes: number; played: number; onTime: number; wrong: number; meanMs: number; spreadMs: number }
interface Setup { pattern: string; per: number; bpm: number; bars: number }
const DEFAULT: Setup = { pattern: "one", per: 1, bpm: 70, bars: 4 };
const KEY = "fret-in-time";

export function InTime() {
  const [setup, setSetup] = useState(DEFAULT);
  const [last, setLast] = useState<{ r: TakeResult; s: Setup } | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    try {
      const s = { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
      if (PATTERNS.some((p) => p.id === s.pattern)) setSetup(s);
    } catch {}
    fetch("/fret/api/timing").then((r) => (r.ok ? r.json() : [])).then(setSaved).catch(() => {});
  }, []);
  const change = (c: Partial<Setup>) => {
    const s = { ...setup, ...c };
    setSetup(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  };

  const pattern = PATTERNS.find((p) => p.id === setup.pattern)!;
  const count = setup.bars * 4 * setup.per;
  const seq = useMemo(() => (pattern.notes ? Array.from({ length: count }, (_, i) => pattern.notes![i % pattern.notes!.length]) : null), [pattern, count]);

  const take = useTake(async (r) => {
    const s = setup;
    setLast({ r, s });
    if (!heardEnough(r)) return; // nothing worth keeping
    const row = { pattern: s.pattern, bpm: s.bpm, per: s.per, notes: r.asked, played: r.played, onTime: r.onTime, wrong: r.wrong, meanMs: r.meanMs, spreadMs: r.spreadMs, absolute: r.absolute };
    try {
      const res = await fetch("/fret/api/timing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row) });
      if (!res.ok) throw new Error();
      const t = await res.json();
      setSaved((v) => [t, ...v]);
      setSaveFailed(false);
    } catch { setSaveFailed(true); }
  });
  const begin = (bpm = setup.bpm) => {
    change({ bpm });
    setLast(null);
    void take.start({ bpm, length: setup.bars * 4, notes: Array.from({ length: count }, (_, i) => ({ beat: i / setup.per, midi: seq ? midiAt(seq[i]) : null })) });
  };

  const busy = take.state === "asking" || take.state === "counting" || take.state === "playing" || take.state === "listening";
  const mine = saved.filter((t) => t.pattern === setup.pattern && t.per === setup.per);
  const best = Math.max(0, ...mine.filter((t) => isClean({ ...t, asked: t.notes })).map((t) => t.bpm));

  const markers: Marker[] = [];
  if (seq) {
    if (take.state === "playing" || take.state === "counting") {
      const i = take.state === "playing" ? take.at : 0, now = seq[i], next = seq[i + 1];
      if (next) markers.push({ pos: next, label: String(next.fret), tone: "hint" });
      markers.push({ pos: now, label: String(now.fret), tone: "root", pc: mod12(midiAt(now)) });
    } else for (const pos of pattern.notes!.slice(0, pattern.notes!.length / 2 + 1)) markers.push({ pos, label: String(pos.fret), tone: "note" });
  }

  return (
    <div className="min-h-dvh pb-32">
      <header className="flex items-center gap-1 px-4 py-3">
        <SidebarMenuButton />
        <h1 className="text-xl font-semibold tracking-tight">In time</h1>
      </header>
      <main className="mx-auto max-w-3xl px-4 space-y-5">
        {busy ? (
          <section className="sheet rounded-3xl p-6 text-center">
            {take.state === "counting" || take.state === "asking" ? (
              <>
                <p className="text-base text-muted-foreground">{take.state === "asking" ? "Allow the microphone" : "Get ready"}</p>
                <p className="text-7xl font-bold tabular-nums mt-1">{take.state === "asking" ? "…" : take.at}</p>
              </>
            ) : take.state === "playing" ? (
              <>
                <p className="text-base text-muted-foreground">Bar {Math.floor(take.at / (4 * setup.per)) + 1} of {setup.bars}</p>
                <div className="flex justify-center gap-3 mt-5 mb-3">
                  {[0, 1, 2, 3].map((b) => (
                    <span key={b} className={`size-8 rounded-full ${Math.floor(take.at / setup.per) % 4 === b ? "bg-primary" : "bg-muted"}`} />
                  ))}
                </div>
              </>
            ) : (
              <p className="text-lg font-semibold flex items-center justify-center gap-2 py-6"><CircleNotchIcon className="size-5 animate-spin" /> Checking your timing</p>
            )}
          </section>
        ) : last ? (
          <Result r={last.r} bpm={last.s.bpm} per={last.s.per} names={seq && last.s.pattern === setup.pattern ? seq.map((p) => PC_NAMES[mod12(midiAt(p))]) : null} onAgain={begin} saveFailed={saveFailed} />
        ) : null}

        {(take.state === "denied" || take.state === "unsupported") && (
          <p className="sheet rounded-2xl p-4 text-base">
            {take.state === "denied" ? "The microphone is blocked. Allow it for this page in your browser's settings, then start again." : "This page can't use the microphone here. Open it over https (port 8443 at home)."}
          </p>
        )}

        {seq && <div className="sheet rounded-3xl p-4"><Fretboard maxFret={12} markers={markers} ariaLabel={`${pattern.label} on the neck`} /></div>}

        {!busy && (
          <section className="space-y-5">
            <Group label="Pattern" hint={pattern.hint}>
              {PATTERNS.map((p) => <button key={p.id} className="chip" aria-pressed={p.id === setup.pattern} onClick={() => { setLast(null); change({ pattern: p.id }); }}>{p.label}</button>)}
            </Group>
            <Group label="Notes">
              {FEELS.map((f) => <button key={f.per} className="chip" aria-pressed={f.per === setup.per} onClick={() => { setLast(null); change({ per: f.per }); }}>{f.label}</button>)}
            </Group>
            <Group label="Length">
              {[4, 8, 16].map((b) => <button key={b} className="chip" aria-pressed={b === setup.bars} onClick={() => { setLast(null); change({ bars: b }); }}>{b} bars</button>)}
            </Group>
            {mine.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-muted-foreground mb-2">{best ? `Fastest clean take: ${best} bpm` : "No clean take yet"}</h2>
                <ul className="sheet rounded-2xl divide-y divide-border">
                  {mine.slice(0, 5).map((t) => (
                    <li key={t.id} className="flex items-center gap-3 px-4 py-3 text-base tabular-nums">
                      <span className="w-20 font-semibold">{t.bpm} bpm</span>
                      <span className="flex-1">{Math.round((100 * t.onTime) / t.notes)}% on time</span>
                      <span className="text-muted-foreground">±{t.spreadMs} ms</span>
                      {isClean({ ...t, asked: t.notes }) && <span className="text-sm font-semibold text-(--ok)">Clean</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-sm text-muted-foreground">Play out loud near the microphone, and let the click come from the speaker: hearing both is how the delay of your device is measured. A clean take has 9 of 10 notes within {TIGHT_MS} ms.</p>
          </section>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),12px)] lg:pl-(--sidebar-width,0px)">
        <div className="flex items-center gap-2 rounded-full bg-card/85 backdrop-blur-xl border border-border shadow-2xl p-2">
          {busy ? (
            <button className="press h-12 px-6 rounded-full bg-muted font-semibold flex items-center gap-2" onClick={take.cancel}><StopIcon weight="fill" className="size-5" /> Stop</button>
          ) : (
            <>
              <button className="press size-12 rounded-full bg-muted grid place-items-center" aria-label="Slower" onClick={() => change({ bpm: Math.max(MIN_BPM, setup.bpm - 5) })}><MinusIcon className="size-5" /></button>
              <span className="w-20 text-center leading-tight"><b className="block text-xl tabular-nums">{setup.bpm}</b><span className="text-xs text-muted-foreground">bpm</span></span>
              <button className="press size-12 rounded-full bg-muted grid place-items-center" aria-label="Faster" onClick={() => change({ bpm: Math.min(MAX_BPM, setup.bpm + 5) })}><PlusIcon className="size-5" /></button>
              <button className="press h-12 px-6 rounded-full bg-primary text-primary-foreground font-semibold flex items-center gap-2" onClick={() => begin()}><PlayIcon weight="fill" className="size-5" /> Start</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-muted-foreground mb-2">{label}{hint ? <span className="font-normal"> · {hint}</span> : null}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Result({ r, bpm, per, names, onAgain, saveFailed }: { r: TakeResult; bpm: number; per: number; names: string[] | null; onAgain: (bpm: number) => void; saveFailed: boolean }) {
  const next = heardEnough(r) ? nextBpm(bpm, r) : bpm;
  return (
    <section className="sheet rounded-3xl p-5 space-y-4" aria-live="polite">
      <TakeCard r={r} names={names} barEvery={4 * per} />
      {saveFailed && <p className="text-sm text-(--miss)">This take couldn&apos;t be saved.</p>}
      <button className="press h-12 px-5 rounded-2xl bg-primary text-primary-foreground font-semibold" onClick={() => onAgain(next)}>
        {next > bpm ? `Clean. Try ${next} bpm` : next < bpm ? `Try ${next} bpm` : `Again at ${next} bpm`}
      </button>
    </section>
  );
}
