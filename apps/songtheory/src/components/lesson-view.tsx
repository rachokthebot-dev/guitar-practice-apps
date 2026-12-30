"use client";

// A lesson, as a page in parts you scroll through:
//   Overview → Map → one part per lick → Recap.
// Inside a lick part the neck stays pinned while the paragraphs scroll past;
// each paragraph moves the neck to the step it talks about. One floating bar
// plays whichever lick is on screen.

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowSquareOutIcon,
  CaretLeftIcon,
  CaretRightIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "@phosphor-icons/react";
import { AppSwitcher } from "@music-apps/shared/app-switcher";
import { type Lesson, type Lick, chordAt, lickFacts, paragraphs } from "@/lib/lesson";
import { type LessonCard, songKey } from "@/lib/library";
import type { LickTake, Meta } from "@/lib/store";
import { type LickSync, type Sync, syncFits } from "@/lib/sync-types";
import { CAGED, SCALE_LABEL, SHAPE_COLOR, type ScaleId, bestShape, parseChord, parseKey, shapeInstances } from "@/lib/theory";
import { type Layers, Neck } from "./neck";
import { LickCheck } from "./lick-check";
import { TabStrip } from "./tab-strip";
import { usePlayer } from "./use-player";

export function LessonView({ lesson, meta, parts = [] }: { lesson: Lesson; meta: Meta; parts?: LessonCard[] }) {
  const N = lesson.licks.length;
  const [steps, setSteps] = useState<number[]>(() => lesson.licks.map(() => 0));
  const [part, setPart] = useState("overview");
  const [layers, setLayers] = useState<Layers>({ shape: true, scale: "off", ladder: false, labels: "deg" });
  const [full, setFull] = useState(false);
  const [tray, setTray] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const activeLick = part.startsWith("lick-") ? Number(part.slice(5)) : -1;
  // The lick the floating bar controls: the one on screen, or the last one seen.
  const [lastLick, setLastLick] = useState(0);

  const setStep = useCallback((l: number, s: number) => setSteps((cur) => (cur[l] === s ? cur : cur.map((x, i) => (i === l ? s : x)))), []);
  const { sync, retry, nudge } = useSync(meta.slug, !!lesson.shreddy);
  const synced = sync?.status === "ready" && syncFits(sync, lesson.licks) ? sync : null;
  const [tabSound, setTabSound] = useState(false);
  const [takes, setTakes] = useState<LickTake[]>([]);
  useEffect(() => {
    fetch(`/songtheory/api/lessons/${meta.slug}/takes`).then((r) => (r.ok ? r.json() : [])).then(setTakes).catch(() => {});
  }, [meta.slug]);
  /** Which text the licks show: theory, or how to play it. */
  const [playIt, setPlayItRaw] = useState(false);
  // The licks above change height too, so keep the current one where it is on screen.
  const keep = useRef<{ id: string; top: number } | null>(null);
  const setPlayIt = (v: boolean, id: string) => {
    keep.current = { id, top: document.getElementById(id)!.getBoundingClientRect().top };
    setPlayItRaw(v);
  };
  useLayoutEffect(() => {
    if (keep.current) window.scrollBy({ top: document.getElementById(keep.current.id)!.getBoundingClientRect().top - keep.current.top, behavior: "instant" });
    keep.current = null;
  }, [playIt]);
  const record = useMemo(
    () => (synced && !tabSound ? { src: `/shreddy/api/media/${synced.audio}`, sync: synced.licks[lastLick] } : null),
    [synced, tabSound, lastLick],
  );
  const player = usePlayer({ lesson, lick: lastLick, speed, loop, record, onStep: setStep });
  const playingRef = useRef(false);
  useEffect(() => {
    playingRef.current = player.playing;
  }, [player.playing]);

  // Which part is on screen: the one crossing the middle of the viewport.
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-part]")];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = e.target.getAttribute("data-part")!;
          setPart(id);
          if (id.startsWith("lick-")) setLastLick(Number(id.slice(5)));
        }),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Scroll-driven steps: a paragraph with a step moves its neck when it reaches the reading line.
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-para-step]")];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting || playingRef.current) return;
          setStep(Number(e.target.getAttribute("data-lick")), Number(e.target.getAttribute("data-para-step")));
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [setStep, playIt]);

  // Arrow keys step through the lick on screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeLick < 0 || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      player.stop();
      const max = lesson.licks[activeLick].steps.length - 1;
      setStep(activeLick, Math.min(max, Math.max(0, steps[activeLick] + (e.key === "ArrowRight" ? 1 : -1))));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeLick, steps, lesson, player, setStep]);

  const shreddyHref = lesson.shreddy ? `/shreddy/songs/${lesson.shreddy.songId}?section=${lesson.shreddy.sectionId}` : null;
  const chapters = [
    { id: "overview", label: "Overview" },
    { id: "map", label: "Map" },
    ...lesson.licks.map((l, i) => ({ id: `lick-${i}`, label: `${i + 1}. ${l.short}` })),
    { id: "recap", label: "Recap" },
  ];

  return (
    <div className="min-h-svh">
      {/* Top bar: back, chapters, layers, Shreddy */}
      <header className="sticky top-0 z-40 h-14 bg-background/85 backdrop-blur-xl border-b border-border flex items-center gap-2 px-2 sm:px-4">
        <Link href={`/s/${songKey(meta)}`} className="size-11 shrink-0 grid place-items-center rounded-xl text-muted-foreground hover:text-foreground active:scale-95" aria-label={`All parts of ${meta.songTitle}`}>
          <CaretLeftIcon className="size-5" />
        </Link>
        <Chapters chapters={chapters} active={part} />
        <button
          onClick={() => setTray(true)}
          className="h-11 shrink-0 px-3 rounded-xl flex items-center gap-2 text-sm font-semibold text-foreground hover:bg-muted active:scale-95"
        >
          <SlidersHorizontalIcon className="size-5" />
          <span className="hidden md:inline">Layers</span>
        </button>
        {shreddyHref && (
          <a href={shreddyHref} className="h-11 shrink-0 px-3 rounded-xl hidden sm:flex items-center gap-2 text-sm font-semibold text-foreground hover:bg-muted active:scale-95">
            <ArrowSquareOutIcon className="size-5" />
            <span className="hidden lg:inline">Shreddy</span>
          </a>
        )}
        <AppSwitcher currentAppId="songtheory" />
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pb-40">
        <Overview lesson={lesson} shreddyHref={shreddyHref} meta={meta} parts={parts} />
        <NeckMap lesson={lesson} />
        {lesson.licks.map((l, i) => (
          <LickPart
            key={i}
            index={i}
            total={N}
            lick={l}
            lesson={lesson}
            step={steps[i]}
            layers={layers}
            full={full}
            unsure={!!synced && !synced.licks[i].ok}
            playIt={playIt}
            check={<LickCheck slug={meta.slug} lesson={lesson} lick={l} index={i} takes={takes} onTake={(t) => setTakes((v) => [...v, t])} onStep={(s) => setStep(i, s)} onStart={player.stop} />}
            setPlayIt={(v) => setPlayIt(v, `lick-${i}`)}
            onPick={(s) => {
              player.stop();
              setStep(i, s);
            }}
          />
        ))}
        <Recap lesson={lesson} meta={meta} />
      </main>

      <Island
        visible={activeLick >= 0}
        lick={lesson.licks[lastLick]}
        index={lastLick}
        step={steps[lastLick]}
        playing={player.playing}
        speed={speed}
        loop={loop}
        onPlay={() => (player.playing ? player.stop() : player.play(steps[lastLick]))}
        onPrev={() => {
          player.stop();
          setStep(lastLick, Math.max(0, steps[lastLick] - 1));
        }}
        onNext={() => {
          player.stop();
          setStep(lastLick, Math.min(lesson.licks[lastLick].steps.length - 1, steps[lastLick] + 1));
        }}
        onSpeed={setSpeed}
        onLoop={() => setLoop((x) => !x)}
        record={synced ? !tabSound : null}
        onSource={(r) => setTabSound(!r)}
      />

      <LayersTray open={tray} onClose={() => setTray(false)} layers={layers} setLayers={setLayers} full={full} setFull={setFull} minor={parseKey(lesson.key).minor}>
        {lesson.shreddy && (
          <RecordingRow sync={sync} lick={synced?.licks[lastLick]} name={`${lastLick + 1}. ${lesson.licks[lastLick].short}`} onNudge={(d) => { player.stop(); nudge(lastLick, d); }} onRetry={() => { player.stop(); retry(); }} />
        )}
      </LayersTray>
    </div>
  );
}

/** The lesson's timing on the recording; polls while it is being worked out. */
function useSync(slug: string, linked: boolean) {
  const [sync, setSync] = useState<Sync | null>(null);
  const url = `/songtheory/api/lessons/${slug}/sync`;
  const working = sync?.status === "working";
  useEffect(() => {
    if (!linked) return;
    let on = true;
    const load = () => fetch(url).then((r) => r.json()).then((s) => on && setSync(s)).catch(() => {});
    void load();
    const t = working ? setInterval(load, 3000) : undefined;
    return () => {
      on = false;
      clearInterval(t);
    };
  }, [url, linked, working]);
  const retry = async () => {
    const r = await fetch(url, { method: "POST" });
    if (r.ok) setSync({ status: "working" });
  };
  const nudge = async (lick: number, by: number) => {
    if (sync?.status !== "ready") return;
    const r = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lick, nudge: sync.licks[lick].nudge + by }) });
    if (r.ok) setSync(await r.json());
  };
  return { sync, retry, nudge };
}

function RecordingRow({ sync, lick, name, onNudge, onRetry }: { sync: Sync | null; lick?: LickSync; name: string; onNudge: (d: number) => void; onRetry: () => void }) {
  const btn = "h-11 px-4 rounded-xl bg-muted text-sm font-semibold active:scale-95";
  return (
    <Row label="Recording" hint={lick ? `Shift ${name} if the notes light up early or late` : undefined}>
      {lick ? (
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => onNudge(-0.02)}>Earlier</button>
          <span className="w-16 text-center text-sm font-semibold tabular-nums">{Math.round(lick.nudge * 1000)} ms</span>
          <button className={btn} onClick={() => onNudge(0.02)}>Later</button>
        </div>
      ) : sync?.status === "working" ? (
        <p className="text-base">Lining the tab up with the recording…</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {sync?.status === "failed" && <p className="text-base">{sync.message}</p>}
          <button className={btn} onClick={onRetry}>Line up with the recording</button>
        </div>
      )}
    </Row>
  );
}

// ---------------------------------------------------------------- top bar

function Chapters({ chapters, active }: { chapters: { id: string; label: string }[]; active: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (el && box.current) box.current.scrollTo({ left: el.offsetLeft - box.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [active]);
  return (
    <div ref={box} className="flex-1 min-w-0 flex gap-1 overflow-x-auto no-scrollbar">
      {chapters.map((c) => (
        <a
          key={c.id}
          href={`#${c.id}`}
          data-chip={c.id}
          className={`shrink-0 h-9 px-3 rounded-full grid place-items-center text-sm font-semibold transition-colors ${
            active === c.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {c.label}
        </a>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- overview

function Overview({ lesson, shreddyHref, meta, parts }: { lesson: Lesson; shreddyHref: string | null; meta: Meta; parts: LessonCard[] }) {
  const first = Math.min(...lesson.licks.map((l) => l.bars[0]));
  const last = Math.max(...lesson.licks.map((l) => l.bars[1]));
  const span = last - first + 1;
  const key = parseKey(lesson.key);
  // First row whose last lick ends before this one starts.
  const rows: number[] = [];
  const rowOf = lesson.licks.map((l) => {
    let r = rows.findIndex((end) => end < l.bars[0]);
    if (r < 0) r = rows.push(0) - 1;
    rows[r] = l.bars[1];
    return r;
  });
  return (
    <section id="overview" data-part="overview" className="pt-10 pb-14 min-h-[70svh]">
      <p className="text-sm font-semibold text-muted-foreground">
        {lesson.artist}
        {lesson.shreddy ? ` · ${lesson.shreddy.sectionName} in Shreddy` : ""}
      </p>
      <h1 className="text-xl font-semibold tracking-tight mt-1">{lesson.song}</h1>
      {lesson.part && <p className="text-base text-muted-foreground mt-1">{lesson.part}</p>}
      {parts.length > 1 && (
        <nav className="flex flex-wrap items-center gap-1.5 mt-4" aria-label="Parts of this song">
          <span className="text-sm font-semibold text-muted-foreground mr-1">Parts</span>
          {parts.map((p) =>
            p.slug === meta.slug ? (
              <span key={p.slug} className="h-9 px-3 rounded-full bg-foreground text-background text-sm font-semibold grid place-items-center">
                {p.shreddy.sectionName}
              </span>
            ) : (
              <Link key={p.slug} href={`/l/${p.slug}`} className="h-9 px-3 rounded-full bg-muted text-sm font-semibold grid place-items-center hover:bg-accent active:scale-95">
                {p.shreddy.sectionName}
              </Link>
            ),
          )}
        </nav>
      )}
      <p className="text-2xl sm:text-3xl leading-snug font-semibold text-sunset-ink mt-6 max-w-3xl text-balance">{lesson.bigIdea}</p>

      <dl className="flex flex-wrap gap-2 mt-6">
        {[
          ["Key", `${lesson.key.replace("m", "")} ${key.minor ? "minor" : "major"}`],
          ["Tempo", `${lesson.tempo} bpm`],
          ["Bars", `${first}–${last}`],
          ["Licks", String(lesson.licks.length)],
        ].map(([k, v]) => (
          <div key={k} className="px-4 py-2 rounded-2xl bg-card border border-border">
            <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
            <dd className="text-base font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      {/* The part as a strip of licks, in bar order. */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">This part, lick by lick</h2>
        {/* Licks that share a bar can't sit side by side: drop each overlapping one to the next row. */}
        <div className="relative rounded-2xl bg-card border border-border overflow-hidden" style={{ height: 16 + rows.length * 52 }}>
          {lesson.licks.map((l, i) => (
            <a
              key={i}
              href={`#lick-${i}`}
              className="absolute h-12 rounded-xl bg-sunset/20 hover:bg-sunset/35 border border-sunset/50 px-2 flex flex-col justify-center overflow-hidden active:scale-[0.98] transition-colors"
              style={{
                top: 8 + rowOf[i] * 52,
                left: `calc(${((l.bars[0] - first) / span) * 100}% + 3px)`,
                width: `calc(${((l.bars[1] - l.bars[0] + 1) / span) * 100}% - 6px)`,
              }}
            >
              <span className="text-sm font-bold truncate">{i + 1}</span>
              <span className="text-xs text-muted-foreground truncate">{l.short}</span>
            </a>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
          <span>bar {first}</span>
          <span>bar {last}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mt-8">
        <a href="#lick-0" className="h-12 px-5 rounded-2xl bg-foreground text-background font-semibold grid place-items-center active:scale-95">
          Start with lick 1
        </a>
        {shreddyHref && (
          <a href={shreddyHref} className="h-12 px-5 rounded-2xl border border-border bg-card font-semibold flex items-center gap-2 active:scale-95">
            <ArrowSquareOutIcon className="size-5" /> Loop it in Shreddy
          </a>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- map

function NeckMap({ lesson }: { lesson: Lesson }) {
  const MAXF = 20;
  const key = parseKey(lesson.key);
  const ladder = shapeInstances(key.tonic, key.minor).filter((t) => t.hi <= MAXF);
  const pct = (f: number) => `${(f / (MAXF + 1)) * 100}%`;
  return (
    <section id="map" data-part="map" className="py-14 border-t border-border">
      <h2 className="text-3xl font-bold tracking-tight">Where it sits on the neck</h2>
      <p className="text-base text-muted-foreground mt-2 max-w-2xl">
        Each row is one lick, drawn over the frets it uses. The coloured strip is the {lesson.key.replace("m", "")} {key.minor ? "minor" : "major"}{" "}chord&apos;s five
        CAGED shapes: the ladder every lick hangs on.
      </p>
      <div className="mt-6 rounded-2xl bg-card border border-border p-4 sm:p-6">
        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)] gap-x-3 gap-y-2 items-center">
          <span className="text-sm font-semibold text-muted-foreground">Key ladder</span>
          {/* Neighbouring shapes share a fret, so alternate rows like rungs. */}
          <div className="relative h-14">
            {ladder.map((t, i) => (
              <div
                key={i}
                className="absolute h-7 rounded-lg grid place-items-center text-sm font-bold text-[#111]"
                style={{ top: i % 2 ? 28 : 0, left: pct(t.lo), width: `calc(${pct(t.hi - t.lo + 1)} - 2px)`, background: SHAPE_COLOR[t.letter], opacity: 0.9 }}
              >
                {t.letter}
              </div>
            ))}
          </div>
          {lesson.licks.map((l, i) => {
            const [lo, hi] = usedFrets(l);
            return (
              <a key={i} href={`#lick-${i}`} className="contents group">
                <span className="text-sm font-semibold truncate group-hover:text-sunset-ink">
                  {i + 1}. {l.short}
                </span>
                <div className="relative h-9 rounded-lg bg-muted/50">
                  <div className="absolute inset-y-1 rounded-md bg-sunset/80 group-hover:bg-sunset" style={{ left: pct(lo), width: `calc(${pct(hi - lo + 1)} - 2px)` }} />
                  <span className="absolute inset-y-0 grid place-items-center text-xs font-semibold text-muted-foreground" style={{ left: `calc(${pct(hi + 1)} + 6px)` }}>
                    {lo === hi ? lo : `${lo}–${hi}`}
                  </span>
                </div>
              </a>
            );
          })}
          <span />
          <div className="relative h-5 text-xs text-muted-foreground">
            {[0, 3, 5, 7, 9, 12, 15, 17, 19].map((f) => (
              <span key={f} className="absolute -translate-x-1/2" style={{ left: `${((f + 0.5) / (MAXF + 1)) * 100}%` }}>
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Fretted span of a lick (open strings don't move the hand). */
function usedFrets(l: Lick): [number, number] {
  const fs = l.steps.flatMap((s) => s.n.map((n) => n[1])).filter((f) => f > 0);
  return fs.length ? [Math.min(...fs), Math.max(...fs)] : [0, 0];
}

// ---------------------------------------------------------------- lick

function LickPart({
  index,
  total,
  lick,
  lesson,
  step,
  layers,
  full,
  unsure,
  playIt,
  check,
  setPlayIt,
  onPick,
}: {
  index: number;
  total: number;
  lick: Lick;
  lesson: Lesson;
  step: number;
  layers: Layers;
  full: boolean;
  unsure: boolean;
  playIt: boolean;
  /** The microphone check, shown with the playing advice. */
  check: React.ReactNode;
  setPlayIt: (p: boolean) => void;
  onPick: (s: number) => void;
}) {
  const text = playIt ? (lick.play ?? []) : paragraphs(lick);
  const facts = useMemo(() => lickFacts(lick, lesson.timeSig), [lick, lesson.timeSig]);
  const f = facts[step];
  const S = lick.steps[step];
  return (
    <section id={`lick-${index}`} data-part={`lick-${index}`} className="py-14 border-t border-border">
      <p className="text-sm font-semibold text-muted-foreground">
        Lick {index + 1} of {total} · {lick.where}
        {unsure && " · timing on the recording may be off here"}
      </p>
      <h2 className="text-3xl font-bold tracking-tight mt-1">{lick.title}</h2>
      <p className="text-2xl leading-snug font-semibold text-sunset-ink mt-3 max-w-3xl text-balance">{lick.hook}</p>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-8 lg:items-start">
        {/* Stage: pinned under the top bar while the text scrolls. */}
        <div className="sticky top-14 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:top-[4.5rem] bg-background pt-2 pb-3 space-y-2">
          <Progression lick={lick} step={step} onPick={onPick} />
          <div className="rounded-2xl bg-[var(--board-edge)] px-1 pt-1 h-[160px] sm:h-[240px] lg:h-[280px]">
            <Neck lick={lick} step={step} layers={playIt && lick.fingers ? { ...layers, shape: false, labels: "finger" } : layers} full={full} onPick={onPick} />
          </div>
          <p className="text-sm sm:text-base min-h-6 px-1">
            <span className="font-semibold">{f.notes}</span>
            <span className="text-muted-foreground">
              {" "}
              · {f.interval === "single" ? "single note" : f.interval} · {f.degrees} in {f.key} · {f.vsChord.replace(/\*/g, "")} over {f.chord.split(" ")[0]} · {f.when}
              {S.c ? ` · ${S.c}` : ""}
            </span>
          </p>
          <TabStrip lick={lick} step={step} timeSig={lesson.timeSig} onPick={onPick} />
        </div>

        {/* Reading column */}
        <div className="mt-6 lg:mt-2 space-y-4">
          <Seg options={[["theory", "Theory"], ["play", "Play it"]]} value={playIt ? "play" : "theory"} onChange={(v) => setPlayIt(v === "play")} />
          {playIt && check}
          {text.map((p, pi) => (
            <div
              key={`${playIt}${pi}`}
              data-lick={index}
              {...(p.step !== undefined ? { "data-para-step": p.step } : {})}
              className={`rounded-2xl p-5 text-lg leading-relaxed transition-colors ${
                p.step !== undefined && p.step === step ? "bg-card border border-sunset/50" : "bg-card border border-border"
              }`}
            >
              {p.step !== undefined && (
                <button onClick={() => onPick(p.step!)} className="text-xs font-semibold text-sunset-ink mb-1 block">
                  Step {p.step + 1}
                </button>
              )}
              <p>{p.text}</p>
            </div>
          ))}
          <div hidden={playIt} className="rounded-2xl p-5 bg-sunset/10 border border-sunset/40 text-lg leading-relaxed">
            <p className="text-xs font-bold uppercase tracking-wide text-sunset-ink mb-1">Takeaway</p>
            <p dangerouslySetInnerHTML={{ __html: safeTip(lick.tip) }} />
          </div>
          <p className="text-sm text-muted-foreground px-1">{playIt ? (!lick.fingers ? "" : "Numbers on the neck are fretting fingers, 1 to 4. They are a suggestion; the tab doesn't print them.") : `Chords: ${lick.progSrc}.`}</p>
          <div className="h-[20svh]" aria-hidden />
        </div>
      </div>
    </section>
  );
}

/** Tips may carry <b>; anything else is escaped. */
function safeTip(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)b&gt;/g, "<$1b>");
}

function Progression({ lick, step, onPick }: { lick: Lick; step: number; onPick: (s: number) => void }) {
  const cur = chordAt(lick, step)[0];
  return (
    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
      {lick.prog.map(([i, chord, roman]) => {
        let col = "#888";
        try {
          const inst = bestShape(lick.steps[i].n, parseChord(chord));
          if (inst) col = SHAPE_COLOR[inst.letter];
        } catch {}
        const on = i === cur;
        return (
          <button
            key={i}
            onClick={() => onPick(i)}
            className={`shrink-0 h-11 min-w-12 px-3 rounded-xl border-2 flex flex-col items-center justify-center leading-none active:scale-95 transition-colors ${
              on ? "text-[#111] border-transparent" : "border-border bg-card text-foreground"
            }`}
            style={on ? { background: col } : undefined}
          >
            <span className="text-base font-bold">{chord}</span>
            <span className={`text-xs font-semibold ${on ? "" : "text-muted-foreground"}`}>{roman}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- recap

function Recap({ lesson, meta }: { lesson: Lesson; meta: Meta }) {
  return (
    <section id="recap" data-part="recap" className="py-14 border-t border-border">
      <h2 className="text-3xl font-bold tracking-tight">Five things to remember</h2>
      <ol className="mt-6 space-y-3 max-w-3xl">
        {lesson.rules.map((r, i) => (
          <li key={i} className="flex gap-4 rounded-2xl bg-card border border-border p-5">
            <span className="text-2xl font-bold text-sunset-ink tabular-nums">{i + 1}</span>
            <span className="text-lg leading-relaxed">{r}</span>
          </li>
        ))}
      </ol>

      {lesson.practice && (
        <>
          <h3 className="text-2xl font-bold tracking-tight mt-12">Practice plan</h3>
          <ol className="mt-4 space-y-2 max-w-3xl list-decimal pl-6 text-lg leading-relaxed">
            {lesson.practice.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </>
      )}

      <h3 className="text-2xl font-bold tracking-tight mt-12">The hooks</h3>
      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        {lesson.licks.map((l, i) => (
          <a key={i} href={`#lick-${i}`} className="rounded-2xl bg-card border border-border p-5 hover:border-sunset/60 active:scale-[0.99] transition-colors">
            <p className="text-sm font-semibold text-muted-foreground">
              {i + 1}. {l.short}
            </p>
            <p className="text-lg font-semibold mt-1">{l.hook}</p>
          </a>
        ))}
      </div>

      <details className="mt-12 rounded-2xl bg-card border border-border p-5 group">
        <summary className="cursor-pointer text-lg font-semibold">How this was made, and what might be off</summary>
        <div className="mt-4 space-y-4 text-base leading-relaxed">
          <p>
            Notes were read from {meta.inputs.length} tab screenshot{meta.inputs.length === 1 ? "" : "s"} by Claude, then every interval, degree and shape in the text was
            checked against the notes by code. Note names and shapes assume standard tuning.
          </p>
          <p>&quot;Record&quot; plays the song itself; code finds when each of the tab&apos;s notes sounds in it, and never changes the notes. &quot;Tab&quot; is a plucked-string synth at the written tempo ({lesson.tempo} bpm unless a lick says otherwise), so you hear exactly what was transcribed.</p>
          {lesson.notes.length > 0 && (
            <ul className="list-disc pl-5 space-y-1">
              {lesson.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
          {meta.warnings && meta.warnings.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              {meta.warnings.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {meta.inputs.map((f) => (
              <a key={f} href={`/songtheory/api/lessons/${meta.slug}/input/${f}`} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/songtheory/api/lessons/${meta.slug}/input/${f}`} alt={`Tab screenshot ${f}`} className="rounded-xl border border-border w-full" />
              </a>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}

// ---------------------------------------------------------------- island

function Island(p: {
  visible: boolean;
  lick: Lick;
  index: number;
  step: number;
  playing: boolean;
  speed: number;
  loop: boolean;
  onPlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSpeed: (s: number) => void;
  onLoop: () => void;
  /** true = the recording, false = the tab synth, null = only the synth is available. */
  record: boolean | null;
  onSource: (record: boolean) => void;
}) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),12px)] transition-all duration-500 ease-spring ${
        p.visible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-center gap-1 p-2 rounded-[2rem] bg-card/80 backdrop-blur-2xl backdrop-saturate-150 border border-foreground/10 shadow-2xl shadow-black/30 max-w-full overflow-x-auto no-scrollbar">
        <span className="hidden md:block text-sm font-semibold px-3 max-w-44 truncate">
          {p.index + 1}. {p.lick.short}
        </span>
        {/* On a phone the tab itself is the way to step: tap a note. */}
        <span className="hidden sm:contents">
          <IconBtn label="Previous step" onClick={p.onPrev}>
            <CaretLeftIcon className="size-5" />
          </IconBtn>
        </span>
        <button
          onClick={p.onPlay}
          aria-label={p.playing ? "Pause" : "Play"}
          className="h-12 min-w-12 sm:min-w-24 sm:px-5 shrink-0 rounded-full bg-sunset text-[#1d1208] font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {p.playing ? <PauseIcon className="size-5" weight="fill" /> : <PlayIcon className="size-5" weight="fill" />}
          <span className="hidden sm:inline">{p.playing ? "Pause" : "Play"}</span>
        </button>
        <span className="hidden sm:contents">
          <IconBtn label="Next step" onClick={p.onNext}>
            <CaretRightIcon className="size-5" />
          </IconBtn>
        </span>
        <IconBtn label="Loop this lick" onClick={p.onLoop} on={p.loop}>
          <RepeatIcon className="size-5" />
        </IconBtn>
        {p.record !== null && (
          <div className="flex rounded-full bg-muted p-0.5">
            {[true, false].map((r) => (
              <button
                key={String(r)}
                onClick={() => p.onSource(r)}
                aria-pressed={p.record === r}
                className={`h-10 min-w-11 px-2 sm:px-3 rounded-full text-sm font-semibold transition-colors ${p.record === r ? "bg-foreground text-background" : "text-muted-foreground"}`}
              >
                {r ? "Record" : "Tab"}
              </button>
            ))}
          </div>
        )}
        <div className="flex rounded-full bg-muted p-0.5">
          {[0.5, 0.75, 1].map((s) => (
            <button
              key={s}
              onClick={() => p.onSpeed(s)}
              className={`h-10 min-w-11 px-2 rounded-full text-sm font-semibold transition-colors ${p.speed === s ? "bg-foreground text-background" : "text-muted-foreground"}`}
            >
              {s * 100}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, on, children }: { label: string; onClick: () => void; on?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      className={`size-11 shrink-0 grid place-items-center rounded-full active:scale-90 transition-all ${on ? "bg-loop text-loop-foreground" : "text-foreground hover:bg-muted"}`}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- layers tray

function LayersTray({
  open,
  onClose,
  layers,
  setLayers,
  full,
  setFull,
  minor,
  children,
}: {
  open: boolean;
  onClose: () => void;
  layers: Layers;
  setLayers: (l: Layers) => void;
  full: boolean;
  setFull: (f: boolean) => void;
  minor: boolean;
  children?: React.ReactNode;
}) {
  const k = parseKey(minor ? "Am" : "C");
  const scales: ScaleId[] = minor ? ["off", "pent", "diatonic", "harmonic", "blues"] : ["off", "pent", "diatonic", "blues"];
  return (
    <>
      <div className={`fixed inset-0 z-50 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={onClose} />
      <div
        role="dialog"
        aria-label="Layers"
        className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-w-2xl rounded-t-[2rem] bg-popover border border-border shadow-2xl p-6 pb-[max(env(safe-area-inset-bottom),24px)] transition-transform duration-500 ease-spring ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Layers</h2>
          <button onClick={onClose} className="size-11 grid place-items-center rounded-full hover:bg-muted" aria-label="Close">
            <XIcon className="size-5" />
          </button>
        </div>
        <div className="space-y-5">
          <Row label="Chord shape" hint="The CAGED shape of the chord under each step">
            <Seg options={[["on", "On"], ["off", "Off"]]} value={layers.shape ? "on" : "off"} onChange={(v) => setLayers({ ...layers, shape: v === "on" })} />
          </Row>
          <Row label="Scale" hint="Root ivory, chord tones mint">
            <Seg options={scales.map((s) => [s, s === "off" ? "Off" : SCALE_LABEL[s](k).replace(" pentatonic", " pent.")])} value={layers.scale} onChange={(v) => setLayers({ ...layers, scale: v as ScaleId })} />
          </Row>
          <Row label="Key ladder" hint={`All five shapes (${CAGED.join(" ")}) of the home chord, faint`}>
            <Seg options={[["on", "On"], ["off", "Off"]]} value={layers.ladder ? "on" : "off"} onChange={(v) => setLayers({ ...layers, ladder: v === "on" })} />
          </Row>
          <Row label="Dot labels">
            <Seg options={[["deg", "Degrees"], ["note", "Notes"]]} value={layers.labels} onChange={(v) => setLayers({ ...layers, labels: v as Layers["labels"] })} />
          </Row>
          <Row label="View">
            <Seg options={[["fit", "Zoom to lick"], ["full", "Whole neck"]]} value={full ? "full" : "fit"} onChange={(v) => setFull(v === "full")} />
          </Row>
          {children}
        </div>
      </div>
    </>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <div className="sm:w-40 shrink-0">
        <p className="text-base font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Seg({ options, value, onChange }: { options: string[][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap rounded-2xl bg-muted p-1 gap-1">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`h-11 px-4 rounded-xl text-sm font-semibold transition-colors ${value === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

