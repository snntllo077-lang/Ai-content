"""Listlardan qahramonlarni piksel-aniq qirqib olish (rembg, birgen-portrait/isnet modeli)."""
import sys, numpy as np
from PIL import Image, ImageDraw
from rembg import remove, new_session
sess = new_session(sys.argv[1] if len(sys.argv) > 1 else "isnet-general-use")
L = Image.open('ref/leo_sheet.png').convert('RGB'); K = Image.open('ref/kai_sheet.png').convert('RGB')
R = {'leo_hero': (L, (195, 10, 570, 550)), 'leo_wave': (L, (220, 700, 410, 980)), 'leo_back': (L, (1030, 55, 1210, 335)),
     'leo_front': (L, (630, 60, 825, 335)), 'kai_hero': (K, (30, 10, 480, 1005)), 'kai_point': (K, (905, 415, 1100, 720)),
     'kai_back': (K, (820, 60, 930, 368))}
for k, (im, b) in R.items():
    c = im.crop(b)
    if k == 'kai_hero':  # chap ustundagi matnni fon rangi bilan bo'yash
        d = ImageDraw.Draw(c)
        bg = c.getpixel((5, 5))
        d.rectangle([0, 0, 135, 760], fill=bg)
    out = remove(c, session=sess, post_process_mask=True)
    a = np.array(out)
    # yarim shaffof chekka: alfa 0.06 dan pastini tozalash
    a[..., 3] = np.where(a[..., 3] < 16, 0, a[..., 3])
    ys, xs = np.where(a[..., 3] > 0)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(a).save(f'assets/{k}.png')
    print(k, a.shape[1], 'x', a.shape[0])
