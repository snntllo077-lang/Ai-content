"""Score + SFX for "Biscuit" — numpy only, timed from src/timeline.json."""

import sys, wave
import numpy as np

SR, DUR, FPS = 44100, 60, 30
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rnd = np.random.default_rng(7)
fr = lambda f: f / FPS

def midi(m): return 440.0 * 2 ** ((m - 69) / 12)

def env(n, a=0.01, r=0.3, sus=1.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * sus
    rel = int(r * SR)
    if rel < n: e[-rel:] *= np.linspace(1, 0, rel)
    return e

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * (1 - max(0, pan))
    R[i:i + len(sig)] += sig * gain * (1 + min(0, pan))

def tone(freq, dur, kind='sine', a=0.01, r=0.3, decay=None):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'bell':
        s = np.sin(2*np.pi*freq*t) + 0.4*np.sin(2*np.pi*freq*2.76*t)*np.exp(-t*6) + 0.2*np.sin(2*np.pi*freq*5.4*t)*np.exp(-t*9)
        s *= np.exp(-t * (decay or 2.5))
    elif kind == 'pluck':
        s = (np.sin(2*np.pi*freq*t) + 0.5*np.sin(4*np.pi*freq*t) + 0.25*np.sin(6*np.pi*freq*t)) * np.exp(-t * (decay or 6))
    elif kind == 'pad':
        s = sum(np.sin(2*np.pi*freq*(1+d)*t + p) for d, p in [(0, 0), (0.004, 1), (-0.004, 2)]) / 3
        s += 0.3 * np.sin(4*np.pi*freq*t)
    elif kind == 'brass':
        s = sum((1/k) * np.sin(2*np.pi*freq*k*t) for k in range(1, 7)) * (1 - np.exp(-t * 18))
    else:
        s = np.sin(2*np.pi*freq*t)
    return s * env(n, a, r)

def noise(dur, lo=20, hi=2000):
    n = int(dur * SR)
    x = rnd.standard_normal(n)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1/SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n)
    return y / (np.abs(y).max() + 1e-9)

# ---------- chords & melody ----------
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])]  # C Am F G
beat = 60 / 92
def chord_bar(t0, idx, bars_len, gain, kind='pad'):
    root, notes = prog[idx % 4]
    for m in notes: add(tone(midi(m), bars_len + 0.4, kind, a=0.4, r=0.6), t0, gain / 3, pan=(m % 3 - 1) * 0.3)
    add(tone(midi(root - 12 + 12), bars_len + 0.3, 'pad', a=0.2, r=0.5), t0, gain * 0.5)

import json, re
TL = json.load(open('src/timeline.json'))
DUR = TL['total'] + 2.4; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
LN = [l['t0'] for l in TL['lines']]
cl = lambda w: re.sub(r"[^a-z']", "", w.lower())
def W(word, nth=0): return [x['t0'] for x in TL['words'] if cl(x['w']) == cl(word)][nth]
def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * (1 - max(0, pan)); R[i:i + len(sig)] += sig * gain * (1 + min(0, pan))
dec = lambda n, k: np.exp(-np.arange(n) / SR * k)

def piano(m, dur=2.5, vel=1.0):
    f = midi(m); n = int(dur * SR); t = np.arange(n) / SR
    s = (np.sin(2*np.pi*f*t) + 0.45*np.sin(2*np.pi*2*f*t)*np.exp(-t*2) + 0.2*np.sin(2*np.pi*3*f*t)*np.exp(-t*4) + 0.08*np.sin(2*np.pi*4.01*f*t)*np.exp(-t*6))
    s *= np.exp(-t * (1.1 + f / 900)) * np.minimum(1, t / 0.004)
    s[-int(0.05*SR):] *= np.linspace(1, 0, int(0.05*SR))
    return s * vel
def strings(m, dur, a=0.6, r=0.8):
    f = midi(m); n = int(dur * SR); t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2*np.pi*5.2*t)
    s = sum((1/k**1.3) * np.sin(2*np.pi*f*k*np.cumsum(vib)/SR*1.0) for k in range(1, 6))
    return s * env(n, a, r) * 0.5
def chord(t0, notes, dur, g=0.04, kind='str'):
    for i, m in enumerate(notes):
        add(strings(m, dur) if kind == 'str' else tone(midi(m), dur, 'pad', a=0.5, r=0.6), t0, g, pan=(i - len(notes)/2) * 0.15)
def arp(t0, t1, prog, step, g=0.09, oct_=0):
    t = t0; k = 0
    while t < t1 - 0.05:
        notes = prog[int((t - t0) / (step * 8)) % len(prog)]
        pat = [0, 1, 2, 1, 3, 1, 2, 1]
        m = notes[pat[k % 8] % len(notes)] + oct_
        add(piano(m, 1.6, 0.9 if k % 4 == 0 else 0.6), t, g, pan=((k % 4) - 1.5) * 0.12)
        t += step; k += 1
def melody(t0, notes, step, g=0.12, oct_=12):
    t = t0
    for m, d in notes:
        if m is not None: add(piano(m + oct_, max(1.2, d * step + 0.6), 1.0), t, g, pan=0.1)
        t += d * step

Am, F, C, G, Em, Dm = [57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [52, 55, 59, 64], [50, 57, 60, 65]
THEME = [(64, 1), (67, 1), (69, 2), (67, 1), (64, 1), (62, 2), (60, 1), (62, 1), (64, 2), (62, 3), (None, 1)]
step = 60 / 72 / 2

# 1) cold open: wind, lonely piano in A minor
wind = noise(LN[1], 100, 900); add(wind * (0.6 + 0.4*np.sin(np.arange(len(wind))/SR*0.8)), 0, 0.05)
chord(0.2, [45, 52, 57, 60], LN[1] - 0.1, 0.035)
for k, m in enumerate([76, 72, 69, 71]): add(piano(m, 2.4, 0.8), 0.4 + k * 0.85, 0.09)
# flash into the past: shimmer
for k, m in enumerate([72, 76, 79, 84, 88]): add(tone(midi(m), 1.6, 'bell', decay=3), LN[1] - 0.15 + k * 0.05, 0.05, pan=(k - 2) * 0.2)
# 2) warm childhood: C G Am F arpeggio + theme
prog = [C, G, Am, F]
arp(LN[1] + 0.1, LN[6] - 0.1, prog, step, 0.08)
chord(LN[1] + 0.1, [48, 55, 64], LN[2] - LN[1], 0.025)
melody(LN[2], THEME, step * 2, 0.1)
for k, m in enumerate([84, 88, 91, 96]): add(tone(midi(m), 1.0, 'bell', decay=4), W('called') + 0.6 + k * 0.1, 0.05, pan=0.3)  # 'Biscuit' sparkle
melody(LN[4] + 0.4, [(60, 2), (59, 2), (57, 4)], step * 2, 0.07, 0)  # neighbours: low and dry
rain = noise(W('snow') - W('rain') + 0.3, 800, 9000); add(rain * np.minimum(1, np.arange(len(rain))/SR*6) * np.minimum(1, (len(rain) - np.arange(len(rain)))/SR*6), W('rain') - 0.1, 0.07)
for k, m in enumerate([84, 79, 76]): add(tone(midi(m), 1.4, 'bell', decay=2.5), W('snow') + k * 0.25, 0.05)
# 3) moving away: minor strings, engine, chase pulse
chord(LN[6], [45, 57, 60, 64], LN[7] - LN[6] + 0.3, 0.05)
eng = noise(LN[8] - W('away'), 30, 260); m_ = np.arange(len(eng)) / SR
add(eng * np.minimum(1, m_ * 2) * np.exp(-np.maximum(0, m_ - 2.5) * 0.8), W('away'), 0.18)
t = LN[7]
while t < W("couldn't") + 0.3:
    add(tone(55, 0.25) * dec(int(0.25*SR), 14), t, 0.3); add(piano(57, 0.6, 0.7), t, 0.05); t += 0.34
for m in [45, 52, 57, 60, 64]: add(strings(m + 12, W("couldn't") + 0.3 - LN[7]), LN[7], 0.035)
add(piano(69, 3, 0.7), W("couldn't") + 0.5, 0.08); add(piano(64, 3, 0.6), W("couldn't") + 1.3, 0.07)
# walk back + waiting: sparse
melody(LN[8] + 0.2, [(64, 2), (62, 2), (60, 3), (59, 1), (57, 4)], step * 2, 0.08, 0)
chord(LN[8], [41, 53, 57, 60], LN[9] - LN[8], 0.03)
# 4) seasons: music box theme, a whoosh on each cut
for s_ in ['spring', 'summer', 'autumn', 'winter']:
    wh = noise(0.5, 400, 6000); add(wh * np.sin(np.linspace(0, np.pi, len(wh))) ** 2, W(s_) - 0.25, 0.08)
mb = [(76, 1), (79, 1), (81, 2), (79, 1), (76, 1), (74, 2), (72, 1), (74, 1), (76, 2), (74, 2), (72, 4)]
t = LN[9]
for m, d in mb:
    add(tone(midi(m + 12), 1.4, 'bell', decay=3.2), t, 0.06, pan=0.2); t += d * 0.24
arp(LN[9], LN[10], [C, G, Am, F], 0.3, 0.05, 12)
# 5) seven years: one low note, wind
add(piano(45, 4, 1.0), LN[10], 0.12); add(piano(57, 4, 0.6), LN[10] + 0.02, 0.07)
wind = noise(LN[13] - LN[10], 100, 900); add(wind * (0.6 + 0.4*np.sin(np.arange(len(wind))/SR*0.7)), LN[10], 0.05)
# footsteps in the snow
t = LN[11]; end_walk = W('corner', 3) + 0.2
while t < end_walk:
    st = noise(0.12, 200, 3000); add(st * dec(len(st), 30), t, 0.06); t += 0.42
chord(LN[11], [45, 52, 57], LN[13] - LN[11], 0.025)
# 6) recognition: rising strings, then the swell
for i, m in enumerate([57, 60, 64, 67, 69, 72]): add(piano(m, 2.0, 0.7), LN[12] + 0.3 + i * 0.38, 0.06)
chord(LN[13], [48, 55, 60, 64], 1.3, 0.04)
R0 = W('wagging') + 0.55
chord(R0 - 0.2, [36, 48, 55, 60, 64, 67, 72], LN[14] - R0 + 1.0, 0.045)
for k, m in enumerate([72, 76, 79, 84, 88, 91]): add(tone(midi(m), 1.8, 'bell', decay=2.5), R0 + k * 0.07, 0.05, pan=(k - 2.5) * 0.2)
melody(R0 + 0.1, THEME[:8], step * 1.6, 0.13)
# 7) ending: theme resolves on C
arp(LN[14], DUR - 0.5, [F, G, C], step * 1.2, 0.07)
chord(LN[14], [41, 53, 57, 60], 1.6, 0.035); chord(LN[14] + 1.6, [43, 55, 59, 62], 1.2, 0.035); chord(LN[14] + 2.8, [36, 48, 55, 60, 64], DUR - LN[14] - 2.8, 0.04)
melody(LN[14] + 0.3, [(67, 1), (64, 1), (62, 2), (60, 4)], step * 2.4, 0.11)

mix = np.stack([L, R], 1)
# simple room reverb
for d, g in [(0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2), (0.167, 0.15), (0.241, 0.1)]:
    k = int(d * SR); mix[k:, 0] += mix[:-k, 1] * g * 0.5; mix[k:, 1] += mix[:-k, 0] * g * 0.5
mix[-int(0.9*SR):] *= np.linspace(1, 0, int(0.9*SR))[:, None]
rms = np.sqrt(np.mean(mix ** 2)); mix *= 0.09 / (rms + 1e-9)
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= min(1, 0.8 / np.abs(mix).max())
out = sys.argv[1] if len(sys.argv) > 1 else 'public/music.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out, round(DUR, 2))
