#!/bin/sh
# encode.sh <name> <folder of frames> [AV1 quality] [H.264 quality]
set -eu
films="$(dirname "$0")/../../public/landing/films"
frames="-framerate 30 -i $2/%04d.png"
colour="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
matrix="scale=out_color_matrix=bt709:out_range=tv"

# shellcheck disable=SC2086
ffmpeg -v error -y $frames -vf "$matrix,format=yuv420p10le" $colour \
  -c:v libsvtav1 -preset 3 -crf "${3:-36}" -g 300 \
  -svtav1-params tune=0 -an "$films/$1.webm"
# shellcheck disable=SC2086
ffmpeg -v error -y $frames -vf "$matrix,format=yuv420p" $colour \
  -c:v libx264 -preset veryslow -tune animation -crf "${4:-24}" \
  -movflags +faststart -an "$films/$1.mp4"
ffmpeg -v error -y -i "$2/0000.png" -c:v libwebp -quality 82 \
  -compression_level 6 "$films/$1.webp"
ls -l "$films/$1".*
