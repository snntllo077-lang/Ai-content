"""Leo ekranidagi ko'k ko'z/og'izni topish, ularni o'chirib 'bo'sh ekran' versiyasini yasash."""
import json, numpy as np

def gblur(x, r):
    """3 marta box blur ~ Gauss (float massiv)."""
    r = max(1, int(r))
    for _ in range(3):
        for ax in (0, 1):
            p = np.pad(x, [(r + 1, r)] * 1 + [(0, 0)] if ax == 0 else [(0, 0), (r + 1, r)], mode='edge')
            c = np.cumsum(p, axis=ax)
            x = ((c[2 * r + 1:] - c[:-2 * r - 1]) if ax == 0 else (c[:, 2 * r + 1:] - c[:, :-2 * r - 1])) / (2 * r + 1)
    return x
from PIL import Image, ImageFilter
from collections import deque

def blobs(mask):
    H, W = mask.shape; seen = np.zeros_like(mask, bool); out = []
    for y in range(H):
        for x in range(W):
            if mask[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        ny, nx = cy+dy, cx+dx
                        if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; q.append((ny, nx))
                out.append(np.array(pts))
    return out

info = {}
for name in ['leo_hero', 'leo_wave', 'leo_front']:
    im = Image.open(f'assets/{name}.png').convert('RGBA'); a = np.array(im).astype(np.int32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    core = (b > 170) & (g > 120) & (b - r > 70) & (al > 200)
    bl = sorted([p for p in blobs(core) if len(p) > 12], key=len, reverse=True)[:3]
    feats = []
    for p in bl:
        ys, xs = p[:, 0], p[:, 1]
        feats.append(dict(cx=float(xs.mean()), cy=float(ys.mean()), w=float(xs.max()-xs.min()+1), h=float(ys.max()-ys.min()+1), n=len(p)))
    feats.sort(key=lambda f: -f['n'])
    eyes = sorted(feats[:2], key=lambda f: f['cx']); mouth = feats[2] if len(feats) > 2 else None
    # o'chirish: ko'k + uning nuri (kengaytirilgan niqob) -> ekranning qora rangi
    glow = (b - r > 25) & (b > 60) & (al > 200)
    m = Image.fromarray((glow * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    mm = np.array(m) > 0
    # faqat ko'z/og'iz atrofida (tanadagi ko'kish akslar tegilmaydi)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    near = np.zeros_like(mm)
    for f in feats:
        rad = max(f['w'], f['h']) * 1.1 + 6
        near |= (xx - f['cx']) ** 2 + (yy - f['cy']) ** 2 < rad ** 2
    mm &= near
    scr = (al > 200) & (r < 40) & (g < 40) & (b < 55) & ~mm
    col = np.median(a[scr][:, :3], axis=0) if scr.sum() else np.array([12, 14, 20])
    # normallashgan konvolyutsiya bilan to'ldirish (inpaint): atrofdagi ekran rangi va gradienti saqlanadi
    known = ((al > 200) & ~mm & (a[..., :3].sum(-1) < 150)).astype(np.float32)
    rgb = a[..., :3].astype(np.float32)
    fill = rgb.copy()
    for rad in (4, 8, 16, 28):
        num = np.stack([gblur(rgb[..., c] * known, rad) for c in range(3)], -1)
        den = gblur(known, rad)[..., None]
        est = num / np.maximum(den, 1e-4)
        todo = mm & (den[..., 0] > 0.02) & (fill.sum(-1) >= 0)
        fill[todo] = est[todo]
        known = np.maximum(known, (mm & (den[..., 0] > 0.02)).astype(np.float32) * 0.5)
        rgb = np.where(mm[..., None], fill, rgb)
    o2 = a.copy(); o2[..., :3] = np.clip(fill, 0, 255).astype(np.int32)
    o2 = o2.astype(np.uint8)
    Image.fromarray(o2).save(f'assets/{name}_blank.png')
    info[name] = dict(w=im.width, h=im.height, eyes=eyes, mouth=mouth, screen=[int(c) for c in col])
    print(name, json.dumps(info[name]))
json.dump(info, open('assets/leo_faces.json', 'w'), indent=1)
