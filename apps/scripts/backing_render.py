"""Exact backing track from a chord chart: your chords, bar by bar, played by a General MIDI band in a style.

    python3 backing_render.py --chart "| Bm | F#7 | A | E7 |" --style rock --bpm 100 --loops 2 -o out.mp3

Chart text is what Shreddy writes into notes: bars between "|", one or more chords per bar (split evenly),
section names and the "Chords (key: ...)" header are ignored, "N.C." is a bar of rest for the harmony.
Styles: blues, rock, pop, jazz, funk, country. Needs fluidsynth + ffmpeg and the GeneralUser GS soundfont.
Stdlib only.
"""
import argparse, os, re, struct, subprocess, tempfile
from pathlib import Path

SOUNDFONT = Path(os.environ.get("BACKING_SOUNDFONT", Path.home() / "claude/data/models/soundfonts/GeneralUser-GS.sf2"))
PPQ = 480
PC = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8,
      "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11}
QUAL = [  # longest suffix first
    ("m7b5", [0, 3, 6, 10]), ("maj7", [0, 4, 7, 11]), ("maj9", [0, 4, 7, 11, 14]), ("dim7", [0, 3, 6, 9]),
    ("add9", [0, 4, 7, 14]), ("sus2", [0, 2, 7]), ("sus4", [0, 5, 7]), ("m(maj7)", [0, 3, 7, 11]),
    ("dim", [0, 3, 6]), ("aug", [0, 4, 8]), ("m7", [0, 3, 7, 10]), ("m9", [0, 3, 7, 10, 14]), ("m6", [0, 3, 7, 9]),
    ("13", [0, 4, 7, 10, 14, 21]), ("11", [0, 4, 7, 10, 14, 17]), ("9", [0, 4, 7, 10, 14]), ("7", [0, 4, 7, 10]),
    ("6", [0, 4, 7, 9]), ("5", [0, 7]), ("+", [0, 4, 8]), ("m", [0, 3, 7]), ("", [0, 4, 7]),
]


def parse_chord(name):
    """'F#m7/C#' -> (root_pc, [intervals], bass_pc) or None for N.C."""
    if name.upper() in ("N.C.", "NC", "N", "-", "%"): return None
    m = re.fullmatch(r"([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?", name)
    if not m: raise ValueError(f"can't read chord {name!r}")
    root, suf, bass = PC[m.group(1)], m.group(2), m.group(3)
    for s, iv in QUAL:
        if suf == s: return root, iv, PC[bass] if bass else root
    raise ValueError(f"unknown chord quality {name!r}")


def parse_chart(text):
    """Bars as lists of chord names. Lines without '|' are ignored; text before the first '|' is a section label."""
    bars = []
    for line in text.splitlines():
        if "|" not in line: continue
        for cell in line[line.index("|"):].split("|"):
            names = cell.split()
            if names: bars.append(names)
    if not bars: raise ValueError("no bars found: write chords between | like | Am Dm | E |")
    for b in bars:
        for n in b: parse_chord(n)  # validate early
    return bars


# ---- tiny MIDI writer -------------------------------------------------------------------------------------------
def vlq(n):
    out = [n & 0x7F]
    while n > 0x7F:
        n >>= 7; out.insert(0, (n & 0x7F) | 0x80)
    return bytes(out)


def track_bytes(events):
    """events: (tick, bytes). Returns an MTrk chunk."""
    data, last = b"", 0
    for t, ev in sorted(events, key=lambda e: (e[0], e[1][0] & 0xF0 != 0x80)):  # note-offs first at equal ticks
        data += vlq(t - last) + ev; last = t
    data += vlq(0) + b"\xff\x2f\x00"
    return b"MTrk" + struct.pack(">I", len(data)) + data


class Song:
    def __init__(self, bpm):
        self.tracks = {}  # channel -> (program, events)
        self.bpm = bpm

    def program(self, ch, prog):
        self.tracks.setdefault(ch, [prog, []])

    def note(self, ch, pitch, start, dur, vel):
        ev = self.tracks[ch][1]
        s, e = int(start), int(start + max(dur, 10))
        pitch = max(0, min(127, pitch)); vel = max(1, min(127, int(vel)))
        ev += [(s, bytes([0x90 | ch, pitch, vel])), (e, bytes([0x80 | ch, pitch, 0]))]

    def write(self, path):
        tempo = track_bytes([(0, b"\xff\x51\x03" + struct.pack(">I", int(60_000_000 / self.bpm))[1:])])
        chunks = [tempo]
        for ch, (prog, ev) in self.tracks.items():
            head = [] if ch == 9 else [(0, bytes([0xC0 | ch, prog]))]
            chunks.append(track_bytes(head + ev))
        Path(path).write_bytes(b"MThd" + struct.pack(">IHHH", 6, 1, len(chunks), PPQ) + b"".join(chunks))


# ---- styles -------------------------------------------------------------------------------------------------------
# Drum maps (GM): 36 kick, 38 snare, 42 closed hat, 44 pedal hat, 46 open hat, 51 ride, 37 side stick
STYLES = {
    #        swing  comp program          bass program
    "blues":   (True,  0,  "piano",        33),
    "rock":    (False, 29, "power",        34),
    "pop":     (False, 25, "strum",        33),
    "jazz":    (True,  0,  "charleston",   32),
    "funk":    (False, 27, "chops",        36),
    "country": (False, 25, "boomchick",    33),
}
DRUMS = {  # per bar, (beat position in quarters, note, velocity)
    "blues":   [(b + o, n, v) for b in range(4) for o, n, v in ((0, 42, 70), (2 / 3, 42, 50))] + [(0, 36, 90), (2, 36, 80), (1, 38, 85), (3, 38, 85)],
    "rock":    [(x / 2, 42, 75 if x % 2 == 0 else 55) for x in range(8)] + [(0, 36, 105), (2, 36, 100), (2.5, 36, 85), (1, 38, 110), (3, 38, 110)],
    "pop":     [(x / 2, 42, 65 if x % 2 == 0 else 45) for x in range(8)] + [(0, 36, 95), (1.5, 36, 75), (2, 36, 90), (1, 38, 95), (3, 38, 95)],
    "jazz":    [(0, 51, 75), (1, 51, 80), (1 + 2 / 3, 51, 60), (2, 51, 75), (3, 51, 80), (3 + 2 / 3, 51, 60), (1, 44, 60), (3, 44, 60)],
    "funk":    [(x / 4, 42, 70 if x % 4 == 0 else 45 if x % 2 else 58) for x in range(16)] + [(0, 36, 105), (0.75, 36, 80), (2.5, 36, 95), (1, 38, 110), (3, 38, 110), (3.75, 38, 45)],
    "country": [(x / 2, 42, 60) for x in range(8)] + [(0, 36, 90), (2, 36, 85), (1, 38, 80), (3, 38, 80)],
}


def voicing(root, iv, prev):
    """Close voicing in the C4-A4 area, nearest to the previous chord (smooth voice leading)."""
    pcs = [(root + i) % 12 for i in iv[:4]]
    best = None
    for base in range(52, 64):
        notes = sorted({next(p for p in range(base, base + 12) if p % 12 == pc) for pc in pcs})
        cost = sum(abs(a - b) for a, b in zip(notes, prev)) if prev else abs(notes[0] - 57)
        if best is None or cost < best[0]: best = (cost, notes)
    return best[1]


def render_midi(bars, style, bpm, loops, path):
    swing, comp_prog, comp, bass_prog = STYLES[style]
    s = Song(bpm); s.program(0, comp_prog); s.program(1, bass_prog); s.program(9, 0)
    if comp == "power": s.program(2, 17)  # percussive organ under the power chords
    q = PPQ
    sw = lambda beat: (int(beat) + (2 / 3 if swing and abs(beat % 1 - 0.5) < 1e-6 else beat % 1)) * q  # swing 8ths
    # one bar count-in on the hat
    for b in range(4): s.note(9, 42, b * q, q // 4, 80)
    t0 = 4 * q; prev = None
    seq = [c for _ in range(loops) for c in bars]
    for bi, names in enumerate(seq):
        bar_start = t0 + bi * 4 * q
        for x, n, v in DRUMS[style]:
            s.note(9, n, bar_start + x * q, q // 4, v)
        if bi == len(seq) - 1: s.note(9, 49, bar_start + 4 * q, q, 100)  # crash on the final downbeat
        span = 4 / len(names)
        for ci, name in enumerate(names):
            ch = parse_chord(name)
            if ch is None: continue
            root, iv, bass = ch
            st = ci * span  # in quarters within the bar
            v = voicing(root, iv, prev); prev = v
            at = lambda beat: bar_start + sw(st + beat)
            # comping
            if comp == "power":
                for p in v: s.note(2, p, at(0), q * span * 0.98, 62)  # organ pad: full chord, so it reads major/minor
                for k in range(int(span * 2)):
                    for p in (root + 40, root + 47, root + 52): s.note(0, p if p >= 40 else p + 12, at(k / 2), q * 0.45, 92)

            elif comp == "strum":
                pat = [(0, 90), (1, 70), (1.5, 60), (2.5, 65), (3, 80), (3.5, 60)]
                for b, vel in pat:
                    if b < span:
                        for j, p in enumerate(v + [v[0] + 12]): s.note(0, p, at(b) + j * 12, q * 0.9, vel)
            elif comp == "piano":
                for b in [x for x in (0.5, 1.5, 2.5, 3.5) if x < span]:
                    for p in v: s.note(0, p, at(b), q * 0.45, 72)
            elif comp == "charleston":
                for b, d in ((0, 1.2), (1.5, 0.5)):
                    if b < span:
                        for p in v: s.note(0, p, at(b), q * d, 70)
            elif comp == "chops":
                for k in range(int(span * 4)):
                    if k % 4 in (1, 3) or k % 8 == 6:
                        for p in v: s.note(0, p + 12, bar_start + (st + k / 4) * q, q * 0.12, 85)
            elif comp == "boomchick":
                for b in [x for x in (1, 3) if x < span]:
                    for p in v: s.note(0, p, at(b), q * 0.4, 75)
            # bass
            b0 = 28 + (bass - 4) % 12  # E1..D#2
            fifth = b0 + 7 if b0 + 7 <= 47 else b0 - 5
            if style == "jazz":
                walk = [b0, b0 + iv[1] % 12, fifth, b0 + iv[-1] % 12 if len(iv) > 3 else b0 + 9]
                for k in range(int(span)): s.note(1, walk[k % 4], at(k), q * 0.9, 85)
            elif style == "blues":
                walk = [b0, b0 + 4, fifth, b0 + 9]
                for k in range(int(span)): s.note(1, walk[k % 4], at(k), q * 0.9, 90)
            elif style == "rock":
                for k in range(int(span * 2)): s.note(1, b0, at(k / 2), q * 0.45, 95)
            elif style == "funk":
                for b, p in ((0, b0), (0.75, b0 + 12), (1.5, b0), (2.25, fifth), (3, b0 + 10), (3.5, b0)):
                    if b < span: s.note(1, p, bar_start + (st + b) * q, q * 0.25, 100)
            elif style == "country":
                for k in range(int(span)): s.note(1, b0 if k % 2 == 0 else fifth, at(k), q * 0.7, 90)
            else:  # pop
                for b in (0, 1.5, 2):
                    if b < span: s.note(1, b0, at(b), q * (1.4 if b == 0 else 0.45), 90)
    s.write(path)


def render(chart, style, bpm, loops, out):
    bars = parse_chart(chart)
    if style not in STYLES: raise ValueError(f"style must be one of {', '.join(STYLES)}")
    with tempfile.TemporaryDirectory() as d:
        mid, wav = Path(d) / "song.mid", Path(d) / "song.wav"
        render_midi(bars, style, bpm, loops, mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.6", "-r", "44100", "-F", str(wav), str(SOUNDFONT), str(mid)],
                       check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-16:TP=-1.5", "-b:a", "192k", str(out)],
                       check=True, capture_output=True)
    return {"bars": len(bars), "seconds": round((len(bars) * loops + 1) * 4 * 60 / bpm + 2, 1)}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--chart", required=True, help="chord chart text, or @file")
    ap.add_argument("--style", default="rock"); ap.add_argument("--bpm", type=float, default=100)
    ap.add_argument("--loops", type=int, default=2); ap.add_argument("-o", "--out", required=True)
    a = ap.parse_args()
    chart = Path(a.chart[1:]).read_text() if a.chart.startswith("@") else a.chart
    print(render(chart, a.style, a.bpm, a.loops, a.out))
