# вода: рыбы и кашалот вырезаются, фон под ними восстанавливается
import cv2, numpy as np
from scipy import ndimage as ni
D='/home/claude/nedra/im/'
def fillbg(im,mask,q=8):          # мембрана: уравнение Лапласа внутри маски, края — из картинки
    import scipy.sparse as sp, scipy.sparse.linalg as sl
    H,W=mask.shape; h,w=H//q,W//q; w8=cv2.resize((~mask).astype(np.float32),(w,h),interpolation=cv2.INTER_AREA); a=cv2.resize(im.astype(np.float32)*(~mask)[...,None],(w,h),interpolation=cv2.INTER_AREA)/np.maximum(w8,1e-3)[...,None]; m=w8<.98
    ix=-np.ones((h,w),int); ys,xs=np.where(m); ix[ys,xs]=np.arange(len(ys)); R=[];C=[];V=[];B=np.zeros((len(ys),3))
    for n,(y,x) in enumerate(zip(ys,xs)):
        c=0
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            Y,X=y+dy,x+dx
            if 0<=Y<h and 0<=X<w:
                c+=1
                if ix[Y,X]>=0: R.append(n);C.append(ix[Y,X]);V.append(-1.)
                else: B[n]+=a[Y,X]
        R.append(n);C.append(n);V.append(c)
    A=sp.csc_matrix((V,(R,C))); f=sl.splu(A)
    for k in range(3): a[ys,xs,k]=f.solve(B[:,k])
    return cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)
im=cv2.imread(D+'okean-svet.jpeg'); H,W=im.shape[:2]
lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); bg=cv2.GaussianBlur(lab,(0,0),38); d=np.sqrt(((lab-cv2.medianBlur(im,0) if 0 else lab-bg)**2).sum(2))
hp=np.abs(lab[...,0]-cv2.GaussianBlur(lab[...,0],(0,0),14))+1.3*np.abs(lab[...,2]-cv2.GaussianBlur(lab[...,2],(0,0),20))
m=(hp>9); yy,xx=np.mgrid[0:H,0:W]; box=(xx>1290)&(xx<2790)&(yy>505)&(yy<1190); m&=box; m=ni.binary_closing(m,iterations=3); m=ni.binary_fill_holes(m); lb,n=ni.label(m); sz=ni.sum(m,lb,range(1,n+1)); keep=np.isin(lb,1+np.where(sz>160)[0]); mk=cv2.morphologyEx(keep.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(121,121))); mk=cv2.dilate(mk,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))>0
cv2.imwrite(D+'fishmask.png',keep.astype(np.uint8)*255); out=fillbg(im,mk); soft=cv2.GaussianBlur(mk.astype(np.float32),(0,0),14)[...,None]; out=out*soft+im*(1-soft); g=np.random.normal(0,1.1,(H,W,1)); out=np.clip(out+g*soft,0,255).astype(np.uint8); cv2.imwrite(D+'okean_bg.png',out)
o=np.concatenate([cv2.resize(out,(1500,643)),cv2.resize(cv2.cvtColor(keep.astype(np.uint8)*255,cv2.COLOR_GRAY2BGR),(1500,643))]); cv2.imwrite(D+'v.png',o); print(n,keep.sum())
