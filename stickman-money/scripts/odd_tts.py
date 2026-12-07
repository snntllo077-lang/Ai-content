"""ODD REASON shorts narration: python3 scripts/odd_tts.py v01 -> public/odd/v01/narration.wav + src/generated/odd_v01.json
Word timings: each line is split at punctuation; the splits are anchored to the longest silences found
inside the clip, and words inside a segment are timed by character share."""
import json, os, re, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tts import trim

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000
GAP, LEAD_IN, TAIL = 0.12, 0.35, 0.6


def silences(x, min_len=0.09):
    e = np.convolve(np.abs(x), np.ones(240) / 240, "same")
    q = e < max(0.006, np.percentile(e, 30) * 0.6)
    out, i = [], 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if (j - i) / SR >= min_len and i > 0 and j < len(q): out.append(((i + j) / 2 / SR, (j - i) / SR))
            i = j
        else: i += 1
    return out


def word_times(text, d, a):
    """Split at punctuation; each split snaps to the quietest point within +-0.35 s of its proportional position."""
    segs = [s.strip() for s in re.split(r"(?<=[,.!?:])\s+", text) if s.strip()]
    e = np.convolve(np.abs(a), np.ones(480) / 480, "same")
    tot = sum(len(s) for s in segs); acc = 0; bounds = [0.0]
    for s in segs[:-1]:
        acc += len(s); p = d * acc / tot
        i0, i1 = int(max(bounds[-1] + 0.12 + 0.05 * len(s.split()), p - 0.35) * SR), int(min(d - 0.05, p + 0.35) * SR)
        bounds.append((i0 + int(np.argmin(e[i0:i1]))) / SR if i1 > i0 else p)
    bounds.append(d)
    out = []
    for k, s in enumerate(segs):
        ws = s.split(); a0, b0 = bounds[k], bounds[k + 1]
        tw_ = sum(len(w) + 2 for w in ws); t = a0
        for w in ws:
            dw = (b0 - a0) * (len(w) + 2) / tw_
            out.append({"w": w, "t0": round(t, 3), "t1": round(t + dw, 3)}); t += dw
    return out


def main():
    from kokoro_onnx import Kokoro
    model = "/tmp/claude-0/s/853446630148/scratchpad/tts"
    k_ = Kokoro(os.path.join(model, "kokoro-v1.0.onnx"), os.path.join(model, "voices-v1.0.bin"))
    style = k_.get_voice_style("am_michael") * 0.65 + k_.get_voice_style("am_fenrir") * 0.35
    vid = sys.argv[1]
    sc = json.load(open(os.path.join(ROOT, f"script/odd/{vid}.json")))
    vd = os.path.join(ROOT, f"public/odd/{vid}"); os.makedirs(vd, exist_ok=True)
    t = LEAD_IN; track = [np.zeros(int(LEAD_IN * SR), np.float32)]; lines = []
    for i, text in enumerate(sc["lines"]):
        segs = [x.strip() for x in re.split(r"(?<=[,.!?:])\s+", text) if x.strip()]
        line_t0 = t; words = []
        for k, seg in enumerate(segs):
            import hashlib; hh = hashlib.md5((sc.get("say", {}).get(seg, seg) + str(sc.get("speed", 1.1))).encode()).hexdigest()[:6]
            p = os.path.join(vd, f"vo_{i:02d}_{k}_{hh}.wav")
            if not os.path.exists(p):
                a, sr = k_.create(sc.get("say", {}).get(seg, seg), voice=style, speed=sc.get("speed", 1.1), lang="en-us"); sf.write(p, trim(a), SR)
            a, _ = sf.read(p, dtype="float32"); d = len(a) / SR
            ws = seg.split(); tot = sum(len(w) + 2 for w in ws); tw_ = t
            for w in ws:
                dw = d * (len(w) + 2) / tot
                words.append({"w": w, "t0": round(tw_, 3), "t1": round(tw_ + dw, 3)}); tw_ += dw
            track.append(a); t += d
            if k < len(segs) - 1:
                g = 0.07 if seg.endswith(",") else 0.16
                track.append(np.zeros(int(g * SR), np.float32)); t += g
        lines.append({"text": text, "t0": round(line_t0, 3), "t1": round(t, 3), "words": words})
        pause = GAP + sc.get("pause_after", {}).get(str(i), 0)
        track.append(np.zeros(int(pause * SR), np.float32)); t += pause
        print(f"{i:2d} {t - line_t0 - pause:5.2f}s {text}", file=sys.stderr)
    t += TAIL; track.append(np.zeros(int(TAIL * SR), np.float32))
    n = np.concatenate(track); n = n / np.abs(n).max() * 0.89
    sf.write(os.path.join(vd, "narration.wav"), n, SR)
    json.dump({"fps": 30, "duration": round(t, 3), "lines": lines}, open(os.path.join(ROOT, f"src/generated/odd_{vid}.json"), "w"), indent=1)
    print(f"total {t:.2f}s", file=sys.stderr)


if __name__ == "__main__":
    main()
