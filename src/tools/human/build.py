"""v199: рельеф для слоёв «Тело», «Мышцы», «Органы», «Скелет».
Из плоских иллюстраций (113-data-anatomy.js) считает:
  maps/human-n-<слой>.webp — нормали 1024 px: слева nx, справа ny (серый 2048×1024, без потерь на цветности);
  maps/human-z.webp        — глубина четырёх слоёв, атлас 2×2 по 1024 px (тело, мышцы / органы, кость);
  maps/human-fib.webp      — направление мышечных волокон: слева cos2θ, справа sin2θ;
  maps/human-bone-2048.webp — скелет в полном размере; карты частей скелета — прямо в 113-data-anatomy.js.
С v203 глубина — не из капсул, а от нейросети: depth/*.png (как получена — ../relief/README.md).
Запуск: cd src/tools/human && python3 build.py [папка для проверочных картинок]"""
import numpy as np, cv2, json, re, base64, io, sys, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../relief')); import relief as RL
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.join(HERE,'../..'); DATA=os.path.join(SRC,'modules/113-data-anatomy.js'); MAPS=os.path.join(SRC,'maps'); DBG=sys.argv[1] if len(sys.argv)>1 else None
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
# масштаб — по голове: от кончика носа до уха ≈ 0,55 ширины головы с ушами (чуть площе жизни: край не тянется); единицы карты — пиксели шкалы 512
KZ=265; Z0=-90; ZR=250; D={}; M={}
for k in('body','mus','org','bone'): D[k],M[k]=RL.load(os.path.join(HERE,'depth',k+'.png'))
zb=(.545-D['body'])*KZ
def fit2(k,reg=None,off=0):   # остальные слои — в ту же систему: подгонка по общей части без выбросов
    q=M['body']&M[k]; q=cv2.erode(q.astype(np.uint8),np.ones((5,5),np.uint8))>0 if k!='bone' else q
    if reg is not None: q&=reg
    x,y=D[k][q],zb[q]; a,b=np.polyfit(x,y,1)
    for _ in range(8): r=np.abs(a*x+b-y); u=r<=np.quantile(r,.75); a,b=np.polyfit(x[u],y[u],1)
    print(k,'масштаб',round(a,1),'сдвиг',round(b,1),'расхождение',round(float(np.median(np.abs(a*x+b-y))),1)); return a*D[k]+b+off
yy,xx=np.mgrid[0:1024,0:1024]; lim=(yy<300)|(yy>760)|(np.abs(xx-519)>125)      # органы лежат глубже кожи: их по коже не равняем
Z={'body':zb,'mus':fit2('mus',off=-1.5),'org':fit2('org',lim,-1),'bone':fit2('bone',off=-9)}
ATL=np.zeros((2048,2048),np.uint8)
for i,k in enumerate(('body','mus','org','bone')):
    m=M[k]; z=RL.smooth(Z[k],m,2.0,4 if k!='bone' else 2); print(k,'высоты',round(float(z[m].min())),round(float(z[m].max())))
    n=RL.normals(z*2,m,1.0 if k!='bone' else .7); Image.fromarray(RL.pack(n)).save(os.path.join(MAPS,f'human-n-{k}.webp'),quality=82,method=6)
    e=RL.fill(RL.edges(z,m,3.),m); ATL[(i//2)*1024:(i//2+1)*1024,(i%2)*1024:(i%2+1)*1024]=(np.clip((e-Z0)/ZR,0,1)*255).round()
    if DBG: l=np.array([-.4,.6,.7]); l/=np.linalg.norm(l); Image.fromarray(np.hstack([(np.clip((e-Z0)/ZR,0,1)*255*m).astype(np.uint8),(np.clip(n@l,0,1)*255*m).astype(np.uint8)])).save(f'{DBG}/rl_{k}.png')
Image.fromarray(ATL).save(os.path.join(MAPS,'human-z.webp'),quality=93,method=6)
open(os.path.join(SRC,'modules/118-data-cells.js'),'w',encoding='utf-8').write(f"""
// v203: где в квадрате картинки есть фигура (64×64 бита) — сетка строится только там (src/tools/human/build.py)
const RL_CELLS = "{RL.cells([M[k] for k in M])}";
""")
# волокна мышц: направление наименьшего изменения яркости (тензор структуры)
a=np.asarray(img('mus').convert('RGBA')).astype(np.float32)/255; L=(a[...,:3].mean(-1)*a[...,3]); gx=cv2.Sobel(L,cv2.CV_32F,1,0,ksize=5); gy=cv2.Sobel(L,cv2.CV_32F,0,1,ksize=5); g=lambda v:cv2.GaussianBlur(v,(0,0),9)
Jxx,Jyy,Jxy=g(gx*gx),g(gy*gy),g(gx*gy); c=-(Jxx-Jyy); s=-2*Jxy; r=np.sqrt(c*c+s*s)+1e-6; coh=np.clip(r/(Jxx+Jyy+1e-5),0,1)
f=np.hstack([c/r*coh,-s/r*coh]); f=cv2.resize(f,(1024,512),interpolation=cv2.INTER_AREA); Image.fromarray(((f*.5+.5)*255).round().astype(np.uint8)).save(os.path.join(MAPS,'human-fib.webp'),quality=85,method=6)
if DBG:
    pal=np.random.RandomState(3).randint(60,255,(14,3)); pal[0]=0; Image.fromarray(pal[lab].astype(np.uint8)).save(f'{DBG}/lab.png'); Image.fromarray(bd).save(f'{DBG}/bd.png')
print({r['key']:r['parts'] for r in REG['bone']})
