#!/usr/bin/env python3
"""script.json + public/audio/lineNN.mp3/.words.json ->
   public/audio/mix.wav (voice + soft music + sfx, -14 LUFS) and src/timeline.json.

Subtitle words (text_sub, with digits) are aligned to the spoken words
(text_voice, numbers in words) so the karaoke highlight follows the audio.
"""
import difflib
import json
import os
import re
import subprocess
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(HERE, "public", "audio")
SR = 48000
LEAD = 0.35      # silence before the first line (hook lands < 1 s)
GAP = 0.28       # pause between lines
TAIL = 2.2       # hold after the last line
LEO_FX = "aecho=0.8:0.85:9:0.16,highpass=f=70"


def norm(t):
    t = t.lower().replace("ё", "е")
    return re.sub(r"[^\w]", "", t)


def decode(path, fx=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if fx:
        cmd += ["-af", fx]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)


def sub_tokens(text):
    text = re.sub(r"(\d) (\d{3})", "\\1\u00a0\\2", text)
    toks = []
    for t in text.split(' '):
        if not t:
            continue
        if toks and not norm(t):      # lone dash etc. -> glue to previous word
            toks[-1] += " " + t
        else:
            toks.append(t)
    return toks


def align(sub, voice):
    """Map each subtitle token to (t0, t1) using the spoken word timings."""
    a = [norm(t) for t in sub]
    b = [norm(w["w"]) for w in voice]
    out = [None] * len(sub)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                out[i1 + k] = (voice[j1 + k]["t0"], voice[j1 + k]["t1"])
        elif op == "replace":
            s, e = voice[j1]["t0"], voice[j2 - 1]["t1"]
            n = i2 - i1
            for k in range(n):
                out[i1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
        # 'insert' (spoken but not shown) is ignored; 'delete' handled below
    last = voice[0]["t0"] if voice else 0
    for k in range(len(out)):
        if out[k] is None:
            out[k] = (last, last)
        last = out[k][1]
    return out


def tone(freq, dur, amp, attack=0.01, decay=None):
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / attack) * np.exp(-t / (decay or dur / 3))
    return (amp * env * np.sin(2 * np.pi * freq * t)).astype(np.float32)


def music(total):
    """Soft ambient pad (Am - F - C - G, 4 s each) + slow sparkles. Self-synthesised."""
    n = int(total * SR)
    t = np.arange(n) / SR
    chords = [[110.0, 164.81, 220.0, 261.63], [87.31, 130.81, 174.61, 220.0],
              [130.81, 196.0, 261.63, 329.63], [98.0, 146.83, 196.0, 246.94]]
    out = np.zeros(n, np.float32)
    seg = 4.0
    for ci in range(int(total / seg) + 1):
        ch = chords[ci % 4]
        s = int(ci * seg * SR)
        L = int((seg + 1.5) * SR)
        tt = np.arange(L) / SR
        env = np.minimum(1, tt / 1.2) * np.minimum(1, np.maximum(0, (seg + 1.5 - tt) / 1.5))
        blk = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2 * tt + 0.7) for f in ch)
        blk = (blk * env * 0.05).astype(np.float32)
        e = min(n, s + L)
        out[s:e] += blk[: e - s]
    rng = np.random.default_rng(7)
    for ts in np.arange(1.0, total - 1, 1.7):
        f = rng.choice([880, 987.77, 1174.66, 1318.51, 1760])
        s = int(ts * SR)
        blk = tone(f, 1.2, 0.035, attack=0.005, decay=0.35)
        out[s:s + len(blk)] += blk[: n - s]
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t)
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (total - t) / 2.0)
    return (out * lfo * fade).astype(np.float32)


def rms_db(x):
    x = x[np.abs(x) > 1e-4]
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def main():
    script = json.load(open(os.path.join(HERE, "script.json"), encoding="utf-8"))
    clips, lines, t = [], [], LEAD
    for i, line in enumerate(script):
        base = os.path.join(AUD, f"line{i:02d}")
        pcm = decode(base + ".mp3", LEO_FX if line["speaker"] == "leo" else None)
        # trim edge-tts leading/trailing silence so pauses are controlled here
        nz = np.nonzero(np.abs(pcm) > 0.004)[0]
        head = max(0, nz[0] - int(0.03 * SR)) if len(nz) else 0
        tail = min(len(pcm), nz[-1] + int(0.08 * SR)) if len(nz) else len(pcm)
        pcm = pcm[head:tail]
        off = head / SR
        voice = json.load(open(base + ".words.json", encoding="utf-8"))
        for w in voice:
            w["t0"] = round(w["t0"] - off + t, 3)
            w["t1"] = round(w["t1"] - off + t, 3)
        toks = sub_tokens(line["text_sub"])
        times = align(toks, voice)
        words = [{"w": w, "t0": round(a, 3), "t1": round(b, 3)} for w, (a, b) in zip(toks, times)]
        dur = len(pcm) / SR
        tag = line.get("tag")
        if tag:
            hit = next((v["t0"] for v in voice if norm(v["w"]).startswith(norm(tag["at"]))), t + 0.3)
            tag = {**tag, "t": round(hit, 3)}
        lines.append({"i": i, "speaker": line["speaker"], "cue": line["scene_cue"],
                      "start": round(t, 3), "end": round(t + dur, 3), "words": words, "tag": tag})
        clips.append((t, pcm))
        t += dur + GAP
    total = t - GAP + TAIL
    n = int(total * SR)
    vox = np.zeros(n, np.float32)
    for s, pcm in clips:
        a = int(s * SR)
        vox[a:a + len(pcm)] += pcm[: n - a]
    # music 20 dB under the voice
    mus = music(total)
    mus *= 10 ** ((rms_db(vox) - 20 - rms_db(mus)) / 20)
    # sfx: soft "pop" on every infographic tag, whoosh on the ISS pass
    sfx = np.zeros(n, np.float32)
    for L in lines:
        if L["tag"]:
            s = int(L["tag"]["t"] * SR)
            chirp = tone(660, 0.25, 0.12, 0.003, 0.05) + tone(1320, 0.25, 0.06, 0.003, 0.08)
            sfx[s:s + len(chirp)] += chirp[: n - s]
        if L["cue"] == "iss_pass":
            s = int((L["start"] + 2.6) * SR)
            L2 = int(2.4 * SR)
            noise = np.random.default_rng(3).standard_normal(L2).astype(np.float32)
            k = np.ones(40) / 40
            noise = np.convolve(noise, k, "same")
            env = np.sin(np.pi * np.arange(L2) / L2) ** 2
            w = (noise * env * 0.08).astype(np.float32)
            sfx[s:s + L2] += w[: n - s]
    mix = vox + mus + sfx
    raw = os.path.join(AUD, "mix_raw.wav")
    with wave.open(raw, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    # two-pass loudnorm to -14 LUFS, true peak -1.5 dBTP
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af",
                           "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rfind("{"):meas.rfind("}") + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", af, "-ar", str(SR), "-ac", "2",
                    os.path.join(AUD, "mix.wav")], check=True)
    os.remove(raw)
    # top-up: loudnorm in linear mode can stop short of the target; trim gain to -14 LUFS exactly
    mix_p = os.path.join(AUD, "mix.wav")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", mix_p, "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    li = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
    if abs(li + 14) > 0.3:
        tmp = mix_p + ".tmp.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mix_p, "-af",
                        f"volume={-14 - li:.2f}dB,alimiter=limit=0.84:level=false", tmp], check=True)
        os.replace(tmp, mix_p)
    json.dump({"fps": 30, "total": round(total, 3), "lines": lines},
              open(os.path.join(HERE, "src", "timeline.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"total {total:.2f}s, {len(lines)} lines")


if __name__ == "__main__":
    main()
