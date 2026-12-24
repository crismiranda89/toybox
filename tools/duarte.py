"""One pt-PT sentence in Jarvis's Azure voice (Duarte). Stops instead of taking the stand-in voice Jarvis
uses when Azure is down: on 23 December 2026 that put a woman's voice with another accent in 284 clips."""
import json, ssl, urllib.parse, urllib.request

JARVIS = "https://localhost:8444"
CTX = ssl._create_unverified_context()   # Jarvis's own certificate, on this machine only


def _get(path):
    return urllib.request.urlopen(JARVIS + path, context=CTX, timeout=60).read()


def say(text):
    # the space at the end skips Jarvis's cache, which may still hold the sentence in the stand-in voice
    raw = _get("/api/say?text=" + urllib.parse.quote(text + " "))
    st = json.loads(_get("/api/voice/speak"))
    if st["voice"] != "DuarteNeural" or st["status"]["engine"] != "azure" or st["status"]["azure_error"]:
        raise SystemExit(f"Not Duarte (voice {st['voice']}, engine {st['status']['engine']}, "
                         f"Azure: {st['status']['azure_error'] or 'ok'}). Nothing saved for: {text}")
    return raw
