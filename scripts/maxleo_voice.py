"""Offline voices for Max & Leo with Kokoro TTS (Apache-2.0 model, runs on CPU).

Narrator = am_michael, Max = am_puck, Leo = am_fenrir. Each shot is spoken as
segments (narration / quoted line in the speaker's voice), silence-trimmed and
joined. Writes public/maxleo/voice/shots/<shot>.wav and src/maxleo/generated/voice.json
(per-shot word timings in seconds from the start of speech), which the timing
module uses for shot lengths, captions, lip flaps and every cue.

Model files (≈350 MB) are fetched from the kokoro-onnx GitHub release on first run.
"""
import json
import os
import re
import sys
import urllib.request

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/kokoro')
REL = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
VOICES = {'narrator': ('am_michael', 1.08), 'max': ('am_puck', 1.12), 'leo': ('am_fenrir', 1.05)}
GAP = 0.10  # between segments inside a shot


def ensure_model():
    os.makedirs(CACHE, exist_ok=True)
    for name, src in [('kokoro.onnx', 'kokoro-v1.0.onnx'), ('voices.bin', 'voices-v1.0.bin')]:
        p = os.path.join(CACHE, name)
        if not os.path.exists(p):
            print('downloading', src)
            urllib.request.urlretrieve(REL + src, p)


def syll(w):
    w = re.sub(r"[^a-z']", '', w.lower())
    if len(w) <= 3:
        return 1
    s = len(re.findall(r'[aeiouy]+', re.sub(r'e$', '', w)))
    if re.search(r'[^aeiouy]le$', w):
        s += 1
    return max(1, s)


def segments(text, speaker):
    """Split 'narration "quote" narration' into (voice, text, tokens)."""
    out = []
    for i, part in enumerate(re.split(r'(".*?")', text)):
        if not part.strip():
            continue
        quoted = part.startswith('"')
        out.append(('narrator' if not quoted or not speaker else speaker, part.strip().strip('"').strip()))
    return out


def trim(x, sr, thr=0.012):
    a = np.abs(x)
    idx = np.where(a > thr)[0]
    if not len(idx):
        return x
    s = max(0, idx[0] - int(0.01 * sr))
    e = min(len(x), idx[-1] + int(0.03 * sr))
    return x[s:e]


def speech_span_words(x, sr, words):
    """Distribute words over the voiced span, splitting at internal pauses when counts allow."""
    w = int(0.02 * sr)
    env = np.array([np.sqrt(np.mean(x[i : i + w] ** 2)) for i in range(0, len(x) - w, w)])
    voiced = env > max(0.01, env.max() * 0.08)
    weights = np.array([syll(t) + (0.6 if re.search(r'[,.?!:]$', t) else 0) for t in words], float)
    total = len(x) / sr
    cum = np.concatenate([[0], np.cumsum(weights)]) / weights.sum()
    # map cumulative weight onto voiced time only (pauses are skipped)
    vt = np.where(voiced)[0]
    if len(vt) < 2:
        times = cum * total
    else:
        frames = vt * 0.02
        times = np.interp(cum, np.linspace(0, 1, len(frames)), frames)
        times[-1] = min(total, frames[-1] + 0.02)
    return [(float(times[i]), float(times[i + 1])) for i in range(len(words))]


def main():
    from kokoro_onnx import Kokoro

    ensure_model()
    k = Kokoro(os.path.join(CACHE, 'kokoro.onnx'), os.path.join(CACHE, 'voices.bin'))
    eps = json.load(open(os.path.join(ROOT, 'out/ml/script.json')))
    outdir = os.path.join(ROOT, 'public/maxleo/voice/shots')
    os.makedirs(outdir, exist_ok=True)
    timings = {}
    only = set(sys.argv[1:])
    for ep in eps:
        for shot in ep['shots']:
            if only and shot['id'] not in only and ep['id'] not in only:
                continue
            tokens = shot['text'].split()
            pieces, wt = [], []
            t = 0.0
            ti = 0
            sr = 24000
            for voice, seg in segments(shot['text'], shot['speaker']):
                v, sp = VOICES[voice]
                audio, sr = k.create(seg, voice=v, speed=sp, lang='en-us')
                audio = trim(np.asarray(audio, np.float32), sr)
                n = len(seg.split())
                spans = speech_span_words(audio, sr, seg.split())
                for (a, b) in spans:
                    wt.append({'w': tokens[ti], 't0': round(t + a, 3), 't1': round(t + b, 3)})
                    ti += 1
                pieces.append(audio)
                pieces.append(np.zeros(int(GAP * sr), np.float32))
                t += len(audio) / sr + GAP
            assert ti == len(tokens), (shot['id'], ti, len(tokens))
            y = np.concatenate(pieces[:-1])
            sf.write(os.path.join(outdir, f"{shot['id']}.wav"), y, sr)
            timings[shot['id']] = {'words': wt, 'dur': round(len(y) / sr, 3)}
            print(shot['id'], f"{len(y)/sr:.2f}s")
    path = os.path.join(ROOT, 'src/maxleo/generated/voice.json')
    old = json.load(open(path)) if os.path.exists(path) else {}
    old.update(timings)
    json.dump(old, open(path, 'w'), indent=1)


if __name__ == '__main__':
    main()
