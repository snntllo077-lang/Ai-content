"""Synthesise the score and sound design from src/generated/events.json.

No samples, no voices: everything is generated with numpy, timed to the picture.
Writes two 48 kHz stereo stems (so music and effects can duck differently under
the narration):  public/audio/music.wav  and  public/audio/sfx.wav

Music: D Hijaz (D Eb F# G A Bb C), 96 BPM from chapter 1. Drone + oud-like plucks +
frame drum (maqsum), intensity per section. SFX: one sound per visible event.
"""
import json
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
EV = json.load(open(os.path.join(ROOT, "src/generated/events.json")))
TOTAL = EV["total"]
N = int(np.ceil(TOTAL * SR)) + SR
rng = np.random.default_rng(1410)
music = np.zeros((2, N), np.float32)
sfx = np.zeros((2, N), np.float32)


# ---------------------------------------------------------------- helpers
def tt(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)


def band(x, lo, hi, soft=0.25):
    """FFT band-pass with raised-cosine skirts (lo/hi in Hz)."""
    if len(x) < 16:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo > 0:
        a, b = lo * (1 - soft), lo
        m = np.where(f < a, 0, np.where(f < b, 0.5 - 0.5 * np.cos(np.pi * (f - a) / max(1e-9, b - a)), m))
    if hi < SR / 2:
        a, b = hi, hi * (1 + soft)
        m = np.where(f > b, 0, np.where(f > a, m * (0.5 + 0.5 * np.cos(np.pi * (f - a) / max(1e-9, b - a))), m))
    return np.fft.irfft(X * m, len(x)).astype(np.float32)


BANDS = [150, 300, 600, 1200, 2400, 4800, 9000]


def sweep_noise(d, f0, f1, width=0.9):
    """Noise whose spectral centre glides f0 -> f1 (log), built from crossfaded bands."""
    n = noise(d)
    t = np.linspace(0, 1, len(n))
    centre = np.exp(np.log(f0) + (np.log(f1) - np.log(f0)) * t)
    out = np.zeros_like(n)
    for i, fc in enumerate(BANDS):
        layer = band(n, fc / 1.6, fc * 1.6)
        w = np.exp(-((np.log(centre) - np.log(fc)) ** 2) / (2 * width ** 2))
        out += layer * w
    return out


def env(n, a, r, shape=2.0):
    """attack (s) / release (s) envelope over n samples."""
    e = np.ones(n, np.float32)
    na, nr = int(a * SR), int(r * SR)
    if na > 0:
        e[:na] = np.linspace(0, 1, na) ** shape
    if nr > 0:
        e[-nr:] *= np.linspace(1, 0, nr) ** shape
    return e


def dec(n, tau):
    return np.exp(-np.arange(n) / (tau * SR)).astype(np.float32)


def put(bus, t, x, gain=1.0, pan=0.0):
    """Add mono x at time t (s) with constant-power pan (-1..1)."""
    i = int(t * SR)
    if i >= N or len(x) == 0:
        return
    if i < 0:
        x = x[-i:]
        i = 0
    x = x[: N - i]
    l = np.cos((pan + 1) * np.pi / 4) * gain
    r = np.sin((pan + 1) * np.pi / 4) * gain
    bus[0, i : i + len(x)] += x * l
    bus[1, i : i + len(x)] += x * r


def sine(f, d, phase=0.0):
    return np.sin(2 * np.pi * f * tt(d) + phase).astype(np.float32)


def chirp(f0, f1, d):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / max(d, 1e-6))
    return np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32)


def section_at(t):
    for s in EV["sections"]:
        if s["t0"] <= t < s["t1"]:
            return s["key"]
    return EV["sections"][-1]["key"]


# ---------------------------------------------------------------- music
NOTE = lambda semis, base=293.66: base * 2 ** (semis / 12)  # D4 base
HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]
# per-section intensities: drone, drum, melody
MIX = {
    "intro": (0.30, 0.0, 0.0), "khufu": (0.60, 0.55, 0.8), "height": (0.6, 0.6, 0.5), "blocks": (0.6, 0.7, 0.5),
    "twenty": (0.7, 0.9, 0.4), "myth": (0.22, 0.0, 0.0), "village": (0.5, 0.45, 0.8), "papyrus": (0.45, 0.0, 0.7),
    "nile": (0.55, 0.4, 0.8), "mural": (0.55, 0.6, 0.5), "ramp": (0.6, 0.6, 0.4), "white": (0.7, 0.3, 0.9),
    "record": (0.7, 0.6, 0.6), "finale": (0.85, 0.8, 1.0), "outro": (0.35, 0.0, 0.3),
}


def intensity_curve(idx):
    """Per-sample intensity for one of drone/drum/melody, smoothed over 0.6 s at section changes."""
    c = np.zeros(N, np.float32)
    for s in EV["sections"]:
        a, b = int(s["t0"] * SR), int(min(s["t1"], TOTAL + 1) * SR)
        c[a:b] = MIX.get(s["key"], (0.4, 0.3, 0.4))[idx]
    k = int(0.6 * SR)
    ker = np.hanning(k).astype(np.float32)
    ker /= ker.sum()
    return np.convolve(c, ker, mode="same").astype(np.float32)


drone_amt = intensity_curve(0)
drum_amt = intensity_curve(1)
mel_amt = intensity_curve(2)

# end: fade the whole score over the last 4 s
fade = np.ones(N, np.float32)
fe = int((TOTAL - 4) * SR)
fade[fe : int(TOTAL * SR)] = np.linspace(1, 0, int(TOTAL * SR) - fe)
fade[int(TOTAL * SR) :] = 0

# drone: D2, A2, D3 (+ slow detune chorus, harmonic rolloff)
t_all = np.arange(N) / SR
drone = np.zeros(N, np.float32)
for f, a in [(73.42, 1.0), (110.0, 0.55), (146.83, 0.35)]:
    for h in range(1, 7):
        for det in (-0.12, 0.12):
            drone += (a / h ** 1.7) * np.sin(2 * np.pi * (f * h + det * h) * t_all + rng.uniform(0, 6.28)).astype(np.float32)
drone *= (0.82 + 0.18 * np.sin(2 * np.pi * 0.07 * t_all)).astype(np.float32)
drone = drone / np.abs(drone).max() * 0.12
music[0] += drone * drone_amt * fade
music[1] += np.roll(drone, 2400) * drone_amt * fade  # slight stereo offset


def pluck(f, d=1.8, bright=1.0):
    t = tt(d)
    x = np.zeros(len(t), np.float32)
    for n in range(1, 12):
        fn = f * n * (1 + 0.0004 * n * n)
        x += (1 / n) * np.exp(-t * (2.2 + 1.5 * n / bright)) * np.sin(2 * np.pi * fn * t)
    att = band(noise(0.012), 800, 5000) * np.linspace(1, 0, int(0.012 * SR))
    x[: len(att)] += att * 0.4
    return x * env(len(x), 0.002, 0.2, 1.0)


BPM = 96
BEAT = 60 / BPM
ch1 = next((s["t0"] for s in EV["sections"] if s["key"] == "khufu"), 7.5)
MOTIFS = [
    [0, 1, 4, 5, 4, 1, 0, None],
    [7, 8, 7, 5, 4, 5, 4, None],
    [0, 4, 5, 7, 8, 7, 5, 4],
    [12, 10, 8, 7, 5, 4, 1, 0],
]
bar = 0
t = ch1
while t < TOTAL - 2:
    key = section_at(t)
    m_int = MIX.get(key, (0, 0, 0))[2]
    if m_int > 0 and bar % 4 in (0, 2):
        motif = MOTIFS[(bar // 2 + (1 if key in ("white", "finale") else 0)) % len(MOTIFS)]
        octave = 12 if key == "white" else 0
        base = 146.83 if key in ("papyrus", "outro") else 293.66
        for k, semi in enumerate(motif):
            if semi is None:
                continue
            tn = t + k * BEAT / 2
            put(music, tn, pluck(NOTE(semi + octave, base)), 0.10 * m_int, pan=rng.uniform(-0.3, 0.3))
    if key == "nile":  # flowing arpeggio
        for k in range(8):
            put(music, t + k * BEAT / 2, pluck(NOTE([0, 7, 12, 16, 12, 7, 4, 7][k], 146.83), 1.2, 0.8), 0.05, pan=-0.4 + 0.1 * k)
    t += 4 * BEAT
    bar += 1


def doum():
    d = 0.5
    x = chirp(95, 48, d) * dec(int(d * SR), 0.16)
    x[: int(0.004 * SR)] += band(noise(0.004), 200, 2000) * 0.6
    return x


def tek():
    d = 0.09
    return band(noise(d), 1800, 7000) * dec(int(d * SR), 0.025) * 0.8 + sine(620, d) * dec(int(d * SR), 0.02) * 0.4


DOUM, TEK = doum(), tek()
MAQSUM = ["D", "T", None, "T", "D", None, "T", None]
t = ch1
i = 0
while t < TOTAL - 4:
    key = section_at(t)
    amt = MIX.get(key, (0, 0, 0))[1]
    if amt > 0:
        hit = MAQSUM[i % 8]
        if hit == "D" and key not in ("village", "white"):
            put(music, t, DOUM, 0.32 * amt)
        elif hit == "T":
            put(music, t, TEK, 0.14 * amt, pan=0.25)
        if key == "twenty":  # time-lapse shaker on 16ths
            for s in range(2):
                put(music, t + s * BEAT / 4, band(noise(0.03), 5000, 12000) * dec(int(0.03 * SR), 0.008), 0.05, pan=-0.3)
    t += BEAT / 2
    i += 1

# finale strings swell
fin = next((s for s in EV["sections"] if s["key"] == "finale"), None)
if fin:
    d = fin["t1"] - fin["t0"] + 3
    tt_ = tt(d)
    x = np.zeros(len(tt_), np.float32)
    for f in (73.42, 92.5, 110.0, 146.83, 185.0):
        for h in range(1, 9):
            x += (1 / h ** 1.3) * np.sin(2 * np.pi * f * h * tt_ * (1 + 0.0015 * np.sin(2 * np.pi * 5 * tt_)))
    x = band(x, 60, 2500) / np.abs(x).max() * env(len(x), 2.5, 2.5, 1.5)
    put(music, fin["t0"], x, 0.12)
    put(music, fin["t0"] + 0.01, np.roll(x, 900), 0.06, pan=0.6)

# end screen: final resolving low pluck at narration end
put(music, EV["narrationEnd"] + 0.2, pluck(73.42 * 2, 4.0, 0.7), 0.25)
put(music, EV["narrationEnd"] + 0.2, pluck(110.0 * 2, 4.0, 0.7), 0.15, pan=0.3)

# ---------------------------------------------------------------- sfx library
def whoosh(d, f0=300, f1=2400, gain=1.0):
    x = sweep_noise(max(d, 0.08), f0, f1)
    n = len(x)
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    return x * e * 0.5 * gain


def thud(gain=1.0):
    d = 0.6
    x = chirp(80, 38, d) * dec(int(d * SR), 0.18)
    x += band(noise(d), 40, 400) * dec(int(d * SR), 0.06) * 0.8
    return x * gain


def knock(f=220, gain=1.0):
    d = 0.14
    x = sine(f, d) * dec(int(d * SR), 0.03) + band(noise(d), 300, 1600) * dec(int(d * SR), 0.012) * 0.7
    return x * gain


def click(f=2200, gain=1.0):
    d = 0.02
    return (sine(f, d) * dec(int(d * SR), 0.003) + band(noise(d), 1500, 8000) * dec(int(d * SR), 0.002) * 0.6) * gain


def creak(d=0.45):
    t = tt(d)
    f = 140 + 30 * np.sin(2 * np.pi * 3 * t) + rng.standard_normal(len(t)).cumsum() * 0.02
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return band(saw.astype(np.float32), 300, 2500) * env(len(t), 0.05, 0.15) * 0.4


def crackle(d, rate=9, lo=1200, hi=6000):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    for _ in range(int(d * rate)):
        i = rng.integers(0, max(1, n - 2000))
        b = band(noise(0.02), lo, hi) * dec(int(0.02 * SR), 0.003) * rng.uniform(0.3, 1.0)
        x[i : i + len(b)] += b
    return x


def pop(gain=1.0):
    d = 0.08
    return chirp(280, 760, d) * dec(int(d * SR), 0.025) * gain


def shimmer(d, f0=2200, f1=4400):
    t = tt(d)
    x = np.zeros(len(t), np.float32)
    for k, f in enumerate(np.linspace(f0, f1, 6)):
        x += np.sin(2 * np.pi * f * t + k) * (0.5 + 0.5 * np.sin(2 * np.pi * (6 + k) * t))
    return x / 6 * env(len(t), d * 0.4, d * 0.5, 1.2) * 0.25


def water(d, level=1.0):
    x = band(noise(d), 200, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * tt(d) + rng.uniform(0, 6)))
    for _ in range(int(d * 3)):
        put_t = rng.uniform(0, max(0.01, d - 0.1))
        i = int(put_t * SR)
        b = chirp(500, 1200, 0.05) * dec(int(0.05 * SR), 0.012) * 0.6
        x[i : i + len(b)] += b[: len(x) - i]
    return x * env(len(x), 0.4, 0.6, 1.0) * 0.12 * level


def boom():
    d = 1.6
    x = chirp(70, 32, d) * dec(int(d * SR), 0.45) + band(noise(d), 30, 300) * dec(int(d * SR), 0.15) * 0.6
    pre = whoosh(0.7, 2000, 300) * np.linspace(0, 1, int(0.7 * SR)) ** 2
    return pre, x


# ---------------------------------------------------------------- place events
G = 1.0
for e in EV["events"]:
    t, k, v, d = e["t"], e["k"], e.get("v", 1.0), e.get("d", 0.4)
    pan = float(rng.uniform(-0.35, 0.35))
    if k == "trans_gust":
        x = whoosh(d + 0.2, 250, 3500) + band(noise(d + 0.2), 3000, 10000) * env(int((d + 0.2) * SR), 0.1, 0.2) * 0.15
        n = len(x)
        put(sfx, t - 0.1, x * np.linspace(1, 0.6, n), 0.55, pan=-0.6)
        put(sfx, t - 0.05, x * np.linspace(0.6, 1, n), 0.55, pan=0.6)
    elif k == "trans_block":
        x = band(noise(d + 0.1), 80, 900) * (0.6 + 0.4 * band(noise(d + 0.1), 5, 30) ** 2).clip(0, 2) * env(int((d + 0.1) * SR), 0.05, 0.1)
        put(sfx, t, x, 0.35, pan=0.5)
        put(sfx, t + d * 0.5, thud(0.5), 1.0)
    elif k == "trans_page":
        x = band(noise(d), 1500, 7000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 24 * tt(d)))) * env(int(d * SR), 0.03, 0.15)
        put(sfx, t, x, 0.35, pan=0.4)
    elif k == "trans_ripple":
        for j in range(6):
            put(sfx, t + j * 0.06, chirp(380 + 60 * j, 900, 0.07) * dec(int(0.07 * SR), 0.02), 0.25, pan=-0.5 + 0.2 * j)
        put(sfx, t, water(0.8, 2.0), 1.0)
    elif k == "trans_stamp":
        put(sfx, t, whoosh(0.17, 3000, 400), 0.6)
        put(sfx, t + 0.17, thud(1.0), 1.0)
        put(sfx, t + 0.17, band(noise(0.08), 1500, 8000) * dec(int(0.08 * SR), 0.02), 0.4)
    elif k == "trans_burn":
        put(sfx, t, crackle(0.6, 60) * env(int(0.6 * SR), 0.05, 0.3), 0.6)
        put(sfx, t, whoosh(0.5, 200, 1500), 0.5)
    elif k == "trans_match":
        put(sfx, t, whoosh(0.4, 150, 900), 0.7)
    elif k == "fire_bed":
        x = crackle(d, 10) + band(noise(d), 40, 260) * 0.25
        put(sfx, t, x * env(len(x), 0.6, 0.4, 1.0), 0.5, pan=0.25)
    elif k == "dive":
        x = whoosh(d + 0.1, 200, 6000) * np.linspace(0.3, 1.4, int((d + 0.1) * SR))
        put(sfx, t, x, 0.6)
        put(music, t, chirp(110, 440, d) * np.linspace(0, 1, int(d * SR)) ** 2 * 0.25, 1.0)
    elif k == "sun_swell":
        dd = 2.4
        x = sum(np.sin(2 * np.pi * f * tt(dd)) for f in (146.83, 185.0, 220.0, 293.66)).astype(np.float32)
        put(music, t, x * env(len(x), 0.05, 1.8, 1.2) * 0.06, 1.0)
        put(sfx, t, thud(0.6), 1.0)
    elif k == "chapter":
        pre, hit = boom()
        put(sfx, t - 0.7, pre, 0.35)
        put(sfx, t, hit, 0.55)
    elif k == "swish":
        put(sfx, t, whoosh(0.25, 600, 4000), 0.4 * v, pan)
    elif k == "whoosh":
        put(sfx, t, whoosh(d, 250, 2500), 0.5 * v, pan)
    elif k == "knock":
        put(sfx, t, knock(rng.uniform(180, 260)), 0.5 * v, pan)
    elif k == "click":
        put(sfx, t, knock(rng.uniform(380, 520)), 0.35 * v, pan)
    elif k == "tick":
        put(sfx, t, click(2400), 0.22 * v, 0.2)
    elif k == "tick_end":
        put(sfx, t, sine(1568, 0.25) * dec(int(0.25 * SR), 0.06), 0.12)
    elif k == "ratchet":
        for j in range(int(d * 18)):
            put(sfx, t + j / 18, click(1800), 0.12, 0.3)
    elif k == "thud":
        put(sfx, t, thud(v), 0.9)
    elif k == "riser":
        x = whoosh(d, 300, 5000) * np.linspace(0.2, 1, int(d * SR))
        put(sfx, t, x, 0.4 * v)
    elif k == "creak":
        put(sfx, t, creak(), 0.6 * v, pan)
    elif k == "clunk":
        dd = 0.35
        x = sum(np.sin(2 * np.pi * f * tt(dd)) * dec(int(dd * SR), tau) for f, tau in ((310, 0.12), (742, 0.07), (1283, 0.04))).astype(np.float32)
        put(sfx, t, x * 0.5 + thud(0.4)[: len(x)], 0.6 * v, pan)
    elif k == "cycle":
        put(sfx, t, knock(300 + 160 * v), 0.25 * v, -0.2)
    elif k == "projector":
        n = int(d * SR)
        x = np.zeros(n, np.float32)
        c = click(900)
        for j in range(int(d * 24)):
            i = int(j / 24 * SR)
            x[i : i + len(c)] += c[: n - i] * 0.35
        x += (sine(60, d) * 0.1 + sine(120, d) * 0.06 + band(noise(d), 2000, 6000) * 0.05)[:n]
        put(sfx, t, x * env(n, 0.3, 0.3, 1.0), 0.22)
    elif k == "stamp":
        put(sfx, t, thud(1.2), 1.0)
        put(sfx, t, band(noise(0.1), 1200, 9000) * dec(int(0.1 * SR), 0.025), 0.6)
    elif k == "pop":
        put(sfx, t, pop(), 0.35 * v, pan)
    elif k == "crowd_wave":
        for j in range(14):
            put(sfx, t + rng.uniform(0, 0.45), band(noise(0.07), 80, 700) * dec(int(0.07 * SR), 0.02), 0.25 * v, float(rng.uniform(-0.8, 0.8)))
    elif k == "cheer":
        put(sfx, t, DOUM, 0.6)
        put(sfx, t + 0.12, DOUM, 0.45)
        put(sfx, t, whoosh(0.6, 300, 3000), 0.3)
    elif k == "unroll":
        x = band(noise(d), 900, 5000) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt(d))) * env(int(d * SR), 0.1, 0.3)
        put(sfx, t, x, 0.3, 0.1)
    elif k == "quill":
        n = int(d * SR)
        x = np.zeros(n, np.float32)
        tq = 0.0
        while tq < d - 0.1:
            dd = rng.uniform(0.02, 0.07)
            b = band(noise(dd), 3000, 9000) * env(int(dd * SR), 0.005, 0.01)
            i = int(tq * SR)
            x[i : i + len(b)] += b[: n - i]
            tq += rng.uniform(0.12, 0.3)
        put(sfx, t, x, 0.07, 0.15)
    elif k == "flip":
        put(sfx, t, band(noise(0.12), 1500, 7000) * env(int(0.12 * SR), 0.01, 0.08), 0.35 * v, pan)
    elif k == "mark":
        put(sfx, t, whoosh(0.18, 2000, 5000), 0.25 * v, pan)
    elif k == "draw":
        x = band(noise(d), 2500, 7000) * env(int(d * SR), 0.1, 0.3, 1.0)
        put(sfx, t, x, 0.12 * v, pan)
    elif k == "water_bed":
        put(sfx, t, water(d, v), 1.0)
    elif k == "boat":
        for j in range(int(d / 1.0)):
            put(sfx, t + j * 1.0, whoosh(0.5, 300, 1500), 0.25, -0.2)
    elif k == "grind":
        x = band(noise(d), 60, 700) * (0.5 + 0.5 * np.abs(band(noise(d), 8, 40))).clip(0, 2) * env(int(d * SR), 0.1, 0.1)
        put(sfx, t, x, 0.4 * v, -0.3)
    elif k == "splash":
        put(sfx, t, band(noise(0.5), 300, 6000) * dec(int(0.5 * SR), 0.12), 0.45 * v)
        put(sfx, t + 0.1, water(0.6, 2.0), 1.0)
    elif k == "shimmer":
        put(sfx, t, shimmer(1.2), 1.0)
    elif k == "haul":
        put(sfx, t, DOUM, 0.35 * v)
    elif k == "pour":
        n = int(d * SR)
        x = band(noise(d), 700, 3500) * (np.abs(band(noise(d), 4, 18)) * 1.6).clip(0, 1.5)
        put(sfx, t, x * env(n, 0.15, 0.4), 0.07 * v, -0.2)
    elif k == "needle":
        dd = 0.6
        boing = np.sin(2 * np.pi * (300 + 25 * np.sin(2 * np.pi * 14 * tt(dd))) * tt(dd)) * dec(int(dd * SR), 0.15)
        put(sfx, t, knock(520, 1.0), 0.6, 0.5)
        put(sfx, t + 0.02, boing.astype(np.float32), 0.18, 0.5)
    elif k == "wind_bed":
        x = band(noise(d), 100, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * tt(d)))
        put(sfx, t, x * env(len(x), 0.8, 0.8, 1.0), 0.08)
    elif k == "rumble":
        put(sfx, t, band(noise(d), 30, 250) * env(int(d * SR), 0.05, 0.3), 0.6)
        put(sfx, t + d * 0.7, knock(160), 0.5)
    elif k == "rope":
        put(sfx, t, creak(d), 0.5, -0.3)
        put(sfx, t + 0.1, creak(d * 0.8), 0.4, 0.3)
    elif k == "pulse":
        put(sfx, t, sine(660, 0.08) * dec(int(0.08 * SR), 0.02), 0.1 * v)
    elif k == "cascade":
        for j in range(140):
            u = j / 139
            put(sfx, t + u * d + rng.uniform(-0.02, 0.02), click(rng.uniform(2800, 5200)), 0.06, -0.7 + 1.4 * u)
    elif k == "sweep":
        put(sfx, t, shimmer(d, 2500, 6000), 1.4)
    elif k == "step":
        put(sfx, t, band(noise(0.08), 70, 600) * dec(int(0.08 * SR), 0.02), 0.3 * v, pan)
    elif k == "type":
        c = click(1300)
        c[: int(0.015 * SR)] += band(noise(0.015), 2000, 6000) * 0.3
        put(sfx, t, c, 0.3 * v, 0.1)
    elif k == "night_bed":
        n = int(d * SR)
        x = band(noise(d), 100, 700) * 0.2
        for cpan in (-0.6, 0.6):
            tc = rng.uniform(0, 0.8)
            ch = np.zeros(n, np.float32)
            while tc < d - 0.3:
                for p in range(3):
                    b = sine(4600 + rng.uniform(-80, 80), 0.025) * env(int(0.025 * SR), 0.004, 0.012)
                    i = int((tc + p * 0.04) * SR)
                    ch[i : i + len(b)] += b[: n - i]
                tc += rng.uniform(0.7, 1.1)
            put(sfx, t, ch * env(n, 1.5, 3.0, 1.0), 0.05, cpan)
        put(sfx, t, x * env(n, 1.5, 3.0, 1.0), 0.15)


# ---------------------------------------------------------------- reverb + master
def reverb(bus, seconds, wet):
    n_ir = int(seconds * SR)
    out = np.empty_like(bus)
    for ch in range(2):
        ir = rng.standard_normal(n_ir).astype(np.float32) * np.exp(-np.arange(n_ir) / (seconds / 6.9 * SR))
        ir = band(ir, 120, 7000)
        ir /= np.sqrt((ir ** 2).sum())
        L = 1 << 18
        y = np.zeros(bus.shape[1] + n_ir, np.float32)
        H = np.fft.rfft(ir, L + n_ir)
        for s0 in range(0, bus.shape[1], L):
            seg = bus[ch, s0 : s0 + L]
            Y = np.fft.irfft(np.fft.rfft(seg, L + n_ir) * H, L + n_ir)
            y[s0 : s0 + L + n_ir] += Y[: len(y) - s0].astype(np.float32)
        out[ch] = bus[ch] * (1 - wet) + y[: bus.shape[1]] * wet * 2.2
    return out


def tone(bus, hpf=40.0, shelf_f=120.0, shelf_db=-4.0):
    f = np.fft.rfftfreq(bus.shape[1], 1 / SR)
    hp = 1 / np.sqrt(1 + (hpf / np.maximum(f, 1e-3)) ** 8)  # 4th-order-ish high-pass
    sh = 10 ** (shelf_db / 20) + (1 - 10 ** (shelf_db / 20)) / (1 + (shelf_f / np.maximum(f, 1e-3)) ** 2)
    for ch in range(2):
        bus[ch] = np.fft.irfft(np.fft.rfft(bus[ch]) * hp * sh, bus.shape[1]).astype(np.float32)
    return bus


music = tone(music)
sfx = tone(sfx, hpf=35.0, shelf_db=0.0)
music = reverb(music, 2.4, 0.28)
sfx = reverb(sfx, 1.2, 0.12)


def write(path, bus):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(bus.T, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    txt = r.stderr
    i = txt.rfind("I:")
    tp = txt.rfind("Peak:")
    return float(txt[i + 2 :].split("LUFS")[0]), float(txt[tp + 5 :].split("dBFS")[0])


music = music[:, : int(TOTAL * SR)]
sfx = sfx[:, : int(TOTAL * SR)]
tmp = os.path.join(ROOT, "out", "_mix.wav")
def limiter_gain(mix, ceiling=0.66, block=128, release=0.12):
    """Look-ahead brickwall gain for the stem sum (same gain applied to both stems)."""
    a = np.abs(mix).max(axis=0)
    nb = int(np.ceil(len(a) / block))
    a = np.pad(a, (0, nb * block - len(a)))
    need = np.minimum(1.0, ceiling / np.maximum(a.reshape(nb, block).max(axis=1), 1e-9))
    need = np.minimum(need, np.roll(need, -1))  # look one block ahead
    need = np.minimum(need, np.roll(need, -2))
    g = np.empty_like(need)
    k = np.exp(-block / (release * SR))
    cur = 1.0
    for i in range(nb):
        cur = need[i] if need[i] < cur else need[i] + (cur - need[i]) * k
        g[i] = cur
    gs = np.interp(np.arange(nb * block), np.arange(nb) * block + block / 2, g)
    return gs[: mix.shape[1]].astype(np.float32)


target = -16.0 if not EV["hasNarration"] else -22.0  # leave room for the voice when it exists
pre = 1.0
for _ in range(3):
    m2, s2 = music * pre, sfx * pre
    g = limiter_gain(m2 + s2)
    m2 *= g
    s2 *= g
    write(tmp, m2 + s2)
    I, TP = lufs(tmp)
    pre *= 10 ** ((target - I) / 20)
music, sfx = m2, s2
write(os.path.join(ROOT, "public/audio/music.wav"), music)
write(os.path.join(ROOT, "public/audio/sfx.wav"), sfx)
write(tmp, music + sfx)
I, TP = lufs(tmp)
os.remove(tmp)
print(f"stems written: public/audio/music.wav, public/audio/sfx.wav · {TOTAL:.2f} s · mix {I:.1f} LUFS, peak {TP:.1f} dBFS")
