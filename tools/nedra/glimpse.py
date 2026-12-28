# Портреты миров «Изнанки» для шаров решётки: python3 glimpse.py ПАПКА_С_tile_*.png КУДА/iz-worlds.webp
# Каждый tile — мир, нарисованный своим же шейдером, сжатый в круг (e = sqrt(x/(1+x))). Порядок плиток = ORDER в 185-iznanka-6main.js, сетка 4 × 4 по 512
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
O=['drops','slow','storm','twilight','flame','waterlights','corona','field','prism','light','iznanka','mandala','frost','nebula']; G=dict(storm=1.5,twilight=.40,drops=.80,mandala=1.15,slow=1.35,frost=.62,nebula=1.7,flame=1.25,waterlights=3.4,corona=1.9,field=2.4,prism=.75,light=1.,iznanka=1.5)
N=512; A=np.zeros((N*4,N*4,3),np.float32); y,x=np.mgrid[:N,:N]; r=np.hypot((x+.5)/N*2-1,(y+.5)/N*2-1)[...,None]
for i,k in enumerate(O):
    e=np.asarray(Image.open(f'{sys.argv[1]}/tile_{k}.png').convert('RGB')).astype(np.float32)/255; v=np.minimum(e*e,.99); v=v/(1-v)
    if k=='prism': v=np.stack([gaussian_filter(v[...,c],5) for c in range(3)],2)
    v=v.reshape(N,2,N,2,3).mean((1,3))*G[k]
    if k=='light': v=np.array([1.,.93,.80])*(2.6*np.exp(-(r/.16)**2)+.62*np.exp(-r/.24)+.05)
    if k in('drops','storm','twilight','frost','flame','waterlights'): v=v*(.55+.75*np.exp(-(r/.55)**2))      # к краю темнее: шар круглый, а не наклейка
    if k=='waterlights': l=v.max(2,keepdims=True); v=v*(1+1.2*np.clip((l-.12)/.3,0,1))
    A[i//4*N:i//4*N+N,i%4*N:i%4*N+N]=v
e=np.sqrt(A/(1+A)); Image.fromarray(np.clip(e*255+np.random.default_rng(1).random(e.shape[:2])[...,None]-.5,0,255).round().astype(np.uint8)).save(sys.argv[2],quality=90,method=6)
