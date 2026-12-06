"""Epic score + sound design for "Amir Temur", mixed under the edited narration.
Same engine as the phone/internet shorts, re-voiced darker: 100 BPM, D minor (Dm Bb F C) with a harmonic-minor
lead, war drums (low toms + frame drum) instead of house kit. Downbeat locked to the 1336 slam, breakdown over
the 1941 tomb opening, roll into the 22 June invasion boom, stop + final hit on "iron by will".
Usage: python3 scripts/temur/make_audio.py  (needs public/temur/voice_edit.wav, ffmpeg)"""
import json, re, subprocess, wave, numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SR, DUR, OFF = 44100, 66.4, 0.3
N = int(SR * DUR); T = np.arange(N) / SR
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
V = lambda t: t + OFF  # narration time -> video time

def fft_filter(x, lo=None, hi=None, order=4):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = np.ones_like(f)
    if hi: m *= 1 / (1 + (f / hi) ** order)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** order)
    return np.fft.irfft(X * m, len(x))

def reverb(x, secs=1.6, wet=0.25):
    L = int(SR * secs)
    ir = fft_filter(rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 6.9 / secs), hi=7000)
    n = len(x) + L
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return x + wet * y / (np.abs(y).max() + 1e-9) * np.abs(x).max()

def put(buf, at, s, g=1.0):  # at in video seconds
    i = int(at * SR)
    if i >= len(buf) or i + len(s) <= 0: return
    a = max(0, -i); b = min(len(s), len(buf) - i)
    buf[i + a: i + b] += s[a:b] * g

env = lambda pts: np.interp(T, [p[0] for p in pts], [p[1] for p in pts])
norm = lambda x: x / (np.abs(x).max() + 1e-9)

# ---------- drum samples ----------
x = np.arange(int(0.45 * SR)) / SR
KICK = np.sin(2 * np.pi * (45 * x + 110 / 28 * (1 - np.exp(-x * 28)))) * np.exp(-x * 7) + fft_filter(rng.standard_normal(len(x)), lo=2000) * np.exp(-x * 120) * 0.25
x = np.arange(int(0.3 * SR)) / SR
CLAP = norm(fft_filter(rng.standard_normal(len(x)), lo=900, hi=6000)) * (np.exp(-x * 22) + 0.6 * np.exp(-np.abs(x - 0.012) * 300) + 0.5 * np.exp(-np.abs(x - 0.024) * 300)) + np.sin(2 * np.pi * 190 * x) * np.exp(-x * 30) * 0.4
x = np.arange(int(0.06 * SR)) / SR
HAT = norm(fft_filter(rng.standard_normal(len(x)), lo=7000)) * np.exp(-x * 70)
x = np.arange(int(0.25 * SR)) / SR
OHAT = norm(fft_filter(rng.standard_normal(len(x)), lo=6000)) * np.exp(-x * 14)


x = np.arange(int(0.9 * SR)) / SR
TAIKO = np.sin(2 * np.pi * (52 * x + 90 / 14 * (1 - np.exp(-x * 14)))) * np.exp(-x * 4.5) + norm(fft_filter(rng.standard_normal(len(x)), lo=150, hi=1500)) * np.exp(-x * 40) * 0.35
x = np.arange(int(0.5 * SR)) / SR
TOM = np.sin(2 * np.pi * (95 * x + 60 / 20 * (1 - np.exp(-x * 20)))) * np.exp(-x * 8) + norm(fft_filter(rng.standard_normal(len(x)), lo=300, hi=3000)) * np.exp(-x * 60) * 0.3
x = np.arange(int(0.12 * SR)) / SR
FRAME = norm(fft_filter(rng.standard_normal(len(x)), lo=1500, hi=7000)) * np.exp(-x * 45)

BEAT = 60 / 100
T0 = V(3.82 + 0.28)   # first downbeat = 1336 slam
BRK = (V(46.22), V(50.02))  # tomb opened: drums out
DROP = V(50.92)  # invasion boom
STOP = V(61.28)
END_HIT = V(62.2)

kick = np.zeros(N); clap = np.zeros(N); hats = np.zeros(N)
pump = np.ones(N)
k0 = -int(np.floor(T0 / BEAT))
for k in range(k0, int((DUR - T0) / BEAT) + 1):
    tb = T0 + k * BEAT
    if tb < 0 or tb >= DUR or tb >= STOP: continue
    intro = tb < T0 - 1e-6
    brk = BRK[0] <= tb < DROP
    if intro or brk: continue
    s = k % 4
    put(kick, tb, TAIKO, 1.0 if s == 0 else 0.7)
    i = int(tb * SR); L = int(0.35 * SR)
    pump[i: i + L] = np.minimum(pump[i: i + L], 1 - 0.45 * np.exp(-np.arange(min(L, N - i)) / SR / 0.09))
    if s in (1, 3): put(clap, tb, TOM, 0.6)
    if s == 3: put(clap, tb + BEAT / 2, TOM, 0.45); put(clap, tb + 3 * BEAT / 4, TOM, 0.55)
    for j in range(4): put(hats, tb + j * BEAT / 4, FRAME, 0.6 if j == 0 else 0.3)
# tom roll into the invasion boom
for j in range(16):
    put(clap, DROP - 2 * BEAT + j * BEAT / 8, TOM, 0.3 + 0.7 * j / 15)
# soft pulse in the intro
for k in range(k0, 0):
    tb = T0 + k * BEAT
    if tb >= 0: put(kick, tb, TAIKO, 0.35)

PROG = [50, 46, 53, 48]  # D Bb F C
QUAL = {50: [0, 3, 7], 46: [0, 4, 7], 53: [0, 4, 7], 48: [0, 4, 7]}
def tone(f, L, harm=8, bright=1.0):
    x = np.arange(L) / SR
    return sum(np.sin(2 * np.pi * f * k * x + k) / k ** (1.6 / bright) for k in range(1, harm + 1))

bass = np.zeros(N); stabs = np.zeros(N); arp = np.zeros(N); pad = np.zeros(N)
bar = 4 * BEAT
for b in range(-3, int((DUR - T0) / bar) + 2):
    tb = T0 + b * bar
    root = PROG[b % 4]
    if tb + bar < 0 or tb > STOP + 0.01: continue
    L = int(bar * SR) + int(0.4 * SR)
    for iv in QUAL[root] + [12]:  # low strings
        for d in (-0.1, 0.1):
            s = tone(hz(root + iv + d), L, harm=9) * np.sin(np.linspace(0, np.pi, L)) ** 0.4
            put(pad, tb, s, 0.25)
    if tb < T0 - 1e-6: continue
    inbrk = BRK[0] - 0.01 <= tb < DROP - 0.01
    # bass: driving 8ths (ostinato), muted in the breakdown
    if not inbrk:
        for s8 in range(8):
            L = int(BEAT / 2 * SR * 0.85); x = np.arange(L) / SR
            put(bass, tb + s8 * BEAT / 2, tone(hz(root - 24 + (12 if s8 in (3, 6) else 0)), L, harm=7) * np.exp(-x * 4) * np.minimum(1, x * 200), 1.0)
        # brass stabs on 1 and the "and" of 2
        for pos in (0, 1.5):
            L = int(0.45 * SR); x = np.arange(L) / SR
            for iv in QUAL[root] + [12]:
                put(stabs, tb + pos * BEAT, tone(hz(root + iv), L, harm=14, bright=1.3) * np.exp(-x * 5) * np.minimum(1, x * 60), 0.5)
    # lead: harmonic-minor phrase (C# leading tone), from 1370 on, and full after the drop
    if tb >= V(19.38) and not inbrk:
        phr = [62, 61, 62, 64, 65, 64, 62, 57] if b % 2 == 0 else [65, 67, 69, 67, 65, 64, 61, 62]
        for s8, m in enumerate(phr):
            L = int(BEAT / 2 * SR); x = np.arange(L) / SR
            vib = np.sin(2 * np.pi * 5.5 * x) * 0.004 * np.minimum(1, x * 6)
            f = hz(m + 12) * (1 + vib)
            ph = np.cumsum(2 * np.pi * f / SR)
            s = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.minimum(1, x * 40) * np.exp(-x * 1.5)
            put(arp, tb + s8 * BEAT / 2, s, 0.5 if tb < DROP else 0.7)
bass = fft_filter(bass, hi=700); stabs = fft_filter(stabs, lo=150, hi=3500); pad = fft_filter(pad, lo=60, hi=2200); arp = fft_filter(arp, lo=300, hi=5000)
intro_mask = env([(0, 1), (T0 - 0.01, 1), (T0, 0), (DUR, 0)])
pad = fft_filter(pad * intro_mask, hi=600) + pad * (1 - intro_mask)
hats = fft_filter(hats, lo=1200)

# ---------- SFX ----------
sfx = np.zeros(N)
def whoosh(at, L=0.32, g=1.0, up=False):
    n = int(L * SR); nz = fft_filter(rng.standard_normal(n), lo=300, hi=5000)
    e = np.linspace(0, 1, n) ** 2 if up else np.sin(np.linspace(0, np.pi, n)) ** 2
    put(sfx, at - L * 0.7, norm(nz) * e, g)
def impact(at, g=1.0):
    n = int(1.8 * SR); x = np.arange(n) / SR
    s = np.sin(2 * np.pi * (34 * x + 150 / 16 * (1 - np.exp(-x * 16)))) * np.exp(-x * 2.8)
    s += norm(fft_filter(rng.standard_normal(n), hi=3500)) * np.exp(-x * 12) * 0.6
    put(sfx, at, s, g)
def click(at, g=0.4, f=3000):
    n = int(0.012 * SR); x = np.arange(n) / SR
    put(sfx, at, norm(fft_filter(rng.standard_normal(n), lo=f * 0.5, hi=f * 2)) * np.exp(-x * 400), g)
def riser(a, b, g=0.6):
    n = int((b - a) * SR); x = np.linspace(0, 1, n)
    nz = norm(rng.standard_normal(n)); f0 = np.cumsum(2 * np.pi * (200 + 1800 * x ** 2) / SR)
    put(sfx, a, (fft_filter(nz, lo=600, hi=4500) * 0.6 + np.sin(f0) * 0.4) * x ** 2.5, g)
def clang(at, g=0.6, f=420):  # struck iron: inharmonic partials
    n = int(1.8 * SR); x = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * r * x) * np.exp(-x * d) for r, a, d in ((1, 1, 2.2), (2.76, 0.6, 3.5), (5.4, 0.4, 6), (8.9, 0.25, 9)))
    s += norm(fft_filter(rng.standard_normal(n), lo=2000)) * np.exp(-x * 60) * 0.5
    put(sfx, at, s, g)
def thwack(at, g=0.7):  # arrow: short whistle then thud
    n = int(0.18 * SR); x = np.arange(n) / SR
    put(sfx, at - 0.18, np.sin(2 * np.pi * (2600 - 1500 * x / 0.18) * x) * (x / 0.18) ** 2 * 0.3, g)
    n = int(0.25 * SR); x = np.arange(n) / SR
    put(sfx, at, (np.sin(2 * np.pi * 120 * x) * np.exp(-x * 25) + norm(fft_filter(rng.standard_normal(n), lo=500, hi=4000)) * np.exp(-x * 50) * 0.6), g)
def grind(a, b, g=0.4):  # stone on stone
    n = int((b - a) * SR); x = np.arange(n) / SR
    nz = fft_filter(rng.standard_normal(n), lo=80, hi=900) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * x) ** 2)
    put(sfx, a, norm(nz) * np.sin(np.linspace(0, np.pi, n)) ** 0.5, g)
def fire(a, b, g=0.35):
    n = int((b - a) * SR)
    nz = fft_filter(rng.standard_normal(n), lo=200, hi=3000) * (1 + 2 * (rng.random(n) > 0.9995))
    put(sfx, a, norm(nz) * np.sin(np.linspace(0, np.pi, n)), g)

CUTS = [0.8, 2.01, 5.22, 8.2, 11.45, 16.63, 20.39, 23.17, 27.35, 29.36, 33.59, 37.51, 41.51, 46.22, 50.02, 52.72, 56.65, 59.91, 61.28]
for i, at in enumerate(CUTS): whoosh(V(at), L=0.3 if i % 2 else 0.22, g=0.7 if i % 2 else 0.5)
YEARS = [(3.06, 3.82), (19.38, 19.38), (26.25, 26.25), (28.29, 28.29), (36.38, 36.38), (45.05, 45.05)]
for i, (lab, a) in enumerate(YEARS):
    impact(V(a + 0.28), 1.0 if i in (0, 5) else 0.75)
    for j in range(10): click(V(a - 0.04 + j * 0.032), 0.22, 2200)
    whoosh(V(lab), L=0.35, g=0.55, up=True)
riser(V(1.6), V(3.82 + 0.28), 0.35)
impact(V(0.8), 0.5)
clang(V(10.88), 0.9, 380)   # IRON
for at in (12.65, 13.55, 14.25): thwack(V(at), 0.9)
clang(V(24.35), 0.6, 520)   # Khan struck out
fire(V(27.6), V(28.3), 0.55); impact(V(27.85), 0.5)  # Delhi burns
for j in range(6): put(sfx, V(29.4 + j * 0.3), TAIKO, 0.5)  # Ankara war drums
clang(V(29.5), 0.5, 610); clang(V(29.62), 0.4, 700)  # swords
impact(V(41.0), 0.5)  # dies on the way
impact(V(43.41), 0.8)  # slab
grind(V(47.0), V(48.3), 0.6)  # tomb opens
riser(V(48.6), DROP, 0.5)
impact(DROP, 1.3)  # 22 June 1941
impact(V(58.65), 0.7)  # rebuilt
for at in (17.63, 18.69, 21.79, 25.01, 33.69, 37.71, 44.51, 54.22, 55.78):
    n = int(0.12 * SR); x = np.arange(n) / SR
    put(sfx, V(at), np.sin(2 * np.pi * (300 * x + 600 * x * x * 10)) * np.exp(-x * 35), 0.35)  # chip pops
clang(V(61.28), 0.7, 330)  # IRON BY NAME
impact(END_HIT, 1.2); clang(END_HIT, 0.8, 300)  # IRON BY WILL

# ---------- music bus ----------
sec = lambda pts: env(pts)
music_core = norm(bass) * 0.75 * pump + norm(stabs) * 0.32 * pump + norm(pad) * sec([(0, 0.5), (T0, 0.3), (BRK[0], 0.3), (BRK[0] + 0.3, 0.6), (DROP - 0.05, 0.6), (DROP, 0.3), (STOP, 0.3), (STOP + 0.3, 0.55), (DUR - 1.5, 0.5), (DUR, 0)]) * (0.4 + 0.6 * pump) \
    + norm(arp) * 0.3 * pump + norm(kick) * 0.95 + norm(clap) * 0.45 + norm(hats) * 0.18
music_core *= sec([(0, 0.0), (0.25, 1), (DUR, 1)])
music = reverb(music_core, secs=2.2, wet=0.25)
# a tail after the stop: long reverb on the final hit lives in sfx
sfx = reverb(sfx, secs=1.2, wet=0.15)

# ---------- narration ----------
tmp = ROOT / 'public/temur/_v.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(ROOT / 'public/temur/voice_edit.wav'), '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,equalizer=f=3500:t=q:w=1:g=2', str(tmp)], check=True)
with wave.open(str(tmp)) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
tmp.unlink()
voice = np.zeros(N); i0 = int(OFF * SR); voice[i0: i0 + len(v)] = v[: N - i0]

rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2))
vr = rms(voice)
win = int(0.2 * SR)
act = np.convolve(np.abs(voice), np.ones(win) / win, mode='same') > 0.008
duck = np.convolve(np.where(act, 0.30, 0.55), np.ones(int(0.25 * SR)) / int(0.25 * SR), mode='same')
mixL = voice + music / rms(music) * vr * duck + norm(sfx) * 0.33
# light stereo: hats/arp/stabs slightly wider via Haas on the music bus
d = int(0.012 * SR)
wide = (norm(stabs) * 0.32 + norm(arp) * 0.3 + norm(hats) * 0.3) * pump / rms(music) * vr * duck * 0.35
L = mixL + wide; R = mixL + np.concatenate([np.zeros(d), wide[:-d]]) - wide * 0.0
R = R - np.concatenate([np.zeros(0), wide]) * 0
st = np.stack([L, R], 1)
raw = ROOT / 'public/temur/_mix.wav'
with wave.open(str(raw), 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st / np.abs(st).max() * 0.9, -1, 1) * 32767).astype(np.int16).tobytes())
# two-pass loudnorm: -14 LUFS / -1.0 dBTP (Shorts/Reels/TikTok)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(raw), '-af', 'loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
m = json.loads(re.findall(r'\{[^{}]*\}', r.stderr)[-1])
af = f"loudnorm=I=-14:TP=-1.0:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af', af, '-ar', str(SR), '-ac', '2', str(ROOT / 'public/temur/mix.wav')], check=True)
raw.unlink(); print('ok', m['input_i'])
