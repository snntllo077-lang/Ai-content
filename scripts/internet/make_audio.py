"""Beat + sound design for "How the Internet was born", mixed under the edited narration.
Same engine as the phone short: 124 BPM (Am F C G), downbeat locked to the 1969 slam, breakdown under "LO",
snare build into 2005, arpeggio drop, stop + final hit on the closing question. SFX pinned to the edit's cues.
Usage: python3 scripts/internet/make_audio.py  (needs public/internet/voice_edit.wav, ffmpeg)"""
import json, re, subprocess, wave, numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SR, DUR, OFF = 44100, 68.2, 0.3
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

BEAT = 60 / 124
T0 = V(5.83 + 0.28)  # first downbeat = 1969 slam impact
DROP = V(57.0 + 0.28)  # 2005 impact
STOP = V(63.69)
END_HIT = V(63.8)

kick = np.zeros(N); clap = np.zeros(N); hats = np.zeros(N)
pump = np.ones(N)
# intro hats (filtered later), from bar -2
k0 = -int(np.floor(T0 / BEAT))
for k in range(k0, int((DUR - T0) / BEAT) + 1):
    tb = T0 + k * BEAT
    if tb < 0 or tb >= DUR: continue
    intro = tb < T0 - 1e-6
    quote_break = V(19.87) <= tb < V(21.86)  # breakdown under "LO"
    build = DROP - 4 * BEAT <= tb < DROP
    stop = tb >= STOP
    if stop: continue
    if not intro and not quote_break and not build:
        put(kick, tb, KICK)
        i = int(tb * SR); L = int(0.3 * SR)
        pump[i: i + L] = np.minimum(pump[i: i + L], 1 - 0.65 * np.exp(-np.arange(min(L, N - i)) / SR / 0.07))
        if k % 2 == 1: put(clap, tb, CLAP, 0.8)
    if tb >= T0 - 8 * BEAT:  # off-beat open hats + 16th closed hats
        put(hats, tb + BEAT / 2, OHAT, 0.55)
        for s in (0, 1, 3): put(hats, tb + s * BEAT / 4, HAT, 0.35 if s else 0.5)
# snare build into 2007
for j in range(16):
    tb = DROP - 4 * BEAT + j * BEAT / 4
    put(clap, tb, CLAP, 0.25 + 0.75 * j / 15)
for j in range(8):
    tb = DROP - BEAT + j * BEAT / 8
    put(clap, tb, CLAP, 0.9)
hats_intro_lp = env([(0, 1), (T0 - 0.01, 1), (T0, 0), (DUR, 0)])
hats = fft_filter(hats * hats_intro_lp, hi=2500) + hats * (1 - hats_intro_lp)

# ---------- harmony ----------
PROG = [57, 53, 48, 55]  # A F C G (roots, octave 3)
QUAL = {57: [0, 3, 7], 53: [0, 4, 7], 48: [0, 4, 7], 55: [0, 4, 7]}
def tone(f, L, harm=8, bright=1.0):
    x = np.arange(L) / SR
    return sum(np.sin(2 * np.pi * f * k * x + k) / k ** (1.6 / bright) for k in range(1, harm + 1))

bass = np.zeros(N); stabs = np.zeros(N); arp = np.zeros(N); pad = np.zeros(N)
bar = 4 * BEAT
for b in range(-3, int((DUR - T0) / bar) + 2):
    tb = T0 + b * bar
    root = PROG[b % 4]
    if tb + bar < 0 or tb > STOP + 0.01: continue
    # pad (whole bar), always on: carries the intro and the end
    L = int(bar * SR) + int(0.3 * SR)
    for iv in QUAL[root]:
        for d in (-0.08, 0.08):
            s = tone(hz(root + iv + 12 + d), L, harm=6) * np.sin(np.linspace(0, np.pi, L)) ** 0.5
            put(pad, tb, s, 0.25)
    if tb < T0 - 1e-6: continue
    # bass: off-beat 8ths, octave jumps
    for s8 in range(8):
        if s8 % 2 == 0 and s8 != 0: continue
        L = int(BEAT / 2 * SR * 0.9); x = np.arange(L) / SR
        f = hz(root - 24 + (12 if s8 in (3, 7) else 0))
        put(bass, tb + s8 * BEAT / 2, tone(f, L, harm=6) * np.exp(-x * 5) * np.minimum(1, x * 200), 1.0)
    # chord stabs on the "and"s
    for pos in (0.5, 1.5, 2.75, 3.5):
        L = int(0.22 * SR); x = np.arange(L) / SR
        for iv in QUAL[root] + [12]:
            put(stabs, tb + pos * BEAT, tone(hz(root + iv + 12), L, harm=10, bright=1.4) * np.exp(-x * 14), 0.5)
    # arpeggio only after the 2007 drop
    if tb >= DROP - 1e-6:
        notes = [root + 24 + i for i in QUAL[root] + [12, 7, 3 if root == 57 else 4]]
        for s16 in range(16):
            L = int(BEAT / 4 * SR); x = np.arange(L) / SR
            put(arp, tb + s16 * BEAT / 4, tone(hz(notes[s16 % len(notes)]), L, harm=5) * np.exp(-x * 18), 0.5)
# the drop lands mid-bar; start the arp right at DROP too
bass = fft_filter(bass, hi=900); stabs = fft_filter(stabs, lo=200, hi=5000); pad = fft_filter(pad, lo=150, hi=3000); arp = fft_filter(arp, lo=300, hi=7000)
# intro: everything low-passed
intro_mask = env([(0, 1), (T0 - 0.01, 1), (T0, 0), (DUR, 0)])
pad = fft_filter(pad * intro_mask, hi=700) + pad * (1 - intro_mask)

# ---------- SFX ----------
sfx = np.zeros(N)
def whoosh(at, L=0.32, g=1.0, up=False):
    n = int(L * SR); nz = fft_filter(rng.standard_normal(n), lo=400, hi=6000)
    e = np.linspace(0, 1, n) ** 2 if up else np.sin(np.linspace(0, np.pi, n)) ** 2
    put(sfx, at - L * 0.7, norm(nz) * e, g)
def impact(at, g=1.0):
    n = int(1.6 * SR); x = np.arange(n) / SR
    s = np.sin(2 * np.pi * (40 * x + 160 / 18 * (1 - np.exp(-x * 18)))) * np.exp(-x * 3.2)
    s += norm(fft_filter(rng.standard_normal(n), hi=4000)) * np.exp(-x * 14) * 0.6
    put(sfx, at, s, g)
def click(at, g=0.4, f=3000):
    n = int(0.012 * SR); x = np.arange(n) / SR
    put(sfx, at, norm(fft_filter(rng.standard_normal(n), lo=f * 0.5, hi=f * 2)) * np.exp(-x * 400), g)
def beep(at, f, L=0.09, g=0.35):
    n = int(L * SR); x = np.arange(n) / SR
    put(sfx, at, np.sign(np.sin(2 * np.pi * f * x)) * 0.5 * np.minimum(1, (L - x) * 200) * np.minimum(1, x * 400), g)
def riser(a, b, g=0.6):
    n = int((b - a) * SR); x = np.linspace(0, 1, n)
    nz = norm(rng.standard_normal(n)); f0 = np.cumsum(2 * np.pi * (300 + 2500 * x ** 2) / SR)
    put(sfx, a, (fft_filter(nz, lo=800, hi=5000) * 0.6 + np.sin(f0) * 0.4) * x ** 2.5, g)
def ring_bell(a, b, g=0.35):  # two-tone electro-mechanical ringer, 20 Hz striker
    n = int((b - a) * SR); x = np.arange(n) / SR
    s = (np.sin(2 * np.pi * 1180 * x) + 0.7 * np.sin(2 * np.pi * 1420 * x) + 0.3 * np.sin(2 * np.pi * 2650 * x)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 20 * x)))
    cad = ((x % 1.2) < 0.8).astype(float)  # ring 0.8 s, pause
    put(sfx, a, s * cad * np.minimum(1, (b - a - x) * 10), g)

CUTS = [(2.24, 'w'), (3.62, 'p'), (7.08, 'w'), (12.39, 'p'), (16.25, 'w'), (19.87, 'p'), (23.02, 'w'), (25.82, 'p'), (30.23, 'w'), (32.83, 'p'),
        (37.86, 'w'), (40.43, 'p'), (43.55, 'w'), (46.73, 'w'), (50.42, 'p'), (55.06, 'w'), (57.96, 'w'), (61.37, 'p'), (63.69, 'p')]
for at, k in CUTS: whoosh(V(at), L=0.3 if k == 'w' else 0.18, g=0.8 if k == 'w' else 0.45)
YEARS = [(4.73, 5.83), (21.86, 21.86), (29.04, 29.04), (35.79, 36.69), (42.53, 42.53), (49.32, 49.32), (54.01, 54.01), (57.0, 57.0)]
for i, (lab, a) in enumerate(YEARS):
    impact(V(a + 0.28), 1.0 if i in (0, 7) else 0.75)
    for j in range(10): click(V(a - 0.04 + j * 0.032), 0.25, 2500)  # odometer roll
    if i != 7: whoosh(V(lab), L=0.35, g=0.6, up=True)
riser(V(2.3), V(3.82), 0.35)
riser(V(55.5), DROP, 0.45)
def crunch(at, L=0.5, g=0.8):  # digital crash: bit-crushed, sample-held noise + low thud
    n = int(L * SR); x = np.arange(n) / SR
    hold = np.repeat(rng.standard_normal(n // 60 + 1), 60)[:n]
    s = np.round(hold * 3) / 3 * np.exp(-x * 5) + np.sign(np.sin(2 * np.pi * 70 * x)) * np.exp(-x * 9) * 0.6
    put(sfx, at, s, g)
crunch(V(3.82), 0.6, 0.9); crunch(V(15.42), 0.7, 1.0)
impact(V(3.82), 0.8); impact(V(15.42), 0.8)
for at in (13.51, 14.41): click(V(at), 0.9, 900); beep(V(at + 0.02), 880, 0.07, 0.25)  # L, O arrive
for j in range(20): click(V(47.2 + j * 0.035) + rng.uniform(0, 0.01), 0.3, 1800)  # url typing
for j in range(27): click(V(55.5 + j * 1.3 / 27) + rng.uniform(0, 0.01), 0.3, 1800)  # search typing
for k in range(4): beep(V(16.3 + k * 0.3), 1200 + 300 * k, 0.05, 0.12)  # ARPANET links
whoosh(V(25.0), L=0.6, g=0.7)  # email flies
impact(V(28.32), 0.6)  # @
impact(V(38.76), 0.6); click(V(38.76), 1.0, 600)  # switch flip
impact(V(51.72), 0.55)  # FREE stamp
for at in (52.53, 53.53): impact(V(at), 0.3)  # strike-throughs
n = int(0.6 * SR); x = np.arange(n) / SR
put(sfx, V(41.43), np.sign(np.sin(2 * np.pi * (520 + 180 * x) * x)) * np.exp(-x * 2) * 0.25)  # party horn
for at in (9.18, 18.43, 24.52, 38.76, 46.83, 48.83, 56.46, 45.75, 46.05, 46.35):
    n = int(0.1 * SR); x = np.arange(n) / SR
    put(sfx, V(at), np.sin(2 * np.pi * (400 * x + 900 * x * x * 10)) * np.exp(-x * 40), 0.4)  # pop
beep(V(58.6), 660, 0.06, 0.2)  # play
impact(END_HIT, 1.1)
impact(STOP, 0.5)

# ---------- music bus ----------
sec = lambda pts: env(pts)
music_core = norm(bass) * 0.75 * pump + norm(stabs) * 0.32 * pump + norm(pad) * sec([(0, 0.5), (T0, 0.28), (STOP, 0.28), (STOP + 0.3, 0.55), (DUR - 1.5, 0.5), (DUR, 0)]) * (0.4 + 0.6 * pump) \
    + norm(arp) * 0.3 * pump + norm(kick) * 0.95 + norm(clap) * 0.45 + norm(hats) * 0.3
music_core *= sec([(0, 0.0), (0.25, 1), (DUR, 1)])
music = reverb(music_core, secs=1.4, wet=0.18)
# a tail after the stop: long reverb on the final hit lives in sfx
sfx = reverb(sfx, secs=1.2, wet=0.15)

# ---------- narration ----------
tmp = ROOT / 'public/internet/_v.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(ROOT / 'public/internet/voice_edit.wav'), '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,equalizer=f=3500:t=q:w=1:g=2', str(tmp)], check=True)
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
raw = ROOT / 'public/internet/_mix.wav'
with wave.open(str(raw), 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st / np.abs(st).max() * 0.9, -1, 1) * 32767).astype(np.int16).tobytes())
# two-pass loudnorm: -14 LUFS / -1.0 dBTP (Shorts/Reels/TikTok)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(raw), '-af', 'loudnorm=I=-14:TP=-1.0:LRA=9:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
m = json.loads(re.findall(r'\{[^{}]*\}', r.stderr)[-1])
af = f"loudnorm=I=-14:TP=-1.0:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af', af, '-ar', str(SR), '-ac', '2', str(ROOT / 'public/internet/mix.wav')], check=True)
raw.unlink(); print('ok', m['input_i'])
