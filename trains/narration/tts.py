import sys,wave,numpy as np
from piper import PiperVoice
from piper.config import SynthesisConfig
V='/tmp/claude-0/s/860710051670/scratchpad/voices/'
N=PiperVoice.load(V+'en_US-ryan-high.onnx'); B=PiperVoice.load(V+'en_US-joe-medium.onnx')
out=[];sr=22050;beats=[];t=0.0
def synth(v,text,cfg):
    a=[]
    for ch in v.synthesize(text,syn_config=cfg): a.append(ch.audio_int16_array); r=ch.sample_rate
    a=np.concatenate(a).astype(np.float32)/32768
    if r!=sr: a=np.interp(np.arange(0,len(a)*sr/r)/ (sr/r), np.arange(len(a)), a)
    return a
for line in open('script.tsv'):
    i,who,text=line.rstrip('\n').split('\t')
    if who=='N': a=synth(N,text,SynthesisConfig(length_scale=0.88))
    else: a=synth(B,text,SynthesisConfig(length_scale=0.85,volume=1.0))
    # trim silence
    nz=np.where(np.abs(a)>0.01)[0]; a=a[max(0,nz[0]-200):nz[-1]+800]
    beats.append(dict(id=i,who=who,text=text,t0=round(t,3),t1=round(t+len(a)/sr,3)))
    gap=0.18 if who=='N' else 0.25
    out+= [a, np.zeros(int(gap*sr),np.float32)]; t+=len(a)/sr+gap
a=np.concatenate(out); a=a/np.abs(a).max()*0.89
w=wave.open('narration.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((a*32767).astype(np.int16).tobytes());w.close()
import json;json.dump(beats,open('beats.json','w'),indent=1);print(t)
