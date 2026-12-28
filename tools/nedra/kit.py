# общий набор для сцен «Погружение к ядру»: OPTIX, путь камеры, глубина, запись кадров
import bpy, math, random, sys, time, os, bmesh
from mathutils import Vector, Matrix, Quaternion, noise
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
ARG=dict(a.split('=',1) for a in A if '=' in a)
W=int(ARG.get('w',960)); H=int(ARG.get('h',540)); SPP=int(ARG.get('spp',64)); OUT=ARG.get('out','.'); KEYS=[float(x) for x in ARG.get('keys','0').split(',')]; TAG=ARG.get('tag','')
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(name,vs,fs,smooth=False):
    m=bpy.data.meshes.new(name); m.from_pydata(vs,[],fs); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    return m
def bevel(m,off=.045):
    b=bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b,faces=b.faces); bmesh.ops.bevel(b,geom=b.edges[:],offset=off,segments=1,affect='EDGES',clamp_overlap=True); b.to_mesh(m); b.free(); return m
def fbm(p,o=5,g=.5):
    a=1;s=0
    for i in range(o): s+=a*noise.noise(p); p=p*2.03+Vector((3.1,1.7,9.2)); a*=g
    return s
class N:      # короткая запись узлов
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes.get('Principled BSDF'); s.out=s.t.nodes.get('Material Output')
    def new(s,k,**kw):
        n=s.t.nodes.new('ShaderNode'+k)
        for a,v in kw.items(): setattr(n,a,v)
        return n
    def set(s,n,**kw):
        for a,v in kw.items(): n.inputs[a.replace('_',' ')].default_value=v
        return n
    def ln(s,a,b): s.t.links.new(a,b)
def area(loc,to,e,col,sx,sy=None,group=None):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy or sx; l.energy=e; l.color=col; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); link(o)
    if group: o.lightgroup=group
    return o
def fog(size,loc,dens,col,an=.3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); v=bpy.context.object; v.scale=size; n=N('fog'); n.t.nodes.remove(n.b); q=n.new('VolumeScatter'); q.inputs['Density'].default_value=dens; q.inputs['Color'].default_value=(*col,1); q.inputs['Anisotropy'].default_value=an; n.ln(q.outputs[0],n.out.inputs['Volume']); v.data.materials.append(n.m); return v
def world(col,s):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=s
def camera(lens=20):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_end=2000; o=link(bpy.data.objects.new('c',c)); bpy.context.scene.camera=o; return o
def cycles(spp=SPP,view='AgX',look='AgX - Medium High Contrast',exp=0,bounces=12,groups=()):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles
    p=bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type='OPTIX'; p.get_devices(); g=[d for d in p.devices if d.type=='OPTIX']
        for d in p.devices: d.use=d.type=='OPTIX'
        cy.device='GPU' if g else 'CPU'
    except Exception as e: print('CPU',e); cy.device='CPU'
    cy.samples=spp; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.015; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'
    try: cy.denoising_use_gpu=True
    except: pass
    cy.max_bounces=bounces; cy.transmission_bounces=bounces; cy.glossy_bounces=6; cy.diffuse_bounces=4; cy.volume_bounces=1; cy.caustics_refractive=False; cy.caustics_reflective=False; cy.sample_clamp_indirect=8
    sc.render.use_persistent_data=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform=view
    if look: sc.view_settings.look=look
    sc.view_settings.exposure=exp; sc.render.image_settings.file_format='PNG'; print('DEVICE',cy.device,flush=True)
# глубина: отдельный быстрый проход тем же видом, без стекла и дымки: материал пишет расстояние до камеры (логарифм)
def depthpass(near,far,skip=()):
    sc=bpy.context.scene; n=N('depth'); n.t.nodes.remove(n.b); c=n.new('CameraData'); l=n.new('Math',operation='LOGARITHM'); l.inputs[1].default_value=math.e; n.ln(c.outputs['View Distance'],l.inputs[0]); r=n.new('MapRange'); r.inputs['From Min'].default_value=math.log(near); r.inputs['From Max'].default_value=math.log(far); n.ln(l.outputs[0],r.inputs['Value']); e=n.new('Emission'); n.ln(r.outputs[0],e.inputs['Color']); n.ln(e.outputs[0],n.out.inputs['Surface'])
    vl=sc.view_layers[0]; hid=[o for o in sc.objects if o.type=='LIGHT' or o.name in skip]
    for o in hid: o.hide_render=True
    vl.material_override=n.m; cy=sc.cycles; old=(cy.samples,cy.use_denoising,sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure,sc.render.resolution_x,sc.render.resolution_y,cy.pixel_filter_type)
    cy.samples=1; cy.use_adaptive_sampling=False; cy.use_denoising=False; cy.pixel_filter_type='BOX'; cy.filter_width=.01; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.render.image_settings.color_depth='16'; sc.render.resolution_x=W//2; sc.render.resolution_y=H//2; sw=sc.world.node_tree.nodes['Background'].inputs[1]; ws=sw.default_value; sw.default_value=0
    def back():
        vl.material_override=None
        for o in hid: o.hide_render=False
        cy.samples,cy.use_denoising,sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure,sc.render.resolution_x,sc.render.resolution_y,cy.pixel_filter_type=old; cy.use_adaptive_sampling=True; cy.filter_width=1.5; sc.render.image_settings.color_depth='8'; sw.default_value=ws
    return back
def shoot(name):
    sc=bpy.context.scene; sc.render.filepath=os.path.join(OUT,name+'.png'); t=time.time(); bpy.ops.render.render(write_still=True); print('SHOT',name,round(time.time()-t,1),flush=True)

# линейный свет → 8 бит: e = sqrt(x/(1+x)); на сайте x = e²/(1−e²)
import numpy as np
def shootL(name,mul=1.0,alpha=False):
    sc=bpy.context.scene; r=sc.render; r.image_settings.color_mode='RGBA' if alpha else 'RGB'; old=(r.image_settings.file_format,r.image_settings.color_depth); r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'
    f=os.path.join(OUT,name+'_t.exr'); r.filepath=f; t=time.time(); bpy.ops.render.render(write_still=True); t=time.time()-t
    im=bpy.data.images.load(f); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); a=a.reshape(h,w,4); a[...,:3]=np.maximum(a[...,:3],0)*mul
    if alpha: a[...,:3]/=np.maximum(a[...,3:],1e-3)
    x=a[...,:3]; e=np.sqrt(x/(1+x)); e=np.clip(e+(np.random.rand(h,w,1)-.5)/255*.9,0,1); o=np.ones((h,w,4),np.float32); o[...,:3]=e
    if alpha: o[...,3]=np.clip(a[...,3],0,1)
    g=bpy.data.images.new('e',w,h,alpha=alpha); g.colorspace_settings.name='Non-Color'; g.pixels.foreach_set(o.ravel()); g.filepath_raw=os.path.join(OUT,name+'.png'); g.file_format='PNG'; g.save(); bpy.data.images.remove(g); os.remove(f)
    r.image_settings.file_format,r.image_settings.color_depth=old; q=x.max(2); print('SHOT',name,round(t,1),'p50 %.3f p90 %.3f p99 %.2f max %.1f'%(np.percentile(q,50),np.percentile(q,90),np.percentile(q,99),q.max()),flush=True)
def only(kind):
    for o in bpy.context.scene.objects:
        if o.type=='LIGHT': o.hide_render=(o.get('k','heat')!=kind)
