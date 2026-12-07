"""Narration: Kokoro TTS per sentence -> public/narration.wav + src/generated/timeline.json.

Usage: python3 scripts/tts.py [--model DIR]   (DIR holds kokoro-v1.0.onnx + voices-v1.0.bin)
Each sentence is synthesized separately, so every line has an exact start/end time that
the animation, sound effects and subtitles key off.
"""
import argparse, json, os, re, sys
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 24000

# Pauses (seconds) after specific lines, for visual beats that need room.
EXTRA = {
    "cold_open:0": 1.2, "cold_open:2": 1.0, "cold_open:4": 1.2,
    "before:0": 0.8, "before:4": 1.0,
    "relationships:3": 0.6, "relationships:6": 1.0,
    "rise:3": 1.4, "rise:4": 0.6, "rise:6": 1.6, "rise:8": 1.0,
    "upgrade:3": 0.6,
    "psychology:4": 0.6,
    "priorities:1": 0.6, "priorities:2": 1.0, "priorities:4": 1.2,
    "suspicion:2": 1.0, "suspicion:4": 0.8, "suspicion:6": 1.0, "suspicion:7": 1.8,
    "mia:3": 0.8, "mia:5": 1.0, "mia:6": 2.0,
    "consequences:1": 1.0, "consequences:3": 0.8, "consequences:6": 1.6,
    "turning:2": 1.0, "turning:3": 0.6, "turning:4": 1.5, "turning:5": 1.4, "turning:6": 2.2,
    "message:4": 1.4, "message:5": 1.0,
}
GAP = 0.45            # between sentences
SCENE_GAP = 1.8       # between scenes (transition room)
LEAD_IN = 2.0
TITLE_CARD = 5.5      # after the cold open
END_CARD = 9.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="/tmp/claude-0/s/853446630148/scratchpad/tts")
    ap.add_argument("--voice", default="am_michael:0.65,am_fenrir:0.35")
    ap.add_argument("--speed", type=float, default=0.93)
    a = ap.parse_args()

    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(a.model, "kokoro-v1.0.onnx"), os.path.join(a.model, "voices-v1.0.bin"))
    style = None
    for part in a.voice.split(","):
        name, w = part.split(":")
        v = k.get_voice_style(name) * float(w)
        style = v if style is None else style + v

    script = json.load(open(os.path.join(ROOT, "script/script.json")))
    vo_dir = os.path.join(ROOT, "public/vo")
    os.makedirs(vo_dir, exist_ok=True)

    t = LEAD_IN
    track = [np.zeros(int(LEAD_IN * SR), np.float32)]
    scenes = []
    for si, sc in enumerate(script["scenes"]):
        s0 = t - (SCENE_GAP / 2 if si else LEAD_IN)
        lines = []
        for li, text in enumerate(sc["lines"]):
            path = os.path.join(vo_dir, f"{sc['id']}_{li:02d}.wav")
            if not os.path.exists(path):
                audio, sr = k.create(text, voice=style, speed=a.speed, lang="en-us")
                assert sr == SR
                audio = trim(audio)
                sf.write(path, audio, SR)
            audio, _ = sf.read(path, dtype="float32")
            d = len(audio) / SR
            lines.append({"text": text, "t0": round(t, 3), "t1": round(t + d, 3)})
            track.append(audio)
            pause = GAP + EXTRA.get(f"{sc['id']}:{li}", 0)
            if li == len(sc["lines"]) - 1:
                pause = SCENE_GAP / 2 + EXTRA.get(f"{sc['id']}:{li}", 0)
            track.append(np.zeros(int(pause * SR), np.float32))
            t += d + pause
            print(f"{sc['id']}:{li} {d:5.2f}s  {text[:60]}", file=sys.stderr)
        if sc["id"] == "cold_open":
            track.append(np.zeros(int(TITLE_CARD * SR), np.float32)); t += TITLE_CARD
        elif si < len(script["scenes"]) - 1:
            track.append(np.zeros(int(SCENE_GAP / 2 * SR), np.float32)); t += SCENE_GAP / 2
        scenes.append({"id": sc["id"], "chapter": sc["chapter"], "t0": round(max(0, s0), 3), "lines": lines})
    track.append(np.zeros(int(END_CARD * SR), np.float32)); t += END_CARD
    for i, s in enumerate(scenes):
        s["t1"] = scenes[i + 1]["t0"] if i + 1 < len(scenes) else round(t, 3)
    # title card occupies the tail of the cold open
    scenes[0]["title_t0"] = round(scenes[0]["lines"][-1]["t1"] + 0.6, 3)

    narr = np.concatenate(track)
    peak = np.abs(narr).max()
    narr = narr / peak * 0.89
    sf.write(os.path.join(ROOT, "public/narration.wav"), narr, SR)
    gen = os.path.join(ROOT, "src/generated")
    os.makedirs(gen, exist_ok=True)
    tl = {"fps": 30, "duration": round(t, 3), "scenes": scenes}
    json.dump(tl, open(os.path.join(gen, "timeline.json"), "w"), indent=1)
    write_srt(scenes, os.path.join(ROOT, "out_subtitles.srt"))
    print(f"total {t/60:.2f} min", file=sys.stderr)


def trim(x, thr=0.008):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    a, b = max(0, idx[0] - int(0.03 * SR)), min(len(x), idx[-1] + int(0.08 * SR))
    y = x[a:b].astype(np.float32)
    f = int(0.01 * SR)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y


def ts(s):
    h, m = int(s // 3600), int(s % 3600 // 60)
    return f"{h:02d}:{m:02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}"


def write_srt(scenes, path):
    out, n = [], 1
    for sc in scenes:
        for ln in sc["lines"]:
            words = ln["text"].split()
            # split long lines into ~12-word chunks, timed by character share
            chunks, cur = [], []
            for w in words:
                cur.append(w)
                if len(cur) >= 12 or re.search(r"[.?!]$", w) and len(cur) >= 5:
                    chunks.append(cur); cur = []
            if cur:
                chunks.append(cur)
            total = sum(len(" ".join(c)) for c in chunks)
            t = ln["t0"]
            for c in chunks:
                d = (ln["t1"] - ln["t0"]) * len(" ".join(c)) / total
                out.append(f"{n}\n{ts(t)} --> {ts(t + d)}\n{' '.join(c)}\n"); n += 1; t += d
    open(path, "w").write("\n".join(out))


if __name__ == "__main__":
    main()
