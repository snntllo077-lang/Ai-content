import sys
from PIL import Image, ImageDraw
fs = sys.argv[1:]; im = [Image.open(f) for f in fs]; w, h = im[0].size; c = 3; r = (len(im) + c - 1) // c
S = Image.new('RGB', (w * c, h * r), 'white'); d = ImageDraw.Draw(S)
for i, x in enumerate(im):
    S.paste(x, ((i % c) * w, (i // c) * h)); d.text(((i % c) * w + 8, (i // c) * h + 8), fs[i].split('_')[-1][:-4] + 's', fill='red')
S.save('out/contact.png')
