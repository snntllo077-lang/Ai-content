"""Synthesize the voiceover clause by clause (Kokoro, offline) and write
public/audio/voice.wav + src/timeline.json with per-word times.
Words inside a clause are timed by syllable weight over the clause's voiced span."""
import json, re, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]  # dir with kokoro.onnx + voices.bin
cfg = json.load(open('scripts/script.json'))
k = Kokoro(f'{M}/kokoro.onnx', f'{M}/voices.bin')
SR = 24000
GAP_CLAUSE, GAP_SCENE, LEAD = 0.08, 0.12, 0.05
def syl(w):
    w = re.sub(r'[^a-z]', '', w.lower()) or 'a'
    n = len(re.findall(r'[aeiouy]+', w)) - (1 if w.endswith('e') and len(w) > 3 else 0)
    return max(1, n) + 0.35
def trim(s, th=0.01):
    idx = np.where(np.abs(s) > th)[0]
    return s[max(0, idx[0] - 240): idx[-1] + 480] if len(idx) else s
out, t, scenes = [], LEAD, []
out.append(np.zeros(int(LEAD * SR)))
for sc in cfg['scenes']:
    s0, words = t, []
    for ci, cl in enumerate(sc['clauses']):
        a, _ = k.create(cl, voice=cfg['voice'], speed=cfg['speed'], lang='en-us')
        a = trim(np.asarray(a, dtype=np.float32))
        d = len(a) / SR
        ws = cl.split()
        wt = [syl(w) for w in ws]; tot = sum(wt); c = t + 0.03
        for w, x in zip(ws, wt):
            dd = (d - 0.08) * x / tot
            words.append({'w': w, 't0': round(c, 3), 't1': round(c + dd, 3)}); c += dd
        out.append(a); t += d
        g = GAP_CLAUSE if ci < len(sc['clauses']) - 1 else GAP_SCENE
        out.append(np.zeros(int(g * SR))); t += g
    scenes.append({'id': sc['id'], 't0': round(s0, 3), 't1': round(t, 3), 'words': words})
tail = 0.35
out.append(np.zeros(int(tail * SR)))
audio = np.concatenate(out)
audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
sf.write('public/audio/voice.wav', audio, SR)
json.dump({'duration': round(len(audio) / SR, 3), 'scenes': scenes}, open('src/timeline.json', 'w'), indent=1)
for s in scenes: print(f"{s['id']:8s} {s['t0']:6.2f}-{s['t1']:6.2f}")
print('total', len(audio) / SR)
