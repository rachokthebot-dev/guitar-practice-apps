"""Place a tab lesson on the recording (Song Theory).

  python tab_align.py <guitar_stem> <lesson.json> --start SEC --beats beats.json   -> one JSON object on stdout

The tab gives every pitch and rhythm; the audio only decides WHEN:
1. each step's beat position becomes a time through Shreddy's beat grid, trying every half-beat offset around the section start
2. the offset where the tab's own pitches start sounding most clearly wins
3. each step then moves at most 80 ms to the strongest onset of its own pitches

`confidence` is the winner's score over the runner-up's (New Kid in Town: 2.2 and 1.9; a wrong place gives about 1).
A lick is `ok` when most of its pitches really are among the strongest in the stem.
"""
import argparse, json, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np
import librosa

OPEN = {1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40}
LOW, BINS, HOP, SR = 36, 84, 256, 22050
SEARCH = 24          # beats either side of the section start: a tab may begin a few bars early
SNAP = 0.08
# Demucs writes its MP3 stems without the header that tells players to skip the encoder's start-up silence,
# so they run 1105 samples behind the song (measured on three songs).
STEM_DELAY = 1105 / 44100


def lesson_steps(L):
    """Every step with its beat, counted from the downbeat of the lesson's first bar."""
    first, out = min(l["bars"][0] for l in L["licks"]), []
    for li, l in enumerate(L["licks"]):
        t = (l["bars"][0] - first) * L["timeSig"] + (l.get("beat") or 0)
        for s in l["steps"]:
            t += (s.get("rest") or 0) / 2
            d = (s.get("d") or 1) / 2
            out.append({"lick": li, "beat": t, "dur": d, "midi": [OPEN[a] + f for a, f in s["n"]]})
            t += d
    return out


def salience(y):
    """Strength of each pitch over time, helped by its first two overtones, relative to everything else sounding."""
    C = np.abs(librosa.cqt(y, sr=SR, hop_length=HOP, fmin=librosa.midi_to_hz(LOW), n_bins=BINS, bins_per_octave=12))
    C = np.log1p(30 * C / (np.percentile(C, 99.5) + 1e-9))
    S = C.copy()
    for h, w in ((12, 0.5), (19, 0.3)):
        S[:-h] += w * C[h:]
    return S - np.median(S, axis=0)


def align(y, base, L, beats, start):
    """`y` begins at `base` seconds of the song."""
    S, dt, steps = salience(y), HOP / SR, lesson_steps(L)
    B = np.asarray(beats, float)
    i0, idx = int(np.argmin(abs(B - start))), np.arange(len(B))

    def onset(t, st, w=0.12):
        i, k = int((t - base) / dt), int(w / dt)
        if i - k < 0 or i + k + 3 >= S.shape[1]:
            return None
        return float(np.mean([S[m - LOW, i + 2:i + k + 2].mean() - 0.5 * S[m - LOW, i - k:i].mean() for m in st["midi"]]))

    found = []
    for rate in (1, 2, 0.5):     # the grid may count the tab's beats at double or half speed
        for off in np.arange(-SEARCH, SEARCH + 0.1, 0.5):
            pos = [i0 + (s["beat"] + off) * rate for s in steps]
            if pos[0] < 0 or max(pos) > len(B) - 1:
                continue
            v = [onset(np.interp(p, idx, B), s) for p, s in zip(pos, steps)]
            v = [x for x in v if x is not None]
            if len(v) >= 0.95 * len(steps):
                found.append((float(np.mean(v)), rate, float(off)))
    if not found:
        raise ValueError("The recording around this section is too short for the tab")
    found.sort(reverse=True)
    best, rate, off = found[0]
    confidence = best / max(1e-6, found[1][0]) if len(found) > 1 and best > 0 else 0.0
    at = lambda b: float(np.interp(i0 + (b + off) * rate, idx, B))
    shift = max(np.arange(-0.2, 0.201, 0.01), key=lambda d: np.mean([onset(at(s["beat"]) + d, s) or 0 for s in steps]))

    licks = [{"t": [], "end": 0.0, "hits": []} for _ in L["licks"]]
    moves = np.arange(-SNAP, SNAP + 0.001, 0.01)
    for s in steps:
        t0, l = at(s["beat"]) + shift, licks[s["lick"]]
        scores = [(onset(t0 + e, s, 0.06) if onset(t0 + e, s, 0.06) is not None else -9) - 1.5 * abs(e) for e in moves]
        k = int(np.argmax(scores))
        # A best spot at the very edge isn't an onset, just the slope of a neighbour: stay on the beat.
        t = t0 + (0 if k in (0, len(moves) - 1) else float(moves[k]))
        if l["t"]:
            t = max(t, l["t"][-1] + 0.03)
        i = int((t - base) / dt)
        seg = S[:, i + 2:i + int(min(0.25, max(0.08, s["dur"] * 0.25)) / dt) + 3].mean(axis=1)
        l["hits"] += [int((seg > seg[m - LOW] + 1e-9).sum()) < 5 for m in s["midi"]]
        l["t"].append(round(t, 3))
        l["end"] = round(max(at(s["beat"] + s["dur"]) + shift, t + 0.1), 3)
    return {
        "confidence": round(confidence, 2),
        "offsetBeats": off,
        "licks": [{"t": l["t"], "end": l["end"], "ok": bool(confidence >= 1.3 and np.mean(l["hits"]) >= 0.5)} for l in licks],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stem")
    ap.add_argument("lesson")
    ap.add_argument("--start", type=float, required=True, help="where the section starts in the song, sec")
    ap.add_argument("--beats", required=True, help="JSON file with the song's beat times")
    a = ap.parse_args()
    L, beats = json.load(open(a.lesson)), json.load(open(a.beats))
    if len(beats) < 8:
        raise ValueError("Shreddy has no beats for this song yet")
    beat = float(np.median(np.diff(beats)))
    steps = lesson_steps(L)
    # room for the search on both sides, also when the grid runs at double speed
    base = max(0.0, a.start - (SEARCH + 4) * beat * 2)
    length = a.start - base + (max(s["beat"] + s["dur"] for s in steps) + SEARCH + 4) * beat * 2
    y, _ = librosa.load(a.stem, sr=SR, offset=base, duration=length)
    out = align(y, base, L, beats, a.start)
    for l in out["licks"]:     # stem time -> song time
        l["t"], l["end"] = [round(t - STEM_DELAY, 3) for t in l["t"]], round(l["end"] - STEM_DELAY, 3)
    print(json.dumps(out))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
