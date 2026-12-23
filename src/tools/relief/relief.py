"""Общее для human/build.py и sleep/build.py: из глубины — карта высот и нормали."""
import numpy as np,cv2
from scipy import ndimage as nd
def load(p):
    v=cv2.imread(p,cv2.IMREAD_UNCHANGED).astype(np.float32); return v/65534*2, v>0
def fill(z,m):   # снаружи — высота ближайшего края
    f=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return z[f[0],f[1]]
def rim(z,m,w=4):   # у контура глубина «заражена» фоном: берём её из глубины фигуры, у тонких частей — ближнюю
    inn=nd.distance_transform_edt(m)>w; dist,f=nd.distance_transform_edt(~inn,return_indices=True); near=dist<w*2.6
    zm=np.where(m,z,-1e3).astype(np.float32); mx=cv2.dilate(zm,np.ones((2*w-1,)*2,np.uint8)); return np.where(inn,z,np.where(near,z[f[0],f[1]],mx))
def smooth(z,m,k=2.5,w=4):   # убрать сетку шума, не трогая края
    z=fill(rim(z,m,w),m).astype(np.float32)
    for _ in range(2): z=cv2.bilateralFilter(z,7,k,2.6)
    return z
def edges(z,m,thr=5.,r=2):   # у скачков глубины передняя часть чуть расширяется: тянется фон, а не рука
    big=cv2.dilate(z,np.ones((2*r+1,)*2,np.uint8)); return np.where(big-z>thr,big,z)
def normals(z,m,blur=1.0):   # из двух соседних уклонов — меньший: на краю нет ложной стенки; оси: x вправо, y вверх
    z=cv2.GaussianBlur(z,(0,0),blur) if blur else z
    def g(a,ax): f=np.roll(a,-1,ax)-a; b=a-np.roll(a,1,ax); return np.where(f*b<=0,0,np.where(np.abs(f)<np.abs(b),f,b))*.5+np.clip((f+b)*.25,-1.2,1.2)
    n=np.dstack([-g(z,1),g(z,0),np.ones_like(z)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); f=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); n=n[f[0],f[1]]; n[...,:2]=cv2.GaussianBlur(n[...,:2],(0,0),.7); return n
def pack(n): return ((np.hstack([n[...,0],n[...,1]])*.5+.5)*255).round().astype(np.uint8)
def cells(ms,n=64,grow=2):   # где фигура вообще есть: битовая сетка для отбора треугольников
    import base64; m=np.maximum.reduce([cv2.resize(x.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA)>0 for x in ms]).astype(np.uint8); m=cv2.dilate(m,np.ones((grow*2+1,)*2,np.uint8)); return base64.b64encode(np.packbits(m.ravel())).decode()
