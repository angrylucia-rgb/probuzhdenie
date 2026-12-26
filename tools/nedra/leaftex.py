# рисунок опавшего листа в координатах (вдоль, поперёк): R — жилки (крупные и сеть), G — мелкая сеть, B — пятна распада
import numpy as np, cv2, sys
from scipy.spatial import cKDTree
W,H=2400,1100
def leaf(seed,npair,ang):
    r=np.random.default_rng(seed); V=np.zeros((H,W),np.float32); c=H/2
    def line(p,w0,w1,val):
        p=np.asarray(p,float); n=len(p)
        for i in range(n-1): t=i/(n-1); w=w0+(w1-w0)*t; cv2.line(V,(int(p[i,0]*8),int(p[i,1]*8)),(int(p[i+1,0]*8),int(p[i+1,1]*8)),float(val*(1-.25*t)),max(1,int(round(w))),cv2.LINE_AA,3)
    x=np.linspace(0,W,200); line(np.stack([x,c+6*np.sin(x/260)],1),26,5,1.)
    S=[]
    for sd in (-1,1):
        L=[]
        for k in range(npair):
            x0=W*(.03+.92*(k+.5*(sd>0)+r.uniform(-.12,.12))/npair); q=[]; a=ang+r.uniform(-.05,.05); x1,y1=x0,c; 
            for j in range(60): t=j/59; x1+=np.cos(a+t*.0)*H*.0105*(1+.9*t*t)*1.0; y1+=sd*np.sin(a)*H*.0118*(1-.30*t*t); q.append((x1,y1+4*np.sin(j*.6+k)))
            line(q,9,2.2,.85); L.append(np.array(q))
        S.append(L)
        for k in range(npair-1):      # перемычки лесенкой
            A,B=L[k],L[k+1]
            for t in np.arange(.06,.97,.052):
                i=min(58,int((t+r.uniform(-.015,.015))*59)); j=min(58,max(0,i+int(r.uniform(-4,1)))); m=(A[i]+B[j])/2+r.normal(0,5,2); line([A[i],m,B[j]],3.2,2.4,.62)
    pts=r.uniform(0,1,(5200,2))*[W,H]; T=cKDTree(pts); g=np.stack(np.meshgrid(np.arange(0,W,2),np.arange(0,H,2)),-1).reshape(-1,2); _,ix=T.query(g,k=2); a_,b_=pts[ix[:,0]],pts[ix[:,1]]; ab=b_-a_; e=np.abs(((a_+b_)/2-g)*ab).sum(1)*0+np.abs((((a_+b_)/2-g)*ab).sum(1))/np.linalg.norm(ab,axis=1); e=e.reshape(H//2,W//2).astype(np.float32); e=cv2.resize(e,(W,H)); N=np.clip(1.15-e/2.6,0,1)
    n=sum(cv2.resize(r.normal(0,1,(int(5*2**k),int(11*2**k))).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)/2**(k*.8) for k in range(7)); n=(n-n.min())/(n.max()-n.min())
    V=np.maximum(cv2.GaussianBlur(V,(0,0),1.0),0); o=np.stack([V,N,n],-1); return (np.clip(o,0,1)*255).astype(np.uint8)
for i,(n,a) in enumerate(((13,.82),(17,.98),(10,.66))): cv2.imwrite(f'/home/claude/nedra/tex/leaf{i}.png',cv2.cvtColor(leaf(i+3,n,a),cv2.COLOR_RGB2BGR))
