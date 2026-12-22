# карты Земли для сайта: сжатые копии исходников NASA и свои облака
import numpy as np, sys
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
Image.MAX_IMAGE_PIXELS=None
U=sys.argv[1]+'/'; O='src/maps/'   # папка с исходниками NASA; запускать из корня репозитория
import os; os.makedirs(O,exist_ok=True)
d=Image.open(U+'world.topo.bathy.200401.3x5400x2700.jpg').convert('RGB')
for w in (4096,2048): d.resize((w,w//2),Image.LANCZOS).save(O+f'earth-day-{w}.webp',quality=80 if w==4096 else 82,method=6)
# ночь: из синей подложки оставить только огни (тёплые точки)
n=np.asarray(Image.open(U+'BlackMarble_2016_01deg.jpg').convert('RGB')).astype(np.float32)/255
r,g,b=n[...,0],n[...,1],n[...,2]
L=np.clip((r*.6+g*.4)-b*.62-.02,0,1)*1.9
L=np.clip(L,0,1)**.8
Image.fromarray((L*255).astype(np.uint8)).resize((3600,1800)).resize((4096,2048),Image.LANCZOS).resize((2880,1440),Image.LANCZOS).save(O+'earth-lights.webp',quality=70,method=6)
print({f:os.path.getsize(O+f)//1024 for f in os.listdir(O)})
