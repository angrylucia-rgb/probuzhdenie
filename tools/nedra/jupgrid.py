# Поле облаков бури Юпитера в вокселях (numpy). Единица — км, 0 — уровень 1 бар. Чистая математика, без Blender: можно проверять отдельно
import numpy as np, math
rad=math.radians
# азимут, даль, радиус, верх, вынос наковальни
TW=[(24,66,20,32,2.0),(-66,118,25,24,1.8),(70,122,21,19,1.5),(126,100,22,25,1.9),(-174,84,21,29,2.0),(-118,142,27,22,1.7),(2,196,27,20,1.8),(46,205,28,24,1.9)]
_r={}
def lat3(seed,n):
    k=(seed,n)
    if k not in _r: _r[k]=np.random.default_rng(seed).random((n,n,n),dtype=np.float32)*2-1
    return _r[k]
def axis(c,cell,n,off):      # узлы и веса вдоль одной оси
    t=c/cell+off; i=np.floor(t).astype(np.int64); f=(t-i).astype(np.float32); f=f*f*f*(f*(f*6-15)+10); return i%n,(i+1)%n,f
def noise3(xs,ys,zs,cell,seed,cz=None,n=64):
    L=lat3(seed,n); i,j,f=axis(xs,cell,n,.31*seed); a=L[i]*(1-f)[:,None,None]+L[j]*f[:,None,None]; i,j,f=axis(ys,cell,n,.17*seed); a=a[:,i]*(1-f)[None,:,None]+a[:,j]*f[None,:,None]; i,j,f=axis(zs,cz or cell,n,.53*seed); return a[:,:,i]*(1-f)+a[:,:,j]*f
def noise2(X,Y,cell,seed,n=256):
    k=('2',seed)
    if k not in _r: _r[k]=np.random.default_rng(1000+seed).random((n,n),dtype=np.float32)*2-1
    L=_r[k]; u=X/cell+.37*seed; v=Y/cell+.71*seed; i=np.floor(u).astype(np.int64); j=np.floor(v).astype(np.int64); f=u-i; g=v-j; f=f*f*(3-2*f); g=g*g*(3-2*g); i%=n; j%=n; I=(i+1)%n; J=(j+1)%n
    return ((L[i,j]*(1-f)+L[I,j]*f)*(1-g)+(L[i,J]*(1-f)+L[I,J]*f)*g).astype(np.float32)
def fbm2(X,Y,cell,seed,o=6,g=.55):
    s=0.; a=1.; t=0.
    for k in range(o): s=s+a*noise2(X,Y,cell/2.03**k,seed+k*7); t+=a; a*=g
    return s/t
def bill2(X,Y,cell,seed,o=5,g=.5):
    s=0.; a=1.; t=0.
    for k in range(o): s=s+a*np.abs(noise2(X,Y,cell/2.07**k,seed+k*7)); t+=a; a*=g
    return s/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def field(half,dx,z0,z1,dz,inner=None,far=False,extra=0):
    xs=np.arange(-half,half,dx,dtype=np.float32)+dx/2; zs=np.arange(z0,z1,dz,dtype=np.float32)+dz/2; X,Y=np.meshgrid(xs,xs,indexing='ij'); r=np.hypot(X,Y)+1e-3
    # циклон: ярусы закручены спиралью, у центра сильнее
    th=1.9*np.log(r+22); ct,st=np.cos(th),np.sin(th); U=X*ct+Y*st; V=-X*st+Y*ct
    # волнистые волокна: вдоль вращения длинные, поперёк короткие
    ph=np.arctan2(Y,X)+.55*np.log(r+22)*3; 
    fold=fbm2(U+26*fbm2(U,V,70,5,4),V+26*fbm2(U,V,70,9,4),58,11,8,.60)
    fil=fbm2(U+18*fbm2(U,V,40,25,4),(V+18*fbm2(U,V,40,29,4))*2.6,46,31,7,.62)
    storms=[(math.sin(rad(a))*d,math.cos(rad(a))*d,R,t,an) for a,d,R,t,an in TW]
    if far:
        g=np.random.default_rng(77)
        for k in range(extra):
            a=g.uniform(0,2*math.pi); d=280+900*g.random()**1.1; storms.append((math.sin(a)*d,math.cos(a)*d,g.uniform(18,38),g.uniform(12,27),g.uniform(1.3,2.2)))
    wx=X+13*fbm2(X,Y,34,41,4); wy=Y+13*fbm2(X,Y,34,47,4); H=np.full(X.shape,-90,np.float32); AN=np.full(X.shape,-9,np.float32); AT=np.zeros(X.shape,np.float32)
    TU=fbm2(X,Y,15,53,4,.6); g=np.random.default_rng(31); sat=[]
    for (x0,y0,R,top,an) in storms:            # у каждой башни — младшие башенки по краям
        a=g.uniform(0,6.28)
        for k in range(4): b=a+k*1.57+g.uniform(-.5,.5); d=R*g.uniform(.62,1.0); sat.append((x0+math.cos(b)*d,y0+math.sin(b)*d,R*g.uniform(.34,.55),top-g.uniform(7,24),0))
    if far: sat=sat[:len(TW)*4]
    for (x0,y0,R,top,an) in storms:
        d=math.hypot(x0,y0); tx,ty=-y0/d,x0/d; k=R*an*.55; dx_,dy_=X-(x0+tx*k),Y-(y0+ty*k); a=(dx_*tx+dy_*ty)/(R*an*1.2); b=(-dx_*ty+dy_*tx)/(R*an*.75); s=1-np.hypot(a,b); m=s>AN; AN=np.where(m,s,AN); AT=np.where(m,top,AT)
    # толщина ярусов
    A2=(fold*1.0+fil*.9); hA=np.clip((A2-.02)*9,0,1)*ss(24,64,r); B2=fbm2(U+20*fold,V+20*fold,50,61,8,.6)+.35*fil; gx,gy=X-14,Y-16; hole=1-ss(17,40,np.hypot(gx,gy)+22*fbm2(X,Y,30,91,5,.6)); hB=1.4*ss(-.24,.26,B2)*(1-hole); C2=bill2(X,Y,44,71,6,.55)
    fan=np.clip((AN+.60*fbm2(X,Y,24,81,7,.62)+.22)*2.6,0,1)
    n1=None; am=1.
    cells=(15,7.2,3.4,1.65); amp=(6.2,3.3,1.6,.75); nz=len(zs); out=np.zeros((len(xs),len(xs),nz),np.int8); mat=np.zeros_like(out,np.uint8)
    for z0_ in range(0,nz,12):                      # слоями по высоте, чтобы не держать всё в памяти
        zz=zs[z0_:z0_+12]; n1=np.zeros((len(xs),len(xs),len(zz)),np.float32)
        for k,(c,a_) in enumerate(zip(cells,amp)):
            if c>=dx*1.6: n1+=np.abs(noise3(xs,xs,zz,c,3+k))*a_*2.
        for m,z in enumerate(zz):
            e=n1[:,:,m]-5.6                          # складки внутрь, купола наружу
            # башня: столб из клубов, расширяется книзу, наверху купол; складки выпирают вбок, а не только вверх
            H=np.full(X.shape,-60,np.float32); sx=8*(noise2(X,Y+z*.9,30,53)+.5*noise2(X+z*.8,Y,14,54)); sy=8*(noise2(X+z*.9,Y,30,57)+.5*noise2(X,Y-z*.8,14,58))
            for (x0,y0,R,top,an) in storms+sat:
                s=top+1-z; k=abs(x0)+abs(y0); q=np.hypot(X+sx-x0-3*math.sin(z/9+k),Y+sy-y0-3*math.cos(z/11+k)); cap=R*.62
                if s>0: h=R*(.52+.55*min(1,s/70)**.8+.07*math.sin(z/5.5+k))*math.sqrt(1-max(0,1-s/cap)**2)-q
                else: h=-np.hypot(q,s)
                H=np.maximum(H,h)
            f0=(H+e*.95)*.9; f1=(fan*(2.4+1.3*AN.clip(0,1))-np.abs(z-(AT-1.5)-e*.18))*np.where(fan>.02,1,3)-(fan<=.02)*3
            f2=hA*2.2-np.abs(z-13-fold*4)+e*.16-(hA<=.02)*3; zb=-18+fold*7; f3=hB*6.6-np.maximum(z-zb,(zb-z)*.8)+e*.95-1.-(hB<=.02)*4; zc=-47+C2*9; f4=6.5-np.maximum(z-zc,(zc-z)*.6)+e
            F=np.stack([f0,f1,f2,f3,f4]); w=F.argmax(0); F=F.max(0); q=(f0>-.4)&(w>0)&(w<3); F=np.where(q,f0,F); w=np.where(q,0,w)      # внутри наковальни башня остаётся башней
            if inner: k_=np.maximum(np.abs(X),np.abs(Y)); F=np.where(k_<inner,-7.9,F)
            out[:,:,z0_+m]=np.clip(F*16,-127,127); mat[:,:,z0_+m]=w
    return out,mat
