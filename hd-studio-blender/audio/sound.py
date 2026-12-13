"""HD STUDIO (Blender versiya) — ovoz dizayni + musiqa. 24 fps kadrlarga sinxron.
Sample yo'q, hammasi sintez. Natija: audio/mix.wav (48 kHz stereo)."""
import numpy as np, math, wave, os
from scipy.signal import fftconvolve, butter, sosfilt
SR = 48000; FPS = 24
SHOTS = [('flood', 120), ('lens', 108), ('projector', 108), ('desk', 108), ('search', 84), ('stage', 216)]
T0 = {}; acc = 0
for n, d in SHOTS: T0[n] = acc / FPS; acc += d
TOTAL = acc / FPS + 1.5
N = int(TOTAL * SR)
rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N); DL = np.zeros(N); DR = np.zeros(N)
t_ = lambda d: np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), b / (SR / 2)], 'band', output='sos'), x)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def add(sig, t, g=1.0, pan=0.0, wet=True):
    i = int(t * SR)
    if i >= N or i < 0: return
    sig = sig[:N - i]; gl = math.cos((pan + 1) * math.pi / 4) * g; gr = math.sin((pan + 1) * math.pi / 4) * g
    (L if wet else DL)[i:i + len(sig)] += sig * gl; (R if wet else DR)[i:i + len(sig)] += sig * gr
def flicker(i):
    s = math.sin(i * 127.1 + 311.7) * 43758.5453; return s - math.floor(s)

# ---------- tovush manbalari ----------
def boom(d=4.0, f1=70, f2=28, dec=1.2):
    t = t_(d); f = f2 + (f1 - f2) * np.exp(-t * 5)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec) + lp(rng.standard_normal(len(t)), 300) * np.exp(-t * 14) * 0.7
    return norm(s)
def clunk():  # og'ir rubilnik / rele
    t = t_(0.6); s = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 60)
    for f, a, k in ((95, 1.0, 9), (240, 0.6, 18), (1830, 0.25, 45)): s += a * np.sin(2 * np.pi * f * t) * np.exp(-t * k)
    return norm(s)
def tick(f=3200, d=0.08, k=90):
    t = t_(d); return norm(hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * k * 2) + 0.7 * np.sin(2 * np.pi * f * t) * np.exp(-t * k))
def hum(d, f0=50):
    t = t_(d); s = sum(np.sin(2 * np.pi * f0 * h * t + h) / h for h in range(1, 9)); s += 0.15 * bp(rng.standard_normal(len(t)), 2000, 6000)
    return norm(s)
def ratchet(n=6, gap=0.045):
    s = np.zeros(int((n * gap + 0.2) * SR))
    for i in range(n):
        c = tick(2600 + rng.integers(-300, 300), 0.06, 70); j = int(i * gap * SR); s[j:j + len(c)] += c * (0.6 + 0.4 * rng.random())
    return norm(s)
def projector(d, rate=18.0):
    t = t_(d); s = np.zeros(len(t))
    claw = tick(1900, 0.05, 110) * 0.8
    for k in range(int(d * rate)):
        j = int(k / rate * SR + rng.normal(0, 0.002) * SR)
        if 0 <= j < len(s) - len(claw): s[j:j + len(claw)] += claw * (0.75 + 0.25 * rng.random())
    motor = np.sin(2 * np.pi * 118 * t) * 0.25 + bp(rng.standard_normal(len(t)), 300, 900) * 0.25
    fan = bp(rng.standard_normal(len(t)), 900, 3500) * 0.12
    spin = np.minimum(1, t / 0.8)
    return norm((s + motor + fan) * spin)
def static(d):
    t = t_(d); s = bp(rng.standard_normal(len(t)), 1500, 9000) * (0.8 + 0.2 * np.sin(2 * np.pi * 60 * t))
    return norm(s + 0.2 * np.sin(2 * np.pi * 15734 * t))
def radio_chirp(d=0.9):
    t = t_(d); f = 600 + 1800 * np.abs(np.sin(2 * np.pi * 1.3 * t)) + 300 * np.sin(2 * np.pi * 7 * t)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(rng.standard_normal(len(t)), 800, 3000) * 0.6
    return norm(s * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.2))
def creak(d=1.0, f0=380):
    t = t_(d); f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 0.9 * t))
    pulses = (np.sin(2 * np.pi * np.cumsum(f / 9) / SR) > 0.7).astype(float)
    s = bp(rng.standard_normal(len(t)) * pulses + np.sin(2 * np.pi * np.cumsum(f) / SR) * pulses * 0.6, 250, 2500)
    return norm(s * np.sin(np.pi * t / d))
def servo(d, f1=180, f2=420):
    t = t_(d); f = f1 + (f2 - f1) * (t / d); s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    return norm(lp(s, 3000) * np.sin(np.pi * t / d) ** 0.5)
def whoosh(d, f1, f2, rise=True):
    t = t_(d); x = rng.standard_normal(len(t)); out = np.zeros(len(t))
    nb = 40
    for b in range(nb):
        a, e = int(b * len(t) / nb), int((b + 1) * len(t) / nb); fc = f1 * (f2 / f1) ** (b / nb)
        out[a:e] = bp(x[max(0, a - 2000):e], fc * 0.6, min(fc * 1.6, 20000))[-(e - a):]
    env = (t / d) ** 2.2 if rise else np.exp(-t * 4)
    return norm(out * env)
def beep(d=0.08, f=1000):
    t = t_(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.003)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def strings(ms, d, att=1.2, rel=2.0, fc=1200, vib=0.004):
    t = t_(d + rel); x = np.zeros(len(t))
    for m in ms:
        for det in (-0.06, 0.0, 0.05):
            f0 = mtof(m + det); ph = 2 * np.pi * np.cumsum(f0 * (1 + vib * np.sin(2 * np.pi * (4.8 + det) * t))) / SR
            for h in range(1, 14):
                if f0 * h > 8000: break
                x += np.sin(h * ph + rng.random() * 6) / h
    x = lp(x, fc) + 0.4 * bp(x, 250, 500)
    env = np.minimum(1, t / att) * np.where(t < d, 1, np.exp(-(t - d) / (rel / 3)))
    return norm(x * env)
def pulse_drum(): 
    t = t_(1.2); f = 55 + 60 * np.exp(-t * 25)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) + lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 30) * 0.5)

# ---------- xona tovushi ----------
room = lp(rng.standard_normal(N), 400) * 0.5 + bp(rng.standard_normal(N), 2000, 6000) * 0.05
add(norm(room), 0, 0.035, 0)

# ---------- 1. FLOOD ----------
t = T0['flood']
add(strings([26, 33], 5.5, att=3.0, rel=2, fc=400), t, 0.20)
prev = False
for f in range(22, 44):
    on = flicker(f * 0.7) > 0.45
    if on and not prev: add(tick(2400, 0.05, 120), t + f / FPS, 0.30, 0.2); add(hum(1 / FPS * 1.5), t + f / FPS, 0.10, 0.2)
    prev = on
add(clunk(), t + 44 / FPS, 0.85, 0.15); add(boom(3.5, 65, 30), t + 44 / FPS, 0.75, 0, wet=False)
h = hum(t0 := (120 - 44) / FPS) * np.minimum(1, t_(t0) / 0.2); add(h, t + 44 / FPS, 0.07, 0.2)
add(whoosh(1.1, 200, 3500), T0['lens'] - 1.1, 0.18, -0.2)

# ---------- 2. LENS ----------
t = T0['lens']
add(pulse_drum(), t, 0.55, 0, wet=False)
add(ratchet(7, 0.05), t + 0.35, 0.40, -0.25)
add(ratchet(5, 0.07), t + 2.6, 0.30, 0.2)
add(bp(rng.standard_normal(int(2.5 * SR)), 1200, 4000) * np.sin(np.pi * t_(2.5) / 2.5) * 0.1, t + 1.0, 0.6, 0)  # fokus halqasi ishqalanishi
add(strings([38, 45, 50], 4.8, att=1.5, rel=1.5, fc=700), t, 0.22, 0)

# ---------- 3. PROJECTOR ----------
t = T0['projector']
add(pulse_drum(), t, 0.5, 0, wet=False)
add(clunk(), t + 0.05, 0.35, 0.3)
add(projector(4.6), t + 0.05, 0.45, 0.25)
add(strings([41, 48, 53], 4.6, att=1.0, rel=1.5, fc=800), t, 0.22, -0.1)

# ---------- 4. DESK ----------
t = T0['desk']
add(pulse_drum(), t, 0.5, 0, wet=False)
add(static(4.6) * np.minimum(1, t_(4.6) / 0.1), t, 0.10, -0.45)
add(radio_chirp(0.9), t + 0.9, 0.22, 0.5); add(radio_chirp(0.6), t + 3.1, 0.16, 0.5)
add(creak(1.1), t + 0.4, 0.16, 0.0); add(creak(1.0, 330), t + 2.6, 0.13, 0.0)
add(tick(1500, 0.12, 40), t + 1.8, 0.4, 0.1); add(tick(900, 0.15, 30), t + 1.95, 0.35, 0.1)  # kasseta tugmasi
add(strings([38, 46, 50, 57], 4.6, att=1.0, rel=1.5, fc=900), t, 0.24, 0.1)

# ---------- 5. SEARCH ----------
t = T0['search']
add(pulse_drum(), t, 0.5, 0, wet=False)
add(servo(2.4), t + 0.1, 0.22, 0.2)
add(whoosh(3.4, 150, 9000), t + 0.1, 0.42, 0)
add(strings([38, 45, 50, 53, 57, 62], 3.4, att=2.6, rel=0.3, fc=1500, vib=0.006), t, 0.30)
add(boom(2.0, 90, 40, 3.0), T0['stage'] - 0.02, 0.0)  # (o'rin)

# ---------- 6. STAGE ----------
t = T0['stage']
add(boom(4.5, 80, 28, 1.0), t, 0.9, 0, wet=False)
add(projector(9.0), t, 0.30, 0.35)
for k in range(3):  # countdown raqam almashishi
    add(tick(1200, 0.1, 50), t + (9 + 24 * k) / FPS, 0.25, 0)
add(beep(0.083, 1000), t + 81 / FPS, 0.35, 0, wet=False)   # klassik "2-pop"
tt = t + 93 / FPS                                           # sarlavha
add(boom(6.0, 70, 26, 0.7), tt, 1.0, 0, wet=False); add(boom(6.0, 70, 26, 0.7), tt, 0.4, 0)
add(whoosh(1.4, 120, 5000), tt - 1.4, 0.3, 0)
add(strings([26, 38, 45, 50, 53, 57, 62, 69], 4.5, att=0.15, rel=3.0, fc=1800, vib=0.005), tt, 0.55)
add(strings([74, 77, 81], 3.0, att=1.5, rel=2.5, fc=3000, vib=0.007), tt + 1.5, 0.14, 0.2)

# ---------- reverb + mastering ----------
irn = int(3.5 * SR); ti = np.arange(irn) / SR
ir = lambda: lp(rng.standard_normal(irn) * np.exp(-ti * 1.9), 5500) * 0.5
wl, wr = fftconvolve(L, ir())[:N] * 0.10, fftconvolve(R, ir())[:N] * 0.10
oL, oR = hp(L * 0.85 + wl + DL, 25), hp(R * 0.85 + wr + DR, 25)
pk = max(np.abs(oL).max(), np.abs(oR).max()); oL /= pk; oR /= pk
oL = np.tanh(oL * 1.8) / np.tanh(1.8); oR = np.tanh(oR * 1.8) / np.tanh(1.8)
fade = np.ones(N); fl = int(1.8 * SR); fade[-fl:] = np.linspace(1, 0, fl) ** 2
st = np.stack([oL * fade, oR * fade], 1) * 0.89
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mix.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print(out, round(TOTAL, 2), 's')
