"""Procedural score + sound design + final mix -> public/mix.wav

Everything is synthesized (no samples), keyed to the same narration timeline the animation uses:
  music  : per-chapter chord beds (piano, pads, bass, pulse/heartbeat), convolution reverb
  sfx    : footsteps computed from the same walk speeds as the rig, phone buzzes, coins, doors...
  amb    : room tone, city, rain, party murmur, hospital
  mix    : narration on top; music ducked under the voice by a side-chain envelope.
"""
import json, os
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
FPS = 30
TL = json.load(open(os.path.join(ROOT, "src/generated/timeline.json")))
SC = {s["id"]: s for s in TL["scenes"]}
DUR = TL["duration"]
N = int(DUR * SR) + SR
rng = np.random.default_rng(7)

music = np.zeros((N, 2), np.float32)
sfx = np.zeros((N, 2), np.float32)
amb = np.zeros((N, 2), np.float32)


# ------------------------------------------------------------------ timing helpers (mirror the scene code)
def S(sid, sec=0.0):
    return SC[sid]["t0"] + sec


def L(sid, i, frames=0):
    """line start (as the scene code rounds it) + frames"""
    sc = SC[sid]
    return sc["t0"] + round((sc["lines"][i]["t0"] - sc["t0"]) * FPS) / FPS + frames / FPS


def E(sid, i, frames=0):
    sc = SC[sid]
    return sc["t0"] + round((sc["lines"][i]["t1"] - sc["t0"]) * FPS) / FPS + frames / FPS


def END(sid):
    return SC[sid]["t1"]


def shotlen(sid, i):
    """frames from line i to line i+1 (or scene end)"""
    nxt = L(sid, i + 1) if i + 1 < len(SC[sid]["lines"]) else END(sid)
    return round((nxt - L(sid, i)) * FPS)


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


# ==================================================================== MUSIC
bed(S("cold_open"), SC["cold_open"]["title_t0"] - 0.2, ["Dm9", "Bbmaj7", "Gm", "A"], 64, padv=0.22, bassv=0.25, pianov=0.22, bright=1200)
riser(SC["cold_open"]["title_t0"] + 1.0, 3.0, 0.6)
hit(SC["cold_open"]["title_t0"] + 1.0, 1.0)
put(music, SC["cold_open"]["title_t0"] + 1.0, chime(1175, 0.3))
bed(SC["cold_open"]["title_t0"] + 1.0, END("cold_open") + 0.5, ["Dm"], 60, padv=0.25, bassv=0.2, bright=900)

bed(L("before", 1), END("before"), ["C", "Am", "F", "G"], 84, arp=True, padv=0.12, bassv=0.18, arp_vel=0.2)
bed(S("relationships"), L("relationships", 6), ["F", "CE", "Dm", "Bb"], 80, arp=True, padv=0.16, bassv=0.2, arp_vel=0.22)
bed(L("relationships", 6), END("relationships"), ["Dm", "Bb"], 60, padv=0.25, bassv=0.25, bright=900, pianov=0.25)

bed(S("rise"), L("rise", 3), ["Am", "F", "C", "G"], 92, arp=True, sparse=True, padv=0.14, bassv=0.18, arp_vel=0.2)
bed(L("rise", 3), L("rise", 4), ["Am"], 60, padv=0.18, bassv=0.15, bright=700)
bed(L("rise", 4), L("rise", 6), ["Am", "F", "C", "G"], 104, arp=True, padv=0.2, bassv=0.25, pulse=0.25, arp_vel=0.22)
riser(L("rise", 6, 6), 2.5, 0.7)
hit(L("rise", 6, 6), 1.0)
bed(L("rise", 6), END("rise"), ["C", "G", "Am", "F"], 112, arp=True, padv=0.22, bassv=0.3, beat_kick=True, arp_vel=0.26, bright=2400)

bed(S("upgrade"), L("upgrade", 4), ["Em", "C", "G", "D"], 110, arp=True, padv=0.16, bassv=0.26, pulse=0.2, arp_vel=0.18, bright=2200)
bed(L("upgrade", 4), L("upgrade", 5), ["Em", "C", "G", "D"], 120, arp=True, padv=0.18, bassv=0.3, beat_kick=True, arp_vel=0.18)
bed(L("upgrade", 5), L("upgrade", 6), ["Em", "C"], 70, padv=0.2, bassv=0.2, pianov=0.2)
bed(L("upgrade", 6), END("upgrade"), ["Em", "C", "G", "D"], 140, arp=True, padv=0.22, bassv=0.35, beat_kick=True, arp_vel=0.2)
riser(END("upgrade") + 0.1, 2.5, 0.6)

bed(S("psychology"), END("psychology"), ["Am9", "Bbmaj7"], 72, bars_per_chord=2, padv=0.2, bassv=0.22, pulse=0.15, bright=1000)
bed(S("priorities"), L("priorities", 1), ["Dm", "Bb", "F", "C"], 118, padv=0.12, bassv=0.3, beat_kick=True, bright=700)
bed(L("priorities", 1), END("priorities"), ["Dm", "Bb", "Gm", "A"], 66, padv=0.22, bassv=0.22, pianov=0.22, bright=1000)
bed(S("suspicion"), END("suspicion"), ["Dm9", "Bbmaj7"], 62, bars_per_chord=2, padv=0.22, bassv=0.22, heart=0.0, bright=800)
every(S("suspicion"), L("suspicion", 3), 0.95, lambda: heartbeat(0.45), buf=music)
bed(S("mia"), END("mia"), ["Am", "F", "C", "E"], 68, arp=True, sparse=True, padv=0.18, bassv=0.18, arp_vel=0.22, bright=1000)
bed(S("consequences"), L("consequences", 5), ["Dm9", "Bbmaj7", "Gm", "A"], 60, padv=0.24, bassv=0.25, bright=800)
every(L("consequences", 5), L("consequences", 6), 0.62, lambda: heartbeat(0.6), buf=music)
bed(L("consequences", 5), L("consequences", 6), ["Dm", "Bb"], 140, padv=0.2, bassv=0.3, pulse=0.3, bright=1200)
bed(L("consequences", 6), END("consequences"), ["F", "C", "Dm", "Bb"], 64, padv=0.2, bassv=0.18, pianov=0.24)
bed(S("turning"), L("turning", 5), ["Dm", "Bb", "F", "C"], 62, arp=True, sparse=True, padv=0.18, bassv=0.18, arp_vel=0.2, bright=900)
bed(L("turning", 5), END("turning"), ["F", "C", "Dm", "Bb"], 66, arp=True, padv=0.26, bassv=0.26, arp_vel=0.24, bright=1800)
bed(S("message"), L("message", 3), ["Am", "F", "C", "G"], 72, arp=True, padv=0.2, bassv=0.22, arp_vel=0.22)
bed(L("message", 3), END("message") - 1.0, ["F", "G", "Am", "C"], 76, arp=True, padv=0.28, bassv=0.3, arp_vel=0.26, bright=2400)

# ==================================================================== AMBIENCE + SFX by scene
def scene_amb(sid, fn, gain=1.0, t0=None, t1=None):
    a = S(sid) if t0 is None else t0; b = END(sid) if t1 is None else t1
    put(amb, a, fn(b - a + 0.5), gain)

# ---- COLD OPEN
c = "cold_open"
scene_amb(c, lambda d: hum(d, 55, 0.25, 0.6, 250), t1=L(c, 3))
scene_amb(c, lambda d: city(d, 0.06), t1=L(c, 3))
steps(S(c, 4 / 30), S(c, 64 / 30), 80, 980, bright=1200)
for k in range(0, int((L(c, 1, 0) + 1.5 - S(c)) * 30), 66):
    put(sfx, S(c, k / 30), buzz(0.6, 0.2))
g0 = round((SC[c]["lines"][1]["t0"] + (SC[c]["lines"][1]["t1"] - SC[c]["lines"][1]["t0"]) * 0.38 - SC[c]["t0"]) * 30)
g1 = round((SC[c]["lines"][1]["t0"] + (SC[c]["lines"][1]["t1"] - SC[c]["lines"][1]["t0"]) * 0.74 - SC[c]["t0"]) * 30)
steps(S(c, g0 / 30), S(c, g1 / 30), 150, 1700, s=1.0, bright=1500, vel=0.35)
put(amb, S(c, g0 / 30), hum(g1 / 30 - g0 / 30, 50, 0.3, 0.7, 300))
for i in range(5):
    put(sfx, S(c, (g1 + 6 + i * 14) / 30), ping(0.18), pan=0.1)
    put(sfx, S(c, (g1 + 6 + i * 14) / 30), buzz(0.25, 0.25))
put(sfx, L(c, 3), whoosh(0.7, 400, 2500, 0.35))
put(amb, L(c, 3), city(L(c, 5) - L(c, 3), 0.08), pan=0.4)
put(sfx, L(c, 5) - 0.2, whoosh(1.2, 200, 1200, 0.3))

# ---- BEFORE
c = "before"
put(sfx, S(c), whoosh(2.4, 300, 4000, 0.4, rev=True))
every(S(c), L(c, 1) - 0.1, 0.07, lambda: tick(0.12))
b0 = L(c, 1)
put(amb, b0, birds(L(c, 2) - b0, 0.05), pan=0.5)
for k in range(6, 42, 6):
    put(sfx, b0 + k / 30, beep(2100, 0.1, 0.18))
put(sfx, b0 + 38 / 30, thump(0.5, 120, 0.2))
put(sfx, b0 + 60 / 30, creak(0.6, 0.1))
steps(b0 + 104 / 30, b0 + 214 / 30, 640, 1560, bright=700)
every(b0, L(c, 2), 44 / 30 / 2, lambda: clink(3200, 0.25, 0.08), pan=0.6)
put(sfx, b0 + 226 / 30, splash(0.3), pan=0.6)
put(sfx, b0 + 250 / 30, splash(0.25), pan=0.6)
put(sfx, L(c, 2), engine(2.8, 48, 36, 0.5, 600))
put(amb, L(c, 2), city(2.8, 0.1))
w0 = L(c, 2) + 84 / 30
put(amb, w0, hum(L(c, 3) - w0, 60, 0.5, 0.6, 300))
every(w0 + 0.2, L(c, 3), 0.22, lambda: step(0.25, 600))
every(w0 + 2.3, L(c, 3), 4.6, lambda: thump(0.35, 90, 0.25))
for k in (14, 26, 38, 50):
    put(sfx, L(c, 3, k), clink(2600 + k * 10, 0.5, 0.22), pan=0.1)
put(amb, L(c, 3), city(L(c, 5) - L(c, 3), 0.06))
growl = (np.sin(2 * np.pi * np.cumsum(70 + 30 * np.sin(2 * np.pi * 3 * tt(1.0))) / SR) * env_adsr(int(SR), 0.1, 0.3) * 0.25).astype(np.float32)
put(sfx, L(c, 4, 20), lp(growl, 300))
put(amb, L(c, 5), (lp(noise(L(c, 6) - L(c, 5) + 1), 700) * 0.18 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * tt(L(c, 6) - L(c, 5) + 1)))).astype(np.float32))
put(amb, L(c, 6), city(END(c) - L(c, 6), 0.1))
steps(L(c, 6), L(c, 6, 40), 300, 820, stride=110, bright=600)
put(sfx, L(c, 6, 44), buzz(0.5, 0.25)); put(sfx, L(c, 6, 52), ping(0.2))

# ---- RELATIONSHIPS
c = "relationships"
put(amb, S(c), city(L(c, 2) - S(c), 0.1))
for k in range(0, 70, 12):
    put(sfx, S(c, k / 30), clink(700, 0.3, 0.18))
steps(S(c, 74 / 30), S(c, 130 / 30), 560, 860, bright=700)
put(sfx, S(c, 160 / 30), thump(0.2, 140, 0.15))
put(amb, L(c, 2), hum(L(c, 3) - L(c, 2), 50, 0.2, 0.5, 300))
put(sfx, L(c, 2, round(shotlen(c, 2) * 0.78)), chime(1318, 0.18))
put(amb, L(c, 3), birds(L(c, 4) - L(c, 3) + shotlen(c, 4) * 0.34 / 30, 0.06), pan=-0.4)
steps(L(c, 3), L(c, 3, 50), 1900, 1240, bright=900, pan=0.3)
for k in range(3):
    put(sfx, L(c, 3, 30 + k * 8), chime(1568 + k * 200, 0.12))
n4 = shotlen(c, 4)
steps(L(c, 4), L(c, 4, round(n4 * 0.34)), 500, 1500, bright=900)
put(amb, L(c, 4, round(n4 * 0.34)), (hp(noise(n4 * 0.3 / 30), 2500) * 0.05).astype(np.float32))
put(sfx, L(c, 5, round(shotlen(c, 5) * 0.6)), tick(0.25))
put(sfx, L(c, 5, round(shotlen(c, 5) * 0.72)), chime(1760, 0.1))
put(sfx, L(c, 5, round(shotlen(c, 5) * 0.86)), chime(1318, 0.2))
put(sfx, L(c, 6), whoosh(0.6, 400, 3000, 0.25))
put(sfx, L(c, 6, 64), clink(1800, 1.0, 0.4)); put(sfx, L(c, 6, 64), thump(0.5, 70, 0.4)); put(sfx, L(c, 6, 66), tear(0.5, 0.35))

# ---- RISE
c = "rise"
put(amb, S(c), hum(L(c, 3) - S(c), 50, 0.2, 0.5, 250))
put(sfx, L(c, 0, 14), chime(2093, 0.22))
every(L(c, 1), L(c, 2), 0.11, lambda: tick(0.2))
for i in range(10):
    put(sfx, L(c, 3, 4 + i * 6), whoosh(0.3, 1500, 5000, 0.12))
n4 = shotlen(c, 4)
put(sfx, L(c, 4, 8), pop_(0.25))
for i in range(9):
    put(sfx, L(c, 4, round(n4 * 0.3) + i * 2), pop_(0.15), pan=rng.uniform(-0.6, 0.6))
for i in range(60):
    put(sfx, L(c, 4, round(n4 * 0.58) + rng.uniform(0, n4 * 0.27)), pop_(0.07), pan=rng.uniform(-0.8, 0.8))
for k in range(0, 36, 9):
    put(sfx, L(c, 5, k), buzz(0.25, 0.3))
for i in range(40):
    put(sfx, L(c, 6, 8) + rng.uniform(0, (L(c, 7) - L(c, 6))), clink(rng.uniform(2200, 3600), 0.5, 0.08), pan=rng.uniform(-0.8, 0.8))
put(sfx, L(c, 7, 30), scribble(80 / 30, 0.25))
put(amb, L(c, 7, 120), crowd(L(c, 8) - L(c, 7, 120) + 0.5, 0.35, 300, 3000, 7))
put(amb, L(c, 8), crowd(END(c) - L(c, 8), 0.15, 250, 2000, 5))
for i in range(5):
    k = (60 - (i * 23) % 60) % 60
    while k < shotlen(c, 8):
        put(sfx, L(c, 8, k), firework(0.25), pan=-0.7 + i * 0.35); k += 60

# ---- UPGRADE
c = "upgrade"
n1 = shotlen(c, 1); a, b = round(n1 * 0.26), round(n1 * 0.46)
put(sfx, L(c, 1, 4), whoosh(0.7, 500, 4000, 0.35)); put(sfx, L(c, 1, 14), chime(1760, 0.15))
put(sfx, L(c, 1, a + 6), chime(2637, 0.2)); every(L(c, 1, a), L(c, 1, b), 0.5, lambda: tick(0.2))
put(sfx, L(c, 1, b), engine(2.2, 70, 38, 0.45, 900), pan=-0.3)
put(amb, L(c, 1, b), city(L(c, 2) - L(c, 1, b), 0.12))
put(sfx, L(c, 1, b + 46), thump(0.3, 150, 0.15))
put(sfx, L(c, 2), whoosh(shotlen(c, 2) / 30, 200, 2500, 0.35))
put(sfx, L(c, 3) - 0.15, chime(1319, 0.2)); put(sfx, L(c, 3) + 0.05, chime(1047, 0.2))
put(amb, L(c, 3), hum(L(c, 4) - L(c, 3), 55, 0.2, 0.5, 250))
for d in range(7):
    put(sfx, L(c, 3, 4 + round((shotlen(c, 3) - 4) / 7 * d)), pop_(0.12))
for s_ in (4, 6):
    t0_, t1_ = L(c, s_), (L(c, s_ + 1) if s_ == 4 else END(c))
    put(amb, t0_, engine(t1_ - t0_, 30 if s_ == 4 else 45, 45 if s_ == 4 else 70, 0.2, 400))
    t = t0_; sp = 10 if s_ == 4 else 24
    while t < t1_:
        frac = (t - t0_) / (t1_ - t0_); speed = sp + (14 if s_ == 4 else 26) * frac
        put(sfx, t, step(0.25, 700)); t += np.pi / (speed * 0.022 * 30)  # one step per half run cycle
put(sfx, L(c, 5, 10 + round(0.12 * (shotlen(c, 5) - 30))), chime(2093, 0.25))

# ---- PSYCHOLOGY
c = "psychology"
put(sfx, S(c, 0.6), whoosh(1.4, 200, 5000, 0.45))
put(amb, S(c, 1.7), hum(L(c, 1) - S(c, 1.7), 40, 0.35, 0.3, 200))
every(S(c, 1.7), L(c, 1), 0.5, lambda: tick(0.15))
put(amb, L(c, 1), hum(L(c, 3) - L(c, 1), 120, 0.12, 0.4, 3000))
for k in range(0, shotlen(c, 1), 18):
    put(sfx, L(c, 1, k), pop_(0.08))
n2 = shotlen(c, 2); a, b = round(n2 * 0.36), round(n2 * 0.62)
steps(L(c, 2), L(c, 2, a), 500, 1500, bright=900)
for i in range(6): put(sfx, L(c, 2, 12 + i * 4), whoosh(0.3, 2000, 6000, 0.12))
steps(L(c, 2, a + 10), L(c, 2, b - 10), 900, 1500, bright=900)
drag = (bp(noise((n2 - b - 40) / 30), 300, 1500) * 0.3 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt((n2 - b - 40) / 30)))).astype(np.float32)
put(sfx, L(c, 2, b + 10), drag)
n3 = shotlen(c, 3); s1 = round(n3 * 0.45)
put(amb, L(c, 3), city(n3 / 30, 0.15))
put(sfx, L(c, 3), engine((s1 - 20) / 30 + 0.5, 60, 30, 0.35, 600), pan=-0.4)
put(sfx, L(c, 3, s1 - 24), (bp(noise(0.6), 2500, 4000) * 0.06).astype(np.float32))
put(sfx, L(c, 3, s1 + 10), engine(1.4, 95, 60, 0.6, 1500), pan=0)
put(sfx, L(c, 3, s1 + 20), whoosh(0.8, 300, 3000, 0.5))
put(sfx, L(c, 3, s1 + 22), step(0.4, 800))
put(sfx, L(c, 4), chime(1568, 0.12))
n5 = shotlen(c, 5)
for i in range(1, 10):
    # ease (0.45,0,0.25,1) approx by smoothstep inverse -> just spread with ease-in-out
    fr = 0.5 - 0.5 * np.cos(np.pi * (i / 9))
    put(sfx, L(c, 5, 10 + (n5 - 20) * (fr ** 0.9)), clink(2000, 0.5, 0.22))

# ---- PRIORITIES
c = "priorities"
n0 = shotlen(c, 0); a = round(n0 * 0.3)
for i in range(12): put(sfx, S(c) + L(c, 0) - S(c) + i * (a / 30 / 12), pop_(0.1), pan=rng.uniform(-0.5, 0.5))
put(amb, L(c, 0, a), crowd(L(c, 1) - L(c, 0, a), 0.35, 250, 2500, 6))
n1 = shotlen(c, 1); a1 = round(n1 * 0.42)
for k in range(0, 32, 10): put(sfx, L(c, 1, k), buzz(0.35, 0.3))
put(sfx, L(c, 1, 30), pop_(0.2))
put(amb, L(c, 1, a1), hum(L(c, 2) - L(c, 1, a1), 50, 0.12, 0.4, 250))
every(L(c, 1, a1), L(c, 2), 1.0, lambda: tick(0.25))
put(sfx, L(c, 1, a1 + 70), thump(0.2, 200, 0.1))
put(amb, L(c, 2), city(shotlen(c, 2) / 30, 0.08))
put(sfx, L(c, 2, 8), ping(0.2)); put(sfx, L(c, 2, round(shotlen(c, 2) * 0.78)), whoosh(0.3, 1500, 5000, 0.2))
n3 = shotlen(c, 3)
for fr in (0.3, 0.55, 0.8): put(sfx, L(c, 3, round(n3 * fr)), pop_(0.3))
steps(L(c, 3, round(n3 * 0.55) - 40), L(c, 3, n3), 1900, 300, bright=900, vel=0.2)
every(L(c, 3), L(c, 4), 1.0, lambda: tick(0.18))
n4 = shotlen(c, 4)
for i in range(1, 15): put(sfx, L(c, 4, 6 + (n4 - 16) * i / 15), clink(1700 + rng.uniform(-100, 100), 0.5, 0.22), pan=0.4)
put(sfx, L(c, 4, n4 - 8), thump(0.6, 60, 0.6)); put(sfx, L(c, 4, n4 - 8), clink(900, 1.2, 0.3))

# ---- SUSPICION
c = "suspicion"
put(amb, S(c), hum(L(c, 1) - S(c), 50, 0.2, 0.4, 250))
put(amb, L(c, 1), city(L(c, 3) - L(c, 1), 0.14))
steps(L(c, 1), L(c, 2), 400, 1500, s=1.1, bright=900)
for i in range(6): put(sfx, L(c, 2, 6 + i * 9), pop_(0.22), pan=-0.6 + i * 0.24)
put(amb, L(c, 3), hum(END(c) - L(c, 3), 55, 0.2, 0.5, 250))
put(sfx, L(c, 3, 10), creak(0.7, 0.15)); put(sfx, L(c, 3, 12), thump(0.25, 100, 0.2))
steps(L(c, 3, 30), L(c, 3, 100), 1960, 1250, bright=1100)
put(sfx, L(c, 5, 20), pop_(0.25))
put(sfx, L(c, 6, 8), whoosh(0.3, 1500, 5000, 0.15)); put(sfx, L(c, 6, 14), scribble(0.9, 0.22))
n7 = shotlen(c, 7); a = round(n7 * 0.52)
put(sfx, L(c, 7, round(a * 0.62)), tear(0.55, 0.6))
put(sfx, L(c, 7, a + 10), thump(0.15, 200, 0.1))
steps(L(c, 7, a + 20), L(c, 7, n7 - 30), 1080, 1950, stride=110, bright=1100)
put(sfx, L(c, 7, n7 - 70), creak(0.6, 0.12)); put(sfx, L(c, 7, n7 - 40), thump(0.6, 70, 0.5))

# ---- MIA
c = "mia"
put(amb, S(c), hum(L(c, 1) - S(c), 55, 0.18, 0.4, 250))
every(S(c), L(c, 1), 1.0, lambda: tick(0.25))
n1 = shotlen(c, 1)
put(amb, L(c, 1, round(n1 * 0.42)), crowd(n1 * 0.58 / 30, 0.15, 300, 1800, 3))
every(L(c, 1, round(n1 * 0.42) + 10), L(c, 2), 1.7, lambda: clink(3400, 0.3, 0.05), pan=0.4)
n2 = shotlen(c, 2)
put(sfx, L(c, 2, round(n2 * 0.5) + 30), (bp(noise(0.4), 1500, 5000) * 0.12).astype(np.float32))
put(sfx, L(c, 2, round(n2 * 0.5) + 45), chime(2637, 0.18))
n3 = shotlen(c, 3)
for i in range(40):
    put(sfx, L(c, 3, i * (n3 / 41) + 8), thump(0.3, 90 + (i % 4) * 10, 0.2), pan=0.0)
put(sfx, L(c, 4, 4), creak(0.7, 0.15)); steps(L(c, 4, 22), L(c, 4, 80), 1960, 1500, bright=1100)
put(sfx, L(c, 5, 30), (bp(noise(0.5), 1800, 6000) * 0.1).astype(np.float32))
put(amb, E(c, 6, 6), rain(END(c) - E(c, 6), 0.22))

# ---- CONSEQUENCES
c = "consequences"
n0 = shotlen(c, 0); a = round(n0 * 0.22)
for i in range(8): put(sfx, S(c, i * 5 / 30), whoosh(0.35, 1500, 5000, 0.12))
crash_f = a + round((n0 - a) * 0.75 * 0.62)
put(sfx, S(c, crash_f / 30) - 0.1, hp(beep(880, 0.6, 0.15), 300)); hit(S(c, crash_f / 30), 0.9)
put(amb, L(c, 1), crowd(1.0, 0.35, 250, 2500, 6)); put(music, L(c, 1), np.concatenate([kick(0.4) for _ in range(2)]))
put(sfx, L(c, 1, 30), whoosh(0.4, 3000, 200, 0.3))
steps(L(c, 1), L(c, 1, 30), 300, 700, bright=900)
for i in range(4): steps(L(c, 2, 10 + i * 30), L(c, 2, 90 + i * 30), 1000 + i * 140, 1560 + i * 40, bright=900, vel=0.18, pan=0.4)
put(sfx, L(c, 2, round(shotlen(c, 2) * 0.66)), pop_(0.12))
put(sfx, L(c, 3, 34), pop_(0.2))
put(sfx, L(c, 3, 40), (lp(noise((shotlen(c, 3) - 40) / 30), 900) * 0.04).astype(np.float32))
n4 = shotlen(c, 4)
put(sfx, L(c, 4, round(n4 * 0.38)), whoosh(0.4, 3000, 500, 0.3))
put(amb, L(c, 4, round(n4 * 0.38)), hum((n4 * 0.24) / 30, 1000, 0.0, 0.2, 2000))
for k in range(round(n4 * 0.38), round(n4 * 0.62), 30): put(sfx, L(c, 4, k), beep(1000, 0.08, 0.15))
put(sfx, L(c, 4, round(n4 * 0.62) + 22), thump(0.4, 160, 0.15))
n5 = shotlen(c, 5); a5, b5 = round(n5 * 0.55), round(n5 * 0.76)
put(amb, L(c, 5), city(a5 / 30, 0.15))
every(L(c, 5), L(c, 5, a5), 260 / 2 / 22 / 30, lambda: step(0.3, 900))
steps(L(c, 5, a5), L(c, 5, b5 - 10), 200, 1300, stride=260, bright=1400)
put(amb, L(c, 5, a5), hum((n5 - a5) / 30 + (END(c) - L(c, 6)), 60, 0.12, 0.3, 2000))
for k in range(b5, n5, 30): put(sfx, L(c, 5, k), beep(1000, 0.08, 0.12), pan=0.3)
t = L(c, 6)
while t < END(c): put(sfx, t, beep(1000, 0.08, 0.1), pan=0.3); t += 1.0

# ---- TURNING
c = "turning"
put(amb, S(c), hum(L(c, 3) - S(c), 50, 0.18, 0.4, 250)); put(amb, S(c), city(L(c, 3) - S(c), 0.05))
n0 = shotlen(c, 0)
for i in range(13): put(sfx, L(c, 0, round(n0 * 0.35 + (n0 * 0.55) * i / 13)), clink(400 + i * 15, 0.8, 0.12), pan=-0.8 + i * 0.13)
put(sfx, L(c, 1), (bp(noise(0.6), 200, 1200) * 0.2 * env_adsr(int(0.6 * SR), 0.05, 0.2)).astype(np.float32))
n2 = shotlen(c, 2)
put(sfx, L(c, 2, round(n2 * 0.45)), whoosh(1.5, 3000, 300, 0.3, rev=True))
n3 = shotlen(c, 3); a3 = round(n3 * 0.6)
put(sfx, L(c, 3), (bp(noise(0.5), 400, 3000) * 0.15).astype(np.float32))
steps(L(c, 3, 12), L(c, 3, a3), 900, 1960, bright=1100)
put(sfx, L(c, 3, a3 - 40), creak(0.6, 0.12)); put(sfx, L(c, 3, a3 - 10), thump(0.4, 80, 0.4))
put(amb, L(c, 3, a3), rain(END(c) - L(c, 3, a3), 0.3))
put(amb, L(c, 3, a3), city(END(c) - L(c, 3, a3), 0.06))
steps(L(c, 3, a3), L(c, 4), 700, 1100, bright=1600)
n4 = shotlen(c, 4)
steps(L(c, 4), L(c, 5), 0, 2600 * n4 / (n4 + 40), bright=1800, vel=0.22)
put(sfx, L(c, 4), engine(5.0, 50, 40, 0.3, 500), pan=-0.2)
put(sfx, L(c, 4, 100), engine(2.0, 60, 90, 0.35, 900), pan=0.4)
n5 = shotlen(c, 5)
for k in range(0, 40):
    if (int(k / (2.5 * np.pi)) != int((k + 1) / (2.5 * np.pi))): put(sfx, L(c, 5, k), knock(0.6))
put(sfx, L(c, 5, 50), creak(0.8, 0.15))
put(sfx, L(c, 6, round((E(c, 6) - L(c, 6)) * 30) + 20), chime(1047, 0.12))

# ---- MESSAGE
c = "message"
n1 = shotlen(c, 1)
for fr in (0.28, 0.52, 0.78): put(sfx, L(c, 1, round(n1 * fr) + 12), knock(0.5)); put(sfx, L(c, 1, round(n1 * fr) + 12), thump(0.3, 140, 0.15))
put(sfx, L(c, 1, round(n1 * 0.92) + 12), thump(0.8, 55, 0.7))
n2 = shotlen(c, 2); a, b = round(n2 * 0.28), round(n2 * 0.52)
for seg0, seg1 in ((0, a), (a, b)):
    n = seg1 - seg0
    put(sfx, L(c, 2, seg0 + n * 0.45), whoosh(0.8, 200, 2000, 0.35))
    put(sfx, L(c, 2, seg0 + n * 0.45), thump(0.4, 55, 0.6))
for i in range(24): put(sfx, L(c, 2, b + (n2 - b) * 0.6 * i / 25), clink(1700, 0.4, 0.15), pan=(-1) ** i * 0.4)
n3 = shotlen(c, 3)
put(sfx, L(c, 3, round(n3 * 0.55)), whoosh(1.0, 2500, 300, 0.25)); put(sfx, L(c, 3, round(n3 * 0.72)), thump(0.5, 70, 0.4))
n5 = shotlen(c, 5); a5 = round((E(c, 5) - L(c, 5)) * 30 + 36)
t = L(c, 5)
while t < L(c, 5, a5) - 0.5:
    put(sfx, t, (np.sin(2 * np.pi * 440 * tt(1.0)) * 0.5 + np.sin(2 * np.pi * 480 * tt(1.0)) * 0.5).astype(np.float32) * env_adsr(SR, 0.02, 0.05) * 0.06); t += 3.0
put(amb, L(c, 5, a5), city(n5 / 30 - a5 / 30, 0.08))

# ==================================================================== MIX
def reverb(x, d=2.6, wet=0.22):
    t = tt(d)
    ir = (rng.standard_normal((len(t), 2)) * np.exp(-t * 3.2)[:, None]).astype(np.float32)
    ir[:, 0] = lp(ir[:, 0], 5000); ir[:, 1] = lp(ir[:, 1], 5000)
    out = np.stack([fftconvolve(x[:, k], ir[:, k])[: len(x)] for k in range(2)], 1)
    out *= np.sqrt(np.mean(x ** 2) + 1e-9) / (np.sqrt(np.mean(out ** 2)) + 1e-9)
    return (x * (1 - wet) + out * wet).astype(np.float32)


print("reverb...")
music = reverb(music, 2.8, 0.3)
sfx = reverb(sfx, 1.2, 0.12)

narr, nsr = sf.read(os.path.join(ROOT, "public/narration.wav"), dtype="float32")
narr = resample_poly(narr, SR, nsr).astype(np.float32)
nar = np.zeros(N, np.float32); nar[: min(N, len(narr))] = narr[:N]
# side-chain envelope
e = np.abs(nar)
e = lp(e, 4.0, 1)
e = np.clip(e / (np.percentile(e[e > 1e-4], 60) + 1e-6), 0, 1)
duck = (1 - 0.62 * e).astype(np.float32)


def norm_rms(x, target_db):
    r = np.sqrt(np.mean(x ** 2) + 1e-12)
    return x * (10 ** (target_db / 20) / r)


music = norm_rms(music, -27) * duck[:, None]
amb = norm_rms(amb, -36) * (1 - 0.3 * e)[:, None]
sfx = norm_rms(sfx, -31)
voice = norm_rms(nar, -18.5)
voice = hp(voice, 70)
mix = music + amb + sfx + np.stack([voice, voice], 1)
mix = hp(mix.T, 35).T
# gentle soft-clip limiter at -1 dBFS
peak = 10 ** (-1 / 20)
mix = np.tanh(mix / peak * 0.9) * peak
end = int(DUR * SR)
fade = int(1.0 * SR)
mix[end - fade:end] *= np.linspace(1, 0, fade)[:, None]
mix = mix[:end]
os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
sf.write(os.path.join(ROOT, "public/mix.wav"), mix.astype(np.float32), SR, subtype="PCM_16")
json.dump({"mix": True}, open(os.path.join(ROOT, "src/generated/meta.json"), "w"))
rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)))
print(f"mix.wav {DUR:.1f}s  rms {rms:.1f} dBFS  peak {20*np.log10(np.abs(mix).max()):.1f} dBFS")
