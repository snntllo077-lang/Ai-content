"""MIRROWL narration: storyboard.json -> narration.wav + timeline.json (scene and word timings).

    .venv/bin/python -I Engine/scripts/narrate.py Projects/<slug>                 # storyboard.voice / brand default
    .venv/bin/python -I Engine/scripts/narrate.py Projects/<slug> --engine kokoro --voice am_michael

Engines (all free, local, commercial use allowed; comparison in Audio/voice/VOICE_TEST.md):
  qwen        BRAND DEFAULT. Qwen3-TTS (Apache-2.0), 1.7B model, ~5x slower than real time on CPU.
              voice "ryan" (or any built-in speaker): preset timbre + a style instruction
              (storyboard voice.style, per-scene "style" overrides it). Voice chosen by ear 2026-12-10;
              1.7B + brisk natural style since 2026-12-11. voice.size "0.6B" is faster (~3.4x) but
              ignores style instructions (qwen_tts drops them for that model).
              voice.takes: clean takes heard per line, the tightest kept. voice.gap [max, keep]: with a
              tempo, pauses inside a line longer than max are cut to keep (default [0.36, 0.24]).
              voice "design_X": a MIRROWL voice designed by design_voice.py, cloned from
              Audio/voice/brand/design_X_ref.flac.
              Random sampling: a scene is re-generated with another seed (up to 4 takes, best
              kept) when a word is missing or added, when there is junk before the first word,
              when the read is dragged (< 1.6 words/s) or when a statement sounds like a question.
              Silences longer than 0.6 s inside a line are shortened to 0.45 s.
              Takes are cached in audio/takes/: a re-run only synthesises lines that changed.
  supertonic  Supertonic-3 (OpenRAIL-M). ~4x faster than real time. Voices M1-M5, F1-F5. Good for drafts.
  kokoro      Kokoro-82M (Apache-2.0). ~4x faster than real time. Voices am_michael, af_heart, ...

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
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]  # MIRROWL/
MODELS = ROOT / '.models'
SR = 48000

# Spoken forms the TTS must use. Verified with Whisper: "Mirrowl" / "Mirr-owl" are heard as
# "Meryl" / "morale"; only "Mirror Owl" is heard correctly (bm_george, am_michael).
LEXICON = {'MIRROWL': 'Mirror Owl', 'Mirrowl': 'Mirror Owl'}
DEFAULT_ENGINE = 'qwen'
DEFAULT_VOICE = {'qwen': 'ryan', 'supertonic': 'M1', 'kokoro': 'am_michael'}
# The MIRROWL narrator since 2026-12-11 (owner asked for a more realistic, faster voice): the 1.7B model, which
# follows the style line (the 0.6B model drops it), reading briskly and naturally. 1.7B ~5x slower than real time.
DEFAULT_STYLE = ('Confident American narrator of a fast-paced YouTube Short. Quick, energetic, warm and natural '
                 'delivery, crisp emphasis, short pauses.')
DEFAULT_SIZE = '1.7B'
QWEN_PRESETS = {'aiden', 'dylan', 'eric', 'ono_anna', 'ryan', 'serena', 'sohee', 'uncle_fu', 'vivian'}
BRAND_VOICES = ROOT / 'Audio' / 'voice' / 'brand'
QWEN_PY = ROOT / '.venv-qwen' / 'bin' / 'python'
MAX_TAKES = 4        # stochastic engines only
MIN_MATCH = 0.95     # word-match rate below which a stochastic take is retried
MAX_GAP = 0.6        # silence inside a line longer than this is shortened to KEEP_GAP
KEEP_GAP = 0.45
MAX_LEAD = 0.6       # s of sound before the first recognised word: junk, the take is rejected
MIN_WPS = 1.6        # slower than this (words/s) sounds dragged: the take is retried


CLAIM_ID = re.compile(r'\s*\[[A-Z]+\d+\]')  # [C1], [H1], [A1]: research-ledger ids, never spoken or captioned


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


def infer_engine(voice_id) -> str:
    """Storyboards written before engines existed name only a voice id."""
    if not voice_id:
        return DEFAULT_ENGINE
    if re.fullmatch(r'[ab][fm]_\w+', voice_id):
        return 'kokoro'
    if re.fullmatch(r'[MF][1-5]', voice_id):
        return 'supertonic'
    return 'qwen'


def tts_kokoro(text: str, voice: str, speed: float) -> np.ndarray:
    from kokoro_onnx import Kokoro
    global _K
    if '_K' not in globals():
        _K = Kokoro(str(MODELS / 'kokoro/kokoro-v1.0.onnx'), str(MODELS / 'kokoro/voices-v1.0.bin'))
    lang = 'en-gb' if voice.startswith('b') else 'en-us'
    samples, sr = _K.create(text, voice=voice, speed=speed, lang=lang)
    return resample(np.asarray(samples, dtype=np.float32), sr, SR)


def tts_supertonic(text: str, voice: str, speed: float) -> np.ndarray:
    from supertonic import TTS
    global _ST
    if '_ST' not in globals():
        _ST = TTS(auto_download=True)
    wav, _ = _ST.synthesize(text=text, voice_style=_ST.get_voice_style(voice_name=voice),
                            total_steps=12, speed=speed, lang='en')
    return resample(np.asarray(wav, dtype=np.float32).reshape(-1), _ST.sample_rate, SR)


class QwenVoice:
    """Keeps one Qwen3-TTS worker process (in .venv-qwen) alive for the whole run."""

    def __init__(self, voice: str, size: str = '0.6B'):
        if not QWEN_PY.exists():
            sys.exit('Qwen engine not installed: run  bash MIRROWL/setup.sh')
        args = ['--size', size]
        if voice.lower() in QWEN_PRESETS:
            args += ['--speaker', voice.lower()]
        else:
            ref = BRAND_VOICES / f'{voice}_ref.flac'
            if not ref.exists():
                have = sorted(p.name[:-9] for p in BRAND_VOICES.glob('*_ref.flac'))
                sys.exit(f'voice "{voice}" is neither a Qwen preset ({", ".join(sorted(QWEN_PRESETS))}) '
                         f'nor a brand voice in {BRAND_VOICES} ({", ".join(have)})')
            ref_text = json.loads((BRAND_VOICES / 'designs.json').read_text())['ref_text']
            args += ['--ref', str(ref), '--ref-text', ref_text]
        self.tmp = Path(tempfile.mkdtemp(prefix='mirrowl-qwen-'))
        self.p = subprocess.Popen(
            [str(QWEN_PY), '-I', str(Path(__file__).with_name('tts_qwen_worker.py')), *args],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        if not self._reply().get('ready'):
            sys.exit('Qwen worker failed to start (see the error above)')
        self.n = 0

    def say(self, text: str, seed: int, style: str = '') -> np.ndarray:
        self.n += 1
        out = self.tmp / f'{self.n}.wav'
        self.p.stdin.write(json.dumps({'text': text, 'seed': seed, 'out': str(out), 'style': style}) + '\n')
        self.p.stdin.flush()
        r = self._reply()
        if not r.get('ok'):
            sys.exit(f'Qwen worker error: {r.get("error", "no reply")}')
        x, sr = sf.read(out, dtype='float32')
        return resample(x.mean(1) if x.ndim > 1 else x, sr, SR)

    def _reply(self) -> dict:
        for line in self.p.stdout:      # skip anything that is not a protocol line
            if line.startswith('{'):
                try:
                    return json.loads(line)
                except json.JSONDecodeError:
                    pass
        return {}

    def close(self):
        self.p.stdin.close()
        self.p.wait(timeout=30)


def trim(x: np.ndarray, margin: float = 0.06) -> np.ndarray:
    """Cut leading/trailing silence (scene gaps come from pauseAfter, not from the TTS)."""
    env = np.convolve(np.abs(x), np.ones(480) / 480, mode='same')
    loud = np.nonzero(env > 0.02 * (env.max() or 1))[0]
    if not len(loud):
        return x
    m = int(margin * SR)
    return x[max(0, loud[0] - m): loud[-1] + m]


def tighten(x: np.ndarray, max_gap: float = MAX_GAP, keep: float = KEEP_GAP) -> np.ndarray:
    """Shorten silences inside a line: the voice sometimes stops for 1-2 s mid-sentence.
    Silence = 20 ms frames more than 25 dB below the line's loud frames (95th percentile)."""
    hop = int(0.02 * SR)
    n = len(x) // hop
    if n < 3:
        return x
    db = 20 * np.log10(np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-9)
    silent = db < np.percentile(db, 95) - 25
    parts, last, i = [], 0, 0
    while i < n:
        if not silent[i]:
            i += 1
            continue
        j = i
        while j < n and silent[j]:
            j += 1
        if 0 < i and j < n and (j - i) * hop / SR > max_gap:
            half = int(keep / 2 * SR)
            parts.append(x[last:i * hop + half])
            last = j * hop - half
        i = j
    parts.append(x[last:])
    return np.concatenate(parts)


def said_len(token: str) -> int:
    """Words a token takes to say: Whisper writes "226" as one token, the voice says four words."""
    t = token.strip('.,;:!?\'"$%').replace(',', '')
    if not any(c.isdigit() for c in t):
        return 1
    whole, _, frac = t.partition('.')
    if not whole.isdigit():
        return max(1, len(t))
    n = int(whole)
    if n < 20 or (n < 100 and n % 10 == 0):
        k = 1
    elif n < 100:
        k = 2
    elif n < 1000:
        k = 2 + (said_len(str(n % 100)) if n % 100 else 0)
    else:
        k = 3                          # years and thousands: "nineteen ninety-nine"
    return k + (1 + len(frac) if frac.isdigit() else 0)


TEMPO_GAP = (0.36, 0.24)  # with voice.tempo: pauses inside a line longer than 0.36 s are cut to 0.24 s
BRISK_TAKES = 3           # with voice.tempo > 1: takes heard per line; the shortest clean one is kept


def stretch(x: np.ndarray, tempo: float) -> np.ndarray:
    """Speed a take up (tempo > 1) without changing the voice's pitch or formants (ffmpeg rubberband).
    Applied after the take is chosen, so the cached takes and their word checks stay valid."""
    if abs(tempo - 1.0) < 1e-3:
        return x
    p = subprocess.run(
        ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
         '-af', f'rubberband=tempo={tempo:.4f}:pitchq=quality:formant=preserved:transients=smooth',
         '-f', 'f32le', '-ar', str(SR), '-ac', '1', 'pipe:1'],
        input=np.ascontiguousarray(x, dtype=np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def take_issues(spoken: str, heard: list, audio: np.ndarray) -> list:
    """Problems the word match cannot see: junk before the first word, a dragged read, a question
    where the script has a statement."""
    if not heard:
        return ['nothing recognised']
    issues = []
    if heard[0]['t0'] > MAX_LEAD:
        issues.append(f"{heard[0]['t0']:.1f}s of sound before the first word")
    span = heard[-1]['t1'] - heard[0]['t0']
    said = sum(said_len(w['w']) for w in heard)
    if len(heard) >= 3 and said / max(span, 0.1) < MIN_WPS:
        issues.append(f"slow read ({said / max(span, 0.1):.1f} words/s)")
    if spoken.rstrip().endswith(('.', '!')) and heard[-1]['w'].endswith('?'):
        issues.append('sounds like a question')
    elif sum(w['w'].endswith('?') for w in heard) > spoken.count('?'):
        issues.append('a statement inside the line sounds like a question')
    return issues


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
                # Whisper splits decimals ("2" + ".2") and hyphenated words ("one" + "-fiftieth"):
                # join them back so they match the script's "2.2" / "one-fiftieth"
                if out and ((re.match(r'^[.,]\d', part) and re.search(r'\d$', out[-1]['w']))
                            or (re.match(r'^-\w', part) and re.search(r'\w$', out[-1]['w']))):
                    out[-1] = {**out[-1], 'w': out[-1]['w'] + part, 't1': float(w.end)}
                    continue
                out.append({'w': part, 't0': float(w.start), 't1': float(w.end)})
    return out


def extras(script_words, heard) -> list:
    """Heard words that match nothing in the script: fillers ("hmm"), repeats, invented words."""
    a = [norm(w) for w in script_words]
    b = [norm(h['w']) for h in heard]
    # Whisper writes "$25 million" as "25 million dollars" (and "%" as "percent"): not an added word
    unit = {'dollar', 'dollars'} if any('$' in w for w in script_words) else set()
    unit |= {'percent'} if any('%' in w for w in script_words) else set()
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    return [heard[j]['w'] for tag, i0, i1, j0, j1 in sm.get_opcodes() if tag == 'insert' for j in range(j0, j1)
            if b[j] and b[j] not in unit]


def parts(words: list) -> list:
    """Script words with hyphenated compounds split: ["pound-seconds"] -> ["pound", "seconds"]."""
    return [p for w in words for p in re.split(r'(?<=\w)-(?=\w)', w) if p]


def split_heard(heard: list) -> list:
    """The same split for what Whisper heard, sharing each compound's time evenly between its parts."""
    out = []
    for h in heard:
        ps = parts([h['w']])
        n = len(ps)
        for k, q in enumerate(ps):
            out.append({'w': q, 't0': h['t0'] + (h['t1'] - h['t0']) * k / n, 't1': h['t0'] + (h['t1'] - h['t0']) * (k + 1) / n})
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
    ap.add_argument('--engine', choices=sorted(DEFAULT_VOICE), default=None,
                    help='TTS engine (default: storyboard.voice.engine or kokoro)')
    ap.add_argument('--voice', default=None, help='voice id for the engine (default: storyboard.voice.id)')
    ap.add_argument('--speed', type=float, default=None, help='kokoro/supertonic only')
    args = ap.parse_args()

    proj = Path(args.project).resolve()
    sb = json.loads((proj / 'storyboard.json').read_text())
    sv = sb.get('voice', {})
    sb_engine = sv.get('engine') or infer_engine(sv.get('id'))
    engine = args.engine or sb_engine
    same_engine = sb_engine == engine
    voice = args.voice or (sv.get('id') if same_engine else None) or DEFAULT_VOICE[engine]
    speed = args.speed or sv.get('speed', 1.0)
    lead = float(sb.get('voice', {}).get('leadIn', 0.25))
    tempo = float(sv.get('tempo', 1.0))  # > 1: faster read, same voice (rubberband time-stretch per line)
    gap = tuple(sv.get('gap', TEMPO_GAP))   # with tempo: pauses inside a line longer than gap[0] are cut to gap[1]
    # clean takes heard per line before the tightest is kept (default: BRISK_TAKES with a tempo, else the first)
    want = int(sv.get('takes', BRISK_TAKES if tempo > 1 else 1))
    (proj / 'audio').mkdir(exist_ok=True)
    (proj / 'qc').mkdir(exist_ok=True)

    style = sv.get('style', DEFAULT_STYLE)
    # designed voices are cloned with the Base model, cached at 0.6B
    size = sv.get('size', DEFAULT_SIZE if voice.lower() in QWEN_PRESETS else '0.6B')
    if engine == 'qwen' and size == '0.6B' and voice.lower() in QWEN_PRESETS:
        # qwen_tts drops `instruct` for the 0.6B model: style lines are silently ignored there
        print('note: the 0.6B model ignores style instructions (voice.size "1.7B" follows them)', flush=True)
    qwen = QwenVoice(voice, size) if engine == 'qwen' else None

    cache = proj / 'audio' / 'takes'   # one wav per (engine, voice, style, text, seed): re-runs only redo what changed
    cache.mkdir(exist_ok=True)

    def synth(text: str, seed: int, scene_style: str = '') -> np.ndarray:
        key = json.dumps([engine, voice, size, scene_style or style if engine == 'qwen' else speed, text, seed, MAX_GAP, KEEP_GAP])
        f = cache / (hashlib.sha1(key.encode()).hexdigest()[:16] + '.wav')
        if f.exists():
            return sf.read(f, dtype='float32')[0]
        if engine == 'qwen':
            audio = tighten(trim(qwen.say(text, seed, scene_style or style)))
        elif engine == 'supertonic':
            audio = tighten(trim(tts_supertonic(text, voice, speed)))
        else:
            audio = tts_kokoro(text, voice, speed)
        sf.write(f, audio, SR, subtype='FLOAT')
        return audio

    print(f'engine {engine}  voice {voice}', flush=True)
    track = [np.zeros(int(lead * SR), np.float32)]
    t = lead
    scenes, report = [], []
    for sc in sb['scenes']:
        text = CLAIM_ID.sub('', sc.get('narration', '')).strip()
        pause = float(sc.get('pauseAfter', 0.35)) / tempo
        if not text:
            dur = float(sc.get('duration', 2.0))
            track.append(np.zeros(int(dur * SR), np.float32))
            scenes.append({'id': sc['id'], 't0': round(t, 3), 't1': round(t + dur, 3), 'words': []})
            t += dur
            continue
        spoken = sc.get('spoken') or spoken_form(text)  # optional TTS-only spelling ("nineteen twenty-nine")
        best, passing = None, []
        for take in range(1, (MAX_TAKES if engine == 'qwen' else 1) + 1):
            audio = synth(spoken, seed=take, scene_style=sc.get('style', ''))
            if tempo != 1.0:
                # sped up before it is heard: the take is chosen, checked and timed as it will be used
                audio = tighten(stretch(audio, tempo), *gap)
            heard = whisper_words(audio)
            # compared hyphen-split: "newton-seconds" matches whether Whisper writes it joined or as two words
            _, misses, rate = align(parts(spoken.split()), split_heard(heard))  # QC: did the voice say what it was given?
            extra = extras(parts(spoken.split()), split_heard(heard))           # ...and nothing else?
            issues = take_issues(spoken, heard, audio)          # ...and in a usable way?
            # a number is never allowed to slip: "226" heard as "206" is a factual error, not a 95 % match
            wrong_number = any(any(c.isdigit() for c in w) for w in misses + extra)
            score = rate - 0.05 * len(extra) - 0.1 * len(issues) - 0.5 * wrong_number
            clean = rate >= MIN_MATCH and not extra and not issues and not wrong_number
            if best is None or score > best[0]:
                best = (score, audio, heard, misses, rate, extra, take, issues)
            if clean:
                passing.append((len(audio), audio, heard, misses, rate, extra, take, issues))
                # hear `want` clean takes (a brisk read: BRISK_TAKES) and keep the tightest one
                if len(passing) >= want:
                    break
        if passing:
            best = (0.0,) + min(passing, key=lambda c: (-c[4], c[0]))[1:]  # best match first, then the tightest
        _, audio, heard, misses, rate, extra, take, issues = best
        if heard and heard[0]['t0'] > MAX_LEAD:               # junk before the line: cut it off
            cut = heard[0]['t0'] - 0.1
            audio = audio[int(cut * SR):]
            heard = [{**h, 't0': h['t0'] - cut, 't1': h['t1'] - cut} for h in heard]
        words, _, _ = align(text.split(), heard)          # caption timing: display spelling
        dur = len(audio) / SR
        track.append(audio)
        track.append(np.zeros(int(pause * SR), np.float32))
        scenes.append({
            'id': sc['id'], 't0': round(t, 3), 't1': round(t + dur + pause, 3),
            'words': [{**w, 't0': round(w['t0'] + t, 3), 't1': round(w['t1'] + t, 3)} for w in words],
        })
        tk = f'  take {take}' if engine == 'qwen' else ''
        report.append(f"{sc['id']:<14} {dur:5.2f}s  match {rate*100:5.1f}%{tk}  heard: {' '.join(h['w'] for h in heard)}")
        n_lines = 1
        if misses:
            report.append(f"{'':<14} NOT HEARD: {' '.join(misses)}")
            n_lines += 1
        if extra:
            report.append(f"{'':<14} EXTRA HEARD: {' '.join(extra)}")
            n_lines += 1
        if issues:
            report.append(f"{'':<14} TAKE ISSUES: {'; '.join(issues)}")
            n_lines += 1
        print('\n'.join(report[-n_lines:]), flush=True)
        t += dur + pause

    if qwen:
        qwen.close()
    out = np.concatenate(track)
    peak = float(np.abs(out).max()) or 1.0
    out = out / peak * 10 ** (-3 / 20)  # peak -3 dBFS; loudness is set at the final mix
    sf.write(proj / 'audio' / 'narration.wav', out, SR, subtype='PCM_24')
    timeline = {'engine': engine, 'voice': voice, 'size': size if engine == 'qwen' else None,
                'speed': speed if engine != 'qwen' else None, 'tempo': tempo,
                'style': style if engine == 'qwen' else None, 'duration': round(t, 3), 'scenes': scenes}
    (proj / 'timeline.json').write_text(json.dumps(timeline, indent=1))
    (proj / 'qc' / 'narration_report.txt').write_text('\n'.join(report) + '\n')
    print(f'\nnarration {t:.2f}s -> {proj / "audio/narration.wav"}')


if __name__ == '__main__':
    sys.exit(main())
