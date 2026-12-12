#!/bin/sh
# #1215 Atlas journey as a video, straight from the frames (no screen recording): 1080p, 60 fps, at Atlas's autoplay pace
# (18 old frames per second, 15 from f158 on), so 1x / 2x / 4x / 8x versions last the same time and can be compared.
#   tools/atlas-journey-video.sh DIR DENSITY OUT.mp4 [FROM=0] [TO=249]
# DIR holds fNNN.webp (+ fNNN_KK.webp in-betweens for DENSITY 2/4/8). A missing in-between is replaced by the nearest
# frame before it, so a half-finished render still makes a video.
set -eu
DIR=$(cd "$1" && pwd); D=$2; OUT=$3; FROM=${4:-0}; TO=${5:-249}
LIST=$(mktemp); STEP=$((16 / D)); last=""
i=$FROM
while [ "$i" -le "$TO" ]; do
  k=0
  while [ $k -lt 16 ]; do
    [ "$i" -eq "$TO" ] && [ $k -gt 0 ] && break
    n=$(printf f%03d "$i"); [ $k -gt 0 ] && n="${n}_$(printf %02d $k)"
    [ -e "$DIR/$n.webp" ] && last="$DIR/$n.webp"
    rate=18; [ "$i" -ge 158 ] && rate=15
    printf "file '%s'\nduration %s\n" "$last" "$(echo "scale=6; 1 / ($rate * $D)" | bc | sed "s/^\./0./")" >> "$LIST"
    k=$((k + STEP))
  done
  i=$((i + 1))
done
printf "file '%s'\n" "$last" >> "$LIST"
ffmpeg -v error -y -f concat -safe 0 -i "$LIST" -vf "fps=60,format=yuv420p" -c:v libx264 -preset slow -crf 16 -movflags +faststart "$OUT"
rm "$LIST"
echo "$OUT: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s, $(du -h "$OUT" | cut -f1)"
