"""MIRROWL narration: storyboard.json -> narration.wav + timeline.json (scene and word timings).

    .venv/bin/python -I Engine/scripts/narrate.py Projects/<slug>            # Kokoro (free, local)
    .venv/bin/python -I Engine/scripts/narrate.py Projects/<slug> --voice bm_fable --speed 0.95

Per scene: synthesise, then Whisper transcribes it with word
timestamps. The script's own words are aligned to what Whisper heard, so captions show the script's
spelling ("1929", "$4.2B") at the times they were actually spoken. Words Whisper did not hear are
reported: that is the QC gate for mispronounced or skipped lines.

Writes into the project folder:
  audio/narration.wav     mono 48 kHz, scenes back to back with the storyboard's pauses
  timeline.json           {"scenes":[{"id","t0","t1","words":[{"w","t0","t1"}]}], "duration"}
  qc/narration_report.txt word match rate per scene + every miss
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]  # MIRROWL/
MODELS = ROOT / '.models'
SR = 48000

# Spoken forms the TTS must use. Verified with Whisper: "Mirrowl" / "Mirr-owl" are heard as
# "Meryl" / "morale"; only "Mirror Owl" is heard correctly (bm_george, am_michael).
LEXICON = {'MIRROWL': 'Mirror Owl', 'Mirrowl': 'Mirror Owl'}
DEFAULT_VOICE = 'am_michael'  # best-graded US male voice in Kokoro v1.0 (VOICES.md: C+)


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))


def resample(x: np.ndarray, sr_in: int, sr_out: int) -> np.ndarray:
    if sr_in == sr_out:
        return x.astype(np.float32)
    n = int(round(len(x) * sr_out / sr_in))
    return np.interp(np.linspace(0, len(x), n, endpoint=False), np.arange(len(x)), x).astype(np.float32)


def spoken_form(text: str) -> str:
    for k, v in LEXICON.items():
        text = re.sub(rf'\b{k}\b', v, text)
    return text


def tts_kokoro(text: str, voice: str, speed: float) -> np.ndarray:
    from kokoro_onnx import Kokoro
    global _K
    if '_K' not in globals():
        _K = Kokoro(str(MODELS / 'kokoro/kokoro-v1.0.onnx'), str(MODELS / 'kokoro/voices-v1.0.bin'))
    lang = 'en-gb' if voice.startswith('b') else 'en-us'
    samples, sr = _K.create(text, voice=voice, speed=speed, lang=lang)
    return resample(np.asarray(samples, dtype=np.float32), sr, SR)


def whisper_words(audio: np.ndarray):
    from faster_whisper import WhisperModel
    global _W
    if '_W' not in globals():
        _W = WhisperModel('small.en', device='cpu', compute_type='int8', download_root=str(MODELS / 'whisper'))
    a16 = resample(audio, SR, 16000)
    segs, _ = _W.transcribe(a16, language='en', word_timestamps=True, beam_size=5, vad_filter=False)
    out = []
    for s in segs:
        for w in s.words or []:
            for part in w.word.strip().split():
                out.append({'w': part, 't0': float(w.start), 't1': float(w.end)})
    return out


def align(script_words, heard):
    """Give every script word a time, using what Whisper heard. Returns (timed words, misses)."""
    a = [norm(w) for w in script_words]
    b = [norm(h['w']) for h in heard]
    times = [None] * len(a)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i0, i1, j0, j1 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(i1 - i0):
                times[i0 + k] = (heard[j0 + k]['t0'], heard[j0 + k]['t1'])
        elif tag == 'replace' and j1 > j0:
            # e.g. "1929" heard as "nineteen twenty nine": spread the span evenly
            t0, t1 = heard[j0]['t0'], heard[j1 - 1]['t1']
            n = i1 - i0
            for k in range(n):
                times[i0 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
    misses = [script_words[i] for i, t in enumerate(times) if t is None]
    # interpolate anything still missing between neighbours
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + 0.3)
            times[i] = (prev, max(prev + 0.05, nxt))
    words = [{'w': w, 't0': round(t[0], 3), 't1': round(t[1], 3)} for w, t in zip(script_words, times)]
    matched = sum(1 for tag, i0, i1, *_ in sm.get_opcodes() if tag == 'equal' for _ in range(i1 - i0))
    return words, misses, matched / max(len(a), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--voice', default=None, help='Kokoro voice id (default: storyboard.voice or am_michael)')
    ap.add_argument('--speed', type=float, default=None)
    args = ap.parse_args()

    proj = Path(args.project).resolve()
    sb = json.loads((proj / 'storyboard.json').read_text())
    voice = args.voice or sb.get('voice', {}).get('id', DEFAULT_VOICE)
    speed = args.speed or sb.get('voice', {}).get('speed', 1.0)
    lead = float(sb.get('voice', {}).get('leadIn', 0.25))
    (proj / 'audio').mkdir(exist_ok=True)
    (proj / 'qc').mkdir(exist_ok=True)

    track = [np.zeros(int(lead * SR), np.float32)]
    t = lead
    scenes, report = [], []
    for sc in sb['scenes']:
        text = sc.get('narration', '').strip()
        pause = float(sc.get('pauseAfter', 0.35))
        if not text:
            dur = float(sc.get('duration', 2.0))
            track.append(np.zeros(int(dur * SR), np.float32))
            scenes.append({'id': sc['id'], 't0': round(t, 3), 't1': round(t + dur, 3), 'words': []})
            t += dur
            continue
        spoken = sc.get('spoken') or spoken_form(text)  # optional TTS-only spelling ("nineteen twenty-nine")
        audio = tts_kokoro(spoken, voice, speed)
        heard = whisper_words(audio)
        words, _, _ = align(text.split(), heard)          # caption timing: display spelling
        _, misses, rate = align(spoken.split(), heard)    # QC: did the voice say what it was given?
        dur = len(audio) / SR
        track.append(audio)
        track.append(np.zeros(int(pause * SR), np.float32))
        scenes.append({
            'id': sc['id'], 't0': round(t, 3), 't1': round(t + dur + pause, 3),
            'words': [{**w, 't0': round(w['t0'] + t, 3), 't1': round(w['t1'] + t, 3)} for w in words],
        })
        report.append(f"{sc['id']:<14} {dur:5.2f}s  match {rate*100:5.1f}%  heard: {' '.join(h['w'] for h in heard)}")
        if misses:
            report.append(f"{'':<14} NOT HEARD: {' '.join(misses)}")
        print(report[-1] if not misses else report[-2] + '\n' + report[-1], flush=True)
        t += dur + pause

    out = np.concatenate(track)
    peak = float(np.abs(out).max()) or 1.0
    out = out / peak * 10 ** (-3 / 20)  # peak -3 dBFS; loudness is set at the final mix
    sf.write(proj / 'audio' / 'narration.wav', out, SR, subtype='PCM_24')
    timeline = {'voice': voice, 'speed': speed, 'duration': round(t, 3), 'scenes': scenes}
    (proj / 'timeline.json').write_text(json.dumps(timeline, indent=1))
    (proj / 'qc' / 'narration_report.txt').write_text('\n'.join(report) + '\n')
    print(f'\nnarration {t:.2f}s -> {proj / "audio/narration.wav"}')


if __name__ == '__main__':
    sys.exit(main())
