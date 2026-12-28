# Облачный рисунок вокруг бури, 24 000 × 24 000 км: двумерная турбулентность (уравнение вихря, псевдоспектр) + узор, который она растягивает в нити.
# python3 jupturb.py ВЫХОД.npz — в центре циклон, где идёт гроза. Так устроены «свёрнутые нитевидные области» на снимках «Юноны» ◐ (расчёт модельный, не снимок)
import sys,numpy as np,time; from numpy.fft import rfft2,irfft2,fftfreq,rfftfreq
from scipy.ndimage import map_coordinates
N=768; L=2*np.pi; rng=np.random.default_rng(21); t0=time.time()
kx=fftfreq(N,1/N)[:,None]; ky=rfftfreq(N,1/N)[None,:]; k2=kx**2+ky**2; ik=np.where(k2>0,1/np.maximum(k2,1),0); dea=(np.abs(kx)<N/3)&(np.abs(ky)<N/3)
x=np.arange(N)/N*L-np.pi; X,Y=np.meshgrid(x,x,indexing='ij')      # X — восток, Y — север
def vort(x0,y0,r,a): dx=(X-x0+np.pi)%L-np.pi; dy=(Y-y0+np.pi)%L-np.pi; return a*np.exp(-(dx*dx+dy*dy)/r**2)
w=6.5*vort(0,0,.42,1)+2.2*np.cos(3*Y+.6)                            # большой циклон и ветры полос
for i in range(150):
    r=rng.uniform(.05,.20); p=rng.uniform(-np.pi,np.pi,2); s=1 if np.cos(3*p[1]+.6)>0 else -1; w+=vort(p[0],p[1],r,s*rng.uniform(4,15)*(1 if rng.random()<.8 else -1))
for i in range(26): a=rng.uniform(0,6.28); d=rng.uniform(.25,.95); w+=vort(np.cos(a)*d,np.sin(a)*d,rng.uniform(.04,.10),rng.uniform(5,16)*rng.choice([1,1,-1]))
n=rfft2(rng.standard_normal((N,N)))*np.exp(-((np.sqrt(k2)-14)/7)**2); n=irfft2(n,s=(N,N)); w+=n/n.std()*2.; W=rfft2(w-w.mean())
def vel(W): psi=-W*ik; return irfft2(-1j*ky*psi,s=(N,N)),irfft2(1j*kx*psi,s=(N,N))
nu=(2.4/ (N/3)**8)
def rhs(W): u,v=vel(W); q=irfft2(W,s=(N,N)); return -(1j*kx*rfft2(u*q)+1j*ky*rfft2(v*q))*dea
PX,PY=X.copy(),Y.copy(); dt=.0018; T=int(sys.argv[2]) if len(sys.argv)>2 else 520
I,J=np.meshgrid(np.arange(N),np.arange(N),indexing='ij')
def back(F,u,v):       # перенос назад по течению: координата исходной точки
    a=I-u*dt*N/L; b=J-v*dt*N/L; return map_coordinates(F,[a,b],order=3,mode='grid-wrap',prefilter=True)
DX=np.zeros((N,N)); DY=np.zeros((N,N))
for s in range(T):
    a=W+dt*rhs(W); a=.75*W+.25*(a+dt*rhs(a)); W=(W/3+2/3*(a+dt*rhs(a)))*np.exp(-nu*k2**4*dt*60); u,v=vel(W); DX=back(DX,u,v)-u*dt; DY=back(DY,u,v)-v*dt
    if s%100==0: print(s,round(time.time()-t0),float(np.abs(u).max()),flush=True)
np.savez(sys.argv[1],DX=DX.astype(np.float32),DY=DY.astype(np.float32),w=irfft2(W,s=(N,N)).astype(np.float32))
