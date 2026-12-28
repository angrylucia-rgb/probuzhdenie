# Виды на бурю сверху для спуска: python3 jupmap.py turb.npz top.npz КУДА_maps → storm-m.webp, 4096 × 2048: слева 24 000 км вокруг (турбулентность), справа 2 500 км (наши облака сверху); e = sqrt(x/(1+x))
import sys,numpy as np,cv2; from PIL import Image
sys.path.insert(0,__file__.rsplit('/',1)[0]); import jupgrid as G
z=np.load(sys.argv[1]); S=np.maximum(np.load(sys.argv[2])['c'].astype(np.float32),0)[:,::-1]; N=2048     # облака зеркалим: в северном полушарии циклон крутится против часовой стрелки
from scipy.ndimage import gaussian_filter as gf
ws=gf(z['w'],z['w'].shape[0]*1100/24000,mode='wrap'); k=int(sys.argv[4]) if len(sys.argv)>4 else 1; P=[]; W2=ws.copy(); n0=ws.shape[0]
for q in range(8):
    i,j=np.unravel_index(W2.argmax(),W2.shape); P.append((i,j)); a,b=np.meshgrid((np.arange(n0)-i+n0//2)%n0-n0//2,(np.arange(n0)-j+n0//2)%n0-n0//2,indexing='ij'); print(q,i,j,round(float(W2[i,j]),1)); W2[np.hypot(a,b)<n0*2500/24000]=-9
I0=P[k]; z={k:np.roll(z[k],(n0//2-I0[0],n0//2-I0[1]),(0,1)) for k in('DX','DY','w')}; SH=(I0[0]/n0*2*np.pi-np.pi,I0[1]/n0*2*np.pi-np.pi); up=lambda a:cv2.resize(np.pad(a,16,mode='wrap'),None,fx=N/a.shape[0],fy=N/a.shape[0],interpolation=cv2.INTER_CUBIC)[int(16*N/a.shape[0]):][:N,int(16*N/a.shape[0]):][:,:N]
DX,DY,w=[up(z[k]) for k in('DX','DY','w')]; c=(np.arange(N)+.5)/N*2*np.pi-np.pi; X,Y=np.meshgrid(c,c,indexing='ij'); X=(X+DX+SH[0]).astype(np.float32); Y=(Y+DY+SH[1]).astype(np.float32); ss=G.ss
def f(cell,seed,o=5,g=.6): return G.fbm2(X+20,Y+20,cell,seed,o,g)
band=np.cos(3*Y+.6+.5*f(1.2,5,3)); n1=f(.55,11,7,.68); n2=f(.33,23,7,.7); n3=f(.9,37,6,.62)
hgt=.55*n1+.45*n2+.16*band                                                 # высота верхушек: белый лёд — выше
q=ss(-.26,.34,hgt); br=ss(-.22,.30,n3+.22*n2-.10*band)
S0=S.reshape(-1,3); pal=lambda p:np.array([np.percentile(S0[:,k],p) for k in range(3)])
lum=S0.sum(1); o=np.argsort(lum); m=len(o); dark=S0[o[int(m*.03):int(m*.12)]].mean(0); mid=S0[o[int(m*.40):int(m*.55)]].mean(0); hi=S0[o[int(m*.86):int(m*.97)]].mean(0)*1.12; mid=mid*np.array([1.55,1.12,.86]); print('палитра',dark,mid,hi)
blue=dark*np.array([.75,1.,1.25]); t=q[...,None]; k=br[...,None]; lo=blue*(1-k)+mid*k; C=lo*(1-t)+hi*t
# белые башни гроз — кучками вдоль циклонических нитей
sp=G.noise2(X*9+3,Y*9+7,.16,91); cyc=ss(.5,4.5,cv2.GaussianBlur(w,(0,0),14)); tw=ss(.55,.80,sp+.35*n2)*cyc; C=C*(1-tw[...,None])+hi*1.25*tw[...,None]
# низкое солнце: склоны к нему светлее (азимут 58°)
H=cv2.GaussianBlur(hgt+.5*tw,(0,0),.8); gx=np.gradient(H,axis=0); gy=np.gradient(H,axis=1); a=np.radians(58); sh=np.clip(1+9*(-(gx*np.sin(a)+gy*np.cos(a))),.45,1.75); C=C*sh[...,None]
im=np.transpose(C,(1,0,2))[::-1].astype(np.float32)                         # строка 0 — север
# середина — настоящий вид на наши облака
s=cv2.resize(S,(int(round(N*2500/24000)),)*2,interpolation=cv2.INTER_AREA); h=s.shape[0]; y,x=np.mgrid[:h,:h]; r=np.hypot(x-h/2+.5,y-h/2+.5)/(h/2); e=(1-ss(.25,.95,r+.16*G.noise2(x*1.,y*1.,14,5)))[...,None]; s=cv2.GaussianBlur(s,(0,0),1.1); i=N//2-h//2; im[i:i+h,i:i+h]=im[i:i+h,i:i+h]*(1-e)+s*e
A=np.concatenate([im,cv2.resize(S,(N,N))],1); E=np.sqrt(A/(1+A)); E=E+np.random.default_rng(1).random(E.shape[:2])[...,None]*.003
Image.fromarray((np.clip(E,0,1)*255).round().astype(np.uint8)).save(sys.argv[3]+'/storm-m.webp',quality=90,method=6)
