"""Synthesise music bed + SFX for the Trains short from trains/timeline.json -> public/trains/bed.wav"""
import json, wave, numpy as np, os
R = os.path.dirname(os.path.abspath(__file__)) + '/..'
tl = json.load(open(f'{R}/timeline.json'))
beats = {b['id']: b for b in tl['beats']}
sr = 44100
T = tl['beats'][-1]['t1'] + 1.0
n = int(T * sr)
rng = np.random.default_rng(7)
mus = np.zeros(n); sfx = np.zeros(n)
def add(buf, t, x):
    i = int(t * sr); j = min(n, i + len(x))
    if i < n: buf[i:j] += x[: j - i]
def env(d, a=0.005, r=None):
    k = int(d * sr); e = np.ones(k); ai = max(1, int(a * sr)); e[:ai] = np.linspace(0, 1, ai)
    rr = int((r if r else d * 0.9) * sr); e[-rr:] *= np.linspace(1, 0, rr) ** 2; return e
def pluck(f, d=0.5, v=0.3):
    t = np.arange(int(d * sr)) / sr
    x = (np.sin(2*np.pi*f*t) + 0.5*np.sin(4*np.pi*f*t) + 0.25*np.sin(6*np.pi*f*t)) * np.exp(-t * 7)
    return x * v * env(d, 0.003, d * 0.3)
def noise(d): return rng.standard_normal(int(d * sr))
def lp(x, a):  # one-pole lowpass
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def kick(v=0.6):
    t = np.arange(int(0.25 * sr)) / sr; f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2*np.pi*np.cumsum(f)/sr) * np.exp(-t * 14) * v
# --- music: 112 bpm bouncy pluck, I-V-vi-IV in C, tension (minor) from 'scream' on
bpm = 112; bt = 60 / bpm
notes = {'C':261.63,'D':293.66,'E':329.63,'F':349.23,'G':392.0,'A':440.0,'B':493.88}
prog = [('C','E','G'),('G','B','D'),('A','C','E'),('F','A','C')]
prog_t = [('A','C','E'),('F','A','C'),('D','F','A'),('E','G','B')]
tense = beats['scream']['t0']
k = 0; t = 0.0
while t < T - 0.5:
    bar = int(t / (4 * bt)); ch = (prog_t if t >= tense else prog)[bar % 4]
    step = k % 8
    f = notes[ch[[0,1,2,1,0,2,1,2][step]]] * (2 if step in (3,7) else 1)
    add(mus, t, pluck(f, 0.4, 0.16))
    if step % 4 == 0: add(mus, t, pluck(notes[ch[0]] / 2, 0.8, 0.22))
    if step % 2 == 0: add(mus, t, kick(0.35 if t < tense else 0.5))
    hh = noise(0.04) * np.exp(-np.arange(int(0.04*sr))/sr*90) * 0.05
    add(mus, t + bt/4, hh)
    k += 1; t += bt / 2
# no music in the last beat after the crash -> silence for impact
crash = beats['crash']['t0'] + 1.6
mus[int(crash * sr):] *= 0
# --- sfx
def whoosh(d=0.35, v=0.25):
    x = noise(d); x = x - lp(x, 0.05); e = np.sin(np.linspace(0, np.pi, len(x))) ** 2
    return x * e * v
for b in tl['beats'][1:]: add(sfx, b['t0'] - 0.12, whoosh())
# lathe grind in hook
g = noise(2.0); g = lp(g, 0.3) * (0.6 + 0.4*np.sin(2*np.pi*31*np.arange(len(g))/sr)); add(sfx, 0, g * 0.12 * env(2.0, 0.05, 0.3))
# steam whistle at 'trial'
def whistle(d=1.0, v=0.18):
    t = np.arange(int(d*sr))/sr; x = sum(np.sin(2*np.pi*f*t) for f in (523, 659, 784)) / 3
    return (x + 0.15 * noise(d)) * v * env(d, 0.05, 0.4)
rb = beats['race']; add(sfx, rb['t0'] + (rb['words'][23]['t0']-rb['t0']), whistle())
# yell: boing/shake stinger
add(sfx, beats['yell']['t0'], lp(noise(0.5), 0.08) * 0.35 * env(0.5, 0.005))
# chug for rival + wobble
def chug(t0, d, rate, v):
    t = t0
    while t < t0 + d:
        add(sfx, t, lp(noise(0.12), 0.2) * np.exp(-np.arange(int(0.12*sr))/sr*30) * v); t += 1 / rate
chug(beats['rival']['t0'], beats['rival']['t1'] - beats['rival']['t0'], 8, 0.22)
chug(beats['wobble']['t0'], beats['wobble']['t1'] - beats['wobble']['t0'], 5, 0.18)
add(sfx, beats['news']['t0'], whoosh(0.6, 0.35))
# screech for scream + climb
def screech(d, v):
    t = np.arange(int(d*sr))/sr; f = 2400 + 300*np.sin(2*np.pi*3*t)
    return (np.sin(2*np.pi*np.cumsum(f)/sr) * 0.5 + lp(noise(d), 0.5) * 0.5) * v * env(d, 0.1, 0.3)
add(sfx, beats['scream']['t0'] + 0.3, screech(beats['scream']['t1'] - beats['scream']['t0'], 0.07))
add(sfx, beats['climb']['t0'], screech(beats['climb']['t1'] - beats['climb']['t0'], 0.09))
# boom
bd = 2.5; tb = np.arange(int(bd*sr))/sr
boom = (np.sin(2*np.pi*np.cumsum(40 + 60*np.exp(-tb*8))/sr) * 0.9 + lp(noise(bd), 0.1) * 1.2) * np.exp(-tb * 2.2)
add(sfx, crash, boom * 0.7)
# --- mix: duck music under narration
nw = wave.open(f'{R}/narration/narration.wav'); nar = np.frombuffer(nw.readframes(nw.getnframes()), np.int16).astype(float) / 32768
nar = np.interp(np.arange(n) * nw.getframerate() / sr, np.arange(len(nar)), nar, right=0)
envn = np.abs(nar); win = int(0.15 * sr); envn = np.convolve(envn, np.ones(win) / win, 'same')
duck = 1 - 0.55 * np.clip(envn / 0.05, 0, 1)
out = mus * duck * 0.55 + sfx
out = np.tanh(out * 1.2) * 0.6
w = wave.open(f'{R}/../public/trains/bed.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close(); print('ok', T)
