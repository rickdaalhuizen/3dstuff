#!/bin/sh
set -eu

usage="usage: pnpm export <slug> ortho|glb"
slug=${1:?$usage}
kind=${2:?$usage}

tmp=$(mktemp -d)
python3 -B scripts/study.py "apps/$slug/src/shapes" > "$tmp/study.pipe"
mkdir -p "out/$slug"

case $kind in
  ortho)
    bob eval --strict --draw "$tmp/ortho.svg" "$tmp/study.pipe"
    rsvg-convert -z 2 -b white "$tmp/ortho.svg" | magick - "out/$slug/ortho.jpg"
    ;;
  glb)
    bob eval --strict --out "out/$slug/model.glb" "$tmp/study.pipe"
    ;;
  *)
    echo "$usage" >&2
    exit 2
    ;;
esac
