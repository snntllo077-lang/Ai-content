"""Synthesize the voiceover clause by clause (Kokoro, offline) and write
public/audio/voice.wav + src/timeline.json with per-word times.
Words inside a clause are timed by syllable weight over the clause's voiced span."""
import json, re, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]  # dir with kokoro.onnx + voices.bin
cfg = json.load(open('scripts/script.json'))
k = Kokoro(f'{M}/kokoro.onnx', f'{M}/voices.bin')
V = cfg['voice']
PITCH = cfg.get('pitch_semitones', 0)
R = 2 ** (-PITCH / 12)  # >1 lowers pitch
VOICE = V if isinstance(V, str) else sum(k.get_voice_style(n) * w for n, w in V.items())
SR = 24000
GAP_CLAUSE, GAP_SCENE, LEAD = 0.03, 0.05, 0.03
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
        a, _ = k.create(cl, voice=VOICE, speed=cfg['speed'] * R, lang='en-us')
        a = np.asarray(a, dtype=np.float32)
        if R != 1:
            from scipy.signal import resample_poly
            a = resample_poly(a, int(round(R * 1000)), 1000).astype(np.float32)
        a = trim(a)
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
# broadcast polish: low-mid warmth, presence, gentle compression -> a more authoritative read
from scipy.signal import butter, sosfilt
def shelf(x, f, g_db, kind):
    y = sosfilt(butter(2, f, kind, fs=SR, output='sos'), x); return x + (10 ** (g_db / 20) - 1) * y
audio = sosfilt(butter(2, 70, 'highpass', fs=SR, output='sos'), audio)
audio = shelf(audio, 180, 3.0, 'lowpass')
audio = audio + 0.25 * sosfilt(butter(2, [2500, 5000], 'bandpass', fs=SR, output='sos'), audio)
e = np.sqrt(np.convolve(audio ** 2, np.ones(240) / 240, 'same')) + 1e-6
thr = np.percentile(e[e > 1e-3], 70); g = np.where(e > thr, (thr / e) ** (1 - 1 / 3), 1.0)
g = np.convolve(g, np.ones(480) / 480, 'same'); audio = audio * g
audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
sf.write('public/audio/voice.wav', audio, SR)
json.dump({'duration': round(len(audio) / SR, 3), 'scenes': scenes}, open('src/timeline.json', 'w'), indent=1)
for s in scenes: print(f"{s['id']:8s} {s['t0']:6.2f}-{s['t1']:6.2f}")
print('total', len(audio) / SR)
