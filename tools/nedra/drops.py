# «Мир капель» — второй объёмный мир Изнанки: воздух без земли, рассвет, облака кругом и внизу, дальние моря висят каплями.
# Кадр — вся сфера (панорама). Ближние моря рисует браузер: преломляет эту же панораму (185-iznanka-3vol.js)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(int(ARG.get('seed',3))); sc=reset(); R=random.uniform
SA,SE=math.radians(26),math.radians(8)            # солнце: вправо от взгляда, низко
SD=Vector((math.sin(SA)*math.cos(SE),math.cos(SA)*math.cos(SE),math.sin(SE)))
# небо: тёплая заря у солнца, сиреневое напротив, глубокая синева над головой и внизу
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; nn=lambda k:nt.nodes.new('ShaderNode'+k); L=nt.links.new
tc=nn('TexCoord'); sp=nn('SeparateXYZ'); L(tc.outputs['Generated'],sp.inputs[0]); mr=nn('MapRange'); mr.inputs['From Min'].default_value=-1; L(sp.outputs['Z'],mr.inputs['Value'])
cr=nn('ValToRGB'); e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.010,.035,.085,1); e[1].position=1; e[1].color=(.030,.095,.27,1)
for p,c in ((.30,(.030,.085,.17)),(.45,(.16,.21,.32)),(.505,(.50,.42,.44)),(.56,(.36,.40,.54)),(.68,(.13,.23,.44))): x=e.new(p); x.color=(*c,1)
L(mr.outputs[0],cr.inputs[0]); dt=nn('VectorMath'); dt.operation='DOT_PRODUCT'; dt.inputs[1].default_value=SD; L(tc.outputs['Generated'],dt.inputs[0])
last=cr.outputs[0]
for pw,c in ((5,(.42,.20,.08)),(60,(1.1,.60,.26)),(900,(5,3.4,1.9))):
    m=nn('Math'); m.operation='POWER'; m.use_clamp=False; cl=nn('Math'); cl.operation='MAXIMUM'; cl.inputs[1].default_value=0; L(dt.outputs['Value'],cl.inputs[0]); L(cl.outputs[0],m.inputs[0]); m.inputs[1].default_value=pw
    mx=nn('Mix'); mx.data_type='RGBA'; mx.blend_type='ADD'; mx.clamp_result=False; L(m.outputs[0],mx.inputs['Factor']); L(last,mx.inputs[6]); mx.inputs[7].default_value=(*c,1); last=mx.outputs[2]
L(last,bg.inputs[0]); bg.inputs[1].default_value=float(ARG.get('sky',.8))
s=bpy.data.lights.new('sun','SUN'); s.energy=float(ARG.get('sun',15)); s.color=(1,.70,.44); s.angle=math.radians(1.2); o=bpy.data.objects.new('sun',s); o.rotation_euler=SD.to_track_quat('Z','Y').to_euler(); link(o)
# облака: одна большая коробка, плотность — из шума. Внизу сплошное море облаков, на уровне глаз — башни с просветами, вверху — редкая дымка
S=float(ARG.get('cs',1)); bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-20)); v=bpy.context.object; v.scale=(1500,1500,300); n=N('cloud'); n.t.nodes.remove(n.b); pv=n.new('VolumePrincipled'); pv.inputs['Color'].default_value=(.985,.985,1,1); pv.inputs['Anisotropy'].default_value=.45
g=n.new('NewGeometry'); mp=n.new('Mapping'); mp.inputs['Scale'].default_value=(1/170/S,1/170/S,1/120/S); mp.inputs['Location'].default_value=(float(ARG.get('ox',3.1)),float(ARG.get('oy',7.4)),.3); n.ln(g.outputs['Position'],mp.inputs[0]); t=n.new('TexNoise'); n.set(t,Scale=1,Detail=12,Roughness=.60,Distortion=.35); n.ln(mp.outputs[0],t.inputs['Vector'])
sz=n.new('SeparateXYZ'); n.ln(g.outputs['Position'],sz.inputs[0]); mz=n.new('MapRange'); mz.inputs['From Min'].default_value=-170; mz.inputs['From Max'].default_value=130; n.ln(sz.outputs['Z'],mz.inputs['Value']); th=n.new('ValToRGB'); e=th.color_ramp.elements; e[0].position=0; e[0].color=(.30,)*3+(1,); e[1].position=1; e[1].color=(.90,)*3+(1,)
for p,c in ((.22,.44),(.36,.565),(.52,.575),(.70,.63),(.86,.72)): x=e.new(p); x.color=(c,c,c,1)
n.ln(mz.outputs[0],th.inputs[0]); a=n.new('Math',operation='SUBTRACT'); n.ln(t.outputs['Fac'],a.inputs[0]); n.ln(th.outputs[0],a.inputs[1]); b=n.new('Math',operation='MULTIPLY'); b.use_clamp=True; b.inputs[1].default_value=float(ARG.get('edge',34)); n.ln(a.outputs[0],b.inputs[0])
ln_=n.new('VectorMath',operation='LENGTH'); n.ln(g.outputs['Position'],ln_.inputs[0]); nr=n.new('MapRange'); nr.inputs['From Min'].default_value=95; nr.inputs['From Max'].default_value=190; n.ln(ln_.outputs['Value'],nr.inputs['Value']); c=n.new('Math',operation='MULTIPLY'); n.ln(b.outputs[0],c.inputs[0]); n.ln(nr.outputs[0],c.inputs[1])
d=n.new('Math',operation='MULTIPLY_ADD'); d.inputs[1].default_value=float(ARG.get('dens',.22)); d.inputs[2].default_value=float(ARG.get('haze',.00022)); n.ln(c.outputs[0],d.inputs[0]); n.ln(d.outputs[0],pv.inputs['Density']); n.ln(pv.outputs[0],n.out.inputs['Volume']); v.data.materials.append(n.m)
# дальние моря
wt=N('sea'); wt.set(wt.b,Base_Color=(.30,.62,.84,1),Roughness=.0,IOR=1.33); wt.b.inputs['Transmission Weight'].default_value=1
MS=[]
for k in range(8):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1); a2=R(-.10,.14); ph=Vector((R(0,9),R(0,9),R(0,9))); ax=Vector((R(-1,1),R(-1,1),R(-1,1))).normalized()
    for q in bm.verts: c0=q.co.normalized().dot(ax); q.co*=1+a2*(1.5*c0*c0-.5)+.035*noise.noise(q.co*1.3+ph)
    m=bpy.data.meshes.new('d'); bm.to_mesh(m); bm.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); m.materials.append(wt.m); MS.append(m)
cnt=0
def put(p,r):
    global cnt; o=bpy.data.objects.new('d',random.choice(MS)); o.location=p; o.scale=(r,r,r); o.rotation_euler=(R(0,6),R(0,6),R(0,6)); link(o); cnt+=1
for i in range(int(ARG.get('n',90))):
    az=R(-math.pi,math.pi); el=math.asin(max(-.7,min(.8,random.gauss(.06,.24)))); dd=R(48,300)**1.0; r=dd*R(.006,.05)*(1.4 if random.random()<.12 else 1); c=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)))*dd; put(c,r)
    if random.random()<.45:      # рядом с большой каплей — россыпь малых, вытянутая в нитку
        t0=Vector((R(-1,1),R(-1,1),R(-.5,.5))).normalized()
        for j in range(random.randint(3,14)): put(c+t0*r*(1.3+j*R(.18,.42))+Vector((R(-1,1),R(-1,1),R(-1,1)))*r*.12,r*R(.03,.20)*(1-.04*j))
print('DROPS',cnt,flush=True)
cam=camera(18); cam.data.type='PANO'; cam.data.panorama_type='EQUIRECTANGULAR'; cam.rotation_euler=(math.pi/2,0,0); cam.location=(0,0,0)
cycles(bounces=12); cy=sc.cycles; cy.transmission_bounces=8; cy.volume_bounces=int(ARG.get('vb',6)); cy.sample_clamp_indirect=6; cy.adaptive_threshold=.02
for k,x in (('volume_step_rate',1.0),('volume_max_steps',512),('volume_biased',False)):
    try: setattr(cy,k,x)
    except Exception as ex: print(k,ex)
print([p for p in dir(cy) if 'volum' in p],flush=True)
shootL(TAG+'sky')
