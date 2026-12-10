"""Qwen3-TTS worker for narrate.py (runs in MIRROWL/.venv-qwen, which has torch).

Two modes:
  preset  a built-in Qwen3-TTS speaker (MIRROWL default: "ryan") with a natural-language style
          instruction, model Qwen3-TTS-12Hz-<size>-CustomVoice. The timbre is fixed by the model,
          so it is identical across scenes and videos.
  clone   a MIRROWL brand voice designed by design_voice.py (Audio/voice/brand/<id>_ref.flac),
          cloned for every line with Qwen3-TTS-12Hz-<size>-Base.

Protocol (one JSON object per line):
  stdout  {"ready": true}                                   once the model is loaded
  stdin   {"text": "...", "seed": 1, "out": "/path.wav", "style": "..."}   (style: preset mode only)
  stdout  {"ok": true, "out": "/path.wav", "sr": 24000}     or {"ok": false, "error": "..."}

Weights: Apache-2.0, cached by huggingface_hub.
"""
import argparse
import json
import sys

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--speaker', help='preset mode: built-in speaker, e.g. ryan')
    ap.add_argument('--ref', help='clone mode: reference clip of the brand voice')
    ap.add_argument('--ref-text', help='clone mode: exact words spoken in the reference clip')
    ap.add_argument('--size', default='0.6B', choices=['0.6B', '1.7B'])
    ap.add_argument('--threads', type=int, default=4)
    a = ap.parse_args()
    proto = sys.stdout          # protocol channel; libraries print their own chatter to stdout,
    sys.stdout = sys.stderr     # so send everything else to stderr
    say = lambda obj: (proto.write(json.dumps(obj) + '\n'), proto.flush())
    torch.set_num_threads(a.threads)

    kind = 'CustomVoice' if a.speaker else 'Base'
    model = Qwen3TTSModel.from_pretrained(f'Qwen/Qwen3-TTS-12Hz-{a.size}-{kind}', device_map='cpu', dtype=torch.float32)
    prompt = None if a.speaker else model.create_voice_clone_prompt(ref_audio=a.ref, ref_text=a.ref_text)
    say({'ready': True})

    for line in sys.stdin:
        if not line.strip():
            continue
        job = json.loads(line)
        try:
            torch.manual_seed(int(job.get('seed', 1)))
            if a.speaker:
                wavs, sr = model.generate_custom_voice(text=job['text'], language='English', speaker=a.speaker,
                                                       instruct=job.get('style') or '')
            else:
                wavs, sr = model.generate_voice_clone(text=job['text'], language='English', voice_clone_prompt=prompt)
            sf.write(job['out'], wavs[0], sr)
            say({'ok': True, 'out': job['out'], 'sr': sr})
        except Exception as e:  # report and keep serving
            say({'ok': False, 'error': f'{type(e).__name__}: {e}'})


if __name__ == '__main__':
    main()
