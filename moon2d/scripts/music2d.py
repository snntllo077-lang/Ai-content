"""Synthesise score + SFX for 'He flew to the moon' (30 s, 44.1 kHz stereo). No samples, numpy only.
Event times are in video frames (30 fps) and mirror src/scenes.tsx / src/Moon.tsx."""
import sys, wave
import numpy as np

SR, DUR, FPS = 44100, 43.0, 30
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

# Event times in frames mirror src/scenes.tsx + src/timeline.ts (scene starts: 0,150,480,690,870,1080, end 1290)
def pad_run(t0, t1, start_idx, gain, kind='pad'):
    t = t0; i = start_idx
    while t < t1:
        chord_bar(t, i, min(beat * 4, t1 - t), gain, kind); t += beat * 4; i += 1

# roof 0-5 s: lullaby
pad_run(0, 5.0, 0, 0.10)
for k, m in enumerate([76, 79, 81, 79, 76, 74, 72, 74, 76, 79]):
    add(tone(midi(m), 1.2, 'bell', r=0.8), 0.4 + k * beat * 0.5, 0.10, pan=0.2)

# garage 5-16 s: bouncy plucks, hammer, pops, cough, sad brass
for k in range(int((fr(390) - 5.0) / (beat / 2))):
    root, notes = prog[(k // 4) % 4]
    add(tone(midi(root), 0.35, 'pluck'), 5.0 + k * beat * 0.5, 0.18)
    if k % 2: add(tone(midi(notes[(k // 2) % 3] + 12), 0.3, 'pluck', decay=9), 5.0 + k * beat * 0.5, 0.09, pan=-0.3)
for k in range(1, 8):
    n = int(0.15 * SR)
    add(tone(2400, 0.15, 'bell', decay=30) + 0.5 * noise(0.15, 2000, 9000) * np.exp(-np.arange(n)/SR*40), fr(150 + 12 + 12 * k), 0.16, pan=0.25)
def pop(t0):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    add(np.sin(2*np.pi*np.cumsum(500 + 900*tt/0.12)/SR) * np.exp(-tt*25), t0, 0.15)
for f0 in (150 + 18, 150 + 44, 150 + 54, 150 + 102, 150 + 140, 150 + 175): pop(fr(f0))
n = noise(1.0, 60, 900); add(n * np.exp(-np.arange(len(n))/SR*3.5), fr(150 + 246), 0.4)
for k, m in enumerate([67, 66, 65, 62]):
    add(tone(midi(m - 12), 0.42 if k < 3 else 0.9, 'brass', a=0.03, r=0.25), fr(150 + 262) + k * 0.4, 0.09)
for k in range(9): add(tone(3000, 0.05, 'sine', r=0.03) * 0.5, fr(150 + 252 + 6 * k), 0.08)

# launch 16-23 s: heartbeat drum under countdown, rumble, roar, brass
for k in range(6): add(tone(55, 0.3, 'sine', r=0.25) * np.exp(-np.arange(int(0.3*SR))/SR*12), fr(480) + k * 0.4, 0.4)
roar = noise(7.5, 25, 1400)
e = np.clip(np.linspace(0, 1, len(roar)) * 6, 0, 1) * np.exp(-np.maximum(0, np.arange(len(roar))/SR - 3.5) * 0.8)
add(roar * e, fr(480 + 60), 0.5)
add(noise(3.0, 20, 120) * np.exp(-np.arange(int(3*SR))/SR*1.2), fr(480 + 68), 0.6)
for m in [60, 64, 67, 72]: add(tone(midi(m), 3.0, 'brass', a=0.05, r=1.2), fr(480 + 80), 0.07)
add(tone(midi(36), 3.5, 'pad', a=0.05, r=1.5), fr(480 + 80), 0.25)

# space 23-29 s: dreamy pad + sparkle arpeggio
pad_run(fr(690), fr(870), 2, 0.11)
arp = [72, 76, 79, 84, 79, 76]
for k in range(int((fr(870) - fr(690)) / (beat / 2))):
    add(tone(midi(arp[k % 6] + (12 if k % 12 > 5 else 0)), 0.8, 'bell', decay=4), fr(690) + k * beat / 2, 0.06, pan=np.sin(k) * 0.5)

# landing 29-36 s: pizzicato, thud, boings, plant
for k in range(int((fr(1080) - fr(870)) / (beat / 2))):
    root, notes = prog[(k // 4 + 1) % 4]
    add(tone(midi(notes[k % 3] + 12), 0.25, 'pluck', decay=12), fr(870) + k * beat * 0.5, 0.08, pan=0.2)
th = noise(0.6, 20, 200); add(th * np.exp(-np.arange(len(th))/SR*8), fr(870 + 30), 0.7)
def boing(t0):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    f = 220 + 380 * np.exp(-tt * 9)
    add(np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-tt*7), t0, 0.15)
for f0 in (870 + 42, 870 + 73, 870 + 88): boing(fr(f0))
tk = noise(0.25, 80, 1500); add(tk * np.exp(-np.arange(len(tk))/SR*25), fr(870 + 96), 0.4)
add(tone(midi(84), 1.0, 'bell'), fr(870 + 98), 0.1)

# earth 36-43 s: warm swell, title chime
for m in [48, 55, 60, 64, 67, 72]: add(tone(midi(m), 7.0, 'pad', a=1.0, r=2.5), fr(1080), 0.07)
for k, m in enumerate([72, 76, 79, 84, 88]): add(tone(midi(m), 3.0, 'bell', decay=1.2), fr(1080 + 128) + k * 0.09, 0.12, pan=(k - 2) * 0.25)

mix = np.stack([L, R], 1)
mix[-int(0.5*SR):] *= np.linspace(1, 0, int(0.5*SR))[:, None]
rms = np.sqrt(np.mean(mix ** 2)); mix *= 0.12 / (rms + 1e-9)
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= min(1, 0.8 / np.abs(mix).max())
out = sys.argv[1] if len(sys.argv) > 1 else 'public/music.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out)
