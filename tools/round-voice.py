"""Recorded voice for the 20-minute round (shared/round.js): English with Kokoro (local, af_heart),
Portuguese (Portugal) with the house's Azure vault voice pt-PT-RaquelNeural (the voice Jarvis speaks with).
Run EN:  HF_HOME=".../kokoro-tts/hf" ".../kokoro-tts/.venv/bin/python" round-voice.py en
Run PT:  /usr/bin/python3 round-voice.py pt
Writes ../shared/sounds/<line>-<lang>.mp3 (silence trimmed, loudness matched)."""
import sys, subprocess, tempfile, urllib.request, json
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'shared' / 'sounds'
LINES = {
    'end':  {'en': 'Great job! Time for a little break.', 'pt': 'Muito bem! Agora, hora de uma pausa.'},
    'warn': {'en': 'One more minute!', 'pt': 'Só mais um minuto!'},
    'more': {'en': 'Yay! More time to play!', 'pt': 'Boa! Mais tempo para brincar!'},
}


def finish(src, dst):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-af',
                    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                    'apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-ac', '1', '-b:a', '96k', str(dst)], check=True)
    print(dst.name)


def en():
    import numpy as np, soundfile as sf
    from kokoro import KPipeline
    p = KPipeline(lang_code='a')
    for k, v in LINES.items():
        audio = np.concatenate([a for _, _, a in p(v['en'], voice='af_heart', speed=0.95)])
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            sf.write(f.name, audio, 24000); finish(f.name, OUT / f'{k}-en.mp3')


def pt():
    card = (Path.home() / 'house-messages' / 'data' / 'private' / 'azure_card').read_text().strip()
    for k, v in LINES.items():
        r = urllib.request.Request('http://127.0.0.1:8797/tts', json.dumps({'voice': 'pt-PT-RaquelNeural', 'text': v['pt'], 'rate': 1.0}).encode(),
                                   {'Content-Type': 'application/json', 'X-Access-Card': card})
        body = urllib.request.urlopen(r, timeout=60).read()
        with tempfile.NamedTemporaryFile(suffix='.audio') as f:
            f.write(body); f.flush(); finish(f.name, OUT / f'{k}-pt.mp3')


if __name__ == '__main__':
    {'en': en, 'pt': pt}[sys.argv[1]]()
