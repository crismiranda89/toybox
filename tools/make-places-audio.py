#!/usr/bin/env python3
"""Make the pt-PT voice clips for the Atlas countries and places, from games/atlas/content.js and
europe-content.js (needs node).
Voice: Jarvis's /api/say (pt-PT neural voice), trimmed with ffmpeg. English is read by the TV's own voice.
Existing clips are kept; delete one to remake it. Usage: python3 tools/make-places-audio.py"""
import json, os, ssl, subprocess, tempfile, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "games", "atlas")
OUT = os.path.join(ROOT, "audio", "places")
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
    def data(file, name):
        js = f"import('./{file}').then(m => console.log(JSON.stringify(m.{name})))"
        return json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, check=True).stdout)
    lines = {"eu-" + c: d["name"]["pt"] + ". " + d["line"]["pt"] for c, d in data("europe-content.js", "EUROPE").items() if c != "pt"}
    for c, d in data("content.js", "COUNTRIES").items():
        lines[c] = ". ".join(t["pt"].rstrip(".") for t in [d["name"], d["kid"], *[f["text"] for f in d["facts"]]])
        lines.update({l["id"]: l["name"]["pt"] + ". " + l["line"]["pt"] for l in d["landmarks"]})
    os.makedirs(OUT, exist_ok=True)
    made = sum(make(k, v) for k, v in lines.items())
    print("done:", made, "new clips;", len(lines), "in all")
