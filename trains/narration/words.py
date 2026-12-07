import json,wave,numpy as np,re
from faster_whisper import WhisperModel
w=wave.open('narration.wav');sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
a=np.interp(np.arange(0,len(a),sr/16000),np.arange(len(a)),a).astype(np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8')
segs,_=m.transcribe(a,word_timestamps=True,language='en')
ww=[x for s in segs for x in s.words]
print(' '.join(x.word.strip() for x in ww))
beats=json.load(open('beats.json'))
norm=lambda s:re.sub(r"[^a-z0-9']","",s.lower().replace('’',"'"))
# assign script words: within each beat, distribute using whisper words whose start lies in beat
for b in beats:
    sw=b['text'].split()
    cand=[x for x in ww if b['t0']-0.15<=x.start<b['t1']]
    res=[];j=0
    for k,s in enumerate(sw):
        hit=None
        for jj in range(j,min(j+3,len(cand))):
            if norm(cand[jj].word)==norm(s): hit=jj;break
        if hit is not None: res.append([s,cand[hit].start,cand[hit].end]); j=hit+1
        else: res.append([s,None,None])
    # interpolate missing
    for k,r in enumerate(res):
        if r[1] is None:
            prev=res[k-1][2] if k>0 and res[k-1][2] else b['t0']
            nxt=next((q[1] for q in res[k+1:] if q[1]),b['t1'])
            r[1]=prev; r[2]=prev+(nxt-prev)/2 if nxt>prev else prev+0.2
    b['words']=[dict(w=r[0],t0=round(r[1],3),t1=round(r[2],3)) for r in res]
    miss=sum(1 for r in res if r is None)
json.dump(dict(duration=len(a)/16000,beats=beats),open('../timeline.json','w'),indent=1)
