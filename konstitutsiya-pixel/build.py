"""Lay out the timeline from the voice lines, write timeline.js for the page and mix the final audio.
python3 build.py  ->  timeline.js, out/mix.wav"""
import json, os, subprocess, numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, 'audio')
SR = 48000
FPS = 30
INTRO, OUTRO, SCENE_CARD, GAP, TAIL = 9.0, 9.5, 1.8, 0.40, 0.8

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

def disp(s):  # pixel font has no U+02BB/02BC
    return s.replace('ʻ', '‘').replace('ʼ', '’')

sc = json.load(open(os.path.join(ROOT, 'script.json')))
meta = json.load(open(os.path.join(A, 'lines.json')))
t = INTRO
scenes, lines, k = [], [], 0
voice_clips = []
for s in sc['scenes']:
    s0 = t
    t += SCENE_CARD
    for ln in s['lines']:
        m = meta[k]
        x = load(os.path.join(A, f'line_{k:02d}.wav'))
        hop = SR // FPS
        env = [float(np.sqrt((x[i:i + hop] ** 2).mean())) for i in range(0, len(x), hop)]
        mx = max(env) or 1
        env = [round(min(1, e / (mx * 0.6)), 3) for e in env]
        lines.append({'k': k, 'sp': ln['sp'], 'emo': ln['emo'], 'pose': ln.get('pose'), 'q': disp(ln['q']) if 'q' in ln else None,
                      'ok': bool(ln.get('ok')), 'text': disp(ln['text']), 't0': round(t, 3), 'dur': m['dur'],
                      'words': [[w[0], w[1], disp(w[2])] for w in m['words']], 'env': env, 'scene': s['id']})
        voice_clips.append((t, x))
        t += m['dur'] + GAP
        k += 1
    t += TAIL
    scenes.append({'id': s['id'], 'title': disp(s['title']), 't0': round(s0, 3), 't1': round(t, 3)})
outro0 = t
total = t + OUTRO
open(os.path.join(ROOT, 'timeline.js'), 'w').write('window.TL=' + json.dumps(
    {'intro': INTRO, 'outro0': round(outro0, 3), 'total': round(total, 3), 'scenes': scenes, 'lines': lines}, ensure_ascii=False) + ';')

# ---------- audio: voices + small chiptune sfx ----------
N = int(total * SR) + SR
mix = np.zeros(N, np.float32)
def add(x, at, g=1.0):
    i = int(at * SR); x = x[:N - i]; mix[i:i + len(x)] += x * g
def sq(f, d, vol=.12, duty=.5, dec=6):
    n = int(d * SR); tt = np.arange(n) / SR
    w = np.where((tt * f) % 1 < duty, 1.0, -1.0) * np.exp(-tt * dec)
    return (vol * w * np.minimum(1, tt / .003)).astype(np.float32)
def arp(notes, step=.07, vol=.10, dec=8):
    out = np.zeros(int((len(notes) * step + .5) * SR), np.float32)
    for i, n in enumerate(notes):
        b = sq(440 * 2 ** ((n - 69) / 12), .4, vol, .25, dec); s = int(i * step * SR); out[s:s + len(b)] += b[:len(out) - s]
    return out
def noise(d, vol=.08):
    n = int(d * SR); tt = np.arange(n) / SR
    return (vol * np.random.default_rng(1).standard_normal(n) * np.exp(-tt * 18)).astype(np.float32)

for at, x in voice_clips: add(x, at, 1.0)
# intro: title jingle + pops
add(arp([60, 64, 67, 72, 76, 79, 84], .09, .09), 0.4)
for i, at in enumerate([1.2, 2.0, 2.8, 3.8, 4.8]): add(sq(880 + i * 110, .12, .06, .5, 20), at)
add(arp([72, 76, 79, 84, 79, 84, 88], .08, .08), 6.2)
# scene cards: wipe + chime
for s in scenes:
    add(noise(.35, .05), s['t0']); add(arp([67, 72, 76], .07, .07), s['t0'] + .5)
# quiz: question blip, correct ding
for ln in lines:
    if ln['q']: add(arp([76, 79], .06, .06), ln['t0'] - .25)
    if ln['ok']: add(arp([72, 76, 79, 84], .06, .08), ln['t0'] + ln['dur'] + .02)
# outro jingle
add(arp([60, 64, 67, 72, 67, 72, 76, 79, 84], .1, .09, 5), outro0 + .3)
add(arp([84, 88, 91, 96], .12, .07, 4), outro0 + 3.0)
peak = np.abs(mix).max()
mix = mix / peak * 10 ** (-1.5 / 20)
import wave
with wave.open(os.path.join(ROOT, 'out', 'mix.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix[:int(total * SR)] * 32767).astype(np.int16).tobytes())
print('total %.1fs, %d lines, outro at %.1f' % (total, len(lines), outro0))
