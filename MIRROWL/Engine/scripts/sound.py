"""MIRROWL sound: original, synthesized (no samples, no licences needed).

    .venv/bin/python -I Engine/scripts/sound.py library                 # Audio/sfx/*.wav incl. sting.wav
    .venv/bin/python -I Engine/scripts/sound.py project Projects/<slug>  # audio/music.wav + audio/sfx.wav

Project mode reads timeline.json + storyboard.json:
  music.wav  dark ambient bed, different per video (key, progression, pulse chosen from the slug),
             ducked -12 dB under narration (envelope follower on audio/narration.wav)
  sfx.wav    scene events: storyboard `sfx` list at each scene start ("shimmer@glasses" fires on that
             narrated word instead); mirror transitions get a whoosh. "drop@vanished": a telemetry
             carrier tone from the scene start that cuts dead on that word (loss of signal)
Final loudness (-14 LUFS / -1 dBTP) is applied after the render (Engine/scripts/render.mjs).
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
rng_global = np.random.default_rng(11)

# Must match STING_BEATS in Engine/src/components/LogoReveal.tsx
STING = {'halvesIn': 0.35, 'close': 1.25, 'owlSweep': 1.35, 'settle': 1.35, 'word': 1.8, 'wordSweep': 2.55, 'tagline': 2.8, 'dur': 4.5}


# ---------- primitives ----------
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def db(x):
    return 10 ** (x / 20)


def fft_filter(x, lo=None, hi=None, slope=2):
    """Zero-phase band filter in the frequency domain (smooth Butterworth-like magnitude)."""
    n = len(x)
    X = np.fft.rfft(x, n=n)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if hi:
        g *= 1 / np.sqrt(1 + (f / hi) ** (2 * slope))
    if lo:
        g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * slope))
    return np.fft.irfft(X * g, n=n)


def reverb(stereo, seconds=2.8, mix=0.3, damp=5000, seed=3):
    """Convolution with a synthetic decaying-noise impulse (decorrelated L/R)."""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    env = np.exp(-np.arange(n) / SR * (6.9 / seconds))
    out = np.zeros((stereo.shape[0] + n, 2))
    for ch in range(2):
        ir = fft_filter(r.standard_normal(n) * env, lo=120, hi=damp)
        ir /= np.sqrt((ir ** 2).sum()) + 1e-9
        size = 1 << int(np.ceil(np.log2(stereo.shape[0] + n)))
        wet = np.fft.irfft(np.fft.rfft(stereo[:, ch], size) * np.fft.rfft(ir, size), size)[: stereo.shape[0] + n]
        out[:, ch] = wet * mix
    out[: stereo.shape[0]] += stereo * (1 - mix * 0.5)
    return out


def place(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


def pan(mono, p):
    """p -1 (left) .. 1 (right), constant power; p may be an array."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([mono * np.cos(a), mono * np.sin(a)], axis=1)


def norm_peak(x, peak_db=-3):
    m = np.abs(x).max() or 1
    return x / m * db(peak_db)


# ---------- sound design ----------
def hit_low(dur=2.2):
    t = t_axis(dur)
    f = 38 + 55 * np.exp(-t * 9)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    click = fft_filter(rng_global.standard_normal(len(t)), lo=60, hi=900) * np.exp(-t * 40) * 0.5
    x = fft_filter(body + click, lo=28)
    return pan(np.tanh(x * 1.6) * 0.8, 0)


def whoosh(dur=0.9, direction=1):
    t = t_axis(dur)
    p = t / dur
    noise = rng_global.standard_normal(len(t))
    bands = [fft_filter(noise, lo=c * 0.6, hi=c * 1.6) for c in (300, 800, 2000, 4200)]
    w = np.clip(p * 3, 0, 3)
    sig = sum(b * np.clip(1 - np.abs(w - k), 0, 1) for k, b in enumerate(bands))
    env = np.sin(np.pi * np.clip(p, 0, 1)) ** 1.6 * (0.4 + 0.6 * p)
    return pan(sig * env * 0.9, np.linspace(-0.7 * direction, 0.7 * direction, len(t)))


def converge(dur=0.9):
    """Two whooshes from the sides meeting in the centre: the mirror closing."""
    t = t_axis(dur)
    p = t / dur
    out = np.zeros((len(t), 2))
    for side in (-1, 1):
        dark = fft_filter(rng_global.standard_normal(len(t)), lo=200, hi=900)
        air = fft_filter(rng_global.standard_normal(len(t)), lo=1500, hi=6000)
        n = dark * (1 - p) + air * p  # brightens as the halves close in
        out += pan(n * (p ** 2.2) * 0.8, side * (1 - p))
    return out


def shimmer(dur=2.4, base=587.33):
    t = t_axis(dur)
    ratios = [1, 1.25, 1.5, 2, 2.5, 3]
    sig = np.zeros(len(t))
    for k, r in enumerate(ratios):
        vib = 1 + 0.003 * np.sin(2 * np.pi * (4.5 + k * 0.3) * t)
        sig += np.sin(2 * np.pi * base * r * vib * t + k) * (0.6 ** k)
    env = (1 - np.exp(-t * 40)) * np.exp(-t * 2.0)
    return reverb(pan(sig * env * 0.35, 0.0), seconds=3.0, mix=0.55)[: len(t) + int(1.5 * SR)]


def riser(dur=2.5):
    t = t_axis(dur)
    p = t / dur
    n = rng_global.standard_normal(len(t))
    lo = fft_filter(n, lo=200, hi=1500)
    hi = fft_filter(n, lo=1500, hi=9000)
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (2 * p)) / SR) * 0.25
    sig = lo * (1 - p) + hi * p + tone
    return pan(sig * p ** 2.5 * 0.8, 0)


def carrier(dur):
    """Telemetry carrier: a soft tone with a slow data ripple. No fade-out: the cut is the effect."""
    t = t_axis(dur)
    ripple = 0.55 + 0.45 * np.sin(2 * np.pi * 3.2 * t) ** 2
    tone = np.sin(2 * np.pi * 740 * t) * ripple + 0.25 * np.sin(2 * np.pi * 1480 * t)
    hiss = fft_filter(rng_global.standard_normal(len(t)), lo=2000, hi=8000) * 0.08
    x = (tone * 0.25 + hiss) * np.clip(t / 0.25, 0, 1)
    r = int(0.004 * SR)  # 4 ms, only so the cut does not click
    x[-r:] *= np.linspace(1, 0, r)
    return pan(x, 0)


def sting():
    dur = STING['dur']  # exactly the sting/end-card length; the tail fades inside it
    out = np.zeros((int(dur * SR), 2))
    t = t_axis(dur)
    # drone: D2 + A2, swells into the close, decays after
    sw = np.clip(t / STING['close'], 0, 1) ** 2 * np.exp(-np.maximum(0, t - STING['close']) * 0.9)
    drone = (np.sin(2 * np.pi * 73.42 * t) + 0.6 * np.sin(2 * np.pi * 110 * t) + 0.3 * np.sin(2 * np.pi * 146.83 * t)) * sw * 0.18
    out += pan(fft_filter(drone, hi=600), 0)
    place(out, converge(STING['close'] - STING['halvesIn']), STING['halvesIn'])
    place(out, hit_low(), STING['close'])
    place(out, shimmer(base=587.33) * 0.8, STING['owlSweep'])
    place(out, shimmer(base=880.0) * 0.5, STING['wordSweep'])
    out = reverb(out, seconds=2.6, mix=0.22)[: len(out)]
    fade = np.clip((dur - t) / 0.9, 0, 1)[:, None] ** 1.5
    return norm_peak(out * fade, -1.5)


# ---------- music ----------
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
# progressions as semitone offsets of chord roots from the tonic (minor key), with chord quality
PROGRESSIONS = [
    [(0, 'm'), (8, 'M'), (3, 'M'), (10, 'M')],   # i  VI  III VII
    [(0, 'm'), (5, 'm'), (8, 'M'), (7, 'm')],    # i  iv  VI  v
    [(0, 'm'), (8, 'M'), (5, 'm'), (7, 'sus')],  # i  VI  iv  Vsus
    [(0, 'm'), (3, 'M'), (8, 'M'), (5, 'm')],    # i  III VI  iv
]


def midi_hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def chord_notes(root_midi, q):
    iv = {'m': [0, 3, 7, 12], 'M': [0, 4, 7, 12], 'sus': [0, 5, 7, 12]}[q]
    return [root_midi + i for i in iv]


def pad_voice(freq, t, detune=0.004, harmonics=10):
    sig = np.zeros(len(t))
    for d in (-detune, 0, detune):
        for h in range(1, harmonics + 1):
            sig += np.sin(2 * np.pi * freq * (1 + d) * h * t + h * 0.7) / h
    return sig / 3


def music_bed(duration, slug):
    h = int(hashlib.sha1(slug.encode()).hexdigest(), 16)
    key = ['D', 'E', 'F#', 'A', 'C', 'G'][h % 6]
    prog = PROGRESSIONS[(h >> 4) % len(PROGRESSIONS)]
    bar = [7.5, 8.0, 9.0][(h >> 8) % 3]
    pulse = bool((h >> 12) & 1)
    rng = np.random.default_rng(h % (2 ** 32))
    tonic = 36 + NOTE[key]  # C2..B2
    n = int((duration + 3) * SR)
    t = np.arange(n) / SR
    pad = np.zeros(n)
    k = 0
    while k * bar < duration + 3:
        root, q = prog[k % len(prog)]
        seg0 = int(k * bar * SR)
        seg1 = min(n, int(((k + 1) * bar + 2.0) * SR))  # 2 s overlap for smooth changes
        tt = t[seg0:seg1] - k * bar
        env = np.clip(tt / 2.5, 0, 1) * np.clip((bar + 2.0 - tt) / 2.5, 0, 1)
        chord = sum(pad_voice(midi_hz(m + 12), tt) * (0.8 if j else 1.0) for j, m in enumerate(chord_notes(tonic + root, q)))
        chord += np.sin(2 * np.pi * midi_hz(tonic + root) * tt) * 1.2  # sub root
        pad[seg0:seg1] += chord * env
        k += 1
    pad = fft_filter(pad, lo=35, hi=1400)
    mono = pad / (np.abs(pad).max() + 1e-9) * 0.5
    # slow filter breathing: blend in a brighter copy
    bright = fft_filter(pad, lo=400, hi=3200)
    breath = 0.5 + 0.5 * np.sin(2 * np.pi * t / (bar * 2))
    mono += bright / (np.abs(bright).max() + 1e-9) * 0.12 * breath
    stereo = np.stack([mono, np.roll(mono, int(0.011 * SR))], axis=1)
    # sparse plucks from the minor pentatonic, one octave up
    penta = [0, 3, 5, 7, 10, 12, 15]
    tp = 2.0
    while tp < duration:
        m = tonic + 24 + penta[rng.integers(len(penta))]
        d = 3.0
        tt = t_axis(d)
        pl = (np.sin(2 * np.pi * midi_hz(m) * tt) + 0.3 * np.sin(2 * np.pi * midi_hz(m) * 2 * tt)) * np.exp(-tt * 1.8) * (1 - np.exp(-tt * 300))
        place(stereo, pan(pl * 0.16, rng.uniform(-0.5, 0.5)), tp)
        tp += bar / 2 * rng.choice([1, 1, 2, 3])
    if pulse:
        beat = 60 / 64  # heartbeat
        tb = 1.0
        while tb < duration:
            tt = t_axis(0.5)
            thump = np.sin(2 * np.pi * (45 + 30 * np.exp(-tt * 25)) * tt) * np.exp(-tt * 9) * 0.22
            place(stereo, pan(thump, 0), tb)
            place(stereo, pan(thump * 0.6, 0), tb + 0.28)
            tb += beat * 2
    stereo = reverb(stereo, seconds=3.5, mix=0.35, seed=h % 97)[:n]
    meta = {'key': f'{key} minor', 'progression': [f'{r}{q}' for r, q in prog], 'bar_s': bar, 'pulse': pulse}
    return stereo, meta


def duck(music, narration_path, depth_db=-12):
    if not narration_path.exists():
        return music
    v, sr = sf.read(narration_path, dtype='float32', always_2d=True)
    v = v.mean(1)
    if sr != SR:
        v = np.interp(np.linspace(0, len(v), int(len(v) * SR / sr), endpoint=False), np.arange(len(v)), v)
    hop = int(0.02 * SR)
    frames = len(v) // hop
    rms = np.sqrt(np.mean(v[: frames * hop].reshape(frames, hop) ** 2, axis=1) + 1e-12)
    active = (20 * np.log10(rms + 1e-9) > -38).astype(float)
    g = np.ones(frames)
    level = 0.0
    for i, a in enumerate(active):  # attack 80 ms, release 450 ms
        coef = 0.02 / 0.08 if a > level else 0.02 / 0.45
        level += (a - level) * min(1, coef)
        g[i] = 1 + (db(depth_db) - 1) * level
    gain = np.repeat(g, hop)
    gain = np.concatenate([gain, np.full(max(0, len(music) - len(gain)), gain[-1] if len(gain) else 1)])[: len(music)]
    return music * gain[:, None]


# ---------- entry points ----------
def write(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(path, x.astype(np.float32), SR, subtype='PCM_24')
    print('wrote', path.relative_to(ROOT), f'{len(x) / SR:.2f}s')


def library():
    d = ROOT / 'Audio/sfx'
    write(d / 'sting.wav', sting())
    write(d / 'hit_low.wav', norm_peak(reverb(hit_low(), 2.0, 0.2)))
    write(d / 'whoosh.wav', norm_peak(whoosh()))
    write(d / 'shimmer.wav', norm_peak(shimmer()))
    write(d / 'riser.wav', norm_peak(riser()))


def project(proj):
    proj = Path(proj).resolve()
    sb = json.loads((proj / 'storyboard.json').read_text())
    tl = json.loads((proj / 'timeline.json').read_text())
    dur = tl['duration']
    music, meta = music_bed(dur, sb['slug'])
    music = duck(music, proj / 'audio/narration.wav')
    fade = np.clip((dur + 0.5 - np.arange(len(music)) / SR) / 2.0, 0, 1)[:, None]  # out under the end card
    write(proj / 'audio/music.wav', norm_peak(music * fade, -10))
    sfx = np.zeros((int((dur + 3) * SR), 2))
    times = {s['id']: s for s in tl['scenes']}
    for sc in sb['scenes']:
        t0 = times[sc['id']]['t0']
        ev = list(sc.get('sfx', []))
        if sc.get('transition') == 'mirror' and 'whoosh' not in ev:
            ev.append('whoosh')
        for e in ev:
            # "name@word": fire on that narrated word instead of at the scene start
            e, _, cue = e.partition('@')
            t0 = times[sc['id']]['t0']
            if cue:
                key = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
                hit_w = next((w for w in times[sc['id']].get('words', []) if key(w['w']).startswith(key(cue))), None)
                if hit_w:
                    t0 = hit_w['t0']
            if e == 'drop':
                # the carrier plays from the scene start and cuts dead on the cue word
                start = times[sc['id']]['t0']
                place(sfx, carrier(max(0.3, t0 - start)) * 0.55, start)
            elif e == 'hit':
                place(sfx, hit_low() * 0.7, t0)
            elif e == 'whoosh':
                w = whoosh(0.8)
                place(sfx, w * 0.5, max(0, t0 - 0.45))
            elif e == 'shimmer':
                place(sfx, shimmer() * 0.5, t0)
            elif e == 'riser':
                r = riser()
                place(sfx, r * 0.5, max(0, t0 - len(r) / SR))
    write(proj / 'audio/sfx.wav', sfx * db(-6))
    (proj / 'audio/music.json').write_text(json.dumps(meta, indent=1))
    print('music:', meta)


if __name__ == '__main__':
    if sys.argv[1] == 'library':
        library()
    elif sys.argv[1] == 'project':
        project(sys.argv[2])
    else:
        raise SystemExit(__doc__)
