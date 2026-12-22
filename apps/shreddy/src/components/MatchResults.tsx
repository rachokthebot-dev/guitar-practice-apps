"use client";

import { useState } from "react";
import { CheckCircleIcon, PlayIcon, StopIcon } from "@phosphor-icons/react";
import { Slider } from "@music-apps/ui";
import { API, PILL, post } from "@/lib/tone-client";
import { AMPS, ROLES, type Role, type Version } from "@/lib/tone-path";
import type { Take } from "@/lib/tone-takes";

interface Player { playing: string | null; side: number; listen: (i: number) => void }
interface Props {
  take: Take;
  ab: Player;
  disabled: boolean;
  onListen: (key: string, urls: string[]) => void;
  act: (fn: () => Promise<unknown>) => Promise<void>;
}

const db = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`;
const eqText = ({ eq }: Version) => (eq.low || eq.mid || eq.high ? `EQ: bass ${db(eq.low)}, mids ${db(eq.mid)}, treble ${db(eq.high)}` : "EQ flat");

/** The three closest amps for a take: listen, adjust the chosen one, and pick its snapshot. */
export function MatchResults({ take, ab, disabled, onListen, act }: Props) {
  const m = take.match!;
  const send = (body: object) => act(() => post(`/takes/${take.id}/match`, body));
  return (
    <div className="mt-3 space-y-2">
      <ol className="space-y-2">
        {m.versions.map((v, i) => {
          const key = `${take.id}:${v.file}`, on = ab.playing === key, chosen = i === m.chosen;
          return (
            <li key={v.amp} className={`rounded-xl border p-3 ${chosen ? "border-primary" : "border-border"}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <button onClick={() => { if (!chosen) void send({ action: "choose", index: i, role: m.role }); }} disabled={disabled} aria-pressed={chosen} className="flex-1 min-w-44 min-h-11 flex items-center gap-2.5 text-left">
                  <CheckCircleIcon className={`size-6 shrink-0 ${chosen ? "text-primary" : "text-muted-foreground/40"}`} weight={chosen ? "fill" : "regular"} />
                  <span>
                    <span className="block text-sm font-semibold">{AMPS[v.amp].name}</span>
                    <span className="block text-xs text-muted-foreground">Gain {(v.gain * 10).toFixed(1)} · {eqText(v)}</span>
                  </span>
                </button>
                {on && (
                  <div className="flex bg-muted rounded-lg p-0.5 text-sm font-semibold" role="group" aria-label="Listen to">
                    {["Original", "Mine"].map((n, k) => (
                      <button key={n} aria-pressed={ab.side === k} onClick={() => ab.listen(k)} className={`h-10 px-3.5 rounded-md ${ab.side === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{n}</button>
                    ))}
                  </div>
                )}
                <button onClick={() => onListen(key, [`match-ref.wav`, v.file].map((f) => `${API}/takes/${take.id}/audio?file=${f}`))} disabled={disabled} aria-label={on ? "Stop" : `Compare ${AMPS[v.amp].name} with the record`} className={`${PILL} border border-border`}>
                  {on ? <StopIcon className="size-4" weight="fill" /> : <PlayIcon className="size-4" weight="fill" />} {on ? "Stop" : "A/B"}
                </button>
              </div>
              {chosen && <Adjust key={v.file} v={v} disabled={disabled} onApply={(k) => send({ action: "tweak", index: i, ...k })} />}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
        <span className="text-sm text-muted-foreground">Snapshot</span>
        <div className="flex bg-muted rounded-lg p-0.5 text-sm font-semibold" role="group" aria-label="Snapshot for this part">
          {ROLES.map((r: Role) => (
            <button key={r} aria-pressed={m.role === r} disabled={disabled} onClick={() => { if (m.role !== r) void send({ action: "choose", index: m.chosen, role: r }); }} className={`h-10 px-3.5 rounded-md ${m.role === r ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{r}</button>
          ))}
        </div>
        {m.onHelix
          ? <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">On your Helix, ready to play</span>
          : <button onClick={() => send({ action: "write" })} disabled={disabled} className={`${PILL} bg-primary text-primary-foreground`}>Put on Helix</button>}
      </div>
    </div>
  );
}

function Adjust({ v, disabled, onApply }: { v: Version; disabled: boolean; onApply: (k: Pick<Version, "gain" | "boost" | "delay" | "reverb">) => void }) {
  const [k, setK] = useState({ gain: v.gain, boost: v.boost, delay: v.delay, reverb: v.reverb });
  const changed = k.gain !== v.gain || k.boost !== v.boost || k.delay !== v.delay || k.reverb !== v.reverb;
  return (
    <div className="mt-2 pt-3 border-t border-border flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
      <div className="flex items-center gap-3 w-full sm:w-60">
        <span className="shrink-0">Gain</span>
        <Slider aria-label="Gain" min={0} max={10} step={0.5} value={[Math.round(k.gain * 20) / 2]} onValueChange={(x: number | readonly number[]) => setK({ ...k, gain: (typeof x === "number" ? x : x[0]) / 10 })} />
        <span className="w-8 text-right tabular-nums font-semibold">{(k.gain * 10).toFixed(1)}</span>
      </div>
      <div className="flex gap-2">
        {(["boost", "delay", "reverb"] as const).map((n) => (
          <button key={n} aria-pressed={k[n]} onClick={() => setK({ ...k, [n]: !k[n] })} className={`h-11 px-3.5 rounded-full border font-semibold capitalize ${k[n] ? "bg-primary/10 border-primary text-foreground" : "border-border text-muted-foreground"}`}>{n}</button>
        ))}
      </div>
      {changed && <button onClick={() => onApply(k)} disabled={disabled} className={`${PILL} bg-primary text-primary-foreground`}>Apply</button>}
    </div>
  );
}
