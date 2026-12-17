"""Narration with Kokoro (offline): phrase-by-phrase synthesis -> public/narration.wav + src/timeline.json (word timings).
usage: python3 scripts/voice.py <kokoro.onnx> <voices.bin> [voice]"""
import json, re, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

LINES = [
    "Three seconds left. And everyone said he was too small to take this shot.",
    "One year earlier.",
    "He was the smallest guy on the court.",
    "Nobody ever passed him the ball.",
    "They laughed. Go home, shorty.",
    "So every night, under one old street light, he practiced.",
    "In the rain.",
    "In the snow.",
    "Ten thousand shots.",
    "And now. Three seconds left.",
    "He jumps.",
    "Swish!",
    "Nobody calls him shorty anymore.",
    "And up in the stands, a little kid was watching.",
]
GAP = {',': 0.08, '.': 0.18, '!': 0.18, 'line': 0.24}
EXTRA = {0: 0.55, 8: 0.5, 9: 0.15, 10: 1.35, 11: 1.7, 12: 0.3}  # rewind, montage, slow-mo flight, crowd roar
k = Kokoro(sys.argv[1], sys.argv[2]); voice = sys.argv[3] if len(sys.argv) > 3 else 'am_michael'
SR = 24000
out, words, lines = [np.zeros(int(0.25 * SR))], [], []
t = 0.25

def trim(a, th=0.01):
    idx = np.where(np.abs(a) > th)[0]
    return a[max(0, idx[0] - 240): idx[-1] + 480] if len(idx) else a

def weight(w):  # rough syllable count
    s = re.sub(r"[^a-z]", "", w.lower())
    return max(1, len(re.findall(r"[aeiouy]+", s)) - (1 if s.endswith('e') and len(s) > 3 else 0)) + 0.3

for li, line in enumerate(LINES):
    l0 = t
    phrases = re.findall(r"[^,.!?]+[,.!?]?", line)
    for pi, ph in enumerate(phrases):
        ph = ph.strip()
        if not ph: continue
        a, sr = k.create(ph, voice=voice, speed=1.08, lang="en-us"); assert sr == SR
        a = trim(a)
        dur = len(a) / SR
        ws = [w for w in ph.split() if re.search('[A-Za-z0-9]', w)]
        wt = [weight(w) for w in ws]; tot = sum(wt); acc = 0
        for w, x in zip(ws, wt):
            words.append({"w": w, "t0": round(t + dur * acc / tot, 3), "t1": round(t + dur * (acc + x) / tot, 3), "line": li})
            acc += x
        out.append(a); t += dur
        last = pi == len(phrases) - 1
        g = (GAP['line'] + EXTRA.get(li, 0)) if last else GAP.get(ph[-1], 0.08)
        out.append(np.zeros(int(g * SR))); t += g
    lines.append({"i": li, "text": line, "t0": round(l0, 3), "t1": round(t, 3)})

audio = np.concatenate(out)
sf.write("public/narration.wav", audio, SR)
json.dump({"total": round(t, 3), "lines": lines, "words": words}, open("src/timeline.json", "w"), indent=1)
for l in lines: print(f"{l['t0']:6.2f} {l['t1']:6.2f}  {l['text']}")
print("total", round(t, 2))
