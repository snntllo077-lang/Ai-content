"""Score + SFX for "Too small" — numpy only, timed from src/timeline.json."""

import sys, wave
import numpy as np

SR, DUR, FPS = 44100, 40, 30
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

import json
TL = json.load(open('src/timeline.json'))
DUR = TL['total'] + 1.9; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
LN = [l['t0'] for l in TL['lines']]
def W(word, nth=0):
    c = lambda w: ''.join(ch for ch in w.lower() if ch.isalpha() or ch == "'")
    return [x['t0'] for x in TL['words'] if c(x['w']) == c(word)][nth]
def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * (1 - max(0, pan)); R[i:i + len(sig)] += sig * gain * (1 + min(0, pan))
dec = lambda n, k: np.exp(-np.arange(n) / SR * k)
FREEZE0 = LN[1] - 0.5; SWISH = LN[11] + 0.08

def kick(t0, g=0.5):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    add(np.sin(2*np.pi*np.cumsum(45 + 110*np.exp(-tt*28))/SR) * np.exp(-tt*9), t0, g)
def snare(t0, g=0.22):
    s = noise(0.2, 900, 7000); add(s * dec(len(s), 22) + tone(190, 0.2) * dec(int(0.2*SR), 30) * 0.5, t0, g)
def hat(t0, g=0.06):
    s = noise(0.05, 6000, 15000); add(s * dec(len(s), 70), t0, g, pan=0.3)
def heart(t0, g=0.5):
    for d, a in ((0, 1), (0.16, 0.7)):
        n = int(0.2*SR); add(tone(52, 0.2) * dec(n, 18), t0 + d, g * a)
def swish(t0, g=0.3):
    s = noise(0.28, 2500, 12000); e = np.sin(np.linspace(0, np.pi, len(s))) ** 2; add(s * e, t0, g)
def clank(t0, g=0.25):
    add(tone(820, 0.6, 'bell', decay=7) + 0.6 * tone(1340, 0.6, 'bell', decay=9), t0, g)
def bounce(t0, g=0.35):
    n = int(0.12*SR); tt = np.arange(n)/SR; add(np.sin(2*np.pi*np.cumsum(140 - 60*tt/0.12)/SR) * np.exp(-tt*30) + 0.3*noise(0.12, 200, 2000)*np.exp(-tt*50), t0, g)

# minor groove: Am F C G
gprog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
BPM = 88; b = 60 / BPM
def groove(t0, t1, gain=1.0, dense=False, i0=0):
    k = 0; t = t0
    while t < t1 - 0.05:
        bar, beat_ = divmod(k, 4)
        root, notes = gprog[(bar + i0) % 4]
        if beat_ in (0, 2) or (dense and beat_ == 3): kick(t, 0.42 * gain)
        if beat_ in (1, 3): snare(t, 0.17 * gain)
        hat(t, 0.05 * gain); hat(t + b / 2, 0.035 * gain)
        if dense: hat(t + b / 4, 0.025 * gain); hat(t + 3 * b / 4, 0.025 * gain)
        if beat_ == 0:
            for m in notes: add(tone(midi(m), b * 4, 'pad', a=0.05, r=0.4), t, 0.035 * gain, pan=(m % 3 - 1) * 0.3)
            add(tone(midi(root - 12), b * 3.6, 'pluck', decay=1.5), t, 0.16 * gain)
        add(tone(midi(notes[(k * 2) % 3] + 12), 0.25, 'pluck', decay=10), t + b / 2, 0.045 * gain, pan=-0.3)
        t += b; k += 1

# 1) cold open — drone, murmur, heartbeat
dr = tone(midi(33), FREEZE0 + 0.1, 'pad', a=0.5, r=0.2); add(dr, 0, 0.12)
mur = noise(FREEZE0, 200, 1500); add(mur * (0.5 + 0.5 * np.sin(np.arange(len(mur))/SR * 1.7)), 0, 0.03)
t = 0.15
while t < FREEZE0: heart(t, 0.45); t += 0.8
# 2) freeze + rewind: tape stop + reverse whoosh
n = int(0.5 * SR); tt = np.arange(n) / SR
add(np.sin(2*np.pi*np.cumsum(900 * (1 - tt/0.5) ** 2 + 60)/SR) * (1 - tt/0.5) * 0.6, FREEZE0, 0.2)
wh = noise(0.55, 300, 6000); add(wh * np.linspace(0, 1, len(wh)) ** 3, FREEZE0, 0.35)
# 3) flashback + practice groove
groove(LN[1], LN[8], 1.0)
for x in np.arange(LN[1] + 0.05, LN[2], 0.571): bounce(x, 0.25)
for k, m in enumerate([62, 61, 60, 59]): add(tone(midi(m - 12), 0.32 if k < 3 else 0.9, 'brass', a=0.03, r=0.25), W('shorty') + 0.05 + k * 0.28, 0.08)
clank(LN[5] + 0.1 + 1.3, 0.22); bounce(LN[5] + 1.9, 0.3); bounce(LN[5] + 2.35, 0.2)
rain = noise(LN[7] - LN[6] + 0.3, 800, 9000); add(rain * np.minimum(1, np.arange(len(rain))/SR*8), LN[6] - 0.05, 0.10)
for x in (LN[6] + 1.25, LN[7] + 1.25): swish(x, 0.18)
for k, m in enumerate([84, 88, 91]): add(tone(midi(m), 1.2, 'bell', decay=3), LN[7] + 0.05 + k * 0.12, 0.04, pan=0.3)
# 4) montage: dense beat, swish on every cut, riser
groove(LN[8], LN[9], 1.1, dense=True, i0=2)
for i in range(6): swish(LN[8] + i * 0.32 + 0.2, 0.2)
rs = noise(LN[9] - LN[8], 400, 8000); add(rs * np.linspace(0, 1, len(rs)) ** 2, LN[8], 0.12)
# 5) back in the arena: silence, murmur, clock ticks, heartbeat
mur = noise(LN[10] - LN[9] + 0.3, 200, 1500); add(mur, LN[9], 0.035)
for x in (LN[9] + 0.05, W('three', 1), W('left', 1) + 0.2): add(tone(1800, 0.05) * dec(int(0.05*SR), 60), x, 0.12)
t = LN[9] + 0.3
while t < SWISH - 0.3: heart(t, 0.55); t += 0.62 if t < LN[10] else 0.95
# 6) slow-mo: sub boom + reverse riser into the swish
boom = tone(38, 2.0) * dec(int(2.0*SR), 1.6); add(boom, LN[10], 0.5)
rv = noise(SWISH - LN[10], 200, 5000); add(rv * np.linspace(0, 1, len(rv)) ** 4, LN[10], 0.18)
# 7) swish, buzzer, crowd roar, victory
swish(SWISH - 0.02, 0.45)
bz = np.sign(np.sin(2*np.pi*170*np.arange(int(0.9*SR))/SR)) * env(int(0.9*SR), 0.01, 0.1); add(bz * 0.5, SWISH + 0.05, 0.12)
roar = noise(DUR - SWISH, 250, 3500); m = np.arange(len(roar)) / SR
env_r = np.minimum(1, m * 3) * (0.75 + 0.25 * np.sin(m * 2.3)) * np.exp(-np.maximum(0, m - 4.5) * 0.4)
add(roar * env_r, SWISH + 0.05, 0.16)
for i, ch in enumerate([[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [60, 64, 67, 72]]):
    for mm in ch: add(tone(midi(mm), 1.3 if i < 3 else 2.6, 'brass', a=0.03, r=0.5), SWISH + 0.4 + i * 0.68, 0.045)
groove(SWISH + 0.4, LN[13], 1.0, dense=True, i0=0)
# 8) the kid — music box
for k, mm in enumerate([76, 79, 84, 83, 79, 76, 79, 81]):
    add(tone(midi(mm), 1.0, 'bell', decay=3), LN[13] + 0.1 + k * 0.34, 0.07, pan=0.2)
for mm in [57, 64, 69, 72]: add(tone(midi(mm), DUR - LN[13], 'pad', a=0.6, r=1.0), LN[13], 0.03)

mix = np.stack([L, R], 1)
mix[-int(0.4*SR):] *= np.linspace(1, 0, int(0.4*SR))[:, None]
rms = np.sqrt(np.mean(mix ** 2)); mix *= 0.1 / (rms + 1e-9)
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= min(1, 0.8 / np.abs(mix).max())
out = sys.argv[1] if len(sys.argv) > 1 else 'public/music.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out, round(DUR, 2))
