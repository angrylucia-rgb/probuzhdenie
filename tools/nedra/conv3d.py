# Нижняя мантия: настоящий расчёт тепловой конвекции очень вязкой жидкости (уравнения Стокса, бесконечное число Прандтля).
# T — тепло, C — плотное вещество у подошвы («материки» LLSVP). Спектральный решатель по x, y, z; перенос — полулагранжев, кубический.
import sys,os,time,numpy as np, scipy.fft as F
from numba import njit, prange
A=dict(a.split('=',1) for a in sys.argv[1:]); NX=int(A.get('n',192)); NZ=int(A.get('nz',NX*7//24)); LX=float(A.get('L',4)); RA=float(A.get('ra',3e6)); B=float(A.get('b',.75)); OUT=A.get('out','sim/t'); NS=int(A.get('ns',12)); DT=float(A.get('dt',4e-5)); T1=float(A.get('t1',.0012)); SUB=float(A.get('cfl',2.2))
W=4; rng=np.random.default_rng(int(A.get('seed',4))); x=(np.arange(NX)+.5)*LX/NX; z=(np.arange(NZ)+.5)/NZ; X,Y=np.meshgrid(x,x,indexing='ij')
def noise(s,k0):      # гладкий шум в плоскости
    h=F.rfft2(rng.standard_normal((NX,NX))); kx=np.fft.fftfreq(NX)[:,None]*NX; ky=np.fft.rfftfreq(NX)[None]*NX; k=np.hypot(kx,ky); h*=np.exp(-(k/k0)**2); q=F.irfft2(h,s=(NX,NX)); return s*q/q.std()
def per(a,c): d=np.abs(a-c); return np.minimum(d,LX-d)
bump=np.zeros((NX,NX))
PL=[(2.42,1.15,1.0,.15),(3.15,2.15,.95,.15),(1.45,2.35,1.0,.16),(1.95,.62,.55,.11),(2.62,3.0,.75,.14),(.7,1.4,.8,.14),(3.75,1.2,.6,.12)]      # где зреют плюмы
for a,b,h,r in PL: bump+=h*np.exp(-(per(X,a)**2+per(Y,b)**2)/r**2)
db=.055+.008*noise(1,7)+.19*bump; dt_=.040+.008*noise(1,9)
T=np.empty((NX,NX,NZ),np.float32); C=np.empty_like(T)
def g2(a,b,sx,sy): return np.exp(-(per(X,a)/sx)**2-(per(Y,b)/sy)**2)
pile=np.maximum(.045+.040*noise(1,3)+.16*g2(2.75,1.75,.75,.6)+.12*g2(1.1,2.2,.55,.6)+.012*noise(1,14),.004)
# плиты: изогнутые полотнища, уходящие вниз. d — расстояние до полотнища, e — его нижний край
def sheet(d,e,z): w=1/(1+np.exp(-(z-(1-e))/.018)); return w*np.exp(-(d/(.036+.010*(1-z)))**2*.8)
def slab(k):
    zz=z[k]; yc=3.05+.22*np.sin(X*1.571+.5)+.30*(1-zz)*np.cos(X*.8); a=sheet(np.minimum(np.abs(Y-yc),LX-np.abs(Y-yc)),.40+.10*np.sin(X*3.14+1)+.03*np.sin(X*12.6),zz)
    xc=3.75-.32*(Y-1.2)-.30*(1-zz); b=sheet(np.abs(X-xc),(.26+.05*np.sin(Y*7))*np.exp(-((Y-1.75)/.55)**6),zz)*(np.abs(Y-1.75)<.8)
    return np.maximum(a,b)
for k in range(NZ):
    q=.5+.5*np.exp(-(z[k]/np.maximum(db,.02))**2)-.5*np.exp(-((1-z[k])/dt_)**2); sl=slab(k); T[:,:,k]=np.clip(np.minimum(q,.5-.5*sl) if z[k]>.5 else q-.48*sl,.0,1); C[:,:,k]=1/(1+np.exp((z[k]-pile)/.010))
kx=2*np.pi*np.fft.fftfreq(NX,LX/NX)[:,None,None]; ky=2*np.pi*np.fft.rfftfreq(NX,LX/NX)[None,:,None]; k2=(kx**2+ky**2); nz=np.pi*np.arange(1,NZ+1)[None,None]; K4=(k2+nz**2)**2; ik=np.where(k2>0,1/np.where(k2>0,k2,1),0); wk=dict(workers=os.cpu_count())
def vel(T,C):
    h=F.rfft2(F.dst(T-B*C,type=2,axis=2,**wk),axes=(0,1),**wk); w=RA*k2*h/K4; del h
    W_=F.idst(F.irfft2(w,s=(NX,NX),axes=(0,1),**wk),type=2,axis=2,**wk).astype(np.float32)
    # cos(nπz): сдвиг на одну гармонику относительно DCT
    g=w*nz*ik; g=np.concatenate([np.zeros_like(g[:,:,:1]),g[:,:,:-1]],2); f=lambda q:F.idct(F.irfft2(1j*q*g,s=(NX,NX),axes=(0,1),**wk),type=2,axis=2,**wk).astype(np.float32)
    return f(kx),f(ky),W_
@njit(fastmath=True,inline='always')
def cw(t): return (-.5*t+t*t-.5*t*t*t, 1-2.5*t*t+1.5*t*t*t, .5*t+2*t*t-1.5*t*t*t, -.5*t*t+.5*t*t*t)
@njit(parallel=True,fastmath=True)
def adv(P,U,V,W,hx,hz,b0,b1):      # b0,b1 — значения за дном и крышкой
    nx,ny,nz=P.shape; O=np.empty_like(P)
    def tri(Q,a,b,c):
        i=int(np.floor(a)); j=int(np.floor(b)); c=min(max(c,0.),nz-1.001); k=int(c); f=a-i; g=b-j; h=c-k; i0=i%nx; i1=(i+1)%nx; j0=j%ny; j1=(j+1)%ny
        return (((Q[i0,j0,k]*(1-f)+Q[i1,j0,k]*f)*(1-g)+(Q[i0,j1,k]*(1-f)+Q[i1,j1,k]*f)*g)*(1-h)+((Q[i0,j0,k+1]*(1-f)+Q[i1,j0,k+1]*f)*(1-g)+(Q[i0,j1,k+1]*(1-f)+Q[i1,j1,k+1]*f)*g)*h)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                a=i-.5*hx*U[i,j,k]; b=j-.5*hx*V[i,j,k]; c=k-.5*hz*W[i,j,k]
                a=i-hx*tri(U,a,b,c); b=j-hx*tri(V,i-.5*hx*U[i,j,k],b,c); c2=k-hz*tri(W,i-.5*hx*U[i,j,k],j-.5*hx*V[i,j,k],c)
                c=min(max(c2,-.5),nz-.5); ia=int(np.floor(a)); jb=int(np.floor(b)); kc=int(np.floor(c)); wa=cw(a-ia); wb=cw(b-jb); wc=cw(c-kc); s=0.; lo=1e9; hi=-1e9
                for p in range(4):
                    ii=(ia-1+p)%nx
                    for q in range(4):
                        jj=(jb-1+q)%ny; w2=wa[p]*wb[q]
                        for r in range(4):
                            kk=kc-1+r; v=b0 if kk<0 and b0>=0 else b1 if kk>=nz and b1>=0 else P[ii,jj,min(max(kk,0),nz-1)]; s+=w2*wc[r]*v
                            if 0<p<3 and 0<q<3 and 0<r<3: lo=min(lo,v); hi=max(hi,v)
                O[i,j,k]=min(max(s,lo),hi)
    return O
base=(1-z).astype(np.float32); kk=(k2+nz**2)
def diffuse(P,d): h=F.rfft2(F.dst(P-base,type=2,axis=2,**wk),axes=(0,1),**wk)*np.exp(-kk*d); return (F.idst(F.irfft2(h,s=(NX,NX),axes=(0,1),**wk),type=2,axis=2,**wk)+base).astype(np.float32)
def save(i,t):
    np.savez_compressed(f'{OUT}{i:03d}.npz',T=np.clip(T*255+.5,0,255).astype(np.uint8),C=np.clip(C*255+.5,0,255).astype(np.uint8),t=t,L=LX)
t=0;i=0;n=0;t0=time.time(); H0=float(A.get('t0',0))
while True:
    tn=H0+(T1-H0)*i/(NS-1) if NS>1 else T1
    if t>=tn-1e-12: save(i,t); i+=1
    if i>=NS: break
    tn=H0+(T1-H0)*i/(NS-1) if NS>1 else T1
    U,V,W3=vel(T,C); vm=max(np.abs(U).max(),np.abs(W3).max()); d=min(SUB*LX/NX/vm,tn-t)
    T=adv(T,U,V,W3,d*NX/LX,d*NZ,1.,0.); C=adv(C,U,V,W3,d*NX/LX,d*NZ,-1.,-1.); T=diffuse(T,d); t+=d; n+=1
    if n%10==0: print(n,'t %.6f'%t,'v %.0f'%vm,'T %.2f %.2f'%(T.min(),T.max()),round(time.time()-t0),flush=True)
print('done',n,round(time.time()-t0))
