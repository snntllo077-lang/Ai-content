"""HD STUDIO intro uchun original musiqa: 120 BPM, 3/4, re minor.
Pitsikato vals + kamon (cello) kuy + dron, va kadrga mos effektlar.
Sample ishlatilmaydi — hammasi sintez. Natija: public/music.wav (48 kHz stereo)."""
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
import wave, math

SR = 48000
TOTAL = 36.0
N = int(SR * TOTAL)
BEAT = 0.5
BAR = 1.5
FPS = 30
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
dryL = np.zeros(N); dryR = np.zeros(N)  # reverbsiz (bass, zarbalar uchun qisman)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, fc, order=2): return sosfilt(butter(order, fc / (SR / 2), 'low', output='sos'), x)
def hp(x, fc, order=2): return sosfilt(butter(order, fc / (SR / 2), 'high', output='sos'), x)
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)

def add(sig, t, gain=1.0, pan=0.0, wet=True):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i]
    gl = math.cos((pan + 1) * math.pi / 4) * gain
    gr = math.sin((pan + 1) * math.pi / 4) * gain
    if wet:
        L[i:i + len(sig)] += sig * gl; R[i:i + len(sig)] += sig * gr
    else:
        dryL[i:i + len(sig)] += sig * gl; dryR[i:i + len(sig)] += sig * gr

# ---- deterministik shovqin (src/lib/anim.ts bilan bir xil) — svet miltillashi uchun
def hash1(n):
    s = math.sin(n * 127.1 + 311.7) * 43758.5453
    return s - math.floor(s)
def noise1(x):
    i = math.floor(x); f = x - i; u = f * f * (3 - 2 * f)
    return hash1(i) + (hash1(i + 1) - hash1(i)) * u

# ---------------- cholg'ular ----------------
def pluck(m, dur=1.2, bright=0.5, decay=0.996):
    f = mtof(m); P = max(2, int(SR / f)); n = int(dur * SR)
    y = np.zeros(n + P)
    y[:P] = lp(rng.uniform(-1, 1, P), 1500 + 5000 * bright)
    k = P
    while k < n + P:
        e = min(k + P, n + P)
        prev = y[k - P:e - P]
        prev2 = y[k - P - 1:e - P - 1] if k - P - 1 >= 0 else np.concatenate([[0], y[k - P:e - P - 1]])
        y[k:e] = decay * 0.5 * (prev + prev2[: e - k])
        k = e
    out = y[P:P + n]
    out *= np.exp(-np.linspace(0, dur, n) * 2.2)
    body = bp(out, 90, 2400) * 1.4 + out * 0.3
    return body / (np.abs(body).max() + 1e-9)

def bowed(m, dur, vib=1.0, att=0.14, rel=0.35, bright=1.0):
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    f0 = mtof(m)
    vdepth = 0.0045 * vib * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(f0 * (1 + vdepth * np.sin(2 * np.pi * 5.3 * t))) / SR
    x = np.zeros(n)
    for h in range(1, 26):
        if f0 * h > 9000: break
        x += np.sin(h * ph + h * 0.3) / h ** (1.05 if h > 1 else 1)
    x += 0.04 * rng.standard_normal(n) * (1 + np.sin(ph))  # kamon shovqini
    x = lp(x, 1800 * bright, 2) + 0.6 * bp(x, 250, 420) + 0.45 * bp(x, 800, 1200)
    env = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    env *= 1 + 0.08 * np.sin(2 * np.pi * 0.7 * t)
    y = x * env
    return y / (np.abs(y).max() + 1e-9)

def pad(ms, dur, att=2.0, rel=2.5, fc=700):
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for m in ms:
        for d in (-0.08, 0.0, 0.07):
            f = mtof(m + d)
            x += 2 * ((t * f + rng.random()) % 1) - 1
    x = lp(x, fc, 2)
    env = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    y = x * env
    return y / (np.abs(y).max() + 1e-9)

def boom(dur=3.0, f1=70, f2=32):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f2 + (f1 - f2) * np.exp(-t * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.4)
    s += lp(rng.standard_normal(n), 400) * np.exp(-t * 18) * 0.8
    return s / np.abs(s).max()

def click(metal=True, dur=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    s = hp(rng.standard_normal(n), 1500) * np.exp(-t * 120)
    if metal:
        for fr, a in ((2350, 0.6), (3720, 0.4), (5130, 0.25)):
            s += a * np.sin(2 * np.pi * fr * t) * np.exp(-t * 45)
    return s / np.abs(s).max()

def snap():
    n = int(0.6 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 90)
    s += 0.9 * np.sin(2 * np.pi * 1150 * t) * np.exp(-t * 40) + 0.5 * np.sin(2 * np.pi * 2350 * t) * np.exp(-t * 55)
    s += 0.7 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25)
    return s / np.abs(s).max()

def sweep_noise(dur, f_from, f_to, rise=True):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    fc = f_from * (f_to / f_from) ** (t / dur)
    y = np.zeros(n); a_prev = 0.0; acc = 0.0
    # bir qutbli o'zgaruvchan LP (bloklarda)
    blk = 256
    for k in range(0, n, blk):
        a = math.exp(-2 * math.pi * fc[k] / SR)
        seg = x[k:k + blk]
        out = np.empty_like(seg)
        for j in range(len(seg)):
            acc = (1 - a) * seg[j] + a * acc; out[j] = acc
        y[k:k + blk] = out
    env = (t / dur) ** 2 if rise else np.exp(-t * 3)
    y = y * env
    return y / (np.abs(y).max() + 1e-9)

# ---------------- partitura ----------------
CH = {  # bas, akkord (pitsikato)
    'Dm': (38, (53, 57)), 'Bb': (46, (50, 53)), 'A': (45, (49, 52)), 'Gm': (43, (50, 55)),
}
def waltz_bar(bar, ch, gain=0.5):
    b, (c1, c2) = CH[ch]; t0 = bar * BAR
    add(pluck(b, 1.4, 0.35, 0.997), t0, gain * 1.1, -0.1)
    for beat in (1, 2):
        add(pluck(c1, 0.8, 0.55), t0 + beat * BEAT, gain * 0.55, -0.35)
        add(pluck(c2, 0.8, 0.6), t0 + beat * BEAT + 0.008, gain * 0.5, 0.35)

# 0–6 s: dron + svet miltillashi
add(pad([38, 45, 50], 7.0, att=2.5, rel=2.0, fc=500), 0.0, 0.32, 0)
add(bowed(38, 5.4, vib=0.3, att=1.5, rel=1.0, bright=0.6), 0.3, 0.28, -0.2)
for fr in range(34, 62):
    on = noise1(fr * 0.9) > 0.55
    if on and not (noise1((fr - 1) * 0.9) > 0.55):
        add(click(False, 0.12), fr / FPS, 0.25, 0.3)
    if on:
        tt = np.arange(int(SR / FPS)) / SR
        hum = (np.sin(2 * np.pi * 100 * tt) + 0.5 * np.sin(2 * np.pi * 200 * tt) + 0.3 * np.sin(2 * np.pi * 300 * tt))
        add(hum * 0.5, fr / FPS, 0.12, 0.3)
add(boom(2.5, 60, 30), 62 / FPS, 0.55, 0, wet=True)   # svet yondi
add(click(True), 62 / FPS, 0.25, 0.3)

# Vals
prog1 = ['Dm', 'Bb', 'A']                       # bars 4–6
prog2 = ['Dm', 'Gm', 'Bb', 'A']                 # bars 7–10
prog3 = ['Dm', 'Gm', 'A']                       # bars 11–13 (iris, siyrak)
prog4 = ['Dm', 'Bb', 'A']                       # bars 14–16
for i, c in enumerate(prog1): waltz_bar(4 + i, c, 0.42)
for i, c in enumerate(prog2): waltz_bar(7 + i, c, 0.5)
for i, c in enumerate(prog3):
    b, _ = CH[c]; add(pluck(b, 1.4, 0.3, 0.997), (11 + i) * BAR, 0.55)
for i, c in enumerate(prog4): waltz_bar(14 + i, c, 0.55)
# 17–18: kuchayish, faqat bas
add(pluck(45, 1.4, 0.3), 17 * BAR, 0.6); add(pluck(45, 1.4, 0.3), 17 * BAR + BEAT, 0.35); add(pluck(45, 1.4, 0.3), 17 * BAR + 2 * BEAT, 0.4)

# Dron qatlamlari
add(pad([38, 50], 4.6, att=1.0, rel=1.0, fc=420), 6.0, 0.18)
add(pad([38, 50, 57], 6.2, att=1.0, rel=1.5, fc=600), 10.5, 0.2)
add(pad([43, 50, 55], 4.5, att=0.8, rel=1.2, fc=520), 16.5, 0.2)
add(pad([38, 45, 53], 4.8, att=0.6, rel=1.0, fc=700), 21.0, 0.22)

# Kuy (cello): (takt, zarb, davom zarb, midi)
mel = [
    (7, 0, 1, 57), (7, 1, .5, 62), (7, 1.5, .5, 64), (7, 2, 1, 65),
    (8, 0, 2, 67), (8, 2, .5, 65), (8, 2.5, .5, 64),
    (9, 0, 1, 62), (9, 1, 1, 65), (9, 2, 1, 62),
    (10, 0, 2, 61), (10, 2, 1, 64),
    (11, 0, 3, 62), (12, 0, 3, 58), (13, 0, 3, 61),
    (14, 0, 1.5, 69), (14, 1.5, .5, 67), (14, 2, 1, 65),
    (15, 0, 1, 65), (15, 1, .5, 64), (15, 1.5, .5, 62), (15, 2, 1, 64),
    (16, 0, 1.5, 61), (16, 1.5, 1.5, 64),
    (17, 0, 3, 64), (17.999, 0, 1.2, 64),
]
for bar, beat, d, m in mel:
    add(bowed(m, d * BEAT * 0.98, bright=1.0), bar * BAR + beat * BEAT, 0.42, 0.12)
    if bar >= 14:  # oktava pastda dublyaj
        add(bowed(m - 12, d * BEAT * 0.98, vib=0.7, bright=0.8), bar * BAR + beat * BEAT, 0.22, -0.2)

# Effektlar
add(sweep_noise(1.2, 300, 3000), 6.0 - 1.2, 0.18, 0.2)                 # obyektivga o'tish
add(sweep_noise(1.0, 400, 4000), 10.5 - 1.0, 0.16, -0.2)              # plyonkaga
add(sweep_noise(1.3, 200, 2500, rise=False), 10.5, 0.12, 0.0)
for k in range(1, 6):                                                 # diafragma qadamlari
    add(click(True), (495 + 8 + 10 * k) / FPS, 0.32, 0.25 - 0.1 * k)
add(sweep_noise(2.2, 200, 7000), 21.0 - 2.2, 0.3, 0)                  # irisdan uchib o'tish
add(boom(2.0, 80, 35), 21.0, 0.45)
# proyektor shovqini (kamera sahnasi)
n = int(4.5 * SR); t = np.arange(n) / SR
whirr = bp(rng.standard_normal(n), 900, 3200) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 24 * t))) * np.minimum(1, t / 0.3) * np.minimum(1, (4.5 - t) / 0.4)
add(whirr / np.abs(whirr).max(), 21.0, 0.06, 0.4)
# xlopushka: riser → zarb (27.0 s) → pauza
add(sweep_noise(1.4, 300, 6000), 27.0 - 1.4, 0.22, 0)
add(snap(), 27.0, 0.85, 0.05)
add(click(False, 0.15), 27.0, 0.4, -0.1)
# sarlavha zarbasi (28.5 s)
add(sweep_noise(1.2, 150, 4000), 28.5 - 1.2, 0.28, 0)
add(boom(5.0, 75, 28), 28.5, 0.95, 0, wet=False)
add(boom(5.0, 75, 28), 28.5, 0.35, 0)
add(pad([26, 38, 45, 50, 53, 57, 62], 5.5, att=0.05, rel=2.5, fc=1400), 28.5, 0.42)
add(bowed(50, 3.0, bright=0.9), 28.5, 0.35, -0.25)
add(bowed(62, 1.5, bright=1.0), 28.5 + 0.0, 0.32, 0.25)
add(bowed(65, 1.0, bright=1.0), 30.0, 0.30, 0.25)
add(bowed(69, 2.2, bright=1.0), 31.0, 0.32, 0.25)
add(bowed(62, 3.0, vib=1.2, bright=0.9), 33.0, 0.30, 0.2)
for k, m in enumerate([62, 57, 53, 50]):                             # yakuniy pitsikato
    add(pluck(m, 1.6, 0.5), 33.0 + k * 0.25, 0.3, -0.3 + 0.2 * k)
add(pluck(38, 2.5, 0.3, 0.998), 34.0, 0.5)

# ---------------- reverb va mastering ----------------
irn = int(3.2 * SR); ti = np.arange(irn) / SR
def ir():
    x = rng.standard_normal(irn) * np.exp(-ti * 2.1)
    return lp(x, 5000) * 0.6
irL, irR = ir(), ir()
wetL = fftconvolve(L, irL)[:N] * 0.09; wetR = fftconvolve(R, irR)[:N] * 0.09
outL = L * 0.85 + wetL + dryL; outR = R * 0.85 + wetR + dryR
outL = hp(outL, 28); outR = hp(outR, 28)
pk = max(np.abs(outL).max(), np.abs(outR).max())
outL /= pk; outR /= pk
outL = np.tanh(outL * 1.6) / np.tanh(1.6); outR = np.tanh(outR * 1.6) / np.tanh(1.6)
fade = np.ones(N); fl = int(1.2 * SR); fade[-fl:] = np.linspace(1, 0, fl) ** 2
outL *= fade * 0.89; outR *= fade * 0.89
st = np.stack([outL, outR], 1)
with wave.open('public/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('public/music.wav', TOTAL, 's')
