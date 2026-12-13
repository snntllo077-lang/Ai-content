"""Narration: Kokoro-82M (Apache-2.0) via kokoro-onnx, one clip per sentence.
Writes audio/voice.wav and timeline.json (sentence + estimated word timings)."""
import json, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M='/tmp/claude-0/s/133216144297/scratchpad/models/'
k=Kokoro(M+'kokoro-v1.0.onnx', M+'voices-v1.0.bin')
style = 0.7*k.get_voice_style('am_puck') + 0.3*k.get_voice_style('am_fenrir')
BEAT={2:0.3,4:0.5,5:0.3,9:0.4,10:0.4,12:0.5,13:0.4};
VOICE={3:'bm_george',4:'bm_george'}  # the salesman's lines
SR=24000; LEAD=0.25; GAP=0.28
lines=[l.strip() for l in open('script.txt') if l.strip()]
say={"forty-seven":"forty seven"}
out=[np.zeros(int(LEAD*SR),np.float32)]; t=LEAD; sents=[]
for i,l in enumerate(lines):
    s=l
    for a,b in say.items(): s=s.replace(a,b)
    a,sr=k.create(s, voice=k.get_voice_style(VOICE[i]) if i in VOICE else style, speed=1.0 if i in VOICE else 1.06, lang='en-gb' if i in VOICE else 'en-us')
    a=np.asarray(a,np.float32)
    env=np.abs(a)>0.01
    i0=max(0,np.argmax(env)-int(0.02*SR)); i1=min(len(a),len(a)-np.argmax(env[::-1])+int(0.06*SR))
    a=a[i0:i1]; d=len(a)/SR
    # word timings: weight = letters (+ pause weight after punctuation)
    words=l.split(); w=[]
    for x in words:
        core=re.sub(r'[^A-Za-z0-9]','',x); wt=max(2,len(core))+ (4 if re.search(r'[.,!?:]["”]?$',x) and x is not words[-1] else 0)
        w.append(wt)
    tot=sum(w); acc=0; wl=[]
    for x,wt in zip(words,w):
        core=max(2,len(re.sub(r'[^A-Za-z0-9]','',x)))
        wl.append({"w":x,"t0":round(t+d*acc/tot,3),"t1":round(t+d*(acc+core)/tot,3)}); acc+=wt
    sents.append({"i":i,"text":l,"t0":round(t,3),"t1":round(t+d,3),"words":wl})
    out.append(a); gap=GAP+(0.12 if l.endswith(('!','?','"')) else 0)+BEAT.get(i,0)
    out.append(np.zeros(int(gap*SR),np.float32)); t+=d+gap
v=np.concatenate(out+[np.zeros(int(1.2*SR),np.float32)]); v=v/np.abs(v).max()*0.89
sf.write('audio/voice_raw.wav',v,SR)
json.dump({"duration":round(len(v)/SR,3),"sentences":sents},open('timeline.json','w'),indent=1)
print('total',len(v)/SR); [print(s['i'],s['t0'],s['t1'],s['text']) for s in sents]
