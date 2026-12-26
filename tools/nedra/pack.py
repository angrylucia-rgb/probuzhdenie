# кадры сцены → стопки: <сцена>-s<k>.webp — слои света друг под другом, <сцена>-d.webp — все глубины подряд
import sys,os,numpy as np
from PIL import Image
sys.argv=[sys.argv[0]]+sys.argv[1:]; R='/mnt/user-data/uploads/Aweking/nedra/r/'; O='/home/claude/repo/src/maps/'; N=dict(h='heat',l='lamp')
from scipy.ndimage import minimum_filter
def depth(f):
    a=np.asarray(Image.open(f)); a=a[...,0] if a.ndim==3 else a; a=a.astype(np.float64)/(65535 if a.dtype==np.uint16 else 255); a[a<=0]=1
    h,w=a.shape; t=(512,288) if w>h else (288,512); m=minimum_filter(a,size=int(round(w/t[0]*4))|1); g=np.where(a-m>.012,m,a); yy=((np.arange(t[1])+.5)*h/t[1]).astype(int); xx=((np.arange(t[0])+.5)*w/t[0]).astype(int)
    q=np.round(np.clip(g[yy][:,xx],0,1)*1023).astype(int); o=np.zeros(q.shape+(3,),np.uint8); o[...,0]=q>>2; o[...,1]=(q&3)*85; return o
L_='/home/claude/nedra/lo/'
def scene(pre,out,keys,lay,uv=False):
    global R; R=L_ if pre.startswith('lo') else '/mnt/user-data/uploads/Aweking/nedra/r/'
    T=0
    for k in keys:
        s=np.concatenate([np.asarray(Image.open(f'{R}{pre}{N[c]}{k}.png').convert('RGB')) for c in lay],0); f=f'{O}nd-{out}-s{k}.webp'; Image.fromarray(s).save(f,quality=88 if k=='0' else 82,method=6); T+=os.path.getsize(f)
    f=f'{O}nd-{out}-d.webp'; Image.fromarray(np.concatenate([depth(f'{R}{pre}depth{k}.png') for k in keys],0)).save(f,lossless=True,quality=100,method=6); T+=os.path.getsize(f)
    if uv: f=f'{O}nd-{out}-u0.webp'; Image.open(f'{R}{pre}uv0.png').convert('RGB').save(f,quality=86,method=6); T+=os.path.getsize(f)
    print(out,len(keys),T//1024,'KB',flush=True)
A='-2,-1,0,1,2,3'.split(','); C='-2,-1.5,-1,-0.5,0,0.5,1,1.5,2,3'.split(','); K='-2,-1,0,1,2'.split(',')
ALL=dict(mantle=('k_',A,'hl'),mantlep=('p_',A,'hl'),crust=('cr_',C,'lh',True),crustp=('crp_',C,'lh',True),zone=('zo_',A,'hl',True),zonep=('zop_',A,'hl',True),icore=('io_',A,'h'),icorep=('iop_',A,'h'),lower=('lo_',A,'h'),lowerp=('lop_',A,'h'),core=('co_',K,'h'),corep=('cop_',K,'h'),litter=('li_',A,'hl',True),litterp=('lip_',A,'hl',True),roots=('ro_',A,'hl',True),rootsp=('rop_',A,'hl',True),bact=('ba_',A,'hl',True),bactp=('bap_',A,'hl',True))
for n in sys.argv[1:] or ALL: p,k,l,*u=ALL[n]; scene(p,n,k,l,bool(u))
