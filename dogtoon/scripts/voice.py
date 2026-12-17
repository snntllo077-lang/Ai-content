"""Narration with Kokoro (offline): phrase-by-phrase synthesis -> public/narration.wav + src/timeline.json (word timings).
usage: python3 scripts/voice.py <kokoro.onnx> <voices.bin> [voice]"""
import json, re, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

LINES = [
    "This dog waited at the same corner for seven years.",
    "It all started with half a sandwich.",
    "Every day after school, a little boy shared his lunch with a stray dog.",
    "He tied his red scarf on him, and called him Biscuit.",
    "The neighbors shook their heads. It's just a street dog.",
    "But every day, Biscuit waited at the corner. Rain or snow.",
    "Then one morning, the boy's family moved away.",
    "Biscuit ran after the car, until he couldn't run anymore.",
    "Then he walked back to the corner. And waited.",
    "Spring. Summer. Autumn. Winter.",
    "Seven years.",
    "Then one evening, a young man stopped at the corner.",
    "The old dog slowly lifted his head.",
    "And his tail started wagging.",
    "He still had half a sandwich.",
]
GAP = {',': 0.12, '.': 0.28, '!': 0.25, 'line': 0.34}
EXTRA = {0: 0.3, 6: 0.2, 7: 0.5, 8: 0.5, 9: 0.2, 10: 0.7, 11: 0.2, 12: 0.5, 13: 1.6}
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
        a, sr = k.create(ph, voice=voice, speed=0.98, lang="en-us"); assert sr == SR
        a = trim(a)
        dur = len(a) / SR
        ws = [w for w in ph.split() if re.search('[A-Za-z0-9]', w)]
        wt = [weight(w) for w in ws]; tot = sum(wt); acc = 0
        for w, x in zip(ws, wt):
            words.append({"w": w, "t0": round(t + dur * acc / tot, 3), "t1": round(t + dur * (acc + x) / tot, 3), "line": li})
            acc += x
        out.append(a); t += dur
        last = pi == len(phrases) - 1
        g = (GAP['line'] + EXTRA.get(li, 0)) if last else GAP.get(ph[-1], 0.08) + (0.3 if li == 9 else 0)
        out.append(np.zeros(int(g * SR))); t += g
    lines.append({"i": li, "text": line, "t0": round(l0, 3), "t1": round(t, 3)})

audio = np.concatenate(out)
sf.write("public/narration.wav", audio, SR)
json.dump({"total": round(t, 3), "lines": lines, "words": words}, open("src/timeline.json", "w"), indent=1)
for l in lines: print(f"{l['t0']:6.2f} {l['t1']:6.2f}  {l['text']}")
print("total", round(t, 2))
