"""Sound design, synthesized (no samples): SFX on the same word timings the visuals use,
a playful pizzicato/marimba bed (112 BPM, F-C-Dm-Bb) ducked under the voice, mixed to -14 LUFS.
Output: public/audio/mix.wav (48 kHz stereo)."""
import json, re, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
SR = 48000
rng = np.random.default_rng(7)
TL = json.load(open('src/timeline.json'))
N = int((TL['duration'] + 0.1) * SR)
S = {s['id']: s for s in TL['scenes']}
def W(sid, needle, n=0, edge='t0'):
    clean = lambda w: re.sub(r"[^a-z0-9-']", '', w.lower())
    hits = [w for w in S[sid]['words'] if clean(w['w']).startswith(needle)]
    return hits[min(n, len(hits) - 1)][edge]
T0 = lambda sid: S[sid]['t0']
t_ = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output='sos'), x)
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / SR / r)
    return e
def sweep(f0, f1, d, shape='exp'):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else np.linspace(f0, f1, len(t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)

def whoosh(d=0.38):
    n = int(d * SR); x = rng.standard_normal(n)
    lo = filt(x, 'lowpass', 900); hi = filt(x, 'bandpass', [1500, 6000])
    k = np.linspace(0, 1, n); e = np.sin(np.pi * k) ** 2
    return (lo * (1 - k) + hi * k * 0.7) * e * 0.9
def pop(): return sweep(500, 1300, 0.07) * env(int(0.07 * SR), 0.002, 0.025) * 0.8
def thud(f=75, d=0.35): return (sweep(f, f * 0.5, d) * env(int(d * SR), 0.002, 0.09) + filt(rng.standard_normal(int(d * SR)), 'lowpass', 280) * env(int(d * SR), 0.001, 0.04) * 0.6)
def impact():
    a = thud(60, 0.6) * 1.2; c = filt(rng.standard_normal(int(0.8 * SR)), 'highpass', 1800) * env(int(0.8 * SR), 0.001, 0.18) * 0.35
    out = np.zeros(int(0.8 * SR)); out[:len(a)] += a; return out + c
def ding(f=1568, d=1.1):
    t = t_(d); return sum(np.sin(2 * np.pi * f * m * t) * g for m, g in [(1, 1), (1.5, 0.4), (2.0, 0.3), (3.0, 0.12)]) * env(len(t), 0.002, 0.3) * 0.35
def zap(): d = 0.28; return (sweep(220, 1900, d) * 0.6 + filt(rng.standard_normal(int(d * SR)), 'bandpass', [2000, 7000]) * 0.3) * env(int(d * SR), 0.003, 0.12)
def powerdown(): d = 0.9; t = t_(d); f = 700 * (90 / 700) ** (t / d) * (1 + 0.03 * np.sin(2 * np.pi * 7 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.01, 0.6) * 0.5
def tick(f=2400): d = 0.05; return (np.sin(2 * np.pi * f * t_(d)) * 0.5 + filt(rng.standard_normal(int(d * SR)), 'highpass', 3000)) * env(int(d * SR), 0.0005, 0.008)
def slide(): d = 0.55; t = t_(d); f = 1900 * (380 / 1900) ** (t / d) * (1 + 0.02 * np.sin(2 * np.pi * 9 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.02) * 0.35
def scratch():
    d = 0.45; t = t_(d); x = rng.standard_normal(len(t)); y = np.zeros_like(x)
    for i, (a, b) in enumerate([(0, 0.18), (0.18, 0.45)]):
        m = (t >= a) & (t < b); f0, f1 = (500, 2600) if i == 0 else (2600, 300)
        seg = x[m]; k = np.linspace(0, 1, m.sum()); y[m] = filt(seg, 'bandpass', [400, 3500]) * (1 + np.sin(2 * np.pi * (f0 + (f1 - f0) * k) * t[m] * 0.05))
    return y * env(len(t), 0.002) * np.linspace(1, 0.3, len(t)) * 0.8
def stamp(): out = thud(90, 0.3) * 1.1; s = filt(rng.standard_normal(int(0.06 * SR)), 'bandpass', [800, 4000]) * env(int(0.06 * SR), 0.0005, 0.015); out[:len(s)] += s; return out
def boing(): d = 0.5; t = t_(d); f = 220 + 90 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 5); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.003, 0.2) * 0.5
def chirp(): out = np.zeros(int(0.22 * SR)); c = sweep(2800, 4300, 0.07) * env(int(0.07 * SR), 0.002, 0.03) * 0.3; out[:len(c)] += c; out[int(0.1 * SR):int(0.1 * SR) + len(c)] += c; return out
def step(): d = 0.07; return filt(rng.standard_normal(int(d * SR)), 'bandpass', [150, 1600]) * env(int(d * SR), 0.001, 0.02) * 0.6
def bloop(): d = 0.22; return sweep(280, 950, d) * env(int(d * SR), 0.004, 0.1) * 0.5
def wob(d=1.2): t = t_(d); f = 330 * (1 + 0.06 * np.sin(2 * np.pi * 7 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.12
def sparkle(): out = np.zeros(int(0.6 * SR)); [out.__setitem__(slice(int(i * 0.06 * SR), int(i * 0.06 * SR) + int(0.3 * SR)), out[int(i * 0.06 * SR):int(i * 0.06 * SR) + int(0.3 * SR)] + ding(2093 * 2 ** (i / 6), 0.3)[:int(0.3 * SR)] * 0.5) for i in range(5)]; return out

sfx = np.zeros(N)
def at(t, x, g=1.0):
    i = int(max(0, t) * SR); j = min(N, i + len(x))
    if j > i: sfx[i:j] += x[:j - i] * g

# cuts (whoosh slightly before each cut, like the reference's fast edits)
cuts = [T0(s) for s in S if s != 'hook'] + [T0('cause') + W('cause', 'step') - T0('cause') - 0.05, T0('late') + (W('late', 'the', 1) - T0('late')), W('tree', 'those'), W('outro', 'training'), W('outro', 'step'), W('hook', 'even') - 0.05, W('study', 'yoga')]
for c in cuts: at(c - 0.22, whoosh(), 0.55)
# hook: question hits on frame 0, then the toe-touch gag
at(0.0, thud(70, 0.4), 0.8); at(0.0, pop(), 0.7); at(W('hook', 'even') - 0.05, pop(), 0.7)
at(W('hook', 'even') - 0.05, wob(1.2), 0.8)
for i in range(4): at(W('hook', 'toes') + i * 0.16, chirp(), 0.5)
at(W('hook', 'toes') + 0.05, boing(), 0.5)
# threat
at(T0('threat') + 0.05, wob(1.4)); at(T0('threat') + 0.6, chirp(), 1.0); at(T0('threat') + 0.6, pop(), 0.6)
# cause: footsteps, then the tiny curb
for i in range(4): at(T0('cause') + 0.05 + i * 0.37, step(), 0.7)
at(W('cause', 'tiny') - 0.1, pop()); at(W('cause', 'tiny') + 0.05, boing(), 0.4)
# gag
at(T0('gag') + 0.25, sparkle(), 0.7); at(T0('gag') + 0.05, boing(), 0.5)
# sensors
tt = W('sensors', 'tiny')
for i in range(9): at(tt + i * 0.8 / 9.5, pop(), 0.45)
at(W('sensors', 'brain') - 0.45, zap(), 0.8); at(W('sensors', 'exactly'), ding(), 0.8)
# fade
at(W('fade', 'fifty'), stamp(), 0.7); at(W('fade', 'those') + 0.1, powerdown(), 0.9)
# late
tl = W('late', 'the', 1); at(T0('late') + (tl - T0('late')) * 0.7, thud(), 0.9)
for i in range(4): at(tl + 0.45 + i * 0.42, tick(2400 if i % 2 == 0 else 1800), 0.8)
# fall
at(W('fall', 'tips') - 0.25, slide()); ti = W('fall', 'over', 0, 't1') - 0.1; at(ti, impact(), 1.1); at(ti + 0.45, chirp(), 0.8); at(ti + 0.7, chirp(), 0.6)
# because: record scratch + music drop on "Here's the secret"
at(T0('because') - 0.05, scratch(), 0.9)
at(W('because', 'bending'), stamp(), 0.9)
# tree
at(T0('tree') + 0.15, wob(0.9), 1.2)
tf = W('tree', 'fire')
for i in range(8): at(tf + i * 0.32, zap(), 0.35)
at(W('tree', 'training') - 0.1, bloop(), 0.6); at(W('tree', 'back'), sparkle(), 0.7)
# study / stat
at(W('study', 'sixty'), pop(), 0.7); at(W('study', 'balance'), bloop(), 0.8); at(W('study', 'mobility'), bloop(), 0.8); at(W('study', 'mobility') + 0.3, ding(2093, 0.8), 0.5)
at(W('stat', 'sixty'), pop(), 0.5); at(W('stat', 'falls'), pop(), 0.6); at(W('stat', 'number') + 0.05, stamp(), 1.3)
# outro
at(T0('outro') + 0.05, ding(1318, 1.4), 0.5)
tr = W('outro', 'training'); at(tr, sparkle(), 0.6)
ts = W('outro', 'step')
for i in range(int((ts - tr) / 0.37)): at(tr + 0.1 + i * 0.37, step(), 0.6)
at(W('outro', 'tiny') - 0.1, pop()); at(TL['duration'] - 0.25, whoosh(0.3), 0.4)

# ---------------- music bed ----------------
BPM = 112; beat = 60 / BPM
def pluck(f, d, bright=1.0):
    t = t_(d); x = sum(np.sin(2 * np.pi * f * m * t) * (g ** m) for m, g in [(1, 1), (2, 0.5 * bright), (3, 0.3 * bright)])
    return x * env(len(t), 0.003, d * 0.35)
def marimba(f, d=0.5): t = t_(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 40)) * env(len(t), 0.002, 0.12)
nf = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [(53, [65, 69, 72]), (48, [64, 67, 72]), (50, [65, 69, 74]), (46, [65, 70, 74])]  # F C Dm Bb
music = np.zeros(N)
def mat(t, x, g):
    i = int(t * SR); j = min(N, i + len(x))
    if j > i: music[i:j] += x[:j - i] * g
bar = 4 * beat; nb = int(TL['duration'] / bar) + 1
pattern = [0, 1, 2, 1, 2, 0, 1, 2]
for b in range(nb):
    root, ch = chords[b % 4]
    for q in range(4):
        tb = b * bar + q * beat
        mat(tb, pluck(nf(root - 12 + (7 if q == 2 else 0)), beat * 0.9), 0.5)
    for e in range(8):
        tb = b * bar + e * beat / 2
        if (b * 8 + e) % 7 == 3: continue  # a little syncopated gap
        mat(tb, marimba(nf(ch[pattern[e]] + 12)), 0.22)
        mat(tb, filt(rng.standard_normal(int(0.03 * SR)), 'highpass', 7000) * env(int(0.03 * SR), 0.0005, 0.008), 0.12 if e % 2 else 0.05)
# comedic drop-outs: record scratch and the fall
def gap(a, b):
    i, j = int(a * SR), int(b * SR); k = int(0.02 * SR)
    music[i:j] *= 0; music[j:j + k] *= np.linspace(0, 1, k)
gap(T0('because') - 0.05, T0('because') + 0.5); gap(ti, ti + 0.45)

# ---------------- voice + mix ----------------
v, vsr = sf.read('public/audio/voice.wav')
v = resample_poly(v, SR, vsr)[:N]; voice = np.zeros(N); voice[:len(v)] = v
voice = filt(voice, 'highpass', 80)
ve = np.sqrt(np.convolve(voice ** 2, np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same'))
duck = 1 - 0.55 * np.clip(ve / (ve.max() * 0.25), 0, 1)
duck = np.convolve(duck, np.ones(int(0.12 * SR)) / int(0.12 * SR), 'same')
music = music / np.abs(music).max() * 0.16 * duck
sfx = sfx / max(1e-6, np.abs(sfx).max()) * 0.55
mono = voice + music + sfx
L = mono + 0.0; R = mono + 0.0
# light stereo: music slightly wide
d = int(0.012 * SR); R[d:] = voice[d:] + sfx[d:] + music[:-d]
st = np.stack([L, R], 1)
meter = pyln.Meter(SR); lufs = meter.integrated_loudness(st)
st = pyln.normalize.loudness(st, lufs, -14.0)
# look-ahead peak limiter to -1 dBFS
from scipy.ndimage import minimum_filter1d, uniform_filter1d
ceil = 0.89; a = np.abs(st).max(1)
g = np.minimum(1, ceil / np.maximum(a, 1e-9))
g = minimum_filter1d(g, int(0.006 * SR)); g = uniform_filter1d(g, int(0.006 * SR))
g = np.minimum(g, ceil / np.maximum(a, 1e-9)); st = st * g[:, None]
sf.write('public/audio/mix.wav', st.astype(np.float32), SR, subtype='PCM_16')
print('LUFS in', round(lufs, 1), '-> -14, peak', round(float(np.abs(st).max()), 3))
