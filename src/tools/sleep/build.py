"""v202: рельеф спящего (ветка «Сон и сознание», 140-dream.js, 141-sleeper.js).
Из одной иллюстрации с прозрачным фоном (src/sleep.webp — картинка Люсии) считает:
  maps/sleep-body.webp — фигура 2048×600 с прозрачностью, цвет под краем растянут;
  maps/sleep-n.webp    — нормали: слева nx, справа ny (серый 3072×450);
  maps/sleep-z.webp    — глубина 1200×351 (серый): (z + 60)/240 в рабочих пикселях;
  modules/135-data-sleeper.js — точки силуэта (для рассыпания и сборки фигуры) и места центров.
Рабочая шкала: кадр 1200×351,5 — половина вырезки 2400×703 из исходника 2688×1512.
Запуск: cd src/tools/sleep && python3 build.py [папка для проверочных картинок]"""
import numpy as np, cv2, base64, os, sys
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.join(HERE,'../..'); MAPS=os.path.join(SRC,'maps'); DBG=sys.argv[1] if len(sys.argv)>1 else None
X0,Y0,CW,CH=146,458,2400,703; W,H=1200,352
im=np.asarray(Image.open(os.path.join(HERE,'src/sleep.webp')).convert('RGBA'))[Y0:Y0+CH,X0:X0+CW].copy()
ii=nd.distance_transform_edt(im[...,3]<215,return_distances=False,return_indices=True); out=im[...,3]<215; near=nd.distance_transform_edt(out)<26
im[...,:3]=np.where((out&near)[...,None],im[ii[0],ii[1],:3],im[...,:3]); im[...,:3]*=(~out|near)[...,None]
Image.fromarray(im).resize((2048,600),Image.LANCZOS).save(os.path.join(MAPS,'sleep-body.webp'),quality=84,method=6)
w=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; al=w[...,3]; m=al>.4; L=(w[...,:3]@np.float32([.3,.59,.11]))
# ---- тело: капсулы и эллипсоиды; координаты сняты с кадра 1600×900 ----
def P(x,y,z=0): return np.array([(x*1.68-X0)/2,(y*1.68-Y0)/2,z],float)
S=[]
def cap(a,b,r1,r2,k=10): S.append(('c',P(*a),P(*b),r1,r2,k))
def ell(c,r,k=10): S.append(('e',P(*c),np.array(r,float),0,0,k))
ell((280,372,26),(56,58,54),4); cap((300,395,40),(338,430,34),34,30,14); cap((296,372,72),(314,412,84),7,10,8)   # голова, челюсть, нос
cap((372,410,8),(430,430,2),38,46,14)
cap((462,470,4),(560,500,4),88,98,24); cap((560,500,4),(700,540,2),98,84,26); cap((700,540,2),(830,540,4),84,84,24)      # грудь, живот, таз
cap((525,372,2),(710,385,40),40,33,14); cap((710,385,40),(900,406,66),32,22,10); cap((915,412,72),(975,440,78),20,16,8); cap((965,425,82),(1030,462,66),9,7,6); cap((940,430,88),(965,458,86),8,7,5)
cap((840,480,24),(1080,512,38),56,42,16); cap((1080,512,38),(1320,552,16),40,21,10); cap((1330,556,18),(1420,570,22),22,20,8); cap((1420,566,24),(1478,576,30),19,10,8)
cap((820,604,8),(1060,616,10),48,38,14); cap((1060,616,10),(1310,618,6),37,21,10); cap((1320,616,8),(1420,624,12),22,20,8); cap((1420,620,14),(1478,630,20),18,10,8)
cap((340,560,-20),(165,625,-6),36,28,12); cap((158,630,-4),(228,476,14),26,20,10); cap((232,460,14),(236,410,4),18,18,8)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def sdf(Q):
    d=None
    for t,a,b,r1,r2,k in S:
        if t=='c': ab=b-a; u=np.clip(((Q-a)@ab)/(ab@ab),0,1); q=np.linalg.norm(Q-a-u[...,None]*ab,axis=-1)-(r1+(r2-r1)*u)
        else: p=Q-a; k0=np.linalg.norm(p/b,axis=-1); k1=np.linalg.norm(p/(b*b),axis=-1)+1e-9; q=k0*(k0-1)/k1
        if d is None: d=q; continue
        h=np.clip(.5+.5*(d-q)/k,0,1); d=d*(1-h)+q*h-k*h*(1-h)
    return d
dep=np.full((H,W),np.nan,np.float32)
for z in np.arange(-50,170,2.): q=sdf(np.stack([xx,yy,np.full_like(xx,z)],-1)); dep=np.where(q<0,z+np.clip(-q,0,2),dep)
sil=~np.isnan(dep); print('совпадение с силуэтом',round(float((sil&m).sum()/(sil|m).sum()),3))
i2=nd.distance_transform_edt(~sil,return_distances=False,return_indices=True); d=cv2.GaussianBlur(dep[i2[0],i2[1]],(0,0),2.5)
e=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5); r=np.clip(e/26,0,1); d=d-(1-np.sqrt(np.clip(1-(1-r)**2,0,1)))*28
d=np.where(m,d,1e3).astype(np.float32)          # спереди нет отвесных стенок
for _ in range(160):
    q=d.copy()
    for dx,dy,k in((1,0,1),(-1,0,1),(0,1,1),(0,-1,1),(1,1,1.414),(-1,1,1.414),(1,-1,1.414),(-1,-1,1.414)): q=np.minimum(q,np.roll(np.roll(d,dx,1),dy,0)+1.5*k)
    if np.abs(q-d).max()<.01: break
    d=q
f=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); d=cv2.GaussianBlur(d[f[0],f[1]],(0,0),2.0); print('глубина',d.min(),d.max())
Image.fromarray((np.clip((d+60)/240,0,1)*255).round().astype(np.uint8)).save(os.path.join(MAPS,'sleep-z.webp'),quality=92,method=6)
# ---- нормали: форма + складки ткани и черты лица из самой картинки ----
nw,nh=1536,450; s=nw/W; D=cv2.resize(d,(nw,nh),interpolation=cv2.INTER_CUBIC); a2=cv2.resize(im,(nw,nh),interpolation=cv2.INTER_AREA).astype(np.float32)/255; m2=a2[...,3]>.45; L2=a2[...,:3]@np.float32([.3,.59,.11])
f2=nd.distance_transform_edt(~m2,return_distances=False,return_indices=True); L2=L2[f2[0],f2[1]]; hi=cv2.GaussianBlur(L2,(0,0),1.3)-cv2.GaussianBlur(L2,(0,0),14); skin=np.clip((a2[...,0]-a2[...,2]-.10)*8,0,1); skin=cv2.GaussianBlur(skin,(0,0),4)
h=cv2.GaussianBlur(D,(0,0),5)+np.clip(hi,-.2,.2)*(30*(1-skin)+11*skin)
gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*s; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*s; n=np.dstack([-gx,gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); n[...,:2]=n[f2[0],f2[1],:2]
Image.fromarray(((np.hstack([n[...,0],n[...,1]])*.5+.5)*255).round().astype(np.uint8)).save(os.path.join(MAPS,'sleep-n.webp'),quality=80,method=6)
# ---- точки силуэта и центры ----
rs=np.random.RandomState(7); N=5600; ys,xs=np.where(m); pr=np.where(e[ys,xs]<=2.5,5.,1.)*(.35+L[ys,xs]); k=rs.choice(len(ys),N,p=pr/pr.sum()); b=bytearray()
for j in k:
    x=(xs[j]+rs.rand())/W*65535; y=(ys[j]+rs.rand())/H*65535; b+=int(x).to_bytes(2,'little')+int(y).to_bytes(2,'little')+bytes([int(min(255,L[ys[j],xs[j]]*255)),int(min(255,e[ys[j],xs[j]]))])
CHP=[(806,560),(742,548),(645,532),(532,492),(398,436),(291,384),(244,322)]; ch=[]
for x,y in CHP: q=P(x,y); ch.append([round(float(q[0]),1),round(float(q[1]),1),round(float(d[int(np.clip(q[1],0,H-1)),int(q[0])]),1)])
eyes=[[round(float(P(*q)[0]),1),round(float(P(*q)[1]),1)] for q in((272,405),(315,368))]
open(os.path.join(SRC,'modules/135-data-sleeper.js'),'w',encoding='utf-8').write(f'''
// Спящий: точки силуэта из картинки Люсии (src/tools/sleep/build.py). На точку 6 байт:
// x, y (uint16 · доля ширины/высоты), яркость (uint8), расстояние до края в пикселях (uint8); ch — центры [x, y, глубина], eyes — веки
const SLEEPER = {{ W:{W}, H:{H}, n:{N}, ch:{ch}, eyes:{eyes}, d:"{base64.b64encode(bytes(b)).decode()}" }};
''')
print('центры',ch)
if DBG:
    lt=np.array([-.35,.75,.56]); lt/=np.linalg.norm(lt); nz=np.sqrt(np.clip(1-n[...,0]**2-n[...,1]**2,0,1)); sh=np.clip(n[...,0]*lt[0]+n[...,1]*lt[1]+nz*lt[2],0,1); g=(sh*255*m2).astype(np.uint8); zz=cv2.resize((np.clip((d+60)/240,0,1)*255*m).astype(np.uint8),(nw,nh)); ov=(a2[...,:3]*255*m2[...,None]).astype(np.uint8)
    o=np.vstack([np.dstack([zz]*3),np.dstack([g]*3),ov]).copy()
    for x,y,_ in ch: cv2.circle(o,(int(x*s),int(y*s)+2*nh),8,(255,120,0),2)
    for x,y in eyes: cv2.circle(o,(int(x*s),int(y*s)+2*nh),5,(0,255,0),2)
    Image.fromarray(o).save(f'{DBG}/sleep_dbg.png')
