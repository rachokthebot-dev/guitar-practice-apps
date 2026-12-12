"""Jam track job: exact render of a pasted chord chart, then an optional ACE restyle that is kept only if it still plays
the same chords. Progress goes to <out>/<id>.json so the app can poll it.

    python3 backing_jam.py --id 1a2b3c4d5e --chart @chart.txt --style pop --bpm 90 --loops 2 [--ace] --out DIR

States: rendering -> exact (exact mp3 ready) -> restyling -> done | error. On done, "ace" is the restyled file if its
chords matched (ChordMini), otherwise null with the reason in "message".
"""
import argparse, json, re, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
APPS = HERE.parent
sys.path.insert(0, str(HERE))
from backing_render import parse_chart, parse_chord, render  # noqa: E402

CHORD_PY = APPS / ".venv-chord/bin/python"
CHORDMINI = APPS / "data/models/chordmini/python_backend"
ACE_STYLE = {
    "blues": "blues band, shuffle feel, real drums, bass, piano, rhythm guitar",
    "rock": "classic rock band, real drums, bass, crunchy rhythm guitars",
    "pop": "pop rock band, real drums, bass, acoustic guitar strumming, warm keys",
    "jazz": "jazz trio, swing, upright bass, brushes and ride cymbal, piano comping",
    "funk": "funk band, tight drums, bass, clean rhythm guitar chops, clavinet",
    "country": "country band, train beat drums, bass, acoustic guitar, pedal steel",
}
PC = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8,
      "A": 9, "A#": 10, "Bb": 10, "B": 11}


def kind(intervals):
    return "m" if 3 in intervals[:2] and 4 not in intervals[:2] else "M"


def expected_seq(bars, loops):
    """Chord changes we asked for, as (root, M/m), repeats joined."""
    seq = []
    for b in bars * loops:
        for n in b:
            c = parse_chord(n)
            if c is None: continue
            x = (c[0], kind(c[1]))
            if not seq or seq[-1] != x: seq.append(x)
    return seq


def detected_seq(chords, min_len=0.8):
    seq = []
    for c in chords:
        m = re.match(r"^([A-G][#b]?)(?::([^/]+))?", c["chord"] or "")
        if not m or c["end"] - c["start"] < min_len: continue
        x = (PC[m.group(1)], "m" if (m.group(2) or "maj").startswith(("min", "dim", "hdim")) else "M")
        if not seq or seq[-1] != x: seq.append(x)
    return seq


def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a)):
        for j in range(len(b)):
            dp[i + 1][j + 1] = dp[i][j] + 1 if a[i] == b[j] else max(dp[i][j + 1], dp[i + 1][j])
    return dp[-1][-1]


def match_score(want, got):
    """F1 of the in-order overlap: recall = asked chords heard, precision = heard chords that were asked."""
    if not want or not got: return 0.0
    k = lcs(want, got)
    p, r = k / len(got), k / len(want)
    return 2 * p * r / (p + r) if k else 0.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id", required=True); ap.add_argument("--chart", required=True)
    ap.add_argument("--style", default="pop"); ap.add_argument("--bpm", type=float, default=100)
    ap.add_argument("--loops", type=int, default=2); ap.add_argument("--ace", action="store_true")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    status_path = out / f"{a.id}.json"
    st = {"id": a.id, "style": a.style, "bpm": a.bpm, "loops": a.loops, "state": "rendering", "exact": None, "ace": None,
          "aceMatch": None, "message": "", "startedAt": time.time()}
    save = lambda: status_path.write_text(json.dumps(st))
    save()
    try:
        chart = Path(a.chart[1:]).read_text() if a.chart.startswith("@") else a.chart
        bars = parse_chart(chart)
        exact = out / f"{a.id}-exact.mp3"
        info = render(chart, a.style, a.bpm, a.loops, exact)
        st.update(state="exact", exact=exact.name, bars=info["bars"], seconds=info["seconds"]); save()
        if not a.ace:
            st.update(state="done"); save(); return
        st.update(state="restyling", message="ACE is re-playing it (about 2-3 min)…"); save()
        flac = out / f"{a.id}-ace.flac"
        subprocess.run(["acemusic", "run", f"{ACE_STYLE.get(a.style, a.style)}, {round(a.bpm)} BPM, instrumental backing track, "
                        "no vocals, no lead", "--cover", str(exact), "--duration", str(int(info["seconds"])), "-q", "-o", str(flac)],
                       check=True, capture_output=True, text=True, timeout=1800)
        cj = out / f"{a.id}-ace-chords.json"
        subprocess.run([str(CHORD_PY), str(HERE / "chords.py"), str(flac), str(cj)], cwd=CHORDMINI, check=True,
                       capture_output=True, timeout=600)
        want, got = expected_seq(bars, a.loops), detected_seq(json.load(open(cj))["chords"])
        score = match_score(want, got)
        st["aceMatch"] = round(score, 2)
        if score >= 0.9:
            ace = out / f"{a.id}-ace.mp3"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(flac), "-b:a", "192k", str(ace)], check=True)
            st.update(ace=ace.name, message="")
        else:
            st.update(message=f"ACE changed the chords ({round(score * 100)}% match), so the exact version is kept.")
        flac.unlink(missing_ok=True); cj.unlink(missing_ok=True)
        flac.with_suffix(".abc").unlink(missing_ok=True)
        st.update(state="done"); save()
    except Exception as e:
        err = getattr(e, "stderr", None) or str(e)
        st.update(state="error" if not st["exact"] else "done",
                  message=(f"ACE restyle failed: " if st["exact"] else "") + str(err)[-300:]); save()


if __name__ == "__main__":
    main()
