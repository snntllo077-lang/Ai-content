"""Mars's limb at true scale: the plate under altitude graphics ("226 km planned, 57 km actual").

    .venv/bin/python -I Engine/scripts/planet.py Projects/<slug> --dur 10      # -> assets/px/mars-limb.mp4

The planet is rendered, not painted: a sphere of Mars's mean radius (3,389.5 km) is drawn at KM_PX
pixels per kilometre, so a line drawn h km above the limb in Remotion sits exactly h km above it here
(the TextLayer kind "pass" uses the same constants). The surface is NASA/USGS Viking MDIM 2.1 colour
mosaic (public domain): a 3840 px copy of the global mosaic from Commons (assets/mars-map.jpg) as fallback, and
NASA Mars Trek tiles of the same mosaic (trek.nasa.gov, 232 m/px layer) for the part in frame, cached
in Projects/<slug>/raw/trek/. The planet turns slowly under the camera; the limb never moves.
The atmosphere glow is an illustration (exponential haze, ~11 km scale height), not data: label the
scene ILLUSTRATION. Writes Projects/<slug>/assets/<out> (default px/mars-limb.mp4; 1080x1920, 30 fps,
H.264): build output like the parallax clips. assets/px/ is gitignored; re-run this script to restore it.
"""
import argparse
import math
import subprocess
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

W, H, FPS = 1080, 1920, 30
R_KM = 3389.5          # Mars mean radius
KM_PX = 2.6            # pixels per km: 80 km and 57 km must be visibly apart
LIMB_Y = 1180          # y of the limb at the frame's centre column
TREK = 'https://trek.nasa.gov/tiles/Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m/1.0.0/default/default028mm'
UA = 'MIRROWL-archive-fetcher/1.0 (documentary research; python-urllib)'
Image.MAX_IMAGE_PIXELS = None


def geometry(lat0: float, lon0: float):
    """lat/lon (deg) of every pixel on the planet, and the planet mask; the patch centre faces lat0/lon0."""
    rp = R_KM * KM_PX
    cx, cy = W / 2, LIMB_Y + rp
    x = np.arange(W, dtype=np.float64) + 0.5
    y = np.arange(H, dtype=np.float64) + 0.5
    gx, gy = np.meshgrid(x, y)
    dx, dy = (gx - cx) / rp, (cy - gy) / rp
    r2 = dx * dx + dy * dy
    mask = r2 < 1
    Z = np.sqrt(np.clip(1 - r2, 0, 1))
    # tilt so the middle of the visible ground faces the viewer
    ym = (cy - (LIMB_Y + (H - LIMB_Y) / 2)) / rp
    a = math.atan2(ym, math.sqrt(1 - ym * ym))
    Yp = dy * math.cos(a) - Z * math.sin(a)
    Zp = dy * math.sin(a) + Z * math.cos(a)
    la, lo = math.radians(lat0), math.radians(lon0)
    e = np.array([-math.sin(lo), math.cos(lo), 0.0])
    n = np.array([-math.sin(la) * math.cos(lo), -math.sin(la) * math.sin(lo), math.cos(la)])
    u = np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])
    b = dx[..., None] * e + Yp[..., None] * n + Zp[..., None] * u
    lat = np.degrees(np.arcsin(np.clip(b[..., 2], -1, 1)))
    lon = np.degrees(np.arctan2(b[..., 1], b[..., 0]))
    r = np.sqrt(r2) * rp
    return lat, lon, mask, Z, dx, dy, r


def trek_patch(cache: Path, lat_lo, lat_hi, lon_lo, lon_hi, level=6):
    """Mosaic of Trek tiles covering the box, with its georeference (deg/px, top-left)."""
    ppd = 512 * 2 ** level / 360.0
    c0, c1 = int((lon_lo + 180) * ppd // 256), int((lon_hi + 180) * ppd // 256)
    r0, r1 = int((90 - lat_hi) * ppd // 256), int((90 - lat_lo) * ppd // 256)
    cache.mkdir(parents=True, exist_ok=True)
    mos = Image.new('RGB', ((c1 - c0 + 1) * 256, (r1 - r0 + 1) * 256))
    got = 0
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            f = cache / f'{level}_{r}_{c}.jpg'
            if not f.exists():
                req = urllib.request.Request(f'{TREK}/{level}/{r}/{c}.jpg', headers={'User-Agent': UA})
                for k in range(5):  # the tile server resets a connection now and then: back off and retry
                    try:
                        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
                        break
                    except OSError:
                        if k == 4:
                            raise
                        time.sleep(2 * 2 ** k)
                got += 1
                time.sleep(0.1)
            mos.paste(Image.open(f).convert('RGB'), ((c - c0) * 256, (r - r0) * 256))
    print(f'trek level {level}: rows {r0}-{r1}, cols {c0}-{c1} ({got} downloaded)')
    return np.asarray(mos, dtype=np.float32) / 255, ppd, -180 + c0 * 256 / ppd, 90 - r0 * 256 / ppd


def bilinear(img, fx, fy):
    h, w = img.shape[:2]
    fx = np.clip(fx, 0, w - 1.001)
    fy = np.clip(fy, 0, h - 1.001)
    x0, y0 = fx.astype(np.int32), fy.astype(np.int32)
    ax, ay = (fx - x0)[..., None], (fy - y0)[..., None]
    a = img[y0, x0] * (1 - ax) + img[y0, x0 + 1] * ax
    b = img[y0 + 1, x0] * (1 - ax) + img[y0 + 1, x0 + 1] * ax
    return a * (1 - ay) + b * ay


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--out', default='px/mars-limb.mp4')
    ap.add_argument('--dur', type=float, default=9)
    ap.add_argument('--lat', type=float, default=-2.0)    # ground in frame: Valles Marineris near the bottom
    ap.add_argument('--lon', type=float, default=-72.0)
    ap.add_argument('--spin', type=float, default=0.3)    # deg/s of longitude drift under the camera
    ap.add_argument('--level', type=int, default=6)
    a = ap.parse_args()
    proj = Path(a.project)

    lat, lon, mask, Z, dx, dy, r = geometry(a.lat, a.lon)
    gm = np.asarray(Image.open(proj / 'assets' / 'mars-map.jpg').convert('RGB'), dtype=np.float32) / 255
    gppd = gm.shape[1] / 360.0
    span = a.spin * a.dur
    la_v, lo_v = lat[mask], lon[mask]
    # Trek tiles for everything in frame (the global map is only a fallback outside the patch)
    near = Z[mask] > 0.0
    patch, ppd, lon_tl, lat_tl = trek_patch(proj / 'raw' / 'trek', la_v[near].min() - 0.5, la_v[near].max() + 0.5,
                                            lo_v[near].min() - 0.5, lo_v[near].max() + span + 0.5, a.level)
    ph, pw = patch.shape[:2]

    # light: sun high and to the left, slightly behind the camera; limb darkening + haze toward the horizon
    sun = np.array([-0.45, 0.55, 0.70]); sun /= np.linalg.norm(sun)
    nz = Z[mask]
    lam = np.clip(dx[mask] * sun[0] + dy[mask] * sun[1] + nz * sun[2], 0, 1)
    shade = (0.25 + 0.95 * lam ** 0.8)[:, None]
    haze_col = np.array([0.80, 0.62, 0.50], dtype=np.float32)
    haze = np.exp(-nz / 0.045)[:, None] * 0.85
    # sky: atmosphere glow above the limb (illustrative, ~11 km scale height) and a few faint stars
    hkm = (r - R_KM * KM_PX) / KM_PX
    sky = np.zeros((H, W, 3), np.float32)
    above = ~mask
    g = np.where(above, 0.55 * np.exp(-hkm / 11.0) + 0.10 * np.exp(-hkm / 45.0), 0)[..., None]
    sky += g * np.array([0.86, 0.66, 0.52], np.float32)
    rng = np.random.default_rng(7)
    n_st = 260
    sx, sy = rng.integers(0, W, n_st), rng.integers(0, LIMB_Y - 260, n_st)
    sb = rng.random(n_st) ** 3 * 0.55
    for x, y, v in zip(sx, sy, sb):
        sky[y, x] += v
        if v > 0.3:
            for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                sky[y + ddy, x + ddx] += v * 0.3
    sky[~above] = 0

    out = proj / 'assets' / a.out
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'film', '-pix_fmt', 'yuv420p',
           '-movflags', '+faststart', str(out)]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = round(a.dur * FPS)
    # anti-aliased limb edge: coverage from the signed distance to the circle
    cov = np.clip((R_KM * KM_PX - r) + 0.5, 0, 1)[..., None]
    for i in range(n):
        lo_t = lo_v - a.spin * i / FPS  # the planet turns west-to-east under a fixed camera
        lo_t = (lo_t + 180) % 360 - 180
        base = bilinear(gm, (lo_t + 180) * gppd - 0.5, (90 - la_v) * gppd - 0.5)
        fx, fy = (lo_t - lon_tl) * ppd - 0.5, (lat_tl - la_v) * ppd - 0.5
        inside = ((fx >= 0) & (fx < pw - 1) & (fy >= 0) & (fy < ph - 1))[:, None]
        hi = bilinear(patch, fx, fy)
        col = np.where(inside, hi, base)
        col = col * shade
        col = col * (1 - haze) + haze_col * haze * (0.35 + 0.65 * lam[:, None])
        frame = sky.copy()
        planet = np.zeros((H, W, 3), np.float32)
        planet[mask] = col
        frame = planet * cov + frame * (1 - cov)
        ff.stdin.write((np.clip(frame, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())
    ff.stdin.close()
    if ff.wait() != 0:
        raise SystemExit('ffmpeg failed')
    print(f'planet  {out}  {a.dur:.1f} s  limb y={LIMB_Y}  {KM_PX} px/km  centre lat {a.lat} lon {a.lon}')


if __name__ == '__main__':
    main()
