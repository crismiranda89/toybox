#!/usr/bin/env python3
"""Country outlines for the Atlas from Natural Earth 1:50m (public domain).
Writes games/atlas/assets/europe.json (every European country) and adds Japan to games/atlas/assets/borders.json.
Usage: python3 tools/make-europe-borders.py <ne_50m_admin_0_countries.geojson>"""
import json, os, sys

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "games", "atlas", "assets")
EU = "al ad at by be ba bg hr cy cz dk ee fi fr de gr hu is ie it xk lv li lt lu mt md mc me nl mk no pl pt ro ru sm rs sk si es se ch ua gb va".split()
JOIN = {"ax": "fi", "fo": "dk", "im": "gb", "je": "gb", "gg": "gb"}          # islands drawn with their country
W, E, S, N = -25, 60, 34, 72                                                  # Europe's window; Russia is cut at 60 E


def rings(f):
    g = f["geometry"]
    return [p[0] for p in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"])]


def cut(r, i, lim, keep_less):                                                # clip a ring at one meridian/parallel
    out = []
    inside = lambda p: p[i] <= lim if keep_less else p[i] >= lim
    for a, b in zip(r, r[1:] + r[:1]):
        if inside(a): out.append(a)
        if inside(a) != inside(b):
            t = (lim - a[i]) / (b[i] - a[i]); out.append([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    return out


area = lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


def tidy(r, d):
    out = []
    for x, y in r:
        p = [round(x, d), round(y, d)]
        if not out or out[-1] != p: out.append(p)
    if out[0] != out[-1]: out.append(out[0])
    return out


feats = json.load(open(sys.argv[1]))["features"]
eu, jp = {k: [] for k in EU}, []
for f in feats:
    q = f["properties"]; k = q["ISO_A2_EH"].lower(); k = JOIN.get(k, k)
    if q["ADMIN"] == "Kosovo": k = "xk"
    if q["ADMIN"] == "Northern Cyprus": k = "cy"
    for r in rings(f):
        if k == "jp" and area(r) > 0.05: jp.append(tidy(r, 2))
        if k not in eu: continue
        xs, ys = [p[0] for p in r], [p[1] for p in r]; cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        to = "ua" if k == "ru" and 32 < cx < 37 and 44 < cy < 46.5 else k     # Crimea with Ukraine, as the UN maps it
        if max(xs) < W or min(xs) > E or max(ys) < S or min(ys) > N: continue
        if max(xs) > E: r = cut(r, 0, E, True)
        if max(ys) > N and k == "ru": r = cut(r, 1, N, True)
        if len(r) > 3: eu[to].append(r)
out = {}
for k, rs in eu.items():
    rs.sort(key=area, reverse=True)
    small = area(rs[0]) < 0.3
    out[k] = [tidy(r, 3 if small else 2) for i, r in enumerate(rs) if i == 0 or area(r) > 0.03]
json.dump({"source": "Natural Earth 1:50m, public domain", "countries": out}, open(os.path.join(A, "europe.json"), "w"), separators=(",", ":"))
b = json.load(open(os.path.join(A, "borders.json")))
b["countries"]["jp"] = {"name": "Japan", "label": [138.2, 36.6], "rings": jp}
json.dump(b, open(os.path.join(A, "borders.json"), "w"), separators=(",", ":"))
print({k: (len(v), sum(map(len, v))) for k, v in out.items()})
