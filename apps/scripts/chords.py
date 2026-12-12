"""ChordMini Chord-CNN-LSTM chord recognition. Run with .venv-chord from chordmini/python_backend.
Usage: chords.py <audio> <out.json>"""
import json, os, sys
sys.path.insert(0, os.getcwd())  # tool code lives in the working directory
from services.audio.chord_recognition_service import ChordRecognitionService
r = ChordRecognitionService().recognize_chords(sys.argv[1], detector="chord-cnn-lstm")
json.dump({"success": r.get("success"), "seconds": r.get("processing_time"), "chords": r.get("chords") or [], "error": r.get("error")}, open(sys.argv[2], "w"))
