"""Kinematik ovoz dizayni: rome/out/timeline.json -> rome/out/mix.wav (48 kHz, stereo).

Namunalar (sample) ishlatilmaydi: hamma narsa numpy bilan sintez qilinadi va kadrdagi
hodisalarga (portal, zarba, tanga, momaqaldiroq, qadam...) aniq vaqtda bog'lanadi.
Uch shina: AMB (muhit), SFX (effektlar), MUS (musiqa) + umumiy reverb.
"""
import json
import os
import subprocess
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out")
SR = 48000
TL = json.load(open(os.path.join(OUT, "timeline.json")))
TOTAL = TL["total"]
N = int((TOTAL + 4) * SR)
rng = np.random.default_rng(476)

amb = np.zeros((2, N), np.float32)
sfx = np.zeros((2, N), np.float32)
mus = np.zeros((2, N), np.float32)
send = np.zeros((2, N), np.float32)  # reverb'ga yuboriladigan


# ------------------------------------------------------------------ asboblar
def T(d):
    return np.arange(int(d * SR), dtype=np.float32) / SR


def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)


def band(x, lo, hi, soft=0.3):
    if len(x) < 32:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo > 0:
        a = lo * (1 - soft)
        m *= np.clip((f - a) / max(1e-6, lo - a), 0, 1)
    if hi < SR / 2:
        b = hi * (1 + soft)
        m *= np.clip((b - f) / max(1e-6, b - hi), 0, 1)
    return np.fft.irfft(X * m, len(x)).astype(np.float32)


def brown(d):
    x = np.cumsum(noise(d))
    x -= np.linspace(x[0], x[-1], len(x))
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def expdec(n, tau):
    return np.exp(-np.arange(n) / SR / tau).astype(np.float32)


def fade(x, fi=0.01, fo=0.05):
    n = len(x)
    a, b = min(n, int(fi * SR)), min(n, int(fo * SR))
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def put(bus, t, x, gain=1.0, pan=0.0, rev=0.0):
    i = int(t * SR)
    if i >= N or len(x) == 0:
        return
    if i < 0:
        x = x[..., -i:]
        i = 0
    x = x[..., : N - i]
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    if x.ndim == 1:
        bus[0, i:i + len(x)] += x * gain * l * 1.414
        bus[1, i:i + len(x)] += x * gain * r * 1.414
        if rev:
            send[0, i:i + len(x)] += x * gain * rev * l
            send[1, i:i + len(x)] += x * gain * rev * r
    else:
        bus[:, i:i + x.shape[1]] += x * gain
        if rev:
            send[:, i:i + x.shape[1]] += x * gain * rev


def sweep_noise(d, f0, f1, q=0.6, steps=24):
    """Markaziy chastotasi f0 -> f1 ga siljiydigan shovqin (bo'laklarda filtrlangan)."""
    n = int(d * SR)
    out = np.zeros(n, np.float32)
    src = noise(d)
    edges = np.linspace(0, n, steps + 1).astype(int)
    win = int(0.03 * SR)
    for k in range(steps):
        a, b = max(0, edges[k] - win), min(n, edges[k + 1] + win)
        fc = f0 * (f1 / f0) ** ((k + 0.5) / steps)
        seg = band(src[a:b], fc * (1 - q), fc * (1 + q))
        w = np.ones(b - a, np.float32)
        r = min(2 * win, (b - a) // 2)
        if a > 0 and r > 0:
            w[:r] = np.linspace(0, 1, r)
        if b < n and r > 0:
            w[-r:] = np.linspace(1, 0, r)
        out[a:b] += seg * w
    return out


def sine(f, d, ph=0.0):
    t = T(d)
    if callable(f):
        return np.sin(2 * np.pi * np.cumsum(f(t)) / SR + ph).astype(np.float32)
    return np.sin(2 * np.pi * f * t + ph).astype(np.float32)


def saw(f, d, detune=0.0):
    t = T(d)
    return (2 * ((f * (1 + detune) * t) % 1.0) - 1).astype(np.float32)


def norm(x, peak=1.0):
    m = np.abs(x).max()
    return x * (peak / m) if m > 0 else x


# ------------------------------------------------------------------ SFX kutubxonasi
def boom(d=3.0, f0=55, f1=32, big=1.0):
    n = int(d * SR)
    sub = sine(lambda t: f1 + (f0 - f1) * np.exp(-t * 6), d) * expdec(n, 0.9 * big)
    body = band(noise(d), 40, 400) * expdec(n, 0.25 * big) * 1.2
    crack = band(noise(d), 1500, 9000) * expdec(n, 0.03) * 0.5
    return fade(norm(sub * 1.0 + body + crack), 0.002, 0.3)


def riser(d, f0=300, f1=7000):
    n = int(d * SR)
    x = sweep_noise(d, f0, f1, 0.5)
    tone = sine(lambda t: 110 * 2 ** (3 * t / d), d) * 0.25 + sine(lambda t: 220 * 2 ** (3 * t / d), d) * 0.12
    e = (np.linspace(0, 1, n) ** 2.2).astype(np.float32)
    return fade(norm((x + tone) * e), 0.05, 0.02)


def whoosh(d=1.2, f0=400, f1=2500, rev=False):
    n = int(d * SR)
    x = sweep_noise(d, f0, f1, 0.7, 16)
    t = np.linspace(0, 1, n)
    e = (np.sin(np.pi * t ** (0.5 if not rev else 2.0)) ** 2).astype(np.float32)
    return fade(norm(x * e), 0.01, 0.05)


def chime(base=880, n=5, spread=0.07, d=2.5):
    out = np.zeros(int((d + n * spread) * SR), np.float32)
    for k in range(n):
        f = base * (1, 1.25, 1.5, 2, 2.5, 3)[k % 6]
        x = sine(f, d) * 0.6 + sine(f * 2.76, d) * 0.25 + sine(f * 5.4, d) * 0.1
        x *= expdec(len(x), 0.6)
        i = int(k * spread * SR)
        out[i:i + len(x)] += x
    return fade(norm(out), 0.002, 0.2)


def clink(f=2400, d=0.6):
    parts = [(1, 1), (1.47, 0.6), (2.09, 0.5), (2.56, 0.35), (3.3, 0.25)]
    x = sum(sine(f * r, d) * a for r, a in parts) * expdec(int(d * SR), 0.12)
    x += band(noise(d), 3000, 12000) * expdec(int(d * SR), 0.004) * 0.6
    return fade(norm(x), 0.0005, 0.1)


def crack(d=0.5, soft=False):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    for _ in range(14 if not soft else 6):
        i = int(rng.random() * n * 0.6)
        L = int(SR * (0.002 + rng.random() * 0.01))
        x[i:i + L] += rng.standard_normal(min(L, n - i)).astype(np.float32) * (0.4 + rng.random())
    x = band(x, 600, 9000) + band(x, 60, 400) * 1.5
    x += band(noise(d), 80, 300) * expdec(n, 0.08) * 0.5
    return fade(norm(x), 0.001, 0.05)


def creak(d=1.4):
    t = T(d)
    f = 70 + 25 * np.sin(2 * np.pi * 1.3 * t) + 10 * np.sin(2 * np.pi * 7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * np.cumsum(f * 9) / SR) > 0.6)
    x = band(x.astype(np.float32), 80, 1500)
    e = np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.7
    return fade(norm(x * e.astype(np.float32)), 0.05, 0.2)


def thunder(d=4.5):
    n = int(d * SR)
    x = band(brown(d), 25, 400) * 1.0 + band(noise(d), 200, 2000) * 0.15
    e = np.zeros(n, np.float32)
    for _ in range(6):
        c = rng.random() * 0.5
        e += expdec(n, 0.4 + rng.random()) * np.clip((np.arange(n) / SR - c) * 20, 0, 1) * (0.4 + rng.random())
    x *= e
    x[: int(0.15 * SR)] += band(noise(0.15), 800, 8000) * expdec(int(0.15 * SR), 0.03) * 0.6
    return fade(norm(x), 0.002, 0.8)


def cheer(d=1.1):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    for _ in range(18):
        f = 220 + rng.random() * 260
        v = saw(f, d) * 0.5
        v = band(v, 300, 2600)
        x += v * (0.3 + rng.random() * 0.7)
    x += band(noise(d), 400, 3500) * 0.6
    t = np.linspace(0, 1, n)
    e = (np.sin(np.pi * np.clip(t * 1.2, 0, 1)) ** 1.5).astype(np.float32)
    return fade(norm(x * e), 0.05, 0.2)


def step(heavy=False):
    d = 0.25
    n = int(d * SR)
    x = band(noise(d), 60, 260) * expdec(n, 0.05 if heavy else 0.03) * (1.6 if heavy else 1.0)
    x += band(noise(d), 1500, 6000) * expdec(n, 0.006) * 0.4
    if heavy:
        x += band(noise(d), 3000, 9000) * expdec(n, 0.04) * 0.15  # temir jarangi
    return fade(norm(x), 0.001, 0.05)


def snuff():
    d = 0.4
    n = int(d * SR)
    return fade(norm(band(noise(d), 200, 2500) * expdec(n, 0.08)), 0.005, 0.1)


def paper(d=0.6):
    n = int(d * SR)
    x = band(noise(d), 1500, 9000)
    m = np.abs(band(noise(d), 5, 60)) * 3
    return fade(norm(x * m * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.5), 0.01, 0.08)


def swish(d=0.25):
    return whoosh(d, 1500, 6000)


# ------------------------------------------------------------------ muhit (ambient)
def bed_rain(d, heavy=False):
    x = band(noise(d), 700, 9000) * (0.5 if not heavy else 0.8)
    x += band(noise(d), 250, 700) * 0.1
    n = len(x)
    drops = np.zeros(n, np.float32)
    for i in rng.integers(0, n, int(d * (25 if not heavy else 60))):
        L = int(SR * 0.006)
        drops[i:i + L] += rng.standard_normal(min(L, n - i)).astype(np.float32) * rng.random()
    x += band(drops, 1500, 8000) * 0.7
    return x


def bed_wind(d, lo=150, hi=900):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    k = 8
    src = noise(d)
    for i in range(k):
        f = lo * (hi / lo) ** (i / (k - 1))
        b = band(src, f * 0.8, f * 1.25)
        mod = 0.5 + 0.5 * np.sin(2 * np.pi * (0.05 + 0.04 * rng.random()) * np.arange(n) / SR + rng.random() * 6)
        x += b * mod.astype(np.float32)
    return x


def bed_crowd(d, level=1.0):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    src = noise(d)
    for i, (lo, hi) in enumerate([(250, 600), (500, 1100), (900, 2200), (1800, 3500)]):
        b = band(src, lo, hi)
        mod = np.abs(band(noise(d), 1.5, 8)) * 4 + 0.3
        x += b * mod * (1.0 / (i + 1))
    return x * level


def bed_fire(d, roar=1.0):
    n = int(d * SR)
    x = band(brown(d), 30, 250) * 1.5 * roar
    cr = np.zeros(n, np.float32)
    for i in rng.integers(0, n, int(d * 30)):
        L = int(SR * (0.001 + rng.random() * 0.004))
        cr[i:i + L] += rng.standard_normal(min(L, n - i)).astype(np.float32) * rng.random() ** 2 * 3
    x += band(cr, 1200, 9000)
    return x


def bed_birds(d):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    t0 = 0.3
    while t0 < d - 0.5:
        L = 0.06 + rng.random() * 0.1
        f0 = 2500 + rng.random() * 2500
        c = sine(lambda t: f0 + 900 * np.sin(2 * np.pi * (12 + rng.random() * 10) * t), L) * np.sin(np.pi * np.linspace(0, 1, int(L * SR))) ** 2
        for k in range(1 + int(rng.random() * 3)):
            i = int((t0 + k * (L + 0.04)) * SR)
            if i + len(c) < n:
                x[i:i + len(c)] += c.astype(np.float32) * 0.3
        t0 += 0.5 + rng.random() * 2.5
    return x


def bed_crickets(d):
    n = int(d * SR)
    t = np.arange(n) / SR
    car = np.sin(2 * np.pi * 4300 * t)
    gate = ((np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.9 * t) > -0.2)).astype(np.float32)
    return (car * gate * 0.15).astype(np.float32)


def bed_room(d, f=55):
    return band(noise(d), 60, 220) * 0.3 + sine(f, d) * 0.01


def clock_ticks(d, t0):
    n = int(d * SR)
    x = np.zeros(n, np.float32)
    tick = clink(3200, 0.08) * 0.25 + band(noise(0.08), 800, 3000) * expdec(int(0.08 * SR), 0.004) * 0.6
    k = int(np.ceil(t0))
    while k < t0 + d:
        i = int((k - t0) * SR)
        if 0 <= i < n - len(tick):
            x[i:i + len(tick)] += tick * (1.0 if k % 2 else 0.8)
        k += 1
    return x


def make_bed(loc, d, t0):
    if loc == "home":
        x = norm(bed_rain(d), 0.35) + norm(bed_room(d), 0.15) + norm(clock_ticks(d, t0), 0.25)
    elif loc == "dawn":
        x = norm(bed_birds(d), 0.25) + norm(bed_room(d), 0.12) + norm(clock_ticks(d, t0), 0.22) + norm(bed_wind(d, 200, 600), 0.05)
    elif loc == "cold":
        x = norm(bed_wind(d, 120, 1400), 0.45) + norm(band(brown(d), 30, 120), 0.1)
    elif loc == "rome117":
        x = norm(bed_crowd(d), 0.4) + norm(bed_birds(d), 0.18) + norm(bed_wind(d, 300, 1200), 0.06)
    elif loc == "camp":
        x = norm(bed_fire(d, 0.6), 0.3) + norm(bed_wind(d, 100, 700), 0.2) + norm(bed_crickets(d), 0.08) + norm(bed_crowd(d), 0.1)
    elif loc == "milan":
        x = norm(bed_room(d, 48), 0.2) + norm(bed_wind(d, 200, 900), 0.08) + norm(bed_fire(d, 0.1), 0.04)
    elif loc == "rome410":
        x = norm(bed_fire(d, 1.4), 0.5) + norm(bed_crowd(d, 1.0), 0.22) + norm(bed_wind(d, 80, 500), 0.15)
    elif loc == "ravenna":
        x = norm(bed_rain(d, True), 0.38) + norm(bed_room(d, 45), 0.15)
    else:
        x = norm(bed_wind(d, 80, 400), 0.15)
    return x


# ------------------------------------------------------------------ musiqa
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(name):
    n, o = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[n] + 12 * (o + 1) - 69) / 12)


def pad(notes, d, bright=1800, att=0.8, rel=1.2, voices=3):
    n = int((d + rel) * SR)
    x = np.zeros(n, np.float32)
    for nm in notes:
        f = hz(nm)
        for v in range(voices):
            dt = (v - (voices - 1) / 2) * 0.004
            s = saw(f, d + rel, dt)
            x += s[:n]
    x = band(x, 60, bright)
    t = np.arange(n) / SR
    e = np.clip(t / att, 0, 1) * np.clip((d + rel - t) / rel, 0, 1)
    return (x * e).astype(np.float32) / (len(notes) * voices)


def choir(notes, d):
    x = pad(notes, d, 4000, 1.2, 1.5, 4)
    return band(x, 500, 900) * 1.5 + band(x, 1000, 1300) + band(x, 2300, 2700) * 0.4


def pluck(nm, d=1.6, bright=1.0):
    f = hz(nm)
    n = int(d * SR)
    x = sine(f, d) + sine(2 * f, d) * 0.35 * bright + sine(3 * f, d) * 0.12 * bright + sine(4.02 * f, d) * 0.05
    x *= expdec(n, 0.45)
    x[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    return x.astype(np.float32)


def timp(f=55, d=1.6):
    n = int(d * SR)
    x = sine(lambda t: f * (1 + 0.15 * np.exp(-t * 20)), d) * expdec(n, 0.5) + band(noise(d), 60, 300) * expdec(n, 0.05) * 0.6
    return x.astype(np.float32)


def taiko(d=0.9):
    n = int(d * SR)
    return (sine(lambda t: 70 * (1 + 0.6 * np.exp(-t * 30)), d) * expdec(n, 0.25) + band(noise(d), 80, 800) * expdec(n, 0.03) * 0.8).astype(np.float32)


def music_for(seg):
    loc, d, t0 = seg["loc"], seg["dur"], seg["t0"]
    out = np.zeros(int((d + 3) * SR), np.float32)

    def add(t, x, g=1.0):
        i = int(t * SR)
        if i < len(out):
            L = min(len(x), len(out) - i)
            out[i:i + L] += x[:L] * g

    if loc in ("home",):
        prog = [["D3", "F3", "A3"], ["A#2", "D3", "F3"], ["F2", "A2", "C3"], ["C3", "E3", "G3"]]
        mel = ["D5", "F5", "A5", "G5", "F5", "E5", "D5", "C5", "A#4", "D5", "F5", "E5", "F5", "G5", "A5", "A5"]
        bar = 2.5
        k = 0
        while k * bar < d:
            add(k * bar, pad(prog[k % 4], bar, 900, 0.6, 1.0), 0.35)
            for j in range(4):
                add(k * bar + j * bar / 4, pluck(mel[(k * 4 + j) % len(mel)], 1.4), 0.10)
            k += 1
    elif loc == "dawn":
        prog = [["F3", "A3", "C4"], ["C3", "E3", "G3"], ["D3", "F3", "A3"], ["A#2", "D3", "F3"]]
        mel = ["C5", "F5", "A5", "G5", "F5", "C5", "D5", "E5", "F5", "A5", "C6", "A5", "G5", "F5", "G5", "A5"]
        bar = 2.4
        k = 0
        while k * bar < d:
            g = min(1.0, 0.5 + k * 0.08)
            add(k * bar, pad(prog[k % 4], bar, 1600, 0.6, 1.2), 0.38 * g)
            for j in range(4):
                add(k * bar + j * bar / 4, pluck(mel[(k * 4 + j) % len(mel)], 1.6), 0.11 * g)
            k += 1
    elif loc == "rome117":
        prog = [["D3", "A3", "D4", "F#4"], ["G2", "D3", "G3", "B3"], ["A2", "E3", "A3", "C#4"], ["D3", "A3", "D4", "F#4"]]
        bar = 3.2
        k = 0
        while k * bar < d:
            add(k * bar, pad(prog[k % 4], bar, 2400, 0.5, 1.0, 4), 0.5)
            add(k * bar, timp(hz("D2") if k % 4 != 1 else hz("G1")), 0.5)
            add(k * bar + bar * 0.75, timp(hz("A1")), 0.3)
            k += 1
    elif loc == "camp":
        bpm, k = 104, 0
        beat = 60 / bpm
        while k * beat < d:
            nm = ["D2", "D2", "F2", "D2", "D2", "D2", "C2", "D2"][k % 8]
            b = band(saw(hz(nm), 0.4), 40, 600) * expdec(int(0.4 * SR), 0.12) * 0.5
            add(k * beat, pluck(nm, 0.4, 2.0) * 0.9 + b, 0.35)
            if k % 4 == 0:
                add(k * beat, taiko(), 0.45)
            k += 1
        for j in range(int(d / 6) + 1):
            add(j * 6, pad(["D2", "A2", "D#3"] if j % 2 else ["D2", "A2", "D3"], 6, 700, 2.0, 2.0), 0.3)
    elif loc == "milan":
        prog = [["D3", "F3", "A3"], ["G2", "A#2", "D3"], ["A2", "C#3", "E3"], ["D3", "F3", "A3"]]
        bar = 4.0
        for k in range(int(d / bar) + 1):
            add(k * bar, choir(prog[k % 4], bar), 0.6)
            add(k * bar, pad([prog[k % 4][0][:-1] + "1"], bar, 300, 1.0, 1.5), 0.4)
    elif loc == "rome410":
        bpm = 120
        beat = 60 / bpm
        pat = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1]
        k = 0
        while k * beat / 2 < d:
            if pat[k % 16]:
                add(k * beat / 2, taiko(), 0.5 if k % 16 == 0 else 0.33)
            nm = ["D2", "D2", "D#2", "D2"][(k // 8) % 4]
            if k % 2 == 0:
                add(k * beat / 2, band(saw(hz(nm), 0.22), 40, 900) * expdec(int(0.22 * SR), 0.08), 0.28)
            k += 1
        for j in range(int(d / 4) + 1):
            add(j * 4, pad(["D3", "D#3", "A3"] if j % 2 else ["D3", "F3", "A3"], 4, 1500, 1.5, 1.5, 4), 0.32)
    elif loc == "ravenna":
        notes = ["A4", "F4", "D4", "E4", "C4", "D4", "A3", "A#3"]
        for k in range(int(d / 1.6)):
            add(k * 1.6 + 0.5, pluck(notes[k % len(notes)], 2.5, 0.6), 0.16)
        for j in range(int(d / 6) + 1):
            add(j * 6, pad(["D2", "A2", "F3"], 6, 600, 2.5, 2.5), 0.3)
    elif loc == "cold":
        add(0, pad(["D1", "D2", "A2"], d, 400, 3.0, 2.0), 0.5)
        add(5.0, taiko(1.5), 0.9)
        add(5.4, pad(["D2", "A2", "D3", "F3"], 3.5, 2000, 0.2, 2.0, 4), 0.55)
    elif loc == "end":
        add(0, pad(["D2", "A2", "D3", "F#3", "A3"], d - 1.5, 2400, 1.0, 2.5, 4), 0.5)
        add(0, timp(hz("D2"), 3), 0.6)
    return out


# ------------------------------------------------------------------ yig'ish
def place_bed(seg, xfade=0.8):
    d, t0 = seg["dur"], seg["t0"]
    x = make_bed(seg["loc"], d + 2 * xfade, t0 - xfade)
    x = fade(x, xfade, xfade)
    pan_l, pan_r = x, np.roll(x, int(0.011 * SR))
    put(amb, t0 - xfade, np.stack([pan_l, pan_r]), 1.0, rev=0.15)


def main():
    segs = TL["segs"]
    for s in segs:
        if s["kind"] in ("home", "loc", "cold", "end"):
            place_bed(s)
            m = music_for(s)
            m = fade(m, 0.6, 1.5)
            put(mus, s["t0"], m, 1.0, rev=0.35)
    # portal paytida joylar orasidagi muhitni ham ozroq to'ldirish
    for e in TL["events"]:
        t, ty = e["t"], e["type"]
        if ty == "portal":
            d = e["dur"]
            put(sfx, t, chime(988, 6, 0.06, 2.2), 0.22, 0.2, rev=0.5)
            put(sfx, t + 0.1, riser(d * 0.5, 200, 6000), 0.55, rev=0.3)
            put(sfx, t, sine(lambda tt: 55 + 40 * tt / (d * 0.5), d * 0.5) * np.linspace(0, 1, int(d * 0.5 * SR)) ** 2, 0.35)
        elif ty == "portal_back":
            d = e["dur"]
            put(sfx, t, chime(1318, 5, 0.05, 1.6), 0.18, -0.2, rev=0.5)
            put(sfx, t + 0.05, riser(d * 0.5, 300, 5000), 0.45, rev=0.3)
        elif ty == "portal_mid":
            put(sfx, t - 0.35, whoosh(1.4, 300, 4000), 0.55, rev=0.4)
            put(sfx, t, boom(2.5, 70, 35, 0.8), 0.45, rev=0.3)
        elif ty == "arrive":
            put(sfx, t - 0.6, whoosh(1.2, 4000, 400, True), 0.35, rev=0.3)
            put(sfx, t, boom(1.8, 60, 40, 0.6), 0.2 if e["back"] else 0.32, rev=0.4)
        elif ty == "place_title":
            put(sfx, t, timp(hz("D2"), 2.0), 0.35, rev=0.5)
            put(sfx, t + 0.05, chime(1760, 3, 0.04, 1.5), 0.08, 0.3, rev=0.6)
        elif ty == "panel_in":
            put(sfx, t, whoosh(0.5, 800, 3000), 0.22, -0.3)
            put(sfx, t + 0.15, paper(0.5), 0.2, -0.3)
        elif ty == "panel_out":
            put(sfx, t, whoosh(0.4, 3000, 800, True), 0.15, -0.3)
        elif ty == "map_grow":
            d = e["dur"]
            put(sfx, t, riser(d, 150, 1500), 0.18, -0.2, rev=0.3)
        elif ty == "coin_pop":
            put(sfx, t, clink(2000 + 900 * rng.random(), 0.5), 0.2, -0.6 + 0.05 * e["i"], rev=0.25)
        elif ty == "slash":
            put(sfx, t, swish(0.2), 0.2, -0.4)
            put(sfx, t + 0.05, band(noise(0.15), 60, 300) * expdec(int(0.15 * SR), 0.04), 0.25)
        elif ty == "coin_drain":
            d = e["dur"]
            g = sine(lambda tt: 1600 * 2 ** (-2.5 * tt / d), d) * 0.3 + sine(lambda tt: 2470 * 2 ** (-2.5 * tt / d), d) * 0.15
            put(sfx, t, fade(g * (1 - np.linspace(0, 0.7, len(g))), 0.1, 0.3), 0.18, rev=0.4)
            for k in range(int(d * 4)):
                put(sfx, t + k * 0.25, clink(2600 - k * 40, 0.15), 0.06, -0.3)
            put(sfx, t + d, boom(2.0, 50, 35, 0.6), 0.3, rev=0.3)
        elif ty == "split_crack":
            put(sfx, t, crack(1.4), 0.5, rev=0.3)
            put(sfx, t, band(brown(2.5), 25, 200) * expdec(int(2.5 * SR), 0.8), 0.5)
            put(sfx, t + 1.4, boom(2.0, 55, 35, 0.6), 0.35, rev=0.3)
        elif ty == "crack":
            put(sfx, t, crack(0.6, e.get("soft")), 0.5 if not e.get("soft") else 0.3, 0.2, rev=0.4)
        elif ty == "creak":
            put(sfx, t, creak(1.4), 0.4, 0.2, rev=0.3)
            put(sfx, t + 0.4, whoosh(1.0, 200, 900), 0.35, 0.1)
        elif ty == "impact":
            put(sfx, t, boom(4.0, 60, 28, 1.6), 1.0, 0.1, rev=0.5)
            for k in range(30):
                put(sfx, t + 0.1 + rng.random() * 1.5, crack(0.15, True), 0.08 * rng.random(), rng.random() * 1.4 - 0.7)
        elif ty == "title_hit":
            put(sfx, t, boom(3.5, 50, 30, 1.2), 0.6 if not e.get("soft") else 0.35, rev=0.6)
            put(sfx, t, chime(587, 4, 0.03, 3.0), 0.12, rev=0.7)
        elif ty == "thunder":
            put(sfx, t + 0.25, thunder(4.5), 0.55, 0.3, rev=0.3)
        elif ty == "cheer":
            put(sfx, t - 0.2, cheer(1.1), 0.2, -0.2, rev=0.3)
        elif ty in ("steps_heavy", "steps_light"):
            d, heavy = e["dur"], ty == "steps_heavy"
            k = 0
            while k * 0.5 < d:
                put(sfx, t + k * 0.5, step(heavy), 0.22 if heavy else 0.12, -0.4 if heavy else 0.2, rev=0.6)
                k += 1
        elif ty == "clink":
            put(sfx, t, clink(1900, 1.2), 0.3, 0.2, rev=0.7)
        elif ty == "snuff":
            put(sfx, t, snuff(), 0.15, rev=0.3)
        elif ty == "march":
            d, rate = e["dur"], e["rate"]
            k = 0
            while k / rate < d:
                put(sfx, t + k / rate, step(bool(e.get("heavy"))), 0.05 if not e.get("heavy") else 0.07, ((k % 2) - 0.5) * 0.4)
                k += 1

    # reverb: sun'iy impuls javobi (2.6 s), FFT konvolyutsiya
    L = int(2.6 * SR)
    ir = np.stack([band(noise(2.6), 120, 6000) * expdec(L, 0.55) for _ in range(2)])
    ir[:, : int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
    nfft = 1 << int(np.ceil(np.log2(N + L)))
    wet = np.zeros_like(send)
    for c in range(2):
        wet[c] = np.fft.irfft(np.fft.rfft(send[c], nfft) * np.fft.rfft(ir[c], nfft), nfft)[:N] * 0.6

    for c in range(2):
        amb[c] = band(amb[c], 90, 16000, 0.4)
    # ---------- dublyaj: satrlar + ducking
    import wave as _w
    vox = np.zeros((2, N), np.float32)
    vsend = np.zeros((2, N), np.float32)
    vdir = os.path.join(OUT, "voice")
    seg_loc = {s["id"]: s.get("loc") for s in TL["segs"]}
    for L in TL["lines"]:
        if not L.get("vo"):
            continue
        w = _w.open(os.path.join(vdir, L["vo"] + ".wav"))
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        x = band(x, 90, 12000, 0.3)
        i = int(L["t0"] * SR)
        x = x[: N - i]
        pan = -0.12 if L["who"] == "kai" else 0.12  # kadrdagi joylashuvga mos
        vox[0, i:i + len(x)] += x * np.sqrt(0.5 * (1 - pan)) * 1.414
        vox[1, i:i + len(x)] += x * np.sqrt(0.5 * (1 + pan)) * 1.414
        room = {"home": 0.05, "dawn": 0.05, "milan": 0.22, "ravenna": 0.25, "rome410": 0.1}.get(seg_loc.get(L["seg"]), 0.08)
        vsend[:, i:i + len(x)] += x * room
    # ducking konverti: nutq bor joyda musiqa -9 dB, fon -6 dB, effektlar -2 dB
    hop = 480
    nb = N // hop
    act = (np.abs(vox[0, : nb * hop]).reshape(nb, hop).max(1) > 0.01).astype(np.float32)
    duck = np.zeros(nb, np.float32)
    for k in range(nb):  # attack 60 ms, release 450 ms
        prev = duck[k - 1] if k else 0.0
        duck[k] = prev + (act[k] - prev) * (0.33 if act[k] > prev else 0.022)
    duck = np.repeat(duck, hop)
    duck = np.pad(duck, (0, N - len(duck)))
    g = lambda db: 1 - duck * (1 - 10 ** (db / 20))
    vwet = np.zeros_like(vsend)
    for c in range(2):
        vwet[c] = np.fft.irfft(np.fft.rfft(vsend[c], nfft) * np.fft.rfft(ir[c], nfft), nfft)[:N] * 0.5
    mix = amb * 0.6 * g(-6) + sfx * 0.9 * g(-2) + mus * 0.42 * g(-9) + wet * g(-4) + vox * 1.25 + vwet
    # past chastotani kesish
    for c in range(2):
        mix[c] = band(mix[c], 28, 18000, 0.15)
    # boshi va oxiri
    fi, fo = int(0.5 * SR), int(2.0 * SR)
    end = int(TOTAL * SR)
    mix[:, :fi] *= np.linspace(0, 1, fi)
    mix[:, end - fo:end] *= np.linspace(1, 0, fo)
    mix[:, end:] = 0
    # yumshoq limiter
    mix = np.tanh(mix / np.abs(mix).max() * 1.6) * 0.9
    mix = mix[:, : end + int(0.2 * SR)]
    raw = os.path.join(OUT, "mix_raw.wav")
    write_wav(raw, mix)
    loudnorm(raw, os.path.join(OUT, "mix.wav"))
    os.remove(raw)
    print("mix.wav tayyor:", round(mix.shape[1] / SR, 2), "s")


def write_wav(path, x):
    import wave
    y = (np.clip(x.T, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


def loudnorm(src, dst, I=-15.0, TP=-1.5, LRA=11):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    txt = p.stderr[p.stderr.rfind("{"):]
    m = json.loads(txt[: txt.find("}") + 1])
    af = (f"loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", af, "-ar", "48000", dst], check=True)


if __name__ == "__main__":
    main()
