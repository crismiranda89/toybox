#!/usr/bin/env python3
"""Make the pre-recorded voice clips for games/junta (Junta e Lê).
Voice: Jarvis's /api/say (pt-PT neural voice), trimmed and slowed a little with ffmpeg.
Existing clips are kept; delete one to remake it. Usage: python3 tools/make-junta-audio.py"""
import json, os, ssl, subprocess, sys, tempfile, unicodedata, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "games", "junta")
OUT = os.path.join(ROOT, "audio")
SAY = "https://localhost:8444/api/say?text="
CTX = ssl._create_unverified_context()          # Jarvis's local self-signed certificate


def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return "".join(c if c.isalnum() else "-" for c in t).strip("-")


def clips(d):
    """(file name, text to say, tempo) for every clip the game uses."""
    out = []
    for letter, row in d["families"].items():
        out.append((f"l-{letter.lower()}", f"{letter}.", 0.9))
        for syl, said, ex in row:
            out.append((f"s-{syl}", said, 0.9))
            if ex:
                out.append((f"w-{slug(ex[0])}", ex[0], 0.88))
    for w, _, _ in d["words"]:
        out.append((f"w-{slug(w)}", w, 0.88))
    for k, t in d["prompts"].items():
        out.append((f"p-{k}", t, 0.95))
    seen, uniq = set(), []
    for c in out:
        if c[0] not in seen:
            seen.add(c[0]); uniq.append(c)
    return uniq


def make(name, text, tempo):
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
    d = json.load(open(os.path.join(ROOT, "content.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for name, text, tempo in clips(d):
        if make(name, text, tempo):
            made += 1; print("made", name, "<-", text)
    json.dump({n: t for n, t, _ in clips(d)}, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=0)
    print("done:", made, "new clips;", len(clips(d)), "in all")
