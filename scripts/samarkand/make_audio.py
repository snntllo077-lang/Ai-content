"""Score + SFX for the Samarkand documentary, mixed under the narration.
Drone in D (phrygian-dominant colour), plucked dutar-like lines (Karplus-Strong), frame-drum (doira)
pattern; darker drums for the Mongol chapter, a lift for Timur, sparse bells under Ulugh Beg's stars.
Usage: python3 scripts/samarkand/make_audio.py  (needs public/samarkand/voice.wav, ffmpeg)"""
import subprocess, wave, numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SR, DUR, OFF = 44100, 147.0, 1.0
HOLD_AT, HOLD = 12.6, 2.5  # 2.5 s of silence after "This is Samarkand." (title hold)
warp = lambda x: x if x < HOLD_AT else x + HOLD  # narration time -> video time (minus OFF)
N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = np.ones_like(f)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X * m, len(x))

def reverb(x, secs=3.0, wet=0.35):
    L = int(SR * secs)
    ir = fft_filter(rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 6.9 / secs), hi=6000)
    n = len(x) + L
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return (1 - wet) * x / (np.abs(x).max() + 1e-9) + wet * y / (np.abs(y).max() + 1e-9)

def env_points(pts):  # [(time, value)] piecewise-linear, voice time
    xs = [warp(p[0]) + OFF for p in pts]; ys = [p[1] for p in pts]
    return np.interp(t, xs, ys)

# chapter intensities (voice time)
pluck_amt = env_points([(-1, 0.0), (5, 0.5), (12.6, 0.8), (50, 0.8), (51, 0.0), (60, 0.0), (63, 1.0), (86, 1.0), (87, 0.2), (98, 0.2), (99, 0.8), (108, 0.8), (109, 0.4), (125, 0.4), (126, 0.8), (143, 0.6)])
drum_amt = env_points([(-1, 0), (11.5, 0), (12.6, 0.6), (26, 0.6), (37, 0.4), (50, 0.4), (50.9, 1.0), (59.5, 1.0), (60, 0), (75, 0), (75.6, 0.8), (86, 0.8), (86.5, 0), (99, 0), (99.5, 0.5), (108, 0.5), (108.6, 0.2), (125, 0.2), (126, 0.6), (138, 0.6), (141, 0)])
dark = env_points([(50, 0), (51, 1), (59.5, 1), (60.5, 0)])

# drone: D2 + A2 + D3, slow beating
D = 50
drone = sum(np.sin(2 * np.pi * hz(m + d) * t + rng.uniform(0, 6)) for m in (D - 12, D - 5, D) for d in (-0.06, 0.06))
drone *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t) ** 2
drone = fft_filter(drone, lo=40, hi=900)
drone *= env_points([(-1, 0), (1, 1), (141, 1), (142.6, 0)])

# dutar-like plucks (Karplus-Strong), scale D Eb F# G A Bb C
scale = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]
def ks(freq, dur=1.4):
    L = int(dur * SR); p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p); out = np.empty(L)
    for i in range(L):
        out[i] = buf[i % p]
        buf[i % p] = 0.497 * (buf[i % p] + buf[(i + 1) % p])
    return out
cache = {}
plucks = np.zeros(N)
bpm = 92; beat = 60 / bpm
phrase = [0, 4, 5, 7, 5, 4, 1, 0, 7, 8, 7, 5, 4, 5, 4, 1]
step = beat / 2
i = 0; tt = 0.5
while tt < DUR - 1.5:
    a = pluck_amt[int(tt * SR)]
    if a > 0.02 and (i % 2 == 0 or rng.random() < 0.55):
        deg = phrase[i % len(phrase)] if (i // 16) % 2 == 0 else phrase[(i * 3) % len(phrase)]
        m = D + 12 + deg + (12 if (i // 32) % 3 == 2 and i % 4 == 0 else 0)
        if m not in cache: cache[m] = ks(hz(m))
        s = cache[m]; idx = int(tt * SR); L = min(len(s), N - idx)
        plucks[idx: idx + L] += s[:L] * a * (1.0 if i % 4 == 0 else 0.6)
    i += 1; tt += step
plucks = fft_filter(plucks, lo=120, hi=5000)

# doira: dum (low) / tak (high slap) pattern, 8 steps
def dum(L=0.5):
    x = np.arange(int(L * SR)) / SR
    return np.sin(2 * np.pi * 70 * x * (1 + 0.8 * np.exp(-x * 30))) * np.exp(-x * 9)
def tak(L=0.25):
    x = np.arange(int(L * SR)) / SR
    return fft_filter(rng.standard_normal(len(x)), lo=1500, hi=7000) * np.exp(-x * 30) * 0.5
DUM, TAK, BIG = dum(), tak(), dum(1.2) * 1.6
pattern = ['D', '', 'T', 'T', 'D', 'T', '', 'T']
drums = np.zeros(N)
k = 0; tt = 0.5
while tt < DUR - 1:
    a = drum_amt[int(tt * SR)]
    s = pattern[k % 8]
    if a > 0.02 and s:
        smp = BIG if (s == 'D' and dark[int(tt * SR)] > 0.5) else (DUM if s == 'D' else TAK)
        idx = int(tt * SR); L = min(len(smp), N - idx)
        drums[idx: idx + L] += smp[:L] * a
    k += 1; tt += beat / 2

# bells under the stars
bells = np.zeros(N)
for j, at in enumerate(warp(a) for a in np.arange(86.8, 98, 0.75)):
    m = D + 24 + scale[(j * 3) % len(scale)]
    idx = int((at + OFF) * SR); L = int(2.5 * SR); x = np.arange(L) / SR
    bells[idx: idx + L] += np.sin(2 * np.pi * hz(m) * x) * np.exp(-x * 2.5) * 0.6

# SFX: whooshes on scene cuts, impact on the siege, crowd-less wind on the opening
sfx = np.zeros(N)
def whoosh(at, length=1.1, g=1.0):
    idx = int((warp(at) + OFF - length * 0.6) * SR); L = int(length * SR)
    nz = fft_filter(rng.standard_normal(L), lo=250, hi=3500)
    sfx[idx: idx + L] += nz / np.abs(nz).max() * np.sin(np.linspace(0, np.pi, L)) ** 3 * g
for c in (12.7, 50.8, 59.9, 86.5, 98.6, 108.6, 125.6): whoosh(c, g=0.7)
for at in (51.4, 55.0, 57.0):
    idx = int((warp(at) + OFF) * SR); L = int(2.0 * SR); x = np.arange(L) / SR
    sfx[idx: idx + L] += np.sin(2 * np.pi * 45 * x * (1 + np.exp(-x * 12))) * np.exp(-x * 2.5) * 1.2
wind = fft_filter(rng.standard_normal(N), lo=200, hi=1200) * env_points([(-1, 0), (0, 0.5), (11, 0.4), (12.6, 0)])
sfx += wind / np.abs(wind).max() * 0.25

# cinematic strings: detuned saw stacks, low-passed, chord per chapter, swelling into each cut
def saw(f, tt):
    return sum(np.sin(2 * np.pi * f * k * tt) / k for k in range(1, 7))
CH = [(-1, [38, 50, 53, 57]), (12.6, [38, 50, 53, 57]), (26.7, [34, 46, 50, 53]), (37.4, [36, 48, 52, 55]), (50.9, [37, 49, 52, 56]),
      (59.9, [41, 53, 57, 60]), (75.6, [38, 50, 54, 57]), (86.5, [34, 46, 50, 53]), (98.6, [41, 53, 57, 60]), (108.6, [43, 55, 58, 62]),
      (125.6, [38, 50, 53, 57]), (135.0, [38, 50, 54, 57])]
strings = np.zeros(N)
for j, (at, notes) in enumerate(CH):
    s0 = warp(at) + OFF; s1 = (warp(CH[j + 1][0]) + OFF) if j + 1 < len(CH) else DUR
    e = np.clip((t - s0) / 2.5, 0, 1) * np.clip((s1 + 2.0 - t) / 2.0, 0, 1)
    if not e.any(): continue
    sl = e > 0
    for m in notes:
        for d in (-0.07, 0.0, 0.07):
            strings[sl] += e[sl] * saw(hz(m + d), t[sl]) * 0.25
strings = fft_filter(strings, lo=50, hi=1400)
strings *= env_points([(-1, 0.4), (11, 0.8), (12.6, 1.0), (14, 0.6), (50, 0.6), (51, 0.9), (59.5, 0.9), (60, 0.5), (75.6, 0.8), (86, 0.8), (87, 0.6), (125.6, 0.7), (135, 1.0), (141, 1.0), (142.6, 0)])
# timpani-like booms on the title and chapter turns
booms = np.zeros(N)
for at, g in ((11.75, 1.0), (50.9, 0.8), (63.6, 0.7), (75.6, 0.6), (86.5, 0.5), (108.6, 0.5), (135.0, 1.0)):
    idx = int((warp(at) + OFF) * SR); L = int(3.0 * SR); x = np.arange(L) / SR
    booms[idx: idx + L] += (np.sin(2 * np.pi * 52 * x * (1 + 0.5 * np.exp(-x * 20))) * np.exp(-x * 1.6) + fft_filter(rng.standard_normal(L), hi=300) * 0.4 * np.exp(-x * 5)) * g
music = reverb(strings / np.abs(strings).max() * 0.75 + booms / np.abs(booms).max() * 0.7 + drone / np.abs(drone).max() * 0.4 + plucks / np.abs(plucks).max() * 0.42 + drums / np.abs(drums).max() * 0.35 + bells / np.abs(bells).max() * 0.35, secs=4.5, wet=0.42)
music *= env_points([(-1, 0), (0, 1), (141, 1), (142.6, 0)])

# narration
tmp = ROOT / 'public/samarkand/_v.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(ROOT / 'public/samarkand/voice.wav'), '-ac', '1', '-ar', str(SR), str(tmp)], check=True)
with wave.open(str(tmp)) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
tmp.unlink()
cut = int(HOLD_AT * SR)
v = np.concatenate([v[:cut], np.zeros(int(HOLD * SR)), v[cut:]])
voice = np.zeros(N); i0 = int(OFF * SR); voice[i0: i0 + len(v)] = v[: N - i0]

rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2))
vr = rms(voice)
win = int(0.35 * SR)
act = np.convolve(np.abs(voice), np.ones(win) / win, mode='same') > 0.01
duck = np.convolve(np.where(act, 0.15, 0.38), np.ones(int(0.5 * SR)) / int(0.5 * SR), mode='same')
mix = voice + music / rms(music) * vr * duck + sfx / np.abs(sfx).max() * 0.22
raw = ROOT / 'public/samarkand/_mix.wav'
with wave.open(str(raw), 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix / np.abs(mix).max() * 0.9, -1, 1) * 32767).astype(np.int16).tobytes())
# two-pass loudnorm to -16 LUFS / -1.5 dBTP (YouTube-friendly)
import json, re
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(raw), '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
m = json.loads(re.findall(r'\{[^{}]*\}', r.stderr)[-1])
af = f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af', af, '-ar', str(SR), '-ac', '2', str(ROOT / 'public/samarkand/mix.wav')], check=True)
raw.unlink(); print('ok')
