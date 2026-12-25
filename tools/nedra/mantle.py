# Верхняя мантия: лес оливина. Камера летит по −Z вдоль пустого хода; s — место на пути (0 — остановка)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(11); sc=reset()
def prism(sides,sx,tip,r2=.16):
    vs=[];fs=[]
    for z,s in ((0,1),(.4,1),(1-tip,1),(1-tip*.30,.42),(1,.10)):
        for i in range(sides):
            a=(i+.5)/sides*math.tau; r=1+(r2 if i%2 else 0); vs.append((math.cos(a)*s*sx*r,math.sin(a)*s*r,z))
    n=sides
    for k in range(4):
        for i in range(n): fs.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    fs.append(tuple(range(n))[::-1]); fs.append(tuple(4*n+i for i in range(n))); return bevel(mesh('p',vs,fs),.035)
def garnet():      # ромбододекаэдр
    b=bmesh.new(); 
    for v in [(x,y,z) for x in(-1,1) for y in(-1,1) for z in(-1,1)]+[(2,0,0),(-2,0,0),(0,2,0),(0,-2,0),(0,0,2),(0,0,-2)]: b.verts.new(Vector(v)*.5)
    bmesh.ops.convex_hull(b,input=b.verts); bmesh.ops.dissolve_limit(b,angle_limit=.02,verts=b.verts,edges=b.edges); m=bpy.data.meshes.new('g'); b.to_mesh(m); b.free(); return bevel(m,.05)
def gem(col,rough,trans,bump=.12,em=None):
    n=N('gem'); b=n.b; n.set(b,Base_Color=(*col,1),Roughness=rough,IOR=1.68); b.inputs['Transmission Weight'].default_value=trans
    tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=4,Detail=8); bp=n.new('Bump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; mp=n.new('Mapping'); mp.inputs['Scale'].default_value=(3.2,3.2,.35); n.ln(tc.outputs['Object'],mp.inputs[0]); n.ln(mp.outputs[0],t.inputs['Vector']); n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
    # мутные зоны и включения внутри камня
    t2=n.new('TexNoise'); n.set(t2,Scale=2.2,Detail=5); r=n.new('MapRange'); r.inputs['From Min'].default_value=.45; r.inputs['From Max'].default_value=.72; r.inputs['To Min'].default_value=rough; r.inputs['To Max'].default_value=rough+.13; n.ln(tc.outputs['Object'],t2.inputs['Vector']); n.ln(t2.outputs['Fac'],r.inputs['Value']); n.ln(r.outputs[0],b.inputs['Roughness'])
    if em: b.inputs['Emission Color'].default_value=(*em[0],1); b.inputs['Emission Strength'].default_value=em[1]
    return n.m
OL=[gem((.46,.84,.10),.0,1,.05),gem((.60,.90,.22),.0,1,.04),gem((.34,.72,.07),.03,.97,.06),gem((.20,.42,.05),.12,.75,.2)]
PX=[gem((.03,.50,.16),.01,.97,.06),gem((.20,.11,.04),.16,.6,.2)]      # изумрудный диопсид и бурый энстатит
GA=[gem((.70,.03,.05),.03,.93,.06),gem((.55,.02,.10),.06,.90,.06)]
def var(m,mats): return [ (lambda q:(q.materials.append(t),q)[1])(m.copy()) for t in mats ]
SH=[prism(6,.70,.13),prism(8,.80,.10),prism(6,.62,.20)]; ol=[v for s in SH for v in var(s,OL)]; px=[v for s in (prism(8,.95,.05,.05),prism(4,.8,.10)) for v in var(s,PX)]; ga=var(garnet(),GA)
Z0,Z1=20,-74
def ctr(z): t=max(0,6-z); k=min(1,t/16); return Vector((1.5*math.sin(t*.085)*k,1.1*math.sin(t*.062+.8)*k,0))
def rad(a,z): return 6.3+2.6*noise.noise(Vector((math.cos(a)*1.1,math.sin(a)*1.1,z*.09)))+1.1*noise.noise(Vector((math.cos(a)*3,math.sin(a)*3,z*.3+9)))
NA,NZ=300,420; vs=[];fs=[]
for j in range(NZ+1):
    z=Z0+(Z1-Z0)*j/NZ
    for i in range(NA):
        a=i/NA*math.tau; d=Vector((math.cos(a),math.sin(a),0)); r=rad(a,z)+.55*fbm(Vector((d.x*5,d.y*5,z*.8)),5,.55); o=ctr(z); vs.append((o.x+d.x*r,o.y+d.y*r,z))
fs=[(j*NA+i,j*NA+(i+1)%NA,(j+1)*NA+(i+1)%NA,(j+1)*NA+i) for j in range(NZ) for i in range(NA)]
n=N('wall'); b=n.b; tc=n.new('TexCoord'); v=n.new('TexVoronoi'); v.inputs['Scale'].default_value=5.5; cr=n.new('ValToRGB'); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].color=(.030,.048,.012,1); e[1].position=.55; e[1].color=(.040,.060,.016,1)
for p,c in ((.72,(.028,.026,.014,1)),(.86,(.016,.046,.022,1)),(.94,(.050,.012,.012,1))): q=e.new(p); q.color=c
n.ln(tc.outputs['Object'],v.inputs['Vector']); sp=n.new('SeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); n.ln(sp.outputs[0],cr.inputs[0]); n.ln(cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.42; b.inputs['Coat Weight'].default_value=.35; b.inputs['Coat Roughness'].default_value=.15
t=n.new('TexNoise'); n.set(t,Scale=6,Detail=9); bp=n.new('Bump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.12; n.ln(tc.outputs['Object'],t.inputs['Vector']); n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
# расплав в швах между зёрнами: чем глубже, тем больше
vo=n.new('TexVoronoi',feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value=.50; wn=n.new('TexNoise'); n.set(wn,Scale=.9,Detail=4); ma=n.new('VectorMath',operation='MULTIPLY_ADD'); ma.inputs[1].default_value=(1.5,)*3; n.ln(tc.outputs['Object'],wn.inputs['Vector']); n.ln(wn.outputs['Color'],ma.inputs[0]); n.ln(tc.outputs['Object'],ma.inputs[2]); n.ln(ma.outputs[0],vo.inputs['Vector']); mr=n.new('MapRange'); mr.inputs['From Max'].default_value=.030; mr.inputs['To Min'].default_value=2.4; mr.inputs['To Max'].default_value=0; n.ln(vo.outputs['Distance'],mr.inputs['Value']); sx=n.new('SeparateXYZ'); n.ln(tc.outputs['Object'],sx.inputs[0]); zz=n.new('MapRange'); zz.inputs['From Min'].default_value=-10; zz.inputs['From Max'].default_value=-40; n.ln(sx.outputs['Z'],zz.inputs['Value']); mu=n.new('Math',operation='MULTIPLY'); n.ln(zz.outputs[0],mu.inputs[0]); n.ln(mr.outputs[0],mu.inputs[1]); b.inputs['Emission Color'].default_value=(1,.20,.025,1); n.ln(mu.outputs[0],b.inputs['Emission Strength'])
wm=mesh('wall',vs,fs,True); wm.materials.append(n.m); link(bpy.data.objects.new('wall',wm))
cnt=0
def put(ms,z,a,s,sp,inset=.35,clear=2.1):
    global cnt
    r=rad(a,z)+inset; o=ctr(z); d=Vector((math.cos(a),math.sin(a),0)); p=o+d*r; p.z=z; q=(-d+Vector((0,0,random.uniform(-.15,.55)))+Vector([random.gauss(0,sp) for _ in range(3)])).normalized()
    # ход камеры свободен: кристалл не дотягивается до оси
    for k in range(6):
        tip=p+q*s[1]; c=ctr(tip.z)
        dm=min((Vector((x.x,x.y,0))-Vector((ctr(x.z).x,ctr(x.z).y,0))).length for x in (p+q*s[1]*f for f in (.5,.7,.85,1)))
        if dm>clear+s[0]: break
        s=(s[0],s[1]*.72)
    ob=bpy.data.objects.new('x',random.choice(ms)); ob.matrix_world=Matrix.Translation(p)@q.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(random.random()*6.28,4,'Z')@Matrix.Diagonal((s[0],s[0],s[1],1)); link(ob); cnt+=1; ob['q']=1
def rz(): return 15-random.random()**.85*84
for k in range(21000):
    z=rz(); t=.045+.20*random.random()**1.7; put(ol if random.random()<.86 else px,z,random.random()*math.tau,(t,t*random.uniform(3,6.5)),.42,.25)
for k in range(520):
    z=rz(); a=random.random()*math.tau; big=random.random()**2.2; kind=ol if random.random()<.84 else px
    for j in range(random.randint(5,14)):
        t=.10+.40*big*random.random()+.08*random.random(); put(kind,z+random.gauss(0,.5),a+random.gauss(0,.12),(t,t*random.uniform(5,10)),.33)
for k in range(46): t=random.uniform(.34,.66); put(ol,rz(),random.random()*math.tau,(t,random.uniform(5,8.5)),.45,.4,1.9)
for k in range(620):
    z=rz(); a=random.random()*math.tau; t=random.uniform(.10,.42)*(1 if random.random()<.8 else 1.7); r=rad(a,z)-t*random.uniform(.2,1.4); o=ctr(z); ob=bpy.data.objects.new('g',random.choice(ga)); ob.matrix_world=Matrix.Translation((o.x+math.cos(a)*r,o.y+math.sin(a)*r,z))@Matrix.Rotation(random.random()*6,4,Vector((random.random(),random.random(),1)))@Matrix.Scale(t,4); link(ob)
print('CRYSTALS',cnt,flush=True)
HOT=(1,.24,.045); DEEP=(1,.52,.17)
e=ctr(Z1); area((e.x,e.y,Z1+4),(ctr(-40).x,ctr(-40).y,0),190000,DEEP,9)
bpy.ops.mesh.primitive_uv_sphere_add(radius=5.2,location=(e.x,e.y,Z1-1)); q=N('sun'); q.b.inputs['Emission Color'].default_value=(*DEEP,1); q.b.inputs['Emission Strength'].default_value=22; bpy.context.object.data.materials.append(q.m)
for z in range(-6,-70,-7):
    a=random.random()*math.tau; o=ctr(z); r=rad(a,z)*.86; area((o.x+math.cos(a)*r,o.y+math.sin(a)*r,z-1),(o.x-math.cos(a),o.y-math.sin(a),z+2.5),420*(1+(-z)*.055),HOT,1.6)
for z,a in ((-1.5,.15),(-4,-.9),(-7,.8),(-11,-.3),(-9,2.4),(-15,-1.6)):
    o=ctr(z); r=rad(a,z)*.93; area((o.x+math.cos(a)*r,o.y+math.sin(a)*r,z-1.2),(o.x+math.cos(a)*r*.4,o.y+math.sin(a)*r*.4,z+2.2),330,HOT,.9)
world((.002,.002,.002),1); fog((24,24,100),(0,0,-28),.0062,(1,.70,.44),.55)
cam=camera(17)
TX,CX,CY=1.0588,-.2541,0
if ARG.get('port'): TX,CX,CY=.42,.03,-.40
cam.data.sensor_fit='HORIZONTAL'; cam.data.lens=18/TX; cam.data.shift_y=CY/(2*TX); lamp=area((0,0,0),(0,0,-1),1500,(.90,.96,1),.35); lamp['k']='lamp'
SP=3.2
def aim(s):
    z=4.2-s*SP; c=ctr(z); t=ctr(z-15); cam.location=(c.x-.2,c.y+.15,z); cam.rotation_euler=(Vector((t.x,t.y,z-15))-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.shift_x=CX/(2*TX)
    lamp.location=(c.x+2.6,c.y+2.7,z+.6); lamp.rotation_euler=(Vector((t.x-.6,t.y-1.4,z-11))-lamp.location).to_track_quat('-Z','Y').to_euler()
if ARG.get('path'):
    import json; json.dump([[k]+[round(x,4) for x in (aim(k),cam.location)[1]]+[round(x,5) for r in cam.rotation_euler.to_matrix() for x in r] for k in KEYS],open(os.path.join(OUT,'path.json'),'w'))
XS=[o for o in sc.objects if o.get('q')]; BASE=[o.matrix_world.copy() for o in XS]
def flow(t):
    for o,m0 in zip(XS,BASE):
        p,q0,s=m0.decompose(); c=ctr(p.z); d=Vector((p.x-c.x,p.y-c.y,0)); r0=max(.01,d.length); d/=r0; tg=Vector((-d.y,d.x,0)); w=noise.noise(p*.35); k=t*2.15-.55*(.5+.5*w)-.6*min(1,max(0,(p.z+30)/45)); k=min(1,max(0,k)); k=k*k*(3-2*k)
        f=(Vector((0,0,-1))+tg*(.42+.22*w)-d*.10+Vector((noise.noise(p+Vector((9,0,0))),noise.noise(p+Vector((0,9,0))),0))*.16).normalized(); a=q0@Vector((0,0,1)); g=a.rotation_difference(f); q=Quaternion().slerp(g,k*.94)@q0
        sw=.10*t*math.sin(2.1*t+p.z*.4); v=c+Vector((d.x*math.cos(sw)-d.y*math.sin(sw),d.x*math.sin(sw)+d.y*math.cos(sw),0))*max(1.6,r0-k*(.55+2.2*s.x)); v.z=p.z; o.matrix_world=Matrix.LocRotScale(v,q,Vector((s.x*(1-.10*k),s.y*(1-.10*k),s.z*(1+.30*k))))
cycles()
mats=[(x,x.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']) for x in bpy.data.materials if x.node_tree and 'Principled BSDF' in x.node_tree.nodes and x.name in('sun',)]
wall=bpy.data.materials['wall'].node_tree; wl=[l for l in wall.links if l.to_socket.name=='Emission Strength'][0].from_socket; wi=wall.nodes['Principled BSDF'].inputs['Emission Strength']
def light(kind):
    only(kind); on=kind=='heat'
    for x,i in mats: i.default_value=22 if on else 0
    for l in list(wi.links): wall.links.remove(l)
    if on: wall.links.new(wl,wi)
    else: wi.default_value=0
if ARG.get('film'):
    a,b,n=[int(x) for x in ARG['film'].split(',')]
    wall.links.new(wl,wi) if not wi.links else None
    for o in sc.objects:
        if o.type=='LIGHT': o.hide_render=False
    import zlib
    for i in range(a,b):
        t=i/(n-1); e=t*t*(3-2*t); flow(t); aim(.55*e); lamp.data.energy=1500*(1-.35*e); shootL(f'{TAG}f{i:03d}')
    sys.exit()
if ARG.get('flow'): flow(float(ARG['flow']))
for kind in ARG.get('kinds','heat,lamp').split(','):
    light(kind)
    for k in KEYS: aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    bk=depthpass(.4,90,('Cube',))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
