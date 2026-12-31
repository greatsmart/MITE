#!/bin/sh
# Run from a scratch folder that has the Python and Node packages from README.md. PYTHON can point to a virtual environment.
set -e
src=$(cd "$(dirname "$0")" && pwd); out=$src/../../public/moon-tee; py=${PYTHON:-python3}
cp "$src"/*.py "$src"/*.cjs "$src"/*.mjs "$src"/logo.jpg .
[ -f sim.npz ] || $py 1-sew.py 1.1 64 1.6
$py 2-finish.py
$py 3-export.py
node prints.cjs
$py knit.py
npx gltf-transform quantize tee.glb q.glb --quantize-position 16 --quantization-volume scene --quantize-normal 10 --quantize-texcoord 14 --quantize-color 8
node compress.mjs "$out/moon-tee.glb"
$py - "$out" <<'P'
import sys
from PIL import Image
for name, mode, q in (('panel', 'RGB', 86), ('patch', 'RGB', 88), ('neck', 'RGBA', 90), ('knit-n', 'RGB', 88), ('rib-n', 'RGB', 88)):
    Image.open(name + '.png').convert(mode).save(f'{sys.argv[1]}/{name}.webp', quality=q, method=6)
P
