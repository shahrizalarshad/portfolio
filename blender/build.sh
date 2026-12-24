#!/usr/bin/env bash
# Bina semula semua aset 3D ke public/3d. Guna: PYTHON=/path/ke/python3.13 blender/build.sh [glb|stills]
set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${PYTHON:-python3}"
GLTF="${GLTF:-npx --yes @gltf-transform/cli@4}"
OUT=public/3d
WHAT="${1:-all}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

if [ "$WHAT" != stills ]; then
  "$PYTHON" blender/hero.py glb
  "$PYTHON" blender/hero.py glb tall
  for n in phone bouquet map outro; do "$PYTHON" blender/work.py glb "$n"; done
  # meshopt: kira-kira separuh saiz, dan browser buka semula dengan cepat
  for n in hero hero-tall phone bouquet map outro; do
    $GLTF dedup "$OUT/$n.glb" "$TMP/$n.a.glb"
    $GLTF resample "$TMP/$n.a.glb" "$TMP/$n.b.glb" --tolerance 0.0005
    $GLTF meshopt "$TMP/$n.b.glb" "$OUT/$n.glb" --level medium
  done
fi

if [ "$WHAT" != glb ]; then
  for n in scatter block tiles tiles-tall; do "$PYTHON" blender/hero.py still "$n" 1200; done
  for n in phone bouquet map; do "$PYTHON" blender/work.py still "$n" 1200; done
  "$PYTHON" -c "
from PIL import Image
for src, dst in [(f'hero-{n}', f'hero-{n}') for n in ('scatter', 'block', 'tiles', 'tiles-tall')] + [(f'work-{n}', n) for n in ('phone', 'bouquet', 'map')]:
    Image.open(f'/tmp/{src}.png').save(f'$OUT/{dst}.webp', quality=80, method=6)"
fi
ls -la "$OUT"
