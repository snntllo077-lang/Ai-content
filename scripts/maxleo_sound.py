"""Synthesise music + SFX for the Max & Leo episodes from out/ml/events.json.

No samples: every sound is generated with numpy and placed on the exact second the
picture uses. Writes public/maxleo/<id>-music.wav and <id>-sfx.wav (48 kHz stereo)
(the composition plays whatever exists there).
"""
import json
import os
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
rng = np.random.default_rng(13)


def tt(d):
    return np.arange(int(max(0.0, d) * SR)) / SR


def noise(d):
    return rng.standard_normal(int(max(0.0, d) * SR)).astype(np.float32)


def band(x, lo, hi):
    if len(x) < 16:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x)).astype(np.float32)


def env(n, a=0.005, d=0.2, curve=1.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4) * curve)
    return e.astype(np.float32)


def sine_sweep(d, f0, f1, shape=1.0):
    t = tt(d)
    k = (t / max(d, 1e-6)) ** shape
    f = f0 * (f1 / f0) ** k
    return np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32)


# ---------------------------------------------------------------- effects (mono)
def fx_pop():
    d = 0.14
    return sine_sweep(d, 300, 1100, 0.6) * env(int(d * SR), 0.002, 0.04) * 0.9


def fx_bass():
    d = 1.2
    t = tt(d)
    x = np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110 * t) + 0.25 * np.sin(2 * np.pi * 82.4 * t)
    return (np.tanh(1.8 * x) * env(len(t), 0.01, 0.45)).astype(np.float32) * 0.9


def fx_whoosh(d=0.45):
    n = noise(d)
    x = band(n, 500, 4000) * np.sin(np.linspace(0, np.pi, len(n))) ** 2
    return x * 0.5


def fx_thud():
    d = 0.35
    return (sine_sweep(d, 140, 45) * env(int(d * SR), 0.002, 0.09) + band(noise(d), 60, 400) * env(int(d * SR), 0.001, 0.03) * 0.6) * 1.0


def fx_boing():
    d = 0.6
    t = tt(d)
    f = 220 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    return np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32) * env(len(t), 0.003, 0.25) * 0.7


def fx_gulp():
    d = 0.3
    return sine_sweep(d, 500, 160, 0.5) * env(int(d * SR), 0.01, 0.1) * 0.6


def fx_ding():
    d = 1.2
    t = tt(d)
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1568, 1), (3136, 0.4), (4704, 0.2), (2349, 0.3)])
    return (x * env(len(t), 0.002, 0.35)).astype(np.float32) * 0.35


def fx_crash():
    d = 1.3
    n = noise(d)
    body = band(n, 80, 1800) * env(len(n), 0.002, 0.25)
    hi = band(noise(d), 3000, 12000) * env(len(n), 0.001, 0.4) * 0.4
    boom = sine_sweep(d, 90, 35) * env(len(n), 0.002, 0.2)
    # wood clatter: a few short knocks
    clat = np.zeros_like(n)
    for k in range(7):
        o = int((0.08 + k * 0.09 + rng.random() * 0.05) * SR)
        kn = sine_sweep(0.06, 900 + rng.random() * 700, 300) * env(int(0.06 * SR), 0.001, 0.015)
        clat[o : o + len(kn)] += kn[: len(clat) - o] * 0.5
    return np.tanh(1.5 * (body + hi + boom + clat)).astype(np.float32) * 0.95


def cluck_one(f=620, d=0.12):
    t = tt(d)
    fm = f * (1 + 0.5 * np.exp(-t * 30))
    x = np.sign(np.sin(2 * np.pi * np.cumsum(fm) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(fm * 2) / SR) * 0.3
    return band(x.astype(np.float32), 300, 3500) * env(len(t), 0.004, 0.04)


def fx_cluck():
    out = np.zeros(int(0.5 * SR), np.float32)
    for i, (o, f) in enumerate([(0.0, 640), (0.13, 700), (0.24, 900)]):
        c = cluck_one(f, 0.11 if i < 2 else 0.2)
        s = int(o * SR)
        out[s : s + len(c)] += c
    return out * 0.8


def fx_cluckPanic():
    out = np.zeros(int(1.2 * SR), np.float32)
    for k in range(9):
        c = cluck_one(700 + rng.random() * 500, 0.08 + rng.random() * 0.06)
        s = int((k * 0.12 + rng.random() * 0.05) * SR)
        out[s : s + len(c)] += c * (0.5 + rng.random() * 0.5)
    return out * 0.7


def engine(d, rate=11, pitch=70):
    t = tt(d)
    puff = (np.sin(2 * np.pi * rate * t) > 0.2).astype(np.float32)
    x = band(noise(d), 60, 900) * (0.3 + puff) + 0.4 * np.sign(np.sin(2 * np.pi * pitch * t))
    x = band(x.astype(np.float32), 40, 1500)
    fade = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.08)
    return (x * fade * 0.35).astype(np.float32)


def fx_engineStart():
    d = 1.2
    t = tt(d)
    e = engine(d, 6, 55)
    cough = np.zeros_like(e)
    for o in (0.0, 0.25):
        s = int(o * SR)
        c = band(noise(0.15), 80, 600) * env(int(0.15 * SR), 0.003, 0.05)
        cough[s : s + len(c)] += c * 1.4
    return (e * np.minimum(1, t / 0.5) + cough).astype(np.float32)


def fx_rumble(d=1.0):
    n = band(noise(d), 25, 160) * env(int(d * SR), 0.05, 0.5) * 2.0
    return n.astype(np.float32)


def fx_chalk(d=1.6):
    out = np.zeros(int(d * SR), np.float32)
    for k in range(int(d / 0.09)):
        s = int(k * 0.09 * SR)
        c = band(noise(0.05), 2000, 7000) * env(int(0.05 * SR), 0.002, 0.015) * 0.5
        out[s : s + len(c)] += c
    return out


def fx_splash():
    d = 1.4
    n = noise(d)
    x = band(n, 300, 6000) * env(len(n), 0.003, 0.35) + sine_sweep(d, 120, 40) * env(len(n), 0.002, 0.12)
    for k in range(10):
        s = int((0.2 + rng.random() * 0.8) * SR)
        b = sine_sweep(0.05, 600 + rng.random() * 900, 1800) * env(int(0.05 * SR), 0.002, 0.02) * 0.3
        x[s : s + len(b)] += b[: len(x) - s]
    return x.astype(np.float32) * 0.9


def fx_page():
    d = 0.35
    n = band(noise(d), 1500, 9000)
    return n * np.sin(np.linspace(0, np.pi, len(n))) ** 3 * 0.45


def fx_clank():
    d = 0.7
    t = tt(d)
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(523, 1), (1350, 0.6), (2210, 0.5), (3570, 0.3)])
    return (x * env(len(t), 0.001, 0.12)).astype(np.float32) * 0.4 + band(noise(d), 2000, 8000) * env(len(t), 0.001, 0.01) * 0.6


def fx_wind(d):
    n = noise(d)
    slow = 0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * tt(d))
    x = band(n, 200, 1400) * slow * np.minimum(1, tt(d) / 0.3) * np.minimum(1, (d - tt(d)) / 0.2)
    return x.astype(np.float32) * 0.35


def fx_sob():
    out = np.zeros(int(1.4 * SR), np.float32)
    for k, f in enumerate([520, 480, 560, 440]):
        s = int(k * 0.3 * SR)
        d = 0.22
        t = tt(d)
        v = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 7 * t))) / SR) * env(len(t), 0.02, 0.08)
        out[s : s + len(t)] += band(np.sign(v) * np.abs(v) ** 0.6, 200, 3000) * 0.25
    return out


def fx_creak():
    d = 0.9
    t = tt(d)
    pulses = (np.sin(2 * np.pi * (35 + 20 * t) * t) > 0.95).astype(np.float32)
    return band(pulses * noise(d) + pulses, 300, 2500) * env(len(t), 0.05, 0.6) * 0.7


def fx_knock():
    d = 0.18
    return (sine_sweep(d, 260, 140) * env(int(d * SR), 0.001, 0.03) + band(noise(d), 800, 4000) * env(int(d * SR), 0.001, 0.006) * 0.6) * 1.2


def fx_rip():
    d = 0.5
    n = noise(d)
    crackle = (rng.random(len(n)) > 0.92).astype(np.float32)
    return band(n * (0.4 + crackle), 1000, 9000) * env(len(n), 0.005, 0.25) * 0.8


def fx_yawn():
    d = 1.1
    t = tt(d)
    f = 260 + 120 * np.sin(np.pi * t / d)
    v = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * band(noise(d), 300, 2000)
    return (band(v.astype(np.float32), 150, 2500) * np.sin(np.pi * t / d) ** 1.5 * 0.35).astype(np.float32)


def fx_snore(d):
    t = tt(d)
    breath = np.clip(np.sin(2 * np.pi * 0.55 * t), 0, 1) ** 2
    buzz = np.sign(np.sin(2 * np.pi * 70 * t)) * 0.5 + band(noise(d), 80, 800)
    return (band(buzz.astype(np.float32), 50, 900) * breath * 0.3).astype(np.float32)


def fx_tape():
    d = 1.4
    n = noise(d)
    crackle = (rng.random(len(n)) > 0.85).astype(np.float32)
    x = band(n * 0.4 + crackle * 0.6, 1500, 8000) * np.minimum(1, tt(d) / 0.05) * np.minimum(1, (d - tt(d)) / 0.1)
    return x * 0.45


def fx_stretch():
    d = 1.6
    t = tt(d)
    f = 120 + 90 * t + 10 * np.sin(2 * np.pi * 6 * t)
    v = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5
    return band(v.astype(np.float32), 100, 2000) * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.2) * 0.3


def fx_gavel():
    d = 0.5
    return (sine_sweep(d, 420, 180) * env(int(d * SR), 0.001, 0.05) + band(noise(d), 500, 5000) * env(int(d * SR), 0.001, 0.01) + sine_sweep(d, 90, 50) * env(int(d * SR), 0.001, 0.1)) * 0.9


def fx_tick():
    d = 0.05
    return (np.sin(2 * np.pi * 2400 * tt(d)) * env(int(d * SR), 0.0005, 0.008)).astype(np.float32) * 0.6


SAMPLE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'maxleo-sfx')
_cache = {}


def smp(name, gain=1.0, rate=1.0):
    """Kenney CC0 sample, decoded to mono float32 at SR (rate<1 = lower/slower)."""
    key = (name, rate)
    if key not in _cache:
        import subprocess
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SAMPLE_DIR, name + '.ogg'), '-ac', '1',
                              '-ar', str(int(SR / rate)), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).copy()
        _cache[key] = x / (np.abs(x).max() + 1e-9)
    return _cache[key] * gain


def mix(*parts):
    """parts: (signal, offset_seconds)."""
    n = max(int(o * SR) + len(x) for x, o in parts)
    out = np.zeros(n, np.float32)
    for x, o in parts:
        s = int(o * SR)
        out[s : s + len(x)] += x
    return out


def k_crash():
    return mix((smp('impactWood_heavy_000', 0.9), 0), (smp('impactPlank_medium_001', 0.6), 0.06),
               (smp('impactMetal_heavy_002', 0.45), 0.12), (fx_crash() * 0.35, 0))


def k_thud():
    return mix((smp('impactSoft_heavy_000', 0.8), 0), (smp('impactPunch_heavy_000', 0.5, 0.85), 0))


def k_clank():
    return smp('impactMetal_medium_001', 0.75)


def k_knock():
    g = smp('impactGlass_light_001', 0.7)
    return mix((g, 0), (g * 0.85, 0.16))


def k_gavel():
    return mix((smp('impactWood_heavy_003', 0.95), 0), (fx_thud() * 0.3, 0))


def k_page():
    return smp('bookFlip1', 0.6)


def k_creak():
    return smp('creak1', 0.6)


def k_rip():
    return mix((smp('cloth1', 0.7, 0.8), 0), (fx_rip() * 0.5, 0))


def k_tick():
    return smp('tick_001', 0.55)


ONE_SHOT = {
    'pop': fx_pop, 'bass': fx_bass, 'whoosh': fx_whoosh, 'thud': fx_thud, 'thump': fx_thud, 'boing': fx_boing, 'gulp': fx_gulp,
    'ding': fx_ding, 'crash': fx_crash, 'cluck': fx_cluck, 'cluckPanic': fx_cluckPanic, 'engineStart': fx_engineStart,
    'splash': fx_splash, 'page': fx_page, 'clank': fx_clank, 'sob': fx_sob, 'creak': fx_creak, 'knock': fx_knock,
    'rip': fx_rip, 'rumble': fx_rumble, 'yawn': fx_yawn, 'tape': fx_tape, 'stretch': fx_stretch, 'gavel': fx_gavel, 'chalk': fx_chalk,
}
ONE_SHOT.update({'crash': k_crash, 'thud': k_thud, 'thump': k_thud, 'clank': k_clank, 'knock': k_knock, 'gavel': k_gavel,
                 'page': k_page, 'creak': k_creak, 'rip': k_rip})


# ---------------------------------------------------------------- music
NOTE = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def pluck(f, d, bright=1.0):
    t = tt(d)
    x = np.zeros_like(t)
    for h, a in [(1, 1.0), (2, 0.5 * bright), (3, 0.25 * bright), (4, 0.12 * bright)]:
        x += a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (5 + h * 3))
    return (x * np.minimum(1, t / 0.003)).astype(np.float32)


def mallet(f, d):
    t = tt(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18)
    return (x * np.minimum(1, t / 0.002)).astype(np.float32)


def pad(freqs, d):
    t = tt(d)
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.4, 0.4):
            x += np.sin(2 * np.pi * (f + det) * t)
    x /= max(1, len(freqs) * 2)
    return (x * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)).astype(np.float32)


STYLES = {
    # bpm, chord roots (midi), chord quality per bar, instrument
    'bouncy': dict(bpm=118, prog=[(60, 'M'), (67, 'M'), (69, 'm'), (65, 'M')], inst='pluck'),
    'march': dict(bpm=104, prog=[(62, 'M'), (67, 'M'), (64, 'm'), (69, 'M')], inst='pluck'),
    'quirky': dict(bpm=112, prog=[(57, 'm'), (53, 'M'), (55, 'M'), (52, 'M')], inst='mallet'),
}


def chord(root, q):
    return [root, root + (4 if q == 'M' else 3), root + 7]


def make_music(style, total, stop_at=None, soft_at=None):
    st = STYLES[style]
    beat = 60 / st['bpm']
    n = int((total + 2) * SR)
    L = np.zeros(n, np.float32)
    R = np.zeros(n, np.float32)
    end = stop_at if stop_at is not None else total
    t = 0.0
    bar = 0
    pattern = [0, 2, 1, 2, 0, 2, 1, 2]  # arpeggio indices on 8ths
    while t < end:
        root, q = st['prog'][bar % 4]
        ch = chord(root, q)
        for i in range(8):
            ts = t + i * beat / 2
            if ts >= end:
                break
            s = int(ts * SR)
            # bass on 1 and 3
            if i in (0, 4):
                b = pluck(NOTE(root - 24 if i == 0 else root - 17), beat * 1.6, 0.4) * 0.55
                L[s : s + len(b)] += b[: n - s]
                R[s : s + len(b)] += b[: n - s]
            # skip some 8ths for bounce
            if style == 'quirky' and i in (3, 7):
                continue
            f = NOTE(ch[pattern[i]] + (12 if i in (2, 6) else 0))
            tone = (mallet(f, beat * 1.2) if st['inst'] == 'mallet' else pluck(f, beat * 1.2)) * (0.28 if i % 2 else 0.36)
            pan = 0.35 if i % 2 else -0.35
            L[s : s + len(tone)] += tone[: n - s] * (1 - pan)
            R[s : s + len(tone)] += tone[: n - s] * (1 + pan)
            # shaker on off-beats
            if i % 2 == 1:
                sh = band(noise(0.06), 5000, 12000) * env(int(0.06 * SR), 0.002, 0.015) * 0.08
                L[s : s + len(sh)] += sh[: n - s]
                R[s : s + len(sh)] += sh[: n - s]
        t += beat * 4
        bar += 1
    if stop_at is not None:
        # quick tape-stop fade over 0.25 s
        s = int(stop_at * SR)
        fade = np.ones(n, np.float32)
        k = int(0.25 * SR)
        fade[s : s + k] = np.linspace(1, 0, k)
        fade[s + k :] = 0
        L *= fade
        R *= fade
    if soft_at is not None:
        d = total - soft_at + 1
        s = int(soft_at * SR)
        for j, (root, q) in enumerate([(62, 'M'), (67, 'M'), (69, 'M')]):
            seg = d / 3
            p = pad([NOTE(m) for m in chord(root, q)] + [NOTE(root - 12)], seg + 0.8) * 0.35
            o = s + int(j * seg * SR)
            L[o : o + len(p)] += p[: n - o]
            R[o : o + len(p)] += p[: n - o]
        for k in range(int(d / 0.6)):
            o = s + int(k * 0.6 * SR)
            f = NOTE([74, 78, 81, 79, 76, 74][k % 6])
            tone = mallet(f, 1.2) * 0.12
            L[o : o + len(tone)] += tone[: n - o]
            R[o : o + len(tone)] += tone[: n - o]
    # fade out at the very end
    e = int(total * SR)
    L[e:] = 0
    R[e:] = 0
    fo = int(0.6 * SR)
    L[e - fo : e] *= np.linspace(1, 0, fo)
    R[e - fo : e] *= np.linspace(1, 0, fo)
    return np.stack([L, R])


def write(path, x, total):
    n = int(round(total * SR))
    x = x[:, :n]
    peak = np.max(np.abs(x)) + 1e-9
    if peak > 0.89:
        x = x * (0.89 / peak)
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def assemble_voice(ep, total):
    """Place each shot's line at its start → public/maxleo/voice/<id>.wav. Returns True if any."""
    import soundfile as sf

    d = os.path.join(ROOT, 'public/maxleo/voice/shots')
    if not os.path.isdir(d):
        return False
    n = int((total + 3) * SR)
    out = np.zeros(n, np.float32)
    got = False
    for v in ep.get('voice', []):
        f = os.path.join(d, f"{v['shot']}.wav")
        if not os.path.exists(f):
            continue
        x, sr = sf.read(f, dtype='float32')
        if sr != SR:
            x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x).astype(np.float32)
        s = int(v['t'] * SR)
        out[s : s + len(x)] += x[: n - s]
        got = True
    if got:
        # gentle compression + level to about -16 dBFS RMS while speaking
        rms = np.sqrt(np.mean(out[np.abs(out) > 0.01] ** 2)) + 1e-9
        out = np.tanh(out * (0.16 / rms) * 1.2) / 1.2
        write(os.path.join(ROOT, f"public/maxleo/voice/{ep['id']}.wav"), np.stack([out, out]), total)
    return got


def main():
    eps = json.load(open(os.path.join(ROOT, 'out/ml/events.json')))
    os.makedirs(os.path.join(ROOT, 'public/maxleo'), exist_ok=True)
    for ep in eps:
        total = ep['total']
        n = int((total + 3) * SR)
        sfx = np.zeros((2, n), np.float32)
        stop_at = next((e['t'] for e in ep['events'] if e['k'] == 'musicStop'), None)
        soft_at = next((e['t'] for e in ep['events'] if e['k'] == 'musicSoft'), None)
        for e in ep['events']:
            k, t0, vol, until = e['k'], e['t'], e['vol'], e['until']
            if k in ('musicStop', 'musicSoft'):
                continue
            if k == 'engine':
                x = engine(until - t0)
            elif k == 'wind':
                x = fx_wind(until - t0)
            elif k == 'snore':
                x = fx_snore(until - t0)
            elif k == 'tick':
                x = np.zeros(int((until - t0) * SR), np.float32)
                for j in range(int((until - t0) / 0.5)):
                    tk = k_tick() * (1.0 if j % 2 == 0 else 0.6)
                    s = int(j * 0.5 * SR)
                    x[s : s + len(tk)] += tk[: len(x) - s]
            else:
                x = ONE_SHOT[k]()
            s = int(t0 * SR)
            x = x[: n - s] * vol
            pan = {'cluck': 0.2, 'knock': 0.15, 'page': -0.1}.get(k, 0.0)
            sfx[0, s : s + len(x)] += x * (1 - pan)
            sfx[1, s : s + len(x)] += x * (1 + pan)
        music = make_music(ep['music'], total, stop_at, soft_at)
        voiced = assemble_voice(ep, total)
        mgain = 0.32 if voiced else 0.55
        write(os.path.join(ROOT, f"public/maxleo/{ep['id']}-sfx.wav"), sfx * 0.8, total)
        write(os.path.join(ROOT, f"public/maxleo/{ep['id']}-music.wav"), music[:, : n] * mgain, total)
        print(ep['id'], f'{total:.2f}s', 'music stop' if stop_at else '', 'soft' if soft_at else '')


if __name__ == '__main__':
    main()
