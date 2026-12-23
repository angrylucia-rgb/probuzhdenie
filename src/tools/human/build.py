"""v199: рельеф для слоёв «Тело», «Мышцы», «Органы», «Скелет».
Из плоских иллюстраций (113-data-anatomy.js) считает:
  maps/human-n-<слой>.webp — нормали 1024 px: слева nx, справа ny (серый 2048×1024, без потерь на цветности);
  maps/human-z.webp        — глубина четырёх слоёв, атлас 2×2 по 512 px (тело, мышцы / органы, кость);
  maps/human-fib.webp      — направление мышечных волокон: слева cos2θ, справа sin2θ;
  maps/human-bone-2048.webp — скелет в полном размере; карты частей скелета — прямо в 113-data-anatomy.js.
Фигура — сглаженное объединение капсул и эллипсоидов; совпадение с силуэтом ≈ 91 %.
Запуск: cd src/tools/human && python3 build.py [папка для проверочных картинок]"""
import numpy as np, cv2, json, re, base64, io, sys, os
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.join(HERE,'../..'); DATA=os.path.join(SRC,'modules/113-data-anatomy.js'); MAPS=os.path.join(SRC,'maps'); DBG=sys.argv[1] if len(sys.argv)>1 else None
S=[]
def cap(a,b,r1,r2,k=10): S.append(('c',np.array(a,float),np.array(b,float),r1,r2,k))
def ell(c,r,k=10): S.append(('e',np.array(c,float),np.array(r,float),0,0,k))
ell((259,86,8),(35,45,42),4); ell((259,116,18),(25,28,30),8); ell((259,97,50),(5,11,7),5)
for s in(-1,1): ell((259+s*37,93,2),(4,11,7),3)
cap((259,135,2),(259,172,-4),23,26,10)
for s in(-1,1): cap((259+s*18,160,-10),(259+s*66,186,-6),17,24,14)
ell((259,222,4),(66,58,40),20); ell((259,300,0),(56,60,36),24); ell((259,362,2),(64,40,42),22)
for s in(-1,1): ell((259+s*29,214,32),(29,21,14),12)
for s in(-1,1):
    cap((259+s*78,196,-4),(259+s*88,295,-14),24,19,10); cap((259+s*88,295,-14),(259+s*103,374,-8),19,13,8)
    cap((259+s*30,388,22),(259+s*146,424,48),40,35,14)
cap((114,428,60),(275,440,96),31,18,10); cap((404,428,52),(262,444,66),31,18,10)
cap((275,436,98),(352,394,84),17,14,8); cap((262,444,66),(172,396,72),14,13,8)
def sdf(P):
    d=None
    for t,a,b,r1,r2,k in S:
        if t=='c':
            ab=b-a; u=np.clip(((P-a)@ab)/(ab@ab),0,1); q=np.linalg.norm(P-a-u[...,None]*ab,axis=-1)-(r1+(r2-r1)*u)
        else:
            p=(P-a); k0=np.linalg.norm(p/b,axis=-1); k1=np.linalg.norm(p/(b*b),axis=-1)+1e-9; q=k0*(k0-1)/k1
        if d is None: d=q; continue
        h=np.clip(.5+.5*(d-q)/k,0,1); d=d*(1-h)+q*h-k*h*(1-h)
    return d
N=512; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); dep=np.full((N,N),np.nan,np.float32)
for z in np.arange(-60,150,2.):
    q=sdf(np.stack([xx,yy,np.full_like(xx,z)],-1)); dep=np.where(q<0,z+np.clip(-q,0,2),dep)
sil=~np.isnan(dep)
txt=open(DATA,encoding='utf-8').read(); m=re.search(r'const REFIMG = (\{.*?\});\n',txt); REF=json.loads(m.group(1)); m2=re.search(r'const REGIONS = (\{.*\});\n?',txt); REG=json.loads(m2.group(1))
def img(k): return Image.open(io.BytesIO(base64.b64decode(REF[k].split(',',1)[1])))
def enc(im,fmt,**kw): b=io.BytesIO(); im.save(b,fmt,**kw); return b.getvalue()
def b64(b,t): return f'data:image/{t};base64,'+base64.b64encode(b).decode()
# ---- скелет Люсии: посадка в силуэт тела и карта частей ----
raw=np.asarray(Image.open(os.path.join(HERE,'src/bones-2048.png')).convert('RGBA')).astype(np.float32); raw[...,:3]*=raw[...,3:]/255
def fit(sz):
    k=.45*sz/1024; M=np.float32([[k,0,(518-1037*.45)*sz/1024],[0,k,(94-165*.45)*sz/1024]])
    sup=raw if k>.8 else cv2.GaussianBlur(raw,(0,0),.42/k); o=cv2.warpAffine(sup,M,(sz,sz),flags=cv2.INTER_CUBIC).clip(0,255); a=o[...,3:]/255; o[...,:3]=np.where(a>.01,o[...,:3]/np.maximum(a,.01),0); return Image.fromarray(o.clip(0,255).astype(np.uint8))
def bleed(im):   # цвет под прозрачностью — от ближайшего пикселя, иначе по краю тёмная кайма
    a=np.asarray(im).copy(); ii=nd.distance_transform_edt(a[...,3]<200,return_distances=False,return_indices=True); c=a[ii[0],ii[1],:3]; near=nd.distance_transform_edt(a[...,3]<200)<12; a[...,:3]=np.where((a[...,3:]<200)&near[...,None],c,a[...,:3]); return Image.fromarray(a)
bone=bleed(fit(1024)); bone2=bleed(fit(2048))
# капсулы частей: (id, a, b, r) с глубиной z центра (в шкале 512)
B=[(1,(519,150),(519,240),62,None),(2,(519,292),(519,352),24,-4),(3,(376,356),(500,360),9,6),(3,(662,356),(538,360),9,6),(3,(400,388),(436,400),20,-14),(3,(638,388),(602,400),20,-14),
 (4,(519,372),(519,486),16,None),(5,(519,500),(519,690),20,-8),(6,(446,692),(462,740),38,4),(6,(592,692),(576,740),38,4),(6,(519,712),(519,790),26,-4),(6,(470,790),(568,790),16,10),
 (7,(376,384),(352,602),15,-10),(7,(662,384),(690,602),15,-10),(8,(346,618),(318,764),19,-10),(8,(694,618),(724,764),19,-10),(9,(290,823),(336,819),9,4),(9,(286,897),(338,893),15,4),(9,(704,819),(750,823),9,4),(9,(702,893),(754,897),15,4),
 (10,(436,752),(200,832),19,None),(10,(604,752),(838,824),19,None),(10,(196,850),(196,860),24,48),(10,(846,846),(846,856),24,44),(11,(250,862),(566,822),21,None),(11,(800,858),(520,842),17,None),(12,(330,778),(486,808),24,72),(12,(588,812),(736,776),26,88)]
Zl={10:(18,50),11:(66,92)}
for s in(-1,1):   # рёбра — дугами
    for j in range(11): B.append((4,(519+s*30,372+j*18),(519+s*(74+min(j,5)*8),392+j*20),16,None))
Y,X=np.mgrid[0:1024,0:1024].astype(np.float32); best=np.full((1024,1024),1e9,np.float32); lab=np.zeros((1024,1024),np.int32); zc=np.zeros((1024,1024),np.float32); nth={}
for (i,a,b,r,z) in B:
    a=np.array(a,float); b=np.array(b,float); ab=b-a; u=np.clip(((X-a[0])*ab[0]+(Y-a[1])*ab[1])/max(ab@ab,1),0,1); d=np.hypot(X-a[0]-u*ab[0],Y-a[1]-u*ab[1])-r
    if z is None and i in Zl: n=nth.get(i,0); nth[i]=n+1; z0,z1=Zl[i]; zz=(z0+(z1-z0)*u)-(22*n if i==11 else 0)
    elif z is None: zz=np.nan
    else: zz=np.full_like(X,z)
    w=d<best; best=np.where(w,d,best); lab=np.where(w,i,lab); zc=np.where(w,zz,zc)
ba=np.asarray(bone)[...,3]; bm=ba>110; lab=np.where(bm,lab,0)
dt=cv2.distanceTransform(bm.astype(np.uint8),cv2.DIST_L2,5); loc=np.ones_like(dt)
for i in range(1,13): q=np.where(lab==i,dt,0); loc=np.where(lab==i,cv2.dilate(q,np.ones((35,35),np.uint8)),loc)
G=np.clip(dt/np.maximum(loc,3),0,1); TY={r['id']:r['type'] for r in REG['bone']}
SP=np.zeros((1024,1024),np.float32)
for i in range(1,13):
    if TY[i]!='long': SP[lab==i]=1; continue
    for (j,a,b,r,z) in B:
        if j!=i: continue
        for p in(a,b): SP=np.where((lab==i),np.maximum(SP,np.clip(1.5-np.hypot(X-p[0],Y-p[1])/38,0,1)),SP)
bd=np.dstack([lab*10,(G*255).round(),(SP*255).round()]).astype(np.uint8)
at=np.zeros((1024,1024),np.uint8)
for i in range(1,13): t=cv2.GaussianBlur((lab==i).astype(np.float32),(0,0),5); t=cv2.resize(t,(256,256),interpolation=cv2.INTER_AREA); k=i-1; at[(k//4)*256:(k//4+1)*256,(k%4)*256:(k%4+1)*256]=(np.clip(t*1.25,0,1)*255).astype(np.uint8)
for r in REG['bone']:
    q=lab==r['id']; cs,n=nd.label(cv2.dilate(q.astype(np.uint8),np.ones((9,9),np.uint8))); parts=[]
    halves=[q&(X<519),q&(X>=519)] if r['key'] in('girdle','hum','fore','hand','femur','foot') else [lab==11] if r['key']=='tib' else [q]
    for h in halves: ys,xs=np.where(h); parts.append([round(float(xs.mean())/1024,4),round(float(ys.mean())/1024,4),round(float(np.sqrt(h.sum()/np.pi)/1024*1.15),4)])
    if r['key']=='tib': parts=[[.42,.822,.075],[.64,.836,.06]]
    r['parts']=parts; ys,xs=np.where(q); r['c']=[round(float(xs.mean())/1024,4),round(float(ys.mean())/1024,4)]; r['n']=int(q.sum())
bw=bone.copy(); REF['bone']=b64(enc(bw,'WEBP',quality=88,method=6),'webp'); REF['bone_d']=b64(enc(Image.fromarray(bd),'PNG',optimize=True),'png'); REF['bone_s']=b64(enc(Image.fromarray(at),'PNG',optimize=True),'png')
open(DATA,'w',encoding='utf-8').write(txt[:m.start(1)]+json.dumps(REF)+txt[m.end(1):m2.start(1)]+json.dumps(REG,ensure_ascii=False)+txt[m2.end(1):])
bone2.save(os.path.join(MAPS,'human-bone-2048.webp'),quality=84,method=6)
# ---- рельеф ----
idx=nd.distance_transform_edt(~sil,return_distances=False,return_indices=True); base=cv2.resize(dep[idx[0],idx[1]],(1024,1024),interpolation=cv2.INTER_CUBIC)   # глубина в шкале 512, сетка 1024
ATL=np.zeros((1024,1024),np.uint8)
def limit(d,m,s=1.25):   # спереди нет отвесных стенок: нижняя огибающая с ограниченным наклоном
    d=np.where(m,d,1e3).astype(np.float32)
    for _ in range(200):
        q=d.copy()
        for dx,dy,w in((1,0,1),(-1,0,1),(0,1,1),(0,-1,1),(1,1,1.414),(-1,1,1.414),(1,-1,1.414),(-1,-1,1.414)): q=np.minimum(q,np.roll(np.roll(d,dx,1),dy,0)+s*.5*w)
        if np.abs(q-d).max()<.01: break
        d=q
    f=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return cv2.GaussianBlur(d[f[0],f[1]],(0,0),2.2)      # снаружи — глубина ближайшего края
def relief(name,im,slot,det,sig,dd=None):
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; al=a[...,3]; m=al>.4; L=(a[...,:3]@np.float32([.3,.59,.11]))*al
    e=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)
    if dd is None: w=np.clip(e/32,0,1); d=base-(1-np.sqrt(np.clip(1-(1-w)**2,0,1)))*34
    else: d=dd
    d=limit(d,m); z=np.clip((d+90)/250,0,1)
    zz=cv2.resize(z,(512,512),interpolation=cv2.INTER_AREA); ATL[(slot//2)*512:(slot//2+1)*512,(slot%2)*512:(slot%2+1)*512]=(zz*255).round()
    f=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); Lf=L[f[0],f[1]]; hi=cv2.GaussianBlur(Lf,(0,0),sig)-cv2.GaussianBlur(Lf,(0,0),sig*11)
    h=cv2.GaussianBlur(d,(0,0),11 if name=='body' else 3)+np.clip(hi,-.25,.25)*det
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*2; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*2   # шкала 512: шаг сетки — полпикселя
    n=np.dstack([-gx,gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); n[...,:2]=n[f[0],f[1],:2]
    o=np.hstack([n[...,0],n[...,1]]); Image.fromarray(((o*.5+.5)*255).round().astype(np.uint8)).save(os.path.join(MAPS,f'human-n-{name}.webp'),quality=80,method=6)
    if DBG: Image.fromarray((z*255).astype(np.uint8)).save(f'{DBG}/z_{name}.png'); im.save(f'{DBG}/{name}.png')
relief('body',img('body'),0,9,2.2)
relief('mus',img('mus'),1,34,1.0)
# органы лежат глубже кожи и сами выпуклые
od=np.asarray(img('org_d').convert('RGB'))[...,0]; oid=np.round(od/10).astype(int); do=base.copy(); oa=np.asarray(img('org').convert('RGBA'))[...,3]>100
e=cv2.distanceTransform(oa.astype(np.uint8),cv2.DIST_L2,5); w=np.clip(e/32,0,1); do-= (1-np.sqrt(np.clip(1-(1-w)**2,0,1)))*34
off={2:-9,3:-14,4:-12,5:-5,6:-11,7:-9,8:-9,9:-11,10:-8,11:-14}; amp={2:9,3:5,4:13,5:15,6:12,7:12,8:9,9:8,10:6,11:4}
for i in off:
    q=(oid==i).astype(np.uint8); t=cv2.distanceTransform(q,cv2.DIST_L2,5); R=max(t.max(),1); do=np.where(q>0,do+off[i]+amp[i]*np.sqrt(np.clip(1-(1-np.clip(t/(R*.8),0,1))**2,0,1)),do)
relief('org',img('org'),2,26,1.0,do)
zb=np.where(np.isnan(zc),base-16,zc); zb=np.where(lab>0,zb,0)
bz=zb+np.sqrt(np.clip(loc**2-(loc-np.minimum(dt,loc))**2,0,None))*.5
bz=np.where((lab==1),base-5-(1-np.sqrt(np.clip(1-(1-np.clip(dt/34,0,1))**2,0,1)))*24,bz)
relief('bone',bone,3,22,1.0,bz.astype(np.float32))
Image.fromarray(ATL).save(os.path.join(MAPS,'human-z.webp'),quality=92,method=6)
# волокна мышц: направление наименьшего изменения яркости (тензор структуры)
a=np.asarray(img('mus').convert('RGBA')).astype(np.float32)/255; L=(a[...,:3].mean(-1)*a[...,3]); gx=cv2.Sobel(L,cv2.CV_32F,1,0,ksize=5); gy=cv2.Sobel(L,cv2.CV_32F,0,1,ksize=5); g=lambda v:cv2.GaussianBlur(v,(0,0),9)
Jxx,Jyy,Jxy=g(gx*gx),g(gy*gy),g(gx*gy); c=-(Jxx-Jyy); s=-2*Jxy; r=np.sqrt(c*c+s*s)+1e-6; coh=np.clip(r/(Jxx+Jyy+1e-5),0,1)
f=np.hstack([c/r*coh,-s/r*coh]); f=cv2.resize(f,(1024,512),interpolation=cv2.INTER_AREA); Image.fromarray(((f*.5+.5)*255).round().astype(np.uint8)).save(os.path.join(MAPS,'human-fib.webp'),quality=85,method=6)
if DBG:
    pal=np.random.RandomState(3).randint(60,255,(14,3)); pal[0]=0; Image.fromarray(pal[lab].astype(np.uint8)).save(f'{DBG}/lab.png'); Image.fromarray(bd).save(f'{DBG}/bd.png')
print({r['key']:r['parts'] for r in REG['bone']})
