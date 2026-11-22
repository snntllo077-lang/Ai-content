"""Tile stills into one contact sheet with a caption under each (review aid, not part of the film)."""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

index, out, cols = sys.argv[1], sys.argv[2], int(sys.argv[3])
items = json.load(open(index))
ims = [Image.open(i["file"]).convert("RGB") for i in items]
w, h = ims[0].size
cap = 34
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w + (cols + 1) * 12, rows * (h + cap) + (rows + 1) * 12), (20, 16, 13))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 20)
except OSError:
    font = ImageFont.load_default()
for k, (im, it) in enumerate(zip(ims, items)):
    r, c = divmod(k, cols)
    x = 12 + c * (w + 12)
    y = 12 + r * (h + cap + 12)
    sheet.paste(im, (x, y))
    draw.text((x + 4, y + h + 6), it["label"], fill=(242, 169, 59), font=font)
sheet.save(out, optimize=True)
