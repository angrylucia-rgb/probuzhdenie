# позы камеры в опорных точках (та же формула, что aim() в mantle.py) → 179-nedra-meta.js
import math,json,numpy as np
SP=3.2
def ctr(z): t=max(0,6-z); k=min(1,t/16); return np.array([1.5*math.sin(t*.085)*k,1.1*math.sin(t*.062+.8)*k,0.])
def aim(s):
    z=4.2-s*SP; c=ctr(z); t=ctr(z-15); p=np.array([c[0]-.2,c[1]+.15,z]); d=np.array([t[0],t[1],z-15])-p; d/=np.linalg.norm(d); Z=-d; X=np.cross([0,0,1],Z); X/=np.linalg.norm(X); Y=np.cross(Z,X); return p,np.stack([X,Y,Z],1)
K=[-2,-1,0,1,2,3]; P=[]
for k in K:
    p,R=aim(k); P.append([k]+[round(float(x),4) for x in p]+[round(float(x),5) for x in R.ravel()])
print(P[2]); open('/home/claude/repo/src/modules/179-nedra-meta.js','w').write('/* позы опорных камер: tools/nedra/pose.py */\nconst NEDRA_META = '+json.dumps({'mantle':{'keys':K,'pose':P}},separators=(',',':'))+';\n')
