#!/usr/bin/env bash
# Bina semula semua aset 3D hero ke public/3d. Guna: PYTHON=/path/ke/python3.13 blender/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${PYTHON:-python3}"
OUT=public/3d
TMP="$(mktemp -d)"
"$PYTHON" blender/hero.py still scatter 1200
"$PYTHON" blender/hero.py still block 1200
"$PYTHON" -c "
from PIL import Image
for n in ('scatter', 'block'):
    Image.open(f'/tmp/hero-{n}.png').save(f'$OUT/hero-{n}.webp', quality=80, method=6)"
"$PYTHON" blender/hero.py glb
GLTF="npx --yes @gltf-transform/cli@4"
$GLTF dedup $OUT/hero.glb "$TMP/a.glb"
$GLTF resample "$TMP/a.glb" "$TMP/b.glb" --tolerance 0.0005
$GLTF quantize "$TMP/b.glb" $OUT/hero.glb --quantize-position 14 --quantize-normal 10
rm -rf "$TMP"
ls -la $OUT
