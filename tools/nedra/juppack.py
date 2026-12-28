# Снимки «Сердца бури» для сайта: python3 juppack.py ПАПКА_С_S.npz,F0…F7.npz КУДА_maps [tile.png]
# storm-a — закат (e = sqrt(x/(1+x))); storm-f, storm-g — свет молний восьми бурь и даль (см. VOLFS3 в 185-iznanka-3vol.js); storm-ap — для телефонов
import sys,numpy as np,cv2; from PIL import Image
sys.path.insert(0,__file__.rsplit('/',1)[0]); from jupgrid import TW
D,O=sys.argv[1:3]; pre=sys.argv[4:] or ['S','F']; rng=np.random.default_rng(3); enc=lambda x:np.sqrt(x/(1+x))
def save(e,n,W,q):
    e=e[:,::-1]                                 # зеркально: в северном полушарии циклон закручен против часовой стрелки
    h,w=e.shape[:2]; y=cv2.resize(e,(W,W//2),interpolation=cv2.INTER_AREA) if w>W else cv2.resize(e,(W,W//2),interpolation=cv2.INTER_CUBIC) if w<W else e
    y=np.clip(y*255+rng.random(y.shape[:2])[...,None]*.9-.45,0,255).round().astype(np.uint8); Image.fromarray(y).save(f'{O}/{n}.webp',quality=q,method=6)
z=np.load(f'{D}/{pre[0]}.npz'); c=z['c'].astype(np.float32); c=np.maximum(c,0)
# одиночные яркие точки — шум лучей: прижать к соседям
m=np.stack([cv2.medianBlur(c[...,k],3) for k in range(3)],-1); l=c.max(-1); lm=m.max(-1); c=np.where((l>lm*1.35+.02)[...,None],m,c)
A=enc(c); A=np.clip(A+.75*(A-cv2.GaussianBlur(A,(0,0),1.6)),A*.82,A*1.18); save(A,'storm-a',6144,95); save(A,'storm-ap',3072,88)
if len(sys.argv)>3 and sys.argv[3]!='-':       # портрет для шара решётки: полнеба, сжатые в круг
    N=1024; y,x=np.mgrid[:N,:N]; x=(x+.5)/N*2-1; y=1-(y+.5)/N*2; r=np.hypot(x,y); a=2*np.arctan(r*.72); s=np.sin(a)/np.maximum(r,1e-6); X=x*s; Z=y*s; Y=np.cos(a); p=.10; Y,Z=Y*np.cos(p)-Z*np.sin(p),Y*np.sin(p)+Z*np.cos(p); u=((np.arctan2(X,Y)+.62)/(2*np.pi)+.5)%1*A.shape[1]; v=(.5-np.arcsin(np.clip(Z,-1,1))/np.pi)*A.shape[0]; F=np.load(f'{D}/{pre[1]}0.npz')['c'][...,0].astype(np.float32); F=cv2.resize(F,(A.shape[1],A.shape[0])); q=(c+F[...,None]*np.array([1,.72,1.])*2.2).astype(np.float32); t=cv2.remap(q,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); Image.fromarray((np.clip(enc(np.maximum(t,0)),0,1)*255).astype(np.uint8)[:,::-1]).save(sys.argv[3])
d=z['d'].astype(np.float32); H=1024; d=cv2.resize(np.log(np.clip(d,5,2500)/5)/np.log(500),(2*H,H),interpolation=cv2.INTER_AREA); d=np.concatenate([d[:,-64:],d,d[:,:64]],1); d=cv2.GaussianBlur(cv2.erode(d,np.ones((5,5))),(0,0),3.5)[:,64:-64]
F=[]
for i in range(8):
    f=np.maximum(np.load(f'{D}/{pre[1]}{i}.npz')['c'][...,0].astype(np.float32),0); m=cv2.medianBlur(f,3); f=np.where(f>m*1.4+1e-3,m,f); az,_,_,_,_=TW[i]; W=f.shape[1]; j=int((az/360+.5)*W); w=np.roll(f,W//2-j,1)[int(W*.17):int(W*.31),W//2-W//14:W//2+W//14]; k=w[w>w.max()*.01]; g=.62/np.percentile(k,80); print(i,'gain',round(float(g),2),'max',round(float((f*g).max()),2)); f=f*g; F.append(f/(1+f/9))
W=F[0].shape[1]; az=(np.arange(W)+.5)/W*2*np.pi-np.pi; D2=np.stack([np.sin(az),np.cos(az)],1); st=np.array([[np.sin(np.radians(t[0])),np.cos(np.radians(t[0]))] for t in TW])
def two(i,j): k=np.clip((D2@(st[i]-st[j])+.25)/.5,0,1); k=k*k*(3-2*k); return F[i]*k+F[j]*(1-k)
f=enc(np.stack([two(0,4),two(2,5),two(3,1)],-1)); g=np.stack([enc(F[6]),enc(F[7]),cv2.resize(d,(W,W//2),interpolation=cv2.INTER_LINEAR)],-1)
save(f,'storm-f',3072,90); save(g,'storm-g',2048,92)
