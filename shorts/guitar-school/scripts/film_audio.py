"""Film bookend audio: opening title score (3.0 s) + closing credits score (5.5 s),
joined around audio/mix.wav -> audio/film_mix.wav at -14 LUFS. All synthesised, no samples."""
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal

SR = 48000
rs = np.random.default_rng(7)
TITLE, END = 90 / 30, 165 / 30
t = lambda d: np.arange(int(d * SR)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, f: signal.sosfilt(signal.butter(2, f, 'low', fs=SR, output='sos'), x)
hp = lambda x, f: signal.sosfilt(signal.butter(2, f, 'high', fs=SR, output='sos'), x)
bp = lambda x, a, b: signal.sosfilt(signal.butter(2, [a, b], 'band', fs=SR, output='sos'), x)
norm = lambda x, g=1.0: x / (np.abs(x).max() + 1e-9) * g

def add(buf, x, s):
    i = int(s * SR)
    if i < len(buf): buf[i:i + len(x)] += x[:len(buf) - i]

def strings(notes, d, att=0.8, rel=1.0):  # detuned saw ensemble, soft attack
    x = np.zeros(int(d * SR))
    for m in notes:
        for k in range(5):
            f = mtof(m) * (1 + (k - 2) * 0.004); ph = rs.random() * 6.28
            x += signal.sawtooth(2 * np.pi * f * t(d) + ph) * (1 + 0.1 * np.sin(2 * np.pi * (5 + k * 0.3) * t(d)))
    x = lp(x, 2200)
    e = np.minimum(1, t(d) / att) * np.clip((d - t(d)) / rel, 0, 1); return x * e

def brass(notes, d):  # bright stab with filter swell
    x = sum(signal.sawtooth(2 * np.pi * mtof(m) * t(d) * (1 + 0.002 * k)) for k, m in enumerate(notes))
    cut = 600 + 3500 * np.exp(-t(d) * 3)
    y = np.zeros_like(x); blk = 512
    for i in range(0, len(x), blk): y[i:i + blk] = lp(x[max(0, i - 4096):i + blk], cut[i])[-len(x[i:i + blk]):]
    return y * np.minimum(1, t(d) / 0.03) * np.exp(-t(d) * 0.9)

def timpani(f=55, d=1.6):
    x = np.sin(2 * np.pi * f * t(d) * (1 + 0.15 * np.exp(-t(d) * 20))) * np.exp(-t(d) * 2.5)
    return x + lp(rs.standard_normal(len(x)), 400) * np.exp(-t(d) * 30) * 0.5

def cymbal(d=3.0, swell=False):
    n = hp(rs.standard_normal(int(d * SR)), 5000)
    return n * (np.linspace(0, 1, len(n)) ** 2 if swell else np.exp(-t(d) * 1.2))

def power(d=3.0):
    x = sum(signal.sawtooth(2 * np.pi * f * t(d) * (1 + 0.003 * k)) for k, f in enumerate([82.41, 123.47, 164.81, 246.94]))
    return lp(np.tanh(x * 3), 3000) * np.exp(-t(d) * 0.8)

def bell(m, d=1.6):
    f = mtof(m); return (np.sin(2 * np.pi * f * t(d)) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t(d)) * np.exp(-t(d) * 4)) * np.exp(-t(d) * 2.2)

def reverb(x, d=2.2, wet=0.3):
    ir = rs.standard_normal(int(d * SR)) * np.exp(-t(d) * 3.2); ir = lp(ir, 5000)
    return x + norm(signal.fftconvolve(x, ir)[:len(x)], np.abs(x).max()) * wet

# ---- opening title: low drone swell, timpani roll, brass + strings hit as the title lands (~1.45 s)
A = np.zeros(int(TITLE * SR))
add(A, strings([38, 45], 1.6, att=1.2, rel=0.3) * 0.5, 0.0)
add(A, cymbal(1.45, swell=True) * 0.25, 0.0)
for k, s in enumerate(np.arange(0.6, 1.4, 0.09)): add(A, timpani(55, 0.5) * (0.25 + k * 0.06), s)
add(A, timpani(41.2, 1.6) * 1.2, 1.45)
add(A, brass([50, 57, 62, 66, 69], 1.6) * 0.5, 1.45)
add(A, strings([50, 57, 62, 66, 74], 1.6, att=0.05, rel=0.9) * 0.35, 1.45)
add(A, cymbal(1.5) * 0.3, 1.45)
A = reverb(A) * np.clip((TITLE - t(TITLE)) / 0.5, 0, 1)

# ---- closing: rock chord + cymbal, warm strings under THE END, music-box credits
B = np.zeros(int(END * SR))
add(B, power(2.0) * 0.8, 0.0)
add(B, cymbal(2.0) * 0.35, 0.0)
add(B, timpani(41.2, 1.6), 0.0)
add(B, strings([48, 55, 60, 64, 67], 3.6, att=0.6, rel=1.4) * 0.45, 1.6)
for i, (m, s) in enumerate([(72, 3.7), (76, 4.0), (79, 4.3), (84, 4.6), (79, 4.9)]): add(B, bell(m) * 0.35, s)
B = reverb(B, 2.6, 0.35) * np.clip((END - t(END)) / 0.8, 0, 1)

story, sr = sf.read('audio/mix.wav'); assert sr == SR
story = story[:, 0]; n = int(round(1210 / 30 * SR)); story = np.pad(story, (0, max(0, n - len(story))))[:n]
meter = pyln.Meter(SR)
def to_lufs(x, target):  # loudness-match the bookends to the story
    l = meter.integrated_loudness(np.stack([x, x], 1)); return x * 10 ** ((target - l) / 20)
A = to_lufs(A, -16.0); B = to_lufs(B, -16.0)
x = np.concatenate([A, story, B])
x = x * 10 ** ((-13.6 - meter.integrated_loudness(np.stack([x, x], 1))) / 20)
x = np.tanh(x / 0.9) * 0.9  # soft ceiling for the bookend transients
sf.write('audio/film_mix.wav', np.stack([x, x], 1).astype(np.float32), SR)
print('film mix', round(len(x) / SR, 2), 's, LUFS', round(meter.integrated_loudness(np.stack([x, x], 1)), 2), 'peak', round(float(np.abs(x).max()), 3))
