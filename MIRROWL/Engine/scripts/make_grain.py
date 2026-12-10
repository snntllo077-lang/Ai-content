"""8 tileable 512x512 film-grain tiles (soft gaussian noise around mid-grey) for overlay blending."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)
for i in range(8):
    n = rng.normal(128, 38, (512, 512)).clip(0, 255).astype(np.uint8)
    Image.fromarray(n, 'L').filter(ImageFilter.GaussianBlur(0.6)).convert('RGB').save(out / f'g{i}.png')
print('grain tiles ->', out)
