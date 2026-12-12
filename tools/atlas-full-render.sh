#!/bin/sh
# #1215 Full version of the cosmos journey (Mac, or Mac -> TV over HDMI): f000..f249 at up to 8x density, rendered level by
# level (1 = 2x, 2 = 4x, 3 = 8x) into games/atlas/assets/cosmos-full/ (local only, git-ignored; the live assets/cosmos/
# used by the TV and GitHub Pages is never touched). Today's scene for every frame: f000..f139 and the camera-fixed
# f150..f167 are re-rendered (roll fix + no Sun dive), the other live frames are copied. Resumable: PNGs already made are skipped.
#   tools/atlas-full-render.sh [MAXLEVEL=3]
# Pauses (exit 3) when the priority-1 project is another one and it or ComfyUI was active in the last 45 min.
set -eu
MAXL=${1:-3}
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(dirname "$HERE")
CLAUDE="/Volumes/Samsung 990 PRO/Claude"
LIVE="$REPO/games/atlas/assets/cosmos"; FULL="$REPO/games/atlas/assets/cosmos-full"
PNG="$CLAUDE/atlas-previews/smooth/full"
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
mkdir -p "$FULL" "$PNG"

busy() {
  now=$(date +%s)
  p1=$(python3 -c "import json;print(json.load(open('$CLAUDE/.claude/priority.json'))['p1'])")
  case "$p1" in atlas-previews|game-studio) return 1 ;; esac
  c=$(git -C "$CLAUDE/$p1" log -1 --format=%ct 2>/dev/null || echo 0)
  [ $((now - c)) -lt 2700 ] && { echo "priority 1 ($p1) committed $(( (now - c) / 60 )) min ago"; return 0; }
  r=$(find "$CLAUDE/studio-m5/ComfyUI/output" -type f -mmin -45 2>/dev/null | head -1)
  [ -n "$r" ] && { echo "ComfyUI rendered in the last 45 min"; return 0; }
  return 1
}
render() {  # A B LEVEL
  if why=$(busy); then echo "paused: $why"; exit 3; fi
  # a frame can stall while ComfyUI holds the GPU: give each chunk 20 min, the next pass resumes it
  timeout 1200 "$BLENDER" -b -P "$HERE/render-atlas-cosmos.py" -- --mode full --dense "$1:$2:$3" --skip-existing --out "$PNG" \
    --width 1920 --height 1080 --samples 24 --tracks "$FULL/planet_tracks.json" 2>&1 | grep -E "Error|Traceback" || true
  for p in "$PNG"/frame_*.png; do
    n=$(basename "$p" .png | sed -e 's/^frame_/f/' -e 's/_00$//'); w="$FULL/$n.webp"
    [ -e "$w" ] || cwebp -quiet -q 85 -m 6 -sharp_yuv "$p" -o "$w"
  done
  echo "$(date +%H:%M) level $3 f$1-f$2 done · $(ls "$FULL" | grep -c webp) webp in cosmos-full"
}

# level 0: live frames whose look did not change are copied; the rest re-rendered with today's scene
[ -e "$FULL/planet_tracks.json" ] || cp "$LIVE/planet_tracks.json" "$FULL/planet_tracks.json"
for i in $(seq 140 149) $(seq 168 249); do n=$(printf f%03d "$i"); [ -e "$FULL/$n.webp" ] || cp "$LIVE/$n.webp" "$FULL/$n.webp"; done
for pass in 1 2 3; do
  render 150 167 0
  a=0; while [ $a -le 139 ]; do b=$((a + 24)); [ $b -gt 139 ] && b=139; render $a $b 0; a=$((b + 1)); done
done
L=1
while [ $L -le "$MAXL" ]; do
  for pass in 1 2 3; do
    a=0; while [ $a -lt 249 ]; do b=$((a + 25)); [ $b -gt 249 ] && b=249; render $a $b $L; a=$b; done
  done
  echo "== level $L complete ($((1 << L))x)"
  L=$((L + 1))
done
