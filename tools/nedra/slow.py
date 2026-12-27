# «Медленный свет» — первый объёмный мир Изнанки: лес прозрачных кристаллов на тёмной воде.
# Слои: amb — мир в покое; lit — то, что проявляет волна; depth, normal — по ним браузер ведёт фронт света.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(int(ARG.get('seed',5))); sc=reset(); R=random.uniform
def crystal(rr,k=6,ratio=7.):      # высота 1, растёт вверх; грани разной ширины, вершина скошена — как у кварца
    r0=1/ratio/2; vs=[]; fs=[]; an=[(i+rr.uniform(-.16,.16))/k*math.tau for i in range(k)]; rd=[r0*rr.uniform(.86,1.12) for i in range(k)]; tip=Vector((rr.uniform(-.35,.35)*r0,rr.uniform(-.35,.35)*r0,1)); zt=1-r0*rr.uniform(1.7,2.7)
    for z,s in ((-.25,1.04),(.0,1.03),(.45,1.0)):
        for a,q in zip(an,rd): vs.append((math.cos(a)*q*s,math.sin(a)*q*s,z))
    for a,q in zip(an,rd): vs.append((math.cos(a)*q*.97,math.sin(a)*q*.97,zt+rr.uniform(-.75,.75)*r0))
    vs.append(tuple(tip)); n=len(vs)-1
    for l in range(3):
        for i in range(k): j=(i+1)%k; fs.append((l*k+i,l*k+j,l*k+k+j,l*k+k+i))
    for i in range(k): fs.append((3*k+i,3*k+(i+1)%k,n))
    fs.append(tuple(reversed(range(k)))); return bevel(mesh('c',vs,fs),r0*.05)
MS=[crystal(random.Random(k),6,(5.2,6.5,8.,9.5,7.,5.8,11.,6.)[k%8]) for k in range(16)]
# стекло: чистое в вершине, с дымкой и трещинами у корня; оттенок свой у каждого
def glass(name,tr,rough):
    n=N(name); b=n.b; n.set(b,Roughness=rough,IOR=1.46); b.inputs['Transmission Weight'].default_value=tr
    oi=n.new('ObjectInfo'); cr=n.new('ValToRGB'); e=cr.color_ramp.elements; e[0].color=(.36,.80,.94,1); e[1].color=(.98,.62,.76,1); e[1].position=1
    for p,c in ((.32,(.62,.90,.98,1)),(.55,(.90,.95,1,1)),(.78,(1,.80,.50,1))): x=e.new(p); x.color=c
    n.ln(oi.outputs['Random'],cr.inputs[0]); tc=n.new('TexCoord'); sp=n.new('SeparateXYZ'); n.ln(tc.outputs['Object'],sp.inputs[0])
    t=n.new('TexNoise'); n.set(t,Scale=4.5,Detail=5,Roughness=.5); mp=n.new('Mapping'); mp.inputs['Scale'].default_value=(9,9,2.2); n.ln(tc.outputs['Object'],mp.inputs[0]); n.ln(mp.outputs[0],t.inputs['Vector'])
    # молочность: у корня и пятнами
    m=n.new('MapRange'); m.inputs['From Min'].default_value=.62; m.inputs['From Max'].default_value=-.05; n.ln(sp.outputs['Z'],m.inputs['Value']); q=n.new('MapRange'); q.inputs['From Min'].default_value=.45; q.inputs['From Max'].default_value=.95; n.ln(t.outputs['Fac'],q.inputs['Value']); a=n.new('Math',operation='MULTIPLY_ADD'); a.inputs[1].default_value=.26; n.ln(q.outputs[0],a.inputs[0]); mm=n.new('Math',operation='MULTIPLY'); mm.inputs[1].default_value=.42; n.ln(m.outputs[0],mm.inputs[0]); n.ln(mm.outputs[0],a.inputs[2])
    inv=n.new('Math',operation='SUBTRACT'); inv.inputs[0].default_value=tr; inv.use_clamp=True; n.ln(a.outputs[0],inv.inputs[1]); n.ln(inv.outputs[0],b.inputs['Transmission Weight']); n.ln(oi.outputs['Color'],b.inputs['Base Color'])
    rr=n.new('MapRange'); rr.inputs['To Min'].default_value=rough*.4; rr.inputs['To Max'].default_value=rough*3.2; n.ln(t.outputs['Fac'],rr.inputs['Value']); n.ln(rr.outputs[0],b.inputs['Roughness'])
    bp=n.new('Bump'); bp.inputs['Strength'].default_value=.05; bp.inputs['Distance'].default_value=.02; w=n.new('TexWave'); n.set(w,Scale=9,Distortion=9,Detail=4); w.bands_direction='Z'; n.ln(tc.outputs['Object'],w.inputs['Vector']); n.ln(w.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal']); return n.m
G=glass('quartz',.97,.028)
for m in MS: m.materials.append(G)
# у каждой друзы своя гамма: стекло и свет внутри — одного тона, иначе тёплый свет в голубом стекле зеленеет
TN=(((1,.78,.46),(1,.56,.25)),((.52,.88,1),(.30,.78,1)),((.98,.58,.74),(1,.40,.56)),((.90,.95,1),(.62,.86,1)),((1,.88,.66),(1,.72,.44)))
HUE=[3]
cnt=0
def put(p,h,d,tilt,fat=1.):
    global cnt; o=bpy.data.objects.new('x',random.choice(MS)); o.location=p; c=TN[HUE[0] if random.random()<.72 else random.randrange(5)][0]; o.color=(*c,1); q=Vector((math.sin(tilt)*math.cos(d),math.sin(tilt)*math.sin(d),math.cos(tilt))).to_track_quat('Z','Y'); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Quaternion((0,0,1),R(0,6.28)); o.scale=(h*fat*R(.85,1.2),h*fat*R(.85,1.2),h); link(o); cnt+=1
LT={}
def druse(x,y,h,n,sp=.55,lean=None,hue=None):
    HUE[0]=random.randrange(5) if hue is None else hue; LT[(x,y)]=HUE[0]
    put((x,y,-.1),h,R(0,6.28) if lean is None else lean[0],R(0,.16) if lean is None else lean[1],R(.9,1.25))
    for i in range(n):
        a=R(0,6.28); q=R(.12,1)**.8; put((x+math.cos(a)*h*.10*(1+q),y+math.sin(a)*h*.10*(1+q),-.15),h*R(.16,.72)*(1.15-.6*q),a,q*sp+R(-.05,.1),R(.8,1.3))
    for i in range(n*2): a=R(0,6.28); q=R(.15,.5)*h; put((x+math.cos(a)*q,y+math.sin(a)*q,-.05),h*R(.03,.11),a,R(.1,.8),R(1,1.8))
HOLE=(math.radians(-24.5),math.radians(9.3))      # здесь висит кротовая нора: небо над водой должно быть свободно
def lim(x,y,h):
    az=math.atan2(x,y); d=math.hypot(x,y); k=max(0,1-abs(az-HOLE[0])/.32)
    if k<=0: return h
    top=max(.5,1.7+d*math.tan(math.radians(1.6))); return min(h,top*random.random()**1.6*1.15+.12) if random.random()<.55 or d>40 else 0
def path(y): return .6*math.sin(y*.16)+.018*y
# крупные — руками: ворота кадра
druse(8.6,13.5,13.5,11,.50,(2.7,.20),0); druse(-9.4,5.6,3.3,9,.62,(2.9,.30),1); druse(-6.3,9.2,1.5,8,.7,(.2,.42),2); druse(6.4,4.6,2.2,8,.8,(3.4,.5),2); druse(4.6,7.4,3.0,9,.7,None,1); druse(14.5,24,19,12,.45,(3.0,.12),2); druse(-21,33,15,9,.5,(.2,.10)); druse(3.0,26,6.4,9,.6,None,4); druse(-3.1,10.5,.95,8,.8); druse(2.0,4.3,.62,7,.9); druse(-2.5,5.2,.5,7,.9)
P=[(8.6,13.5,3),(-9.4,5.6,1.8),(4.6,7.4,1.6),(14.5,24,4),(-21,33,4),(3,26,2.4)]
full=ARG.get('pano')
for k in range(5200 if full else 2600):
    if full: a=R(-math.pi,math.pi); d=6+150*R(0,1)**1.5; x=math.sin(a)*d; y=math.cos(a)*d
    else: y=5+150*R(0,1)**1.5; x=R(-1,1)*(5+y*1.15)
    h=lim(x,y,(.7+13*random.random()**3.0)*(1+.008*y)); r=h*.30
    if h<=0: continue
    if abs(x-path(y))<1.3+.02*y+r: continue
    if math.hypot(x,y)<4 or any((x-a)**2+(y-b)**2<(1.0*(r+q))**2 for a,b,q in P): continue
    P.append((x,y,r)); druse(x,y,h,random.randint(5,11) if math.hypot(x,y)<60 else 3,R(.5,.85))
print('CRYSTALS',cnt,flush=True)
# вода: почти зеркало, у ног — редкая рябь
bpy.ops.mesh.primitive_plane_add(size=900,location=(0,0,0)); wt=bpy.context.object; wt.name='water'; n=N('water'); b=n.b; n.set(b,Base_Color=(.004,.008,.012,1),Roughness=.025,IOR=1.33); b.inputs['Specular IOR Level'].default_value=.9; tc=n.new('TexCoord'); t=n.new('TexNoise'); n.set(t,Scale=1.1,Detail=3); mp=n.new('Mapping'); mp.inputs['Scale'].default_value=(1,.35,1); n.ln(tc.outputs['Object'],mp.inputs[0]); n.ln(mp.outputs[0],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=.045; bp.inputs['Distance'].default_value=.10; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal']); wt.data.materials.append(n.m)
def lamp(p,to,e,c,s,k,sy=None): o=area(p,to,e,c,s,sy); o.visible_camera=False; o.visible_transmission=False; o.visible_glossy=False; o.visible_volume_scatter=False; o['k']=k; return o
def pt(p,e,c,r,k): l=bpy.data.lights.new('p','POINT'); l.energy=e; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=p; o.visible_camera=False; o.visible_transmission=False; o.visible_glossy=False; o.visible_volume_scatter=False; o['k']=k; link(o)
# покой: холодный отсвет у горизонта и слабое небо
lamp((-60,110,70),(0,24,0),40000,(.36,.56,1),70,'amb')
# волна: свет, прошедший лес насквозь, — низкие тёплые огни внутри рощ и мягкий верх
big=[(8.6,13.5,13.5),(-9.4,5.6,3.3),(4.6,7.4,3.0),(14.5,24,19),(-21,33,15),(3,26,6.4)]+[(x,y,q/.30) for x,y,q in P[6:] if q/.30>2.6 and math.hypot(x,y)<130]
for i,(x,y,h) in enumerate(sorted(big,key=lambda v:-v[2]/math.hypot(v[0],v[1]))[:260]):
    d=math.hypot(x,y); a=math.atan2(-x,-y)+R(-.9,.9); q=h*.16; pt((x+math.sin(a)*q,y+math.cos(a)*q,.10*h+.15),float(ARG.get('in',1))*17*h**1.75,TN[LT.get((x,y),i%5)][1],.05*h,'lit')
lamp((-7,-6,9),(4,18,2),900*float(ARG.get('top',1)),(.80,.90,1),9,'lit')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.11,.27,.42,1); e[1].position=.8; e[1].color=(.004,.006,.018,1); x=e.new(.07); x.color=(.075,.18,.33,1); x=e.new(.20); x.color=(.014,.032,.085,1); nt.links.new(sp.outputs['Z'],cr.inputs[0]); dt=nt.nodes.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; dt.inputs[1].default_value=(-.10,.994,.035); nt.links.new(tc.outputs['Generated'],dt.inputs[0]); pw=nt.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.use_clamp=True; pw.inputs[1].default_value=26; nt.links.new(dt.outputs['Value'],pw.inputs[0]); mx=nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type='ADD'; mx.inputs[0].default_value=1; ml=nt.nodes.new('ShaderNodeMixRGB'); ml.blend_type='MULTIPLY'; ml.inputs[0].default_value=1; ml.inputs[1].default_value=(.30,.62,.95,1); nt.links.new(pw.outputs[0],ml.inputs[2]); nt.links.new(cr.outputs[0],mx.inputs[1]); nt.links.new(ml.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(ARG.get('sky',.55))
SKY=bg.inputs[1]; S0=SKY.default_value
fg=fog((420,420,46),(0,120,22.9),float(ARG.get('fog',.0036)),(.72,.86,1),.45)
cam=camera(18)
if full: cam.data.type='PANO'; cam.data.panorama_type='EQUIRECTANGULAR'
cam.data.sensor_fit='HORIZONTAL'; t=math.tan(.5)*W/H; cam.data.sensor_width=36; cam.data.lens=18/t; cam.location=(0,0,1.7); cam.rotation_euler=(math.pi/2,0,0) if full else Vector((0,1,.085)).to_track_quat('-Z','Y').to_euler()
cycles(bounces=9); sc.cycles.transmission_bounces=9
if full and ARG.get('crop'): sc.render.use_border=True; sc.render.use_crop_to_border=True; sc.render.border_min_x=0; sc.render.border_max_x=1; sc.render.border_min_y=.5-25/96; sc.render.border_max_y=.5+25/96   # полоса ±46,875° от горизонта: выше и ниже — гладкая тьма
only('amb'); shootL(TAG+'amb'); SKY.default_value=S0*.25; only('lit'); shootL(TAG+'lit')
if ARG.get('depth'):
    bk=depthpass(1,300,('Cube',)); sc.render.resolution_x=int(ARG.get('dw',W//2)); sc.render.resolution_y=sc.render.resolution_x*H//W; shoot(TAG+'depth'); bk()
