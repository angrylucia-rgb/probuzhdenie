# крона и ствол: цвет (рассвет, ночь), карта движения, глубина, звери → src/maps
import cv2,numpy as np,os
from PIL import Image
from scipy.ndimage import maximum_filter
D='/home/claude/nedra/im/'; L='/home/claude/nedra/les/'; O='/home/claude/repo/src/maps/'
def sv(a,n,q): Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA if a.shape[2]==4 else cv2.COLOR_BGR2RGB)).save(O+n,quality=q,method=6); print(n,a.shape,os.path.getsize(O+n)//1024,'KB')
def dep(n,near,far):
    d=np.load(D+n+'.npy'); t=(640,274); m=maximum_filter(d,size=9); g=np.where(m-d>.05,m,d); h,w=d.shape; yy=((np.arange(t[1])+.5)*h/t[1]).astype(int); xx=((np.arange(t[0])+.5)*w/t[0]).astype(int); g=g[yy][:,xx]; dist=1/(1/far+(1/near-1/far)*g**1.15); q=np.round(np.clip(np.log(dist/.4)/np.log(90/.4),0,1)*1023).astype(int); o=np.zeros(q.shape+(3,),np.uint8); o[...,0]=q>>2; o[...,1]=(q&3)*85; Image.fromarray(o).save(O+f'nd-{n}-d0.webp',lossless=True,quality=100,method=6); return d
T=(2560,1097); Y,X=np.mgrid[0:274,0:640]; X=X/640.; Y=Y/274.
for n,a,b,ne,fa in (('krona','krona-rassvet','krona-noch',1.5,60.),('stvol','stvol-ozero','stvol-noch',1.15,14.)):
    c=cv2.imread(D+a+'.jpeg'); sv(cv2.resize(c,T,interpolation=cv2.INTER_AREA),f'nd-{n}-c0.webp',86); sv(cv2.resize(cv2.imread(D+b+'.jpeg'),T,interpolation=cv2.INTER_AREA),f'nd-{n}-n0.webp',84); d=dep(n,ne,fa); ds=cv2.resize(d.astype(np.float32),(640,274),interpolation=cv2.INTER_AREA); hsv=cv2.cvtColor(cv2.resize(c,(640,274),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV).astype(np.float32); h,s,v=hsv[...,0],hsv[...,1]/255,hsv[...,2]/255
    fog=np.zeros_like(X); wat=np.zeros_like(X); gr=((h>22)&(h<92)&(s>.22)).astype(np.float32)
    if n=='krona': fog=np.clip((v-.34)/.22,0,1)*np.clip((.62-s)/.25,0,1)*np.clip((Y-.33)/.05,0,1)*np.clip((.68-Y)/.08,0,1)*(ds<.28); fol=gr*np.clip((ds-.42)/.12,0,1)*np.clip((.96-X)/.05,.3,1)
    else:
        w=np.zeros((274,640),np.uint8); cv2.fillPoly(w,[(np.array([(.575,.53),(.62,.485),(.72,.49),(.78,.55),(.85,.585),(.92,.60),(1.01,.63),(1.01,.70),(.94,.74),(.86,.80),(.78,.815),(.70,.76),(.665,.72),(.60,.61)])*[640,274]).astype(np.int32)],1); cv2.fillPoly(w,[(np.array([(.855,.50),(.92,.54),(.94,.72),(.905,.745),(.88,.70)])*[640,274]).astype(np.int32)],0); wat=w.astype(np.float32); fol=gr*np.clip((ds-.30)/.1,0,1)*(X>.6)*(Y<.62)*.8+gr*np.exp(-((X-.545)/.09)**2-((Y-.52)/.08)**2)
    B=lambda q,r:cv2.GaussianBlur(q.astype(np.float32),(0,0),r)
    sv((np.clip(np.dstack([B(wat,2.2),B(fol,3),B(fog,4)]),0,1)*255).astype(np.uint8),f'nd-{n}-m0.webp',90)
def crop(q,b,s): x0,y0,x1,y1=[int(v*1024) for v in b]; return cv2.resize(q[y0:y1,x0:x1],s,interpolation=cv2.INTER_AREA)
f=np.load(L+'frog.npy'); sv(np.clip(crop(f,(.06,.20,.96,.84),(900,640)),0,255).astype(np.uint8),'nd-stvol-x0.webp',90)
bx=(.06,.14,.94,.84); sv(np.clip(np.hstack([crop(np.load(L+n+'.npy'),bx,(640,509)) for n in ('body','wing')]),0,255).astype(np.uint8),'nd-krona-x0.webp',90)
v=np.vstack([cv2.resize(cv2.imread(O+f'nd-{n}-m0.webp') if 0 else cv2.cvtColor(np.asarray(Image.open(O+f'nd-{n}-m0.webp').convert('RGB')),cv2.COLOR_RGB2BGR),(1200,514)) for n in ('krona','stvol')]); cv2.imwrite(L+'v3.png',v)
