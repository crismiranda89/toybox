#!/usr/bin/env python3
"""Make the pt-PT voice clips for Atlas Santa mode from games/atlas/santa-lines.json.
Voice: Jarvis's /api/say (pt-PT neural voice), trimmed with ffmpeg. English is read by the TV's own voice.
Existing clips are kept; delete one to remake it. Usage: python3 tools/make-santa-audio.py"""
import json, os, ssl, subprocess, tempfile, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "games", "atlas")
OUT = os.path.join(ROOT, "audio", "santa")
SAY = "https://localhost:8444/api/say?text="
CTX = ssl._create_unverified_context()          # Jarvis's local self-signed certificate


def make(name, text, tempo=0.95):
    dst = os.path.join(OUT, name + ".mp3")
    if os.path.exists(dst):
        return False
    raw = urllib.request.urlopen(SAY + urllib.parse.quote(text), context=CTX, timeout=60).read()
    with tempfile.NamedTemporaryFile(suffix=".mp3") as f:
        f.write(raw); f.flush()
        trim = "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.06"
        af = f"{trim},areverse,{trim},areverse,atempo={tempo},apad=pad_dur=0.06,aformat=sample_fmts=s16p:sample_rates=24000,asetnsamples=n=1152:p=0"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", af, "-ac", "1", "-ar", "24000",
                        "-b:a", "48k", dst], check=True)
    return True


if __name__ == "__main__":
    lines = json.load(open(os.path.join(ROOT, "santa-lines.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    made = sum(make(k, v[0]) for k, v in lines.items())
    print("done:", made, "new clips;", len(lines), "in all")
