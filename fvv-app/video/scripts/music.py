import numpy as np, wave
SR=44100
def save(name, x):
    x = np.clip(x, -1, 1); y = (x*32767).astype(np.int16)
    if y.ndim==1: y=np.stack([y,y],1)
    w=wave.open(name,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes()); w.close()
D='/home/user/Ai-content/fvv-app/video/public/'
# Fon musiqasi: sokin, ilhomlantiruvchi pad + puls (Am F C G), 92 BPM
T=230; t=np.arange(int(T*SR))/SR
n=lambda m:440*2**((m-69)/12)
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
bar=60/92*4
L=np.zeros(len(t)); R=np.zeros(len(t))
for i in range(int(T/bar)+1):
    ch=prog[i%4]; s=int(i*bar*SR); e=min(len(t),int((i+1)*bar*SR)+SR)
    if s>=len(t): break
    tt=np.arange(e-s)/SR; env=np.minimum(1,tt/1.2)*np.exp(-np.maximum(0,tt-bar)*3)
    for k,m in enumerate(ch+[ch[0]+12]):
        f=n(m); v=0.05*(np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*f*2.003*tt)+0.15*np.sin(2*np.pi*f*0.5*tt))*env
        L[s:e]+=v*(0.8 if k%2 else 1); R[s:e]+=v*(1 if k%2 else 0.8)
    # bass
    tt2=np.arange(e-s)/SR; bf=n(ch[0]-12)
    b=0.09*np.sin(2*np.pi*bf*tt2)*np.exp(-tt2*1.5)
    L[s:e]+=b; R[s:e]+=b
    # arpeggio (8th notes)
    for j in range(8):
        a=int(s+j*bar/8*SR); 
        if a>=len(t): break
        ln=int(0.35*SR); ae=min(len(t),a+ln); ta=np.arange(ae-a)/SR
        m=(ch+[ch[0]+12])[ [0,1,2,3,2,1,0,1][j] ]+12
        v=0.025*np.sin(2*np.pi*n(m)*ta)*np.exp(-ta*7)
        if i>=4: L[a:ae]+=v*0.7; R[a:ae]+=v
# soft kick every beat after intro
beat=60/92
for i in range(int(T/beat)):
    if i<16: continue
    a=int(i*beat*SR); ln=int(0.25*SR); ae=min(len(t),a+ln); ta=np.arange(ae-a)/SR
    k=0.12*np.sin(2*np.pi*(50+80*np.exp(-ta*30))*ta)*np.exp(-ta*12); L[a:ae]+=k; R[a:ae]+=k
m=np.stack([L,R],1); m/=np.abs(m).max()/0.55
save(D+'music.wav', m)
# SFX
def tt(d): return np.arange(int(d*SR))/SR
x=tt(3.0); f=850+350*np.sin(2*np.pi*0.9*x); ph=2*np.cumsum(np.pi*f/SR); sir=0.35*np.sign(np.sin(ph))*0.5+0.25*np.sin(ph); sir*=np.minimum(1,x*8)*np.minimum(1,(3-x)*4); save(D+'sfx/siren.wav', sir)
x=tt(0.6); save(D+'sfx/ding.wav', 0.5*(np.sin(2*np.pi*1318*x)+0.5*np.sin(2*np.pi*1975*x))*np.exp(-x*6))
x=tt(0.7); noise=np.random.RandomState(1).randn(len(x)); env=np.sin(np.pi*x/0.7)**2
from numpy.fft import rfft, irfft
wh=np.convolve(noise, np.ones(30)/30, 'same')*env*0.6; save(D+'sfx/whoosh.wav', wh)
x=tt(2.4); f=300+500*x/2.4; ph=2*np.cumsum(np.pi*f/SR); save(D+'sfx/charge.wav', 0.25*np.sin(ph)*np.minimum(1,x*5)*np.where(x>2.3,np.maximum(0,(2.4-x)*10),1))
x=tt(0.35); save(D+'sfx/pop.wav', 0.5*np.sin(2*np.pi*(900-500*x)*x)*np.exp(-x*14))
print('ok')
