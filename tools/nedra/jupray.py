# Свет в облаках Юпитера: свой расчёт без шума. python3 jupray.py ВЫХОД W amb|f0..f5 [ключ=значение]
# Одиночное рассеяние солнца точно, многократное — рядом «октав» (Wrenninge 2013) ◐; воздух — рэлеевское рассеяние водорода и гелия по высоте ●; кривизна планеты учтена ●
import sys, os, math, time, numpy as np
from numba import njit, prange
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import jupgrid as JG
A=dict(a.split('=',1) for a in sys.argv[1:] if '=' in a); P=[a for a in sys.argv[1:] if '=' not in a]; rad=math.radians
TMP=A.get('tmp','/home/claude/w/jup'); DX=float(A.get('dx',.75)); SA,SE=rad(float(A.get('sa',58))),rad(float(A.get('se',13)))
SUN=np.array([math.sin(SA)*math.cos(SE),math.cos(SA)*math.cos(SE),math.sin(SE)],np.float32); Z0,Z1=-60.,36.; HN,HF=240.,1260.; DF=3.0
def grid(nm,half,dx,**k):
    f=f'{TMP}/g_{nm}_{dx}.npz'
    if not os.path.exists(f): t=time.time(); F,M=JG.field(half,dx,Z0,Z1,dx,**k); np.savez(f,F=F,M=M); print('grid',nm,F.shape,round(time.time()-t))
    z=np.load(f); return z['F'],z['M']
FN,MN=grid('n',HN,DX); FF,MF=grid('f',HF,DF,inner=HN-2,far=True,extra=46)
# мелкие купола: повторяющаяся объёмная текстура
def tile(n=96,seed=5):
    r=np.random.default_rng(seed); s=0.; a=1.; t=0.
    for c in (6,12,24):
        L=r.random((c,c,c)).astype(np.float32)*2-1; q=(np.arange(n)/n*c); i=np.floor(q).astype(int); f=(q-i).astype(np.float32); f=f*f*(3-2*f); j=(i+1)%c; x=L[i]*(1-f)[:,None,None]+L[j]*f[:,None,None]; x=x[:,i]*(1-f)[None,:,None]+x[:,j]*f[None,:,None]; x=x[:,:,i]*(1-f)+x[:,:,j]*f; s=s+a*np.abs(x); t+=a; a*=.55
    return ((s/t)-.33).astype(np.float32)
TL=tile(); SIG=np.array([4.5,.34,.28,3.4,2.6],np.float32); WID=np.array([.38,1.3,1.0,.45,.6],np.float32); RJ=71492.
J=dict(fastmath=True,cache=True)
@njit(**J)
def tri(G,x,y,z):
    nx,ny,nz=G.shape
    if x<0 or y<0 or z<0 or x>=nx-1 or y>=ny-1 or z>=nz-1: return -127.
    i=int(x); j=int(y); k=int(z); f=x-i; g=y-j; h=z-k
    a=(G[i,j,k]*(1-h)+G[i,j,k+1]*h)*(1-g)+(G[i,j+1,k]*(1-h)+G[i,j+1,k+1]*h)*g; b=(G[i+1,j,k]*(1-h)+G[i+1,j,k+1]*h)*(1-g)+(G[i+1,j+1,k]*(1-h)+G[i+1,j+1,k+1]*h)*g; return a*(1-f)+b*f
@njit(**J)
def trw(G,x,y,z):
    n=G.shape[0]; x-=math.floor(x); y-=math.floor(y); z-=math.floor(z); x*=n; y*=n; z*=n; i=int(x)%n; j=int(y)%n; k=int(z)%n; f=x-int(x); g=y-int(y); h=z-int(z); I=(i+1)%n; J_=(j+1)%n; K=(k+1)%n
    a=(G[i,j,k]*(1-h)+G[i,j,K]*h)*(1-g)+(G[i,J_,k]*(1-h)+G[i,J_,K]*h)*g; b=(G[I,j,k]*(1-h)+G[I,j,K]*h)*(1-g)+(G[I,J_,k]*(1-h)+G[I,J_,K]*h)*g; return a*(1-f)+b*f
@njit(**J)
def surf(FN,FF,MN,MF,x,y,z,dx):          # глубина в облаке (км) и ярус
    if abs(x)<239 and abs(y)<239:
        u=(x+240)/dx-.5; v=(y+240)/dx-.5; w=(z+60)/dx-.5; f=tri(FN,u,v,w)/16.
        if f<=-7.9: return f,0
        return f,MN[min(MN.shape[0]-1,int(u+.5)),min(MN.shape[1]-1,int(v+.5)),min(MN.shape[2]-1,int(w+.5))]
    u=(x+1260)/3.-.5; v=(y+1260)/3.-.5; w=(z+60)/3.-.5; f=tri(FF,u,v,w)/16.
    if f<=-7.9: return f,0
    return f,MF[min(MF.shape[0]-1,int(u+.5)),min(MF.shape[1]-1,int(v+.5)),min(MF.shape[2]-1,int(w+.5))]
@njit(**J)
def dens(FN,FF,MN,MF,TL,SIG,WID,x,y,z,dx,det):
    f,m=surf(FN,FF,MN,MF,x,y,z,dx)
    if det>0 and f>-2.2 and f<4:
        q=1. if m==0 or m>2 else .55
        if m>2: q=1.35
        f+=q*(2.3*trw(TL,x/17.,y/17.,z/15.)+(1.05*trw(TL,x/5.3+.3,y/5.3+.1*z,z/4.9) if det>1 else 0.)+(.42*trw(TL,x/1.63+.3,y/1.63,z/1.5) if det>2 else 0.))
        if m==1 or m==2: f+=.9*trw(TL,x/9.,y/9.,z/3.)
    return f,min(1.,max(0.,f/WID[m]))*SIG[m],m
@njit(parallel=True,**J)
def shade_grid(FN,FF,MN,MF,TL,SIG,WID,dx,half,cell,nz,cz,D,far):        # оптическая толщина от точки по направлению D
    n=int(2*half/cell); O=np.zeros((n,n,nz),np.float32)
    for i in prange(n):
        for j in range(n):
            for k in range(nz):
                x=-half+(i+.5)*cell; y=-half+(j+.5)*cell; z=-60+(k+.5)*cz; t=.4*cz; s=0.; st=cz*.55
                while t<far and s<60:
                    zz=z+D[2]*t
                    if zz>36: break
                    a,b,c=dens(FN,FF,MN,MF,TL,SIG,WID,x+D[0]*t,y+D[1]*t,zz,dx,0); st=max(cz*.5,min(8.,-a*.6)) if a<0 else cz*.6; s+=b*st; t+=st
                O[i,j,k]=min(s,60.)
    return O
@njit(**J)
def hg(c,g): return (1-g*g)/(12.566*(1+g*g-2*g*c)**1.5)
@njit(**J)
def phase(c,k): return .72*hg(c,.80*k)+.28*hg(c,-.28*k)
@njit(**J)
def mir(x): return 1250.-abs((x+1250.)%5000.-2500.)          # дальше края поля облака отражаются, как в зеркале: шва не видно
@njit(parallel=True,**J)
def render(FN,FF,MN,MF,TL,SIG,WID,dx,SN,UN,SF,UF,S,BR,W,H,y0,y1,LP,LE,mode,jx,jy,sd,E,DV,RM):
    out=np.zeros((y1-y0,W,3),np.float32); dep=np.zeros((y1-y0,W),np.float32); HS=26.
    for iy in prange(y0,y1):
        el=(.5-(iy+jy)/H)*math.pi; ce=math.cos(el); dz=math.sin(el)
        for ix in range(W):
            az=((ix+jx)/W-.5)*2*math.pi; dx_=math.sin(az)*ce; dy=math.cos(az)*ce; ex_,ey_,ez_=E[0],E[1],E[2]
            if DV.shape[0]>1:                                  # своя камера: ряд 0 — вперёд, 1 — вправо, 2 — вверх, 3 — половинные углы (или, для вида сверху, полширины в км)
                a_=((ix+jx)/W*2-1)*DV[3,0]; b_=(1-(iy+jy)/H*2)*DV[3,1]
                if DV[3,2]>0: dx_,dy,dz=DV[0,0],DV[0,1],DV[0,2]; ex_+=DV[1,0]*a_+DV[2,0]*b_; ey_+=DV[1,1]*a_+DV[2,1]*b_
                else:
                    dx_=DV[0,0]+DV[1,0]*a_+DV[2,0]*b_; dy=DV[0,1]+DV[1,1]*a_+DV[2,1]*b_; dz=DV[0,2]+DV[1,2]*a_+DV[2,2]*b_; l_=1/math.sqrt(dx_*dx_+dy*dy+dz*dz); dx_*=l_; dy*=l_; dz*=l_
            cs=dx_*S[0]+dy*S[1]+dz*S[2]; ray=.0597*(1+cs*cs)
            T0=T1=T2=1.; c0=c1=c2=0.; dp=0.; dw=0.; rn=ix*.75487766+iy*.56984029+sd*.61803399; rn-=math.floor(rn); t=.6*rn+.05
            for n in range(3000):
                x=ex_+dx_*t; y=ey_+dy*t; r2=x*x+y*y; z=ez_+dz*t+r2/(2*71492.); x=mir(x); y=mir(y)
                if z>max(330.,ez_+60) or z<-75 or t>(2400 if RM<2e6 else 7000) or T1<.004: break
                f=-8.; b=0.; m=0
                if -59<z<35.2 and r2<RM: f,b,m=dens(FN,FF,MN,MF,TL,SIG,WID,x,y,z,dx,3 if t<170 else 2 if t<420 else 1)
                pf=.0032*t                                                # размер пикселя на этой дали
                st=max(.10+pf*.7,-f*.34) if f<0 else max(.09,pf*.8)
                if z>35 or z<-59: st=max(st,2.+abs(z)*.05)
                st=min(st,3.+t*.02)*(.8+.4*((rn+n*.61803399)%1.))
                if z>36.5: st=min(max(st,(z-35.6)*.5),max(.4,(z-35.6)/max(.03,-(dz+math.sqrt(r2)/71492.)))) if dz<0 else st
                h=math.exp(-z/HS); a0=BR[0]*h; a1=BR[1]*h; a2=BR[2]*h
                # солнце, дошедшее сквозь воздух
                near=abs(x)<238 and abs(y)<238; vis=1.; tu=1.; ts=0.
                if mode==0:
                    if -59<z<36 and r2<RM:
                        if near: ts=max(0.,tri(SN,(x+240)/1.5-.5,(y+240)/1.5-.5,(z+60)/1.5-.5)); tu=max(0.,tri(UN,(x+240)/1.5-.5,(y+240)/1.5-.5,(z+60)/1.5-.5))
                        else: ts=max(0.,tri(SF,(x+1260)/6.-.5,(y+1260)/6.-.5,(z+60)/3.-.5)); tu=max(0.,tri(UF,(x+1260)/6.-.5,(y+1260)/6.-.5,(z+60)/3.-.5))
                    q=h*HS/(S[2]+.06); s0=math.exp(-BR[0]*q); s1=math.exp(-BR[1]*q); s2=math.exp(-BR[2]*q)
                    vis=math.exp(-ts*.5); up=min(1.,tu)
                    # небо: рассеянный воздухом свет, снизу слабеет
                    g=min(1.,math.exp(z/60.)); k0=(.055*up+.012)*g; k1=(.100*up+.016)*g; k2=(.190*up+.020)*g
                    e0=a0*(ray*s0*vis*3.+k0*.55); e1=a1*(ray*s1*vis*3.+k1*.55); e2=a2*(ray*s2*vis*3.+k2*.55)
                else: e0=e1=e2=0.
                if b>0.:
                    if mode==0:
                        # самозатенение мелких куполов: короткий марш к солнцу с подробностями
                        l=0.; u=.09+.05*rn
                        if t<240:
                            for j in range(6): aa,bb,mm=dens(FN,FF,MN,MF,TL,SIG,WID,x+S[0]*u,y+S[1]*u,z+S[2]*u,dx,2); l+=bb*u*.62; u*=1.85
                            xx=x+S[0]*u; yy=y+S[1]*u; zz=z+S[2]*u; ts=l+(max(0.,tri(SN,(xx+240)/1.5-.5,(yy+240)/1.5-.5,(zz+60)/1.5-.5)) if zz<34 and abs(xx)<238 and abs(yy)<238 else max(0.,tri(SF,(xx+1260)/6.-.5,(yy+1260)/6.-.5,(zz+60)/3.-.5)) if zz<34 else 0.)
                        L=0.; aa=1.; bb=1.; gg=1.
                        for j in range(6): L+=aa*math.exp(-ts*bb)*phase(cs,gg); aa*=.62; bb*=.36; gg*=.55
                        fo,mm=surf(FN,FF,MN,MF,x-dx_*2.2,y-dy*2.2,z-dz*2.2+2.2,dx); ao=min(1.,max(.30,.42-fo*.24)); fo,mm=surf(FN,FF,MN,MF,x-dx_*.9,y-dy*.9,z-dz*.9+1.,dx); ao*=min(1.,max(.55,.72-fo*.3)); ao=.8+.2*ao if m==1 or m==2 else ao
                        L*=3.4*(.35+.65*ao); k0*=ao; k1*=ao; k2*=ao; w0,w1,w2=.995,.988,.975
                        if m==3: w0,w1,w2=.93,.74,.50                    # гидросульфид аммония: синее поглощено
                        elif m==2: w0,w1,w2=.99,.965,.91
                        e0+=b*w0*(L*s0*3.+k0*1.15); e1+=b*w1*(L*s1*3.+k1*1.10); e2+=b*w2*(L*s2*3.+k2*1.0)
                    else:
                        for j in range(LP.shape[0]):
                            X=LP[j,0]-x; Y=LP[j,1]-y; Z=LP[j,2]-z; d2=X*X+Y*Y+Z*Z; d=math.sqrt(d2)
                            if d>105: continue
                            fd=1-(d/105)**2; fd*=fd
                            ts=0.; q=d/14.
                            for k in range(14): aa,bb,mm=dens(FN,FF,MN,MF,TL,SIG,WID,x+X*(k+.5)/14,y+Y*(k+.5)/14,z+Z*(k+.5)/14,dx,1 if k<3 else 0); ts+=bb*q
                            c=-(X*dx_+Y*dy+Z*dz)/(d+1e-3); L=0.; aa=1.; bb=1.; gg=1.
                            for k in range(6): L+=aa*math.exp(-ts*bb*.8)*phase(-c,gg); aa*=.66; bb*=.30; gg*=.5
                            e0+=b*LE[j]*fd*L/(d2+3.)
                elif mode==1 and z>-59 and z<36 and n%3==0:              # воздух вокруг вспышки
                    pass
                a0+=b; a1+=b; a2+=b
                k0=math.exp(-a0*st); k1=math.exp(-a1*st); k2=math.exp(-a2*st)
                c0+=T0*e0*(1-k0)/a0; c1+=T1*e1*(1-k1)/a1; c2+=T2*e2*(1-k2)/a2
                if b>0: dp+=T1*(1-k1)*t; dw+=T1*(1-k1)
                T0*=k0; T1*=k1; T2*=k2; t+=st
            if mode==0 and T1>.004 and dz<0: c0+=T0*.004; c1+=T1*.007; c2+=T2*.014          # бездна
            out[iy-y0,ix,0]=c0; out[iy-y0,ix,1]=c1; out[iy-y0,ix,2]=c2; dep[iy-y0,ix]=dp/dw if dw>.35 else 3000.
    return out,dep
if __name__=='__main__':
    o,W,what=P[0],int(P[1]),P[2]; H=W//2; cut=what in('fly','top'); t=time.time(); f=f'{TMP}/sh_{DX}_{SA:.2f}_{SE:.2f}.npz'
    if not os.path.exists(f):
        SN=shade_grid(FN,FF,MN,MF,TL,SIG,WID,DX,240.,1.5,64,1.5,SUN,260.); SF=shade_grid(FN,FF,MN,MF,TL,SIG,WID,DX,1260.,6.,32,3.,SUN,260.)
        # сколько неба видит точка: среднее по семи направлениям, а не только вверх
        UN=UF=0.; DD=[(0,90,.28)]+[(a,32 if a%120 else 50,.12) for a in range(0,360,60)]
        for a,e,w in DD:
            v=np.array([math.sin(rad(a))*math.cos(rad(e)),math.cos(rad(a))*math.cos(rad(e)),math.sin(rad(e))],np.float32); g=lambda t:w*(.75*np.exp(-t*.22)+.25*np.exp(-t*.03))
            UN=UN+g(shade_grid(FN,FF,MN,MF,TL,SIG,WID,DX,240.,1.5,64,1.5,v,90.)); UF=UF+g(shade_grid(FN,FF,MN,MF,TL,SIG,WID,DX,1260.,6.,32,3.,v,90.))
        UN=UN.astype(np.float32); UF=UF.astype(np.float32); np.savez(f,SN=SN,UN=UN,SF=SF,UF=UF); print('shade',round(time.time()-t),flush=True)
    z=np.load(f); SN,UN,SF,UF=z['SN'],z['UN'],z['SF'],z['UF']; BR=np.array([.0026,.0060,.0125],np.float32)*float(A.get('ray',1.))
    LP=np.zeros((1,3),np.float32); LE=np.zeros(1,np.float32); mode=0
    if cut:
        def shot(W,H,E,DV,seed,n=1,RM=2.5e7):
            c=0.
            for q in range(n): a,b=render(FN,FF,MN,MF,TL,SIG,WID,DX,SN,UN,SF,UF,SUN,BR,W,H,0,H,LP,LE,0,((seed+q+.5)*.7548777)%1,((seed+q+.5)*.5698403)%1,seed+q,E.astype(np.float32),DV.astype(np.float32),RM); c=c+a/n
            return c
        if what=='top': k=float(A.get('half',700)); c=shot(W,W,np.array([0,0,60.]),np.array([[0,0,-1.],[1,0,0],[0,1,0],[k,k,1]]),0,int(A.get('spp',1))); np.savez(f'{o}.npz',c=c.astype(np.float16)); print('top',round(time.time()-t))
        else:
            import jupfly; os.makedirs(o,exist_ok=True); H=int(W*jupfly.TV/jupfly.TH/2+.5)*2; n=int(A.get('n',jupfly.N))
            for i in ([int(x) for x in A['fr'].split(',')] if 'fr' in A else range(n)):
                g=f'{o}/{i:04d}.npy'
                if os.path.exists(g): continue
                E,DV=jupfly.cam(i/(n-1)); c=shot(W,H,E,DV,i*3,int(A.get('spp',1))); np.save(g,c.astype(np.float16)); print(i,round(time.time()-t),flush=True)
        sys.exit()
    if what[0]=='f':
        mode=1; i=int(what[1:]); az,d,R0,top,an=JG.TW[i]; x0,y0=math.sin(rad(az))*d,math.cos(rad(az))*d; ux,uy=-x0/d,-y0/d; L=[(-7,.42,0,1.),(-17,.40,-.45,.7),(4,.30,.40,.6)]; LP=np.array([(x0+ux*R0*b-uy*R0*s,y0+uy*R0*b+ux*R0*s,h) for h,b,s,e in L],np.float32); LE=np.array([e*900 for h,b,s,e in L],np.float32)
    E0=np.zeros(3,np.float32); DV0=np.zeros((1,3),np.float32); N=int(A.get('spp',2)); c=0.; d=0.
    for q in range(N): a,b=render(FN,FF,MN,MF,TL,SIG,WID,DX,SN,UN,SF,UF,SUN,BR,W,H,0,H,LP,LE,mode,((q+.5)*.7548777)%1,((q+.5)*.5698403)%1,q,E0,DV0,1.55e6); c=c+a/N; d=d+b/N; print(q,round(time.time()-t),flush=True)
    np.savez(f'{o}.npz',c=c.astype(np.float16),d=d.astype(np.float32)); print(what,round(time.time()-t),'s p50 %.3f p99 %.3f max %.2f'%(np.median(c),np.percentile(c,99),c.max()))
    from PIL import Image
    from look import agx
    Image.fromarray((np.clip(agx(c.astype(np.float32)*float(A.get('ex',1.))),0,1)*255).astype(np.uint8)).save(f'{o}.png')
