# кадры Blender → картинки сайта: h — жар, l — фонарь, d — глубина (10 бит в R и G)
import sys,os,numpy as np
from PIL import Image
R='/mnt/user-data/uploads/Aweking/nedra/r/'; O='/home/claude/repo/src/maps/'
pre,out,keys=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
for k in keys:
    for c,n in (('h','heat'),('l','lamp')):
        im=Image.open(f'{R}{pre}{n}{k}.png').convert('RGB'); im.save(f'{O}nd-{out}-{c}{k}.webp',quality=88 if k=='0' else 82,method=6)
    im=Image.open(f'{R}{pre}depth{k}.png'); a=np.asarray(im); a=a[...,0] if a.ndim==3 else a; a=a.astype(np.float64)/(65535 if a.dtype==np.uint16 else 255); a[a<=0]=1
    # край кристалла: сетка берёт ближнюю глубину из окна, чтобы грань двигалась целиком, а тянулся фон за ней
    from scipy.ndimage import minimum_filter
    h,w=a.shape; t=(512,288) if w>h else (288,512); m=minimum_filter(a,size=int(round(w/t[0]*4))|1); g=np.where(a-m>.012,m,a)   # .012 ≈ 6 % расстояния
    yy=((np.arange(t[1])+.5)*h/t[1]).astype(int); xx=((np.arange(t[0])+.5)*w/t[0]).astype(int); b=g[yy][:,xx]; q=np.round(np.clip(b,0,1)*1023).astype(int); o=np.zeros(q.shape+(3,),np.uint8); o[...,0]=q>>2; o[...,1]=(q&3)*85; Image.fromarray(o).save(f'{O}nd-{out}-d{k}.webp',lossless=True,quality=100,method=6)
    print(k,im.mode,[os.path.getsize(f'{O}nd-{out}-{c}{k}.webp')//1024 for c in 'hld'])
