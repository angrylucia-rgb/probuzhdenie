# Сложить съёмку: день + вспышки. jupcomp.py out.npz amb.npz ex f0.npz:gain …
import sys,numpy as np
z=np.load(sys.argv[2]); c=z['c'].astype(np.float32)*float(sys.argv[3]); H,W=c.shape[:2]
for a in sys.argv[4:]:
    f,g=a.split(':'); q=np.load(f)['c'][...,0].astype(np.float32); from PIL import Image
    q=np.asarray(Image.fromarray(q).resize((W,H),Image.BICUBIC)).clip(0); x=(q*float(g))[...,None]; c+=x*np.array([1.,.70,1.02])+np.maximum(x-.6,0)*np.array([.2,.5,.3])
np.savez(sys.argv[1],c=c.astype(np.float16),d=z['d'])
