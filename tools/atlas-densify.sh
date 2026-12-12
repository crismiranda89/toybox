#!/bin/sh
# #1215 Atlas: make a stretch of the cosmos journey smoother by doubling, rendering ONLY the new in-between frames.
#   tools/atlas-densify.sh A B LEVEL preview   480p, 8 samples, outside the repo, + before|after MP4 (all levels 0..LEVEL)
#   tools/atlas-densify.sh A B LEVEL full      1080p, 24 samples -> games/atlas/assets/cosmos/fA_KK.webp (never overwrites)
# LEVEL 1 adds the halves (_08), 2 the quarters (_04 _12), 3 the eighths, 4 the sixteenths. Do them in order: each level
# keeps every frame already made. Live frames f140..f249 match tools/render-atlas-cosmos.py (sun110); f000..f139 were made
# with an older scene (edbea5d), so check a preview before densifying them.
# Priority 1 (workspace CLAUDE.md): refuses to render while the priority-1 project committed or ComfyUI rendered in the
# last 45 minutes, unless FORCE=1.
set -eu
A=$1; B=$2; LEVEL=$3; MODE=${4:-preview}
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(dirname "$HERE")
CLAUDE="/Volumes/Samsung 990 PRO/Claude"
OUT="$CLAUDE/atlas-previews/smooth/$MODE"
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
COSMOS="$REPO/games/atlas/assets/cosmos"
mkdir -p "$OUT"

busy() {
  now=$(date +%s)
  p1=$(python3 -c "import json;print(json.load(open('$CLAUDE/.claude/priority.json'))['p1'])")
  # work on the priority-1 project itself is never paused (Atlas previews / game-studio)
  case "$p1" in atlas-previews|game-studio) return 1 ;; esac
  c=$(git -C "$CLAUDE/$p1" log -1 --format=%ct 2>/dev/null || echo 0)
  [ $((now - c)) -lt 2700 ] && { echo "priority 1 ($p1) committed $(( (now - c) / 60 )) min ago"; return 0; }
  r=$(find "$CLAUDE/studio-m5/ComfyUI/output" -type f -mmin -45 2>/dev/null | head -1)
  [ -n "$r" ] && { echo "ComfyUI rendered in the last 45 min ($r)"; return 0; }
  return 1
}
if [ "${FORCE:-0}" != 1 ] && why=$(busy); then echo "paused: $why. Try later or FORCE=1."; exit 3; fi

render() {  # $1 = level
  if [ "$MODE" = full ]; then W=1920 H=1080 SMP=24; else W=854 H=480 SMP=8; fi
  "$BLENDER" -b -P "$HERE/render-atlas-cosmos.py" -- --mode full --dense "$A:$B:$1" --out "$OUT" --width $W --height $H --samples $SMP \
    2>&1 | grep -E "Rendering|Done|Error|Traceback" || true
}

if [ "$MODE" = full ]; then
  [ "$LEVEL" -ge 1 ] || { echo "full mode renders in-betweens only (LEVEL >= 1)"; exit 2; }
  render "$LEVEL"
  for p in "$OUT"/frame_*_*.png; do
    n=$(basename "$p" .png | sed 's/^frame_/f/'); w="$COSMOS/$n.webp"
    if [ -e "$w" ]; then echo "keep existing $n.webp"; else cwebp -quiet -q 85 -m 6 -sharp_yuv "$p" -o "$w"; echo "new $n.webp $(wc -c < "$w") B"; fi
  done
  exit 0
fi

# preview: make sure every level 0..LEVEL exists at 480p, then build the comparison video
L=0
while [ $L -le "$LEVEL" ]; do
  [ -e "$OUT/frame_${A}_$( [ $L = 0 ] && echo 00 || printf %02d $((16 >> L)) ).png" ] || render $L
  L=$((L + 1))
done
TMP=$(mktemp -d); i=0; j=0
D=$((1 << LEVEL)); STEP=$((16 >> LEVEL))
f=$A
while [ "$f" -le "$B" ]; do
  F=$(printf %03d "$f")
  ln -s "$OUT/frame_${F}_00.png" "$TMP/b_$(printf %04d $i).png"; i=$((i + 1))
  k=0
  while [ $k -lt 16 ] && { [ $k = 0 ] || [ "$f" -lt "$B" ]; }; do
    ln -s "$OUT/frame_${F}_$(printf %02d $k).png" "$TMP/a_$(printf %04d $j).png"; j=$((j + 1))
    [ "$f" -lt "$B" ] || break
    k=$((k + STEP))
  done
  f=$((f + 1))
done
# Speed = what a viewer sees rolling the wheel 4 notches/s in Atlas today (~17 images/s); the dense side shows D times more.
VID="$OUT/compare_f${A}-f${B}_${D}x.mp4"
ffmpeg -v error -y -framerate 17 -i "$TMP/b_%04d.png" -framerate $((17 * D)) -i "$TMP/a_%04d.png" -filter_complex \
  "[0]fps=60,split[b1][b2];[b2]reverse[br];[b1][br]concat[b];[1]fps=60,split[a1][a2];[a2]reverse[ar];[a1][ar]concat[a];\
[b][a]hstack=inputs=2,pad=iw:ih+8:0:0,split[v1][v2];[v2]setpts=3*PTS[slow];[v1][slow]concat" \
  -c:v libx264 -crf 18 -pix_fmt yuv420p -r 60 "$VID"
rm -r "$TMP"
echo "video: $VID (left = today, right = ${D}x; forward + back, then 3x slower)"
