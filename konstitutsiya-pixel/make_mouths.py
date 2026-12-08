"""Talking mouth frames: m0 closed, m1 half open, m2 open, drawn in 2-px blocks to match the pixel art."""
import numpy as np, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprites')
def blk(a, x, y, w, h, c):
    a[y:y + h, x:x + w, :3] = c; a[y:y + h, x:x + w, 3] = 255
def ellipse(a, cx, cy, rx, ry, c, step=2):
    for y in range(cy - ry, cy + ry + 1, step):
        for x in range(cx - rx, cx + rx + 1, step):
            if ((x - cx + .5) / rx) ** 2 + ((y - cy + .5) / ry) ** 2 <= 1: blk(a, x, y, step, step, c)
def make(name, box, cx, cy, rx, keep_orig_as):
    im = np.array(Image.open(os.path.join(D, name)).convert('RGBA'))
    x0, y0, x1, y1 = box
    skin = np.median(im[y1 + 2:y1 + 6, x0 + 4:x1 - 4, :3].reshape(-1, 3), 0).astype(int)
    skin2 = np.median(im[y0 - 6:y0 - 2, x0 + 4:x1 - 4, :3].reshape(-1, 3), 0).astype(int)
    base = im.copy()
    # paint mouth area with skin, vertical blend top->bottom skin
    for yy in range(y0, y1):
        t = (yy - y0) / max(1, y1 - y0 - 1)
        base[yy, x0:x1, :3] = (skin2 * (1 - t) + skin * t).astype(int)
    lip = (150, 80, 80); dark = (70, 25, 30); teeth = (250, 246, 240); tongue = (210, 90, 100); line = (95, 45, 45)
    frames = {}
    m0 = base.copy(); blk(m0, cx - rx + 2, cy, 2 * rx - 4, 2, line); blk(m0, cx - rx, cy - 2, 2, 2, line); blk(m0, cx + rx - 2, cy - 2, 2, 2, line)
    blk(m0, cx - rx // 2, cy + 2, rx, 2, lip)
    m1 = base.copy(); ellipse(m1, cx, cy + 1, rx - 2, 4, dark); blk(m1, cx - rx + 6, cy - 3, 2 * rx - 12, 2, teeth)
    m2 = base.copy(); ellipse(m2, cx, cy + 3, rx, 8, dark); blk(m2, cx - rx + 6, cy - 4, 2 * rx - 12, 3, teeth); ellipse(m2, cx, cy + 8, rx - 8, 3, tongue)
    frames = {'m0': m0, 'm1': m1, 'm2': m2}
    if keep_orig_as: frames[keep_orig_as] = im
    p = name.split('_')[0]
    for k, v in frames.items(): Image.fromarray(v, 'RGBA').save(os.path.join(D, f'{p}_{k}.png'))
make('S_f_oddiy.png', (52, 113, 90, 128), 70, 120, 16, 'm0')    # Sardor: original face is the closed mouth
make('B_f_oddiy.png', (46, 116, 86, 133), 66, 123, 17, 'm2')    # Bexruzxon: original face is the open smile
