"""Original score: Last Train, 32 bars, 88 BPM. Render tails across loop."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import subprocess
R=44100
b=60/88
N=round(R*b*128)
mix=np.zeros((N,2))
rng=np.random.default_rng(2084)
def filt(x,hz,kind="low"):
    return signal.sosfilt(signal.butter(2,hz,kind,fs=R,output="sos"),x)
def note(at,beats,midi,amp,voice,pan=0):
    t=np.arange(int(R*b*beats))/R
    f=440*2**((midi-69)/12)
    tau=2*np.pi
    p=t*f*tau
    env=np.minimum(1,(t[-1]-t)*15)
    noise=rng.normal(size=len(t))
    if voice=='choir':
        x=sum(signal.sawtooth(p*d+.13*np.sin(t*(2+d)+d*20)) for d in (.991,1,1.008,2.002))
        x=filt(x,800)*np.sin(np.pi*t/t[-1])**1.35
    if voice=='sub':
        x=np.tanh(1.7*np.sin(p)+.43*np.sin(2*p)+.21*signal.sawtooth(4*p))
        x=filt(x,240)*(1-.68*np.exp(-7*(t%b)))*np.minimum(1,t*28)
    if voice=='glass':
        x=np.sin(p+.9*np.sin(2.003*p)*np.exp(-5*t))+.3*np.sin(1.003*p)+.17*np.sin(4.01*p)
        x*=np.exp(-1.9*t)*np.minimum(1,t*110)
    if voice=='pluck':
        x=(np.sin(p+np.sin(2*p)*np.exp(-9*t)*2)+.18*signal.sawtooth(p*1.005))*np.exp(-8*t)
    if voice=='kick':
        x=np.tanh(1.65*np.sin(tau*(44*t+2.35*(1-np.exp(-43*t)))))*np.exp(-8*t)+.18*noise*np.exp(-135*t)
    if voice=='snare':
        x=(filt(noise,1350,'high')*.54+np.sin(185*tau*t)*np.exp(-18*t))*np.exp(-12*t)
    if voice=='hat':
        x=filt(noise,8600,'high')*np.exp(-36*t)
    if voice=='swell':
        x=filt(noise,1600)*np.sin(np.pi*t/t[-1])**4
    i=round(at*b*R)
    mix[(np.arange(len(t))+i)%N]+=((x*amp*env)[:,None]*[1-pan,1+pan])
for bar in range(32):
    m=bar*4
    chord=[[26,53,57,60,64],[22,53,57,60,62],[29,53,57,60,67],[24,52,55,62,64]][(bar//2)%4]
    if bar%2==0:
        for i,k in enumerate(chord[1:]):note(m-1,10,k,.056,'choir',(-1)**i*.58)
    note(m,4,chord[0]+12,.27,'sub')
    if bar%2==0:
        for i,k in enumerate([[76,81,77,76],[74,69,72,74],[76,81,84,81],[79,76,72,67]][(bar//2)%4]):
            for echo in range(4):
                note(m+[0,1.5,2,4.5][i]+echo*.75,4,k,.146*.43**echo,'glass',(-1)**echo*.29)
    if 4<=bar<30:
        for i,j in enumerate([1,0,3,2,0,4,3,0,1,2,0,4,3,0,2,0]):
            if j:note(m+i*.25,1,chord[j]-12,.122,'pluck',.35*np.sin(i))
    if 8<=bar<28 and bar not in (15,16):
        for beat in [0,1.5,3] if bar%2==0 else [0,.75,2.75,3.5]:note(m+beat,1,0,.53,'kick')
        note(m+2,1,0,.25,'snare')
        for beat in np.arange(0,4,.5):note(m+beat,.45,0,.045 if beat%1==0 else .094,'hat',.25)
    if bar%8==7:note(m-1,10,0,.25,'swell',.35)
for ch in range(2):
    ir=rng.normal(size=R*4)*np.exp(-np.arange(R*4)/R*1.8)
    ir[:1400]=0
    wet=signal.fftconvolve(filt(mix[:,ch],350,'high'),ir)/230
    mix[:,ch]+=wet[:N]
    mix[:len(wet)-N,ch]+=wet[N:]
out=Path('tools/last.wav')
wavfile.write(out,R,(np.tanh(mix*1.58)*30900).astype(np.int16))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(out),'-b:a','224k','assets/last.mp3'],check=True)
out.unlink()
