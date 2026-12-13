"""Ekranga proyeksiya qilinadigan kadrlar: kino countdown (3-2-1) va sarlavha kartasi."""
import math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W, H = 1200, 1060
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'projection'); os.makedirs(OUT, exist_ok=True)
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
STUDIO, NAME = 'HD STUDIO', 'LUTFULLO IBROGIMOV'
barlow = lambda s, w=500: ImageFont.truetype(f'{F}/barlow-condensed-latin-{w}-normal.ttf', s)

def spaced(d, xy, text, font, fill, track):
    # harflar orasini kengaytirib, markazga tekislab yozadi (thriller titr uslubi)
    ws = [d.textlength(ch, font=font) for ch in text]; tw = sum(ws) + track * (len(text) - 1)
    x = xy[0] - tw / 2
    for ch, w in zip(text, ws):
        d.text((x, xy[1]), ch, font=font, fill=fill, anchor='lm'); x += w + track
rnd = random.Random(7)

def film_dirt(img, f, amount=1.0):
    d = ImageDraw.Draw(img); r = random.Random(f * 31)
    for _ in range(int(6 * amount)):
        x, y = r.randrange(W), r.randrange(H); s = r.randint(1, 4)
        d.ellipse([x, y, x + s, y + s], fill=(r.choice([10, 240]),) * 3)
    if r.random() < 0.35 * amount:
        x = r.randrange(W); d.line([x, 0, x + r.randint(-20, 20), H], fill=(220, 215, 200), width=1)
    return img

def vignette(img, k=0.55):
    v = Image.new('L', (W, H), 0); dv = ImageDraw.Draw(v)
    for i in range(40):
        t = i / 40; dv.ellipse([-W * 0.25 * (1 - t), -H * 0.25 * (1 - t), W + W * 0.25 * (1 - t), H + H * 0.25 * (1 - t)], fill=int(255 * (1 - k + k * t)))
    v = v.filter(ImageFilter.GaussianBlur(60))
    return ImageChops.multiply(img, Image.merge('RGB', (v, v, v)))

def countdown(n, p, f):
    img = Image.new('RGB', (W, H), (150, 140, 125)); d = ImageDraw.Draw(img)
    cx, cy = W // 2, H // 2
    # aylanuvchi sektor
    d.pieslice([cx - 700, cy - 700, cx + 700, cy + 700], -90, -90 + 360 * p, fill=(105, 98, 88))
    d.line([0, cy, W, cy], fill=(30, 28, 25), width=4); d.line([cx, 0, cx, H], fill=(30, 28, 25), width=4)
    for r in (300, 380):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(245, 240, 230), width=10)
    fn = barlow(460, 600)
    d.text((cx, cy + 10), str(n), font=fn, fill=(20, 18, 16), anchor='mm')
    return vignette(film_dirt(img, f), 0.5)

def title(a, f):
    img = Image.new('RGB', (W, H), (8, 7, 10)); d = ImageDraw.Draw(img)
    jx, jy = rnd.randint(-2, 2), rnd.randint(-2, 2)
    cx, cy = W // 2 + jx, H // 2 + jy - 40
    c = lambda v: tuple(int(x * a) for x in v)
    spaced(d, (cx, cy), STUDIO, barlow(200, 600), c((246, 240, 230)), 34)
    lw = int(300 * min(1, a * 1.2)); d.line([cx - lw, cy + 125, cx + lw, cy + 125], fill=c((185, 170, 225)), width=2)
    spaced(d, (cx, cy + 180), 'OPERATOR', barlow(30, 300), c((175, 165, 205)), 14)
    spaced(d, (cx, cy + 232), NAME, barlow(56, 500), c((236, 230, 220)), 12)
    glow = img.filter(ImageFilter.GaussianBlur(14))
    img = ImageChops.add(img, ImageChops.multiply(glow, Image.new('RGB', (W, H), (110, 100, 140))))
    return vignette(film_dirt(img, f, 0.6), 0.6)

for f in range(1, 217):
    if f <= 8: img = Image.new('RGB', (W, H), (235, 228, 215) if f % 3 else (30, 28, 25))
    elif f <= 80:
        k = f - 9; n = 3 - k // 24; img = countdown(n, (k % 24) / 24, f)
    elif f <= 92: img = film_dirt(Image.new('RGB', (W, H), (6, 6, 6)), f, 2)
    else: img = title(min(1.0, (f - 92) / 14), f)
    img.save(f'{OUT}/{f:04d}.png')
print('ok')
