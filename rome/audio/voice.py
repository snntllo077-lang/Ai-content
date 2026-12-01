"""Kai va Leo ovozi (o'zbekcha neyron TTS, Microsoft Edge) -> rome/voice/*.mp3 + rome/js/voice.js

  python3 rome/audio/voice.py           # yetishmayotgan satrlarni generatsiya qiladi (kesh: rome/voice/)
  python3 rome/audio/voice.py --force   # hammasini qaytadan

voice.js har bir satr uchun: audio uzunligi (timeline shu bo'yicha quriladi) va
60 fps ovoz konverti (qahramon og'zi shu bo'yicha ochiladi).
"""
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VDIR = os.path.join(ROOT, "voice")
OUT = os.path.join(ROOT, "out", "voice")
SR = 48000
os.makedirs(VDIR, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

# Kai — bola: yumshoq ayol ovozi, biroz baland va tezroq. Leo — erkak, xotirjam.
VOICES = {
    "kai": dict(voice="uz-UZ-MadinaNeural", rate="+6%", pitch="+28Hz"),
    "leo": dict(voice="uz-UZ-SardorNeural", rate="-4%", pitch="-4Hz"),
}

# Raqamlarni so'z bilan (TTS to'g'ri o'qishi uchun)
NUM = [
    ("235-yildan 284-yilgacha", "ikki yuz o‘ttiz beshinchi yildan ikki yuz sakson to‘rtinchi yilgacha"),
    ("117-yil", "bir yuz o‘n yettinchi yil"),
    ("270-yillarga", "ikki yuz yetmishinchi yillarga"),
    ("395-yilda", "uch yuz to‘qson beshinchi yilda"),
    ("376-yilda", "uch yuz yetmish oltinchi yilda"),
    ("455-yilda", "to‘rt yuz ellik beshinchi yilda"),
    ("1453-yilgacha", "bir ming to‘rt yuz ellik uchinchi yilgacha"),
    ("5 million", "besh million"),
    ("60 milliondan", "oltmish milliondan"),
    ("5 foizdan", "besh foizdan"),
]


def say(text):
    s = text
    for a, b in NUM:
        s = s.replace(a, b)
    if re.search(r"\d", s):
        sys.exit(f"raqam so'z bilan yozilmagan: {s}")
    # rasmiy o'zbek lotin imlosi: oʻ gʻ (U+02BB), tutuq belgisi ʼ (U+02BC)
    s = s.replace("o‘", "oʻ").replace("g‘", "gʻ").replace("O‘", "Oʻ").replace("G‘", "Gʻ").replace("’", "ʼ")
    s = s.replace(" — ", ", ").replace("—", ", ")
    return s


def lines():
    subprocess.run(["node", os.path.join(ROOT, "render.mjs"), "--timeline"], check=True, capture_output=True)
    tl = json.load(open(os.path.join(ROOT, "out", "timeline.json")))
    return tl["lines"]


async def tts(text, who, path):
    import certifi
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca):  # agent proksi TLS'ni qayta imzolaydi
        certifi.where = lambda: ca
    import edge_tts
    v = VOICES[who]
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, v["voice"], rate=v["rate"], pitch=v["pitch"], proxy=os.environ.get("HTTPS_PROXY")).save(path)
            return
        except Exception as e:  # tarmoq uzilishi — qayta urinish
            if attempt == 3:
                raise
            await asyncio.sleep(2 * (attempt + 1))


def decode(path):
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def trim(x, thr_db=-42, pad=0.03):
    fr = int(0.01 * SR)
    n = len(x) // fr
    rms = np.sqrt((x[: n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    on = np.where(20 * np.log10(rms / (rms.max() + 1e-9)) > thr_db)[0]
    if len(on) == 0:
        return x
    a = max(0, on[0] * fr - int(pad * SR))
    b = min(len(x), (on[-1] + 1) * fr + int(pad * SR))
    y = x[a:b].copy()
    f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y


def envelope(x):
    """60 fps og'iz konverti 0..100 (nutq diapazoni 250-3500 Hz)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < 250) | (f > 3500)] = 0
    y = np.fft.irfft(X, len(x))
    hop = SR // 60
    n = int(np.ceil(len(y) / hop))
    y = np.pad(y, (0, n * hop - len(y)))
    rms = np.sqrt((y.reshape(n, hop) ** 2).mean(1))
    ref = np.percentile(rms, 92) + 1e-9
    e = np.clip(rms / ref, 0, 1.2)
    e = np.where(e < 0.12, 0, e)  # pauzalarda og'iz yopiq
    # silliqlash (1 kadr oldinga/orqaga)
    e = np.convolve(e, [0.25, 0.5, 0.25], mode="same")
    return [int(round(v * 100)) for v in np.clip(e, 0, 1)]


def write_wav(path, x):
    import wave
    y = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


def main():
    force = "--force" in sys.argv
    L = lines()
    out = {}
    todo = []
    for l in L:
        txt = say(l["text"])
        h = hashlib.sha1((json.dumps(VOICES[l["who"]], sort_keys=True) + txt).encode()).hexdigest()[:10]
        name = f"{l['idx']:02d}_{l['who']}_{h}"
        mp3 = os.path.join(VDIR, name + ".mp3")
        # eski nomdagi keshni tozalash
        for f in os.listdir(VDIR):
            if f.startswith(f"{l['idx']:02d}_") and f != name + ".mp3":
                os.remove(os.path.join(VDIR, f))
        if force or not os.path.exists(mp3) or os.path.getsize(mp3) == 0:
            todo.append((txt, l["who"], mp3))
        out[l["who"] + "|" + l["text"]] = name

    async def run():
        sem = asyncio.Semaphore(4)

        async def one(a):
            async with sem:
                await tts(*a)
                print("  tts:", os.path.basename(a[2]))
        await asyncio.gather(*(one(a) for a in todo))
    if todo:
        print(f"{len(todo)} satr generatsiya qilinmoqda...")
        asyncio.run(run())

    data = {}
    total = 0
    for key, name in out.items():
        x = trim(decode(os.path.join(VDIR, name + ".mp3")))
        x = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1  # bir xil daraja (~-20 dBFS RMS)
        x = np.clip(x, -0.98, 0.98)
        write_wav(os.path.join(OUT, name + ".wav"), x)
        dur = len(x) / SR
        total += dur
        data[key] = {"file": name, "dur": round(dur, 3), "env": envelope(x)}
    js = "// Avtomatik: python3 rome/audio/voice.py. Satr -> audio davomiyligi va 60 fps og'iz konverti.\n"
    js += "(typeof window !== 'undefined' ? window : globalThis).VOICE = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "js", "voice.js"), "w").write(js)
    print(f"voice.js: {len(data)} satr, jami nutq {total:.1f} s")


if __name__ == "__main__":
    main()
