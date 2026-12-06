"""Ambient score + transition SFX for the Dreams short, then mix with the voice.
Usage: python3 scripts/dreams/make_audio.py  (needs public/dreams/voice.mp3, ffmpeg)"""
import json, subprocess, wave, numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SR, DUR, OFF = 44100, 45.0, 0.4
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def hz(m): return 440 * 2 ** ((m - 69) / 12)

def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    return np.fft.irfft(X * m, len(x))

def reverb(x, secs=3.5, wet=0.45):
    L = int(SR * secs)
    ir = rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 3.0 / secs * 2.3)
    ir = fft_filter(ir, hi=5000)
    n = len(x) + L
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    y /= np.max(np.abs(y)) + 1e-9
    return (1 - wet) * x / (np.max(np.abs(x)) + 1e-9) + wet * y

# --- pad: Fmaj7 – Am7 – Cmaj7 – G6, 5.6 s each, slow swells
chords = [[53, 57, 60, 64], [57, 60, 64, 67], [48, 55, 59, 64], [55, 59, 62, 64]]
seg = 5.6
pad = np.zeros(N)
for k in range(int(DUR / seg) + 1):
    notes = chords[k % 4]; s0 = k * seg
    env = np.clip((t - s0) / 1.8, 0, 1) * np.clip((s0 + seg + 1.5 - t) / 1.5, 0, 1)
    env = np.sin(env * np.pi / 2) ** 2
    for m in notes:
        for det in (-0.08, 0.0, 0.08):
            pad += env * np.sin(2 * np.pi * hz(m + det) * t + rng.uniform(0, 6.28)) * 0.5
    pad += env * np.sin(2 * np.pi * hz(notes[0] - 12) * t) * 0.8
pad = fft_filter(pad, lo=60, hi=1800)
pad *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t)

# --- bells: slow arpeggio
bells = np.zeros(N)
step = seg / 4
for i in range(int(DUR / step)):
    s0 = i * step + 0.2
    m = chords[int(s0 // seg) % 4][[0, 2, 1, 3][i % 4]] + 12
    idx = int(s0 * SR); L = min(int(SR * 2.5), N - idx)
    tt = np.arange(L) / SR
    tone = (np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.76 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 2.2)
    bells[idx: idx + L] += tone * (0.55 if i % 4 == 0 else 0.35)

music = reverb(pad / np.max(np.abs(pad)) + 0.5 * bells / np.max(np.abs(bells)), wet=0.5)
fade = np.clip(t / 1.0, 0, 1) * np.clip((DUR - t) / 2.0, 0, 1)
music *= fade

# --- SFX: soft whooshes on scene changes, ticks on the tips, low hit on "WHY?" / "OFF"
sfx = np.zeros(N)
def whoosh(at, length=0.9, gain=1.0):
    idx = int((at - length * 0.6) * SR); L = int(length * SR)
    if idx < 0: return
    nz = fft_filter(rng.standard_normal(L), lo=300, hi=4000)
    env = np.sin(np.linspace(0, np.pi, L)) ** 3
    sfx[idx: idx + L] += nz / np.max(np.abs(nz)) * env * gain
def hit(at, f=55, gain=1.0):
    idx = int(at * SR); L = int(1.2 * SR); tt = np.arange(L) / SR
    sfx[idx: idx + L] += np.sin(2 * np.pi * f * tt * (1 + 0.6 * np.exp(-tt * 18))) * np.exp(-tt * 4) * gain
def tick(at, f=1568, gain=0.5):
    idx = int(at * SR); L = int(0.6 * SR); tt = np.arange(L) / SR
    sfx[idx: idx + L] += (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt)) * np.exp(-tt * 9) * gain

for s in (7.3, 17.25, 27.65, 35.25, 41.6):
    whoosh(s + OFF, gain=0.8)
hit(6.4 + OFF, gain=1.0)
hit(13.6 + OFF, f=48, gain=0.8)
hit(26.2 + OFF, f=60, gain=0.6)
for s in (37.8, 38.85, 40.35):
    tick(s + OFF)
sfx = reverb(sfx, secs=1.5, wet=0.25)

# --- voice
tmp = ROOT / 'public/dreams/_voice.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(ROOT / 'public/dreams/voice.mp3'), '-ac', '1', '-ar', str(SR), str(tmp)], check=True)
with wave.open(str(tmp)) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
tmp.unlink()
voice = np.zeros(N); i0 = int(OFF * SR); voice[i0: i0 + len(v)] = v[: N - i0]

def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2))
vr = rms(voice)
# music sits ~20 dB under the voice, a bit higher when the voice is silent (end card)
env = np.convolve(np.abs(voice), np.ones(int(0.3 * SR)) / int(0.3 * SR), mode='same')
duck = np.where(env > 0.01, 0.1, 0.22)
duck = np.convolve(duck, np.ones(int(0.4 * SR)) / int(0.4 * SR), mode='same')
mix = voice + music / rms(music) * vr * duck + sfx / np.max(np.abs(sfx)) * 0.18
out = ROOT / 'public/dreams/mix_raw.wav'
with wave.open(str(out), 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix / np.max(np.abs(mix)) * 0.9, -1, 1) * 32767).astype(np.int16).tobytes())
# loudness: -14 LUFS, true peak -1.5 dBTP (Shorts/Reels/TikTok)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(out), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), '-ac', '2', str(ROOT / 'public/dreams/mix.wav')], check=True)
out.unlink()
print('ok')
