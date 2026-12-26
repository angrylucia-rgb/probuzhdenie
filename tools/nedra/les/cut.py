# лягушка и колибри: вырезать с серого фона; у колибри крылья отдельно
import cv2,numpy as np
D='/home/claude/nedra/im/'; O='/home/claude/nedra/les/'
def grab(n,rect,fg=None,bg=None,s=1024,extra=None):
    im=cv2.imread(D+n); c=cv2.resize(im,(s,s),interpolation=cv2.INTER_AREA); lab=cv2.cvtColor(c,cv2.COLOR_BGR2LAB).astype(np.float32); m=np.full((s,s),cv2.GC_BGD,np.uint8); x0,y0,x1,y1=[int(v*s) for v in rect]; m[y0:y1,x0:x1]=cv2.GC_PR_BGD
    sat=np.hypot(lab[...,1]-128,lab[...,2]-132); lum=lab[...,0]; k=((sat>16)|(lum<105)|(lum>205)); m[(m==cv2.GC_PR_BGD)&k]=cv2.GC_PR_FGD
    for p in fg or []: cv2.fillPoly(m,[(np.array(p)*s).astype(np.int32)],cv2.GC_FGD)
    for p in bg or []: cv2.fillPoly(m,[(np.array(p)*s).astype(np.int32)],cv2.GC_BGD)
    cv2.grabCut(c,m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK); a=((m==1)|(m==3)).astype(np.uint8); nn,l,st,_=cv2.connectedComponentsWithStats(a); a=np.isin(l,[i for i in range(1,nn) if st[i,4]>1500]).astype(np.uint8); return c,a
def soft(c,a,er=2,r=7):
    e=cv2.erode(a,np.ones((3,3),np.uint8),iterations=er); al=np.clip((cv2.GaussianBlur(e.astype(np.float32),(0,0),1.3)-.25)/.6,0,1); m=(cv2.erode(e,np.ones((3,3),np.uint8),iterations=2)>0).astype(np.float32); w=cv2.GaussianBlur(m,(0,0),r); f=cv2.GaussianBlur(c.astype(np.float32)*m[...,None],(0,0),r)/np.maximum(w,1e-3)[...,None]; col=np.where(m[...,None]>0,c,f); return np.dstack([col,al*255])
F,fa=grab('lyagushka.png',(.09,.22,.93,.83),fg=[[(.15,.32),(.25,.26),(.45,.33),(.75,.46),(.82,.52),(.7,.62),(.5,.62),(.35,.5),(.2,.4)]]); f=soft(F,fa)
K,ka=grab('kolibri.png',(.07,.17,.92,.83),fg=[[(.33,.38),(.42,.36),(.5,.48),(.62,.66),(.55,.68),(.42,.6),(.36,.5)],[(.12,.372),(.25,.374),(.25,.378),(.12,.376)]]); k=soft(K,ka,1)
np.save(O+'frog.npy',f); np.save(O+'bird.npy',k)
v=[]
for q in (f,k):
    for b in ((60,40,20),(200,190,170)): v.append(q[...,:3]*q[...,3:]/255+np.array(b)*(1-q[...,3:]/255))
cv2.imwrite(O+'v2.png',cv2.resize(np.vstack([np.hstack(v[:2]),np.hstack(v[2:])]).astype(np.uint8),(1400,1400)))
yy,xx=np.mgrid[0:1024,0:1024]/1024.
hsv=cv2.cvtColor(f[...,:3].clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); z=((xx>.25)&(xx<.46)&(yy>.575)&(yy<.76)&(hsv[...,1]<75)&(hsv[...,2]<215)).astype(np.uint8); z=cv2.morphologyEx(z,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); z=cv2.dilate(z,np.ones((5,5),np.uint8)); z2=((xx>.63)&(xx<.70)&(yy>.74)&(yy<.80)&(hsv[...,1]<75)).astype(np.uint8); f[...,3]*=1-cv2.GaussianBlur(np.maximum(z,z2).astype(np.float32),(0,0),1.2)
f=np.dstack([soft(F,(f[...,3]>128).astype(np.uint8),0)])
g=np.zeros((1024,1024),np.uint8); cv2.fillPoly(g,[(np.array([(.716,.232),(.742,.272),(.70,.315),(.672,.335),(.70,.27)])*1024).astype(np.int32)],1); k[...,3]*=1-cv2.GaussianBlur(g.astype(np.float32),(0,0),1.5)
w=np.zeros((1024,1024),np.uint8); cv2.fillPoly(w,[(np.array([(.462,.44),(.49,.30),(.62,.15),(.75,.15),(.93,.20),(.93,.30),(.655,.60),(.575,.565),(.535,.475)])*1024).astype(np.int32)],1); w=cv2.GaussianBlur(w.astype(np.float32),(0,0),4)
B=k.copy(); B[...,3]*=1-w; Wg=k.copy(); Wg[...,3]*=w
for n,q in (('frog',f),('body',B),('wing',Wg)): np.save(O+n+'.npy',q)
cv2.imwrite(O+'v2.png',np.hstack([cv2.resize((q[...,:3]*q[...,3:]/255+np.array((90,70,150))*(1-q[...,3:]/255)).astype(np.uint8),(600,600)) for q in (f,B,Wg)]))
