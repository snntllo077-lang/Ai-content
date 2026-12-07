"""Synthesised score + sound design, timed to the same cues as scene.html.
python3 sound.py  ->  out/intro.wav, out/outro.wav  (48 kHz stereo, no samples used)"""
import numpy as np, wave, os
SR = 48000
rng = np.random.default_rng(7)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')

def midi(n): return 440 * 2 ** ((n - 69) / 12)
def env(n, a, r):
    e = np.ones(n); a = int(a * SR); r = int(r * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e
def lp(x, a):  # one-pole low-pass, a in (0,1): smaller = darker
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (f / cutoff) ** 4), len(x))
def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * (1 / np.sqrt(1 + (cutoff / np.maximum(f, 1)) ** 4)), len(x))

def piano(note, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(note)
    x = sum((1 / k ** 1.6) * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.2 + 0.9 * k)) for k in range(1, 8))
    x *= np.minimum(1, t / 0.004)
    return vel * x * env(n, 0, min(0.3, dur * 0.4))
def pad(notes, dur, vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for nt in notes:
        for det in (-0.07, 0.0, 0.07):
            f = midi(nt) * 2 ** (det / 12)
            ph = rng.uniform(0, 6.28)
            saw = sum(np.sin(2 * np.pi * f * k * t + ph * k) / k for k in range(1, 9))
            x += saw
    x = lp_fast(x, 1400) * vol / (len(notes) * 3)
    return x * env(n, 1.2, 1.4)
def bell(note, dur=3.0, vol=0.5):
    n = int(dur * SR); t = np.arange(n) / SR; f = midi(note)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 1.6), (2.76, .5, 3), (5.4, .25, 5), (8.93, .12, 7)])
    return vol * x * np.minimum(1, t / 0.002)
def whoosh(dur, vol=0.5, rise=True):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    x = rng.standard_normal(n)
    shape = np.sin(np.pi * t) ** 2 if not rise else t ** 2.2 * (1 - np.clip((t - 0.92) / 0.08, 0, 1))
    lo = hp_fast(lp_fast(x, 1800), 200); hi = hp_fast(x, 2500)
    mixr = t if rise else np.sin(np.pi * t)
    return vol * shape * (lo * (1 - mixr * 0.6) + hi * mixr * 0.35)
def boom(dur=2.2, vol=0.9, f0=55):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 + 70 * np.exp(-t * 18)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    cl = lp_fast(rng.standard_normal(n), 3000) * np.exp(-t * 40) * 0.25
    return vol * (x + cl)
def flip(vol=0.35):
    n = int(0.28 * SR); t = np.arange(n) / SR
    x = hp_fast(rng.standard_normal(n), 900) * (np.exp(-((t - 0.07) / 0.05) ** 2) + 0.5 * np.exp(-((t - 0.18) / 0.03) ** 2))
    return vol * x
def shimmer(dur, vol=0.25, base=86):
    n = int(dur * SR); x = np.zeros(n)
    for i in range(int(dur * 14)):
        st = rng.uniform(0, dur - 0.6); nt = base + rng.choice([0, 2, 4, 7, 9, 12, 14, 16])
        b = bell(nt, 0.6, 1.0); s = int(st * SR); x[s:s + len(b)] += b[:n - s] * rng.uniform(.3, 1)
    return vol * x * env(n, dur * 0.3, dur * 0.3) / 3

class Mix:
    def __init__(s, dur): s.L = np.zeros(int(dur * SR) + SR); s.R = np.zeros_like(s.L); s.dur = dur
    def add(s, x, at, pan=0.0, g=1.0):
        i = int(at * SR); x = x[:len(s.L) - i]
        s.L[i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2); s.R[i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2)
    def reverb(s, wet=0.22):
        for ch in ('L', 'R'):
            x = getattr(s, ch); y = x.copy()
            for d, g in [(0.031, .5), (0.047, .45), (0.071, .4), (0.113, .33), (0.167, .27), (0.241, .2), (0.353, .14)]:
                k = int(d * SR * (1.03 if ch == 'R' else 1)); y[k:] += x[:-k] * g * wet * 2
            setattr(s, ch, lp_fast(y, 9000))
    def write(s, name, fade_out=0.0):
        n = int(s.dur * SR); L, R = s.L[:n], s.R[:n]
        if fade_out: k = int(fade_out * SR); L[-k:] *= np.linspace(1, 0, k) ** 1.5; R[-k:] *= np.linspace(1, 0, k) ** 1.5
        peak = max(np.abs(L).max(), np.abs(R).max()); g = 10 ** (-2 / 20) / peak
        st = (np.stack([L, R], 1) * g * 32767).astype(np.int16)
        with wave.open(os.path.join(OUT, name), 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
        print('wrote', name, round(s.dur, 2), 's')

# D major: D  Bm  G  A
CH = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 61]]
ARP = [[62, 66, 69, 74], [59, 62, 66, 71], [59, 62, 67, 71], [57, 61, 64, 69]]

def bed(m, dur, bar=2.5, start=0.0, vol=1.0, arp_until=None):
    t = start; i = 0
    while t < dur:
        c = i % 4
        m.add(pad(CH[c], bar + 1.6, 0.55 * vol), t, 0.0)
        m.add(piano(CH[c][0] - 12, bar + 0.5, 0.45 * vol), t, -0.1)
        if arp_until is None or t < arp_until:
            step = bar / 8
            for k in range(8):
                nt = ARP[c][[0, 1, 2, 3, 2, 1, 2, 3][k]] + (12 if k == 3 else 0)
                m.add(piano(nt, 1.2, 0.16 * vol * (1.15 if k == 0 else 1)), t + k * step, -0.35 + 0.1 * k)
        t += bar; i += 1

# ---------------- INTRO 15.5 s ----------------
m = Mix(15.5)
bed(m, 10.2, bar=2.5, start=0.0, vol=0.9)
m.add(whoosh(1.2, .45, rise=False), 0.0, -.3)
m.add(boom(2.5, .55, 48), 0.25)
m.add(bell(86, 2.5, .35), 1.65, .3); m.add(bell(93, 2.5, .2), 1.72, .35)      # medal
for k in range(12): m.add(bell(98 + (k % 3) * 2, 0.25, .05), 1.7 + k * 0.11, .3)  # counter ticks
m.add(whoosh(0.9, .35), 1.9); m.add(boom(2.8, .85, 41), 2.75); m.add(bell(74, 3, .3), 2.75)  # ZAKOVAT hit
m.add(shimmer(1.6, .35), 4.0, .2)                                             # sheen over title
for i, at in enumerate([4.85, 6.0, 6.3, 6.6, 7.05]): m.add(bell([81, 83, 85, 86, 90][i], 1.8, .16), at, -.2 + .1 * i)
m.add(whoosh(1.1, .6), 9.1, .1); m.add(boom(1.8, .5, 60), 10.1)               # transition
m.add(pad([50, 57, 62, 69], 5.8, .65), 10.0)                                 # open-book bed
m.add(whoosh(1.0, .3, rise=False), 10.65, .2); m.add(boom(1.2, .35, 70), 11.7)  # cover lands
for k in range(5): m.add(flip(.42), 11.55 + k * .24 + .12, -.5 + k * .25)
m.add(shimmer(3.2, .55), 11.0, 0)                                             # sparks + words
for k, nt in enumerate([74, 78, 81, 86, 90, 93]): m.add(bell(nt, 2.2, .14), 11.65 + k * .17, (-1) ** k * .5)
m.add(bell(86, 3, .3), 13.45); m.add(bell(90, 3, .2), 13.5); m.add(piano(62, 2, .4), 13.45); m.add(piano(69, 2, .3), 13.45)
m.add(whoosh(1.0, .85), 14.35); m.add(shimmer(0.9, .5, 93), 14.45)            # dive
m.add(boom(1.4, .7, 52), 15.3)
m.reverb(.26); m.write('intro.wav')

# ---------------- OUTRO 10 s ----------------
m = Mix(10.0)
bed(m, 7.6, bar=2.5, start=0.0, vol=0.85)
m.add(pad(CH[0], 3.6, .55), 7.5); m.add(piano(50, 3, .4), 7.5); m.add(piano(62, 3, .25), 7.5); m.add(piano(66, 3, .2), 7.62); m.add(piano(69, 3, .2), 7.74)
m.add(whoosh(1.0, .4, rise=False), 0.0)
m.add(bell(86, 2.5, .25), 1.0, .3)                                            # medal
m.add(whoosh(0.8, .35), 1.4); m.add(boom(2.6, .75, 43), 2.15); m.add(bell(74, 3, .28), 2.15)   # RAHMAT
m.add(shimmer(1.6, .35), 3.4, .2)
m.add(bell(81, 2, .14), 3.8, -.2); m.add(bell(85, 2, .14), 4.35, .2); m.add(bell(90, 2.5, .16), 5.2)
m.reverb(.28); m.write('outro.wav', fade_out=1.4)
