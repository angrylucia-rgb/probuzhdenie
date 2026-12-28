# Берег «Пояса вечных сумерек»: python3 twpack.py tw2_ ПАПКА_maps → twilight-a.webp (6144 × 3072, RGBA) и -ap (телефон). Непрозрачность = есть ли берег × (.3 + .7·прозрачность воздуха до него)
import sys,numpy as np,cv2; from PIL import Image; Image.MAX_IMAGE_PIXELS=None
p,O=sys.argv[1:3]; e=np.asarray(Image.open(p+'land.png').convert('RGBA')).astype(np.float32); H,W=e.shape[:2]; z=np.asarray(Image.open(p+'depth.png')); z=(z if z.ndim==2 else z[...,0]).astype(np.float32)/(65535 if z.dtype==np.uint16 else 255)
D=8*(1600/8)**z; h=np.exp(-D/950); m=cv2.resize(e[...,3],(z.shape[1],z.shape[0]),interpolation=cv2.INTER_AREA)>200; k=m.astype(np.float32); f=lambda a:cv2.GaussianBlur(a,(0,0),2.2); h=cv2.resize(f(h*k)/np.maximum(f(k),1e-3),(W,H),interpolation=cv2.INTER_LINEAR); a=e[...,3]/255
# цвет за край берега: иначе по кромке ляжет тёмная кайма
c=e[...,:3]; k=(a>.6).astype(np.float32); C=c*k[...,None]; 
for s in (2,6,18): b=cv2.GaussianBlur(k,(0,0),s); B=cv2.GaussianBlur(C,(0,0),s)/np.maximum(b,1e-4)[...,None]; C=np.where((k>0)[...,None],C,np.where((b>.002)[...,None],B,C)); k=np.maximum(k,(b>.002).astype(np.float32)); 
o=np.dstack([C,np.where(a>.004,a*(.3+.7*h)*255,0)]); print('воздух',np.percentile(h[m.repeat(2,0).repeat(2,1)[:H,:W]],[5,50,95]) if m.shape[0]*2==H else '')
for w,s,q in ((6144,'',90),(3072,'p',87)): y=o if W==w else cv2.resize(o,(w,w//2),interpolation=cv2.INTER_AREA); Image.fromarray(np.clip(y+.5,0,255).astype(np.uint8),'RGBA').save(f'{O}/twilight-a{s}.webp',quality=q,alpha_quality=95,method=6)
