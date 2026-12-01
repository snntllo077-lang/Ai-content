"""Qirqilgan rasmlarni 2x Lanczos + unsharp bilan kattalashtirish (yaqin planlar tiniqroq chiqishi uchun)."""
import glob, os
from PIL import Image, ImageFilter
os.makedirs('assets/hi', exist_ok=True)
for f in glob.glob('assets/*.png'):
    im = Image.open(f).convert('RGBA')
    big = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    rgb = big.convert('RGB').filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
    out = rgb.convert('RGBA'); out.putalpha(big.getchannel('A'))
    out.save('assets/hi/' + os.path.basename(f))
    print(os.path.basename(f), out.size)
