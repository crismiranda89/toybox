#!/usr/bin/env python3
"""Make the shared pt-PT clips that shared/voice.js plays: every Portuguese line the pages give to Toybox.speak().
Animals, planets, dinosaurs and tile names are read from their own files; the other lines are listed here.
Existing clips are kept; delete one to remake it. Usage: python3 tools/make-voice-audio.py"""
import hashlib, json, os, re, subprocess, tempfile, unicodedata
from duarte import say

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "shared", "voice")

LINES = """Português
Pulse Rail Kids
Bateria
Este é para crescidos.
Escolhe um animal com a varinha mágica!
Encontraste todos os animais! Muito bem!
Apanha o sapo!
Conseguiste!
Hihi! Outra vez?
Aponta para o alvo e fica quieto
O arco treme: fica bem quieto!
O alvo anda: segue-o!
Aponta contra o vento!
Na mosca!
Ao lado! Tenta outra vez.
Vermelho
Laranja
Amarelo
Verde
Azul
Roxo
Rosa
Castanho
Preto
Arco-íris
Pincel
Balde
Spray
Brilhos
Estrelas
Corações
Dinossauro
T-Rex
Borracha
Limpar tudo?
Folha branca
Gato
Peixe
Casa
Flor
Carro
Pausa
Pintar
Início
Que bonito!
Muito bem!
Que artista!""".split("\n")

COLLECT = r"""
const fs = require('fs'), out = [];
globalThis.window = { Toybox: {} }; globalThis.document = { addEventListener() {} }; eval(fs.readFileSync('shared/animals.js', 'utf8'));
for (const a of window.ANIMALS) {
  const n = a.pt.name, l = `${n[0].toUpperCase()}, de ${n}`;
  out.push(n, `${n}. ${a.pt.fact}`, l, `Muito bem! ${l}`);
}
for (const f of ['index.html', 'lab/index.html'])
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/data-(?:say|confirm)-pt="([^"]*)"/g)) out.push(m[1]);
const dino = fs.readFileSync('games/atlas/dino.js', 'utf8').match(/const SPOTS = (\[[\s\S]*?\n\]);/)[1];
for (const s of new Function('ICON', 'return ' + dino)({})) out.push([s.name.pt, s.kid.pt, ...s.facts.map(f => f.text.pt)].join('. '));
import('./games/atlas/content.js').then(m => {
  for (const d of Object.values(m.BODIES)) out.push(`${d.name.pt}. ${d.kid.pt}`);
  console.log(JSON.stringify(out));
});
"""


def norm(t):  # same rule as shared/voice.js
    return re.sub(r"[\W_]+", " ", t.lower()).strip()


def make(dst, text):
    if os.path.exists(dst):
        return False
    raw = say(text)
    with tempfile.NamedTemporaryFile(suffix=".mp3") as f:
        f.write(raw); f.flush()
        trim = "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.06"
        af = f"{trim},areverse,{trim},areverse,atempo=0.95,apad=pad_dur=0.06,aformat=sample_fmts=s16p:sample_rates=24000,asetnsamples=n=1152:p=0"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", af, "-ac", "1", "-ar", "24000",
                        "-b:a", "48k", dst], check=True)
    return True


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    found = json.loads(subprocess.run(["node", "-e", COLLECT], cwd=ROOT, capture_output=True, check=True).stdout)
    index, made = {}, 0
    for text in LINES + found:
        text = re.sub(r"([!?.])\.(?= |$)", r"\1", text)   # "…árvores!. Tão" reads better as "…árvores! Tão"
        key = norm(text)
        if key in index:
            continue
        slug = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", key).encode("ascii", "ignore").decode())[:28].strip("-")
        index[key] = f"{slug}-{hashlib.sha1(key.encode()).hexdigest()[:6]}.mp3"
        made += make(os.path.join(OUT, index[key]), text if text[-1] in ".!?" else text + ".")
    json.dump(index, open(os.path.join(OUT, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print("done:", made, "new clips;", len(index), "in all")
