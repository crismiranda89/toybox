#!/bin/sh
# #1215 TV version of Atlas: 1280x720 copies of the scroll frames for the LG TV (decodes a 1080p WebP in ~77 ms and
# gives up past ~50 decoded frames). galaxy.js draws them at 1920x1080 when the quality is 'tv'.
#   tools/atlas-tv-frames.sh [SET ...]      default sets: every games/atlas/assets/<set>/ that holds .webp frames
# Writes games/atlas/assets/<set>-720/<same name>.webp; a copy is redone only when its 1080p frame is newer.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); A="$(dirname "$HERE")/games/atlas/assets"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
[ $# -gt 0 ] || set -- cosmos dino dino-hit dino-miss dino-drift
for set in "$@"; do
  [ -d "$A/$set" ] || continue
  mkdir -p "$A/$set-720"; n=0
  for f in "$A/$set"/*.webp; do
    o="$A/$set-720/$(basename "$f")"
    [ -e "$o" ] && [ ! "$f" -nt "$o" ] && continue
    dwebp -quiet "$f" -resize 1280 720 -o "$TMP/x.png"
    cwebp -quiet -q 82 -m 6 -sharp_yuv "$TMP/x.png" -o "$o"; n=$((n + 1))
  done
  echo "$set-720: $n made, $(ls "$A/$set-720" | grep -c webp) frames, $(du -sh "$A/$set-720" | cut -f1)"
done
