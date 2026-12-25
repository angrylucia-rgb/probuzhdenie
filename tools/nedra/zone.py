# Переходная зона: друза синего рингвудита в янтарном свете. Сверху — тёмно-зелёный вадслеит, внизу камень мельчает и темнеет (660 км).
# Слои света: heat — жар снизу, lamp — фонарь, uv — «вода» в решётке кристаллов (○ образ). Запись — давление ослабевает, рингвудит становится оливином.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(21); sc=reset(); R=random.uniform
def path(s): return Vector((.5*math.sin(s*.6),-s*2.0,-s*2.7))
DIR=Vector((0,-16,-5.2))
def rad(a,p): return 7.2+2.4*noise.noise(Vector((math.cos(a)*1.2,math.sin(a)*1.2,p*.10)))+1.2*noise.noise(Vector((math.cos(a)*3,math.sin(a)*3,p*.3+4)))
# ось зала идёт вдоль пути: точка оси и рамка поперечника
AX=(path(1)-path(0)); AX=Vector((0,-2.0,-2.0)).normalized(); E1=Vector((1,0,0)); E2=E1.cross(AX).normalized()
def ctr(p): return AX*p+Vector((1.3*math.sin(p*.11)+.011*max(0,p-12)**2,0,0))+E2*(1.2*math.sin(p*.08+.5))
P0,P1=-22,52
NA,NP=320,420; vs=[]
for j in range(NP+1):
    p=P0+(P1-P0)*j/NP; o=ctr(p)
    for i in range(NA):
        a=i/NA*math.tau; d=E1*math.cos(a)+E2*math.sin(a); r=rad(a,p)+.7*fbm(Vector((math.cos(a)*4,math.sin(a)*4,p*.6)),5,.55); vs.append(tuple(o+d*r))
fs=[(j*NA+i,(j+1)*NA+i,(j+1)*NA+(i+1)%NA,j*NA+(i+1)%NA) for j in range(NP) for i in range(NA)]
n=N('wall'); b=n.b; tc=n.new('TexCoord'); v=n.new('TexVoronoi'); v.inputs['Scale'].default_value=3.2; cr=n.new('ValToRGB'); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].color=(.010,.016,.060,1); e[1].position=.5; e[1].color=(.016,.026,.085,1)
n.ln(tc.outputs['Object'],v.inputs['Vector']); sp=n.new('SeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); n.ln(sp.outputs[0],cr.inputs[0]); n.ln(cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.38; b.inputs['Coat Weight'].default_value=.4; b.inputs['Coat Roughness'].default_value=.12
t=n.new('TexNoise'); n.set(t,Scale=5,Detail=9); bp=n.new('Bump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.14; n.ln(tc.outputs['Object'],t.inputs['Vector']); n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
# свет из-за кристаллов: стена светит только сквозь камни, самой её свечения не видно
lp=n.new('LightPath'); w1=n.new('TexNoise'); n.set(w1,Scale=.42,Detail=9,Roughness=.68); n.ln(tc.outputs['Object'],w1.inputs['Vector']); w2=n.new('MapRange'); w2.inputs['From Min'].default_value=.44; w2.inputs['From Max'].default_value=.66; w2.inputs['To Min'].default_value=.015; w2.inputs['To Max'].default_value=1.35; n.ln(w1.outputs['Fac'],w2.inputs['Value']); w3=n.new('Math',operation='SUBTRACT'); w3.inputs[0].default_value=1; n.ln(lp.outputs['Is Camera Ray'],w3.inputs[1]); w4=n.new('Math',operation='MULTIPLY'); n.ln(w2.outputs[0],w4.inputs[0]); n.ln(w3.outputs[0],w4.inputs[1])
at=n.new('Attribute'); at.attribute_name='g'; w5=n.new('Math',operation='MULTIPLY',name='wg'); w5.inputs[1].default_value=1; w6=n.new('Math',operation='MULTIPLY_ADD',name='wh'); n.ln(at.outputs['Fac'],w6.inputs[0]); w6.inputs[1].default_value=1; w6.inputs[2].default_value=0; n.ln(w6.outputs[0],w5.inputs[0]); w7=n.new('Math',operation='MULTIPLY'); n.ln(w4.outputs[0],w7.inputs[0]); n.ln(w5.outputs[0],w7.inputs[1]); n.ln(w7.outputs[0],b.inputs['Emission Strength']); WALL=n
wm=mesh('wall',vs,fs,True); ga_=wm.attributes.new('g','FLOAT','POINT'); ga_.data.foreach_set('value',[max(0,min(1,(j-60)/260))**1.3+.25*max(0,-math.sin(i/NA*math.tau))*max(0,min(1,(j-60)/60)) for j in range(NP+1) for i in range(NA)]); wm.materials.append(n.m); link(bpy.data.objects.new('wall',wm))
MATS=[]      # (материал, цвет в покое, цвет без давления, сила «воды»)
def gem(col,rough,trans,water=0,col2=None,bump=.05,ior=1.72,dens=1.0):
    n=N('gem'); b=n.b; n.set(b,Roughness=rough,IOR=ior); b.inputs['Transmission Weight'].default_value=trans; c=n.new('RGB',name='col'); c.outputs[0].default_value=(*col,1); tc=n.new('TexCoord'); ob=n.new('ObjectInfo'); sh=n.new('VectorMath',operation='MULTIPLY_ADD'); sh.inputs[1].default_value=(37,)*3; cc=n.new('CombineXYZ'); 
    for q in range(3): n.ln(ob.outputs['Random'],cc.inputs[q])
    n.ln(cc.outputs[0],sh.inputs[0]); n.ln(tc.outputs['Object'],sh.inputs[2]); P=sh.outputs[0]
    # цвет живёт в толще: тонкий край светлее, середина глубже
    mx=n.new('MixRGB'); mx.inputs[0].default_value=0; mx.inputs[1].default_value=(*col,1); mx.inputs[2].default_value=(1,1,1,1); n.ln(c.outputs[0],mx.inputs[1]); n.ln(mx.outputs[0],b.inputs['Base Color'])
    # ступени роста на гранях и мелкая рябь
    t=n.new('TexNoise'); n.set(t,Scale=1.7,Detail=3); n.ln(P,t.inputs['Vector']); st=n.new('Math',operation='SNAP'); st.inputs[1].default_value=.055; n.ln(t.outputs['Fac'],st.inputs[0]); tf=n.new('TexNoise'); n.set(tf,Scale=9,Detail=7); n.ln(P,tf.inputs['Vector']); ad=n.new('Math',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.10; n.ln(tf.outputs['Fac'],ad.inputs[0]); n.ln(st.outputs[0],ad.inputs[2]); bp=n.new('Bump'); bp.inputs['Strength'].default_value=bump*5; bp.inputs['Distance'].default_value=.05; n.ln(ad.outputs[0],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
    t2=n.new('TexNoise'); n.set(t2,Scale=1.6,Detail=6); n.ln(P,t2.inputs['Vector']); r=n.new('MapRange'); r.inputs['From Min'].default_value=.50; r.inputs['From Max'].default_value=.74; r.inputs['To Min'].default_value=rough; r.inputs['To Max'].default_value=rough+.20; n.ln(t2.outputs['Fac'],r.inputs['Value']); n.ln(r.outputs[0],b.inputs['Roughness'])
    # «вода»: мягкое свечение из глубины кристалла и искры
    lw=n.new('LayerWeight'); lw.inputs['Blend'].default_value=.5; fc=n.new('Math',operation='SUBTRACT'); fc.inputs[0].default_value=1.05; n.ln(lw.outputs['Facing'],fc.inputs[1]); t3=n.new('TexNoise'); n.set(t3,Scale=1.1,Detail=3); n.ln(P,t3.inputs['Vector']); m=n.new('MapRange'); m.inputs['From Min'].default_value=.44; m.inputs['From Max'].default_value=.74; m.inputs['To Min'].default_value=.02; m.inputs['To Max'].default_value=.9; n.ln(t3.outputs['Fac'],m.inputs['Value']); a1=n.new('Math',operation='MULTIPLY'); n.ln(m.outputs[0],a1.inputs[0]); n.ln(fc.outputs[0],a1.inputs[1])
    vo=n.new('TexVoronoi'); vo.inputs['Scale'].default_value=13; n.ln(P,vo.inputs['Vector']); sm=n.new('MapRange'); sm.inputs['From Min'].default_value=.16; sm.inputs['From Max'].default_value=.02; sm.inputs['To Max'].default_value=5; n.ln(vo.outputs['Distance'],sm.inputs['Value']); a2=n.new('Math',operation='ADD'); n.ln(a1.outputs[0],a2.inputs[0]); n.ln(sm.outputs[0],a2.inputs[1]); k=n.new('Math',operation='MULTIPLY',name='water'); k.inputs[1].default_value=0; n.ln(a2.outputs[0],k.inputs[0]); n.ln(k.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(.07,.50,1,1); MATS.append((n.m,col,col2 or col,water)); return n.m
BINS=8 if ARG.get('film') or ARG.get('flow') else 1
G1,G2,G3=(.46,.84,.10),(.60,.90,.22),(.30,.62,.08)
def blues(): return [gem((.020,.10,.86),.0,1,1.0,G1),gem((.07,.24,.93),.30,.96,.8,G2),gem((.065,.045,.80),.01,1,1.2,G3),gem((.012,.06,.60),.34,.90,.6,G3)]
WD=[gem((.05,.34,.16),.03,.97,.5),gem((.10,.42,.13),.02,.98,.4),gem((.02,.16,.09),.12,.75,.3)]
GA=[gem((.92,.42,.06),.02,1),gem((.80,.24,.04),.04,1),gem((.62,.15,.03),.07,.9)]
# рингвудит и оливин — одна сетка: пояса октаэдра плавно переходят в столбик. k: 0 — октаэдр, 1 — призма
def ring(sides,k,seed):
    # (высота, размах) поясов: усечённый октаэдр → столбчатый кристалл с острой головкой
    A=((0,.16),(.46,.965),(.54,.965),(.96,.13),(1,.05)); Bz=((-.12,.62),(.35,.66),(1.02,.66),(1.30,.30),(1.40,.07)); vs=[]; rr=random.Random(seed)
    for (z0,r0),(z1,r1) in zip(A,Bz):
        z=z0+(z1-z0)*k; r=r0+(r1-r0)*k
        for i in range(sides):
            a=(i+.5)/sides*math.tau; q=1+(.0+.16*k)*(1 if i%2 else 0); vs.append((math.cos(a)*r*q*.72*(1-.22*k),math.sin(a)*r*q*.72,(z-.5)*1.02))
    n=sides; fs=[]
    for j in range(4):
        for i in range(n): fs.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    fs.append(tuple(range(n))[::-1]); fs.append(tuple(4*n+i for i in range(n))); return vs,fs
def garnet():
    b=bmesh.new()
    for v in [(x,y,z) for x in(-1,1) for y in(-1,1) for z in(-1,1)]+[(2,0,0),(-2,0,0),(0,2,0),(0,-2,0),(0,0,2),(0,0,-2)]: b.verts.new(Vector(v)*.5)
    bmesh.ops.convex_hull(b,input=b.verts); bmesh.ops.dissolve_limit(b,angle_limit=.02,verts=b.verts,edges=b.edges); m=bpy.data.meshes.new('g'); b.to_mesh(m); b.free(); return bevel(m,.04)
def var(m,ms): return [(lambda q:(q.materials.append(t),q)[1])(m.copy()) for t in ms]
RW=[]      # сетки рингвудита по группам: каждая группа перестраивается в свой миг
for g in range(BINS):
    bl=blues(); RW.append([(lambda m,t:(m.materials.append(t),(m,4))[1])(bevel(mesh('r',*ring(4,0,g))),t) for t in bl])
def reshape(g,k):
    vs,fs=ring(4,k,g); t=bevel(mesh('tmp',vs,fs),.045); b=bmesh.new(); b.from_mesh(t)
    for m,_ in RW[g]: b.to_mesh(m)
    b.free(); bpy.data.meshes.remove(t)
def wprism():
    vs=[];fs=[]; sd=8
    for z,s in ((0,1),(.4,1),(.84,1),(.95,.5),(1,.12)):
        for i in range(sd): a=(i+.5)/sd*math.tau; vs.append((math.cos(a)*s*.75,math.sin(a)*s,z))
    for j in range(4):
        for i in range(sd): fs.append((j*sd+i,j*sd+(i+1)%sd,(j+1)*sd+(i+1)%sd,(j+1)*sd+i))
    fs.append(tuple(range(sd))[::-1]); fs.append(tuple(4*sd+i for i in range(sd))); return bevel(mesh('w',vs,fs),.035)
wd=var(wprism(),WD); ga=var(garnet(),GA); cnt=0
KP=[path(k/4) for k in range(-10,15)]
def clear(p,r,free=1.75): return all((p-c).length>free+r for c in KP)
def onw(a,p,ins=0): d=E1*math.cos(a)+E2*math.sin(a); return ctr(p)+d*(rad(a,p)+.7*fbm(Vector((math.cos(a)*4,math.sin(a)*4,p*.6)),5,.55)-ins),-d
def obj(m,mat): global cnt; o=bpy.data.objects.new('x',m); o.matrix_world=mat; o['dn']=1.5/max(.05,mat.to_scale()[0]); link(o); cnt+=1; return o
def rot(): return Quaternion((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized().to_matrix().to_4x4()
def octa(p,s,r=None):
    if not clear(p,s*.55): return
    g=int(min(BINS-1,max(0,(p-Vector((1.6,-9,-3.4))).length/15*BINS))); obj(random.choice(RW[g])[0],Matrix.Translation(p)@(r or rot())@Matrix.Scale(s,4))
def low(p): return min(1,max(0,(p.z+13)/6))      # к 660 км кристаллы мельчают
def green(p): return min(1,max(0,(p.z-2.2)/4))     # выше — вадслеит
for k in range(32000):
    p=P0+(P1-P0)*random.random()**.9; a=R(0,math.tau); s=.10+.50*random.random()**2.4; q,d=onw(a,p,.01+.30*s); s*=.45+.55*low(q)
    if random.random()<green(q): 
        t=s*.30; z=(d+Vector((random.gauss(0,.4),random.gauss(0,.4),random.gauss(0,.4)))).normalized()
        if clear(q+z*t*5,t): obj(random.choice(wd),Matrix.Translation(q)@z.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((t,t,t*R(4,7),1)))
    elif random.random()<.90: octa(q,s*1.5)
    else:
        t=s*.42; 
        if clear(q,t): obj(random.choice(ga),Matrix.Translation(q)@rot()@Matrix.Scale(t,4))
# друзы: крупный кристалл, вокруг — меньшие, вросшие друг в друга
for k in range(520):
    p=P0+(P1-P0)*random.random()**.95; a=R(0,math.tau); q,d=onw(a,p,.1); big=(1.1+2.3*random.random()**1.8)*(.35+.65*low(q)); 
    if random.random()<green(q): continue
    r=rot(); octa(q+d*big*.10,big,r)
    for j in range(random.randint(5,13)): t=big*R(.18,.55); u=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); octa(q+d*big*.1+u*big*R(.32,.62),t,r if random.random()<.55 else None)      # часть — сростки в одной ориентации
for k in range(90):
    p=P0+(P1-P0)*random.random(); a=R(0,math.tau); q,d=onw(a,p,.15); t=R(.25,.6)*(.4+.6*low(q)); 
    if clear(q,t): obj(random.choice(ga),Matrix.Translation(q)@rot()@Matrix.Scale(t,4))
# главный кристалл у остановки
HERO=Vector((2.5,-9.6,-4.3)); hr=Matrix.Rotation(.42,4,'Y')@Matrix.Rotation(-.30,4,'X')@Matrix.Rotation(.5,4,'Z')
for u,s,r in ((Vector((0,0,0)),4.3,hr),(Vector((1.9,.3,-1.2)),2.5,hr),(Vector((-1.5,.6,-1.7)),2.2,None),(Vector((.5,1.3,-2.0)),1.7,hr),(Vector((2.6,1.0,.4)),1.5,None),(Vector((-2.3,1.2,-2.4)),1.3,None),(Vector((-.4,1.7,-2.6)),1.2,None)): octa(HERO+u,s,r)
print('CRYSTALS',cnt,flush=True)
AMB=(1,.36,.07)
def tagl(o,k): o['k']=k; return o
tagl(area(ctr(40),ctr(18),7500,(1,.40,.09),4),'heat')
bpy.ops.mesh.primitive_uv_sphere_add(radius=9,location=ctr(P1+3)); q_=N('sun'); q_.b.inputs['Base Color'].default_value=(0,0,0,1); q_.b.inputs['Emission Color'].default_value=(1,.40,.09,1); q_.b.inputs['Emission Strength'].default_value=2.6; bpy.context.object.data.materials.append(q_.m); SUN=q_.b.inputs['Emission Strength']
for p in range(14,44,6):
    a=R(0,math.tau); q,d=onw(a,p,1.1); tagl(area(q,q+d*4+Vector((0,2,1)),900*(1+p*.05),AMB,1.8),'heat')
world((.0012,.0014,.0022),1); ARG.get('nofog') or fog((40,80,80),(0,-18,-18),.0024,(.80,.78,.86),.5)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,0
if ARG.get('port'): TX,CX,CY=.42,.05,-.30
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
L1=tagl(area((0,0,0),(0,0,-1),900,(.86,.93,1),.5),'lamp')
BK=[tagl(area(q,t,e,(.74,.87,1),w),'lamp') for q,t,e,w in ((Vector((6.5,-15,1.5)),HERO,3600,2.0),(Vector((-3.0,-15.5,-9.5)),HERO+Vector((0,2,1)),2600,1.6),(Vector((-5.2,-9,1.5)),Vector((-2,-7,-5)),1300,1.4),(Vector((5.5,-4.5,2.5)),Vector((3,-9,-6)),900,1.0),(Vector((-4.5,-24,-9)),Vector((1,-19,-9)),4200,2.2),(Vector((4.5,-29,-13)),Vector((-1,-22,-12)),5200,2.4),(Vector((0,-37,-27)),Vector((0,-26,-16)),5200,2.4))]
for o in sc.objects:
    if o.type=='LIGHT': o.visible_camera=False; o.data.shape='DISK'
def aim(s):
    c=path(s); cam.location=c; cam.rotation_euler=DIR.to_track_quat('-Z','Y').to_euler(); L1.location=c+Vector((3.0,-.4,2.6)); L1.rotation_euler=(c+Vector((.2,-11,-5))-L1.location).to_track_quat('-Z','Y').to_euler()
def water(on):
    for m,c0,c1,w in MATS: m.node_tree.nodes['water'].inputs[1].default_value=w*.95 if on else 0
def wallglow(h,l):      # жар и фонарь в стене; h, l — доли
    q=WALL.t.nodes; q['wh'].inputs[1].default_value=h*4.2; q['wh'].inputs[2].default_value=h*.03+l*1.5; e=(1,.30,.05) if l<=0 else (.45,.70,1) if h<=0 else (.90,.58,.45); WALL.b.inputs['Emission Color'].default_value=(*e,1)
def light(kind): only(kind); SUN.default_value=2.6*(kind=='heat'); water(kind=='uv'); wallglow(float(kind=='heat'),float(kind=='lamp'))
def morph(t):
    for g in range(BINS):
        k=min(1,max(0,(t*1.55-g/BINS*.55))); k=k*k*(3-2*k); reshape(g,k)
    i=0
    for g in range(BINS):
        k=min(1,max(0,(t*1.55-g/BINS*.55))); c=min(1,max(0,(k-.12)/.7)); c=c*c*(3-2*c)
        for m,_ in RW[g]:
            mt=m.materials[0] if m.materials else None; q=next(x for x in MATS if x[0]==MT[g][i%4]); i+=1; col=[a+(b-a)*c for a,b in zip(q[1],q[2])]; q[0].node_tree.nodes['col'].outputs[0].default_value=(*col,1)
MT=[[m.materials[0] for m,_ in g] for g in RW]
cycles(bounces=int(ARG.get('b',14)))
if ARG.get('film'):
    a,b_,n_=[int(x) for x in ARG['film'].split(',')]
    for o in sc.objects:
        if o.type=='LIGHT': o.hide_render=False
    wallglow(.6,.6); H=[(o,o.data.energy) for o in sc.objects if o.type=='LIGHT' and o['k']=='lamp']
    for i in range(a,b_):
        t=i/(n_-1); morph(t); aim(.30*t*t*(3-2*t)); shootL(f'{TAG}f{i:03d}')
    sys.exit()
if ARG.get('flow'): morph(float(ARG['flow']))
for kind in ARG.get('kinds','heat,lamp,uv').split(','):
    light(kind)
    for k in KEYS:
        if kind=='uv' and k!=0: continue
        aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    bk=depthpass(.4,90,('Cube',))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
