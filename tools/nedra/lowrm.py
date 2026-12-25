# Нижняя мантия: лучевой расчёт по состояниям конвекции (conv3d.py). Поле периодично по x и y — швов нет.
# Горячее светится само; холодные плиты и плотные «материки» освещены этим жаром (диффузионное приближение) и слабым холодным светом сверху.
# Мир сайта: x — вправо, y — вперёд, z — вверх, 10 единиц = толщина нижней мантии.
import sys,os,time,math,numpy as np, scipy.fft as F
from scipy.ndimage import gaussian_filter, zoom
from numba import njit, prange
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); CX0,CY0=3.62,1.22
def path(s): return np.array([.5*math.sin(s*.8),1.15*s,5.0-(2.1 if s<0 else 1.38)*s])
def dirn(s): return np.array([0,1.,(-.13 if s<0 else -.02)*min(1,abs(s))])
def pose(s):
    d=dirn(s); d=d/np.linalg.norm(d); Z=-d; X=np.cross([0,0,1],Z); X/=np.linalg.norm(X); return path(s),np.stack([X,np.cross(Z,X),Z],1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
PT=np.array([.54,.62,.70,.79,.88,.98]); PC=np.array([[.020,.0008,.0010],[.26,.008,.003],[1.05,.070,.007],[2.8,.42,.040],[6.2,1.9,.30],[10.,5.0,1.5]])
def load(n):
    d=np.load(f'{HERE}/sim/h{n:03d}.npz'); T=d['T'].astype(np.float32)/255; C=d['C'].astype(np.float32)/255; N=T.shape[0]
    f=lambda a:np.ascontiguousarray(np.roll(a,(-int(round(CX0/4*N)),-int(round(CY0/4*N))),(0,1))[:,::-1]); T,C=f(T),f(C)      # камера в (0,0), вперёд — +y
    T=np.pad(T,((2,2),(2,2),(0,0)),mode='wrap'); T=gaussian_filter(T,(.8,.8,.55)).astype(np.float32)[2:-2,2:-2]; return T,C
def glow(T,C):      # свет жара в толще: свёртка излучения с exp(−r/L)/r на грубой сетке
    q=4; t=T[::q,::q,::q].astype(np.float64); c=C[::q,::q,::q]; E=np.stack([np.interp(t,PT,PC[:,i]) for i in range(3)],-1)*ss(.55,.72,t)[...,None]*(1-.7*c[...,None])*.42; n,_,m=t.shape; h=4/n; hz=1/m; M=3*m
    x=np.minimum(np.arange(n),n-np.arange(n))*h; z=np.minimum(np.arange(M),M-np.arange(M))*hz; r=np.sqrt(x[:,None,None]**2+x[None,:,None]**2+z[None,None]**2)+.6*h; P=[]
    for i,L in enumerate((.55,.42,.34)): K=np.exp(-r/L)/(r*r+.004)*h*h*hz; P.append(F.irfftn(F.rfftn(K)*F.rfftn(E[...,i],s=(n,n,M)),s=(n,n,M))[:,:,:m])
    return np.stack(P,-1).astype(np.float32)
@njit(fastmath=True,inline='always')
def tl(Q,x,y,z):
    nx,ny,nz=Q.shape; i=int(np.floor(x)); j=int(np.floor(y)); z=min(max(z,0.),nz-1.001); k=int(z); f=x-i; g=y-j; h=z-k; a=i%nx; b=(i+1)%nx; c=j%ny; d=(j+1)%ny
    return ((Q[a,c,k]*(1-f)+Q[b,c,k]*f)*(1-g)+(Q[a,d,k]*(1-f)+Q[b,d,k]*f)*g)*(1-h)+((Q[a,c,k+1]*(1-f)+Q[b,c,k+1]*f)*(1-g)+(Q[a,d,k+1]*(1-f)+Q[b,d,k+1]*f)*g)*h
@njit(fastmath=True,inline='always')
def cb(Q,x,y,z):      # кубический B-сплайн: гладкие слои без следов сетки
    nx,ny,nz=Q.shape; i=int(np.floor(x)); j=int(np.floor(y)); k=int(np.floor(z)); f=x-i; g=y-j; h=z-k; s=0.
    a0=(1-f)**3; a1=3*f**3-6*f*f+4; a3=f**3; a2=6-a0-a1-a3; b0=(1-g)**3; b1=3*g**3-6*g*g+4; b3=g**3; b2=6-b0-b1-b3; c0=(1-h)**3; c1=3*h**3-6*h*h+4; c3=h**3; c2=6-c0-c1-c3
    A=(a0,a1,a2,a3); B=(b0,b1,b2,b3); D=(c0,c1,c2,c3)
    for p in range(4):
        ii=(i-1+p)%nx
        for q in range(4):
            jj=(j-1+q)%ny; w=A[p]*B[q]; v=0.
            for r in range(4): v+=D[r]*Q[ii,jj,min(max(k-1+r,0),nz-1)]
            s+=w*v
    return s/216.
@njit(fastmath=True,inline='always')
def sm(a,b,x): t=min(1.,max(0.,(x-a)/(b-a))); return t*t*(3-2*t)
@njit(parallel=True,fastmath=True)
def render(T,C,G,O,R,tx,ty,cx,cy,W,H,PT,PC,q,DM):
    N=T.shape[0]; NZ=T.shape[2]; S=N/40.; SZ=NZ/10.; out=np.zeros((H,W,3),np.float32); dep=np.full((H,W),90.,np.float32); GS=S/4; GZ=SZ/4; L=np.array([-.46,.62,.64])
    for j in prange(H):
        for i in range(W):
            a=cx+((i+.5)/W*2-1)*tx; b=cy+(1-(j+.5)/H*2)*ty; dx=R[0,0]*a+R[0,1]*b-R[0,2]; dy=R[1,0]*a+R[1,1]*b-R[1,2]; dz=R[2,0]*a+R[2,1]*b-R[2,2]; l=1/np.sqrt(dx*dx+dy*dy+dz*dz); dx*=l; dy*=l; dz*=l
            tr=1.; r0=0.;r1=0.;r2=0.; hsh=np.sin(i*12.9898+j*78.233)*43758.5453; hsh-=np.floor(hsh); t=.25+.08*hsh; got=False; dn=0.
            while t<88. and tr>.006:
                dt=(.040+.0050*t)*q; x=O[0]+dx*t; y=O[1]+dy*t; z=O[2]+dz*t
                if z<-.05 or z>10.05:
                    # пол — раскалённая граница ядра, потолок — тьма
                    if z<0: 
                        e=.55*np.exp(-t*.030); r0+=tr*e*1.9; r1+=tr*e*.42; r2+=tr*e*.06
                    if not got: dep[j,i]=t
                    got=True; tr=0.; break
                u=x*S-.5; v=y*S-.5; w=z*SZ-.5; T0=tl(T,u,v,w); C0=tl(C,u,v,w); near=t<26.
                if near and (T0>.51 or T0<.47): T0=cb(T,u,v,w)
                h=sm(.56,.66,T0); c=sm(.44,.34,T0); fx=np.exp(-t*.036)
                bd=(.5+.5*np.sin(T0*210.))**2; fb=np.exp(-t*.10)
                g0=tl(G[0],u/4,v/4,w/4); g1=tl(G[1],u/4,v/4,w/4); g2=tl(G[2],u/4,v/4,w/4)
                sh=h*1.0*(1-.55*C0); sc=c*3.6*(1-.62*bd*fb); sp=C0*2.6*(1-.3*bd*fb); sf=.012; sg=sh+sc+sp+sf; al=1-np.exp(-sg*dt); e0=0.;e1=0.;e2=0.
                if sh>.001:
                    k=0
                    while k<4 and T0>PT[k+1]: k+=1
                    f=min(1.,max(0.,(T0-PT[k])/(PT[k+1]-PT[k]))); bb=(.52+.95*fb*bd+.48*(1-fb))*sh; e0+=bb*(PC[k,0]+(PC[k+1,0]-PC[k,0])*f); e1+=bb*(PC[k,1]+(PC[k+1,1]-PC[k,1])*f); e2+=bb*(PC[k,2]+(PC[k+1,2]-PC[k,2])*f)
                if sc+sp>.02 and tr*al>.003:
                    d=1.2; QQ=T if sc>=sp else C; sg_=1. if sc>=sp else -1.
                    n0=(tl(QQ,u+d,v,w)-tl(QQ,u-d,v,w))*S; n1=(tl(QQ,u,v+d,w)-tl(QQ,u,v-d,w))*S; n2=(tl(QQ,u,v,w+d)-tl(QQ,u,v,w-d))*SZ; m=sg_/(np.sqrt(n0*n0+n1*n1+n2*n2)+1e-5); n0*=m; n1*=m; n2*=m
                    wv=.55*np.sin(T0*210.)*fb; n2+=wv*.35; kd=max(0.,n0*L[0]+n1*L[1]+n2*L[2]+.25)/1.25; nv=-(n0*dx+n1*dy+n2*dz); rim=(1-min(1.,abs(nv)))**2.5
                    # откуда идёт жар: направление по градиенту свечения
                    p0=tl(G[0],u/4+1,v/4,w/4)-tl(G[0],u/4-1,v/4,w/4); p1=tl(G[0],u/4,v/4+1,w/4)-tl(G[0],u/4,v/4-1,w/4); p2=(tl(G[0],u/4,v/4,w/4+1)-tl(G[0],u/4,v/4,w/4-1))*SZ/S; pm=1/(np.sqrt(p0*p0+p1*p1+p2*p2)+1e-6); wr=max(0.,(n0*p0+n1*p1+n2*p2)*pm*.62+.38)
                    e0+=sc*(.42*wr*wr*g0+.040*kd+.10*rim)+sp*(.30*wr*g0+.012*kd+.010*rim); e1+=sc*(.42*wr*wr*g1+.088*kd+.22*rim)+sp*(.16*wr*g1+.006*kd+.004*rim); e2+=sc*(.42*wr*wr*g2+.190*kd+.44*rim)+sp*(.12*wr*g2+.009*kd+.008*rim)
                e0+=sf*(1.0*g0+.002); e1+=sf*(.75*g1+.002); e2+=sf*(.8*g2+.005)
                k=tr*al/sg*fx; r0+=k*e0; r1+=k*e1; r2+=k*e2; k2=tr*al*(1-fx); r0+=k2*.0085; r1+=k2*.0024; r2+=k2*.0046
                o=(sh+sc+sp)*dt
                if not got:
                    dn+=o
                    if dn>.55: dep[j,i]=t; got=True
                tr*=1-al; t+=dt
            r0+=tr*.0085; r1+=tr*.0024; r2+=tr*.0046
            out[j,i,0]=r0; out[j,i,1]=r1; out[j,i,2]=r2
    return out,dep
def frame(n,s,W,H,port,q=1.):
    T,C=n if isinstance(n,tuple) else load(n); G=glow(T,C); G=(np.ascontiguousarray(G[...,0]),np.ascontiguousarray(G[...,1]),np.ascontiguousarray(G[...,2])); O,R=pose(s); tx,ty,cx,cy=(.42,.74667,.27,-.30) if port else (1.0588,1.0588*9/16,-.2541,0.)
    return render(T,C,G,O,R,tx,ty,cx,cy,W,H,PT,PC,q,0)
def enc(x): e=np.sqrt(np.maximum(x,0)/(1+np.maximum(x,0))); return (np.clip(e+(np.random.rand(*e.shape[:2],1)-.5)/255*.9,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    A=dict(a.split('=',1) for a in sys.argv[1:]); W=int(A.get('w',960)); H=int(A.get('h',540)); OUT=A.get('out',HERE+'/lo'); os.makedirs(OUT,exist_ok=True); P='port' in A; TAG=A.get('tag','lo_'); q=float(A.get('q',1)); N0=int(A.get('n0',24))
    if 'film' in A:
        a,b,n=[int(v) for v in A['film'].split(',')]
        for i in range(a,b): t=i/(n-1); x,_=frame(N0+i,.22*t*t*(3-2*t),W,H,P,q); Image.fromarray(enc(x)).save(f'{OUT}/{TAG}f{i:03d}.png'); print(i,flush=True)
    else:
        D=load(N0)
        for k in A.get('keys','0').split(','):
            t=time.time(); x,d=frame(D,float(k),W,H,P,q); Image.fromarray(enc(x)).save(f'{OUT}/{TAG}heat{k}.png'); z=np.log(np.clip(d,.4,90)/.4)/math.log(90/.4); Image.fromarray((z[::2,::2]*65535).astype(np.uint16)).save(f'{OUT}/{TAG}depth{k}.png'); print(k,round(time.time()-t,1),'p50 %.3f p90 %.3f p99 %.2f'%tuple(np.percentile(x.max(2),[50,90,99])),flush=True)
