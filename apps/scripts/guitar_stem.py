"""Take the guitar out of a song's `other` stem, so it can be muted on its own.

  apps/.venv-sf/bin/python guitar_stem.py <other.mp3> <outDir>   ->  outDir/{guitar,rest}.mp3   (guitar + rest = other)

Demucs' 6-source model listens to Stem Fission's `other` stem instead of the whole song. On nine mixes with a known guitar that was
1.5 dB (with a piano in the mix) to 2.2 dB (without) closer to the real guitar than running it on the song. Lead and rhythm stay together.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
import torch
from demucs.apply import apply_model
from demucs.pretrained import get_model

PCM = ["-f", "f32le", "-ar", "44100", "-ac", "2"]


def main():
    src, out = sys.argv[1], Path(sys.argv[2])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, *PCM, "-"], check=True, capture_output=True).stdout
    other = np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
    torch.set_num_threads(4)
    model = get_model("htdemucs_6s")
    x = torch.from_numpy(other)
    mean, std = x.mean(), x.std() + 1e-8
    with torch.no_grad():
        y = apply_model(model, ((x - mean) / std)[None], device="cpu", split=True, overlap=0.25)[0] * std + mean
    guitar = y[model.sources.index("guitar")].numpy()
    out.mkdir(parents=True, exist_ok=True)
    for name, a in (("guitar", guitar), ("rest", other - guitar)):
        subprocess.run(["ffmpeg", "-v", "error", "-y", *PCM, "-i", "-", "-b:a", "192k", str(out / f"{name}.mp3")], check=True, input=a.T.astype(np.float32).tobytes())


if __name__ == "__main__":
    main()
