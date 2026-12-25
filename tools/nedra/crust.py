# Кора: вертикальная трещина. Пласты → гранит с золотыми жилами → зал гигантских кристаллов. Слои света: lamp, uv (свечение минералов), heat (жар снизу)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(5); sc=reset()
def path(s): return Vector((.35*math.sin(s*.7),-s*1.15,-s*3.0))
def half(y,z): return 3.6+1.5*noise.noise(Vector((y*.11,z*.10,3)))+1.7*math.exp(-((z+3)/7)**2)      # полуширина: у остановки зал шире
def cx(y,z): return .9*noise.noise(Vector((y*.07,z*.06,40)))
def strata(z,y): return z+1.1*noise.noise(Vector((y*.05,0,z*.05)))+.22*y*.12
def wall(side):
    NY,NZ=330,430; Y0,Y1,Z0_,Z1_=7,-58,17,-46; vs=[]
    for j in range(NZ+1):
        z=Z0_+(Z1_-Z0_)*j/NZ
        for i in range(NY+1):
            y=Y0+(Y1-Y0)*(i/NY)**1.35; p=Vector((y*.55,z*.55,side*7)); q=strata(z,y); k=max(0,min(1,(z-3.5)/3))          # сверху пласты, ниже — массив
            led=(.55*noise.noise(Vector((0,q*1.25,side*3+2)))+.30*noise.noise(Vector((0,q*3.7,side*5)))+.12*noise.noise(Vector((0,q*9,1))))*k
            rock=.95*fbm(p*.45,5,.52)+.35*abs(noise.noise(p*1.3)); cell=noise.cell(Vector((round(y*.45+noise.noise(p)*.8),round(z*.5+noise.noise(p+Vector((5,5,5)))*.8),side)))
            x=cx(y,z)+side*(half(y,z)+led+rock+.55*cell*(1-k)); vs.append((x,y,z))
    n=NY+1; fs=[((j*n+i),(j*n+i+1),((j+1)*n+i+1),((j+1)*n+i)) if side<0 else ((j*n+i),((j+1)*n+i),((j+1)*n+i+1),(j*n+i+1)) for j in range(NZ) for i in range(NY)]
    return mesh('w',vs,fs,True)
def rockmat():
    n=N('rock'); b=n.b; tc=n.new('TexCoord'); sx=n.new('SeparateXYZ'); n.ln(tc.outputs['Object'],sx.inputs[0])
    wn=n.new('TexNoise'); n.set(wn,Scale=.05,Detail=2); n.ln(tc.outputs['Object'],wn.inputs['Vector']); ma=n.new('Math',operation='MULTIPLY_ADD'); ma.inputs[1].default_value=2.4; n.ln(wn.outputs['Fac'],ma.inputs[0]); n.ln(sx.outputs['Z'],ma.inputs[2])
    cb=n.new('CombineXYZ'); n.ln(ma.outputs[0],cb.inputs['Z']); bn=n.new('TexNoise'); n.set(bn,Scale=1.5,Detail=6,Roughness=.7); n.ln(cb.outputs[0],bn.inputs['Vector']); cr=n.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.28; e[0].color=(.035,.028,.026,1); e[1].position=.74; e[1].color=(.52,.40,.25,1)
    for p,c in ((.40,(.20,.085,.045,1)),(.47,(.36,.24,.13,1)),(.53,(.10,.075,.060,1)),(.61,(.42,.20,.10,1))): q=e.new(p); q.color=c
    n.ln(bn.outputs['Fac'],cr.inputs[0])
    # гранит: полевой шпат, кварц, слюда
    vo=n.new('TexVoronoi'); vo.inputs['Scale'].default_value=24; n.ln(tc.outputs['Object'],vo.inputs['Vector']); sp=n.new('SeparateColor'); n.ln(vo.outputs['Color'],sp.inputs[0]); gr=n.new('ValToRGB'); gr.color_ramp.interpolation='CONSTANT'; e=gr.color_ramp.elements; e[0].color=(.085,.050,.040,1); e[1].position=.42; e[1].color=(.060,.058,.058,1)
    for p,c in ((.70,(.012,.012,.014,1)),(.84,(.135,.110,.095,1))): q=e.new(p); q.color=c
    n.ln(sp.outputs[0],gr.inputs[0])
    k=n.new('MapRange'); k.inputs['From Min'].default_value=3; k.inputs['From Max'].default_value=5.4; n.ln(ma.outputs[0],k.inputs['Value']); mx=n.new('MixRGB'); n.ln(k.outputs[0],mx.inputs[0]); n.ln(gr.outputs[0],mx.inputs[1]); n.ln(cr.outputs[0],mx.inputs[2])
    # жилы: белый кварц, внутри — золото
    w2=n.new('TexNoise'); n.set(w2,Scale=.55,Detail=5); n.ln(tc.outputs['Object'],w2.inputs['Vector']); mv=n.new('VectorMath',operation='MULTIPLY_ADD'); mv.inputs[1].default_value=(2.6,)*3; n.ln(w2.outputs['Color'],mv.inputs[0]); n.ln(tc.outputs['Object'],mv.inputs[2])
    ve=n.new('TexVoronoi',feature='DISTANCE_TO_EDGE'); ve.inputs['Scale'].default_value=.17; n.ln(mv.outputs[0],ve.inputs['Vector']); vq=n.new('MapRange'); vq.inputs['From Min'].default_value=.020; vq.inputs['From Max'].default_value=.013; n.ln(ve.outputs['Distance'],vq.inputs['Value'])
    inv=n.new('Math',operation='SUBTRACT'); inv.inputs[0].default_value=1; n.ln(k.outputs[0],inv.inputs[1]); vm=n.new('Math',operation='MULTIPLY'); n.ln(vq.outputs[0],vm.inputs[0]); n.ln(inv.outputs[0],vm.inputs[1])
    gn=n.new('TexNoise'); n.set(gn,Scale=3.4,Detail=8,Roughness=.68); n.ln(tc.outputs['Object'],gn.inputs['Vector']); gm=n.new('MapRange'); gm.inputs['From Min'].default_value=.53; gm.inputs['From Max'].default_value=.57; n.ln(gn.outputs['Fac'],gm.inputs['Value']); au=n.new('Math',operation='MULTIPLY'); n.ln(gm.outputs[0],au.inputs[0]); n.ln(vm.outputs[0],au.inputs[1])
    m2=n.new('MixRGB'); m2.inputs[2].default_value=(.60,.58,.54,1); n.ln(vm.outputs[0],m2.inputs[0]); n.ln(mx.outputs[0],m2.inputs[1]); m3=n.new('MixRGB'); m3.inputs[2].default_value=(1.0,.62,.16,1); n.ln(au.outputs[0],m3.inputs[0]); n.ln(m2.outputs[0],m3.inputs[1]); n.ln(m3.outputs[0],b.inputs['Base Color']); n.ln(au.outputs[0],b.inputs['Metallic'])
    ro=n.new('MapRange'); ro.inputs['To Min'].default_value=.62; ro.inputs['To Max'].default_value=.22; n.ln(vm.outputs[0],ro.inputs['Value']); n.ln(ro.outputs[0],b.inputs['Roughness'])
    t=n.new('TexNoise'); n.set(t,Scale=2.6,Detail=11,Roughness=.64); n.ln(tc.outputs['Object'],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=.85; bp.inputs['Distance'].default_value=.22; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
    # ультрафиолет: кальцит в жилах — оранжево-красный, виллемит — зелёный, содалит — рыжие зёрна
    un=n.new('TexNoise'); n.set(un,Scale=.32,Detail=3); n.ln(tc.outputs['Object'],un.inputs['Vector']); uc=n.new('ValToRGB'); uc.color_ramp.interpolation='EASE'; e=uc.color_ramp.elements; e[0].position=.40; e[0].color=(1,.13,.03,1); e[1].position=.60; e[1].color=(.05,1,.16,1); n.ln(un.outputs['Fac'],uc.inputs[0])
    us=n.new('MapRange'); us.inputs['From Min'].default_value=.915; us.inputs['From Max'].default_value=.96; n.ln(sp.outputs[1],us.inputs['Value']); u2=n.new('Math',operation='MULTIPLY_ADD'); n.ln(us.outputs[0],u2.inputs[0]); n.ln(inv.outputs[0],u2.inputs[1]); n.ln(vm.outputs[0],u2.inputs[2]); u3=n.new('Math',operation='MULTIPLY'); u3.inputs[1].default_value=1.5; n.ln(u2.outputs[0],u3.inputs[0]); n.ln(uc.outputs[0],b.inputs['Emission Color'])
    n.m['uvsrc']=1; return n,u3.outputs[0]
RK,RKUV=rockmat()
for sd in (-1,1): m=wall(sd); m.materials.append(RK.m); link(bpy.data.objects.new('wall',m))
MATS=[]
def gem(col,rough,trans,uv,us,bump=.10,ior=1.54):
    n=N('gem'); b=n.b; n.set(b,Base_Color=(*col,1),Roughness=rough,IOR=ior); b.inputs['Transmission Weight'].default_value=trans; tc=n.new('TexCoord'); mp=n.new('Mapping'); mp.inputs['Scale'].default_value=(3,3,.5); t=n.new('TexNoise'); n.set(t,Scale=4,Detail=8); n.ln(tc.outputs['Object'],mp.inputs[0]); n.ln(mp.outputs[0],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
    t2=n.new('TexNoise'); n.set(t2,Scale=1.7,Detail=5); n.ln(tc.outputs['Object'],t2.inputs['Vector']); r=n.new('MapRange'); r.inputs['From Min'].default_value=.4; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=rough; r.inputs['To Max'].default_value=rough+.22; n.ln(t2.outputs['Fac'],r.inputs['Value']); n.ln(r.outputs[0],b.inputs['Roughness']); b.inputs['Emission Color'].default_value=(*uv,1); b.inputs['Emission Strength'].default_value=0; MATS.append((n.m,us)); return n.m
SEL=[gem((.93,.93,.86),.04,.93,(.28,.55,1),.27),gem((.97,.88,.66),.05,.88,(.45,.62,1),.34),gem((.86,.92,.95),.02,.95,(.22,.42,1),.2)]
QZ=[gem((.95,.96,.98),.0,1,(.12,.16,.5),.05),gem((.93,.93,.92),.10,.8,(.12,.16,.5),.05)]; AM=[gem((.46,.16,.78),.0,1,(.2,.05,.5),.06),gem((.60,.34,.88),.0,1,(.2,.05,.5),.06)]
FL=[gem((.22,.55,.62),.0,.97,(.16,.22,1),2.2,.04,1.434),gem((.42,.30,.80),.0,.97,(.24,.16,1),2.2,.04,1.434)]; CA=[gem((.96,.74,.40),.04,.9,(1,.12,.05),2.0,.08,1.6),gem((.95,.88,.76),.05,.88,(1,.20,.10),1.6,.08,1.6)]
py=N('pyrite'); py.set(py.b,Base_Color=(.62,.50,.26,1),Metallic=1,Roughness=.2); PY=[py.m]
def prism(sides,sx,tip,r2=.1,chisel=False):
    vs=[];fs=[]
    for z,s in ((0,1),(.5,1),(1-tip,1),(1-tip*.3,.45),(1,.08)):
        for i in range(sides):
            a=(i+.5)/sides*math.tau; r=1+(r2 if i%2 else 0); k=s if not chisel else max(s,.0); vs.append((math.cos(a)*(s if not chisel else 1-(1-s)*.35)*sx*r,math.sin(a)*s*r,z))
    n=sides
    for k in range(4):
        for i in range(n): fs.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    fs.append(tuple(range(n))[::-1]); fs.append(tuple(4*n+i for i in range(n))); return bevel(mesh('p',vs,fs),.03)
def cube():
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1); m=bpy.data.meshes.new('c'); b.to_mesh(m); b.free(); return bevel(m,.03)
def var(m,ms): return [(lambda q:(q.materials.append(t),q)[1])(m.copy()) for t in ms]
sel=[v for s in (prism(6,.55,.07,.25,True),prism(4,.62,.05,.0,True),prism(6,.72,.09,.2,True)) for v in var(s,SEL)]; qz=[v for s in (prism(6,.95,.16,.04),prism(6,.85,.22,.08)) for v in var(s,QZ)]; am=[v for v in var(prism(6,.98,.36,.04),AM)]; fl=var(cube(),FL); ca=[v for v in var(prism(6,.95,.55,.30),CA)]; py_=var(cube(),PY)
cnt=0
def place(ms,p,q,s,free=1.55):
    global cnt
    for f in (.2,.4,.6,.8,1.):       # путь камеры свободен
        t=p+q*s[1]*f
        for k in range(-13,16):
            c=path(k/4); d=(t-c)
            if d.length<free+s[0]: return False
    o=bpy.data.objects.new('x',random.choice(ms)); o.matrix_world=Matrix.Translation(p)@q.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(random.random()*6.28,4,'Z')@Matrix.Diagonal((s[0],s[0],s[1],1)); link(o); cnt+=1; return True
def onwall(y,z,side,inset=.3):
    k=max(0,min(1,(z-3.5)/3)); p=Vector((y*.55,z*.55,side*7)); return Vector((cx(y,z)+side*(half(y,z)+.95*fbm(p*.45,5,.52)+.35*abs(noise.noise(p*1.3))+inset),y,z))
R=random.uniform
# балки селенита: из стены в стену, у остановки и ниже
for k in range(150):
    side=random.choice((-1,1)); y=-R(1.5,46)**1.0; z=random.gauss(-4.5,5.2); p=onwall(y,z,side,.5); q=Vector((-side*R(.55,1),R(-.5,.5),R(-.75,.85))).normalized(); t=R(.16,.62)*(1.25 if y<-14 else 1); place(sel,p,q,(t,t*R(9,17)),1.7)
for k in range(900):
    side=random.choice((-1,1)); y=2-R(0,1)**1.3*44; z=random.gauss(-4,7); base=onwall(y,z,side,-.12)
    if z>2.4 and R(0,1)<.8: continue
    nq=Vector((-side,0,.15)); r=random.random(); ms,a,b,n,sp=(sel,.05,.15,9,.42) if r<.22 else (qz,.05,.16,14,.36) if r<.42 else (am,.05,.15,20,.30) if r<.64 else (ca,.08,.22,9,.4) if r<.82 else (fl,.12,.36,9,.5)
    for j in range(random.randint(n//2,n)):
        q=(nq+Vector((random.gauss(0,sp),random.gauss(0,sp),random.gauss(0,sp)))).normalized(); t=R(a,b); p=base+Vector((0,random.gauss(0,.45),random.gauss(0,.45))); place(ms,p,q,(t,t if ms is fl else t*(R(3.5,7) if ms is not am else R(2,3))),1.45)
for k in range(260): side=random.choice((-1,1)); y=2-R(0,1)**1.3*40; z=R(-24,6); t=R(.05,.19); place(py_,onwall(y,z,side,-.02),Vector((R(-1,1),R(-1,1),R(-1,1))).normalized(),(t,t),1.4)
print('CRYSTALS',cnt,flush=True)
fog((26,90,90),(0,-24,-14),.0024,(.80,.86,1),.45); world((.0015,.0017,.0022),1)
def tagl(o,k): o['k']=k; return o
tagl(area((0,-24,-44),(0,-14,-10),38000,(1,.28,.05),9,30),'heat'); tagl(area((0,-52,-20),(0,-20,-6),2600,(1,.36,.10),6,12),'heat')
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'
TX,CX,CY=1.0588,-.2541,0
if ARG.get('port'): TX,CX,CY=.42,.03,-.22
cam.data.lens=18/TX; cam.data.shift_y=CY/(2*TX); cam.data.shift_x=CX/(2*TX)
L1=tagl(area((0,0,0),(0,0,-1),760,(1,.90,.78),.30),'lamp'); L2=tagl(area((0,0,0),(0,0,-1),70,(1,.86,.70),.6),'lamp'); L3=tagl(area((0,0,0),(0,0,-1),900,(.10,.06,1),.6),'uv'); L3.data.energy=420
BK=[tagl(area((side*2.6,y,z),(0,y+6,z+.6),e,(1,.74,.44),.5),'lamp') for side,y,z,e in ((1,-12,-3.5,1500),(-1,-17,-6,1900),(1,-26,-2,2600),(-1,-9,-9,700),(1,-36,-10,3200),(-1,-7.5,1.5,420),(1,-15,-14,900))]      # отсветы дальше по трещине
def aim(s):
    c=path(s); t=c+Vector((.15,-16,-4.6)); cam.location=c; cam.rotation_euler=(t-c).to_track_quat('-Z','Y').to_euler(); L1.location=c+Vector((2.0,.6,1.7)); L1.rotation_euler=(c+Vector((-.4,-12,-4.4))-L1.location).to_track_quat('-Z','Y').to_euler(); L2.location=c+Vector((-1.4,.5,-1)); L2.rotation_euler=(c+Vector((1.5,-12,-1))-L2.location).to_track_quat('-Z','Y').to_euler(); L3.location=c+Vector((1.2,.6,1)); L3.rotation_euler=(t-L3.location).to_track_quat('-Z','Y').to_euler()
def posefile():
    import json; r=[]
    for k in KEYS: aim(k); bpy.context.view_layer.update(); r.append([k]+[round(x,4) for x in cam.location]+[round(x,5) for w in cam.rotation_euler.to_matrix() for x in w])
    json.dump(r,open(os.path.join(OUT,TAG+'path.json'),'w'))
if ARG.get('path'): posefile()
cycles(bounces=14)
rb=RK.b.inputs['Emission Strength']
def light(kind):
    only(kind); on=kind=='uv'
    for m,s in MATS: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=s if on else 0
    for l in list(rb.links): RK.t.links.remove(l)
    if on: RK.ln(RKUV,rb)
    else: rb.default_value=0
for kind in ARG.get('kinds','lamp,uv,heat').split(','):
    light(kind)
    for k in KEYS: aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    bk=depthpass(.4,90,('Cube',))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
