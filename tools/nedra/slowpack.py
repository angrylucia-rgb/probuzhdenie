# Упаковка панорамы «Медленного света»: python3 slowpack.py sp2_ ПАПКА_САЙТА
# slow-a — покой (яркость ×4, чтобы тёмное небо не шло ступенями), slow-l — свет, slow-z — глубина: RG — 16 бит логарифма (для волны), B — сглаженная (для сдвига при наклоне головы); p — для телефона
import sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS=None
tag,out=sys.argv[1:3]; dec=lambda f:(lambda e:e*e/(1-np.minimum(e*e,.9985)))(np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255)
rng=np.random.default_rng(1)
def soft(x,h):       # у верхнего и нижнего края полосы картинка плавно становится гладкой: дальше браузер тянет крайнюю строку
    n=int(h*.10); row=lambda r:gaussian_filter(r.mean(0,keepdims=True),(0,h*.35,0),mode='wrap'); t=np.linspace(0,1,n)[:,None,None]; t=t*t*(3-2*t); x=x.copy()
    x[:n]=row(x[:8])*(1-t)+x[:n]*t; x[-n:]=row(x[-8:])*(1-t[::-1])+x[-n:]*t[::-1]; return x
def save(x,name,q,mul):
    for W,s,qq in ((6144,'',q),(3072,'p',q-2)):
        y=cv2.resize(x,(W,W*1600//6144),interpolation=cv2.INTER_AREA) if x.shape[1]!=W else x; y=y*mul; e=np.sqrt(y/(1+y)); e=np.clip(e*255+rng.random(e.shape[:2])[...,None]*.9-.45,0,255).round().astype(np.uint8); Image.fromarray(e).save(f'{out}/slow-{name}{s}.webp',quality=qq,method=6)
z0=cv2.imread(tag+'depth.png',-1).astype(np.float32); z0=z0[...,0] if z0.ndim==3 else z0; z0[z0<200]=65535     # небо — дальше всего
h,w=z0.shape
def depth(z,name,half):
  mn=z.reshape(h//2,2,w//2,2).min((1,3)) if half else z; H,W=mn.shape     # из четырёх точек берём ближнюю
  # где вода: точка на высоте 0 (глаз — 1,7 м)
  el=np.radians((.5-(np.arange(H)+.5)/H)*93.75)[:,None]; T=np.exp(mn/65535*np.log(300.)); water=(1.7+np.sin(el)*T<.03)&(el<0); up=mn[::-1]
  v=np.where(water|((el<0)&(mn>65000)),up,mn); v=cv2.GaussianBlur(cv2.erode(np.pad(v,((0,0),(80,80)),'wrap'),np.ones((5,5) if half else (9,9))),(0,0),7 if half else 14)[:,80:-80]
  m=mn.round().astype(np.uint32); im=np.stack([(m>>8).astype(np.uint8),(m&255).astype(np.uint8),np.clip(v/257,0,255).round().astype(np.uint8)],2); Image.fromarray(im).save(f'{out}/{name}.webp',lossless=True,quality=100,method=6); print('water',water.mean())
depth(z0,'slow-z',False); depth(z0,'slow-zp',True)
a=soft(dec(tag+'amb.png'),h); l=soft(dec(tag+'lit.png'),h); print('max',a.max(),l.max()); save(a,'a',93,4.); save(l,'l',91,1.)
