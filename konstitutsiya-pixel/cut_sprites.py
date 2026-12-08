"""Cut the character sheet into transparent PNG sprites.
python3 cut_sprites.py  ->  sprites/*.png"""
import numpy as np, os, json
from PIL import Image
from scipy import ndimage

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprites')
SRC = np.array(Image.open(os.path.join(D, 'sheet.webp')).convert('RGB')).astype(np.int16)

def alpha_cut(rgb):
    """white background -> transparent (only white connected to the border)."""
    near = (rgb.min(2) > 232) & ((rgb.max(2) - rgb.min(2)) < 18)
    lab, n = ndimage.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndimage.sum(near, lab, range(n + 1))
    big = [i for i in range(1, n + 1) if sizes[i] > 350]
    bg = np.isin(lab, list(border) + big)
    bg = ndimage.binary_opening(bg, iterations=1) | bg
    a = np.where(bg, 0, 255).astype(np.uint8)
    # soften halo: pixels next to bg that are very light -> semi transparent
    edge = ndimage.binary_dilation(bg, iterations=1) & ~bg
    light = rgb.min(2) > 200
    a[edge & light] = 90
    return np.dstack([rgb.astype(np.uint8), a])

def trim(rgba):
    lab, n = ndimage.label(rgba[..., 3] > 0)
    if n > 1:
        sz = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); sz[0] = 0
        keep = sz > sz.max() * 0.04
        rgba = rgba.copy(); rgba[~keep[lab], 3] = 0
    ys, xs = np.where(rgba[..., 3] > 0)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def split_pair(y, x, w, h):
    """split a box holding two sprites at the emptiest column near the middle."""
    box = SRC[y:y + h, x:x + w]
    ink = (box.min(2) < 225).sum(0)
    mid = w // 2
    lo, hi = mid - w // 5, mid + w // 5
    c = lo + int(np.argmin(ink[lo:hi]))
    return (y, x, c, h), (y, x + c, w - c, h)

def save(name, box, maxh=None):
    y, x, w, h = box
    if maxh: h = min(h, maxh)
    rgba = trim(alpha_cut(SRC[y:y + h, x:x + w]))
    Image.fromarray(rgba, 'RGBA').save(os.path.join(D, name + '.png'))
    return rgba.shape[1], rgba.shape[0]

info = {}
# full bodies
info['S_stand'] = save('S_stand', (14, 39, 226, 552))
info['B_stand'] = save('B_stand', (13, 277, 223, 553))
info['S_cross'] = save('S_cross', (606, 11, 119, 307))
info['B_cross'] = save('B_cross', (605, 137, 120, 308))
info['S_thumbs'] = save('S_thumbs', (605, 272, 123, 308))
info['B_peace'] = save('B_peace', (604, 395, 134, 309))
info['S_sit'] = save('S_sit', (931, 22, 178, 244))
info['B_sit'] = save('B_sit', (931, 208, 180, 244))
for nm, box in [('tea', (929, 407, 293, 238)), ('pray', (930, 706, 277, 237)), ('cool', (917, 998, 305, 261))]:
    a, b = split_pair(*box)
    info['S_' + nm] = save('S_' + nm, a)
    info['B_' + nm] = save('B_' + nm, b)

# faces: 4 rows x 2 columns of cells, each cell = Sardor | Bexruzxon, label pill under them
cells = {(12, 556): 'oddiy', (12, 934): 'tabassum', (243, 557): 'kulgi', (243, 936): 'gazab',
         (459, 556): 'xafa', (458, 937): 'hayron', (683, 562): 'qisish', (683, 936): 'til'}
for (y, x), nm in cells.items():
    a, b = split_pair(y, x, 335, 168)
    info['S_f_' + nm] = save('S_f_' + nm, a)
    info['B_f_' + nm] = save('B_f_' + nm, b)
json.dump(info, open(os.path.join(D, 'sizes.json'), 'w'), indent=1)
print(json.dumps(info))
