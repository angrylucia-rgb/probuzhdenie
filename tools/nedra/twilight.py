# «Пояс вечных сумерек» — четвёртый объёмный мир Изнанки. Замысел и композиция — мир twilight, сделанный другим ИИ (Aweking/iznanka/tools/bake_twilight_belt.py): планета, повёрнутая к красному карлику одной стороной; звезда всегда на горизонте,
# слева тёмные скалы, справа лёд, между ними — чёрный океан. Здесь снимается только берег (с прозрачным небом); небо, звезду, воду и сияние ведёт браузер (VOLFS4)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np, jupgrid as G
random.seed(4); sc=reset(); ss=G.ss
# сетка вокруг глаза: чем ближе, тем мельче
NA,NR=int(ARG.get('na',3000)),int(ARG.get('nr',1000)); az=np.linspace(-np.pi,np.pi,NA,endpoint=False); r=np.geomspace(9,1500,NR); A,RR=np.meshgrid(az,r,indexing='ij'); X=(np.sin(A)*RR).astype(np.float32); Y=(np.cos(A)*RR).astype(np.float32)
def rid(X,Y,cell,seed,o=7,g=.52,p=2.0):       # гребни: каждая следующая мелкая складка сильнее там, где уже гребень
    s=0.; a=1.; t=0.; w=1.
    for k in range(o): n=(1-np.abs(G.noise2(X,Y,cell/2.07**k,seed+k*3)))**p; s=s+a*n*w; w=np.clip(n*1.6,0,1); t+=a; a*=g
    return s/t
wx=X+16*G.fbm2(X,Y,70,3,4); wy=Y+16*G.fbm2(X,Y,70,7,4)
sh=np.abs(X)-(10+.10*np.abs(Y)+.00006*Y*Y+11*G.fbm2(X,Y,55,13,5)); s=ss(0,130,sh)
# слева — базальт: уступы, столбы, осыпи
b=rid(wx,wy,150,21,6); m=70*b*(.35+.65*s)*ss(-2,40,sh)*(1.15+.6*G.fbm2(X,Y,260,33,3)); st=7+3*G.fbm2(X,Y,190,49,2); q=m/st+.75*G.fbm2(X,Y,30,41,5); f=q-np.floor(q); ter=(np.floor(q)+ss(.55,.95,f))*st; col=G.fbm2(X,Y,5.5,45,3); hl=.70*m+.30*ter+2.2*col*ss(3,14,m)+7.5*(rid(wx,wy,31,51,6)-.3)*ss(2,16,m)+1.4*rid(X,Y,7,57,4)
# справа — лёд: острые торосы и ребристый ледник
i1=rid(wx*1.1,wy*.8,120,61,7,.55,2.6); i2=rid(wx,wy,26,71,5,.55,3.0); hr=(96*i1**1.35*(.25+.75*s)+15*i2*(.3+.7*ss(2,40,sh)))*ss(-1,26,sh)*(1.1+.5*G.fbm2(X,Y,300,83,3))
H=np.where(X<0,hl,hr)*ss(1500,700,RR)-1.2*(1-ss(-3,5,sh))-.35; H=np.where(sh<-3,-3,H); Z=(H-RR*RR/(2*60000)).astype(np.float32)
co=np.stack([X,Y,Z],-1).reshape(-1,3); ii=np.arange(NA)[:,None]*NR+np.arange(NR-1)[None,:]; jj=((np.arange(NA)[:,None]+1)%NA)*NR+np.arange(NR-1)[None,:]; F=np.stack([ii,ii+1,jj+1,jj],-1).reshape(-1,4); zz=co[:,2]; F=F[zz[F].max(1)>-1.4]
me=bpy.data.meshes.new('land'); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4)); me.polygons.foreach_set('loop_total',np.full(len(F),4)); me.update(); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); at=me.attributes.new('ice','FLOAT','POINT'); at.data.foreach_set('value',ss(-3,3,X).astype(np.float32).ravel()); o=bpy.data.objects.new('land',me); link(o); print('LAND',len(F),flush=True)
def mat(ice):
    n=N('ice' if ice else 'rock'); g=n.new('NewGeometry'); sp=n.new('SeparateXYZ'); n.ln(g.outputs['Normal'],sp.inputs[0]); t=n.new('TexNoise'); n.set(t,Scale=.35 if ice else .5,Detail=12,Roughness=.68); n.ln(g.outputs['Position'],t.inputs['Vector']); bp=n.new('Bump'); bp.inputs['Strength'].default_value=.45 if ice else .7; bp.inputs['Distance'].default_value=.6; n.ln(t.outputs['Fac'],bp.inputs['Height']); n.ln(bp.outputs['Normal'],n.b.inputs['Normal'])
    c=n.new('ValToRGB'); e=c.color_ramp.elements; e[0].position=.35; e[1].position=.95; m=n.new('Math',operation='MULTIPLY_ADD'); m.inputs[1].default_value=.75; n.ln(sp.outputs['Z'],m.inputs[0]); n.ln(t.outputs['Fac'],m.inputs[2]); d=n.new('Math',operation='MULTIPLY'); d.inputs[1].default_value=.75; n.ln(m.outputs[0],d.inputs[0]); n.ln(d.outputs[0],c.inputs[0])
    if ice: e[0].color=(.10,.27,.42,1); e[1].color=(.80,.88,.93,1); n.set(n.b,Roughness=.38,IOR=1.31); n.b.inputs['Subsurface Weight'].default_value=.45; n.b.inputs['Subsurface Radius'].default_value=(.6,2.2,4.0); n.b.inputs['Subsurface Scale'].default_value=1.4
    else: e[0].color=(.022,.018,.017,1); e[1].color=(.095,.066,.052,1); n.set(n.b,Roughness=.72)
    n.ln(c.outputs[0],n.b.inputs['Base Color']); return n.m
me.materials.append(mat(False)); me.materials.append(mat(True)); cx=X.reshape(-1)[F].mean(1); me.polygons.foreach_set('material_index',(cx>0).astype(np.int32)); me.update()
# вода — чёрное зеркало: в кадр не попадает, но отражает свет на берег
bpy.ops.mesh.primitive_plane_add(size=6000,location=(0,0,-.05)); w=bpy.context.object; wm=N('w'); wm.set(wm.b,Base_Color=(.004,.006,.010,1),Roughness=.12,IOR=1.33); w.data.materials.append(wm.m); w.is_holdout=True
# свет: звезда у горизонта (азимут 0, высота 3,5°, видимый поперечник 14° ○), небо — заря впереди, густая синева позади
SE=math.radians(3.5); SD=Vector((0,math.cos(SE),math.sin(SE))); l=bpy.data.lights.new('sun','SUN'); l.energy=float(ARG.get('sun',7)); l.color=(1,.40,.17); l.angle=math.radians(14); so=bpy.data.objects.new('sun',l); so.rotation_euler=(SD+Vector((0,0,.05))).to_track_quat('Z','Y').to_euler(); link(so)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; nt=wd.node_tree; bg=nt.nodes['Background']; nn=lambda k:nt.nodes.new('ShaderNode'+k); L=nt.links.new; tc=nn('TexCoord'); dt=nn('VectorMath'); dt.operation='DOT_PRODUCT'; dt.inputs[1].default_value=SD; L(tc.outputs['Generated'],dt.inputs[0]); mr=nn('MapRange'); mr.inputs['From Min'].default_value=-1; L(dt.outputs['Value'],mr.inputs['Value']); cr=nn('ValToRGB'); e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.022,.050,.105,1); e[1].position=1; e[1].color=(1.5,.50,.20,1)
for p,c in ((.45,(.040,.060,.115)),(.72,(.12,.075,.10)),(.88,(.42,.17,.11))): x=e.new(p); x.color=(*c,1)
L(mr.outputs[0],cr.inputs[0]); L(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(ARG.get('sky',1.0))
cam=camera(18); cam.data.type='PANO'; cam.data.panorama_type='EQUIRECTANGULAR'; cam.rotation_euler=(math.pi/2,0,0); cam.location=(0,0,2.4); sc.render.film_transparent=True
cycles(bounces=8); sc.cycles.sample_clamp_indirect=6
shootL(TAG+'land',alpha=True)
b_=depthpass(8,1600); sc.render.image_settings.color_mode='RGB'; shoot(TAG+'depth'); b_()
