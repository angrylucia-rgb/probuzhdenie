# картинки Люсии → файлы сайта: океан (день, сумерки, рыбы, кашалот) и дно (цвет, глубина, карта дыма и червей)
import cv2, numpy as np
from PIL import Image
D='/home/claude/nedra/im/'; O='/home/claude/repo/src/maps/'
def sv(a,n,q,**k): Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA if a.shape[2]==4 else cv2.COLOR_BGR2RGB)).save(O+n,quality=q,method=6,**k); import os; print(n,a.shape,os.path.getsize(O+n)//1024)
lift=lambda a:np.clip((a/255.)**.6*255+np.random.rand(*a.shape[:2],1)-.5,0,255).astype(np.uint8)
sv(cv2.resize(cv2.imread(D+'okean_bg.png'),(2400,1029),interpolation=cv2.INTER_AREA),'nd-ocean-a.webp',86); sv(lift(cv2.resize(cv2.imread(D+'sumerki_bg.png'),(1440,617),interpolation=cv2.INTER_AREA)),'nd-ocean-b.webp',84)
f=cv2.imread(D+'fish.png',-1); sv(f,'nd-ocean-f.webp',88); w=cv2.imread(D+'whale.png',-1).astype(np.float32); c=lift(w[...,:3]); sv(np.dstack([c,w[...,3].astype(np.uint8)]),'nd-ocean-w.webp',88)
im=cv2.imread(D+'dno-kurilshchiki.jpeg'); H,W=im.shape[:2]; sv(cv2.resize(im,(2560,1097),interpolation=cv2.INTER_AREA),'nd-dno-c0.webp',84)
d=np.load(D+'dno.npy'); from scipy.ndimage import maximum_filter
t=(640,274); m=maximum_filter(d,size=9); g=np.where(m-d>.05,m,d); h,w_=d.shape; yy=((np.arange(t[1])+.5)*h/t[1]).astype(int); xx=((np.arange(t[0])+.5)*w_/t[0]).astype(int); g=g[yy][:,xx]; dist=1/(1/15+(1/1.75-1/15)*g); q=np.round(np.clip(np.log(dist/.4)/np.log(90/.4),0,1)*1023).astype(int); o=np.zeros(q.shape+(3,),np.uint8); o[...,0]=q>>2; o[...,1]=(q&3)*85; Image.fromarray(o).save(O+'nd-dno-d0.webp',lossless=True,quality=100,method=6)
# дым: R — где он, G — путь от жерла (0…1 = половина высоты), B — черви (покачивание)
S=640/1600; P=[(1102,150,[(1078,150),(1060,110),(1010,85),(955,60),(950,-5),(1165,-5),(1150,80),(1136,150)]),(1171,180,[(1150,180),(1140,120),(1150,60),(1130,-5),(1245,-5),(1232,60),(1205,120),(1196,180)]),(991,316,[(968,316),(955,240),(905,180),(905,110),(960,85),(1030,110),(1040,180),(1020,260),(1012,316)]),(815,246,[(790,246),(775,180),(755,60),(765,-5),(925,-5),(905,90),(870,180),(846,246)]),(1355,288,[(1334,288),(1310,220),(1265,160),(1300,100),(1390,160),(1395,230),(1380,288)])]
M=np.zeros((274,640),np.float32); G=np.zeros_like(M); yy,xx=np.mgrid[0:274,0:640]
for x,y,p in P:
    k=np.zeros((274,640),np.uint8); cv2.fillPoly(k,[np.round(np.array(p)*S).astype(np.int32)],1); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),3.2)*np.clip((y*S-1-yy)/5,0,1); dd=np.clip((y*S-yy)/137,0,1); G=np.where(k>M,dd,G); M=np.maximum(M,k)
hsv=cv2.cvtColor(cv2.resize(im,(640,274),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV).astype(int); red=((hsv[...,0]>172)|(hsv[...,0]<6))&(hsv[...,1]>110)&(hsv[...,2]>45); wh=(hsv[...,1]<95)&(hsv[...,2]>120); reg=(yy>140)&(((xx>190)&(xx<365))|((xx>440)&(xx<590)))
B=cv2.GaussianBlur(((red|wh)&reg).astype(np.float32),(0,0),4); B=np.clip(B*1.8,0,1)*np.clip((262-yy)/40,0,1); a=(np.dstack([B,G,M])*255).astype(np.uint8); sv(a,'nd-dno-m0.webp',90); cv2.imwrite(D+'v.png',np.vstack([cv2.resize(im,(1280,548)),cv2.resize(a,(1280,548))]))
# профиль рыбы: середина и полувысота вдоль тела
al=f[:,:512,3]; r=[]
for i in range(21):
    c=al[:,min(511,int(i/20*511))]; y=np.where(c>128)[0]; r.append((round(1-(y.mean()/255),3),round((y.max()-y.min())/512,3)) if len(y) else (.5,0))
print(r)
