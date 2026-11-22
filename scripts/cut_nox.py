"""Cut NOX poses out of ref/nox_sheet.png WITHOUT redrawing anything.

Every separate figure on the sheet becomes a transparent PNG in public/nox/poses/.
The pixels are copied 1:1 from the sheet; only the background is keyed out.

    python3 scripts/cut_nox.py                       # pose_01.png, pose_02.png, ...
    python3 scripts/cut_nox.py --names arms_open,finger_up,front,pointing,hands_pockets
    python3 scripts/cut_nox.py --min-area 0.02 --tol 40

The film uses the names "arms_open" (intro) and "finger_up" (on «Как?»); any other
name falls back to the first pose. Check public/nox/poses/_preview.png after cutting.
Requires only Pillow + numpy.
"""
import argparse
import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument("--sheet", default=os.path.join(ROOT, "ref", "nox_sheet.png"))
ap.add_argument("--out", default=os.path.join(ROOT, "public", "nox", "poses"))
ap.add_argument("--names", default="", help="comma-separated names, in reading order (left->right, top->bottom)")
ap.add_argument("--tol", type=float, default=36.0, help="colour distance from the background that counts as figure")
ap.add_argument("--min-area", type=float, default=0.015, help="minimum component area as a fraction of the sheet")
ap.add_argument("--min-aspect", type=float, default=0.9, help="minimum height/width (drops caption text strips)")
args = ap.parse_args()

if not os.path.exists(args.sheet):
    raise SystemExit(f"missing {args.sheet}: put the NOX reference sheet there first")

im = Image.open(args.sheet).convert("RGBA")
rgba = np.asarray(im).astype(np.int16)
H, W = rgba.shape[:2]

if (rgba[..., 3] < 250).mean() > 0.05:
    mask = rgba[..., 3] > 16  # sheet already has transparency
else:
    border = np.concatenate([rgba[0, :, :3], rgba[-1, :, :3], rgba[:, 0, :3], rgba[:, -1, :3]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgba[..., :3] - bg) ** 2).sum(-1))
    mask = dist > args.tol

# close small gaps (outlines vs fills) on a working copy, label on a downscaled grid
m_img = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
scale = max(1, int(max(W, H) / 700))
small = np.asarray(m_img.resize((W // scale, H // scale), Image.NEAREST)) > 0
h, w = small.shape
labels = np.zeros((h, w), np.int32)
comps = []
for y in range(h):
    for x in range(w):
        if small[y, x] and not labels[y, x]:
            lab = len(comps) + 1
            q = deque([(y, x)])
            labels[y, x] = lab
            x0 = x1 = x
            y0 = y1 = y
            n = 0
            while q:
                cy, cx = q.popleft()
                n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < h and 0 <= nx < w and small[ny, nx] and not labels[ny, nx]:
                        labels[ny, nx] = lab
                        q.append((ny, nx))
            comps.append((lab, n, x0, y0, x1, y1))

keep = []
for lab, n, x0, y0, x1, y1 in comps:
    bw, bh = (x1 - x0 + 1), (y1 - y0 + 1)
    if n / (h * w) < args.min_area or bh / max(1, bw) < args.min_aspect:
        continue
    keep.append((lab, x0, y0, x1, y1))
# reading order: rows (by top), then left -> right
keep.sort(key=lambda c: (round(c[2] / (h / 4)), c[1]))
names = [s.strip() for s in args.names.split(",") if s.strip()]
os.makedirs(args.out, exist_ok=True)
for f in os.listdir(args.out):
    if f.endswith(".png"):
        os.remove(os.path.join(args.out, f))

saved = []
for i, (lab, x0, y0, x1, y1) in enumerate(keep):
    comp = labels == lab
    comp_full = np.asarray(Image.fromarray((comp * 255).astype(np.uint8)).resize((W, H), Image.NEAREST)) > 0
    region = comp_full & mask
    X0, Y0, X1, Y1 = x0 * scale, y0 * scale, min(W, (x1 + 1) * scale), min(H, (y1 + 1) * scale)
    crop = np.asarray(im)[Y0:Y1, X0:X1].copy()
    alpha = Image.fromarray((region[Y0:Y1, X0:X1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    crop[..., 3] = np.minimum(crop[..., 3], np.asarray(alpha))
    name = names[i] if i < len(names) else f"pose_{i + 1:02d}"
    out = Image.fromarray(crop, "RGBA")
    out = out.crop(out.getbbox())
    out.save(os.path.join(args.out, f"{name}.png"))
    saved.append((name, out))

if not saved:
    raise SystemExit("no figures found: adjust --tol / --min-area")

# preview (review aid, not used by the film)
th = 360
tiles = [o.resize((max(1, int(o.width * th / o.height)), th)) for _, o in saved]
pw = sum(t.width for t in tiles) + 24 * (len(tiles) + 1)
prev = Image.new("RGBA", (pw, th + 70), (20, 32, 66, 255))
d = ImageDraw.Draw(prev)
x = 24
for (name, _), t in zip(saved, tiles):
    prev.alpha_composite(t, (x, 16))
    d.text((x, th + 30), name, fill=(242, 169, 59, 255))
    x += t.width + 24
prev.save(os.path.join(args.out, "_preview.png"))
print(f"saved {len(saved)} poses -> {os.path.relpath(args.out, ROOT)}: {', '.join(n for n, _ in saved)}")
