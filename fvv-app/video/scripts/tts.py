import asyncio, ssl, os, sys, json, aiohttp, edge_tts
async def main(text, out, voice, rate):
    ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
    c = edge_tts.Communicate(text, voice, rate=rate, proxy=os.environ.get('HTTPS_PROXY'), connector=aiohttp.TCPConnector(ssl=ctx), boundary='SentenceBoundary')
    subs = []
    with open(out, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] in ('WordBoundary','SentenceBoundary'): subs.append({'t0': ch['offset']/1e7, 't1': (ch['offset']+ch['duration'])/1e7, 'text': ch['text']})
    json.dump(subs, open(out + '.json', 'w'), ensure_ascii=False)
asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv)>3 else 'uz-UZ-SardorNeural', sys.argv[4] if len(sys.argv)>4 else '+0%'))
