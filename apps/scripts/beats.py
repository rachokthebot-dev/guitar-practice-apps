"""Beat This! beats + downbeats. Run with .venv-beat. Usage: beats.py <audio> <out.json>"""
import json, sys
from beat_this.inference import File2Beats
f2b = File2Beats(checkpoint_path="final0", device="mps", dbn=False)
b, d = f2b(sys.argv[1])
json.dump({"beats": [round(float(x), 4) for x in b], "downbeats": [round(float(x), 4) for x in d]}, open(sys.argv[2], "w"))
