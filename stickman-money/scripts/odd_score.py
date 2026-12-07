"""ODD REASON shorts: music + SFX + mix, driven by script/odd/<vid>.json and src/generated/odd_<vid>.json.
Usage: python3 scripts/odd_score.py v01  -> public/odd/<vid>/mix.wav

JSON keys used:
  cuts:  [[line, word], ...]           shot starts (soft whoosh on each, except the first)
  tag:   [[line, word], [line, word]]  Why-tag appears / flips ("tick-ding")
  music: [{"at":[l,w], "kind":"pluck|tense|drums|warm|sad|groove|silence", "chords":[...], "bpm":96}, ...]
  sfx:   [{"at":[l,w], "dt":0.0, "fx":"name", "v":1.0, "d":1.0, "pan":0}, ...]
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import synth as s

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VID = sys.argv[1]
SC = json.load(open(os.path.join(ROOT, f"script/odd/{VID}.json")))
TL = json.load(open(os.path.join(ROOT, f"src/generated/odd_{VID}.json")))
DUR = TL["duration"]; s.init(DUR); SR = s.SR
Ln = TL["lines"]
rng = np.random.default_rng(11)


def at(a):
    l, w = a[0], a[1] if len(a) > 1 else 0
    ws = Ln[l]["words"]
    return ws[min(w, len(ws) - 1)]["t0"]


s.CH.update({
    "Cm": [48, 55, 60, 63], "Ab": [44, 56, 60, 63], "Eb": [51, 55, 58, 63], "Fm": [41, 56, 60, 65], "Bm": [47, 54, 59, 62],
    "Cmaj7": [48, 55, 59, 64], "Gmaj7": [43, 54, 59, 62], "Dsus": [50, 57, 62, 67], "Asus": [45, 57, 62, 64], "Bbm": [46, 58, 61, 65],
    "Em9": [40, 54, 59, 62], "Fsus2": [41, 55, 60, 65], "Db": [49, 56, 61, 65], "Gsus": [43, 55, 60, 62], "Esus": [40, 57, 59, 64],
    "B": [47, 54, 59, 63], "F#": [42, 54, 58, 61], "C#m": [49, 56, 61, 64], "Emaj7": [40, 56, 59, 63],
})

# ------------------------------------------------------------------ extra sound generators
tt, noise, lp, hp, bp, env = s.tt, s.noise, s.lp, s.hp, s.bp, s.env_adsr


def crackle(d, dens=0.0025):
    t = tt(d); c = (rng.random(len(t)) < dens).astype(np.float32) * rng.standard_normal(len(t)) * 3
    return (hp(c, 1500) * env(len(t), 0.1, 0.3)).astype(np.float32)


def fire(d):
    t = tt(d); roar = lp(noise(d), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t)) + 0.3 * bp(noise(d), 600, 2500)
    return (roar * env(len(t), 0.25, 0.5) * 0.6 + crackle(d, 0.004) * 0.6).astype(np.float32)


def ignite(d=0.9):
    t = tt(d); y = s.whoosh(d, 200, 2500, 0.7, rev=True) + lp(noise(d), 400) * np.clip(t / d * 3, 0, 1) * np.exp(-t * 1.5)
    return y.astype(np.float32)


def steam(d=1.2):
    t = tt(d); return (hp(noise(d), 3000) * np.exp(-t * 2.2) * env(len(t), 0.02, 0.3) * 0.6).astype(np.float32)


def wind(d):
    t = tt(d); y = bp(noise(d), 200, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t + 1)) ** 2
    return (y * env(len(t), 1.0, 1.0)).astype(np.float32)


def rumble(d):
    t = tt(d); y = lp(noise(d), 120) * 3 + 0.4 * lp(noise(d), 400)
    return (y * env(len(t), 0.3, 0.8)).astype(np.float32)


def crickets(d):
    t = tt(d); y = np.zeros(len(t), np.float32)
    for k, f in enumerate((4300, 4700)):
        gate = (np.sin(2 * np.pi * (2.2 + k * 0.4) * t) > 0.3) * (np.sin(2 * np.pi * 30 * t) > 0)
        y += np.sin(2 * np.pi * f * t) * gate * 0.3
    return (y * env(len(t), 1.0, 1.0)).astype(np.float32)


def boing(v=1.0):
    t = tt(0.35); f = 220 + 260 * np.exp(-t * 9) * np.cos(2 * np.pi * 14 * t) ** 2
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * 0.5 * v).astype(np.float32)


def scratch(v=1.0):
    t = tt(0.35); f = 900 * np.exp(-t * 6) + 150
    y = bp(noise(0.35), 400, 3000) * (np.sin(2 * np.pi * np.cumsum(f / 20) / SR) > 0)
    return (y * env(len(t), 0.01, 0.1) * 0.6 * v).astype(np.float32)


def water(d=0.8):
    t = tt(d); y = bp(noise(d), 300, 3500) * np.exp(-t * 3) + 0.3 * crackle(d, 0.003)
    return (y * env(len(t), 0.01, 0.2)).astype(np.float32)


def drip(v=1.0):
    t = tt(0.25); f = 700 + 900 * (t / 0.25)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 25) * 0.5 * v).astype(np.float32)


def hammer(v=1.0):
    k = s.knock(0.8 * v); c = s.clink(3200, 0.25, 0.25 * v); y = np.zeros(max(len(k), len(c)), np.float32)
    y[: len(k)] += k; y[: len(c)] += c
    return y


def shutter(v=1.0):
    a = s.tick(0.6 * v); b = s.tick(0.5 * v); y = np.zeros(int(0.12 * SR), np.float32)
    y[: len(a)] += a; y[int(0.07 * SR): int(0.07 * SR) + len(b)] += b
    return y


def chug(d):
    """machine / pump: rhythmic low chuffs"""
    y = np.zeros(int(d * SR), np.float32); tq = 0.0
    while tq < d - 0.3:
        c = lp(noise(0.22), 700) * np.exp(-tt(0.22) * 14); i = int(tq * SR); y[i:i + len(c)] += c; tq += 0.42
    return y


def ticks(d, rate=10):
    y = np.zeros(int(d * SR), np.float32); tq = 0.0
    while tq < d - 0.05:
        c = s.tick(0.5); i = int(tq * SR); y[i:i + len(c)] += c; tq += 1 / rate
    return y


def sweep(d=0.8):
    t = tt(d); f = 300 + 2500 * (t / d)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.2 + bp(noise(d), 1000, 5000) * 0.3) * env(len(t), 0.05, 0.2)


def thunder(d=2.5):
    t = tt(d); y = lp(noise(d), 250) * 3 * np.exp(-t * 1.2) + crackle(d, 0.002) * np.exp(-t * 3)
    return (y * env(len(t), 0.02, 0.6)).astype(np.float32)


def sizzle(d=1.0):
    t = tt(d); return (hp(noise(d), 4000) * (0.5 + 0.5 * rng.random(len(t))) * env(len(t), 0.05, 0.3) * 0.5).astype(np.float32)


def slide(v=1.0):
    t = tt(0.5); f = 600 - 400 * (t / 0.5)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.01, 0.2) * 0.3 * v).astype(np.float32)


def hiss(d=1.0):
    t = tt(d); return (bp(noise(d), 3500, 9000) * np.sin(np.pi * t / d) ** 2 * 0.5).astype(np.float32)


def kaching(v=1.0):
    y = np.zeros(int(1.0 * SR), np.float32); a = s.clink(3000, 0.4, 0.3 * v); b = s.chime(2637, 0.3 * v)
    y[: len(a)] += a; y[int(0.08 * SR): int(0.08 * SR) + len(b)] += b[: len(y) - int(0.08 * SR)]
    return y


FX = {  # name -> (buffer, fn(d, v))
    "whoosh": ("sfx", lambda d, v: s.whoosh(d or 0.5, 300, 3200, 0.5 * v)),
    "rwhoosh": ("sfx", lambda d, v: s.whoosh(d or 0.6, 300, 3200, 0.5 * v, rev=True)),
    "hit": ("music", None), "riser": ("music", None),
    "clink": ("sfx", lambda d, v: s.clink(2400, 0.6, 0.3 * v)),
    "chime": ("sfx", lambda d, v: s.chime(1568, 0.25 * v)),
    "ping": ("sfx", lambda d, v: s.ping(0.25 * v)),
    "buzz": ("sfx", lambda d, v: s.buzz(d or 0.7, 0.3 * v)),
    "beep": ("sfx", lambda d, v: s.beep(1800, 0.12, 0.2 * v)),
    "step": ("sfx", lambda d, v: s.step(0.4 * v)),
    "thump": ("sfx", lambda d, v: s.thump(0.6 * v)),
    "knock": ("sfx", lambda d, v: s.knock(0.6 * v)),
    "tear": ("sfx", lambda d, v: s.tear(d or 0.5, 0.5 * v)),
    "scribble": ("sfx", lambda d, v: s.scribble(d or 1.2, 0.3 * v)),
    "engine": ("sfx", lambda d, v: s.engine(d or 2.0, 55, 70, 0.4 * v, 900)),
    "crowd": ("amb", lambda d, v: s.crowd(d or 2.0, 0.3 * v)),
    "rain": ("amb", lambda d, v: s.rain(d or 3.0, 0.3 * v)),
    "hum": ("amb", lambda d, v: s.hum(d or 3.0, 60, 0.12 * v, 0.5, 400)),
    "city": ("amb", lambda d, v: s.city(d or 3.0, 0.15 * v)),
    "birds": ("amb", lambda d, v: s.birds(d or 3.0, 0.1 * v)),
    "tick": ("sfx", lambda d, v: s.tick(0.4 * v)),
    "pop": ("sfx", lambda d, v: s.pop_(0.3 * v)),
    "firework": ("sfx", lambda d, v: s.firework(0.4 * v)),
    "splash": ("sfx", lambda d, v: s.splash(0.5 * v)),
    "creak": ("sfx", lambda d, v: s.creak(d or 0.8, 0.3 * v)),
    "heartbeat": ("music", lambda d, v: s.heartbeat(0.6 * v)),
    "crackle": ("amb", lambda d, v: crackle(d or 2.0) * v),
    "fire": ("amb", lambda d, v: fire(d or 3.0) * v),
    "ignite": ("sfx", lambda d, v: ignite(d or 0.9) * v),
    "steam": ("sfx", lambda d, v: steam(d or 1.2) * v),
    "wind": ("amb", lambda d, v: wind(d or 3.0) * v),
    "rumble": ("amb", lambda d, v: rumble(d or 3.0) * v),
    "crickets": ("amb", lambda d, v: crickets(d or 3.0) * v * 0.3),
    "boing": ("sfx", lambda d, v: boing(v)),
    "scratch": ("sfx", lambda d, v: scratch(v)),
    "water": ("sfx", lambda d, v: water(d or 0.8) * v),
    "drip": ("sfx", lambda d, v: drip(v)),
    "hammer": ("sfx", lambda d, v: hammer(v)),
    "shutter": ("sfx", lambda d, v: shutter(v)),
    "chug": ("sfx", lambda d, v: chug(d or 2.0) * v),
    "ticks": ("sfx", lambda d, v: ticks(d or 1.0) * v),
    "sweep": ("sfx", lambda d, v: sweep(d or 0.8) * v),
    "thunder": ("amb", lambda d, v: thunder(d or 2.5) * v),
    "sizzle": ("sfx", lambda d, v: sizzle(d or 1.0) * v),
    "slide": ("sfx", lambda d, v: slide(v)),
    "hiss": ("sfx", lambda d, v: hiss(d or 1.0) * v),
    "kaching": ("sfx", lambda d, v: kaching(v)),
    "kick": ("music", lambda d, v: s.kick(0.6 * v)),
}

# ------------------------------------------------------------------ music
STYLE = {
    "pluck": dict(arp=True, padv=0.12, bassv=0.22, arp_vel=0.22, bright=2400),
    "groove": dict(arp=True, padv=0.12, bassv=0.3, arp_vel=0.22, bright=2600, beat_kick=True),
    "tense": dict(padv=0.22, bassv=0.38, pulse=0.32, bright=1100),
    "drums": dict(padv=0.18, bassv=0.3, pulse=0.55, bright=900, beat_kick=True),
    "warm": dict(padv=0.28, bassv=0.2, pianov=0.2, bright=2600),
    "sad": dict(padv=0.26, bassv=0.15, pianov=0.16, bright=900),
    "airy": dict(padv=0.24, bassv=0.0, bright=3200, arp=True, sparse=True, arp_vel=0.15),
}
mus = SC.get("music", [])
for i, m in enumerate(mus):
    t0 = at(m["at"]) + m.get("dt", 0); t1 = at(mus[i + 1]["at"]) + mus[i + 1].get("dt", 0) if i + 1 < len(mus) else DUR
    if m["kind"] == "silence": continue
    s.bed(max(0, t0), t1, m.get("chords", ["C", "G", "Am", "F"]), m.get("bpm", 96), m.get("bars", 1), **STYLE[m["kind"]])
    if m.get("hit"): s.hit(t0, m["hit"])
    if m.get("riser"): s.riser(t0, m["riser"], 0.5)

# ------------------------------------------------------------------ automatic sfx: cuts + Why-tag
for c in SC["cuts"][1:]:
    s.put(s.sfx, at(c) - 0.1, s.whoosh(0.32, 500, 3500, 0.16))
if SC.get("tag"):
    t = at(SC["tag"][0]) + SC.get("tag_dt", [0, 0])[0]
    s.put(s.sfx, t, s.tick(0.5)); s.put(s.sfx, t + 0.06, s.chime(1760, 0.18))
    if len(SC["tag"]) > 1:
        t = at(SC["tag"][1]) + SC.get("tag_dt", [0, 0])[1]
        s.put(s.sfx, t, s.tick(0.5)); s.put(s.sfx, t + 0.05, s.clink(1800, 0.3, 0.35)); s.put(s.sfx, t + 0.05, s.chime(2093, 0.22))

# ------------------------------------------------------------------ scripted sfx
for e in SC.get("sfx", []):
    t = at(e["at"]) + e.get("dt", 0); name = e["fx"]; v = e.get("v", 1.0); d = e.get("d", 0)
    if name == "hit": s.hit(t, v); continue
    if name == "riser": s.riser(t, d or 1.5, 0.5 * v); continue
    buf, fn = FX[name]
    s.put(getattr(s, buf), t, fn(d, v), pan=e.get("pan", 0))

# ------------------------------------------------------------------ mix
music = s.reverb(s.music, 2.4, 0.25); sfx = s.reverb(s.sfx, 0.9, 0.1); amb = s.amb
narr, nsr = sf.read(os.path.join(ROOT, f"public/odd/{VID}/narration.wav"), dtype="float32")
narr = resample_poly(narr, SR, nsr).astype(np.float32)
N = s.N; nar = np.zeros(N, np.float32); nar[: min(N, len(narr))] = narr[:N]
e = s.lp(np.abs(nar), 4.0, 1); e = np.clip(e / (np.percentile(e[e > 1e-4], 60) + 1e-6), 0, 1)
duck = (1 - 0.55 * e).astype(np.float32)
music = s.norm_rms(music, -24) * duck[:, None] if np.abs(music).max() > 0 else music
amb = s.norm_rms(amb, -31) * (1 - 0.3 * e)[:, None] if np.abs(amb).max() > 0 else amb
sfx = s.norm_rms(sfx, -26)
voice = s.hp(s.norm_rms(nar, -17.0), 70)
mix = music + amb + sfx + np.stack([voice, voice], 1)
mix = s.hp(mix.T, 35).T
peak = 10 ** (-1 / 20); mix = np.tanh(mix / peak * 0.9) * peak
end = int(DUR * SR); fade = int(0.3 * SR)
mix = mix[:end]; mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write(os.path.join(ROOT, f"public/odd/{VID}/mix.wav"), mix.astype(np.float32), SR, subtype="PCM_16")
print(f"{VID} mix {DUR:.1f}s")
