# Подстилка глазами муравья: своды из опавших листьев, грибы-парашютики, лес мха, капли росы. 1 единица = 3 мм.
# Слои света: heat — солнце сквозь листья, lamp — рассеянный лесной свет, uv — свечение грибов и гнилушек ночью. Запись — месяц за шесть секунд.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(17); sc=reset(); R=random.uniform; HERE=os.path.dirname(os.path.abspath(__file__))
def path(s): return Vector((.5*math.sin(s*.8),s*3.4,1.75-(.16*s if s>0 else .10*s)))
DIR=Vector((.05,1,.10)); SUN=Vector((.42,1,.62)).normalized()      # солнце впереди справа: листья светятся на просвет
def gz(x,y): return .55*fbm(Vector((x*.10,y*.10,2)),4)+.12*fbm(Vector((x*.7,y*.7,5)),4)-.35*math.exp(-((x-.5*math.sin(y/3.4*.8))/2.2)**2)
# ---- лист ----
IMG=[bpy.data.images.load(os.path.join(HERE,'tex',f'leaf{i}.png')) for i in range(3)]
for i in IMG: i.colorspace_settings.name='Non-Color'
LM=[]
def leafmat(i,col,tr,rot=.0,vein=.0):      # rot — сколько мякоти уже съедено: 0 цел, 1 — одно кружево жилок
    n=N('leaf'); t=n.t; b=n.b; uv=n.new('UVMap'); im=n.new('TexImage'); im.image=IMG[i]; im.extension='EXTEND'; n.ln(uv.outputs[0],im.inputs[0]); s=n.new('SeparateColor'); n.ln(im.outputs[0],s.inputs[0]); V,G,B=s.outputs[0],s.outputs[1],s.outputs[2]
    def m(op,a,b_=None,c=None):
        q=n.new('Math',operation=op)
        for k,v in enumerate((a,b_,c)):
            if v is None: continue
            if isinstance(v,(int,float)): q.inputs[k].default_value=v
            else: n.ln(v,q.inputs[k])
        return q.outputs[0]
    ob=n.new('ObjectInfo'); net=m('MAXIMUM',V,m('MULTIPLY',G,.55)); cr=n.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.25; e[0].color=(*[c*.42 for c in col],1); e[1].position=.75; e[1].color=(*col,1); sh=n.new('Math',operation='MULTIPLY_ADD'); sh.inputs[1].default_value=.25; sh.inputs[2].default_value=-.12; n.ln(ob.outputs['Random'],sh.inputs[0]); n.ln(m('ADD',B,sh.outputs[0]),cr.inputs[0])
    mx=n.new('MixRGB'); mx.inputs[2].default_value=(*[min(1,c*.55+.06) for c in col],1); n.ln(m('MULTIPLY',net,.8),mx.inputs[0]); n.ln(cr.outputs[0],mx.inputs[1]); n.ln(mx.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.42; b.inputs['Coat Weight'].default_value=.25; b.inputs['Coat Roughness'].default_value=.25
    bp=n.new('Bump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.10; n.ln(m('ADD',m('MULTIPLY',V,1.4),m('MULTIPLY_ADD',G,.35,m('MULTIPLY',B,.5))),bp.inputs['Height']); n.ln(bp.outputs[0],b.inputs['Normal'])
    tl=n.new('BsdfTranslucent'); tc=n.new('MixRGB'); tc.inputs[2].default_value=(*[c*c*.5 for c in tr],1); n.ln(m('MINIMUM',m('MULTIPLY_ADD',V,.95,m('MULTIPLY',G,.35)),1.),tc.inputs[0]); tb=n.new('MixRGB'); tb.inputs[1].default_value=(*[c*.62 for c in tr],1); tb.inputs[2].default_value=(*tr,1); n.ln(B,tb.inputs[0]); n.ln(tb.outputs[0],tc.inputs[1]); n.ln(tc.outputs[0],tl.inputs['Color']); n.ln(bp.outputs[0],tl.inputs['Normal'])
    ms=n.new('MixShader'); ms.inputs[0].default_value=.52; n.ln(b.outputs[0],ms.inputs[1]); n.ln(tl.outputs[0],ms.inputs[2])
    # распад: мякоть исчезает пятнами, жилки остаются
    al=n.new('Math',operation='GREATER_THAN'); th=n.new('Value',name='rot') if False else n.t.nodes.new('ShaderNodeValue'); th.name='rot'; th.outputs[0].default_value=rot; keep=m('ADD',m('MULTIPLY_ADD',V,2.2,m('MULTIPLY',G,.62)),m('MULTIPLY_ADD',B,1.0,.02)); n.ln(keep,al.inputs[0]); n.ln(m('MULTIPLY',th.outputs[0],1.55),al.inputs[1]); tp=n.new('BsdfTransparent'); m2=n.new('MixShader'); n.ln(al.outputs[0],m2.inputs[0]); n.ln(tp.outputs[0],m2.inputs[1]); n.ln(ms.outputs[0],m2.inputs[2])
    # свечение гнилушек по жилкам
    em=n.new('Emission'); em.inputs['Color'].default_value=(.10,1,.38,1); g=n.t.nodes.new('ShaderNodeMath'); g.operation='MULTIPLY'; g.name='glow'; g.inputs[1].default_value=0; nz=n.new('TexNoise'); n.set(nz,Scale=2.2,Detail=4); n.ln(uv.outputs[0],nz.inputs['Vector']); mr=n.new('MapRange'); mr.inputs['From Min'].default_value=.55; mr.inputs['From Max'].default_value=.75; n.ln(nz.outputs['Fac'],mr.inputs['Value']); n.ln(m('MULTIPLY',mr.outputs[0],m('ADD',V,m('MULTIPLY',G,.5))),g.inputs[0]); n.ln(g.outputs[0],em.inputs['Strength']); ad=n.new('AddShader'); n.ln(m2.outputs[0],ad.inputs[0]); n.ln(em.outputs[0],ad.inputs[1]); n.ln(ad.outputs[0],n.out.inputs['Surface']); LM.append((n.m,rot)); return n.m
def leafmesh(L,Wd,curl,bend,wav,seed,tip=.0,nu=150,nv=64):
    vs=[];fs=[];uv=[]; r=random.Random(seed); ph=[r.uniform(0,6) for _ in range(6)]
    for i in range(nu+1):
        u=i/nu; w=Wd*(math.sin(math.pi*min(1,u*1.0)**.80)**.85)*(1-.25*u)+.02; x=u*L; zb=bend*L*(4*u*(1-u))*.5+tip*L*u*u
        for j in range(nv+1):
            v=j/nv*2-1; a=v*curl*(.6+.6*math.sin(u*3+ph[0])); y=w*(math.sin(a)/curl if abs(curl)>.05 else v); z=w*(1-math.cos(a))/max(.05,abs(curl))*(1 if curl>0 else -1) if abs(curl)>.05 else 0
            z+=wav*w*(math.sin(u*9+ph[1]+v*2)*abs(v)**1.5+.45*math.sin(u*21+ph[2])*abs(v)**3)+.10*w*noise.noise(Vector((u*5,v*2,seed))); z-=.05*w*math.cos(min(1,abs(v)*1)*math.pi/2)**8
            vs.append((x-L/2,y,zb+z)); uv.append((u,.5+v*.5*(w/Wd*.92)))
    n=nv+1; fs=[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(nu) for j in range(nv)]; m=mesh('leaf',vs,fs,True); l=m.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',[c for f in fs for k in f for c in uv[k]]); return m
C=[((.34,.12,.035),(.95,.36,.06)),((.44,.21,.05),(1.,.60,.12)),((.22,.085,.030),(.70,.22,.045)),((.38,.08,.030),(.95,.17,.04)),((.30,.17,.07),(.85,.50,.16)),((.16,.20,.04),(.55,.75,.10))]
def leaf(p,L,Wd,rx,ry,rz,ci,ti=0,rot=0,curl=1.,bend=.2,wav=.12,seed=1,tip=0):
    m=leafmesh(L,Wd,curl,bend,wav,seed,tip); m.materials.append(leafmat(ti,*C[ci],rot=rot)); o=link(bpy.data.objects.new('leaf',m)); o.location=p; o.rotation_euler=(rx,ry,rz); return o
# главные своды: путь идёт под ними
leaf((-9.5,17,5.6),34,8.6,.62,-.10,1.15,0,0,.0,.9,.34,.10,2)
leaf((8.6,31,7.4),38,9.5,-.70,.08,1.95,1,1,.30,.8,.30,.10,3)
leaf((-3,41,13.5),40,10,.22,.12,.25,3,2,.0,1.0,.28,.12,4)
leaf((13.5,14,2.4),26,6.5,-.95,.10,1.7,4,1,.93,.7,.22,.10,5)          # кружевной скелет листа справа
leaf((-15,30,4.0),30,8,.9,.05,1.4,2,2,.55,1.0,.25,.14,6); leaf((22,40,8),40,11,-.6,-.1,1.7,0,0,.0,.8,.3,.1,7); leaf((3,62,16),50,14,.25,.1,.1,1,1,.0,.9,.25,.12,8); leaf((-24,52,11),50,13,.7,.0,1.2,5,2,.0,.9,.3,.1,9); leaf((1.5,-9,9.5),30,9,.15,.1,.4,2,0,.2,.9,.25,.12,10)
MS=[]      # листья помельче — россыпью
LENS=[]
for k in range(14): LENS.append(R(9,20)); m=leafmesh(LENS[-1],R(2.4,5),R(.5,1.5)*random.choice((-1,1)),R(-.05,.25),R(.08,.22),20+k,0,70,30); m.materials.append(leafmat(k%3,*C[k%6],rot=random.choice((0,0,0,.35,.8)))); MS.append(m)
for k in range(300):
    y=-8+R(0,1)**1.3*105; x=R(-1,1)*(9+.62*(y+10)); px=.5*math.sin(y/3.4*.8)
    ki=random.randrange(14); q=R(.7,1.4)
    if y<46 and math.hypot(x-.5*math.sin(min(y,20)/3.4*.8),max(0,abs(y-6)-9))<.52*LENS[ki]*q+1.6: continue
    o=link(bpy.data.objects.new('lf',MS[ki])); o.location=(x,y,gz(x,y)+R(.05,1.0)); o.rotation_euler=(random.gauss(0,.35),random.gauss(0,.22),R(0,6.28)); o.scale=(q,)*3
# ---- земля ----
NX,NY=620,760; vs=[]
def gh(x,y): return gz(x,y)+.10*abs(noise.noise(Vector((x*2.1,y*2.1,1))))+.05*abs(noise.noise(Vector((x*6,y*6,4))))
for j in range(NY+1):
    y=-10+130*(j/NY)**1.6; w=14+.85*(y+10)
    for i in range(NX+1): x=(i/NX*2-1); x=w*(.4*x+.6*x*abs(x)); vs.append((x,y,gh(x,y)))
q=NX+1; me=mesh('ground',vs,[(j*q+i,j*q+i+1,(j+1)*q+i+1,(j+1)*q+i) for j in range(NY) for i in range(NX)],True)
g=N('soil'); b=g.b; tc=g.new('TexCoord'); t=g.new('TexNoise'); g.set(t,Scale=3.2,Detail=12,Roughness=.7); g.ln(tc.outputs['Object'],t.inputs['Vector']); cr=g.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.32; e[0].color=(.010,.006,.004,1); e[1].position=.72; e[1].color=(.075,.040,.020,1); g.ln(t.outputs['Fac'],cr.inputs[0]); g.ln(cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7; bp=g.new('Bump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.12; g.ln(t.outputs['Fac'],bp.inputs['Height']); g.ln(bp.outputs[0],b.inputs['Normal']); me.materials.append(g.m); link(bpy.data.objects.new('ground',me))
# комочки, песчинки (кварц), семена, веточки
def blob(seed,sq=1.,d=.35):
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=3,radius=1)
    for v in b.verts: v.co*=1+d*fbm(v.co*1.3+Vector((seed,0,0)),4); v.co.z*=sq
    m=bpy.data.meshes.new('b'); b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); return m
CR=[blob(k,.8,.7) for k in range(5)]; qz=N('quartz'); qz.set(qz.b,Base_Color=(.92,.86,.76,1),Roughness=.12); qz.b.inputs['Transmission Weight'].default_value=.85; QZ=[blob(20+k,.8,.3) for k in range(3)]
for m in CR: m.materials.append(g.m)
for m in QZ: m.materials.append(qz.m)
def scat(ms,n_,a,b_,free=.6,ymax=60):
    for k in range(n_):
        y=-6+R(0,1)**1.7*ymax; x=R(-1,1)*(6+.62*(y+8)); s=a+(b_-a)*random.random()**2.6
        if abs(x-.5*math.sin(y/3.4*.8))<free+s and y<14: continue
        o=link(bpy.data.objects.new('c',random.choice(ms))); o.location=(x,y,gz(x,y)+s*.35); o.rotation_euler=(R(0,6),R(0,6),R(0,6)); o.scale=(s,s,s)
scat(CR,5200,.05,.55); scat(QZ,900,.04,.22)
tw=N('twig'); tw.set(tw.b,Roughness=.75); tc=tw.new('TexCoord'); mp=tw.new('Mapping'); mp.inputs['Scale'].default_value=(3,3,.5); t=tw.new('TexNoise'); tw.set(t,Scale=3,Detail=9); tw.ln(tc.outputs['Object'],mp.inputs[0]); tw.ln(mp.outputs[0],t.inputs['Vector']); cr=tw.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.35; e[0].color=(.030,.018,.012,1); e[1].position=.68; e[1].color=(.20,.13,.080,1); tw.ln(t.outputs['Fac'],cr.inputs[0]); tw.ln(cr.outputs[0],tw.b.inputs['Base Color']); bp=tw.new('Bump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.15; tw.ln(t.outputs['Fac'],bp.inputs['Height']); tw.ln(bp.outputs[0],tw.b.inputs['Normal'])
def tube(P,rad,mat,nr=14,name='tube'):      # гладкая трубка по точкам, без разрывов: рамка переносится вдоль линии
    vs=[];n=len(P); T=[(P[min(n-1,i+1)]-P[max(0,i-1)]).normalized() for i in range(n)]; u=T[0].orthogonal().normalized()
    for i in range(n):
        u=(u-T[i]*u.dot(T[i])).normalized(); v=T[i].cross(u); r=rad(i/(n-1)) if callable(rad) else rad
        for k in range(nr): a=k/nr*math.tau; vs.append(tuple(P[i]+u*math.cos(a)*r+v*math.sin(a)*r))
    fs=[(i*nr+k,i*nr+(k+1)%nr,(i+1)*nr+(k+1)%nr,(i+1)*nr+k) for i in range(n-1) for k in range(nr)]+[tuple(range(nr))[::-1],tuple((n-1)*nr+k for k in range(nr))]; m=mesh(name,vs,fs,True); m.materials.append(mat); return link(bpy.data.objects.new(name,m))
def twig(a,b_,r0): a,b_=Vector(a),Vector(b_); tube([a.lerp(b_,i/40)+Vector((0,0,1.1*noise.noise(Vector((i*.12,a.x,1)))))+Vector((.8*noise.noise(Vector((i*.1,3,a.y))),0,0)) for i in range(41)],lambda t:r0*(1-.35*t)*(1+.12*noise.noise(Vector((t*30,a.x,0)))),tw.m,20,'twig')
twig((-15,10,.8),(12,24.5,3.6),.85); twig((20,8,.6),(2,46,2.2),1.1); twig((-30,36,1.5),(6,52,5),1.4); twig((3.6,3.0,.1),(10,9.5,.5),.32)
# ---- мох ----
mo=N('moss'); b=mo.b; mo.set(b,Roughness=.38); tl=mo.new('BsdfTranslucent'); oi=mo.new('ObjectInfo'); tc=mo.new('TexCoord'); sp=mo.new('SeparateXYZ'); mo.ln(tc.outputs['Object'],sp.inputs[0]); mz=mo.new('MapRange'); mz.inputs['From Min'].default_value=.15; mz.inputs['From Max'].default_value=1.5; mo.ln(sp.outputs['Z'],mz.inputs['Value'])
for sk,(lo_,a_,b_) in ((b.inputs['Base Color'],((.060,.040,.012,1),(.045,.12,.012,1),(.15,.23,.022,1))),(tl.inputs['Color'],((.16,.10,.02,1),(.22,.55,.04,1),(.68,.88,.10,1)))):
    x1=mo.new('MixRGB'); x1.inputs[1].default_value=a_; x1.inputs[2].default_value=b_; mo.ln(oi.outputs['Random'],x1.inputs[0]); x2=mo.new('MixRGB'); x2.inputs[1].default_value=lo_; mo.ln(mz.outputs[0],x2.inputs[0]); mo.ln(x1.outputs[0],x2.inputs[2]); mo.ln(x2.outputs[0],sk)
ms=mo.new('MixShader'); ms.inputs[0].default_value=.55; mo.ln(b.outputs[0],ms.inputs[1]); mo.ln(tl.outputs[0],ms.inputs[2]); mo.ln(ms.outputs[0],mo.out.inputs['Surface'])
def stalk(seed,h):
    r=random.Random(seed); vs=[];fs=[]; n_=int(h*44)
    for k in range(n_):
        z=h*(k/n_)**.95; a=k*2.399; o=.35+.75*(k/n_); L=.37*(1-.45*(k/n_))*r.uniform(.8,1.15); d=Vector((math.cos(a)*math.cos(o),math.sin(a)*math.cos(o),math.sin(o))); s=Vector((-math.sin(a),math.cos(a),0)); up=d.cross(s)*-1; b0=len(vs); base=Vector((.05*math.sin(z*2+seed),.05*math.cos(z*1.6),z))
        for t,wd in ((0,.022),(.30,.044),(.66,.024),(1,.001)):
            c=base+d*L*t+up*(-.10*L*t*t*3); vs+= [tuple(c-s*wd+up*.012),tuple(c),tuple(c+s*wd+up*.012)]
        for q in range(3): fs+=[(b0+q*3,b0+q*3+1,b0+q*3+4,b0+q*3+3),(b0+q*3+1,b0+q*3+2,b0+q*3+5,b0+q*3+4)]
    return mesh('sh',vs,fs,True)
SH=[stalk(k,h) for k,h in enumerate((1.1,1.6,2.1,1.35,2.6))]
for m in SH: m.materials.append(mo.m)
for (cx,cy,rr,n_) in ((-5.6,9.5,3.0,800),(6.6,12.5,3.0,800),(4.4,5.6,1.2,140),(-9,20,4.5,1100),(9,24,4.5,900),(-3.4,4.6,.9,80),(15,30,6,900),(-18,34,7,900)):
    for k in range(n_):
        a=R(0,6.28); r=rr*math.sqrt(random.random()); x,y=cx+math.cos(a)*r,cy+math.sin(a)*r*1.2; hh=(1-(r/rr)**2)*.8
        if abs(x-.5*math.sin(y/3.4*.8))<1.15: continue
        o=link(bpy.data.objects.new('m',random.choice(SH))); o.location=(x,y,gz(x,y)+hh-.1); o.rotation_euler=(random.gauss(0,.18),random.gauss(0,.18),R(0,6.28)); q=R(.7,1.2); o.scale=(q,q,q)
# ---- грибы-парашютики (Marasmius): складчатая шляпка на чёрной блестящей ножке ----
cap=N('cap'); b=cap.b; cap.set(b,Roughness=.45); tc=cap.new('TexCoord'); nn_=cap.new('TexNoise'); cap.set(nn_,Scale=7,Detail=8,Roughness=.7); cap.ln(tc.outputs['Object'],nn_.inputs['Vector']); cr=cap.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.34; e[0].color=(.42,.095,.018,1); e[1].position=.66; e[1].color=(.86,.34,.07,1); cap.ln(nn_.outputs['Fac'],cr.inputs[0]); cap.ln(cr.outputs[0],b.inputs['Base Color'])
b.inputs['Coat Weight'].default_value=.2; tl=cap.new('BsdfTranslucent'); c2=cap.new('ValToRGB'); e=c2.color_ramp.elements; e[0].position=.32; e[0].color=(.80,.26,.05,1); e[1].position=.66; e[1].color=(1,.66,.20,1); cap.ln(nn_.outputs['Fac'],c2.inputs[0]); cap.ln(c2.outputs[0],tl.inputs['Color']); ms=cap.new('MixShader'); ms.inputs[0].default_value=.58; cap.ln(b.outputs[0],ms.inputs[1]); cap.ln(tl.outputs[0],ms.inputs[2]); cg=cap.new('Emission',name='glow'); cg.inputs['Color'].default_value=(.13,1,.36,1); cg.inputs['Strength'].default_value=0; ad=cap.new('AddShader'); cap.ln(ms.outputs[0],ad.inputs[0]); cap.ln(cg.outputs[0],ad.inputs[1]); cap.ln(ad.outputs[0],cap.out.inputs['Surface'])
stm=N('stem'); stm.set(stm.b,Base_Color=(.030,.012,.008,1),Roughness=.22); stm.b.inputs['Coat Weight'].default_value=.6; se=stm.b.inputs['Emission Strength']; stm.b.inputs['Emission Color'].default_value=(.10,.9,.33,1); se.default_value=0
def capmesh(np_,open_,seed):      # open_: 0 — бутон, 1 — раскрытый купол
    vs=[];fs=[]; nr,na=26,np_*10; r=random.Random(seed)
    for i in range(nr+1):
        t=i/nr; rad=t*(.45+.55*open_); h=(1-t**1.9)*(.95-.45*open_)
        for k in range(na): a=k/na*math.tau; p=.5+.5*math.cos(a*np_); f=.085*t**.8*(p**1.5); rr=rad*(1+.035*t*math.cos(a*np_)); vs.append((math.cos(a)*rr,math.sin(a)*rr,h+f*(.5+open_*.6)+.03*t*math.sin(a*2+seed)))
    fs=[(i*na+k,(i+1)*na+k,(i+1)*na+(k+1)%na,i*na+(k+1)%na) for i in range(nr) for k in range(na)]
    for q in range(np_):      # пластинки
        a=q/np_*math.tau+math.pi/np_; b0=len(vs); m_=12
        for i in range(m_+1): t=.10+.88*i/m_; rad=t*(.45+.55*open_); h=(1-t**1.9)*(.95-.45*open_); vs+=[(math.cos(a)*rad,math.sin(a)*rad,h),(math.cos(a)*rad,math.sin(a)*rad,h-.17*math.sin(math.pi*min(1,t*1.02))**.7*(.5+.5*open_))]
        fs+=[(b0+i*2,b0+i*2+2,b0+i*2+3,b0+i*2+1) for i in range(m_)]
    m=mesh('cap',vs,fs,True); m.materials.append(cap.m); return m
MU=[]
def mush(x,y,h,r,lean,seed,np_=15,open_=1):
    rr=random.Random(seed); b0=Vector((x,y,gz(x,y)-.1)); la=rr.uniform(0,6.28) if lean is None else lean[0]; lk=.10 if lean is None else lean[1]; MU.append((x,y,h,r,la,lk,seed,np_,open_))
def growmush(g_=1.):      # g_ — возраст: 0 — росток, 1 — взрослый
    for o in [o for o in sc.objects if o.name.startswith('mu_')]: d=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
    for x,y,h,r,la,lk,seed,np_,op in MU:
        q=min(1,max(0,g_*1.35-.35*((seed*37)%10)/10)); q=q*q*(3-2*q)
        if q<.02: continue
        hh=h*(.06+.94*q); b0=Vector((x,y,gz(x,y)-.1)); P=[b0+Vector((math.cos(la)*lk*hh*(t:=i/36)**1.7+.12*math.sin(t*5+seed),math.sin(la)*lk*hh*t**1.7+.10*math.cos(t*4+seed),hh*t)) for i in range(37)]
        o=tube(P,lambda t:(.055+.010*h/10)*(1.25-.35*t)*(.5+.5*q),stm.m,12,'mu_s'); c=link(bpy.data.objects.new('mu_c',capmesh(np_,op*min(1,max(0,(q-.35)/.6)),seed))); d=(P[-1]-P[-4]).normalized(); s=r*(.22+.78*q); c.matrix_world=Matrix.Translation(P[-1]-d*s*(.95-.45*op)*.96)@d.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Scale(s,4)
for a in ((5.4,15.5,11.5,2.6,(2.6,.12)),(7.6,18.0,14.8,3.1,(1.0,.08)),(3.4,19.5,8.2,2.0,(2.9,.18)),(9.6,14.2,8.6,2.1,(.3,.15)),(6.6,22.5,17.5,3.4,(2.2,.06)),(4.2,12.2,4.6,1.15,(3.4,.2)),(8.4,11.6,5.6,1.4,(5.6,.18)),(-6.5,24,9.5,2.2,(.6,.12)),(-8.5,26,12.5,2.6,(1.9,.08)),(-5,27.5,7,1.7,(.2,.15)),(1.0,34,10,2.4,(1.2,.1)),(-1.2,37,13,2.8,(2.,.08)),(14,33,15,3.2,(2.8,.08)),(17,37,11,2.6,(.5,.1)),(-14,44,16,3.6,(.9,.06)),(8,48,18,4,(2.4,.06))): mush(*a,len(MU)+1,13+len(MU)%5,1 if len(MU)%4 else .72)
growmush(1)
# ---- гифы: белые нити по земле и листьям ----
hy=N('hyph'); hy.set(hy.b,Base_Color=(.93,.90,.82,1),Roughness=.5); hy.b.inputs['Subsurface Weight'].default_value=.3; hy.b.inputs['Emission Color'].default_value=(.12,1,.38,1)
def hyph(p,a,L,r0,dep):
    P=[]; n_=max(8,int(L*11))
    for i in range(n_+1): P.append(Vector((p.x,p.y,max(gh(p.x+dx,p.y+dy) for dx in (-.05,0,.05) for dy in (-.05,0,.05))+.035+.10*abs(noise.noise(Vector((p.x*1.2,p.y*1.2,9))))))); a+=random.gauss(0,.13); p=p+Vector((math.cos(a),math.sin(a),0))*L/n_
    tube(P,lambda t:r0*(1-.45*t)*min(1,(1.0001-t)*9)**.5,hy.m,8,'hy')
    if dep<3:
        for k in range(random.randint(2,4)): j=random.randint(2,n_-1); hyph(P[j].copy(),a+random.choice((-1,1))*R(.4,1.1),L*R(.45,.75),r0*.7,dep+1)
for x,y in ((-2.4,5.5),(2.6,8),(-3.5,12),(3.2,16),(-1.8,20),(5.5,27)): 
    for k in range(4): hyph(Vector((x,y,0)),R(0,6.28),R(4,8),.026,0)
# ---- ногохвостки ----
cl=N('coll'); tc=cl.new('TexCoord'); w_=cl.new('TexNoise'); cl.set(w_,Scale=5.5,Detail=5,Distortion=1.2); cl.ln(tc.outputs['Object'],w_.inputs['Vector']); cr=cl.new('ValToRGB'); e=cr.color_ramp.elements; e[0].position=.42; e[0].color=(.16,.045,.018,1); e[1].position=.54; e[1].color=(.88,.55,.17,1); cl.ln(w_.outputs['Fac'],cr.inputs[0]); cl.ln(cr.outputs[0],cl.b.inputs['Base Color']); cl.b.inputs['Roughness'].default_value=.28; cl.b.inputs['Subsurface Weight'].default_value=.35; cl.b.inputs['Subsurface Radius'].default_value=(.12,.05,.02); cl.b.inputs['Coat Weight'].default_value=.5
lg=N('leg'); lg.set(lg.b,Base_Color=(.62,.34,.12,1),Roughness=.35); ey=N('eye'); ey.set(ey.b,Base_Color=(.008,.006,.008,1),Roughness=.08)
def coll(p,yaw,s):
    P_=Vector(p); Q=Matrix.Translation(P_)@Matrix.Rotation(yaw,4,'Z')@Matrix.Scale(s,4)
    def ball(c,rx,ry,rz,mt,tilt=0):
        b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=48,v_segments=32,radius=1)
        for v in b.verts: v.co*=1+.035*noise.noise(v.co*2.2)
        m=bpy.data.meshes.new('co'); b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); m.materials.append(mt); o=link(bpy.data.objects.new('co',m)); o.matrix_world=Q@Matrix.Translation(c)@Matrix.Rotation(tilt,4,'Y')@Matrix.Diagonal((rx,ry,rz,1))
    ball((-.10,0,.52),.40,.33,.34,cl.m,-.25); ball((-.44,0,.42),.15,.13,.12,cl.m); ball((.40,0,.46),.185,.19,.215,cl.m,.35)
    for sd in (-1,1):
        ball((.46,sd*.135,.60),.055,.045,.06,ey.m)
        J=[(.50,sd*.09,.60),(.66,sd*.20,.80),(.86,sd*.30,.90),(1.06,sd*.36,.78),(1.20,sd*.40,.58)]; pts=[Q@Vector(q) for q in J]; C_=[]
        for i in range(33):
            t=i/32*3.999; k=int(t); f=t-k; g_=lambda j:pts[max(0,min(4,j))]; a,b_,c,d=g_(k-1),g_(k),g_(k+1),g_(k+2); C_.append(.5*((2*b_)+(c-a)*f+(2*a-5*b_+4*c-d)*f*f+(3*b_-a-3*c+d)*f**3))
        tube(C_,lambda t:s*(.026-.014*t)*(1+.18*math.cos(t*math.tau*7)),lg.m,10,'an')
        for x0,x1 in ((.20,.46),(.04,.02),(-.14,-.42)):
            J=[(x0,sd*.16,.36),(x0*.6+x1*.4,sd*.34,.42),(x1*.8+x0*.2,sd*.44,.20),(x1,sd*.52,0)]; pts=[Q@Vector(q) for q in J]; tube([pts[0]*(1-t)**3+3*pts[1]*t*(1-t)**2+3*pts[2]*t*t*(1-t)+pts[3]*t**3 for t in [i/16 for i in range(17)]],lambda t:s*(.032-.018*t),lg.m,10,'lg')
for x,y,yw,s_ in ((2.55,7.6,2.5,.78),(-.55,11.2,-.9,.62),(3.3,14.6,3.6,.7)): coll((x,y,gz(x,y)+.07),yw,s_)
# ---- капли росы ----
wa=N('water'); wa.set(wa.b,Base_Color=(1,1,1,1),Roughness=0,IOR=1.333); wa.b.inputs['Transmission Weight'].default_value=1
b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=48,v_segments=28,radius=1); dm=bpy.data.meshes.new('drop'); b.to_mesh(dm); b.free(); dm.polygons.foreach_set('use_smooth',[True]*len(dm.polygons)); dm.materials.append(wa.m)
def drop(p,s,sq=.9): o=link(bpy.data.objects.new('drop',dm)); o.location=p; o.scale=(s,s,s*sq)
for x,y,s in ((2.7,5.6,.62),(3.5,6.7,.34),(-2.3,7.4,.50),(1.9,9.2,.26),(-3.0,9.6,.30),(4.9,9.0,.40),(-1.7,12.5,.42),(2.6,13.4,.5)): drop((x,y,gz(x,y)+s*.80),s)
dg=bpy.context.evaluated_depsgraph_get(); dg.update(); LV=[o for o in sc.objects if o.name.startswith('leaf')]
for k in range(1400):      # на листьях сверху
    o=random.choice(LV); m=o.data; v=m.vertices[random.randrange(len(m.vertices))]; w=o.matrix_world@v.co; nn=(o.matrix_world.to_3x3()@v.normal).normalized(); nn=nn if nn.z>0 else -nn
    if nn.z<.35: continue
    s=.05+.30*random.random()**3.2; drop(w+nn*s*.62,s,.82)
for k in range(420):      # на кончиках мха
    cx,cy,rr=random.choice(((-5.2,8.5,3.2),(6.6,12.5,3.0),(4.2,5.2,1.3),(-9,20,4.5),(9,24,4.5))); a=R(0,6.28); r=rr*math.sqrt(random.random()); x,y=cx+math.cos(a)*r,cy+math.sin(a)*r*1.2
    if abs(x-.5*math.sin(y/3.4*.8))<1.3: continue
    drop((x,y,gz(x,y)+(1-(r/rr)**2)*.8+R(1.0,2.0)),.05+.12*random.random()**2)
print('CRYST',len(sc.objects),flush=True)
# ---- свет ----
def tagl(o,k): o['k']=k; o.visible_camera=False; o.visible_glossy=False; o.visible_transmission=False; return o
sl=bpy.data.lights.new('sun','SUN'); sl.energy=float(ARG.get('sun',14)); sl.angle=.03; sl.color=(1,.86,.62); so=link(bpy.data.objects.new('sun',sl)); so.rotation_euler=(-SUN).to_track_quat('-Z','Y').to_euler(); so['k']='heat'
# полог леса: солнце приходит пятнами
gob=mesh('gobo',[(-90,-90,0),(90,-90,0),(90,90,0),(-90,90,0)],[(0,1,2,3)]); go=link(bpy.data.objects.new('gobo',gob)); go.location=SUN*150+Vector((0,20,0)); go.rotation_euler=SUN.to_track_quat('Z','Y').to_euler(); go.visible_camera=False; go.visible_diffuse=False; go.visible_glossy=False; go.visible_transmission=False; gm=N('gobo'); gm.t.nodes.remove(gm.b); tc=gm.new('TexCoord'); t=gm.new('TexNoise'); gm.set(t,Scale=.115,Detail=5,Roughness=.6); gm.ln(tc.outputs['Object'],t.inputs['Vector']); mr=gm.new('MapRange'); mr.inputs['From Min'].default_value=.44; mr.inputs['From Max'].default_value=.52; gm.ln(t.outputs['Fac'],mr.inputs['Value']); d=gm.new('BsdfDiffuse'); d.inputs['Color'].default_value=(0,0,0,1); tp=gm.new('BsdfTransparent'); mx=gm.new('MixShader'); gm.ln(mr.outputs[0],mx.inputs[0]); gm.ln(d.outputs[0],mx.inputs[1]); gm.ln(tp.outputs[0],mx.inputs[2]); gm.ln(mx.outputs[0],gm.out.inputs['Surface']); gob.materials.append(gm.m)
tagl(area((3,26,8),(3,10,2),260,(1,.80,.50),5),'heat'); tagl(area((-10,-4,16),(0,14,0),900,(.62,.86,.70),16),'lamp'); tagl(area((12,60,26),(2,16,3),5200,(.70,.95,.62),26),'lamp')
# дальний лес: зелёное боке
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; tc=nt.nodes.new('ShaderNodeTexCoord'); n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=5; n1.inputs['Detail'].default_value=3; nt.links.new(tc.outputs['Generated'],n1.inputs['Vector']); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.36; e[0].color=(.006,.022,.006,1); e[1].position=.78; e[1].color=(.62,.85,.28,1); x=e.new(.56); x.color=(.050,.135,.022,1); nt.links.new(n1.outputs['Fac'],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); WB=bg.inputs[1]
bk_=N('bokeh'); bk_.t.nodes.remove(bk_.b); oi=bk_.new('ObjectInfo'); cr=bk_.new('ValToRGB'); e=cr.color_ramp.elements; e[0].color=(.28,.62,.10,1); e[1].color=(1,.80,.34,1); x=e.new(.6); x.color=(.62,.86,.22,1); bk_.ln(oi.outputs['Random'],cr.inputs[0]); em=bk_.new('Emission'); BK=em.inputs['Strength']; bk_.ln(cr.outputs[0],em.inputs['Color']); tp=bk_.new('BsdfTransparent'); mx=bk_.new('MixShader'); tc=bk_.new('TexCoord'); gl=bk_.new('VectorMath',operation='LENGTH'); bk_.ln(tc.outputs['Object'],gl.inputs[0]); mr=bk_.new('MapRange'); mr.inputs['From Min'].default_value=1; mr.inputs['From Max'].default_value=.55; mr.inputs['To Max'].default_value=.22; mr.interpolation_type='SMOOTHSTEP'; bk_.ln(gl.outputs['Value'],mr.inputs['Value']); bk_.ln(mr.outputs[0],mx.inputs[0]); bk_.ln(tp.outputs[0],mx.inputs[1]); bk_.ln(em.outputs[0],mx.inputs[2]); bk_.ln(mx.outputs[0],bk_.out.inputs['Surface'])
b=bmesh.new(); bmesh.ops.create_circle(b,cap_ends=True,segments=48,radius=1); bm_=bpy.data.meshes.new('bk'); b.to_mesh(bm_); b.free(); bm_.materials.append(bk_.m)
for k in range(230): o=link(bpy.data.objects.new('bokeh',bm_)); o.location=(random.gauss(8,70),R(118,128),22+abs(random.gauss(0,34))); o.rotation_euler=(math.pi/2,0,0); q=R(1.6,5.2); o.scale=(q,q,q); o.visible_diffuse=False; o.visible_glossy=False; o.visible_shadow=False
FG=fog((190,170,60),(0,52,26),float(ARG.get('fog',.0022)),(.86,.95,.78),.55)
cam=camera(17); cam.data.sensor_fit='HORIZONTAL'; TX,CX,CY=1.0588,-.2541,.10
if ARG.get('port'): TX,CX,CY=.42,.14,-.24
cam.data.lens=18/TX; cam.data.shift_x=CX/(2*TX); cam.data.shift_y=CY/(2*TX)
def aim(s): cam.location=path(s); cam.rotation_euler=DIR.to_track_quat('-Z','Y').to_euler()
def light(kind):
    only(kind); WB.default_value=dict(heat=.0,lamp=.9,uv=.0)[kind]; BK.default_value=dict(heat=2.6,lamp=0,uv=0)[kind]; on=kind=='uv'; cg.inputs['Strength'].default_value=1.1 if on else 0; se.default_value=.16 if on else 0; hy.b.inputs['Emission Strength'].default_value=.55 if on else 0
    for m,_ in LM: m.node_tree.nodes['glow'].inputs[1].default_value=.9 if on else 0
cycles(bounces=8)
if ARG.get('film'):
    a,b_,n_=[int(x) for x in ARG['film'].split(',')]
    for i in range(a,b_):
        t=i/(n_-1); e=t*t*(3-2*t); growmush(.04+.96*min(1,t*1.25))
        for m,r0 in LM: m.node_tree.nodes['rot'].outputs[0].default_value=r0+(max(r0,.93)-r0)*max(0,(e-.15)/.85)
        for o in sc.objects:
            if o.type=='LIGHT': o.hide_render=False
        WB.default_value=.9; BK.default_value=2.6; a_=.25*math.sin(t*math.tau*3); so.rotation_euler=(-(SUN+Vector((a_,0,.1*math.cos(t*math.tau*3))))).to_track_quat('-Z','Y').to_euler(); aim(.18*e); shootL(f'{TAG}f{i:03d}')
    sys.exit()
for kind in ARG.get('kinds','heat,lamp,uv').split(','):
    light(kind)
    for k in KEYS:
        if kind=='uv' and k!=0: continue
        aim(k); shootL(f'{TAG}{kind}{k:g}')
if ARG.get('depth'):
    light('lamp'); bk=depthpass(.4,130,tuple(o.name for o in sc.objects if o.name.startswith(("bokeh","gobo","Cube"))))
    for k in KEYS: aim(k); shoot(f'{TAG}depth{k:g}')
    bk()
