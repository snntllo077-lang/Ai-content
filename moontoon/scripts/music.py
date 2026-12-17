"""Synthesise score + SFX for 'He flew to the moon' (30 s, 44.1 kHz stereo). No samples, numpy only.
Event times are in video frames (30 fps) and mirror src/scenes.tsx / src/Moon.tsx."""
import sys, wave
import numpy as np

SR, DUR, FPS = 44100, 33.5, 24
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
DUR = TL['total'] + 2.6; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
LN = [l['t0'] for l in TL['lines']]
def W(word, nth=0):
    c = lambda w: ''.join(ch for ch in w.lower() if ch.isalpha() or ch == "'")
    return [x['t0'] for x in TL['words'] if c(x['w']) == c(word)][nth]
def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * (1 - max(0, pan)); R[i:i + len(sig)] += sig * gain * (1 + min(0, pan))
def pad_run(t0, t1, idx, gain):
    t = t0
    while t < t1:
        chord_bar(t, idx, min(beat * 4, t1 - t), gain); t += beat * 4; idx += 1
def plucks(t0, t1, gain, shift=0):
    for k in range(int((t1 - t0) / (beat / 2))):
        root, notes = prog[(k // 4 + shift) % 4]
        add(tone(midi(root), 0.3, 'pluck'), t0 + k * beat / 2, gain)
        if k % 2: add(tone(midi(notes[(k // 2) % 3] + 12), 0.3, 'pluck', decay=9), t0 + k * beat / 2, gain * 0.5, pan=-0.3)
def pop(t0):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    add(np.sin(2*np.pi*np.cumsum(500 + 900*tt/0.12)/SR) * np.exp(-tt*25), t0, 0.14)

# light bouncy bed across the story, dreamy in space, warm at the end
plucks(0, LN[6], 0.13)
pad_run(0, LN[6], 0, 0.05)
t = LN[2] + 0.3
while t < W('soda') - 0.1:
    n = int(0.12 * SR); add(tone(2400, 0.12, 'bell', decay=30) + 0.4 * noise(0.12, 2000, 9000) * np.exp(-np.arange(n)/SR*40), t, 0.10, pan=0.25); t += 0.2
for x in (LN[2] + 0.45, LN[2] + 0.8, LN[2] + 1.2, W('soda'), W('fan') - 0.1, W('umbrella') + 0.1): pop(x)
nz = noise(1.0, 60, 900); add(nz * np.exp(-np.arange(len(nz))/SR*3.5), LN[4] + 0.25, 0.35)
for k, m in enumerate([67, 66, 65, 62]): add(tone(midi(m - 12), 0.35 if k < 3 else 0.8, 'brass', a=0.03, r=0.2), LN[5] + 0.1 + k * 0.33, 0.07)
for k in range(7): add(tone(55, 0.3, 'sine', r=0.25) * np.exp(-np.arange(int(0.3*SR))/SR*12), LN[6] + k * 0.42, 0.35)
roar = noise(6.0, 25, 1400)
e = np.clip(np.linspace(0, 1, len(roar)) * 5, 0, 1) * np.exp(-np.maximum(0, np.arange(len(roar))/SR - 2.6) * 1.0)
add(roar * e, W('one') + 0.3, 0.45)
add(noise(3.0, 20, 120) * np.exp(-np.arange(int(3*SR))/SR*1.2), LN[7] + 0.2, 0.55)
for m in [60, 64, 67, 72]: add(tone(midi(m), 2.6, 'brass', a=0.05, r=1.0), LN[7] + 0.25, 0.06)
pad_run(LN[8], LN[9], 2, 0.10)
arp = [72, 76, 79, 84, 79, 76]
for k in range(int((LN[9] - LN[8]) / (beat / 2))): add(tone(midi(arp[k % 6]), 0.8, 'bell', decay=4), LN[8] + k * beat / 2, 0.05, pan=np.sin(k) * 0.5)
plucks(LN[9], LN[10], 0.10, 1)
th = noise(0.6, 20, 200); add(th * np.exp(-np.arange(len(th))/SR*8), LN[9] + 0.75, 0.6)
tk = noise(0.25, 80, 1500); add(tk * np.exp(-np.arange(len(tk))/SR*25), W('flag'), 0.35)
for m in [48, 55, 60, 64, 67, 72]: add(tone(midi(m), LN[11] - LN[10] + 0.3, 'pad', a=1.0, r=0.4), LN[10], 0.06)
# dream pops: falling 'pew' + soft thump, then a cheeky music-box tag
n = int(0.5 * SR); tt = np.arange(n) / SR
add(np.sin(2*np.pi*np.cumsum(1400 * np.exp(-tt*5) + 120)/SR) * np.exp(-tt*4), W('woke') - 0.05, 0.12)
th = noise(0.4, 20, 300); add(th * np.exp(-np.arange(len(th))/SR*12), W('woke'), 0.35)
for k, m in enumerate([79, 76, 72, 76, 79, 84]): add(tone(midi(m), 1.0, 'bell', decay=3), W('up') + 0.7 + k * 0.28, 0.09, pan=0.2)
for k, m in enumerate([72, 76, 79, 84, 88]): add(tone(midi(m), 1.6, 'bell', decay=2.2), W('smiled') + k * 0.09, 0.09, pan=(k - 2) * 0.25)

mix = np.stack([L, R], 1)
mix[-int(0.5*SR):] *= np.linspace(1, 0, int(0.5*SR))[:, None]
rms = np.sqrt(np.mean(mix ** 2)); mix *= 0.1 / (rms + 1e-9)
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix *= min(1, 0.75 / np.abs(mix).max())
out = sys.argv[1] if len(sys.argv) > 1 else 'public/music.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out)
