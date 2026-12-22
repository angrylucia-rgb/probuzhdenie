# Луна: цвет (LRO/LROC) и наклоны поверхности на восток и север (LRO/LOLA). Берёт TIFF, если он есть, иначе превью JPG
import numpy as np, os, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS=None
U=sys.argv[1]+'/'; O='src/maps/'   # папка с исходниками NASA; запускать из корня репозитория
tif=os.path.exists(U+'ldem_16_uint.tif'); CT=U+'lroc_color_16bit_srgb_4k.tif'; ctif=os.path.exists(CT)
c=Image.open(CT if ctif else U+'lroc_color_poles_4k.jpg').convert('RGB')
W=4096 if ctif else 2048
c=c.resize((W,W//2),Image.LANCZOS); a=np.asarray(c).astype(np.float32)/255; print('цвет',a.mean((0,1)),a.min(),a.max(),W)
p=np.asarray(Image.open(U+'lroc_color_poles_4k.jpg').convert('RGB')).astype(np.float32)/255
q=[1,10,30,50,70,90,99]; print('исх',np.percentile(a.mean(-1),q).round(3)); print('превью',np.percentile(p.mean(-1),q).round(3))
if ctif: c=Image.fromarray((np.clip(a**1.9*1.05,0,1)*255+.5).astype(np.uint8))
for w,q in ((4096,76),(2048,80)): c.resize((w,w//2),Image.LANCZOS).save(O+f'moon-color-{w}.webp',quality=q,method=6)
if tif: h=np.asarray(Image.open(U+'ldem_16_uint.tif')).astype(np.float32)*0.5; h-=h.mean()     # метры
else:
    h=np.asarray(Image.open(U+'ldem_16_uint.jpg').convert('L')).astype(np.float32); h=(h-h.min())/(h.max()-h.min())*19900; h=gaussian_filter(h,.8,mode=('nearest','wrap'))   # полный размах рельефа ≈19,9 км
H,Wh=h.shape; print('рельеф',h.shape,h.min(),h.max())
R=1737400.; la=(0.5-(np.arange(H)+.5)/H)*np.pi; cl=np.maximum(np.cos(la),.10)[:,None]; st=2*np.pi*R/Wh
dE=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*st*cl); dN=np.zeros_like(h); dN[1:-1]=(h[:-2]-h[2:])/(2*st)
print('наклоны σ',dE.std(),dN.std())
K=6.0 if tif else 9.0
for n,s in (('e',dE),('n',dN)):
    v=np.tanh(gaussian_filter(s,.7,mode=('nearest','wrap'))*K)*.5+.5; I=Image.fromarray((v*255+.5).astype(np.uint8))
    for w,q in ((4096,48),(2048,66)): I.resize((w,w//2),Image.LANCZOS).save(O+f'moon-slope-{n}-{w}.webp',quality=q,method=6)
print({f:os.path.getsize(O+f)//1024 for f in sorted(os.listdir(O))})
