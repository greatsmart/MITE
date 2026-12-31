# Moon tee

The 3D tee on `/moon-tee`, made from Smart's sketch. It is a real pattern: change a number here and the model changes with it.

| File | What it does |
| --- | --- |
| `1-sew.py` | Cuts the front and back in centimetres, sews them on a hidden body and lets the cloth hang (Blender cloth) |
| `2-finish.py` | Adds seams, turned hems, the ribbed collar, the inside print area and every stitch |
| `3-export.py` | Bakes soft shading and writes `tee.glb` |
| `prints.cjs` | Draws the panel (badge and words), the back monogram and the collar print |
| `knit.py` | Draws the cotton and rib surface |
| `build.sh` | Runs everything and writes `public/moon-tee/` |

`FlatTee.tsx` repeats the pattern numbers for the drawing on the page, so change both together. `still-2.webp` and `og-2.jpg` are screenshots of the finished page, so take them again if the look changes, under a new name: the site keeps old pictures for a while when the name stays the same.

Needs Python 3.13 with `bpy numpy scipy matplotlib pillow`, Node with `playwright @fontsource-variable/mona-sans @fontsource-variable/bodoni-moda @gltf-transform/core @gltf-transform/cli meshoptimizer`.
