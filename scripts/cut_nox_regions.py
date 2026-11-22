"""Cut named NOX poses out of ref/nox_sheet.png by region, pixel-exact.

For each region: the background is removed only where it is connected to the region
border (so white sneakers inside the outline stay), the figure is the connected blob
around a seed point on the torso (neighbouring figures / captions are dropped), edges
get soft alpha with the grey background colour removed (no halo on dark scenes).
Nothing is redrawn or recoloured.

    python3 scripts/cut_nox_regions.py            # uses ref/nox_regions.json
Writes public/nox/poses/<name>.png + manifest.json (pixel sizes, foot centre).
"""
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sheet = np.asarray(Image.open(os.path.join(ROOT, "ref", "nox_sheet.png")).convert("RGB")).astype(np.float32)
regions = json.load(open(os.path.join(ROOT, "ref", "nox_regions.json")))
out_dir = os.path.join(ROOT, "public", "nox", "poses")
os.makedirs(out_dir, exist_ok=True)
for f in os.listdir(out_dir):
    if f.endswith(".png") or f == "manifest.json":
        os.remove(os.path.join(out_dir, f))


def dilate(m):
    d = m.copy()
    d[1:] |= m[:-1]
    d[:-1] |= m[1:]
    d[:, 1:] |= m[:, :-1]
    d[:, :-1] |= m[:, 1:]
    return d


def grow(seed, allowed, max_iter=4000):
    m = seed & allowed
    for _ in range(max_iter):
        n = dilate(m) & allowed
        if (n == m).all():
            break
        m = n
    return m


manifest = {}
for name, r in regions.items():
    x0, y0, x1, y1 = r["box"]
    sx, sy = r["seed"]
    rgb = sheet[y0:y1, x0:x1]
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))
    cand_bg = dist < r.get("tol", 26)
    edge = np.zeros((h, w), bool)
    edge[0, :] = edge[-1, :] = edge[:, 0] = edge[:, -1] = True
    background = grow(edge, cand_bg)
    fg = ~background
    seed = np.zeros((h, w), bool)
    seed[sy - y0, sx - x0] = True
    figure = grow(seed, fg)
    # enclosed background pockets (e.g. between the legs), never in the sneaker zone
    ys_f = np.where(figure.any(axis=1))[0]
    shoe_line = ys_f.min() + 0.86 * (ys_f.max() - ys_f.min())
    rows = np.arange(h)[:, None] < shoe_line
    pockets = figure & (dist < 20) & rows
    core = pockets.copy()
    for _ in range(2):  # opening: drop specks thinner than ~5 px
        e = core.copy()
        e[1:] &= core[:-1]
        e[:-1] &= core[1:]
        e[:, 1:] &= core[:, :-1]
        e[:, :-1] &= core[:, 1:]
        core = e
    for _ in range(3):
        core = dilate(core) & pockets
    background = background | core
    figure = figure & ~core
    # the sheet draws a thin light outline round each figure: shave one pixel ring off
    ring = figure & dilate(background)
    figure = figure & ~ring
    # soft edge on the new boundary
    rim = figure & dilate(background | ring)
    alpha = figure.astype(np.float32)
    a_rim = np.clip((dist - 30) / 50, 0, 1)
    alpha[rim] = np.minimum(1.0, a_rim[rim] + 0.35)
    # remove the grey background from semi-transparent edge pixels (decontaminate)
    a3 = np.maximum(alpha, 0.04)[..., None]
    clean = np.where(alpha[..., None] < 0.999, (rgb - (1 - a3) * bg) / a3, rgb)
    clean = np.clip(clean, 0, 255)
    rgba = np.dstack([clean, alpha * 255]).astype(np.uint8)
    ys, xs = np.where(alpha > 0.02)
    bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = rgba[by0:by1, bx0:bx1]
    # foot centre: mean x of the figure in its lowest 6% rows
    low = alpha[by1 - max(2, int((by1 - by0) * 0.06)) : by1, bx0:bx1] > 0.5
    foot_x = float(np.where(low)[1].mean()) if low.any() else (bx1 - bx0) / 2
    Image.fromarray(crop, "RGBA").save(os.path.join(out_dir, f"{name}.png"), optimize=True)
    manifest[name] = {"w": int(bx1 - bx0), "h": int(by1 - by0), "footX": round(foot_x, 1), "sheetBox": [int(x0 + bx0), int(y0 + by0), int(x0 + bx1), int(y0 + by1)]}
    print(f"{name:14s} {bx1 - bx0}x{by1 - by0}px  foot {foot_x:.0f}")

json.dump(manifest, open(os.path.join(out_dir, "manifest.json"), "w"), indent=1)

# review sheet on the film's night colour (shows any halo)
tiles = [Image.open(os.path.join(out_dir, f"{n}.png")) for n in manifest]
H = max(t.height for t in tiles)
prev = Image.new("RGBA", (sum(t.width for t in tiles) + 40 * (len(tiles) + 1), H + 40), (20, 32, 66, 255))
x = 40
for t in tiles:
    prev.alpha_composite(t, (x, 20 + H - t.height))
    x += t.width + 40
prev.save(os.path.join(out_dir, "_preview.png"))
