#!/usr/bin/env python3
"""Make Santa's laughs (games/atlas/audio/santa/laugh1..5.mp3) from "Santa Claus, Oh Oh Oh" #1-#5,
BigSoundBank (Joseph Sardin), CC0 public domain. Each one gets a little deeper, warmer and a small room around it.
Usage: python3 tools/make-santa-laughs.py <folder for the downloaded originals>"""
import os, subprocess, sys, urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "games", "atlas", "audio", "santa")
SRC = "https://bigsoundbank.com/UPLOAD/bwf-en/%d.wav"
IDS = [2074, 2075, 2076, 2077, 2078]
DEEP = 0.92                                      # speed and pitch together, like a bigger man
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03"
AF = (f"aresample=48000,asetrate={int(48000 * DEEP)},aresample=48000,highpass=f=55,"
      "bass=g=5:f=170:w=0.8,treble=g=-2:f=6500,"
      "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160:makeup=2,"
      f"{TRIM},areverse,{TRIM},areverse,apad=pad_dur=0.35,"
      "aecho=0.9:0.85:31|47|71:0.16|0.12|0.08,"
      "loudnorm=I=-15:TP=-1.5:LRA=7,aresample=44100")


def main(folder):
    os.makedirs(folder, exist_ok=True)
    for n, i in enumerate(IDS, 1):
        src = os.path.join(folder, f"{i}.wav")
        if not os.path.exists(src):
            req = urllib.request.Request(SRC % i, headers={"User-Agent": "toybox-atlas/1.0"})
            r = urllib.request.urlopen(req, timeout=60)
            if not r.headers.get("content-type", "").startswith("audio/"):
                sys.exit(f"{i}: not a sound file")
            with open(src, "wb") as f:
                f.write(r.read())
        dst = os.path.join(OUT, f"laugh{n}.mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", AF, "-ac", "1", "-b:a", "64k", dst], check=True)
        print(n, i, os.path.getsize(src), "->", os.path.getsize(dst))


main(sys.argv[1])
