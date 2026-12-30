# Tiling jersey (1 cm) and rib (1 cm) as normal maps
import numpy as np
from PIL import Image
def nm(h,s,out,n=256):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    v=np.dstack([-dx,dy,np.ones_like(h)]); v/=np.linalg.norm(v,axis=2)[...,None]; Image.fromarray(((v*.5+.5)*255).round().astype('uint8')).save(out)
n=256; y,x=np.mgrid[0:n,0:n]/n
def jersey(w,c):
    u=(x*w)%1; o=np.zeros((n,n))
    for side in(0,1):
        uu=u-(.25+.5*side); sl=(1 if side else -1); vv=(y*c+sl*uu*1.1)%1-.5
        o=np.maximum(o,np.sqrt(np.clip(1-(uu/.27)**2-(vv/.52)**2,0,1)))
    return o
rng=np.random.default_rng(3); f=np.fft.fft2(rng.standard_normal((n,n))); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n)); fz=np.real(np.fft.ifft2(f*np.exp(-(k/50)**2))); fz/=fz.std()
nm(jersey(12,14)+.09*fz,1.5,'knit-n.png')
r=(np.abs(np.sin(np.pi*x*4))**.6)*3; nm(r+.35*jersey(12,12)*(r/3)+.05*fz,2.2,'rib-n.png')
