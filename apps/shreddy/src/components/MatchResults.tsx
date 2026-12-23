"use client";

import { useState } from "react";
import { CheckCircleIcon, PlayIcon, StopIcon } from "@phosphor-icons/react";
import { Slider } from "@music-apps/ui";
import { API, PILL, post } from "@/lib/tone-client";
import { AMPS, ROLES, explain, type Effects, type Role, type Version } from "@/lib/tone-path";
import type { Take } from "@/lib/tone-takes";

interface Player { playing: string | null; side: number; listen: (i: number) => void }
interface Props {
  take: Take;
  ab: Player;
  bpm: number | null;
  disabled: boolean;
  onListen: (key: string, urls: string[]) => void;
  act: (fn: () => Promise<unknown>) => Promise<void>;
}

const db = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`;
const eqText = ({ eq }: Version) => (eq.low || eq.mid || eq.high ? `EQ: bass ${db(eq.low)}, mids ${db(eq.mid)}, treble ${db(eq.high)}` : "EQ flat");

/** The three closest amps for a take: listen, adjust the chosen one, and pick its snapshot. */
export function MatchResults({ take, ab, bpm, disabled, onListen, act }: Props) {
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
              {chosen && (
                <>
                  <Adjust key={v.file} v={v} disabled={disabled} onApply={(k) => send({ action: "tweak", index: i, ...k })} />
                  <details className="mt-2 text-sm">
                    <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-muted-foreground">How it was set</summary>
                    <dl className="divide-y divide-border">
                      {explain(v, m.role, bpm).map((x) => (
                        <div key={x.block} className="py-2 grid sm:grid-cols-[9rem_1fr] gap-x-3">
                          <dt className="font-medium">{x.block}<span className={`ml-2 text-xs font-normal ${x.measured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>{x.measured ? "measured" : "fixed"}</span></dt>
                          <dd><span className="tabular-nums">{x.setting}</span><span className="block text-xs text-muted-foreground">{x.why}</span></dd>
                        </div>
                      ))}
                    </dl>
                    <p className="pt-2 text-xs text-muted-foreground">Wah, the second drive and chorus are in the preset but off. Turn them on from the Helix.</p>
                  </details>
                </>
              )}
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

const EFFECT_NAMES = [["gate", "Gate"], ["comp", "Compressor"], ["boost", "Boost"], ["delay", "Delay"], ["reverb", "Reverb"]] as const;

function Adjust({ v, disabled, onApply }: { v: Version; disabled: boolean; onApply: (k: Effects & { gain: number }) => void }) {
  const [k, setK] = useState({ gain: v.gain, gate: !!v.gate, comp: !!v.comp, boost: v.boost, delay: v.delay, reverb: v.reverb });
  const changed = k.gain !== v.gain || EFFECT_NAMES.some(([n]) => k[n] !== !!v[n]);
  return (
    <div className="mt-2 pt-3 border-t border-border flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
      <div className="flex items-center gap-3 w-full sm:w-60">
        <span className="shrink-0">Gain</span>
        <Slider aria-label="Gain" min={0} max={10} step={0.5} value={[Math.round(k.gain * 20) / 2]} onValueChange={(x: number | readonly number[]) => setK({ ...k, gain: (typeof x === "number" ? x : x[0]) / 10 })} />
        <span className="w-8 text-right tabular-nums font-semibold">{(k.gain * 10).toFixed(1)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {EFFECT_NAMES.map(([n, label]) => (
          <button key={n} aria-pressed={k[n]} onClick={() => setK({ ...k, [n]: !k[n] })} className={`h-11 px-3.5 rounded-full border font-semibold ${k[n] ? "bg-primary/10 border-primary text-foreground" : "border-border text-muted-foreground"}`}>{label}</button>
        ))}
      </div>
      {changed && <button onClick={() => onApply(k)} disabled={disabled} className={`${PILL} bg-primary text-primary-foreground`}>Apply</button>}
    </div>
  );
}
