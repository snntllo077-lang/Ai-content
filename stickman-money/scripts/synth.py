"""Shared synth/DSP toolkit extracted from score.py (instruments, sfx, ambiences, reverb).
Call init(duration_seconds) first; it allocates the music/sfx/amb stereo buffers."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
rng = np.random.default_rng(7)
N = 0
music = sfx = amb = None


def init(dur):
    global N, music, sfx, amb
    N = int(dur * SR) + SR
    music = np.zeros((N, 2), np.float32); sfx = np.zeros((N, 2), np.float32); amb = np.zeros((N, 2), np.float32)

# ------------------------------------------------------------------ dsp helpers
def tt(d):
    return np.arange(int(d * SR)) / SR


def env_adsr(n, a=0.005, r=0.05):
    e = np.ones(n, np.float32)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)


def put(buf, t, x, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or len(x) == 0: return
    if i < 0:
        x = x[-i:]; i = 0
    x = x[: N - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * l * 1.41
    buf[i:i + len(x), 1] += x * r * 1.41


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ instruments
def piano(m, d=2.5, vel=0.5):
    t = tt(d); f = hz(m); y = np.zeros_like(t)
    for k in range(1, 8):
        y += (1 / k ** 1.4) * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.2 + k * 0.8))
    y += 0.15 * np.exp(-t * 60) * rng.standard_normal(len(t))  # hammer
    return (y * env_adsr(len(t), 0.003, 0.3) * vel * 0.35).astype(np.float32)


def pad(notes, d, vel=0.3, bright=1800):
    t = tt(d); y = np.zeros_like(t)
    for m in notes:
        for det in (-0.08, 0.0, 0.08):
            f = hz(m) * 2 ** (det / 12)
            for k in range(1, 7):
                y += np.sin(2 * np.pi * f * k * t + k) / k
    y = lp(y, bright) / (len(notes) * 6)
    return (y * env_adsr(len(t), min(1.2, d / 3), min(1.5, d / 3)) * vel).astype(np.float32)


def bass(m, d, vel=0.5):
    t = tt(d); f = hz(m)
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return (y * env_adsr(len(t), 0.02, 0.3) * np.exp(-t * 0.4) * vel * 0.5).astype(np.float32)


def kick(vel=0.6, f0=110, f1=42):
    t = tt(0.35)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 30)) / SR
    return (np.sin(ph) * np.exp(-t * 9) * vel).astype(np.float32)


def heartbeat(vel=0.6):
    a = kick(vel, 70, 38); b = kick(vel * 0.7, 66, 36)
    y = np.zeros(int(0.6 * SR), np.float32)
    y[: len(a)] += a; y[int(0.22 * SR): int(0.22 * SR) + len(b)] += b
    return lp(y, 200)


CH = {
    "Dm": [50, 57, 62, 65], "Bb": [46, 58, 62, 65], "Gm": [43, 58, 62, 67], "A": [45, 57, 61, 64],
    "C": [48, 55, 60, 64], "Am": [45, 57, 60, 64], "F": [41, 57, 60, 65], "G": [43, 55, 59, 62],
    "Em": [40, 55, 59, 64], "D": [50, 57, 62, 66], "E": [40, 56, 59, 64], "CE": [40, 55, 60, 64],
    "Dm9": [50, 57, 64, 65], "Bbmaj7": [46, 57, 62, 65], "Am9": [45, 55, 59, 64], "Fmaj7": [41, 57, 60, 64],
}


def bed(t0, t1, chords, bpm, bars_per_chord=1, arp=False, padv=0.25, pianov=0.0, bassv=0.3, pulse=0.0, heart=0.0,
        sparse=False, arp_vel=0.28, bright=1600, oct_=0, beat_kick=False):
    beat = 60 / bpm; bar = 4 * beat
    t = t0; ci = 0
    while t < t1 - 0.5:
        ch = [m + oct_ for m in CH[chords[ci % len(chords)]]]
        d = min(bar * bars_per_chord, t1 - t + 1.5)
        if padv: put(music, t, pad(ch, d + 1.2, padv, bright), 1.0)
        if bassv: put(music, t, bass(ch[0] - 12, d, bassv))
        if pianov: put(music, t, piano(ch[1] + 12, 3.0, pianov), pan=-0.2); put(music, t + beat * 0.02, piano(ch[2] + 12, 3.0, pianov * 0.8), pan=0.2)
        if arp:
            pat = [ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 24, ch[3] + 12, ch[2] + 12, ch[3] + 12]
            k = 0; ta = t
            while ta < t + d - 0.05 and ta < t1:
                if not sparse or k % 2 == 0:
                    put(music, ta, piano(pat[k % 8], 1.6, arp_vel * (1 if k % 4 == 0 else 0.75)), pan=0.3 * np.sin(k))
                ta += beat / 2; k += 1
        tb = t
        while tb < t + d - 0.05 and tb < t1:
            if pulse: put(music, tb, kick(pulse, 90, 45))
            if beat_kick: put(music, tb, kick(0.45))
            tb += beat
        if heart:
            th = t
            while th < t + d and th < t1:
                put(music, th, heartbeat(heart)); th += 0.95
        t += bar * bars_per_chord; ci += 1


def hit(t, vel=1.0):
    """cinematic impact: sub drop + noise burst"""
    d = tt(2.0)
    ph = 2 * np.pi * np.cumsum(30 + 70 * np.exp(-d * 3)) / SR
    y = np.sin(ph) * np.exp(-d * 1.6) + 0.5 * lp(noise(2.0), 900) * np.exp(-d * 5)
    put(music, t, (y * vel * 0.8).astype(np.float32))


def riser(t_end, d=2.0, vel=0.5):
    x = tt(d)
    n = noise(d)
    y = bp(n, 800, 6000) * (x / d) ** 2 + 0.3 * np.sin(2 * np.pi * np.cumsum(200 + 900 * (x / d) ** 2) / SR) * (x / d) ** 2
    put(music, t_end - d, (y * vel * 0.4).astype(np.float32))


# ------------------------------------------------------------------ sfx
def whoosh(d=0.6, lo=300, hi=3000, vel=0.5, rev=False):
    n = noise(d); x = tt(d)
    chunks = []
    seg = 1024
    for i in range(0, len(n), seg):
        c = i / len(n)
        fc = lo + (hi - lo) * (np.sin(np.pi * c))
        chunks.append(bp(n[i:i + seg], max(60, fc * 0.6), min(20000, fc * 1.6), 1))
    y = np.concatenate(chunks)[: len(x)] * np.sin(np.pi * x / d) ** 2
    y = y[::-1] if rev else y
    return (y * vel).astype(np.float32)


def clink(f0=2400, d=0.6, vel=0.3):
    t = tt(d); y = np.zeros_like(t)
    for k, a in zip([1, 2.76, 5.4, 8.93], [1, 0.6, 0.35, 0.2]):
        y += a * np.sin(2 * np.pi * f0 * k * t) * np.exp(-t * (6 + k * 4))
    return (y * vel).astype(np.float32)


def chime(f0=1568, vel=0.25):
    return clink(f0, 1.6, vel) + clink(f0 * 1.5, 1.6, vel * 0.6)


def ping(vel=0.25):
    a = np.sin(2 * np.pi * 1318 * tt(0.12)) * np.exp(-tt(0.12) * 20)
    b = np.sin(2 * np.pi * 1760 * tt(0.25)) * np.exp(-tt(0.25) * 14)
    y = np.zeros(int(0.37 * SR)); y[: len(a)] += a; y[int(0.12 * SR): int(0.12 * SR) + len(b)] += b
    return (y * vel).astype(np.float32)


def buzz(d=0.7, vel=0.35):
    t = tt(d)
    y = np.tanh(3 * np.sin(2 * np.pi * 155 * t)) * (np.sin(2 * np.pi * 7 * t) > -0.2)
    return (lp(y, 1200) * env_adsr(len(t), 0.01, 0.05) * vel).astype(np.float32)


def beep(f=2000, d=0.09, vel=0.2):
    t = tt(d)
    return (np.sign(np.sin(2 * np.pi * f * t)) * 0.5 * env_adsr(len(t), 0.003, 0.01) * vel).astype(np.float32)


def step(vel=0.35, bright=500):
    d = 0.09; t = tt(d)
    y = lp(noise(d), bright) * np.exp(-t * 55) + 0.6 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 40)
    return (y * vel).astype(np.float32)


def thump(vel=0.5, f=80, d=0.3):
    t = tt(d)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 18) + 0.4 * lp(noise(d), 600) * np.exp(-t * 30)
    return (y * vel).astype(np.float32)


def knock(vel=0.6):
    t = tt(0.12)
    y = bp(noise(0.12), 250, 900) * np.exp(-t * 50) * 2 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 45)
    return (y * vel).astype(np.float32)


def tear(d=0.6, vel=0.5):
    t = tt(d)
    crack = (rng.random(len(t)) < 0.02).astype(np.float32) * rng.standard_normal(len(t))
    y = hp(noise(d) * 0.4 + crack * 3, 1500) * env_adsr(len(t), 0.02, 0.15)
    return (y * vel).astype(np.float32)


def scribble(d=1.5, vel=0.3):
    t = tt(d)
    y = bp(noise(d), 2000, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t + 3 * np.sin(2 * np.pi * 1.3 * t))) * env_adsr(len(t), 0.05, 0.1)
    return (y * vel).astype(np.float32)


def engine(d=3.0, f0=55, f1=40, vel=0.4, bright=700):
    t = tt(d)
    f = f0 + (f1 - f0) * (t / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(ph * k) / k for k in range(1, 12))
    y = lp(saw + 0.3 * noise(d), bright) * np.sin(np.pi * t / d) ** 1.5
    return (y * vel).astype(np.float32)


def crowd(d, vel=0.25, lo=250, hi=2200, rate=5):
    t = tt(d)
    y = np.zeros(len(t), np.float32)
    for k in range(6):
        am = 0.5 + 0.5 * np.sin(2 * np.pi * (rate + k * 0.7) * t + k) * np.sin(2 * np.pi * 0.3 * (k + 1) * t)
        y += bp(noise(d), lo * (1 + 0.1 * k), hi * (1 - 0.05 * k)) * np.clip(am, 0, 1)
    return (y / 6 * env_adsr(len(t), 0.4, 0.6) * vel).astype(np.float32)


def rain(d, vel=0.25):
    t = tt(d)
    y = hp(noise(d), 1200) * 0.6 + lp(noise(d), 500) * 0.4
    drops = (rng.random(len(t)) < 0.0015).astype(np.float32) * rng.random(len(t))
    y += bp(drops * 6, 2000, 6000)
    return (y * env_adsr(len(t), 1.0, 1.5) * vel).astype(np.float32)


def hum(d, f=60, vel=0.05, n=0.5, bright=400):
    t = tt(d)
    y = np.sin(2 * np.pi * f * t) * 0.3 + lp(noise(d), bright) * n
    return (y * env_adsr(len(t), 0.5, 0.5) * vel).astype(np.float32)


def city(d, vel=0.12):
    t = tt(d)
    y = lp(noise(d), 300) + 0.3 * bp(noise(d), 300, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t))
    return (y * env_adsr(len(t), 1.0, 1.0) * vel).astype(np.float32)


def birds(d, vel=0.08):
    y = np.zeros(int(d * SR), np.float32)
    tq = 0.3
    while tq < d - 0.5:
        n = int(rng.integers(2, 5)); f = rng.uniform(2800, 4200)
        for k in range(n):
            c = tt(0.08); ch = np.sin(2 * np.pi * np.cumsum(f + 900 * np.sin(np.pi * c / 0.08)) / SR) * np.sin(np.pi * c / 0.08)
            i = int((tq + k * 0.1) * SR)
            if i + len(ch) < len(y): y[i:i + len(ch)] += ch
        tq += rng.uniform(0.8, 2.2)
    return y * vel


def tick(vel=0.15):
    t = tt(0.03)
    return (bp(noise(0.03), 2500, 6000) * np.exp(-t * 200) * vel).astype(np.float32)


def pop_(vel=0.2):
    t = tt(0.08)
    return (np.sin(2 * np.pi * np.cumsum(900 - 600 * t / 0.08) / SR) * np.exp(-t * 40) * vel).astype(np.float32)


def firework(vel=0.4):
    t = tt(1.2)
    boom = lp(noise(1.2), 400) * np.exp(-t * 6)
    crackle = (rng.random(len(t)) < 0.004 * np.exp(-t * 2)).astype(np.float32) * 4
    return ((boom + hp(crackle, 2000) * 0.5) * vel).astype(np.float32)


def splash(vel=0.3):
    t = tt(0.5)
    return (bp(noise(0.5), 500, 4000) * np.exp(-t * 8) * vel).astype(np.float32)


def creak(d=0.8, vel=0.2):
    t = tt(d)
    f = 300 + 150 * np.sin(2 * np.pi * 1.3 * t)
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(len(t)) < 0.3)
    return (bp(y.astype(np.float32), 400, 2500) * env_adsr(len(t), 0.05, 0.2) * vel).astype(np.float32)


def steps(t0, t1, x0, x1, s=1.0, stride=160, vel=0.3, bright=500, pan=0.0):
    """footsteps that match the rig: one step per half walk cycle."""
    if t1 <= t0: return
    speed = abs(x1 - x0) / (t1 - t0)
    if speed < 1: return
    dt = (stride * s / 2) / speed
    t = t0 + dt * 0.5
    while t < t1:
        put(sfx, t, step(vel * rng.uniform(0.8, 1.1), bright), pan=pan); t += dt


def every(t0, t1, dt, fn, buf=None, **kw):
    t = t0
    while t < t1:
        put(sfx if buf is None else buf, t, fn(), **kw); t += dt



def reverb(x, d=2.6, wet=0.22):
    t = tt(d)
    ir = (rng.standard_normal((len(t), 2)) * np.exp(-t * 3.2)[:, None]).astype(np.float32)
    ir[:, 0] = lp(ir[:, 0], 5000); ir[:, 1] = lp(ir[:, 1], 5000)
    out = np.stack([fftconvolve(x[:, k], ir[:, k])[: len(x)] for k in range(2)], 1)
    out *= np.sqrt(np.mean(x ** 2) + 1e-9) / (np.sqrt(np.mean(out ** 2)) + 1e-9)
    return (x * (1 - wet) + out * wet).astype(np.float32)



def norm_rms(x, target_db):
    r = np.sqrt(np.mean(x ** 2) + 1e-12)
    return x * (10 ** (target_db / 20) / r)

