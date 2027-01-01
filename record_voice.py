#!/usr/bin/env python3
"""
Record Rice's scripted lines. Only new or changed lines are recorded; --all redoes everything.

    pip install kokoro-onnx          (also needs node and ffmpeg)
    python3 record_voice.py [--all]

The voice model (about 350 MB) goes in ~/.cache/virtual-rice as kokoro.onnx and voices.bin, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

WEB = Path(__file__).resolve().parent / "web"
OUT = WEB / "voice"
MODEL = Path.home() / ".cache/virtual-rice"
VOICE, SPEED, PITCH = "am_michael", 1.05, 1.6

# Raise the pitch without speeding up, add a robot wobble, then even out the loudness.
EFFECT = (f"aresample=44100,asetrate={44100 * PITCH:.0f},aresample=44100,atempo={1 / PITCH:.4f},"
          "tremolo=f=9:d=0.25,loudnorm=I=-16:TP=-1.5")


def scripted_lines():
    script = "import('./brain.js').then(b => console.log(JSON.stringify(b.allReplies().map(r => r[0]))))"
    return json.loads(subprocess.run(["node", "-e", script], cwd=WEB, capture_output=True, text=True, check=True).stdout)


def record(kokoro, text, path):
    audio, rate = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-",
                    "-af", EFFECT, "-ar", "44100", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(path)],
                   input=pcm, check=True)


def main():
    OUT.mkdir(exist_ok=True)
    # Name each clip after its text, so an edited line gets a new file and browsers never play a stale one.
    clips = {text: hashlib.sha256(text.encode()).hexdigest()[:10] + ".m4a" for text in scripted_lines()}
    todo = [(t, OUT / f) for t, f in clips.items() if "--all" in sys.argv or not (OUT / f).exists()]
    if todo:
        kokoro = Kokoro(str(MODEL / "kokoro.onnx"), str(MODEL / "voices.bin"))
        for text, path in todo:
            record(kokoro, text, path)
    for old in OUT.glob("*.m4a"):
        if old.name not in clips.values():
            old.unlink()
    (OUT / "clips.json").write_text(json.dumps(clips, indent=2, ensure_ascii=False) + "\n")
    print(f"recorded {len(todo)}, {len(clips)} lines in total")


if __name__ == "__main__":
    main()
