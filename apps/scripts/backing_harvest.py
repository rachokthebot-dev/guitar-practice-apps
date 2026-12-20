"""Harvest ACE Music backing tracks for ChordCraft's progression ear training.

ACE does not play a requested progression (0/6 in the first trial), so the label comes from what it actually plays:
each track is generated with a style (and a suggested progression), then Beat This! (bars) and ChordMini (chords)
read it back. If the bars hold a clean repeating 2-4 chord loop (>= 2 exact cycles, >= 3 for 2-chord vamps, steady
chord length), that stretch is cut out and kept, labelled with its chords (and the ChordCraft progression id if the
loop happens to be one); otherwise the track is thrown away.

    python3 backing_harvest.py [--count N] [--styles blues,rock,...] [--hours H]
Output: apps/data/backing/<id>.mp3 + manifest.json (appended). Log: apps/data/backing/harvest.log.
Create apps/data/backing/STOP to end after the current track.
"""
import argparse, json, random, re, statistics, subprocess, time, uuid
from collections import Counter
from pathlib import Path

APPS = Path(__file__).resolve().parent.parent
OUT = APPS / "data/backing"
TMP = APPS / "data/tmp/backing"
BEAT_PY, CHORD_PY = APPS / ".venv-beat/bin/python", APPS / ".venv-chord/bin/python"
CHORDMINI = APPS / "data/models/chordmini/python_backend"
PROGRESSIONS_TS = APPS / "chordcraft/src/lib/progressions.ts"

KEYS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]  # ChordCraft's ALL_KEYS spelling
PC = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8,
      "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11}
ROMAN = {"I": 0, "II": 2, "III": 4, "IV": 5, "V": 7, "VI": 9, "VII": 11}
STYLES = {
    "blues": ("blues shuffle band, drums, bass, piano and rhythm guitar", (80, 110)),
    "rock": ("classic rock band, drums, bass, crunchy rhythm guitar", (100, 135)),
    "pop": ("pop rock, drums, bass, acoustic guitar strumming, keys", (90, 120)),
    "jazz": ("jazz trio, swing feel, upright bass, ride cymbal, piano comping", (100, 140)),
    "funk": ("funk groove, tight drums, bass, clean rhythm guitar chops, clavinet", (95, 115)),
    "country": ("country band, train beat drums, bass, acoustic guitar, pedal steel", (100, 130)),
}


def load_progressions():
    """[{id, name, numerals, genres}] parsed from ChordCraft's progressions.ts (the single source of truth)."""
    text = PROGRESSIONS_TS.read_text()
    out = []
    for m in re.finditer(r'id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*numerals:\s*\[([^\]]*)\],\s*genres:\s*\[([^\]]*)\]', text):
        out.append({"id": m.group(1), "name": m.group(2), "numerals": re.findall(r'"([^"]+)"', m.group(3)),
                    "genres": re.findall(r'"([^"]+)"', m.group(4))})
    return out


def numeral(n):
    """'bVII' -> (10, 'M'), 'vi' -> (9, 'm'), 'vii°' -> (11, 'd')."""
    n = n.replace("\\u00b0", "°")  # progressions.ts writes the degree sign as a JS escape
    m = re.fullmatch(r"([b#]?)([ivIV]+)(°|o|dim)?7?", n)
    off = ROMAN[m.group(2).upper()] + {"b": -1, "#": 1, "": 0}[m.group(1)]
    qual = "d" if m.group(3) else ("m" if m.group(2).islower() else "M")
    return off % 12, qual


def harte(c):
    """'A:min7' -> (9, 'm'); 'E:7' -> (4, 'M'); 'N' -> None."""
    m = re.match(r"^([A-G][#b]?)(?::([^/]+))?", c or "")
    if not m: return None
    q = m.group(2) or "maj"
    return PC[m.group(1)], ("d" if q.startswith(("dim", "hdim")) else "m" if q.startswith("min") else "M")


def chord_names(numerals, tonic):
    names = []
    for n in numerals:
        off, q = numeral(n)
        names.append(KEYS[(tonic + off) % 12] + {"M": "", "m": "m", "d": "dim"}[q])
    return names


def run(cmd, cwd=None, timeout=1800):
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0: raise RuntimeError(f"{Path(str(cmd[0])).name}: {r.stderr[-400:]}")
    return r.stdout


def cells(downbeats, chords, per_bar):
    """One (root, quality) per cell (bar or half bar); None when no chord holds >= 70% of the cell."""
    out = []
    for a, b in zip(downbeats, downbeats[1:]):
        step = (b - a) / per_bar
        for k in range(per_bar):
            s, e = a + k * step, a + (k + 1) * step
            cover = Counter()
            for c in chords:
                o = min(e, c["end"]) - max(s, c["start"])
                if o > 0: cover[c["chord"]] += o
            top = cover.most_common(1)
            out.append((harte(top[0][0]), s, e) if top and top[0][1] >= 0.7 * (e - s) else (None, s, e))
    return out


def clean_downbeats(db):
    """Drop downbeats closer than 3/4 of the median bar to the last kept one (Beat This! sometimes doubles them)."""
    if len(db) < 3: return db
    bar = statistics.median(b - a for a, b in zip(db, db[1:]))
    out = [db[0]]
    for d in db[1:]:
        if d - out[-1] >= 0.75 * bar: out.append(d)
    return out


def find_loop(downbeats, chords):
    """Longest stretch where a 2-4 chord pattern repeats exactly (>= 2 cycles; >= 3 for 2-chord vamps), every chord
    lasting the same time (half, one or two bars). Returns {chords: [(pc, q)], cycles, bars, barsPerChord, start, end}."""
    best = None
    downbeats = clean_downbeats(downbeats)
    for per_bar, stretch in ((2, 1), (1, 1), (1, 2)):
        cs = cells(downbeats, chords, per_bar)
        for L in (2, 3, 4):
            P = L * stretch
            for k in range(len(cs) - 2 * P + 1):
                pat = [cs[k + i * stretch][0] for i in range(L)]
                if None in pat or any(pat[i] == pat[(i + 1) % L] for i in range(L)): continue
                want = [c for c in pat for _ in range(stretch)]
                j = 0
                while k + j < len(cs) and cs[k + j][0] == want[j % P]: j += 1
                cycles = j // P
                if cycles < (3 if L == 2 else 2): continue
                bars = cycles * P / per_bar
                if best is None or bars > best["bars"] or (bars == best["bars"] and L > len(best["chords"])):
                    best = {"chords": pat, "cycles": cycles, "bars": bars, "barsPerChord": stretch / per_bar,
                            "start": cs[k][1], "end": cs[k + cycles * P - 1][2]}
    return best


def segments(chords, min_len=0.4):
    """Chord changes as [(chord, start, end)]: no-chord and blips under min_len merged into neighbours, repeats joined."""
    segs = []
    for c in chords:
        h = harte(c["chord"])
        if h is None: continue
        if segs and (segs[-1][0] == h or c["end"] - c["start"] < min_len):
            segs[-1] = (segs[-1][0], segs[-1][1], c["end"])
        else:
            segs.append((h, c["start"], c["end"]))
    return segs


def find_loop_seq(chords, bar_sec):
    """Like find_loop, but on the chord changes themselves, so it does not depend on downbeats lining up.
    Chords may differ in length (Bbm 1/2 bar, Db 1/2, Gb 1), but each loop position must keep its length from cycle
    to cycle (within 30%; the run's first and last segments may be clipped)."""
    segs, best = segments(chords), None
    for L in (2, 3, 4):
        for k in range(len(segs) - 2 * L + 1):
            pat = [segs[k + i][0] for i in range(L)]
            if len(set(pat)) < 2: continue
            j = 0
            while k + j < len(segs) and segs[k + j][0] == pat[j % L]: j += 1
            cycles = j // L
            if cycles < (3 if L == 2 else 2): continue
            run_ = segs[k:k + cycles * L]
            n = len(run_)
            per_pos = [[e - b for idx, (_, b, e) in enumerate(run_) if idx % L == i and 0 < idx < n - 1] for i in range(L)]
            meds = [statistics.median(d) if d else None for d in per_pos]
            if any(m is None or any(abs(x - m) > 0.3 * m for x in d) for d, m in zip(per_pos, meds)): continue
            start, end = run_[0][1], run_[-1][2]
            if best is None or end - start > best["end"] - best["start"]:
                bars = [max(0.5, round(2 * m / bar_sec) / 2) if bar_sec else 1 for m in meds]
                best = {"chords": pat, "cycles": cycles, "chordBars": bars,
                        "barsPerChord": bars[0] if len(set(bars)) == 1 else None, "start": start, "end": end}
    return best


def named_progression(loop, progs):
    """ChordCraft progression id (and key) whose numerals are exactly this loop, if any."""
    for p in progs:
        exp = [numeral(n) for n in p["numerals"]]
        if len(exp) != len(loop): continue
        for tonic in range(12):
            if [((tonic + o) % 12, q) for o, q in exp] == loop: return p["id"], KEYS[tonic]
    return None, None


def name(c):
    return KEYS[c[0]] + {"M": "", "m": "m", "d": "dim"}[c[1]]


def harvest_one(style, progs, log):
    desc, (lo, hi) = STYLES[style]
    genre_fit = [p for p in progs if style in p["genres"] or (style == "funk" and "rock" in p["genres"])]
    target = random.choice(genre_fit if genre_fit and random.random() < 0.6 else progs)
    tonic = random.randrange(12); bpm = random.randrange(lo, hi + 1, 5)
    names = chord_names(target["numerals"], tonic)
    bar = 240 / bpm
    duration = int(min(120, max(30, 2.5 * len(names) * bar + 10)))
    prompt = (f"{desc}, {bpm} BPM, key of {KEYS[tonic]}, chord progression {' '.join(names)}, one chord per bar, "
              f"repeating, instrumental backing track for guitar practice, no lead guitar, no vocals")
    tid = uuid.uuid4().hex[:10]; TMP.mkdir(parents=True, exist_ok=True)
    flac, bj, cj = TMP / f"{tid}.flac", TMP / f"{tid}-beats.json", TMP / f"{tid}-chords.json"
    t0 = time.time()
    try:
        run(["acemusic", "run", prompt, "--duration", duration, "--seed", random.randrange(1 << 30), "-q", "-o", flac])
        gen = round(time.time() - t0)
        run([BEAT_PY, APPS / "scripts/beats.py", flac, bj])
        run([CHORD_PY, APPS / "scripts/chords.py", flac, cj], cwd=CHORDMINI)
        downbeats = json.load(open(bj))["downbeats"]
        beats = json.load(open(bj))["beats"]
        chords = json.load(open(cj))["chords"]
        db = clean_downbeats(downbeats)
        bar_sec = statistics.median(b - a for a, b in zip(db, db[1:])) if len(db) > 2 else 0
        m = find_loop(downbeats, chords) or find_loop_seq(chords, bar_sec)
        played = " ".join(c["chord"] for c in chords if c["end"] - c["start"] >= 1.0)[:200]
        rec = {"ts": time.strftime("%Y-%m-%d %H:%M"), "style": style, "target": target["id"], "targetKey": KEYS[tonic],
               "bpm": bpm, "genSec": gen, "hit": bool(m), "played": played}
        if m:
            mp3 = OUT / f"{tid}.mp3"
            run(["ffmpeg", "-v", "error", "-y", "-ss", f"{m['start']:.3f}", "-to", f"{m['end']:.3f}", "-i", flac,
                 "-af", "afade=t=in:d=0.05,areverse,afade=t=in:d=0.3,areverse", "-b:a", "192k", mp3])
            gaps = sorted(b - a for a, b in zip(beats, beats[1:]))
            pid, pkey = named_progression(m["chords"], progs)
            entry = {"id": tid, "file": mp3.name, "chords": [name(c) for c in m["chords"]], "style": style,
                     "bpm": round(60 / gaps[len(gaps) // 2]) if gaps else bpm, "cycles": m["cycles"],
                     "barsPerChord": m["barsPerChord"], "chordBars": m.get("chordBars") or [m["barsPerChord"]] * len(m["chords"]), "seconds": round(m["end"] - m["start"], 2),
                     "progressionId": pid, "progressionKey": pkey, "createdAt": rec["ts"]}
            manifest = json.loads((OUT / "manifest.json").read_text()) if (OUT / "manifest.json").exists() else []
            manifest.append(entry); (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
            rec.update(kept=entry["file"], label=" ".join(entry["chords"]), cycles=m["cycles"], progressionId=pid)
    except Exception as e:
        rec = {"ts": time.strftime("%Y-%m-%d %H:%M"), "style": style, "target": target["id"], "error": str(e)[:300]}
    finally:
        dbg = OUT / "debug"; dbg.mkdir(exist_ok=True)
        for f in (bj, cj):  # keep the analysis (small) for tuning the matcher; audio is dropped
            if f.exists(): f.rename(dbg / f.name)
        flac.unlink(missing_ok=True)
    log.write(json.dumps(rec, ensure_ascii=False) + "\n"); log.flush()
    print(json.dumps(rec, ensure_ascii=False), flush=True)
    return rec.get("hit", False)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=6); ap.add_argument("--hours", type=float, default=0)
    ap.add_argument("--styles", default=",".join(STYLES))
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    progs = load_progressions(); styles = a.styles.split(",")
    assert progs, "no progressions parsed"
    deadline = time.time() + a.hours * 3600 if a.hours else None
    hits = n = 0
    with open(OUT / "harvest.log", "a") as log:
        while (deadline and time.time() < deadline) or (not deadline and n < a.count):
            if (OUT / "STOP").exists(): break
            hits += harvest_one(styles[n % len(styles)], progs, log); n += 1
    print(f"done: {hits}/{n} kept")
