#!/bin/sh
# #1215 4K version of Atlas: every scroll frame re-rendered at 3840x2160 from the same scenes and times as the 1080 sets.
#   tools/atlas-4k-render.sh [SET ...]      default: cosmos dino-hit dino-miss dino-drift
# PNGs go to atlas-previews/4k/<set>/ (resumable: the cosmos skips PNGs already made), WebPs to
# games/atlas/assets/<set>-4k/ with the game's names. A set is listed in assets/4k.json only when all its frames are
# there; galaxy.js uses 4K frames only for the sets listed, so a half-rendered set never shows.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(dirname "$HERE")
CLAUDE="/Volumes/Samsung 990 PRO/Claude"; DINO="$CLAUDE/atlas-previews/dino"
A="$REPO/games/atlas/assets"; PNG="$CLAUDE/atlas-previews/4k"
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
[ $# -gt 0 ] || set -- cosmos dino-hit dino-miss dino-drift

webp() {  # SRC DST
  [ -e "$2" ] && [ ! "$1" -nt "$2" ] && return 0
  cwebp -quiet -q 85 -m 6 -sharp_yuv "$1" -o "$2"
}
# render a numbered sequence (f0001.png ...) and map rendered frame FIRST.. to <prefix>000..
dino_set() {  # SET PREFIX FIRST COUNT SCRIPT [ARGS...]
  set_=$1 pre=$2 first=$3 n=$4 script=$5; shift 5
  out="$PNG/$set_"; mkdir -p "$out" "$A/$set_-4k"
  last=$(printf "%s/f%04d.png" "$out" $((first + n - 1)))
  [ -e "$last" ] || (cd "$DINO" && "$BLENDER" -b -P "$script" -- --hd --sub 2 --res 3840 --samples 16 --out "$out/" "$@" 2>&1 | grep -E "Error|Traceback" || true)
  i=0; while [ $i -lt "$n" ]; do
    webp "$(printf "%s/f%04d.png" "$out" $((first + i)))" "$(printf "%s/%s%03d.webp" "$A/$set_-4k" "$pre" $i)"; i=$((i + 1))
  done
}

for set in "$@"; do
  s=$(date +%s)
  case "$set" in
    cosmos)
      out="$PNG/cosmos"; mkdir -p "$out" "$A/cosmos-4k"
      a=0; while [ $a -le 249 ]; do b=$((a + 24)); [ $b -gt 249 ] && b=249
        "$BLENDER" -b -P "$HERE/render-atlas-cosmos.py" -- --mode full --dense "$a:$b:0" --skip-existing --out "$out" \
          --width 3840 --height 2160 --samples 24 --tracks "$out/planet_tracks.json" 2>&1 | grep -E "Error|Traceback" || true
        a=$((b + 1)); done
      for p in "$out"/frame_*_00.png; do i=$(basename "$p" _00.png | sed 's/^frame_//'); webp "$p" "$A/cosmos-4k/f$i.webp"; done ;;
    dino-hit)   dino_set dino-hit h 1 275 impact.py ;;
    dino-miss)  dino_set dino-miss m 40 236 impact.py --miss ;;
    dino-drift) dino_set dino-drift r 1 123 drift.py ;;
    *) echo "unknown set $set"; continue ;;
  esac
  echo "$(date +%H:%M) $set-4k: $(ls "$A/$set-4k" | grep -c webp) frames, $(du -sh "$A/$set-4k" | cut -f1), $(( ($(date +%s) - s) / 60 )) min"
done

# assets/4k.json: the sets whose 4K frames are all there
python3 - "$A" <<'PY'
import json, os, sys
A = sys.argv[1]
need = {"cosmos": 250, "dino-hit": 275, "dino-miss": 236, "dino-drift": 123}
ready = [s for s, n in need.items() if os.path.isdir(f"{A}/{s}-4k") and len([f for f in os.listdir(f"{A}/{s}-4k") if f.endswith(".webp")]) >= n]
json.dump({"sets": ready}, open(f"{A}/4k.json", "w"))
print("4k.json:", ready)
PY
