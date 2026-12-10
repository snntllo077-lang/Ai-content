"""Cut the MIRROWL owl mark and wordmark out of the master banner, pixel-exact (no redraw).

    python3 Brand_Assets/tools/cut_logo.py

Input : Brand_Assets/source/youtube-banner-2560x1440.png  (the approved banner)
Output: Brand_Assets/logo/owl-mark.png        RGBA, owl only
        Brand_Assets/logo/wordmark.png        RGBA, "MIRROWL" only
        Brand_Assets/logo/logo.json           seam x (gold|silver split), sizes
        Brand_Assets/logo/_preview.png        both cut-outs on black, grey and ivory for QC

Keying: the banner is near-black behind the logo. Alpha comes from luminance (soft ramp),
limited to a dilated mask around the bright strokes so faint map lights never leak in.
Colour is un-premultiplied against black so the cut-out composites cleanly on any dark plate.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'source' / 'youtube-banner-2560x1440.png'
OUT = ROOT / 'logo'

# Boxes in banner pixels (x0, y0, x1, y1), measured from the 2560x1440 master.
BOX_OWL = (540, 500, 890, 870)
BOX_WORD = (962, 588, 1940, 734)

LO, HI = 34, 118      # luminance ramp for alpha
CORE = 128            # what counts as a stroke pixel
GROW = 7              # px of halo kept around strokes


def dilate(m: np.ndarray, r: int) -> np.ndarray:
    out = m.copy()
    for _ in range(r):
        n = out.copy()
        n[1:, :] |= out[:-1, :]
        n[:-1, :] |= out[1:, :]
        n[:, 1:] |= out[:, :-1]
        n[:, :-1] |= out[:, 1:]
        out = n
    return out


def drop_specks(core: np.ndarray, min_px: int) -> np.ndarray:
    """Remove connected components smaller than min_px (4-connectivity, iterative flood)."""
    h, w = core.shape
    seen = np.zeros_like(core)
    keep = np.zeros_like(core)
    ys, xs = np.nonzero(core)
    for y0, x0 in zip(ys, xs):
        if seen[y0, x0]:
            continue
        stack = [(y0, x0)]
        seen[y0, x0] = True
        comp = []
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and core[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        if len(comp) >= min_px:
            for y, x in comp:
                keep[y, x] = True
    return keep


def cut(img: np.ndarray, box, min_px: int) -> np.ndarray:
    x0, y0, x1, y1 = box
    rgb = img[y0:y1, x0:x1].astype(np.float32)
    lum = rgb.max(axis=2)
    core = drop_specks(lum > CORE, min_px)
    region = dilate(core, GROW)
    alpha = np.clip((lum - LO) / (HI - LO), 0, 1) * region
    # un-premultiply against black
    col = np.where(alpha[..., None] > 1e-3, rgb / np.maximum(alpha[..., None], 1e-3), 0)
    col = np.clip(col, 0, 255)
    rgba = np.dstack([col, alpha * 255]).astype(np.uint8)
    # trim to content + 4 px
    ys, xs = np.nonzero(rgba[..., 3] > 4)
    return rgba[max(ys.min() - 4, 0): ys.max() + 5, max(xs.min() - 4, 0): xs.max() + 5]


def seam_x(rgba: np.ndarray) -> int:
    """Column where the owl turns from gold (saturated) to silver (neutral)."""
    rgb = rgba[..., :3].astype(np.float32)
    a = rgba[..., 3] > 200
    sat = (rgb.max(2) - rgb.min(2)) / np.maximum(rgb.max(2), 1)
    w = rgba.shape[1]
    score = []
    for x in range(w):
        col = a[:, x]
        score.append(sat[col, x].mean() if col.sum() > 3 else np.nan)
    score = np.array(score)
    gold = np.nan_to_num(score, nan=0) > 0.25
    # last gold column in the middle third
    mid = range(w // 3, 2 * w // 3)
    last = max((x for x in mid if gold[x]), default=w // 2)
    return int(last + 1)


def word_split(rgba: np.ndarray) -> int:
    """x between MIRR (silver) and OWL (gold): middle of the gap before the first gold letter."""
    rgb = rgba[..., :3].astype(np.float32)
    ink = rgba[..., 3] > 200
    sat = (rgb.max(2) - rgb.min(2)) / np.maximum(rgb.max(2), 1)
    w = rgba.shape[1]
    runs, s = [], None
    for x in range(w):
        on = ink[:, x].sum() > 3
        if on and s is None:
            s = x
        if not on and s is not None:
            runs.append((s, x - 1))
            s = None
    if s is not None:
        runs.append((s, w - 1))
    for i, (x0, x1) in enumerate(runs):
        m = ink[:, x0:x1 + 1]
        if sat[:, x0:x1 + 1][m].mean() > 0.3 and i > 0:
            return int((runs[i - 1][1] + x0) // 2)
    return w // 2


def main():
    img = np.asarray(Image.open(SRC).convert('RGB'))
    assert img.shape[:2] == (1440, 2560), f'unexpected banner size {img.shape}'
    OUT.mkdir(parents=True, exist_ok=True)
    owl = cut(img, BOX_OWL, min_px=400)
    word = cut(img, BOX_WORD, min_px=300)
    Image.fromarray(owl).save(OUT / 'owl-mark.png', optimize=True)
    Image.fromarray(word).save(OUT / 'wordmark.png', optimize=True)
    seam = seam_x(owl)
    meta = {
        'source': 'source/youtube-banner-2560x1440.png',
        'owl': {'w': owl.shape[1], 'h': owl.shape[0], 'seamX': seam, 'seamRatio': round(seam / owl.shape[1], 4)},
        'wordmark': {'w': word.shape[1], 'h': word.shape[0], 'splitX': word_split(word)},
        'note': 'Pixel-exact cut-outs. Native size is the maximum clean display size; do not upscale more than 1.25x.',
    }
    (OUT / 'logo.json').write_text(json.dumps(meta, indent=2))

    # QC preview: each cut-out on black, mid-grey and ivory
    tiles = []
    for bg in ((5, 5, 5), (60, 60, 60), (232, 227, 216)):
        canvas = Image.new('RGBA', (owl.shape[1] + word.shape[1] + 60, max(owl.shape[0], word.shape[0]) + 40), bg + (255,))
        canvas.alpha_composite(Image.fromarray(owl), (20, 20))
        canvas.alpha_composite(Image.fromarray(word), (owl.shape[1] + 40, 20 + (owl.shape[0] - word.shape[0]) // 2))
        tiles.append(canvas)
    sheet = Image.new('RGBA', (tiles[0].width, sum(t.height for t in tiles)))
    y = 0
    for t in tiles:
        sheet.paste(t, (0, y))
        y += t.height
    sheet.convert('RGB').save(OUT / '_preview.png')
    print(json.dumps(meta, indent=2))


if __name__ == '__main__':
    main()
