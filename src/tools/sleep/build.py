"""v202: рельеф спящего (ветка «Сон и сознание», 140-dream.js, 141-sleeper.js).
Из одной иллюстрации с прозрачным фоном (src/sleep.webp — картинка Люсии) считает:
  maps/sleep-body.webp — фигура 2048×600 с прозрачностью, цвет под краем растянут;
  maps/sleep-n.webp    — нормали: слева nx, справа ny (серый 3072×450);
  maps/sleep-z.webp    — глубина 2048×600 (серый): (z + 95)/240 в рабочих пикселях;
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
# ---- рельеф от нейросети (depth/sleep.png, как получен — ../relief/README.md); масштаб — по голове ----
sys.path.insert(0,os.path.join(HERE,'../relief')); import relief as RL
KZ=500; Z0=-95; ZR=240
def P(x,y,z=0): return np.array([(x*1.68-X0)/2,(y*1.68-Y0)/2,z],float)
raw,rm=RL.load(os.path.join(HERE,'depth/sleep.png')); z=RL.smooth((.60-raw)*KZ,rm,2.2,9); print('высоты',round(float(z[rm].min())),round(float(z[rm].max())))
e2=RL.fill(RL.edges(z,rm,3.,3),rm); d=cv2.resize(z,(W,H),interpolation=cv2.INTER_AREA); e=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)
Image.fromarray((np.clip((e2-Z0)/ZR,0,1)*255).round().astype(np.uint8)).resize((2048,600),Image.BILINEAR).save(os.path.join(MAPS,'sleep-z.webp'),quality=93,method=6)
nw,nh=1536,450; s=nw/W; q=cv2.resize(z,(nw,nh),interpolation=cv2.INTER_AREA); m2=cv2.resize(rm.astype(np.float32),(nw,nh),interpolation=cv2.INTER_AREA)>.5
n=RL.normals(q*s,m2,1.0); Image.fromarray(RL.pack(n)).save(os.path.join(MAPS,'sleep-n.webp'),quality=84,method=6)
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
const SLEEPER = {{ W:{W}, H:{H}, cells:"{RL.cells([rm])}", n:{N}, ch:{ch}, eyes:{eyes}, d:"{base64.b64encode(bytes(b)).decode()}" }};
''')
print('центры',ch)
if DBG:
    lt=np.array([-.35,.75,.56]); lt/=np.linalg.norm(lt); Image.fromarray((np.clip(n@lt,0,1)*255*m2).astype(np.uint8)).save(f'{DBG}/rl_sleep.png')
