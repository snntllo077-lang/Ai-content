#!/usr/bin/env python3
"""edge-tts wrapper: one line -> mp3 + word timings (JSON).

Works behind a TLS-re-terminating proxy: edge-tts pins certifi's bundle,
so we rebuild its SSL context from SSL_CERT_FILE when that is set.

Usage:
  python3 tts.py --voice ru-RU-DmitryNeural --rate=-5% --pitch=+0Hz \
      --text "Привет, я Лео." --out leo_01.mp3
  -> leo_01.mp3 + leo_01.words.json  [{"w": "Привет,", "t0": 0.10, "t1": 0.55}, ...]
"""
import argparse
import asyncio
import json
import os
import ssl
import sys
import time

import edge_tts
import edge_tts.communicate as _comm
import edge_tts.network as _net

_ca = os.environ.get("SSL_CERT_FILE")
if _ca and os.path.exists(_ca):
    _ctx = ssl.create_default_context(cafile=_ca)
    _net.SSL_CTX = _ctx
    if hasattr(_comm, "SSL_CTX"):
        _comm.SSL_CTX = _ctx


# ru-RU-DmitryNeural intermittently closes the socket on multi-word lines
# (seen 2026-11); this multilingual male voice reads Russian reliably.
FALLBACK = {"ru-RU-DmitryNeural": "en-US-AndrewMultilingualNeural"}


async def synth(text, voice, rate, pitch, volume, out):
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch,
                               volume=volume, boundary="WordBoundary")
    words = []
    with open(out, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                t0 = chunk["offset"] / 1e7
                words.append({"w": chunk["text"], "t0": round(t0, 3),
                              "t1": round(t0 + chunk["duration"] / 1e7, 3)})
    return words


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--text", required=True)
    p.add_argument("--voice", default="ru-RU-DmitryNeural")
    p.add_argument("--rate", default="+0%")
    p.add_argument("--pitch", default="+0Hz")
    p.add_argument("--volume", default="+0%")
    p.add_argument("--out", required=True)
    p.add_argument("--fallback-voice", default=None,
                   help="used if --voice keeps failing (default: Dmitry -> "
                        "en-US-AndrewMultilingualNeural)")
    p.add_argument("--retries", type=int, default=3)
    a = p.parse_args()
    fb = a.fallback_voice or FALLBACK.get(a.voice)
    voices = [a.voice] * a.retries + ([fb] if fb else [])
    words, last = None, None
    for i, v in enumerate(voices):
        try:
            words = asyncio.run(synth(a.text, v, a.rate, a.pitch, a.volume, a.out))
            if v != a.voice:
                print(f"NOTE: {a.voice} failed, used fallback {v}", file=sys.stderr)
            break
        except edge_tts.exceptions.EdgeTTSException as e:
            last = e
            time.sleep(1.5 * (i + 1))
    if words is None:
        raise SystemExit(f"TTS failed for all voices {voices}: {last}")
    base = os.path.splitext(a.out)[0]
    with open(base + ".words.json", "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=1)
    print(f"{a.out}: {len(words)} words", file=sys.stderr)


if __name__ == "__main__":
    main()
