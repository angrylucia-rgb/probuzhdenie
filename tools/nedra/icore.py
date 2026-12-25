# Внутреннее ядро: зимний лес из железа. Дендриты растут навстречу расплаву, свет — от самой белизны камня. В глубине — поляна у центра Земли.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(8); sc=reset(); R=random.uniform
def path(s): return Vector((.45*math.sin(s*.7),s*3.2,3.0+.12*math.sin(s*.9)))
DIR=Vector((.03,1,.045))
def hx(vs,fs,p,q,r0,r1,sq=1.,up=None):      # шестигранный стержень; sq — сплюснутость
    d=(q-p).normalized(); u=d.cross(up if up and abs(d.dot(up))<.95 else (Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0)))).normalized(); v=d.cross(u); b=len(vs)
    for c,r in ((p,r0),(q,r1)):
        for i in range(6): a=(i+.5)/6*math.tau; vs.append(tuple(c+u*math.cos(a)*r+v*math.sin(a)*r*sq))
    tip=len(vs); vs.append(tuple(q+d*r1*1.8))
    for i in range(6): fs.append((b+i,b+(i+1)%6,b+6+(i+1)%6,b+6+i)); fs.append((b+6+i,b+6+(i+1)%6,tip))
def tree(rr,levels,spread,dens):      # высота 1; ветви — в шести плоскостях, частые и правильные, как у дендрита металла
    vs=[];fs=[]; up=Vector((0,0,1)); hx(vs,fs,Vector((0,0,-.05)),Vector((0,0,.55)),.017,.013); hx(vs,fs,Vector((0,0,.55)),Vector((0,0,.965)),.013,.004); z=.055; tw=rr.uniform(0,1)
    while z<.95:
        env=min(1,.35+z/.16)*(1-z)**.78; L=spread*env*(1+.10*math.sin(z*23+tw*6))
        for k in range(6):
            a=k*math.pi/3; d=Vector((math.cos(a),math.sin(a),.42)).normalized(); l=L*rr.uniform(.90,1.06); p=Vector((0,0,z)); hx(vs,fs,p,p+d*l,.0075*(1-z*.55),.0022,.55)
            if levels>1:
                side=d.cross(up).normalized(); sp=.0165/dens; n_=int(l/sp)
                for j in range(1,n_):
                    t=j/n_; m=l*.40*(1-t)**.85*min(1,t/.16)*rr.uniform(.88,1.05)
                    if m<.010: continue
                    c=p+d*l*t
                    for sg in (-1,1): e=(d*.5+side*sg*.866).normalized(); hx(vs,fs,c,c+e*m,.0036,.0012,.45)
        z+=.034+.012*z
    return mesh('t',vs,fs)
n=N('iron'); b=n.b; n.set(b,Base_Color=(.80,.76,.70,1),Roughness=.26,Metallic=1); tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=9,Detail=6); n.ln(tc.outputs['Object'],t.inputs['Vector']); r=n.new('MapRange'); r.inputs['To Min'].default_value=.14; r.inputs['To Max'].default_value=.44; n.ln(t.outputs['Fac'],r.inputs['Value']); n.ln(r.outputs[0],b.inputs['Roughness']); gx=n.new('ObjectInfo'); mr=n.new('MixRGB'); mr.inputs[1].default_value=(.90,.87,.82,1); mr.inputs[2].default_value=(.78,.84,.93,1); n.ln(gx.outputs['Random'],mr.inputs[0]); n.ln(mr.outputs[0],b.inputs['Base Color']); b.inputs['Emission Color'].default_value=(1,.84,.62,1); b.inputs['Emission Strength'].default_value=.014; IRON=n.m
TR=[tree(random.Random(k),2,s,d) for k,(s,d) in enumerate(((.34,1.),(.28,1.1),(.42,.9),(.24,1.2),(.36,1.)))]; FAR=[tree(random.Random(20+k),1,s,1) for k,s in enumerate((.32,.26,.4))]
for m in TR+FAR: m.materials.append(IRON)
print('CRYST',len(TR[0].polygons),flush=True)
def gz(x,y): return .9*fbm(Vector((x*.06,y*.06,3)),4)+.10*fbm(Vector((x*.5,y*.5,7)),4)-.4
CLR=Vector((2.0,30))      # поляна в конце пути
def pathx(y): return .45*math.sin(y/3.2*.7)
cnt=0
def ok(x,y,r):
    if abs(x-pathx(y))<1.5+r*.55 and -16<y<34: return False
    return (Vector((x,y))-CLR).length>5.0+r*.3
def put(ms,x,y,h):
    global cnt; o=bpy.data.objects.new('x',random.choice(ms)); o.location=(x,y,gz(x,y)-.05*h); o.rotation_euler=(random.gauss(0,.035),random.gauss(0,.035),R(0,6.28)); o.scale=(h*R(.85,1.15),)*2+(h,); link(o); cnt+=1
P=[]
for k in range(9000):
    y=-16+R(0,1)**1.4*190; x=R(-1,1)*(14+.78*(y+16)); h=(3.5+13*random.random()**1.7)*(1+.004*y); r=h*.26
    if not ok(x,y,r): continue
    if any((x-a)**2+(y-b_)**2<(.62*(r+q))**2 for a,b_,q in P): continue
    P.append((x,y,r)); put(TR if y<46 else FAR,x,y,h)
for k in range(5200):      # подлесок: молодые кристаллы
    y=-14+R(0,1)**1.25*90; x=R(-1,1)*(9+.7*(y+14)); h=.25+1.5*random.random()**2.5
    if abs(x-pathx(y))<.45+h*.3 and y<34: continue
    put(TR if h>.9 else FAR,x,y,h)
# земля: сросшиеся шестигранные торцы, припорошённые железным инеем
NX,NY=700,800; vs=[]
for j in range(NY+1):
    y=-20+230*(j/NY)**1.7; w=22+.85*(y+20)
    for i in range(NX+1): x=(i/NX*2-1); x=w*(.35*x+.65*x*abs(x)); vs.append((x,y,gz(x,y)))
q=NX+1; fs=[(j*q+i,j*q+i+1,(j+1)*q+i+1,(j+1)*q+i) for j in range(NY) for i in range(NX)]; me=mesh('ground',vs,fs,True)
g=N('gr'); b=g.b; g.set(b,Metallic=1,Roughness=.42,Base_Color=(.78,.76,.74,1)); tc=g.new('TexCoord'); v=g.new('TexVoronoi'); v.inputs['Scale'].default_value=2.6; g.ln(tc.outputs['Object'],v.inputs['Vector']); v2=g.new('TexVoronoi'); v2.inputs['Scale'].default_value=17; g.ln(tc.outputs['Object'],v2.inputs['Vector']); sp=g.new('SeparateColor'); g.ln(v.outputs['Color'],sp.inputs[0]); s2=g.new('SeparateColor'); g.ln(v2.outputs['Color'],s2.inputs[0]); ad=g.new('Math',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=.35; g.ln(s2.outputs[0],ad.inputs[0]); g.ln(sp.outputs[0],ad.inputs[2]); bp=g.new('Bump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.12; g.ln(ad.outputs[0],bp.inputs['Height']); g.ln(bp.outputs[0],b.inputs['Normal']); r=g.new('MapRange'); r.inputs['To Min'].default_value=.22; r.inputs['To Max'].default_value=.62; g.ln(s2.outputs[1],r.inputs['Value']); g.ln(r.outputs[0],b.inputs['Roughness']); b.inputs['Emission Color'].default_value=(1,.78,.5,1); b.inputs['Emission Strength'].default_value=.012; me.materials.append(g.m); link(bpy.data.objects.new('ground',me))
print('CRYSTALS',cnt,flush=True)
def lamp(p,t,e,c,s,sy=None): o=area(p,t,e,c,s,sy); o.visible_camera=False; return o
# белое сердце: свет низко за лесом, холодное небо — жидкое железо над головой
SUN=Vector((9,120,10)); bpy.ops.mesh.primitive_uv_sphere_add(radius=13,location=SUN); q=N('sun'); q.b.inputs['Base Color'].default_value=(0,0,0,1); q.b.inputs['Emission Color'].default_value=(1,.90,.72,1); q.b.inputs['Emission Strength'].default_value=float(ARG.get('sun',7)); bpy.context.object.data.materials.append(q.m)
lamp((9,104,16),(0,10,2),float(ARG.get('key',150000)),(1,.87,.66),20,14); lamp((-30,40,34),(4,20,0),26000,(.55,.72,1),22); lamp((14,44,3),(-2,8,5),5200,(1,.74,.42),7,3)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(1,.78,.50,1); e[1].position=.70; e[1].color=(.016,.026,.055,1); x=e.new(.13); x.color=(.40,.38,.40,1); x=e.new(.32); x.color=(.075,.105,.17,1); nt.links.new(sp.outputs['Z'],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(ARG.get('sky',.34))
fog((360,300,60),(0,110,22),float(ARG.get('fog',.0048)),(.84,.92,1),.62)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,.06
if ARG.get('port'): TX,CX,CY=.42,.08,-.30
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
def aim(s): cam.location=path(s); cam.rotation_euler=DIR.to_track_quat('-Z','Y').to_euler()
cycles(bounces=5)
for k in KEYS: aim(k); shootL(f'{TAG}heat{k:g}')
if ARG.get('depth'):
    bk=depthpass(.4,200,('Cube','Sphere'))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
