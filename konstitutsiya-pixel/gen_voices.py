"""Generate both boys' voices with Microsoft Edge neural TTS (native Uzbek), then shift them
to a ~13-year-old boy's pitch/formants with rubberband.
python3 gen_voices.py  ->  audio/line_XX.wav + audio/lines.json"""
import asyncio, json, os, ssl, subprocess, sys
import edge_tts, edge_tts.communicate as c

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, 'audio')
CA = '/root/.ccr/ca-bundle.crt'
if os.path.exists(CA):
    c.SSL_CTX = ssl.create_default_context(cafile=CA)

# base voice, edge rate, formant factor F, total pitch factor P
VOICES = {
    'S': ('uz-UZ-MadinaNeural', '+6%', '+0Hz', 0.95, 1.10),   # Sardor: bright, clear boy
    'B': ('uz-UZ-SardorNeural', '+4%', '+22Hz', 1.15, 1.45),  # Bexruzxon: slightly lower, bolder boy
}

def tts_text(s):
    return s.replace('ʻ', '‘').replace('ʼ', '’')

async def synth(text, voice, rate, pitch, out):
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
    words = []
    with open(out, 'wb') as f:
        async for ch in com.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                words.append([round(ch['offset'] / 1e7, 3), round((ch['offset'] + ch['duration']) / 1e7, 3), ch['text']])
    return words

def shift(src, dst, F, P):
    flt = (f"asetrate={24000*F:.0f},aresample=48000,"
           f"rubberband=pitch={P/F:.4f}:tempo={1/F:.4f}:formant=preserved:pitchq=quality,"
           "highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,"
           "loudnorm=I=-16:TP=-2:LRA=7")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-af', flt, '-ar', '48000', '-ac', '1', dst], check=True)

def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p],
                                capture_output=True, text=True).stdout)

async def main():
    sc = json.load(open(os.path.join(ROOT, 'script.json')))
    jobs = []
    k = 0
    for s in sc['scenes']:
        for ln in s['lines']:
            jobs.append((k, ln)); k += 1
    sem = asyncio.Semaphore(4)
    meta = {}
    async def one(k, ln):
        voice, rate, pitch, F, P = VOICES[ln['sp']]
        raw = os.path.join(A, f'raw_{k:02d}.mp3')
        async with sem:
            for attempt in range(4):
                try:
                    words = await synth(tts_text(ln.get('tts', ln['text'])), voice, rate, pitch, raw); break
                except Exception as e:
                    print('retry', k, e); await asyncio.sleep(2 + attempt * 2)
        wav = os.path.join(A, f'line_{k:02d}.wav')
        await asyncio.to_thread(shift, raw, wav, F, P)
        meta[k] = {'sp': ln['sp'], 'dur': round(dur(wav), 3), 'words': words}
        print('ok', k, ln['sp'], meta[k]['dur'])
    await asyncio.gather(*(one(k, ln) for k, ln in jobs))
    json.dump([meta[i] for i in range(len(jobs))], open(os.path.join(A, 'lines.json'), 'w'), ensure_ascii=False, indent=1)

asyncio.run(main())
