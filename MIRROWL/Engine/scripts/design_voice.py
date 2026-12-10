"""Design a new MIRROWL brand voice from a text description (Qwen3-TTS VoiceDesign, Apache-2.0).

    .venv-qwen/bin/python -I Engine/scripts/design_voice.py design_D "A calm, low American male narrator..."
    .venv-qwen/bin/python -I Engine/scripts/design_voice.py design_D "..." --takes 3   # pick the best take by ear

Writes Audio/voice/brand/<name>_ref.flac (take 1) or <name>_take<N>_ref.flac (several takes) and records
the description in Audio/voice/brand/designs.json. Voice design is random: the same description gives a
different voice each time, so the chosen reference file IS the voice. Keep it in git; never regenerate it.
The voice is synthetic and belongs to no real person; do not describe or imitate a real person's voice.
"""
import argparse
import json
from pathlib import Path

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / 'Audio' / 'voice' / 'brand'
MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('name')
    ap.add_argument('description')
    ap.add_argument('--takes', type=int, default=1)
    a = ap.parse_args()
    torch.set_num_threads(4)
    meta_path = BRAND / 'designs.json'
    meta = json.loads(meta_path.read_text())
    ref_text = meta['ref_text']
    model = Qwen3TTSModel.from_pretrained(MODEL, device_map='cpu', dtype=torch.float32)
    for n in range(1, a.takes + 1):
        torch.manual_seed(n)
        wavs, sr = model.generate_voice_design(text=ref_text, instruct=a.description, language='English')
        name = a.name if a.takes == 1 else f'{a.name}_take{n}'
        sf.write(BRAND / f'{name}_ref.flac', wavs[0], sr)
        meta['designs'][name] = a.description
        print(f'{name}: {len(wavs[0]) / sr:.1f}s -> {BRAND / (name + "_ref.flac")}', flush=True)
    meta_path.write_text(json.dumps(meta, indent=1) + '\n')


if __name__ == '__main__':
    main()
