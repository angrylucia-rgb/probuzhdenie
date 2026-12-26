# Почва глазами клеща: пещеры между песчинками, корень с волосками, грибница, водяные мосты. 1 единица = 0,1 мм.
# heat — свет, проникший сверху сквозь поры; lamp — мягкий встречный; uv — карта времени прихода сигнала по грибнице (R = время·маска, G = маска)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np, heapq
random.seed(23); rng=np.random.default_rng(23); sc=reset(); R=random.uniform
def path(s): return Vector((.7*math.sin(s*.7),s*3.0,.8*math.cos(s*.6)-.8-.35*s))
DIR=Vector((.04,1,-.06))
def axis(y): return (.7*math.sin(y/3*.7)+1.6*math.exp(-((y-24)/12)**2)-(.022*max(0,y-33)**1.75 if y>33 else 0),-.12*y+2.6*math.exp(-((y-26)/12)**2))
def rad(y): return 3.1+7.8*math.exp(-((y-25)/11.5)**2)+1.2*math.exp(-((y+6)/7)**2)+(2.6*math.exp(-((y-58)/10)**2))      # зал у остановки
Yq=np.linspace(-14,84,240); AX=np.array([axis(y) for y in Yq]); RD=np.array([rad(y) for y in Yq])
def dax(P): i=np.clip(((P[:,1]+14)/98*239).astype(int),0,239); d=np.hypot((P[:,0]-AX[i,0]),(P[:,2]-AX[i,1])*1.12); return d,RD[i]
# ---- корень: ось сверху вниз через зал ----
RT=[Vector(p) for p in ((15,37,30),(12.6,33.5,20),(10.4,30.5,12),(8.6,28,5),(7.4,25.6,-1.2),(6.5,23.8,-5.4))]
def cat(P,n):
    o=[];m=len(P)-1
    for i in range(n+1):
        t=min(m-1e-6,i/n*m); k=int(t); f=t-k; g=lambda j:P[max(0,min(m,j))]; a,b,c,d=g(k-1),g(k),g(k+1),g(k+2); o.append(.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return o
RC=cat(RT,160); RR=lambda t:2.55*(1-.16*t)*(1 if t<.88 else math.sqrt(max(0,1-((t-.88)/.12)**2)))+.02; rc=np.array(RC)
# ---- песчинки: плотная укладка вокруг полости ----
C=np.zeros((0,3)); Rr=np.zeros(0)
from mathutils.kdtree import KDTree
def pack(r0,r1,tries,over):
    global C,Rr
    for _ in range(tries):
        n=2300; P=np.stack([rng.uniform(-52,34,n),rng.uniform(-12,82,n),rng.uniform(-26,24,n)],1); r=rng.uniform(r0,r1,n); d,w=dax(P); ok=(d-r*.86>w)&(d-r<w+15); P,r=P[ok],r[ok]
        for p,q in zip(P,r):
            if np.min(np.linalg.norm(rc-p,axis=1))<q*.9+2.3: continue
            if len(Rr) and np.min(np.linalg.norm(C-p,axis=1)-Rr)<q*(1-over): continue
            C=np.vstack([C,p]); Rr=np.append(Rr,q)
pack(4.2,6.4,4,.10); pack(2.4,3.8,5,.10); pack(1.1,2.2,8,.10); pack(.5,1.0,9,.12); print('GRAINS',len(Rr),flush=True)
def blob(seed,sq,d,cut,sub=5):
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); r=random.Random(seed); pl=[(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized(),r.uniform(.62,.92)) for _ in range(cut)]
    for v in b.verts:
        p=v.co.copy()
        for n_,h in pl:
            q=p.dot(n_)-h
            if q>0: p-=n_*q*.86
        v.co=p*(1+d*fbm(p*1.6+Vector((seed*3,0,0)),7,.53)-(.07*max(0,noise.noise(p*5+Vector((seed,3,0))))**.5 if d>.3 else 0)); v.co.z*=sq
    m=bpy.data.meshes.new('b'); b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); return m
def noisec(n,sc_,det,stops,sock,ro=.6,p0=.34,p1=.68):
    tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=sc_,Detail=det,Roughness=ro); n.ln(tc.outputs['Object'],t.inputs['Vector']); cr=n.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=p0; e[0].color=(*stops[0],1); e[1].position=p1; e[1].color=(*stops[-1],1)
    for i,c in enumerate(stops[1:-1]): x=e.new(p0+(p1-p0)*(i+1)/(len(stops)-1)); x.color=(*c,1)
    n.ln(t.outputs['Fac'],cr.inputs[0]); n.ln(cr.outputs[0],sock); return tc
def bump(n,sc_,dist,st=1.,det=11):
    tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=sc_,Detail=det,Roughness=.68); n.ln(tc.outputs['Object'],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=dist; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],n.b.inputs['Normal']); return bp
def quartz(a,b,c,tr):      # кварц: полупрозрачное зерно, местами в ржавой плёнке железа
    n=N('qz'); noisec(n,1.5,8,(a,b,c),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.24; n.b.inputs['Coat Weight'].default_value=.55; n.b.inputs['Coat Roughness'].default_value=.06; bp=bump(n,3.,.05,.8); tl=n.new('BsdfTranslucent'); noisec(n,1.1,6,[tuple(min(1,x*1.35) for x in q) for q in (a,b,c)],tl.inputs['Color']); gl=n.new('BsdfRefraction'); gl.inputs['Roughness'].default_value=.22; gl.inputs['IOR'].default_value=1.3; gl.inputs['Color'].default_value=(*c,1); n.ln(bp.outputs[0],gl.inputs['Normal']); m1=n.new('MixShader'); m1.inputs[0].default_value=.45; n.ln(tl.outputs[0],m1.inputs[1]); n.ln(gl.outputs[0],m1.inputs[2]); m2=n.new('MixShader'); m2.inputs[0].default_value=tr; n.ln(n.b.outputs[0],m2.inputs[1]); n.ln(m1.outputs[0],m2.inputs[2]); n.ln(m2.outputs[0],n.out.inputs['Surface']); return n.m
QZ=[quartz((.50,.24,.09),(.86,.66,.42),(.95,.88,.76),.55),quartz((.62,.40,.24),(.92,.82,.68),(.97,.94,.88),.62),quartz((.42,.13,.05),(.80,.40,.18),(.92,.70,.46),.45)]
def rough(a,b,c,ro,bs,bd): n=N('ro'); noisec(n,1.9,10,(a,b,c),n.b.inputs['Base Color'],.68); n.b.inputs['Roughness'].default_value=ro; n.b.inputs['Coat Weight'].default_value=.05; n.b.inputs['Coat Roughness'].default_value=.3; bump(n,bs,bd,1.,15); return n.m
CL=rough((.030,.010,.005),(.17,.050,.018),(.44,.17,.070),.86,5.5,.20); CL2=rough((.018,.009,.006),(.095,.038,.018),(.27,.12,.058),.88,5.0,.24); FP=rough((.40,.20,.14),(.62,.38,.28),(.80,.60,.48),.5,2.4,.06); HU=rough((.008,.006,.005),(.030,.018,.012),(.085,.050,.030),.55,3.8,.22)
SQ=[blob(k,.86,.05,14) for k in range(6)]; SC=[blob(30+k,.88,.40,4,6) for k in range(6)]
def inst(m,mt):
    k=(m.name,mt.name)
    if k not in inst.c: q=m.copy(); q.materials.append(mt); inst.c[k]=q
    return inst.c[k]
inst.c={}; GR=[]
for p,r in zip(C,Rr):
    x=random.random(); m,mt=(random.choice(SQ),random.choice(QZ)) if x<.44 else (random.choice(SC),random.choice((CL,CL,CL2))) if x<.82 else (random.choice(SQ),FP) if x<.91 else (random.choice(SC),HU)
    o=link(bpy.data.objects.new('g',inst(m,mt))); o.location=p; o.rotation_euler=(R(0,6),R(0,6),R(0,6)); o.scale=(r*1.12,)*3; GR.append(o)
# задник: сплошная глина за зёрнами
vs=[];nu,nv=200,120
for j in range(nu+1):
    y=-14+98*j/nu; i=min(239,int(j/nu*239))
    for k in range(nv): a=k/nv*math.tau; rr=RD[i]+7.5+2.2*fbm(Vector((math.cos(a)*1.7,y*.16,math.sin(a)*1.7)),5); vs.append((AX[i,0]+math.cos(a)*rr,y,AX[i,1]+math.sin(a)*rr*.9))
wm=mesh('wall',vs,[(j*nv+k,(j+1)*nv+k,(j+1)*nv+(k+1)%nv,j*nv+(k+1)%nv) for j in range(nu) for k in range(nv)]+[tuple(range(nv)),tuple(nu*nv+k for k in range(nv))],True); wm.materials.append(CL2); link(bpy.data.objects.new('wall',wm))
# мелочь на поверхностях: ил, глина, крошка кварца
SM=[inst(blob(60+k,.8,.3,4,3),mt) for k in range(4) for mt in (CL,CL2,HU,QZ[0],QZ[1])]; n_=15000; ix=rng.choice(len(Rr),n_,p=Rr**2/np.sum(Rr**2)); dv=rng.normal(0,1,(n_,3)); dv/=np.linalg.norm(dv,axis=1)[:,None]
from mathutils.bvhtree import BVHTree
BV={}
def surf(i,d):      # точка на поверхности зерна i в сторону d
    o=GR[i]; m=o.data
    if m.name not in BV: BV[m.name]=BVHTree.FromPolygons([v.co.copy() for v in m.vertices],[tuple(p.vertices) for p in m.polygons])
    M=MW_[i]; im=IM_[i]; c=im@(Vector(C[i])+Vector(d)*Rr[i]*2.6); e=im@Vector(C[i]); l,nn,_,_=BV[m.name].ray_cast(c,(e-c).normalized())
    return (M@l,(M.to_3x3()@nn).normalized()) if l else (None,None)
bpy.context.view_layer.update(); MW_=[o.matrix_world.copy() for o in GR]; IM_=[m.inverted() for m in MW_]; print('SHOT step surf',round(time.process_time()),flush=True)
for i,d in zip(ix,dv):
    y=C[i][1]; a=axis(y); t=Vector((a[0]-C[i][0],0,a[1]-C[i][2])).normalized()
    if Vector(d).dot(t)<-.15: continue
    p,nn=surf(i,d)
    if p is None: continue
    s=.035+.36*random.random()**3.8; o=link(bpy.data.objects.new('s',random.choice(SM))); o.location=p+nn*s*.35; o.rotation_euler=(R(0,6),R(0,6),R(0,6)); o.scale=(s,s,s)
# ---- трубки ----
def tubes(name,L,mat,nr=8,tm=None):      # много гладких трубок одним мешем: [(точки, радиус(t))]
    vs=[];fs=[];T_=[]
    for q,(P,rf) in enumerate(L):
        n=len(P); b0=len(vs); u=None
        for i in range(n):
            tg=(P[min(n-1,i+1)]-P[max(0,i-1)]).normalized(); u=tg.orthogonal().normalized() if u is None else (u-tg*u.dot(tg)).normalized(); v=tg.cross(u); r=rf(i/(n-1))
            for k in range(nr): a=k/nr*math.tau; vs.append(tuple(P[i]+u*math.cos(a)*r+v*math.sin(a)*r)); T_.append(tm[q][i] if tm else 0)
        fs+=[(b0+i*nr+k,b0+i*nr+(k+1)%nr,b0+(i+1)*nr+(k+1)%nr,b0+(i+1)*nr+k) for i in range(n-1) for k in range(nr)]; fs+=[tuple(b0+k for k in range(nr))[::-1],tuple(b0+(n-1)*nr+k for k in range(nr))]
    m=mesh(name,vs,fs,True); m.materials.append(mat)
    if tm: at=m.attributes.new('t','FLOAT','POINT'); at.data.foreach_set('value',T_)
    return link(bpy.data.objects.new(name,m))
print('SHOT step small',round(time.process_time()),flush=True)
# корень: клетки кожицы вытянуты вдоль, кончик — чехлик
rm=N('root'); b=rm.b; vs=[];uvv=[];nr=160
fr=None
for i,p in enumerate(RC):
    tg=(RC[min(160,i+1)]-RC[max(0,i-1)]).normalized(); fr=tg.orthogonal().normalized() if fr is None else (fr-tg*fr.dot(tg)).normalized(); v=tg.cross(fr); r=RR(i/160)
    for k in range(nr): a=k/nr*math.tau; rr=r*(1+.022*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,i*.09)))); vs.append(tuple(p+fr*math.cos(a)*rr+v*math.sin(a)*rr)); uvv.append((k/nr,i/160))
m=mesh('root',vs,[(i*nr+k,i*nr+(k+1)%nr,(i+1)*nr+(k+1)%nr,(i+1)*nr+k) for i in range(160) for k in range(nr)]+[tuple(160*nr+k for k in range(nr))],True); a1=m.attributes.new('q','FLOAT_VECTOR','POINT'); a1.data.foreach_set('vector',[c for u,w in uvv for c in (math.cos(u*math.tau)*4.2,math.sin(u*math.tau)*4.2,w*7.)])
at=rm.new('Attribute'); at.attribute_name='q'; vo=rm.new('TexVoronoi',feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value=2.3; rm.ln(at.outputs['Vector'],vo.inputs['Vector']); mr=rm.new('MapRange'); mr.inputs['From Max'].default_value=.10; rm.ln(vo.outputs['Distance'],mr.inputs['Value']); mx=rm.new('MixRGB'); mx.inputs[1].default_value=(.62,.40,.19,1); mx.inputs[2].default_value=(.93,.83,.62,1); rm.ln(mr.outputs[0],mx.inputs[0]); rm.ln(mx.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.32; b.inputs['Subsurface Weight'].default_value=.6; b.inputs['Subsurface Radius'].default_value=(1.3,.7,.3); b.inputs['Coat Weight'].default_value=.35; bp=rm.new('Bump'); bp.inputs['Strength'].default_value=.8; bp.inputs['Distance'].default_value=.12; rm.ln(mr.outputs[0],bp.inputs['Height']); rm.ln(bp.outputs[0],b.inputs['Normal']); tl=rm.new('BsdfTranslucent'); tl.inputs['Color'].default_value=(1,.76,.42,1); ms=rm.new('MixShader'); ms.inputs[0].default_value=.38; rm.ln(b.outputs[0],ms.inputs[1]); rm.ln(tl.outputs[0],ms.inputs[2]); rm.ln(ms.outputs[0],rm.out.inputs['Surface']); m.materials.append(rm.m); ro=link(bpy.data.objects.new('root',m))
# корневые волоски
hm=N('hair'); b=hm.b; hm.set(b,Base_Color=(.93,.88,.76,1),Roughness=.18); b.inputs['Coat Weight'].default_value=.4; tl=hm.new('BsdfTranslucent'); tl.inputs['Color'].default_value=(1,.88,.62,1); ms=hm.new('MixShader'); ms.inputs[0].default_value=.55; hm.ln(b.outputs[0],ms.inputs[1]); hm.ln(tl.outputs[0],ms.inputs[2]); hm.ln(ms.outputs[0],hm.out.inputs['Surface'])
L=[]
for k in range(620):
    i=int(4+130*random.random()**.9); p=RC[i]; tg=(RC[i+1]-RC[i-1]).normalized(); a=R(0,6.283); u=tg.orthogonal().normalized(); d=(u*math.cos(a)+tg.cross(u)*math.sin(a)); ln_=R(3.5,11)*min(1,(136-i)/50+.15); q=p+d*RR(i/160)*.97; P=[q.copy()]; dd=d.copy()
    for j in range(22): dd=(dd+Vector((noise.noise(q*.35+Vector((k,0,0))),noise.noise(q*.35+Vector((0,k,0))),noise.noise(q*.35+Vector((0,0,k)))))*.34+Vector((0,0,-.02))).normalized(); q=q+dd*ln_/22; P.append(q.copy())
    L.append((P,lambda t:.075*(1+.7*(1-t)**8)*(1 if t<.96 else math.sqrt(max(.03,1-((t-.96)/.04)**2)))))
tubes('hairs',L,hm.m,8)
# ---- грибница: дерево кратчайших путей по поверхностям зёрен ----
Nn=[]; w=Rr**1.3; cand=rng.choice(len(Rr),20000,p=w/w.sum())
for i in cand:
    y=C[i][1]; 
    if not -4<y<66: continue
    a=axis(y); t=Vector((a[0]-C[i][0],R(-.6,.6),a[1]-C[i][2])).normalized(); d=(t+Vector((R(-1,1),R(-1,1),R(-1,1)))*.95).normalized(); p,nn=surf(i,d)
    if p is None: continue
    dd,wd=dax(np.array([p])); 
    if dd[0]>wd[0]+1.6: continue
    Nn.append(p+nn*.05)
    if len(Nn)>=4200: break
src=[RC[i]+((RC[i]-Vector((0,8,-2))).normalized()*-1).orthogonal()*0 for i in (118,96,74,52)]; NP=np.array([tuple(p) for p in src]+[tuple(p) for p in Nn]); nn_=len(NP); kd=KDTree(nn_)
for i,p in enumerate(NP): kd.insert(p,i)
kd.balance(); D=np.full(nn_,1e9); PR=np.full(nn_,-1,int); Q=[]
for i in range(4): D[i]=0; Q.append((0,i))
cs=np.array([axis(y) for y in NP[:,1]])
while Q:
    d,i=heapq.heappop(Q)
    if d>D[i]: continue
    for co,j,l in kd.find_n(NP[i],22):
        if j==i or l>6.5: continue
        mid=(NP[i]+NP[j])/2; a=axis(mid[1]); pen=1+(1.8 if math.hypot(mid[0]-a[0],mid[2]-a[1])<2.4 and mid[1]<14 else 0)      # не перегораживать путь камеры
        c=d+(l**1.35)*pen*(.8+.5*random.random())
        if c<D[j]: D[j]=c; PR[j]=i; heapq.heappush(Q,(c,j))
ends=[i for i in range(4,nn_) if D[i]<1e8]; random.shuffle(ends); use=set(range(4)); 
for e in ends[:900]:
    i=e
    while i>=0 and i not in use: use.add(i); i=PR[i]
ch={}; sz={i:1 for i in use}
for i in sorted(use,key=lambda i:-D[i]):
    if PR[i]>=0: ch.setdefault(PR[i],[]).append(i); sz[PR[i]]+=sz[i]
L=[];TM=[];st=[(i,None) for i in range(4)]; MX=max(D[i] for i in use); SPN=[]
kg0=KDTree(len(Rr))
for i,p in enumerate(C): kg0.insert(p,i)
kg0.balance()
def lift(P,rr):
    n=len(P)
    for it in range(3):
        for j in range(n):
            p=P[j]
            for co,i,l in kg0.find_n(p,7):
                if l>Rr[i]*1.35+rr or l<1e-4: continue
                q,_=surf(i,(p-co)/l)
                if q is None: continue
                h=(q-co).length+rr*.75
                if l<h: p=co+(p-co)*(h/l); l=h
            P[j]=p
        if it<2: P=[P[0]]+[(P[j-1]+P[j]*2+P[j+1])/4 for j in range(1,n-1)]+[P[-1]]
    return P
while st:
    i,par=st.pop(); P=[Vector(NP[par])] if par is not None else []; T_=[D[par]] if par is not None else []; s0=sz[i]
    while True:
        P.append(Vector(NP[i])); T_.append(D[i]); c=sorted(ch.get(i,[]),key=lambda j:-sz[j])
        for j in c[1:]: st.append((j,i))
        if not c: SPN.append(i); break
        i=c[0]
    if len(P)<2: continue
    n=(len(P)-1)*16; S=cat(P,n); tt=np.interp(np.linspace(0,len(P)-1,n+1),range(len(P)),T_)/MX; k=len(L)
    for j in range(1,n): S[j]=S[j]+Vector((noise.noise(S[j]*.9+Vector((k,0,0))),noise.noise(S[j]*.9+Vector((0,k,0))),noise.noise(S[j]*.9+Vector((0,0,k)))))*.42*math.sin(math.pi*j/n)**.3+Vector((noise.noise(S[j]*2.6+Vector((k,9,0))),noise.noise(S[j]*2.6+Vector((9,k,0))),noise.noise(S[j]*2.6+Vector((0,9,k)))))*.12
    r0=.020+.030*min(1,(s0/120)**.5); S=lift(S,r0); L.append((S,lambda t,r0=r0:r0*(1-.45*t)*(1 if t<.97 else math.sqrt(max(.03,1-((t-.97)/.03)**2))))); TM.append(list(tt))
hy=N('hyph'); b=hy.b; hy.set(b,Base_Color=(.95,.93,.88,1),Roughness=.3); tl=hy.new('BsdfTranslucent'); tl.inputs['Color'].default_value=(1,.95,.84,1); ms=hy.new('MixShader'); ms.inputs[0].default_value=.45; hy.ln(b.outputs[0],ms.inputs[1]); hy.ln(tl.outputs[0],ms.inputs[2]); hy.ln(ms.outputs[0],hy.out.inputs['Surface']); hyo=tubes('hyphae',L,hy.m,7,TM); print('CRYST hyph',len(L),flush=True)
print('SHOT step hyph',round(time.process_time()),flush=True)
# споры микоризного гриба — янтарные шары ≈ 0,1 мм
sp=N('spore'); noisec(sp,2.2,6,((.55,.24,.05),(.86,.50,.14),(.95,.72,.34)),sp.b.inputs['Base Color']); sp.b.inputs['Roughness'].default_value=.12; sp.b.inputs['Coat Weight'].default_value=.6; tl=sp.new('BsdfTranslucent'); tl.inputs['Color'].default_value=(1,.62,.18,1); ms=sp.new('MixShader'); ms.inputs[0].default_value=.6; sp.ln(sp.b.outputs[0],ms.inputs[1]); sp.ln(tl.outputs[0],ms.inputs[2]); sp.ln(ms.outputs[0],sp.out.inputs['Surface'])
b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=48,v_segments=30,radius=1); sm=bpy.data.meshes.new('sp'); b.to_mesh(sm); b.free(); sm.polygons.foreach_set('use_smooth',[True]*len(sm.polygons)); sm.materials.append(sp.m); random.shuffle(SPN)
for i in SPN[:46]:
    p=Vector(NP[i])
    if p.y<6: continue
    s=R(.38,.75); a=axis(p.y); o=link(bpy.data.objects.new('sp',sm)); o.location=p+(Vector((a[0],p.y,a[1]))-p).normalized()*s*.6; o.scale=(s,s,s*R(.92,1.05))
# ---- водяные мосты между зёрнами ----
wa=N('water'); wa.set(wa.b,Base_Color=(1,1,1,1),Roughness=0,IOR=1.333); wa.b.inputs['Transmission Weight'].default_value=1; kg=KDTree(len(Rr))
for i,p in enumerate(C): kg.insert(p,i)
kg.balance(); nb=0; done=set()
for i in range(len(Rr)):
    if Rr[i]<.6 or not 1<C[i][1]<50: continue
    for co,j,l in kg.find_n(C[i],14):
        if j==i or (j,i) in done or Rr[j]<.6: continue
        gap=l-Rr[i]-Rr[j]; mid=(C[i]*Rr[j]+C[j]*Rr[i])/(Rr[i]+Rr[j]); d_,w_=dax(np.array([mid])); 
        if gap>1.5 or d_[0]>w_[0]+2.4: continue
        done.add((i,j)); nb+=1; A_,B_=Vector(C[i]),Vector(C[j]); ax=(B_-A_).normalized(); th=R(.46,.74); a0=A_+ax*Rr[i]*math.cos(th); b0=B_-ax*Rr[j]*math.cos(th); ra,rb=Rr[i]*math.sin(th)*1.04,Rr[j]*math.sin(th)*1.04; r_=min(ra,rb); ra=min(ra,r_*1.7); rb=min(rb,r_*1.7); P=[a0.lerp(b0,k/20) for k in range(21)]
        if (b0-a0).dot(ax)<.05: continue
        tubes('wb',[(P,lambda t:max(.05,(ra*(1-t)+rb*t)*(.60+.40*(2*t-1)**2)))],wa.m,40)
print('SHOT BRIDGES',nb,len(Rr),flush=True)
for k in range(520):      # капельки на стенках
    i=rng.choice(len(Rr),p=Rr**2/np.sum(Rr**2)); a=axis(C[i][1]); d=(Vector((a[0]-C[i][0],0,a[1]-C[i][2])).normalized()+Vector((R(-1,1),R(-1,1),R(-1,1)))*.8).normalized(); p,nn=surf(i,d)
    if p is None or not 1<p.y<50: continue
    s=.10+.85*random.random()**3.4; o=link(bpy.data.objects.new('dr',sm.copy())); o.data.materials.clear(); o.data.materials.append(wa.m); o.location=p+nn*s*.4; o.scale=(s,s,s*.72); o.rotation_euler=nn.to_track_quat('Z','Y').to_euler()
# ---- панцирный клещ ≈ 0,4 мм и нематода ----
mb=N('mite'); noisec(mb,2.4,7,((.012,.005,.003),(.055,.016,.007),(.16,.055,.020)),mb.b.inputs['Base Color']); mb.b.inputs['Roughness'].default_value=.16; mb.b.inputs['Coat Weight'].default_value=.8; bump(mb,14,.02,.5,3); ml=N('mleg'); ml.set(ml.b,Base_Color=(.20,.070,.024,1),Roughness=.2)
def floor(x,y,z0=4): 
    ok,l,nn,_,o,_=sc.ray_cast(dg,Vector((x,y,axis(y)[1]+z0*.3)),Vector((0,0,-1))); return l if ok else Vector((x,y,axis(y)[1]-rad(y)))
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
def mite(p,yaw,s):
    Q=Matrix.Translation(p)@Matrix.Rotation(yaw,4,'Z')@Matrix.Scale(s,4)
    def ball(c,rx,ry,rz,tilt=0,mt=mb.m):
        b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=40,radius=1); m=bpy.data.meshes.new('mi'); b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); m.materials.append(mt); o=link(bpy.data.objects.new('mi',m)); o.matrix_world=Q@Matrix.Translation(c)@Matrix.Rotation(tilt,4,'Y')@Matrix.Diagonal((rx,ry,rz,1))
    ball((-.25,0,.80),.86,.70,.60,-.08); ball((.66,0,.62),.46,.40,.33,.28); L=[]; H_=[]
    for sd in (-1,1):
        for x0,x1 in ((.80,1.65),(.55,.95),(.20,-.15),(-.10,-1.05)):
            J=[Vector(q) for q in ((x0,sd*.26,.52),(x0*.55+x1*.45,sd*.78,.78),(x0*.2+x1*.8,sd*1.08,.40),(x1,sd*1.22,0))]; L.append(([Q@q for q in cat(J,28)],lambda t:s*(.085-.055*t)*(1+.16*math.cos(t*math.tau*4.5))))
        for x,y,h in ((.50,.22,.75),(.95,.14,.40),(-.55,.40,.6),(-.85,.22,.6)): J=[Vector((x,sd*y,.95 if x<.6 else .75)),Vector((x-.08,sd*(y+.12),1.0+h*.6)),Vector((x-.28,sd*(y+.22),1.05+h))]; H_.append(([Q@q for q in cat(J,12)],lambda t:s*(.014*(1-t)+.003)))
    tubes('ml',L,ml.m,12); tubes('mh',H_,ml.m,6)
cam0=path(0)+Vector((0,0,.1))
def seat(xr,yr,zr,sx,sy):      # площадка, которую видно с остановки: ищем пологое место у нужной точки кадра
    best=None
    for k in range(900):
        x,y=R(*xr),R(*yr); ok,l,nn,_,o,_=sc.ray_cast(dg,Vector((x,y,axis(y)[1]+2.2)),Vector((0,0,-1)))
        if not ok or nn.z<.55 or not zr[0]<l.z<zr[1] or o.name.startswith(('hair','root','hyph','sp','wb')): continue
        t=l+Vector((0,0,1.)); d=(t-cam0); h,l2,_,_,_,_=sc.ray_cast(dg,cam0,d.normalized(),distance=d.length-.3)
        if h: continue
        q=Vector((d.x-.04*d.y,d.y,d.z+.06*d.y)); u,v=q.x/q.y,q.z/q.y; e=abs(u-sx)*2+abs(v-sy)+(1-nn.z)
        if best is None or e<best[0]: best=(e,l.copy(),u,v)
    print('SHOT SEAT',best,flush=True); return best[1] if best else floor(3,16)
PT=bool(ARG.get('port')); MP=seat((-2,9),(12,21),(-9,3),.17,-.22); mite(MP+Vector((0,0,.05)),2.6,1.15); NP_=seat((-3,9),(8,15),(-9,3),.42,-.30); q=NP_+Vector((-1.6,0,.42)); P=[]
for i in range(80): t=i/79; P.append(q+Vector((t*3.6,.8*math.sin(t*7.5),.12*math.sin(t*5)+.22*math.sin(math.pi*t))))
ne=N('nem'); ne.set(ne.b,Base_Color=(.98,.95,.88,1),Roughness=.05,IOR=1.2); ne.b.inputs['Transmission Weight'].default_value=.93; gu=N('gut'); gu.set(gu.b,Base_Color=(.62,.33,.12,1),Roughness=.5); tubes('nem',[(P[6:-9],lambda t:.055*(1+.35*math.sin(t*38))*(min(1,t*12+.3)))],gu.m,12); tubes('nem',[(P,lambda t:.13*(min(1,t*9+.25)**.6)*(min(1,(1-t)*3.2)**.9+.02))],ne.m,20)
# ---- свет ----
def tagl(o,k): o['k']=k; o.visible_camera=False; o.visible_glossy=k=='heat'; return o
def spot(p,to,e,col,ang,sz,k): l=bpy.data.lights.new('s','SPOT'); l.energy=e; l.color=col; l.spot_size=ang; l.spot_blend=.7; l.shadow_soft_size=sz; o=link(bpy.data.objects.new('s',l)); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler(); return tagl(o,k)
E_=float(ARG.get('e',4.5))
spot((5.5,34,9.5),(3,22,-8),9000*E_,(1,.80,.50),1.5,.5,'heat'); spot((-3.5,30,8.6),(1,20,-7),3600*E_,(1,.70,.38),1.2,1.2,'heat').visible_volume_scatter=False; tagl(area((axis(54)[0],54,axis(54)[1]+1),(axis(38)[0]+2,34,axis(38)[1]),5200*E_,(1,.62,.28),5),'heat'); tagl(area((1.5,8,2.6),(2,16,-5),260*E_,(1,.84,.60),2),'heat')
tagl(area((-2,-6,2.6),(2,20,-1),900,(.86,.92,1),3),'lamp'); tagl(area((-7,6,2.4),(3,20,-2),700,(.70,.84,1),3),'lamp'); tagl(area((4,46,9),(2,24,-3),1500,(.72,.85,1),5),'lamp')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; WB=w.node_tree.nodes['Background'].inputs[1]; WB.default_value=0
fog((60,96,46),(2,36,-2),float(ARG.get('fog',.0046)),(1,.84,.64),.45)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,.02
if ARG.get('port'): TX,CX,CY=.46,.14,-.20
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
def aim(s): cam.location=path(s); cam.rotation_euler=DIR.to_track_quat('-Z','Y').to_euler()
cycles(bounces=10); print('CRYST',len(sc.objects),flush=True)
def sigpass():      # карта времени: всё чёрное, грибница светится (t·m, m, 0)
    k=N('blk'); k.t.nodes.remove(k.b); e=k.new('Emission'); e.inputs['Strength'].default_value=0; k.ln(e.outputs[0],k.out.inputs['Surface']); vl=sc.view_layers[0]
    n=N('sig'); n.t.nodes.remove(n.b); at=n.new('Attribute'); at.attribute_name='t'; cb=n.new('CombineColor'); cb.inputs[1].default_value=1; n.ln(at.outputs['Fac'],cb.inputs[0]); em=n.new('Emission'); n.ln(cb.outputs[0],em.inputs['Color']); n.ln(em.outputs[0],n.out.inputs['Surface'])
    for o in sc.objects:
        if o.type=='LIGHT' or o.name.startswith(('wb','dr','Cube','nem')): o.hide_render=True
        elif o.type=='MESH' and o.name!='hyphae':
            for i in range(len(o.data.materials)): o.data.materials[i]=k.m
    hyo.data.materials[0]=n.m; sc.cycles.use_denoising=False
kinds=ARG.get('kinds','heat,lamp').split(',')
for kind in kinds:
    if kind=='uv': continue
    only(kind)
    for k in KEYS: aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    only('lamp'); bk=depthpass(.4,130,tuple(o.name for o in sc.objects if o.name.startswith(('Cube','wb','dr'))))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
if 'uv' in kinds: sigpass(); aim(0); shootL(f'{TAG}uv0')
