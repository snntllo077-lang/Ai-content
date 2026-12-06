"""Edit the raw narration: tighten every pause to a short breath (a few dramatic beats kept).
Writes public/temur/voice_edit.wav and src/temur/words.json (word times remapped to the edit)."""
import json, wave, numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
RAW = json.load(open(ROOT / 'scripts/temur/words_raw.json'))  # [{w,s,e}] in seconds, raw take
with wave.open(str(ROOT / 'public/temur/voice.wav')) as w:
    sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64)
hop = int(0.01 * sr)
rms = np.sqrt(np.convolve(x ** 2, np.ones(hop * 3) / (hop * 3), mode='same'))[::hop]
silent = rms < max(300, np.percentile(rms, 30) * 1.2)

def quiet_point(a, b):  # quietest 10 ms in [a,b] s
    i0, i1 = int(a / 0.01), int(b / 0.01)
    return (i0 + int(np.argmin(rms[i0:i1]))) * 0.01

# cut list in raw seconds
cuts = []
# 2) pauses longer than 0.30 s become 0.20 s (keep the beat before the closing question)
runs, i = [], 0
while i < len(silent):
    if silent[i]:
        j = i
        while j < len(silent) and silent[j]: j += 1
        runs.append((i * 0.01, j * 0.01)); i = j
    else: i += 1
for a, b in runs:
    if b - a > 0.30 and a > 0.3 and b < len(x) / sr - 0.1:
        keep = 0.40 if 2.0 < a < 2.3 or 59.9 < a < 60.3 or 69.4 < a < 69.9 else 0.22  # beats kept: before 'with a crippled leg', before 'And the bones', before 'Iron by name'
        cuts.append((a + keep / 2, b - keep / 2))
cuts.sort()
merged = []
for a, b in cuts:
    if merged and a <= merged[-1][1]: merged[-1] = (merged[-1][0], max(b, merged[-1][1]))
    else: merged.append((a, b))

def fade_join(segs):
    out = []; f = int(0.006 * sr)
    for s in segs:
        s = s.copy(); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); out.append(s)
    return np.concatenate(out)
segs, prev = [], 0.0
for a, b in merged:
    segs.append(x[int(prev * sr): int(a * sr)]); prev = b
segs.append(x[int(prev * sr):])
y = fade_join(segs)
with wave.open(str(ROOT / 'public/temur/voice_edit.wav'), 'w') as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes())

def remap(t):
    removed = 0.0
    for a, b in merged:
        if t >= b: removed += b - a
        elif t > a: return a - removed
    return t - removed
slip = (1e9, 1e9)
out = []
for d in RAW:
    if slip[0] < (d['s'] + d['e']) / 2 < slip[1]: continue
    out.append({'w': d['w'], 's': round(remap(d['s']), 3), 'e': round(remap(d['e']), 3)})
json.dump(out, open(ROOT / 'src/temur/words.json', 'w'), separators=(',', ':'))
print(f'cuts {len(merged)}  raw {len(x)/sr:.2f}s -> edit {len(y)/sr:.2f}s  words {len(out)}  slip {slip}')
