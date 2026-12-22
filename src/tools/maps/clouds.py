# облака: шум, растянутый ветром. Поле скоростей: пассаты, западный перенос, циклоны (спирали); шум переносится им назад по времени
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
W,H=2048,1024; rs=np.random.RandomState(11)
lat=(0.5-(np.arange(H)+.5)/H)*np.pi; lon=((np.arange(W)+.5)/W-.5)*2*np.pi
LO,LA=np.meshgrid(lon,lat); X=np.stack([np.cos(LA)*np.sin(LO),np.sin(LA),np.cos(LA)*np.cos(LO)],-1).astype(np.float32)
# 3D-шум на решётке
N=64; G=[rs.rand(N,N,N).astype(np.float32) for _ in range(3)]
def vn(p,k): 
    q=(p*1.0)%N; return map_coordinates(G[k%3],[q[...,0].ravel(),q[...,1].ravel(),q[...,2].ravel()],order=1,mode='grid-wrap').reshape(p.shape[:-1])
def fbm(p,o,k=0,g=.5):
    s=0;a=1;t=0
    for i in range(o): s=s+a*vn(p*(2.03**i)+i*7.3,k+i); t+=a; a*=g
    return s/t
D=np.pi/180
# циклоны: широта, долгота, радиус, сила; вращение — по полушарию
C=[(48,-40,.20,1),(55,-160,.22,1.1),(42,165,.18,.9),(60,20,.16,.8),(38,-68,.12,.7),(-48,-20,.22,1.1),(-52,75,.24,1.2),(-45,150,.20,1),(-55,-110,.22,1.1),(-42,20,.13,.7),(-38,-150,.16,.8),(16,132,.075,1.6),(-15,62,.07,1.5),(14,-105,.055,1.1),(50,95,.13,.6)]
P=X.copy()
steps=16
for s in range(steps):
    x,y,z=P[...,0],P[...,1],P[...,2]; la=np.arcsin(np.clip(y,-1,1)); a=np.abs(la)/D
    # зональный ветер (рад за шаг): восточный в тропиках, западный в умеренных
    u=(-.010*np.exp(-(a/14)**2)+.020*np.exp(-((a-45)/14)**2)-.006*np.exp(-((a-75)/10)**2))
    e=np.stack([z,np.zeros_like(x),-x],-1); V=e*u[...,None]
    for (cl,co,R,S) in C:
        c=np.array([np.cos(cl*D)*np.sin(co*D),np.sin(cl*D),np.cos(cl*D)*np.cos(co*D)],np.float32)
        dt=np.clip((P*c).sum(-1),-1,1); r=np.arccos(dt)/R; w=np.exp(-r*r*1.1)*S*.115*np.sign(cl)
        V=V+np.cross(c[None,None],P)*w[...,None]            # вращение вокруг центра, быстрее к середине
        V=V-(c[None,None]-P*dt[...,None])*(np.exp(-r*r)*S*.012)[...,None]
    P=P-V; P/=np.linalg.norm(P,axis=-1,keepdims=True)
    
a=np.abs(LA)/D; lad=LA/D
big=fbm(P*3.2+5,3,0); mid=fbm(P*8+2,4,1,.58); fine=fbm(P*26+9,5,2,.62); fine0=fbm(X*46+3,4,1,.6)
# климатология: экваториальная зона, сухие субтропики, штормовые пояса
cl=.50*np.exp(-((lad-5)/7)**2)+.55*np.exp(-((a-54)/17)**2)-.20*np.exp(-((a-23)/9)**2)+.16
dens=(big-.5)*2.0+(mid-.5)*1.7+cl*.62-.20
for (cl0,co,R,S) in C:
    c=np.array([np.cos(cl0*D)*np.sin(co*D),np.sin(cl0*D),np.cos(cl0*D)*np.cos(co*D)]); r=np.arccos(np.clip((X*c).sum(-1),-1,1))/R
    dens+=.20*np.exp(-r*r*1.4)*S**.5
    if R<.1: dens+=.35*np.exp(-r*r*3); dens-=2.2*np.exp(-(r/.075)**2)    # глаз урагана
sh=np.clip(dens*1.35+(fine-.5)*1.9+(fine0-.5)*1.1,0,1.1)
cu=np.clip((fbm(X*62,3,2,.6)-.56)*4.5,0,1)*np.exp(-((a-14)/16)**2)*.45*np.clip(1-dens*3,0,1)   # мелкая рябь кучевых облаков
c=np.clip(sh**1.15+cu*np.clip((fbm(X*6,2,1)-.42)*5,0,1),0,1)
Image.fromarray((c*255).astype(np.uint8)).save('src/maps/earth-clouds.webp',quality=72,method=6)
import os; print(c.mean(),os.path.getsize('src/maps/earth-clouds.webp')//1024)
