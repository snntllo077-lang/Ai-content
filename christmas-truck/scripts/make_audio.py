"""Sound design for the commercial, synthesised from scratch (no samples, no licensing issues).

Layers, all timed to the picture (15 s):
  - diesel engine rumble that swells as the rig charges the lens (0-6 s), then settles alongside
  - tyre hiss on wet snow + wind
  - a whoosh as the camera arcs around the cab (5.5-10.5 s)
  - an original warm Christmas bed: pad chords C - Am - F - G - C, celesta arpeggios, sleigh bells
Output: public/audio/mix.wav, 48 kHz stereo, peak -1 dBFS.
"""
import numpy as np, wave, os

SR = 48000
DUR = 15.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    # soft edges
    m = np.convolve(m, np.hanning(64) / np.hanning(64).sum(), mode='same')
    return np.fft.irfft(X * m, len(x))

def env(points):
    xs, ys = zip(*points)
    return np.interp(t, xs, ys)

def norm(x):
    return x / (np.max(np.abs(x)) + 1e-9)

# ---------------- engine
f0 = 34 + 3 * np.sin(2 * np.pi * 0.21 * t) + 1.5 * np.sin(2 * np.pi * 0.07 * t)
ph = 2 * np.pi * np.cumsum(f0) / SR
eng = sum(a * np.sin(k * ph + k * 0.7) for k, a in [(1, 1), (2, 0.7), (3, 0.45), (4, 0.3), (6, 0.18), (8, 0.1)])
eng *= 1 + 0.25 * np.sin(ph * 0.5)  # firing roughness
eng = eng * 0.6 + norm(band(rng.standard_normal(N), 30, 260)) * 0.5
eng = norm(eng) * env([(0, 0.35), (5.5, 1.0), (7.5, 0.8), (15, 0.6)])

# ---------------- tyres, wind
hiss = norm(band(rng.standard_normal(N), 1200, 7000)) * env([(0, 0.15), (5.5, 0.32), (15, 0.22)])
wind = norm(band(rng.standard_normal(N), 80, 900)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t + 1)) * 0.25

# ---------------- whoosh on the camera arc
wh = band(rng.standard_normal(N), 300, 5000)
wh = norm(wh) * np.exp(-((t - 8.0) / 1.4) ** 2) * 0.55

# ---------------- music
def note(m):
    return 440 * 2 ** ((m - 69) / 12)

chords = [(0.0, [48, 55, 60, 64, 67]),   # C
          (3.0, [45, 52, 57, 60, 64]),   # Am
          (6.0, [41, 48, 53, 57, 60]),   # F
          (9.0, [43, 50, 55, 59, 62]),   # G
          (12.0, [48, 55, 60, 64, 67, 72])]  # C
pad = np.zeros(N)
for i, (st, notes) in enumerate(chords):
    en = chords[i + 1][0] if i + 1 < len(chords) else DUR
    seg = (t >= st - 0.3) & (t < en + 0.6)
    tt = t[seg] - st
    a = np.clip((tt + 0.3) / 0.8, 0, 1) * np.clip((en + 0.6 - st - tt) / 0.9, 0, 1)
    s = np.zeros(seg.sum())
    for m in notes:
        for det in (-0.12, 0.0, 0.11):
            fr = note(m) * 2 ** (det / 12)
            s += np.sin(2 * np.pi * fr * tt) + 0.25 * np.sin(4 * np.pi * fr * tt)
    pad[seg] += s * a
pad = norm(band(pad, 60, 3000)) * env([(0, 0.0), (1.0, 0.35), (12, 0.45), (14.2, 0.5), (15, 0.0)])

# Celesta: arpeggiated chord tones, eighth notes at 100 bpm
cel = np.zeros(N)
eighth = 60 / 100 / 2
k = 0
tt0 = 0.6
while tt0 < DUR - 0.4:
    ci = max(i for i, (st, _) in enumerate(chords) if st <= tt0)
    tones = [m + 12 for m in chords[ci][1][1:]]
    pattern = [0, 2, 1, 3, 2, 1, 3, 2]
    m = tones[pattern[k % 8] % len(tones)]
    i0 = int(tt0 * SR)
    L = int(1.6 * SR)
    seg = np.arange(min(L, N - i0)) / SR
    fr = note(m)
    v = (np.sin(2 * np.pi * fr * seg) + 0.4 * np.sin(2 * np.pi * fr * 4.0 * seg) * np.exp(-seg * 9)) * np.exp(-seg * 3.2)
    cel[i0:i0 + len(seg)] += v * (0.8 if k % 2 == 0 else 0.55)
    k += 1
    tt0 += eighth
cel = norm(cel) * env([(0, 0), (1.2, 0.0), (2.0, 0.28), (12, 0.3), (14.5, 0.3), (15, 0)])

# Sleigh bells: bursts of high metallic partials on every eighth from 3 s
bells = np.zeros(N)
tt0 = 3.0
while tt0 < DUR - 0.3:
    i0 = int(tt0 * SR)
    L = int(0.25 * SR)
    seg = np.arange(min(L, N - i0)) / SR
    v = np.zeros(len(seg))
    for fr in (5200, 6900, 8300, 9700, 11800):
        fr *= 1 + rng.uniform(-0.03, 0.03)
        v += np.sin(2 * np.pi * fr * seg + rng.uniform(0, 6))
    v *= np.exp(-seg * 22) * (1 + 0.6 * rng.standard_normal(len(seg)) * np.exp(-seg * 40))
    bells[i0:i0 + len(seg)] += v
    tt0 += eighth
bells = norm(bells) * env([(0, 0), (3.0, 0.0), (4.0, 0.12), (13, 0.14), (15, 0)])

# ---------------- mix (stereo: engine centre, wind/hiss wide, music slightly spread)
L = eng * 0.9 + hiss * 0.8 + wind + wh * 0.9 + pad * 0.85 + cel * 0.9 + bells * 0.8
R = eng * 0.9 + hiss * 0.7 + np.roll(wind, 900) + np.roll(wh, 240) + pad * 0.85 + np.roll(cel, 300) * 0.85 + np.roll(bells, 150)
fade = np.clip(t / 0.4, 0, 1) * np.clip((DUR - t) / 0.6, 0, 1)
st = np.stack([L * fade, R * fade], axis=1)
st = st / np.max(np.abs(st)) * 10 ** (-1 / 20)

os.makedirs('public/audio', exist_ok=True)
with wave.open('public/audio/mix.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote public/audio/mix.wav', st.shape)
