# Граница ядра: горы мантии свисают над морем жидкого железа. Море рисует сайт; здесь оно только светит вверх
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(3); sc=reset()
def path(s): return Vector((.6*math.sin(s*.5),s*7.0,3.1-(.42*s if s>0 else .12*s)))
def ridged(p,o=6):
    a=.6;s=0;w=1
    for i in range(o): n=1-abs(noise.noise(p)); n=n*n*w; w=min(1,max(0,n*1.7)); s+=a*n; p=p*2.07+Vector((1.7,9.2,3.1)); a*=.5
    return s
MT=[(34,58,300,420,11),(-30,70,380,520,10),(12,118,520,560,11.5),(-70,120,700,900,12),(78,130,900,1100,12),(-16,30,110,150,5.5),(20,22,90,120,5),(-46,20,240,260,8)]
PK=[]
rr=random.Random(12)
for k in range(46):
    y=rr.uniform(14,185)**1.0; x=rr.choice((-1,1))*rr.uniform(9+.03*y,26+.62*y); PK.append((x,y,rr.uniform(5,11)*(1+.007*y),rr.uniform(9,17)))
PK+=[(15,34,5.5,14.5),(-13,46,6.5,15.5),(27,66,10,17),(4,120,12,15.5),(-34,88,13,17),(40,118,15,18)]
def roof(x,y):
    q=Vector((x*.030,y*.030,7)); wx=noise.noise(q),noise.noise(q+Vector((9,2,1))); X=x+5*wx[0]+1.6*noise.noise(Vector((x*.22,y*.22,2))); Y=y+5*wx[1]+1.6*noise.noise(Vector((x*.22,y*.22,8)))
    r=ridged(Vector((X*.060,Y*.060,3))); z=20+4.5*wx[0]-7*(r-.5); m=0
    for a,b,s,h in PK:
        d=math.hypot(X-a,(Y-b)*.9)/s
        if d<3: m=max(m,h*math.exp(-1.35*d**1.25)*(1.05-.12*d))
    z-=m*(.80+.42*r)+.9*fbm(Vector((x*.45,y*.45,1)),5)
    clear=6.2+.035*max(0,y); k=max(0,1-(abs(x-.02*y)/8.5)**2); lo=.35+.9*abs(noise.noise(Vector((x*.4,y*.4,5)))); z=max(z,lo-.9*max(0,y-20)/60); return max(z,clear*k) if k>0 else z
NX,NY=760,900; vs=[]
for j in range(NY+1):
    y=-26+236*(j/NY)**1.55
    w=34+.95*(y+26)
    for i in range(NX+1): x=(i/NX*2-1); x=w*(.55*x+.45*x*abs(x)); vs.append((x,y,roof(x,y)))
n=NX+1; fs=[(j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1) for j in range(NY) for i in range(NX)]; me=mesh('roof',vs,fs,True)
k=N('rock'); b=k.b; tc=k.new('TexCoord'); sx=k.new('SeparateXYZ'); k.ln(tc.outputs['Object'],sx.inputs[0]); t=k.new('TexNoise'); k.set(t,Scale=.85,Detail=12,Roughness=.66); k.ln(tc.outputs['Object'],t.inputs['Vector']); bp=k.new('Bump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.9; k.ln(t.outputs['Fac'],bp.inputs['Height']); k.ln(bp.outputs[0],b.inputs['Normal'])
cr=k.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.35; e[0].color=(.010,.008,.008,1); e[1].position=.7; e[1].color=(.055,.036,.030,1); k.ln(t.outputs['Fac'],cr.inputs[0]); k.ln(cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.58; b.inputs['Coat Weight'].default_value=.25; b.inputs['Coat Roughness'].default_value=.3
# у самого железа камень подплавлен: жилы расплава и раскалённые кромки
w1=k.new('TexNoise'); k.set(w1,Scale=.22,Detail=5); k.ln(tc.outputs['Object'],w1.inputs['Vector']); mv=k.new('VectorMath',operation='MULTIPLY_ADD'); mv.inputs[1].default_value=(7,)*3; k.ln(w1.outputs['Color'],mv.inputs[0]); k.ln(tc.outputs['Object'],mv.inputs[2]); vo=k.new('TexVoronoi',feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value=.20; k.ln(mv.outputs[0],vo.inputs['Vector']); mr=k.new('MapRange'); mr.inputs['From Max'].default_value=.045; mr.inputs['To Min'].default_value=1; mr.inputs['To Max'].default_value=0; k.ln(vo.outputs['Distance'],mr.inputs['Value']); pw=k.new('Math',operation='POWER'); pw.inputs[1].default_value=2.2; k.ln(mr.outputs[0],pw.inputs[0])
zz=k.new('MapRange'); zz.inputs['From Min'].default_value=11; zz.inputs['From Max'].default_value=1.2; k.ln(sx.outputs['Z'],zz.inputs['Value']); z2=k.new('Math',operation='POWER'); z2.inputs[1].default_value=2.0; k.ln(zz.outputs[0],z2.inputs[0]); a1=k.new('Math',operation='MULTIPLY'); k.ln(pw.outputs[0],a1.inputs[0]); k.ln(z2.outputs[0],a1.inputs[1]); a2=k.new('Math',operation='MULTIPLY'); a2.inputs[1].default_value=14; k.ln(a1.outputs[0],a2.inputs[0]); z3=k.new('Math',operation='POWER'); z3.inputs[1].default_value=3.2; k.ln(z2.outputs[0],z3.inputs[0]); a3=k.new('Math',operation='MULTIPLY_ADD'); a3.inputs[1].default_value=2.2; k.ln(z3.outputs[0],a3.inputs[0]); k.ln(a2.outputs[0],a3.inputs[2]); b.inputs['Emission Color'].default_value=(1,.22,.035,1); k.ln(a3.outputs[0],b.inputs['Emission Strength'])
me.materials.append(k.m); link(bpy.data.objects.new('roof',me))
# море как светильник (камере не видно)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,90,0)); s=bpy.context.object; s.name='sea'; s.scale=(420,420,1); q=N('sea'); q.t.nodes.remove(q.b); tc=q.new('TexCoord'); mp=q.new('Mapping'); mp.inputs['Scale'].default_value=(420,420,1); nz=q.new('TexNoise'); q.set(nz,Scale=.10,Detail=4,Distortion=1.2); q.ln(tc.outputs['Object'],mp.inputs[0]); q.ln(mp.outputs[0],nz.inputs['Vector']); r=q.new('MapRange'); r.inputs['From Min'].default_value=.50; r.inputs['From Max'].default_value=.70; r.inputs['To Min'].default_value=.02; r.inputs['To Max'].default_value=3.4; q.ln(nz.outputs['Fac'],r.inputs['Value']); em=q.new('Emission'); em.inputs['Color'].default_value=(1,.40,.10,1); q.ln(r.outputs[0],em.inputs['Strength']); q.ln(em.outputs[0],q.out.inputs['Surface']); s.data.materials.append(q.m); s.visible_camera=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); ab=nt.nodes.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; nt.links.new(sp.outputs['Z'],ab.inputs[0]); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].color=(1,.60,.20,1); e[1].position=.30; e[1].color=(.05,.010,.004,1); x=e.new(.035); x.color=(.95,.36,.06,1); x=e.new(.12); x.color=(.36,.075,.012,1); nt.links.new(ab.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=2.4
area((26,190,9),(0,40,8),90000,(1,.55,.20),70,16); area((-60,120,2),(-10,50,12),42000,(1,.40,.10),50,6); area((44,60,1.5),(20,40,14),15000,(1,.42,.12),22,5); area((-14,12,1.2),(-8,30,18),5200,(1,.38,.10),14,5); area((10,26,1.2),(6,44,18),6000,(1,.46,.15),12,5)
fog((460,330,40),(0,110,16),.0021,(1,.46,.18),.5)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,.04
if ARG.get('port'): TX,CX,CY=.42,.10,-.38
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
def aim(s): c=path(s); cam.location=c; d=Vector((.10+.05*s,1,.075)); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
if ARG.get('path'):
    import json; r=[]
    for k in KEYS: aim(k); bpy.context.view_layer.update(); r.append([k]+[round(x,4) for x in cam.location]+[round(x,5) for v in cam.rotation_euler.to_matrix() for x in v])
    json.dump(r,open(os.path.join(OUT,TAG+'path.json'),'w'))
cycles(bounces=6)
if ARG.get('env'):
    cam.data.type='PANO'; cam.data.panorama_type='EQUIRECTANGULAR'; cam.location=(0,6,.8); cam.rotation_euler=(math.pi/2,0,0); cam.data.shift_x=cam.data.shift_y=0; shootL(TAG+'env'); sys.exit()
for k in KEYS: aim(k); shootL(f'{TAG}heat{k:g}')
if ARG.get('depth'):
    bk=depthpass(.4,400,('Cube','sea'))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
