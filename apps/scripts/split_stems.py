"""Split a song into vocals, drums, bass and everything else with Meta's Stem Fission (v1-Small) on the Mac's GPU.

  apps/.venv-stems/bin/python split_stems.py <song> <outDir>   ->  outDir/{vocals,drums,bass,other}.mp3

The model is StemLab's MLX port, run unchanged. What is tuned here is only how it is run (M4, 6.5 min song: 283 s -> 158 s,
13.4 GB -> 4.7 GB; as close to a careful 4x-overlap run as StemLab's own settings):
  - 8 s chunks start every 6 s instead of every 4 s, still crossfading over 0.8 s
  - MLX's built-in rotary embedding instead of a hand-written one (same maths)
  - the attention over frequencies runs 100 frames at a time, and MLX may keep only 1 GB of freed memory

Setup, once (the weights, 850 MB, download on the first run):
  uv venv --python 3.12 apps/.venv-stems
  uv pip install --python apps/.venv-stems/bin/python mlx==0.33.0 numpy==2.5.5 soundfile==0.14.0
  uv pip install --python apps/.venv-stems/bin/python --no-deps \\
      git+https://github.com/jake-101/deformer-stems@7735f46
"""
import os
import subprocess
import sys
from pathlib import Path

MODELS = Path(__file__).resolve().parent.parent / "data" / "models" / "stem-fission"
os.environ.setdefault("DEFORMER_STEMS_CACHE_DIR", str(MODELS))

import mlx.core as mx
import numpy as np
from deformer_stems import stem_fission_checkpoints as weights
from deformer_stems import stem_fission_mlx as sf

SR, HOP, FRAMES = 44100, 6 * 44100, 100
STEMS = ("vocals", "drums", "bass", "other")


def attention(self, x, cos, sin):
    h = self.norm(x)
    b, n, _ = h.shape
    q, k, v = (a.transpose(0, 2, 1, 3) for a in mx.split(self.qkv(h).reshape(b, n, 3 * self.heads, self.head_dim), 3, axis=2))
    rope = lambda a: mx.fast.rope(a, self.head_dim, traditional=True, base=10000.0, scale=1.0, offset=0)
    out = mx.fast.scaled_dot_product_attention(rope(q), rope(k), v, scale=self.head_dim**-0.5, mask=self.bias)
    if self.value_gain is not None:
        out = out + self.value_gain * v
    return self.out((out.transpose(0, 2, 1, 3) * mx.sigmoid(self.gate(h))[..., None]).reshape(b, n, -1))


def in_batches(original):
    def spectral(self, x):
        parts = []
        for i in range(0, x.shape[1], FRAMES):
            parts.append(original(self, x[:, i:i + FRAMES]))
            mx.eval(parts[-1])
        return mx.concatenate(parts, axis=1)
    return spectral


def load():
    mx.set_cache_limit(10**9)
    sf.SFAttention.__call__ = attention
    sf.SFSpectralAttention.__call__ = in_batches(sf.SFSpectralAttention.__call__)
    if weights.stem_fission_needs_download("fission-small"):
        weights.prefetch_stem_fission_models(["fission-small"])
    model = sf.StemFissionMLXSeparator.from_cache("fission-small")
    model.eval_stages = False
    return model


def split(model, song):
    """[2, samples] at 44.1 kHz -> {stem: [2, samples]}"""
    size, fade = sf.CHUNK_LENGTH, sf.CHUNK_LENGTH // 10
    x = np.pad(song, ((0, 0), (fade, fade)), mode="reflect")
    n = x.shape[-1]
    names = [s for group in model.separators for s in group]
    total, weight = np.zeros((len(names), 2, n), np.float32), np.zeros(n, np.float32)
    start = 0
    while True:
        end = min(start + size, n)
        w = np.ones(end - start, np.float32)
        if start:
            w[:fade] = np.linspace(0, 1, fade)[: end - start]
        if end < n:
            w[-fade:] = np.linspace(1, 0, fade)
        total[..., start:end] += model._separate_chunk(x[:, start:end]) * w
        weight[start:end] += w
        if end == n:
            break
        start += HOP
    y = total / np.maximum(weight, 1e-6)
    return {name: y[i][:, fade:n - fade] for i, name in enumerate(names)}


def main():
    src, out = sys.argv[1], Path(sys.argv[2])
    pcm = ["-f", "f32le", "-ar", str(SR), "-ac", "2"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, *pcm, "-"], check=True, capture_output=True).stdout
    song = np.frombuffer(raw, np.float32).reshape(-1, 2).T
    if song.shape[-1] < SR:
        raise ValueError("The song is shorter than a second")
    stems = split(load(), song)
    if not all(np.isfinite(stems[s]).all() for s in STEMS):
        raise ValueError("The model returned broken audio")
    out.mkdir(parents=True, exist_ok=True)
    for s in STEMS:
        subprocess.run(["ffmpeg", "-v", "error", "-y", *pcm, "-i", "-", "-b:a", "192k", str(out / f"{s}.mp3")], check=True, input=stems[s].T.astype(np.float32).tobytes())


if __name__ == "__main__":
    main()
