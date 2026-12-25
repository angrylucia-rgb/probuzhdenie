# просмотр: складывает жар и фонарь и проявляет так же, как шейдер сайта
import sys,numpy as np
from PIL import Image
def dec(f): e=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255; e2=np.minimum(e*e,.9985); return e2/(1-e2)
M=np.array([[0.842479062253094,0.0423282422610123,0.0423756549057051],[0.0784335999999992,0.878468636469772,0.0784336],[0.0792237451477643,0.0791661274605434,0.879142973793104]])
I=np.array([[1.19687900512017,-0.0528968517574562,-0.0529716355144438],[-0.0980208811401368,1.15190312990417,-0.0980434501171241],[-0.0990297440797205,-0.0989611768448433,1.15107367264116]])
def agx(x,sat=1.25,pw=1.25):
    v=x@M; v=np.clip(np.log2(np.maximum(v,1e-10)),-12.47393,4.026069); v=(v+12.47393)/16.5; a=v*v; b=a*a
    v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232
    v=np.maximum(v,0)**pw; l=(v@np.array([.2126,.7152,.0722]))[...,None]; v=l+(v-l)*sat; return np.clip(v@I,0,1)
if __name__=='__main__':
    # look.py out "файл:вес,файл:вес" ...
    r=[]
    for p in sys.argv[2:]:
        x=0
        for q in p.split(','): f,k=q.rsplit(':',1); x=x+float(k)*dec(f)
        r.append(agx(x))
    Image.fromarray((np.concatenate(r,0)*255).astype(np.uint8)).save(sys.argv[1])
