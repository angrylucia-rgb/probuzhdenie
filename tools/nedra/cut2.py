import cv2, numpy as np
D='/home/claude/nedra/im/'
def grab(im,box,pad=14,up=1,it=8,sure=None):
    x0,y0,x1,y1=box; c=im[y0-pad:y1+pad,x0-pad:x1+pad]; c=cv2.resize(c,None,fx=up,fy=up,interpolation=cv2.INTER_LANCZOS4); m=np.full(c.shape[:2],cv2.GC_BGD,np.uint8); p=pad*up; m[p//2:-p//2,p//2:-p//2]=cv2.GC_PR_BGD; m[p:-p,p:-p]=cv2.GC_PR_FGD
    if sure is not None: sure(m)
    cv2.grabCut(c,m,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK); a=((m==1)|(m==3)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(a); k=1+np.argmax(st[1:,4]); a=(l==k).astype(np.uint8); return c,a
im=cv2.imread(D+'okean-svet.jpeg'); T=[]
for q in ((607,658,912,783),(1058,628,1358,748)):
    b=(1550+q[0]//2,760+q[1]//2,1550+q[2]//2+1,760+q[3]//2+1); c,a=grab(im,b,14,4); al=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.6); al=np.clip((al-.35)/.45,0,1); ys,xs=np.where(a>0); T.append((c,al,(xs.min(),ys.min(),xs.max(),ys.max()))); print(c.shape,T[-1][2])
np.save(D+'fish.npy',np.array(T,dtype=object),allow_pickle=True)
w=cv2.imread(D+'okean-sumerki.jpeg'); s=2986/1600; b=[int(v*s) for v in (716,203,1440,492)]
g=np.clip((w.astype(np.float32)/255)**.55*255,0,255).astype(np.uint8)     # тени светлее — для вырезания
def sure(m):
    P=(np.array([(740,390),(880,320),(1080,222),(1250,225),(1300,245),(1230,300),(1080,370),(900,440),(800,475),(745,450)])*s-np.array([b[0]-14,b[1]-14])).astype(np.int32); cv2.fillPoly(m,[P],cv2.GC_PR_FGD); Q=(P-P.mean(0))*.62+P.mean(0); cv2.fillPoly(m,[Q.astype(np.int32)],cv2.GC_FGD); k=1379/1100; B=((np.array([(922,752),(1010,712),(1105,648),(1160,628),(1225,582),(1262,566),(1268,585),(1300,602),(1318,598),(1358,560),(1440,538),(1484,518),(1500,900),(900,900)])-np.array([400,447]))*k).astype(np.int32); cv2.fillPoly(m,[B],cv2.GC_BGD)
c,a=grab(g,b,14,1,10,sure); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); cw=w[b[1]-14:b[3]+14,b[0]-14:b[2]+14]; np.save(D+'whale.npy',np.array([cw,a,b],dtype=object),allow_pickle=True); print('whale',a.sum(),cw.shape)
v=np.full((900,1500,3),(90,60,200),np.uint8); y=0
for c_,al,_ in T:
    h,w_=c_.shape[:2]; r=c_*al[...,None]+np.array((90,60,200))*(1-al[...,None]); r=cv2.resize(r,(w_//2,h//2)); v[y:y+r.shape[0],:r.shape[1]]=r; y+=r.shape[0]
g2=g[b[1]-14:b[3]+14,b[0]-14:b[2]+14]; r=g2*a[...,None]+np.array((90,60,200))*(1-a[...,None]); r=cv2.resize(r.astype(np.float32),(1100,int(r.shape[0]*1100/r.shape[1]))); v[900-r.shape[0]:,1500-1100:]=np.maximum(0,r); cv2.imwrite(D+'v.png',v)

# атлас: рыбы 2× (по 512×256) и кашалот; прозрачность — мягкая, цвет подтянут за край
def edge(c,a,r=9):
    c=c.astype(np.float32); m=(cv2.erode(a.astype(np.uint8),np.ones((3,3)),iterations=2)>0).astype(np.float32); w=cv2.GaussianBlur(m,(0,0),r); f=cv2.GaussianBlur(c*m[...,None],(0,0),r)/np.maximum(w,1e-3)[...,None]; return np.where(m[...,None]>0,c,f)
A=np.zeros((256,1024,4),np.float32)
for i,(c_,al,q) in enumerate(T):
    x0,y0,x1,y1=q; cx,cy=(x0+x1)/2,(y0+y1)/2; w_=(x1-x0)*1.04; M=np.array([[480/w_,0,256-cx*480/w_],[0,480/w_,128-cy*480/w_]]); e=edge(c_,(al>.5)); A[:,i*512:(i+1)*512,:3]=cv2.warpAffine(e.astype(np.float32),M,(512,256),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); A[:,i*512:(i+1)*512,3]=cv2.warpAffine(al.astype(np.float32),M,(512,256),flags=cv2.INTER_AREA)*255
cv2.imwrite(D+'fish.png',np.clip(A,0,255).astype(np.uint8))
al=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.8); al=np.clip((al-.3)/.5,0,1); e=edge(cw,a,12); O=np.dstack([e,al*255]); cv2.imwrite(D+'whale.png',np.clip(O,0,255).astype(np.uint8)); print(O.shape)
# фон без кашалота
exec(open('cut.py').read().split("im=cv2.imread(D+'okean-svet")[0])
mk=np.zeros(w.shape[:2],np.uint8); y0,x0=b[1]-14,b[0]-14; mk[y0:y0+a.shape[0],x0:x0+a.shape[1]]=a; mk=cv2.dilate(mk,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))>0; f=fillbg(w,mk); so=cv2.GaussianBlur(mk.astype(np.float32),(0,0),12)[...,None]; o=f*so+w*(1-so)+np.random.normal(0,.7,w.shape[:2]+(1,))*so; cv2.imwrite(D+'sumerki_bg.png',np.clip(o,0,255).astype(np.uint8)); v=np.vstack([v,cv2.resize(np.clip(o*2.2,0,255).astype(np.uint8),(1500,643))]); cv2.imwrite(D+'v.png',v)
