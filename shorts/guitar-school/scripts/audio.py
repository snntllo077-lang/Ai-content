"""Synthesised music + SFX (no samples), voice processing, ducking, mix to -14 LUFS.
Inputs: audio/voice_raw.wav, timeline.json, out/cues.json.  Output: audio/mix.wav"""
import json, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal

SR = 48000
rs = np.random.default_rng(42)
tl = json.load(open('timeline.json')); S = tl['sentences']
cues = json.load(open('out/cues.json'))
DUR = tl['duration'] + 0.6
N = int(DUR * SR)

def t(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.1, curve=4):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    x = np.linspace(0, 1, n); return e * np.exp(-curve * x) if r is None else e * np.clip((n / SR - np.arange(n) / SR) / r, 0, 1) ** 1.5
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(d): return rs.standard_normal(int(d * SR))
def norm(x, g=1.0): return x / (np.abs(x).max() + 1e-9) * g
def sweep(f0, f1, d, shape='sin'):
    f = np.geomspace(f0, f1, int(d * SR)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == 'sin' else signal.sawtooth(ph)

# ---------- SFX ----------
def whoosh(d=0.35, lo=300, hi=3000):
    n = noise(d); out = np.zeros_like(n); k = 512
    for i in range(0, len(n), k):  # moving band-pass
        u = i / len(n); fc = lo * (hi / lo) ** np.sin(u * np.pi)
        out[i:i + k] = bp(n[max(0, i - 2048):i + k], fc * 0.6, min(fc * 1.6, SR / 2 - 100))[-len(n[i:i + k]):]
    return norm(out * np.sin(np.linspace(0, np.pi, len(n))) ** 2, 0.8)
def boom():
    d = 0.7; x = sweep(120, 38, d) * np.exp(-t(d) * 6) + lp(noise(d), 300) * 0.4 * np.exp(-t(d) * 14)
    return norm(np.tanh(x * 2), 0.95)
def pop():
    d = 0.09; return norm(sweep(500, 1400, d) * np.exp(-t(d) * 40), 0.7)
def grab():
    d = 0.12; return norm(lp(noise(d), 1500) * np.exp(-t(d) * 50) + sweep(300, 160, d) * np.exp(-t(d) * 30), 0.7)
def flip():
    d = 0.25; return norm(bp(noise(d), 1500, 7000) * (np.exp(-t(d) * 18) + 0.6 * np.exp(-np.abs(t(d) - 0.12) * 60)), 0.6)
def wind():
    d = 1.6; n = lp(noise(d), 700); m = 0.6 + 0.4 * np.sin(t(d) * 2 * np.pi * 0.9)
    crick = np.zeros(int(d * SR))
    for s0 in np.arange(0.2, d - 0.2, 0.45):
        i = int(s0 * SR); c = np.sin(2 * np.pi * 4600 * t(0.12)) * (np.sin(2 * np.pi * 30 * t(0.12)) > 0) * 0.25; crick[i:i + len(c)] += c
    return norm(n * m * np.sin(np.linspace(0, np.pi, len(n))) + crick, 0.6)
def tick():
    d = 0.04; return norm(bp(noise(d), 2500, 6000) * np.exp(-t(d) * 150), 0.6)
def riser():
    d = 1.0; x = sweep(200, 1600, d) * 0.4 + hp(noise(d), 2000) * 0.3
    return norm(x * np.linspace(0, 1, len(x)) ** 2, 0.7)
def shock():  # slide-whistle down
    d = 0.45; f = np.linspace(1800, 600, int(d * SR)) + 40 * np.sin(t(d) * 2 * np.pi * 9); ph = 2 * np.pi * np.cumsum(f) / SR
    return norm(np.sin(ph) * env(len(f), 0.01, 0.15), 0.6)
def ding():
    d = 0.9; x = sum(a * np.sin(2 * np.pi * f * t(d)) * np.exp(-t(d) * k) for f, a, k in [(1568, 1, 4), (3136, 0.5, 6), (4704, 0.25, 8), (2093, 0.4, 5)])
    return norm(x, 0.55)
def sparkle():
    out = np.zeros(int(0.8 * SR))
    for i, f in enumerate([2093, 2637, 3136, 4186]):
        d = 0.5; x = np.sin(2 * np.pi * f * t(d)) * np.exp(-t(d) * 9); s = int(i * 0.06 * SR); out[s:s + len(x)] += x
    return norm(out, 0.45)
def scribble():
    d = 0.6; n = bp(noise(d), 1200, 5000); m = (np.sin(2 * np.pi * 9 * t(d)) * 0.5 + 0.5) ** 2
    return norm(n * m * env(len(n), 0.02, 0.1), 0.5)
def step():
    d = 0.1; return norm(lp(noise(d), 400) * np.exp(-t(d) * 40), 0.7)
def bang():
    d = 0.6; x = lp(noise(d), 900) * np.exp(-t(d) * 12) + sweep(90, 50, d) * np.exp(-t(d) * 8)
    return norm(np.tanh(x * 3), 0.95)
def crowd():
    d = 0.9; n = noise(d); x = bp(n, 500, 900) + bp(n, 1100, 1800) * 0.7 + bp(n, 2300, 3000) * 0.4
    return norm(x * env(len(n), 0.08, 0.5), 0.5)
def kaching():
    out = np.zeros(int(1.0 * SR)); c = bp(noise(0.08), 3000, 9000) * np.exp(-t(0.08) * 60); out[:len(c)] += c
    for f, s0 in [(2637, 0.05), (3520, 0.12)]:
        d = 0.8; x = (np.sin(2 * np.pi * f * t(d)) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t(d))) * np.exp(-t(d) * 5); s = int(s0 * SR); out[s:s + len(x)] += x[:len(out) - s]
    return norm(out, 0.7)
def ring():
    d = 0.32; x = np.sign(np.sin(2 * np.pi * 1300 * t(d))) * 0.3 + np.sin(2 * np.pi * 1700 * t(d))
    x *= (np.sin(2 * np.pi * 22 * t(d)) > 0); return norm(bp(x, 600, 5000) * env(len(x), 0.005, 0.03), 0.4)
def scratch():
    d = 0.45; f = 600 + 500 * np.sin(2 * np.pi * 3.2 * t(d)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = signal.sawtooth(ph) * 0.4 + bp(noise(d), 800, 3000); return norm(x * env(len(x), 0.005, 0.1), 0.6)
def zap():  # electric crackle
    d = 0.5; n = bp(noise(d), 1500, 8000); g = (np.sin(2 * np.pi * 60 * t(d)) > 0.3).astype(float) * (rs.random(len(n)) > 0.5)
    hum = signal.sawtooth(2 * np.pi * 120 * t(d)) * 0.3
    return norm((n * lp(g, 400) * 3 + hum) * env(len(n), 0.003, 0.15), 0.6)
def flop():  # rubber flip-flop slap
    d = 0.12; return norm(bp(noise(d), 600, 3500) * np.exp(-t(d) * 55) + sweep(260, 120, d) * np.exp(-t(d) * 45) * 0.6, 0.75)
def chord():  # distorted E5 power chord
    d = 2.2; x = sum(signal.sawtooth(2 * np.pi * f * t(d) * (1 + 0.003 * k)) for k, f in enumerate([82.41, 123.47, 164.81, 82.41 * 1.003, 246.94]))
    x = np.tanh(x * 3.0) * np.exp(-t(d) * 1.6); x = lp(x, 3200) + 0.3 * bp(x, 900, 2500)
    return norm(x * env(len(x), 0.004, 0.4), 0.9)
def snap():  # string breaking: twang + pitch drop
    d = 0.35; f = np.geomspace(660, 180, int(d * SR)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (signal.sawtooth(ph) * 0.5 + np.sin(ph * 2)) * np.exp(-t(d) * 10); x[:int(0.01 * SR)] += bp(noise(0.01), 2000, 8000)
    return norm(x, 0.6)
def siren():
    d = 0.95; f = np.where((t(d) * 2.4) % 1 < 0.5, 960, 720).astype(float); f = lp(f, 30); ph = 2 * np.pi * np.cumsum(f) / SR
    return norm((np.sin(ph) + 0.3 * signal.sawtooth(ph)) * env(len(f), 0.05, 0.15), 0.5)
def glass():
    d = 1.4; out = bp(noise(d), 3000, 12000) * np.exp(-t(d) * 6) * 0.6; r = np.random.RandomState(5)
    for i in range(40):
        s0 = int(r.rand() ** 2 * 1.1 * SR); dd = 0.25; f = 2500 + r.rand() * 6000; x = np.sin(2 * np.pi * f * t(dd)) * np.exp(-t(dd) * 25) * (0.3 + r.rand() * 0.5); out[s0:s0 + len(x)] += x[:len(out) - s0]
    return norm(out, 0.8)
SFX = dict(whoosh=lambda: whoosh(), swish=lambda: whoosh(0.22, 800, 5000), boom=boom, pop=pop, grab=grab, flip=flip, wind=wind, tick=tick,
           riser=riser, shock=shock, ding=ding, sparkle=sparkle, scribble=scribble, step=step, bang=bang, crowd=crowd, kaching=kaching, ring=ring, scratch=scratch, zap=zap, flop=flop, chord=chord, snap=snap, siren=siren, glass=glass)
cache = {k: f() for k, f in SFX.items()}
sfx = np.zeros(N)
for c in cues:
    x = cache[c['name']] * c['gain']; i = int(c['t'] * SR); sfx[i:i + len(x)] += x[:max(0, N - i)]

# ---------- music: bouncy comedic loop, 124 BPM, C major I-vi-IV-V ----------
BPM = 124; beat = 60 / BPM; bar = beat * 4
mus = np.zeros(N)
chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(buf, x, s):
    i = int(s * SR);
    if i >= len(buf): return
    buf[i:i + len(x)] += x[:len(buf) - i]
def pluck(f, d=0.22, bright=1.0):
    x = signal.sawtooth(2 * np.pi * f * t(d)) * 0.5 + np.sin(2 * np.pi * f * t(d)); return lp(x, 2500 * bright) * np.exp(-t(d) * 14)
kick = lambda: sweep(150, 45, 0.18) * np.exp(-t(0.18) * 22)
hat = lambda: hp(noise(0.05), 7000) * np.exp(-t(0.05) * 90) * 0.35
snare = lambda: (bp(noise(0.15), 1500, 6000) * 0.6 + np.sin(2 * np.pi * 190 * t(0.15)) * 0.5) * np.exp(-t(0.15) * 25)
silence = (S[9]['t0'] - 0.1, S[10]['words'][7]['t0'] - 0.05)  # music drops out until the big chord
s0 = 0.0; b = 0
while s0 < DUR:
    ch = chords[b % 4]
    for k in range(8):  # 8th notes
        st = s0 + k * beat / 2
        if silence[0] <= st < silence[1]: continue
        if k % 2 == 0: add(mus, kick() * 0.9, st)
        if k in (2, 6): add(mus, snare() * 0.5, st)
        add(mus, hat(), st + beat / 4)
        bass = mtof(ch[0] - 24) * (1.5 if k in (3, 7) else 1)
        add(mus, np.sin(2 * np.pi * bass * t(0.2)) * np.exp(-t(0.2) * 8) * 0.7, st)
        if k in (1, 3, 4, 6): add(mus, sum(pluck(mtof(n)) for n in ch) * 0.18, st)
        mel = [ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[2] + 14, ch[1] + 12, ch[0] + 12][k]
        if k in (0, 3, 5): add(mus, pluck(mtof(mel), 0.18, 1.4) * 0.14, st)
    s0 += bar; b += 1
mus = norm(mus, 0.8)

# ---------- voice: EQ + compression, then duck the music under it ----------
v, vsr = sf.read('audio/voice_raw.wav')
v = signal.resample_poly(v, SR, vsr); v = hp(v, 80)
v = v + 0.35 * bp(v, 2500, 6000)  # presence
e = np.maximum(lp(np.abs(v), 30), 1e-6); g = np.minimum(1, (0.12 / (e + 1e-6)) ** 0.5); v = v * np.maximum(g, 0.35)
voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]; voice = norm(voice, 0.9)
venv = np.maximum(lp(np.abs(voice), 8), 0); duck = 1 - 0.7 * np.clip(venv / 0.08, 0, 1)
mix = voice * 1.0 + mus * 0.16 * duck + sfx * 0.55
fade = np.ones(N); nf = int(0.8 * SR); fade[-nf:] = np.linspace(1, 0, nf); mix *= fade
meter = pyln.Meter(SR); lufs = meter.integrated_loudness(mix)
mix = pyln.normalize.loudness(mix, lufs, -14.0)
from scipy.ndimage import minimum_filter1d
def limit(x, ceil=0.84):
    g = np.minimum(1, ceil / np.maximum(np.abs(x), 1e-9)); g = minimum_filter1d(g, int(0.006 * SR))
    g = np.minimum(g, signal.lfilter([0.002], [1, -0.998], g - 1) + 1)  # slow release
    g = minimum_filter1d(g, int(0.004 * SR)); return np.clip(x * g, -ceil, ceil)
for _ in range(3):
    mix = limit(mix); mix = pyln.normalize.loudness(mix, meter.integrated_loudness(mix), -17.0)  # mono; stereo copy reads -14 LUFS
mix = limit(mix)
sf.write('audio/mix.wav', np.stack([mix, mix], 1).astype(np.float32), SR)
print('LUFS in', round(lufs, 1), '-> -14, peak', round(float(np.abs(mix).max()), 3), 'cues', len(cues))
