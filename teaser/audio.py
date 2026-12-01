"""Teaser ovozi: out/timeline.json (dialog) + js/cues.js hodisalari -> out/mix.wav (48 kHz, -14 LUFS)."""
import json, os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "out")
SR = 48000
TL = json.load(open(os.path.join(OUT, "timeline.json")))
EV = TL["events"]
N = int((TL["total"] + 1.5) * SR)
rng = np.random.default_rng(15)
sfx, mus, vox, send = (np.zeros((2, N), np.float32) for _ in range(4))


def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def dec(n, tau): return np.exp(-np.arange(n) / SR / tau).astype(np.float32)


def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] *= 0.0
    return np.fft.irfft(X, len(x)).astype(np.float32)


def sine(f, d):
    t = T(d)
    ph = 2 * np.pi * (np.cumsum(f(t)) / SR if callable(f) else f * t)
    return np.sin(ph).astype(np.float32)


def norm(x, p=1.0):
    m = np.abs(x).max(); return x * p / m if m > 0 else x


def fade(x, a=0.005, b=0.05):
    i, j = min(len(x), int(a * SR)), min(len(x), int(b * SR))
    if i: x[:i] *= np.linspace(0, 1, i)
    if j: x[-j:] *= np.linspace(1, 0, j)
    return x


def put(bus, t, x, g=1.0, pan=0.0, rev=0.0):
    i = int(t * SR); x = x[: max(0, N - i)]
    l, r = np.sqrt(0.5 * (1 - pan)) * 1.414, np.sqrt(0.5 * (1 + pan)) * 1.414
    bus[0, i:i + len(x)] += x * g * l; bus[1, i:i + len(x)] += x * g * r
    if rev: send[0, i:i + len(x)] += x * g * rev * l; send[1, i:i + len(x)] += x * g * rev * r


def sweep(d, f0, f1, steps=20):
    n = int(d * SR); src = noise(d); out = np.zeros(n, np.float32); e = np.linspace(0, n, steps + 1).astype(int)
    for k in range(steps):
        a, b = e[k], e[k + 1]; fc = f0 * (f1 / f0) ** ((k + 0.5) / steps)
        seg = band(src[max(0, a - 600):min(n, b + 600)], fc * 0.6, fc * 1.5)[a - max(0, a - 600):][: b - a]
        out[a:b] = seg
    return out


def whoosh(d, f0=500, f1=4000):
    x = sweep(d, f0, f1); env = np.sin(np.pi * np.linspace(0, 1, len(x))) ** 2
    return fade(norm(x * env.astype(np.float32)))


def boom(d=2.0, f0=70, f1=35, tau=0.6):
    n = int(d * SR)
    x = sine(lambda t: f1 + (f0 - f1) * np.exp(-t * 8), d) * dec(n, tau) + band(noise(d), 40, 300) * dec(n, 0.15) * 0.8 + band(noise(d), 2000, 9000) * dec(n, 0.02) * 0.4
    return fade(norm(x), 0.001, 0.3)


def blip(f0, f1, d=0.09):
    x = sine(lambda t: f0 + (f1 - f0) * t / d, d) * np.hanning(int(d * SR)).astype(np.float32)
    return x


def chime(base, n=4, sp=0.05, d=1.6):
    out = np.zeros(int((d + n * sp) * SR), np.float32)
    for k in range(n):
        f = base * (1, 1.25, 1.5, 2, 2.5, 3)[k % 6]
        x = (sine(f, d) * 0.6 + sine(f * 2.76, d) * 0.2) * dec(int(d * SR), 0.5)
        i = int(k * sp * SR); out[i:i + len(x)] += x
    return fade(norm(out), 0.002, 0.2)


def servo(d):
    t = T(d); f = 380 + 120 * np.sin(2 * np.pi * 3 * t)
    x = np.sign(sine(lambda tt: 380 + 120 * np.sin(2 * np.pi * 3 * tt), d)) * 0.3 + sine(f * 2, d) * 0.2
    x = band(x.astype(np.float32), 300, 3500) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 2.1 * t))).astype(np.float32)
    return fade(norm(x), 0.03, 0.1)


def thunk(small=False):
    d = 0.4; n = int(d * SR)
    x = sine(lambda t: 90 * (1 + 0.8 * np.exp(-t * 40)), d) * dec(n, 0.08) + band(noise(d), 1500, 7000) * dec(n, 0.01) * 0.5
    x += (sine(1800, d) * 0.3 + sine(2650, d) * 0.2) * dec(n, 0.06)  # metall jarang
    return norm(x) * (0.6 if small else 1.0)


def riser(d, f0=200, f1=6000):
    x = sweep(d, f0, f1) + sine(lambda t: 110 * 2 ** (2.5 * t / d), d) * 0.3
    return fade(norm(x * np.linspace(0, 1, len(x)).astype(np.float32) ** 2), 0.05, 0.01)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def pluck(m, d=0.5, b=1.0):
    f = hz(m); n = int(d * SR)
    x = (sine(f, d) + sine(2 * f, d) * 0.4 * b + sine(3 * f, d) * 0.15 * b) * dec(n, 0.18)
    x[:96] *= np.linspace(0, 1, 96); return x


def pad(ms, d, att=0.4):
    n = int(d * SR); t = T(d); x = np.zeros(n, np.float32)
    for m in ms:
        for dt in (-0.004, 0, 0.004):
            x += (2 * ((hz(m) * (1 + dt) * t) % 1) - 1).astype(np.float32)
    x = band(x, 80, 1800) / (len(ms) * 3)
    e = np.clip(t / att, 0, 1) * np.clip((d - t) / 0.6, 0, 1)
    return (x * e).astype(np.float32)


def kick():
    d = 0.35; n = int(d * SR)
    return (sine(lambda t: 50 + 90 * np.exp(-t * 35), d) * dec(n, 0.09)).astype(np.float32)


def hat():
    d = 0.06; return band(noise(d), 7000, 15000) * dec(int(d * SR), 0.012)


# ------------------------------------------------ hodisalar
for e in EV:
    t, ty = e["t"], e["type"]
    if ty == "drone":
        d = e["dur"] + 0.5
        put(mus, t, fade(pad([38, 45, 50], d, 1.0), 0.5, 0.5), 0.5, rev=0.3)
        put(sfx, t, fade(band(noise(d), 60, 400) * 0.15, 0.5, 0.5), 0.6)
    elif ty == "power_on":
        put(sfx, t, fade(sine(lambda tt: 60 + 900 * tt ** 2, 0.45) * np.linspace(0, 1, int(0.45 * SR)).astype(np.float32), 0.01, 0.05), 0.25)
        put(sfx, t + 0.3, fade(band(noise(0.25), 3000, 12000) * dec(int(0.25 * SR), 0.05)), 0.2)
    elif ty == "eyes_on":
        put(sfx, t, blip(600, 1200, 0.08), 0.35, 0.1, rev=0.3); put(sfx, t + 0.1, blip(900, 1800, 0.08), 0.35, -0.1, rev=0.3)
        put(sfx, t + 0.05, chime(1568, 3, 0.04, 1.0), 0.12, rev=0.5)
    elif ty == "blink":
        put(sfx, t, blip(1400, 900, 0.05), 0.18)
    elif ty == "whoosh":
        put(sfx, t, whoosh(e["dur"], 400, 3500), 0.4)
    elif ty == "hop":
        put(sfx, t, servo(0.25), 0.18 if e.get("small") else 0.28, 0.3)
        put(sfx, t, whoosh(0.4, 800, 2500), 0.15 if e.get("small") else 0.25, 0.3)
    elif ty == "land":
        put(sfx, t, thunk(bool(e.get("small"))), 0.45, 0.3, rev=0.2)
    elif ty == "servo":
        put(sfx, t, servo(e["dur"]), 0.12, 0.3)
    elif ty == "pop":
        put(sfx, t, blip(500, 1500, 0.07), 0.3, 0.3); put(sfx, t + 0.05, chime(2093, 3, 0.03, 0.8), 0.1, 0.3, rev=0.4)
    elif ty == "holo_on":
        put(sfx, t, fade(band(noise(0.6), 2000, 9000) * dec(int(0.6 * SR), 0.2)), 0.18, -0.3, rev=0.4)
        put(sfx, t, blip(300, 1200, 0.25), 0.25, -0.3, rev=0.4)
    elif ty == "holo_build":
        d = e["dur"]
        for i in range(int(d / 0.11)):
            put(sfx, t + i * 0.11, blip(800 + i * 60, 1000 + i * 60, 0.05), 0.07, 0.2, rev=0.5)
        put(sfx, t, riser(d, 400, 5000), 0.12, 0.2)
    elif ty == "stars":
        put(sfx, t, chime(1319, 5, 0.04, 1.4), 0.2, 0.5, rev=0.5)
    elif ty == "portal":
        d = e["dur"]
        put(sfx, t, boom(1.5, 60, 40, 0.5), 0.5, rev=0.4)
        put(sfx, t, riser(d, 150, 8000), 0.5, rev=0.3)
        t2 = T(d + 0.3)
        sw = band(noise(d + 0.3), 100, 1500) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.2 * t2)).astype(np.float32)
        put(sfx, t, fade(norm(sw) * np.linspace(0.2, 1, len(sw)).astype(np.float32), 0.3, 0.1), 0.25, rev=0.3)
    elif ty == "flash":
        put(sfx, t, boom(2.2, 60, 38, 0.7), 0.42, rev=0.5)
    elif ty == "title":
        put(sfx, t, chime(587, 5, 0.03, 2.5), 0.25, rev=0.7)
        put(mus, t, fade(pad([50, 57, 62, 66, 69], 1.6, 0.05), 0.01, 0.6), 0.35, rev=0.5)
    elif ty == "music":
        # 120 BPM yengil elektron: pluck arpedjio + kick/hat + pad
        d, beat = e["dur"], 0.5
        prog = [[57, 61, 64, 69], [54, 57, 61, 66], [50, 54, 57, 62], [52, 56, 59, 64]]  # A F#m D E
        for b in range(int(d / beat)):
            tt = t + b * beat; ch = prog[(b // 4) % 4]
            if b % 4 == 0: put(mus, tt, fade(pad([c - 12 for c in ch[:3]], beat * 4, 0.3)), 0.35, rev=0.3)
            put(mus, tt, kick(), 0.5 if b % 2 == 0 else 0.0)
            put(mus, tt + beat / 2, hat(), 0.12, 0.3)
            for s in range(2):
                put(mus, tt + s * beat / 2, pluck(ch[(b * 2 + s) % 4] + 12, 0.4), 0.1, (-0.3 if s else 0.3), rev=0.3)

# ------------------------------------------------ dialog
for L in TL["lines"]:
    if not L.get("vo"): continue
    w = wave.open(os.path.join(OUT, "voice", L["vo"] + ".wav"))
    x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    x = band(x, 90, 12000)
    put(vox, L["t0"], x, 1.0, 0.15 if L["who"] == "leo" else -0.1, rev=0.08)

# ducking
hop = 480; nb = N // hop
act = (np.abs(vox[0, : nb * hop]).reshape(nb, hop).max(1) > 0.01).astype(np.float32)
dk = np.zeros(nb, np.float32)
for k in range(nb):
    p = dk[k - 1] if k else 0.0; dk[k] = p + (act[k] - p) * (0.35 if act[k] > p else 0.03)
dk = np.pad(np.repeat(dk, hop), (0, N - nb * hop))
g = lambda db: 1 - dk * (1 - 10 ** (db / 20))

# reverb
L_ = int(1.8 * SR); nfft = 1 << int(np.ceil(np.log2(N + L_)))
wet = np.zeros_like(send)
for c in range(2):
    ir = band(noise(1.8), 150, 7000) * dec(L_, 0.4); ir /= np.sqrt((ir ** 2).sum())
    wet[c] = np.fft.irfft(np.fft.rfft(send[c], nfft) * np.fft.rfft(ir, nfft), nfft)[:N] * 0.6

mix = sfx * g(-3) + mus * 0.85 * g(-10) + wet * g(-4) + vox * 1.3
end = int(TL["total"] * SR)
fo = int(0.4 * SR); mix[:, end - fo:end] *= np.linspace(1, 0, fo); mix = mix[:, :end]
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
mix = np.tanh(mix / np.abs(mix).max() * 1.5) * 0.9

raw = os.path.join(OUT, "mix_raw.wav")
with wave.open(raw, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T, -1, 1) * 32767).astype("<i2").tobytes())
I, TP = -14.0, -1.0
p = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", f"loudnorm=I={I}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
j = p.stderr[p.stderr.rfind("{"):]; m = json.loads(j[: j.find("}") + 1])
af = f"loudnorm=I={I}:TP={TP}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", af, "-ar", "48000", os.path.join(OUT, "mix.wav")], check=True)
os.remove(raw)
print("mix.wav:", round(end / SR, 2), "s")
