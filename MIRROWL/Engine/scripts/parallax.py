"""2.5D parallax: an archival still becomes a camera move with real depth.

    .venv-qwen/bin/python -I Engine/scripts/parallax.py Projects/<slug>            # every scene with visual.parallax
    .venv-qwen/bin/python -I Engine/scripts/parallax.py Projects/<slug> --only hook  # one scene
    .venv-qwen/bin/python -I Engine/scripts/parallax.py --test in.jpg out.mp4 --move dolly --dur 5

Runs in .venv-qwen (torch + transformers). Depth comes from Depth-Anything-V2-Small (Apache-2.0,
huggingface.co/depth-anything/Depth-Anything-V2-Small-hf), relative depth only: near layers move more
than far ones, the way a real dolly or truck shot separates them. The still is never repainted: every
output pixel is a resampled pixel of the original, so the archive stays the archive (no AI-generated
content). A softened depth map makes the gaps stretch slightly instead of tearing.

Storyboard (image visuals):  "parallax": {"move": "dolly", "amount": 0.07}
    move    dolly (push in) | pull | truckLeft | truckRight | rise | fall | orbit (truck + push)
    amount  strength, 0.03 subtle ... 0.10 strong (default 0.06)
Writes Projects/<slug>/assets/px/<scene id>.mp4 (1080x1920, 30 fps, the scene's length + 0.5 s), which
Plate.tsx plays in place of the still; grade, spotlight and rack focus still apply. The clips are build
output (gitignored): rerun this after narrate.py whenever scene timings change.
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

W, H, FPS = 1080, 1920, 30
MODEL = 'depth-anything/Depth-Anything-V2-Small-hf'
_PIPE = None


def depth_of(img: Image.Image) -> np.ndarray:
    """Relative inverse depth (1 = nearest), robustly normalised, same size as the image."""
    global _PIPE
    if _PIPE is None:
        from transformers import pipeline
        _PIPE = pipeline('depth-estimation', model=MODEL, device='cpu')
    d = _PIPE(img)['predicted_depth']
    d = d.squeeze().cpu().numpy() if hasattr(d, 'cpu') else np.asarray(d)
    if d.shape != (img.height, img.width):
        d = np.asarray(Image.fromarray(d.astype(np.float32)).resize((img.width, img.height), Image.BICUBIC))
    lo, hi = np.percentile(d, 2), np.percentile(d, 98)
    return np.clip((d - lo) / max(1e-6, hi - lo), 0, 1).astype(np.float32)


def soften(d: torch.Tensor, px: int) -> torch.Tensor:
    """Grow near layers a little (so edges stretch the background, not the subject), then blur."""
    k = max(3, px | 1)
    d = F.max_pool2d(d, k, stride=1, padding=k // 2)
    sigma = px / 1.5
    r = int(3 * sigma)
    x = torch.arange(-r, r + 1, dtype=torch.float32)
    g = torch.exp(-(x ** 2) / (2 * sigma ** 2))
    g = (g / g.sum()).view(1, 1, 1, -1)
    d = F.conv2d(F.pad(d, (r, r, 0, 0), mode='replicate'), g)
    d = F.conv2d(F.pad(d, (0, 0, r, r), mode='replicate'), g.transpose(2, 3))
    return d


def ease(p: float) -> float:
    return 0.5 - 0.5 * math.cos(math.pi * min(1.0, max(0.0, p)))


def render(src: Path, out: Path, dur: float, move: str = 'dolly', amount: float = 0.06,
           focus=(0.5, 0.5), depth_png: Path | None = None) -> None:
    img = Image.open(src).convert('RGB')
    # Crop window: the 9:16 rectangle covering the image, shrunk by a margin the motion may use.
    margin = 1 + amount * 0.9
    ar = W / H
    if img.width / img.height > ar:
        cw, ch = img.height * ar, img.height
    else:
        cw, ch = img.width, img.width / ar
    cw, ch = cw / margin, ch / margin
    # Work at ~1.3x the output resolution inside the window (sharp, no aliasing, fast).
    scale = min(1.0, 1.3 * W / cw)
    if scale < 1:
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
        cw, ch = cw * scale, ch * scale
    Ws, Hs = img.width, img.height
    fx = min(max(focus[0] * Ws, cw / 2 * margin), Ws - cw / 2 * margin)
    fy = min(max(focus[1] * Hs, ch / 2 * margin), Hs - ch / 2 * margin)

    d = depth_of(img)
    if depth_png:
        Image.fromarray((d * 255).astype(np.uint8)).save(depth_png)
    dt = soften(torch.from_numpy(d)[None, None], max(3, round(0.012 * Ws)))
    st = torch.from_numpy(np.asarray(img, dtype=np.float32) / 255.0).permute(2, 0, 1)[None]

    # Output pixel grid -> source pixel coordinates (centre of window), in pixels.
    u = (torch.arange(W, dtype=torch.float32) + 0.5) / W - 0.5
    v = (torch.arange(H, dtype=torch.float32) + 0.5) / H - 0.5
    gy, gx = torch.meshgrid(v, u, indexing='ij')
    bx, by = fx + gx * cw, fy + gy * ch
    to_n = lambda x, y: torch.stack([(x / Ws) * 2 - 1, (y / Hs) * 2 - 1], dim=-1)[None]
    dd = F.grid_sample(dt, to_n(bx, by), mode='bilinear', padding_mode='border', align_corners=False)[0, 0]
    d0 = float(dd[H // 2 - 40:H // 2 + 40, W // 2 - 40:W // 2 + 40].mean())  # focal plane: the frame centre
    rel = dd - d0

    n = max(2, round(dur * FPS))
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'film',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    out.parent.mkdir(parents=True, exist_ok=True)
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    k = amount
    for i in range(n):
        e = ease(i / (n - 1))
        c = e - 0.5  # -0.5 .. 0.5: lateral moves pass through the still's own framing at mid-shot
        zoom, tx, ty = 1.0, 0.0, 0.0
        if move in ('dolly', 'orbit'):
            zoom = 1 + 0.6 * k * e
        if move == 'pull':
            zoom = 1 + 0.6 * k * (1 - e)
        # depth-dependent magnification (near grows faster than far) and translation (near moves more)
        mag = zoom * (1 + (k * 0.9 * (e if move != 'pull' else 1 - e)) * rel) if move in ('dolly', 'pull', 'orbit') else zoom
        if move in ('truckLeft', 'orbit'):
            tx = c * k * cw * (1.0 if move == 'truckLeft' else 0.7)
        if move == 'truckRight':
            tx = -c * k * cw
        if move == 'rise':
            ty = c * k * ch
        if move == 'fall':
            ty = -c * k * ch
        sx = fx + (gx * cw) / mag - tx * (0.25 + rel)
        sy = fy + (gy * ch) / mag - ty * (0.25 + rel)
        frame = F.grid_sample(st, to_n(sx, sy), mode='bicubic', padding_mode='border', align_corners=False)[0]
        ff.stdin.write((frame.clamp(0, 1).permute(1, 2, 0).numpy() * 255 + 0.5).astype(np.uint8).tobytes())
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit(f'ffmpeg failed for {out}')


def project(proj: Path, only: str | None) -> None:
    sb = json.loads((proj / 'storyboard.json').read_text())
    tl_path = proj / 'timeline.json'
    tl = {s['id']: s for s in json.loads(tl_path.read_text())['scenes']} if tl_path.exists() else {}
    for sc in sb['scenes']:
        v = sc.get('visual', {})
        px = v.get('parallax')
        if v.get('type') != 'image' or not px or (only and sc['id'] != only):
            continue
        m = tl.get(sc['id'])
        dur = (m['t1'] - m['t0'] if m else sc.get('duration', 3)) + 0.5
        if m and sc.get('shots') and sc['shots'][0].get('word'):
            # the clip plays only until the first cut: the whole move happens inside shot 0
            k = lambda w: ''.join(c for c in str(w).lower() if c.isalnum())
            cue = next((w['t0'] for w in m['words'] if k(w['w']).startswith(k(sc['shots'][0].get('word', '')))), None)
            if cue is not None:
                dur = cue - m['t0'] + 0.5
        out = proj / 'assets' / 'px' / f"{sc['id']}.mp4"
        render(proj / 'assets' / v['src'], out, dur, px.get('move', 'dolly'), px.get('amount', 0.06),
               tuple(v.get('focus', (0.5, 0.45))))
        print(f"parallax  {sc['id']:<10} {v['src']:<22} {px.get('move', 'dolly'):<10} {dur:5.2f} s -> {out.relative_to(proj)}")


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?')
    ap.add_argument('--only')
    ap.add_argument('--test', nargs=2, metavar=('IN', 'OUT'))
    ap.add_argument('--move', default='dolly')
    ap.add_argument('--amount', type=float, default=0.06)
    ap.add_argument('--dur', type=float, default=5)
    ap.add_argument('--focus', default='0.5,0.5')
    ap.add_argument('--depth-png')
    a = ap.parse_args()
    if a.test:
        render(Path(a.test[0]), Path(a.test[1]), a.dur, a.move, a.amount,
               tuple(float(x) for x in a.focus.split(',')), Path(a.depth_png) if a.depth_png else None)
    elif a.project:
        project(Path(a.project), a.only)
    else:
        ap.error('give a project folder or --test IN OUT')
