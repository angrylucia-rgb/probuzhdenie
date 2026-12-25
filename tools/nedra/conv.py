# кадры Blender → картинки сайта: h — жар, l — фонарь, d — глубина (10 бит в R и G)
import sys,os,numpy as np
from PIL import Image
R='/mnt/user-data/uploads/Aweking/nedra/r/'; O='/home/claude/repo/src/maps/'
pre,out,keys=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
for k in keys:
    L=dict(h='heat',l='lamp',u='uv')
    for c in (sys.argv[4] if len(sys.argv)>4 else 'hl'):
        n=L[c]
        if c=='u' and k!='0': continue
        im=Image.open(f'{R}{pre}{n}{k}.png').convert('RGB');
        if False:
            import cv2; z=np.asarray(im).copy(); q=(z.max(2)<6).astype(np.uint8); q[:int(z.shape[0]*.80)]=0; q[:,int(z.shape[1]*.16):]=0; q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
            if q.sum()>200: b=cv2.dilate(q,np.ones((15,15),np.uint8)); f=4; sm=cv2.inpaint(cv2.resize(z,None,fx=1/f,fy=1/f,interpolation=cv2.INTER_AREA),cv2.resize(b,(z.shape[1]//f,z.shape[0]//f),interpolation=cv2.INTER_NEAREST),6,cv2.INPAINT_TELEA); up=cv2.resize(sm,(z.shape[1],z.shape[0]),interpolation=cv2.INTER_CUBIC); w=cv2.GaussianBlur(b.astype(np.float32),(0,0),4)[...,None]; z=(up*w+z*(1-w)).astype(np.uint8); im=Image.fromarray(z); print('fix',k,int(q.sum()))
        im.save(f'{O}nd-{out}-{c}{k}.webp',quality=88 if k=='0' else 82,method=6)
    im=Image.open(f'{R}{pre}depth{k}.png'); a=np.asarray(im); a=a[...,0] if a.ndim==3 else a; a=a.astype(np.float64)/(65535 if a.dtype==np.uint16 else 255); a[a<=0]=1
    # край кристалла: сетка берёт ближнюю глубину из окна, чтобы грань двигалась целиком, а тянулся фон за ней
    from scipy.ndimage import minimum_filter
    h,w=a.shape; t=(512,288) if w>h else (288,512); m=minimum_filter(a,size=int(round(w/t[0]*4))|1); g=np.where(a-m>.012,m,a)   # .012 ≈ 6 % расстояния
    yy=((np.arange(t[1])+.5)*h/t[1]).astype(int); xx=((np.arange(t[0])+.5)*w/t[0]).astype(int); b=g[yy][:,xx]; q=np.round(np.clip(b,0,1)*1023).astype(int); o=np.zeros(q.shape+(3,),np.uint8); o[...,0]=q>>2; o[...,1]=(q&3)*85; Image.fromarray(o).save(f'{O}nd-{out}-d{k}.webp',lossless=True,quality=100,method=6)
    print(k,im.mode,[os.path.getsize(f'{O}nd-{out}-{c}{k}.webp')//1024 for c in (sys.argv[4] if len(sys.argv)>4 else 'hl')+'d' if c!='u' or k=='0'])
