# Панорама «Мира капель»: python3 dropspack.py dr4_ ПАПКА_САЙТА → maps/drops-a.webp (6144 × 3072) и drops-ap.webp (телефон, 3072)
import sys, numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS=None; e=np.asarray(Image.open(sys.argv[1]+'sky.png').convert('RGB')).astype(np.float32)
# кодировка та же, что пишет Blender: e = sqrt(x/(1+x)); шаг яркости прячем зерном
rng=np.random.default_rng(1)
for W,s,q in ((6144,'',94),(3072,'p',90)):
    y=cv2.resize(e,(W,W//2),interpolation=cv2.INTER_AREA) if e.shape[1]!=W else e; y=np.clip(y+rng.random(y.shape[:2])[...,None]*.8-.4,0,255).round().astype(np.uint8); Image.fromarray(y).save(f'{sys.argv[2]}/drops-a{s}.webp',quality=q,method=6)
