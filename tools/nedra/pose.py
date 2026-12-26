# позы камеры в опорных точках (та же формула, что aim() в mantle.py) → 179-nedra-meta.js
import math,json,numpy as np
SP=3.2
def ctr(z): t=max(0,6-z); k=min(1,t/16); return np.array([1.5*math.sin(t*.085)*k,1.1*math.sin(t*.062+.8)*k,0.])
def aim(s):
    z=4.2-s*SP; c=ctr(z); t=ctr(z-15); p=np.array([c[0]-.2,c[1]+.15,z]); d=np.array([t[0],t[1],z-15])-p; d/=np.linalg.norm(d); Z=-d; X=np.cross([0,0,1],Z); X/=np.linalg.norm(X); Y=np.cross(Z,X); return p,np.stack([X,Y,Z],1)
def look(p,d):
    d=np.array(d,float); d/=np.linalg.norm(d); Z=-d; X=np.cross([0,0,1],Z); X/=np.linalg.norm(X); return np.array(p,float),np.stack([X,np.cross(Z,X),Z],1)
def crust(s): return look((.35*math.sin(s*.7),-s*1.15,-s*3.0),(.15,-16,-4.6))
def core(s): return look((.6*math.sin(s*.5),s*7.0,3.1-(.42*s if s>0 else .12*s)),(.10+.05*s,1,.075))
def zone(s): return look((.5*math.sin(s*.6),-s*2.0,-s*2.7),(0,-16,-5.2))
def icore(s): return look((.45*math.sin(s*.7),s*3.2,3.0+.12*math.sin(s*.9)),(.03,1,.045))
def lower(s): return look((.5*math.sin(s*.8),1.15*s,5.0-(2.1 if s<0 else 1.38)*s),(0,1,(-.13 if s<0 else -.02)*min(1,abs(s))))
def litter(s): return look((.5*math.sin(s*.8),s*3.4,1.75-(.16*s if s>0 else .10*s)),(.05,1,.10))
def roots(s): return look((.7*math.sin(s*.7),s*3.0,.8*math.cos(s*.6)-.8-.35*s),(.04,1,-.06))
def bact(s): return look((.55*math.sin(s*.7),s*3.0,3.1+.35*math.cos(s*.6)-(.22*s if s>0 else .10*s)),(.04,1,-.055))
O={}
for n,f,K in (('mantle',aim,[-2,-1,0,1,2,3]),('crust',crust,[-2,-1.5,-1,-.5,0,.5,1,1.5,2,3]),('zone',zone,[-2,-1,0,1,2,3]),('lower',lower,[-2,-1,0,1,2,3]),('icore',icore,[-2,-1,0,1,2,3]),('core',core,[-2,-1,0,1,2]),('litter',litter,[-2,-1,0,1,2,3]),('roots',roots,[-2,-1,0,1,2,3]),('bact',bact,[-2,-1,0,1,2,3])): O[n]={'keys':K,'pose':[[k]+[round(float(x),4) for x in f(k)[0]]+[round(float(x),5) for x in f(k)[1].ravel()] for k in K]}
print(O['crust']['pose'][3],O['core']['pose'][3])
open('/home/claude/repo/src/modules/179-nedra-meta.js','w').write('/* позы опорных камер: tools/nedra/pose.py */\nconst NEDRA_META = '+json.dumps(O,separators=(',',':'))+';\n')
