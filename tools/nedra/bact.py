# Поверхность корня глазами бактерии. 1 единица = 1 мкм. Слои: heat — тёплый встречный свет, lamp — холодный рассеянный,
# uv — карта «кворума»: R/G — когда волна согласия дойдёт до клетки, G — сама клетка. Запись — колония растёт из нескольких клеток.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
random.seed(41); rng=np.random.default_rng(41); sc=reset(); R=random.uniform; PT=bool(ARG.get('port'))
def path(s): return Vector((.55*math.sin(s*.7),s*3.0,3.1+.35*math.cos(s*.6)-(.22*s if s>0 else .10*s)))
DIR=Vector((.04,1,-.055))
def noisec(n,sc_,det,stops,sock,ro=.6,p0=.34,p1=.68,vec=None):
    tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=sc_,Detail=det,Roughness=ro); n.ln(vec or tc.outputs['Object'],t.inputs['Vector']); cr=n.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=p0; e[0].color=(*stops[0],1); e[1].position=p1; e[1].color=(*stops[-1],1)
    for i,c in enumerate(stops[1:-1]): x=e.new(p0+(p1-p0)*(i+1)/(len(stops)-1)); x.color=(*c,1)
    n.ln(t.outputs['Fac'],cr.inputs[0]); n.ln(cr.outputs[0],sock); return t
def bump(n,sc_,dist,st=1.,det=8,ro=.6):
    tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=sc_,Detail=det,Roughness=ro); n.ln(tc.outputs['Object'],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=dist; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],n.b.inputs['Normal']); return bp
def transl(n,col,k):
    tl=n.new('BsdfTranslucent'); tl.inputs['Color'].default_value=(*col,1); ms=n.new('MixShader'); ms.inputs[0].default_value=k; n.ln(n.b.outputs[0],ms.inputs[1]); n.ln(tl.outputs[0],ms.inputs[2]); n.ln(ms.outputs[0],n.out.inputs['Surface']); return tl
# ---- поверхность корня: клетки кожицы — длинные валы вдоль пути, между ними борозды; поверх — волокна целлюлозы ----
GR=[-46,-27.5,-10.8,9.6,27.0,45.5]      # борозды по x
def gz(x,y):
    x=x+1.8*noise.noise(Vector((x*.02,y*.028,3))); i=max(0,min(4,sum(1 for g in GR[1:-1] if x>g))); a,b=GR[i],GR[i+1]; u=(x-a)/(b-a); h=6.2*(max(0,1-abs(2*u-1)**2.6))**.62
    return h-6.2+.55*fbm(Vector((x*.12,y*.07,7)),4)+(-.0 if i!=2 else 0)-3.0*math.exp(-((x-.55*math.sin(y/3*.7))/3.2)**2)*(1 if y<16 else math.exp(-((y-16)/9)**2))
NX,NY=520,680; vs=[]
for j in range(NY+1):
    y=-12+172*(j/NY)**1.7; w=16+.95*(y+12)
    for i in range(NX+1): x=(i/NX*2-1); x=w*(.45*x+.55*x*abs(x)); vs.append((x,y,gz(x,y)+.07*noise.noise(Vector((x*1.3,y*1.3,2)))))
q=NX+1; me=mesh('ground',vs,[(j*q+i,j*q+i+1,(j+1)*q+i+1,(j+1)*q+i) for j in range(NY) for i in range(NX)],True)
g=N('wall'); b=g.b; noisec(g,.55,9,((.34,.17,.055),(.62,.40,.17),(.86,.68,.38)),b.inputs['Base Color'],.62); g.set(b,Roughness=.36); b.inputs['Coat Weight'].default_value=.45; b.inputs['Coat Roughness'].default_value=.18; b.inputs['Subsurface Weight'].default_value=.45; b.inputs['Subsurface Radius'].default_value=(1.6,.8,.3)
tc=g.new('TexCoord'); H=None
for rz,sx,sy,k in ((.5,9,.55,1.),(-.62,11,.6,.8),(1.35,8,.5,.7)):      # три слоя параллельных волокон под разными углами
    mp=g.new('Mapping'); mp.inputs['Rotation'].default_value=(0,0,rz); mp.inputs['Scale'].default_value=(sx,sy,2); g.ln(tc.outputs['Object'],mp.inputs[0]); t=g.new('TexNoise'); g.set(t,Scale=1,Detail=3,Distortion=.35); g.ln(mp.outputs[0],t.inputs['Vector']); r=g.new('MapRange'); r.inputs['From Min'].default_value=.45; r.inputs['From Max'].default_value=.62; r.inputs['To Max'].default_value=k; g.ln(t.outputs['Fac'],r.inputs['Value'])
    if H is None: H=r.outputs[0]
    else: m=g.new('Math',operation='MAXIMUM'); g.ln(H,m.inputs[0]); g.ln(r.outputs[0],m.inputs[1]); H=m.outputs[0]
bp=g.new('Bump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.13; g.ln(H,bp.inputs['Height']); g.ln(bp.outputs[0],b.inputs['Normal']); tl=transl(g,(1,.62,.24),.22); me.materials.append(g.m); link(bpy.data.objects.new('ground',me))
BT=BVHTree.FromPolygons([Vector(v) for v in vs],[tuple(p.vertices) for p in me.polygons])
def on(x,y):
    l,n_,_,_=BT.ray_cast(Vector((x,y,40)),Vector((0,0,-1))); return (l,n_) if l else (Vector((x,y,gz(x,y))),Vector((0,0,1)))
def cat(P,n):
    o=[];m=len(P)-1
    for i in range(n+1):
        t=min(m-1e-6,i/n*m); k=int(t); f=t-k; g_=lambda j:P[max(0,min(m,j))]; a,b,c,d=g_(k-1),g_(k),g_(k+1),g_(k+2); o.append(.5*((2*b)+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return o
def tubes(name,L,mat,nr=8,cap=True):
    vs=[];fs=[]
    for P,rf in L:
        n=len(P); b0=len(vs); u=None
        for i in range(n):
            tg=(P[min(n-1,i+1)]-P[max(0,i-1)]).normalized(); u=tg.orthogonal().normalized() if u is None else (u-tg*u.dot(tg)).normalized(); v=tg.cross(u); r=rf(i/(n-1))
            for k in range(nr): a=k/nr*math.tau; vs.append(tuple(P[i]+u*math.cos(a)*r+v*math.sin(a)*r))
        fs+=[(b0+i*nr+k,b0+i*nr+(k+1)%nr,b0+(i+1)*nr+(k+1)%nr,b0+(i+1)*nr+k) for i in range(n-1) for k in range(nr)]+[tuple(b0+k for k in range(nr))[::-1],tuple(b0+(n-1)*nr+k for k in range(nr))]
    m=mesh(name,vs,fs,True); m.materials.append(mat); return link(bpy.data.objects.new(name,m))
end=lambda t,k=.03:1 if k<t<1-k else math.sqrt(max(.02,1-((k-min(t,1-t))/k)**2))
# ---- корневой волосок: башня толщиной 9 мкм ----
hm=N('hair'); noisec(hm,.4,8,((.42,.22,.07),(.80,.58,.28)),hm.b.inputs['Base Color']); hm.b.inputs['Roughness'].default_value=.34; hm.b.inputs['Coat Weight'].default_value=.6; hm.b.inputs['Subsurface Weight'].default_value=.6; hm.b.inputs['Subsurface Radius'].default_value=(2.2,1.2,.5); tc=hm.new('TexCoord'); mp=hm.new('Mapping'); mp.inputs['Rotation'].default_value=(.12,.10,.5); mp.inputs['Scale'].default_value=(2.6,2.6,.22); hm.ln(tc.outputs['Object'],mp.inputs[0]); t=hm.new('TexNoise'); hm.set(t,Scale=1.5,Detail=7,Distortion=.4); hm.ln(mp.outputs[0],t.inputs['Vector']); bp=hm.new('Bump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.32; hm.ln(t.outputs['Fac'],bp.inputs['Height']); hm.ln(bp.outputs[0],hm.b.inputs['Normal']); transl(hm,(1,.62,.22),.40)
def hair(P,r0,seed): S=cat([Vector(p) for p in P],110); tubes('hair',[(S,lambda t:r0*(1+1.25*math.exp(-t*16))*(1+.03*noise.noise(Vector((t*14,seed,0))))*(1 if t<.95 else math.sqrt(max(.02,1-((t-.95)/.05)**2))))],hm.m,72)
hair([(17.5,41,-5),(17.2,40.6,6),(15.6,39,20),(12.8,37,33),(10,36,48)],4.4,1); hair([(-9,74,-5),(-9.5,74,10),(-13,72,26),(-19,70,42)],4.6,2); hair([(38,92,-6),(38,92,12),(34,90,30),(27,88,50)],4.8,3); hair([(-44,60,-6),(-43,60,10),(-38,58,24),(-30,55,40)],4.3,4); hair([(6,128,-6),(6,128,14),(9,126,34),(14,124,60)],5,5)
# ---- грибная нить: труба 4 мкм поперёк долины ----
fm=N('hypha'); noisec(fm,.6,8,((.56,.46,.32),(.90,.82,.66)),fm.b.inputs['Base Color']); fm.b.inputs['Roughness'].default_value=.3; fm.b.inputs['Coat Weight'].default_value=.4; bump(fm,2.2,.22,1.,11,.68); transl(fm,(1,.90,.70),.45)
P=[]
for x in np.linspace(-40,44,15): y=26+9*math.sin(x*.05+.4)+.10*x; P.append(Vector((x,y,on(x,y)[0].z+1.5+.7*math.sin(x*.3)+(1.7 if abs(x)<7 else 0))))
S=cat(P,190); S_F=S; tubes('fung',[(S,lambda t:1.75*(1+.02*math.sin(t*60)))],fm.m,48); br=cat([S[118],S[118]+Vector((2,5,2.2)),S[118]+Vector((1,13,4.2)),S[118]+Vector((-4,22,4)),S[118]+Vector((-6,34,1))],90); tubes('fung',[(br,lambda t:1.35*(1-.25*t))],fm.m,40)
# ---- глинистые пластинки ----
cm=N('clay'); noisec(cm,.9,8,((.12,.045,.020),(.34,.14,.060),(.60,.30,.15)),cm.b.inputs['Base Color']); cm.b.inputs['Roughness'].default_value=.42; bump(cm,3,.06); transl(cm,(.95,.42,.14),.25)
def plate(seed):
    r=random.Random(seed); n=6; pts=[(math.cos((i+r.uniform(-.25,.25))/n*math.tau)*r.uniform(.75,1.1),math.sin((i+r.uniform(-.25,.25))/n*math.tau)*r.uniform(.75,1.1)) for i in range(n)]; vs=[];
    b=bmesh.new(); lo=[b.verts.new((x,y,-.05)) for x,y in pts]; hi=[b.verts.new((x*.97,y*.97,.05)) for x,y in pts]; b.faces.new(lo[::-1]); b.faces.new(hi); [b.faces.new((lo[i],lo[(i+1)%n],hi[(i+1)%n],hi[i])) for i in range(n)]; m=bpy.data.meshes.new('pl'); b.to_mesh(m); b.free(); m.materials.append(cm.m); return bevel(m,.018)
PL=[plate(k) for k in range(8)]
def stack(x,y,s,n):
    l,nn=on(x,y); rz=R(0,6.28); tl_=Vector((R(-.4,.4),R(-.4,.4),1)).normalized(); p=l
    for k in range(n): o=link(bpy.data.objects.new('pl',random.choice(PL))); q=s*R(.7,1.15); o.location=p+tl_*(.13*s*k+.1)+Vector((R(-.2,.2),R(-.2,.2),0))*s; o.rotation_euler=(tl_+Vector((R(-.08,.08),R(-.08,.08),0))).to_track_quat('Z','Y').to_euler(); o.rotation_euler.rotate_axis('Z',rz+R(-.3,.3)); o.scale=(q,q,q*.9)
STK=((-6.5,13,2.1,9),(9.2,11,1.5,6),(-11,24,2.8,8),(14,22,2.2,7),(4.6,33,1.8,6),(-3.6,6.2,.9,5),(24,30,3.2,9),(-22,36,3.6,9))
for a in STK: stack(*a)
for k in range(110): y=4+R(0,1)**1.5*90; x=R(-1,1)*(9+.7*y); (stack(x,y,R(.4,1.6),random.randint(1,4)) if abs(x-.55*math.sin(y/3*.7))>2.6 or y>24 else None)
# ---- слизь: прозрачные капли и тяжи ----
ge=N('gel'); ge.t.nodes.remove(ge.b); tp=ge.new('BsdfTransparent'); tp.inputs['Color'].default_value=(.97,.96,.90,1); gs=ge.new('BsdfGlossy'); gs.inputs['Roughness'].default_value=.04; lw=ge.new('LayerWeight'); lw.inputs['Blend'].default_value=.22; mx=ge.new('MixShader'); mr=ge.new('Math',operation='MULTIPLY'); mr.inputs[1].default_value=.75; ge.ln(lw.outputs['Fresnel'],mr.inputs[0]); ge.ln(mr.outputs[0],mx.inputs[0]); ge.ln(tp.outputs[0],mx.inputs[1]); ge.ln(gs.outputs[0],mx.inputs[2]); ge.ln(mx.outputs[0],ge.out.inputs['Surface'])
b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=48,v_segments=30,radius=1); sm=bpy.data.meshes.new('ge'); b.to_mesh(sm); b.free(); sm.polygons.foreach_set('use_smooth',[True]*len(sm.polygons)); sm.materials.append(ge.m)
for k in range(230):
    y=3+R(0,1)**1.4*60; x=R(-1,1)*(7+.6*y)
    if abs(x-.55*math.sin(y/3*.7))<2.2 and y<18: continue
    l,nn=on(x,y); s=.25+1.3*random.random()**3; o=link(bpy.data.objects.new('gel',sm)); o.location=l+nn*s*.25; o.scale=(s,s,s*.5); o.rotation_euler=nn.to_track_quat('Z','Y').to_euler()
L=[]
for k in range(420):      # тяжи полисахаридов между возвышениями
    y=5+R(0,1)**1.2*48; x=R(-1,1)*(6+.55*y); a=on(x,y)[0]; ang=R(0,6.28); ln_=R(1.2,7); c=on(x+math.cos(ang)*ln_,y+math.sin(ang)*ln_*.7)[0]; m=(a+c)/2+Vector((0,0,R(.25,1.9)))
    if abs(m.x)<2.6 and m.y<16: continue
    L.append((cat([a-Vector((0,0,.1)),m,c-Vector((0,0,.1))],26),lambda t:.013+.05*(2*abs(t-.5))**6))
EPS=L
# ---- бактерии ----
def bmat(name,a,b_,tr,rib=0):
    n=N(name); at=n.new('ObjectInfo'); mx=n.new('MixRGB'); mx.inputs[1].default_value=(*a,1); mx.inputs[2].default_value=(*b_,1); n.ln(at.outputs['Random'],mx.inputs[0]); tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=5.5,Detail=5); n.ln(tc.outputs['Object'],t.inputs['Vector']); r=n.new('MapRange'); r.inputs['From Min'].default_value=.35; r.inputs['From Max'].default_value=.68; r.inputs['To Min'].default_value=.62; r.inputs['To Max'].default_value=1.1; n.ln(t.outputs['Fac'],r.inputs['Value']); h=n.new('HueSaturation'); n.ln(mx.outputs[0],h.inputs['Color']); n.ln(r.outputs[0],h.inputs['Value']); lw=n.new('LayerWeight'); lw.inputs['Blend'].default_value=.38; rm=n.new('MixRGB'); rm.blend_type='MIX'; dk=n.new('MixRGB',blend_type='MULTIPLY'); dk.inputs[0].default_value=1; dk.inputs[2].default_value=(.40,.34,.36,1); n.ln(h.outputs[0],dk.inputs[1]); n.ln(lw.outputs['Facing'],rm.inputs[0]); n.ln(dk.outputs[0],rm.inputs[1]); n.ln(h.outputs[0],rm.inputs[2]); n.ln(rm.outputs[0],n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=.38; n.b.inputs['Coat Weight'].default_value=.22; n.b.inputs['Coat Roughness'].default_value=.16; n.b.inputs['Subsurface Weight'].default_value=.10; n.b.inputs['Subsurface Radius'].default_value=(.3,.2,.12); bump(n,9,.075,1.,10,.72); transl(n,tr,.44); return n.m
RZ=bmat('rhizo',(.80,.36,.20),(.95,.66,.38),(1,.50,.20)); PS=bmat('pseudo',(.22,.50,.47),(.56,.74,.58),(.52,.88,.76)); CO=bmat('cocci',(.90,.70,.34),(.97,.88,.64),(1,.80,.36)); ST=bmat('strep',(.56,.50,.60),(.80,.72,.74),(.92,.74,.80))
def capsule(L_,r,bend,seed,nu=84,nr=56,div=0):      # палочка: полукруглые концы, лёгкий изгиб; div — перетяжка деления
    vs=[];fs=[]
    for i in range(nu+1):
        t=i/nu; a=math.pi*t; z=-(L_/2-r)+(L_-2*r)*min(1,max(0,(t-.22)/.56)); 
        if t<.22: th=(t/.22)*math.pi/2; rr=r*math.sin(th); z=-(L_/2-r)-r*math.cos(th)
        elif t>.78: th=((1-t)/.22)*math.pi/2; rr=r*math.sin(th); z=(L_/2-r)+r*math.cos(th)
        else: rr=r
        rr*=1-div*math.exp(-(z/(.16*L_))**2*3.4); rr*=1+.03*noise.noise(Vector((z*2,seed,0)))
        for k in range(nr):      # оболочка в мелких складках, как под электронным микроскопом
            b_=k/nr*math.tau; q=Vector((math.cos(b_)*rr,math.sin(b_)*rr,z)); w=1+.060*fbm(Vector((q.x*3.4+seed,q.y*3.4,q.z*2.2)),4,.62)-.050*abs(noise.noise(Vector((q.x*6.5,q.y*6.5+seed,q.z*4.0))))
            vs.append((math.cos(b_)*max(rr,1e-4)*w+bend*(z*z-(L_/2)**2*.4),math.sin(b_)*max(rr,1e-4)*w,z))
    fs=[(i*nr+k,i*nr+(k+1)%nr,(i+1)*nr+(k+1)%nr,(i+1)*nr+k) for i in range(nu) for k in range(nr)]; return mesh('bac',vs,fs,True)
RM=[capsule(R(1.7,2.7),R(.36,.46),R(-.05,.05),k,div=(.55 if k%4==0 else 0)) for k in range(12)]; PM=[capsule(R(2.2,3.2),R(.30,.38),R(-.035,.035),20+k,div=(.5 if k%5==0 else 0)) for k in range(10)]; CM=[capsule(1.02,.50,0,40+k) for k in range(3)]
def mats(L_,m): out=[]; [ (q.materials.append(m),out.append(q)) for q in L_]; return out
RM=mats(RM,RZ); PM=mats(PM,PS); CM=mats(CM,CO); OB=[]      # препятствия: клетки не лезут сквозь нити и пластинки
def free(p,m=.42):
    if not OB: return True
    return all((p-q).length>rr+m for q,rr in OB if abs(p.y-q.y)<rr+m)
CEL=[]      # (объект, время рождения 0…1, колония)
FL=[]; pil=[]
def cell(m,p,d,col,t,up=None): o=link(bpy.data.objects.new('ba_'+col,m)); o.location=p; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.rotation_euler.rotate_axis('Z',R(0,6.28)); CEL.append((o,t,col,p.copy())); return o
# нити актиномицетов (Streptomyces) с цепочками спор
L=[]
for x,y,a in ((-13,14,.6),(-12,16,.2),(11,9.5,2.4),(20,24,2.8),(-24,30,.1),(3,50,1.2),(8,20,1.9)):
    P=[]; 
    for k in range(46): l,nn=on(x,y); P.append(l+Vector((0,0,.42+1.5*max(0,noise.noise(Vector((k*.16,x*.1,a))))))); a+=random.gauss(0,.13); x+=math.cos(a)*.62; y+=math.sin(a)*.62
    P=cat(P[::3],420); L.append((P,lambda t,a=a:.40*end(t,.012)*(1+.05*noise.noise(Vector((t*70,a,0))))*(1-.20*max(0,min(1,(t-.62)*14))*abs(math.sin(t*150))**6)))
tubes('strep',L,ST,20); OB+=[(q,.42) for P,_ in L for q in P[::3]]+[(q,1.75) for q in S_F[::2]]+[(q,1.3) for q in br[::3]]+[(on(x,y)[0]+Vector((0,0,.3)),s_*.8) for x,y,s_,_ in STK]
def colony(cx,cy,n,rad,ms,col,th,ax=None,lay=.62):      # клетки растут от середины, лежат почти параллельно соседям
    pts=[]; tr=0; G=[]
    while len(pts)<n and tr<n*60:
        tr+=1; r=rad*math.sqrt(random.random()); a=R(0,6.28); x,y=cx+math.cos(a)*r,cy+math.sin(a)*r*.9; l,nn=on(x,y); k=0; z=th
        top=(1-(r/rad)**2)*lay*R(0,1)**.8*3.0; p=l+nn*(th+top)
        if any((p-q).length<th*1.75 for q in pts) or not free(p): continue
        f=Vector((math.cos(2.2*noise.noise(Vector((x*.16,y*.16,cx)))*3),math.sin(2.2*noise.noise(Vector((x*.16,y*.16,cx)))*3),0)); f=(f-nn*f.dot(nn)).normalized(); f=(f+nn*R(-.22,.22)*(1 if top>.4 else .3)).normalized(); pts.append(p); cell(random.choice(ms),p,f,col,min(1,(r/rad)*.72+.28*top/2.0*.8+R(-.06,.06)))
    return pts
A1=colony(6.6,17.5,210,5.6,RM,'r',.40); A2=colony(-7.8,17,120,4.2,PM,'p',.34); A3=colony(3.4,8.2,26,2.0,PM,'p',.34,lay=.2); A4=colony(12.5,29,260,7.5,RM,'r',.40); A5=colony(-15,31,220,7,PM,'p',.34); A6=colony(-1.5,40,200,6.5,RM,'r',.4); A7=colony(27,48,260,9,PM,'p',.34); A8=colony(-5,60,220,9,RM,'r',.4); A9=colony(16,66,220,9,PM,'p',.34)
for cx,cy,n in ((-3.4,10.5,9),(9.8,14.2,12),(1.5,24,14),(-10,12,10),(18,27,16),(-20,26,14)):      # цепочки кокков
    a=R(0,6.28); x,y=cx,cy
    for k in range(n): a+=random.gauss(0,.35); x+=math.cos(a)*.93; y+=math.sin(a)*.93; l,nn=on(x,y); free(l+nn*.46) and cell(random.choice(CM),l+nn*.46,nn,'c',min(1,abs(k-n/2)/n*1.7+.05))
for k in range(420):      # одиночки
    y=5+R(0,1)**1.4*85; x=R(-1,1)*(6+.7*y)
    if abs(x-.55*math.sin(y/3*.7))<1.9 and y<16: continue
    l,nn=on(x,y); f=Vector((R(-1,1),R(-1,1),0)); f=(f-nn*f.dot(nn)).normalized(); ps=random.random()<.5; free(l+nn*.35,.8) and cell(random.choice(PM if ps else RM),l+nn*(.33 if ps else .39),f,'p' if ps else 'r',R(0,1))
# волосок облеплен клетками
for k in range(240): t=R(.02,.5); a=R(0,6.28); c=cat([Vector(p) for p in ((17.5,41,-5),(17.2,40.6,6),(15.6,39,20),(12.8,37,33),(10,36,48))],60)[int(t*60)]; d=Vector((math.cos(a),math.sin(a),0)); cell(random.choice(RM),c+d*4.75,Vector((R(-.6,.6),R(-.6,.6),1)).normalized(),'r',R(.2,1))
# пловцы: жгутики — тонкие спирали, пучок позади тела
fl=N('flag'); fl.set(fl.b,Base_Color=(.92,.96,.90,1),Roughness=.25); transl(fl,(.8,1,.85),.55)
SW=[]      # пловцы: на сайте они живые (179-nedra-bac.js), в запись — свои
def swim(p,d,s,ms,col,nf=4,amp=.23):
    p=Vector(p); d=Vector(d).normalized(); o=cell(random.choice(ms),p,d,col,-1); u=d.orthogonal().normalized(); v=d.cross(u); LL=[]
    for k in range(nf):
        ph=k/nf*1.2; P=[]
        for i in range(140): t=i/139; w=min(1,t*5); a=t*math.tau*3.1+ph; P.append(p-d*(1.15+t*6.4*s)+(u*math.cos(a)+v*math.sin(a))*amp*w+u*(.10*(k-nf/2)*(1-w)*.8)+u*.5*noise.noise(Vector((t*1.6,p.x,k*.1))))
        LL.append((P,lambda t:.021*(1 if t<.96 else .5)))
    f=tubes('fl',LL,fl.m,6); f['sw']=1; o['sw']=1; SW.append((o,f,p.copy(),d.copy(),R(0,1)))
    if not ARG.get('film'): o.hide_render=f.hide_render=True
for a in (((4.4,12.6,4.6),(-.9,.25,.12),1,PM,'p'),((8.6,20,7.4),(-.6,-.5,.25),1,RM,'r'),((-3.8,16,6.0),(.8,.4,-.1),1,PM,'p'),((1.8,27,8.8),(.95,-.1,.1),1.1,PM,'p'),((14,30,12),(-.7,.2,-.35),1,RM,'r'),((-9,33,9),(.6,.5,.3),1,RM,'r'),((5,44,13),(-.8,.1,.2),1.2,PM,'p'),((-14,48,14),(.9,-.2,0),1.2,PM,'p'),((22,46,9),(-.5,-.7,.2),1.1,RM,'r')): swim(*a)
# пили: короткие ворсинки, клетки держатся ими за корень
L=[]
for o,t,col,p in CEL:
    if t<0 or p.y>24 or col=='c' or random.random()<.25: continue
    for k in range(9): d=Vector((R(-1,1),R(-1,1),R(-.5,.6))).normalized(); a=p+d*.33; L.append(([a+d*.75*s+Vector((0,0,-.22*s*s))+Vector((noise.noise(a*2+Vector((s,0,k))),noise.noise(a*2+Vector((0,s,k))),0))*.12*s for s in [j/8 for j in range(9)]],lambda t:.011))
PILI=tubes('pili',L,fl.m,5); tubes('eps',EPS,fl.m,6)
# фаги: крошечные многогранники на ножках
ph=N('phage'); ph.set(ph.b,Base_Color=(.86,.82,.96,1),Roughness=.3); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=.055); pm=bpy.data.meshes.new('ph'); b.to_mesh(pm); b.free(); pm.materials.append(ph.m); LG=[]
for o,t,col,p in random.sample([c for c in CEL if c[3].y<20 and c[2]=='p'],16):
    for k in range(random.randint(2,6)): d=Vector((R(-1,1),R(-1,1),R(.1,1))).normalized(); q=p+d*.50; x=link(bpy.data.objects.new('ph',pm)); x.location=q+d*.1; LG.append(([q-d*.14,q+d*.08],lambda t:.012))
tubes('phl',LG,ph.m,5)
dm=N('dust'); dm.t.nodes.remove(dm.b); em=dm.new('Emission'); em.inputs['Color'].default_value=(1,.80,.52,1); em.inputs['Strength'].default_value=.16; dm.ln(em.outputs[0],dm.out.inputs['Surface']); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=1); du=bpy.data.meshes.new('du'); b.to_mesh(du); b.free(); du.materials.append(dm.m)
for k in range(260):
    y=12+R(0,1)**.8*110; o=link(bpy.data.objects.new('dust',du)); o.location=(R(-1,1)*(10+.8*y),y,R(3,8+.5*y)); q=R(.03,.10)*(1+y*.02); o.scale=(q,q,q)
print('CRYST',len(sc.objects),'cells',len(CEL),flush=True)
# ---- свет ----
def tagl(o,k): o['k']=k; o.visible_camera=False; o.visible_glossy=False; o.visible_transmission=False; return o
SUN=Vector((.34,1,.52)).normalized(); sl=bpy.data.lights.new('sun','SUN'); sl.energy=float(ARG.get('sun',10)); sl.angle=.22; sl.color=(1,.80,.52); so=link(bpy.data.objects.new('sun',sl)); so.rotation_euler=(-SUN).to_track_quat('-Z','Y').to_euler(); so['k']='heat'; so.visible_glossy=True; so.visible_volume_scatter=False
tagl(area((9,22,20),(4,14,-2),2600,(1,.70,.40),8),'heat').visible_volume_scatter=False; bl=tagl(area((30,120,52),(12,60,10),42000,(1,.62,.32),60),'heat'); bl.data.shape='DISK'; tagl(area((-14,2,17),(0,17,0),1900,(.50,.78,1),11),'lamp'); bl=tagl(area((6,96,58),(2,30,2),21000,(.36,.70,1),64),'lamp'); bl.data.shape='DISK'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=2.4; n1.inputs['Detail'].default_value=2; nt.links.new(tc.outputs['Generated'],n1.inputs['Vector']); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.34; e[0].color=(.003,.010,.018,1); e[1].position=.74; e[1].color=(.050,.115,.130,1); nt.links.new(n1.outputs['Fac'],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); WB=bg.inputs[1]
fog((230,210,90),(0,70,38),float(ARG.get('fog',.0042)),(.72,.90,1),.5)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,.06
if PT: TX,CX,CY=.44,.15,-.22
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
def aim(s): cam.location=path(s); cam.rotation_euler=DIR.to_track_quat('-Z','Y').to_euler()
def light(k): only(k); WB.default_value=.0 if k=='heat' else 1.0
cycles(bounces=8)
if ARG.get('film'):      # колония растёт: клетка появляется маленькой у соседа и вытягивается до полной длины
    a,b_,n_=[int(x) for x in ARG['film'].split(',')]; base=[(o,t,o.scale.copy(),p) for o,t,c,p in CEL]; PILI.hide_render=True
    for o in sc.objects:
        if o.type=='LIGHT': o.hide_render=False
    WB.default_value=1.0; bpy.context.view_layer.update(); o_M={o.name:o.matrix_world.copy() for o,_,_,_,_ in SW}
    for i in range(a,b_):
        T=i/(n_-1); e=.10+1.0*T**1.25
        for o,t,s,p in base:
            if t<0: continue
            q=(e-t)/.10; o.hide_render=q<=0; q=min(1,max(0,q)); q=q*q*(3-2*q); o.scale=(.55+.45*q,.55+.45*q,.35+.65*q)
        for o,f,p,d,h in SW:      # плывут сквозь кадр, жгутики вращаются
            M=Matrix.Translation(d*(((T*52+h*44)%44)-20)+Vector((0,0,.6*math.sin(T*9+h*6))))@Matrix.Translation(p)@Matrix.Rotation(T*70+h*6,4,d)@Matrix.Translation(-p); f.matrix_world=M; o.matrix_world=M@o_M[o.name]
        aim(.16*T*T*(3-2*T)); shootL(f'{TAG}f{i:03d}')
    sys.exit()
kinds=ARG.get('kinds','heat,lamp').split(',')
for kind in kinds:
    if kind=='uv': continue
    light(kind)
    for k in KEYS: aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    light('lamp'); bk=depthpass(.4,170,tuple(o.name for o in sc.objects if o.name.startswith(('Cube','gel','eps','pili','dust'))))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
if 'uv' in kinds:      # кворум: согласие рождается в середине ближней колонии и бежит по соседям
    blk=N('blk'); blk.t.nodes.remove(blk.b); e=blk.new('Emission'); e.inputs['Strength'].default_value=0; blk.ln(e.outputs[0],blk.out.inputs['Surface']); n=N('sig'); n.t.nodes.remove(n.b); oi=n.new('ObjectInfo'); em=n.new('Emission'); n.ln(oi.outputs['Color'],em.inputs['Color']); n.ln(em.outputs[0],n.out.inputs['Surface'])
    P0=[Vector((6.6,17.5,0)),Vector((-7.8,17,0)),Vector((12.5,29,0)),Vector((-15,31,0)),Vector((-1.5,40,0))]; T0=[0,.16,.20,.34,.40]
    for m in (RZ,PS,CO):
        for me_ in {o.data for o,_,_,_ in CEL}:
            for i in range(len(me_.materials)): me_.materials[i]=n.m
    for o in sc.objects:
        if o.type=='LIGHT' or o.name.startswith(('Cube','gel','eps','pili','fl','dust')): o.hide_render=True
        elif o.type=='MESH' and not o.name.startswith('ba_'):
            for i in range(len(o.data.materials)): o.data.materials[i]=blk.m
    for o,t,c,p in CEL:
        q=min(T0[k]+(Vector((p.x,p.y,0))-P0[k]).length*.042 for k in range(5)); o.color=(min(1,q+R(-.02,.02)) if q>.02 else .0,1 if t>=0 else 0,0,1)
    WB.default_value=0; sc.cycles.use_denoising=False; aim(0); shootL(f'{TAG}uv0')
