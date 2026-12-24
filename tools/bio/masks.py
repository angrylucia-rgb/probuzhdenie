# Карты живых картин Биосферы: pano/<id>_m.webp — три серых кадра друг под другом: глубина, небо, поверхность воды.
#   python3 masks.py каталог_глубин(.npy, метрическая глубина Depth Anything 3) каталог_pano [id …]
# Глубина — <id>_d.webp (0…1, ближе — больше) с краями, подтянутыми к картине; небо — выход «sky» модели Depth Anything 3 (<id>_s.npy).
import sys, glob, os, numpy as np, cv2
from PIL import Image
DD, PD = sys.argv[1], sys.argv[2]; ONLY = sys.argv[3:]
WL = dict(archean=.36, goe=.32, boring=.55, ediacaran=.33, cambrian=.15, ordovician=.24, silurian=.64, devonian=.62, carboniferous=.67, permian=.5, triassic=.6, cretaceous=.605, now=.58, paleogene=.655, neogene=.59, jurassic=.625, bm_reef=.2, bm_ocean=.31, bm_deep=.005)
# грубые контуры воды над линией среза, % ширины и высоты; точный край находит GrabCut по самой картине
W = dict(jurassic=[[(52,51),(72,54),(88,56),(100,61),(100,63),(0,63),(0,61),(70,61),(69,56)]], triassic=[[(0,45),(18,46),(25,50),(28,54),(45,54),(60,53),(58,50),(70,46),(78,45),(74,47),(78,51),(100,52.5),(100,60),(0,60)]],
 permian=[[(0,47),(28,44),(45,43),(55,40),(66,37),(76,33),(80,35),(74,40),(72,43),(86,46),(100,47),(100,50),(0,50)]], carboniferous=[[(0,64),(10,63),(22,60),(40,61),(43,64),(66,65.5),(100,65.5),(100,67),(0,67)]],
 devonian=[[(0,57),(13,58),(20,60),(48,58.5),(62,56.5),(72,55.5),(75,57),(85,60),(100,60),(100,62),(0,62)]], silurian=[[(0,33),(8,33),(8,38),(15,40),(30,42),(38,47),(33,50),(42,54),(60,56),(70,58),(85,60),(100,62),(100,64),(0,64)],[(82,50),(92,49),(88,55),(80,55)]],
 cretaceous=[[(0,57),(20,54),(45,51),(62,48),(76,46),(100,45),(100,60.5),(0,60.5)],[(46,31),(58,30),(66,32),(55,33)]], paleogene=[[(0,60),(20,57),(33,53),(44,51),(42,54),(30,57),(22,60),(40,62.5),(60,62),(72,60.5),(100,61),(100,65.5),(0,65.5)]],
 neogene=[[(0,47.5),(20,45.5),(34,43),(45,41.5),(44,43),(34,45),(22,48),(28,51),(50,53.5),(70,55),(100,56),(100,59),(0,59)]], now=[[(0,42),(18,42),(24,45),(27,48),(38,53),(46,56),(60,55),(76,52),(84,48),(100,47),(100,58),(0,58)]],
 pleistocene=[[(47,51),(52,48),(60,46),(68,43),(72,40),(82,41),(82,44),(92,50),(100,52),(100,60),(86,59),(66,57),(48,56)]], holocene=[[(15,62),(28,56),(34,53),(40,48),(33,45),(36,44),(42,46),(48,50),(47,54),(36,57),(26,60)]],
 ordovician=[[(0,20),(60,19.5),(100,20),(100,24),(0,24)]], cambrian=[[(0,13),(40,13),(58,14),(100,14),(100,15),(0,15)]], ediacaran=[[(0,27),(40,27.5),(100,29),(100,33),(0,33)]], boring=[[(0,38),(25,40),(32,44),(50,46),(65,45),(75,46),(100,48),(100,55),(0,55)]],
 goe=[[(0,26),(40,26.5),(70,27.5),(100,28),(100,32),(0,32)]], archean=[[(0,29),(45,29),(56,33),(80,34),(100,34),(100,36.5),(0,36.5)]], snowball=[[(62,47),(74,51),(100,66),(100,84),(80,69),(70,57)]])
def box(a, r): return cv2.blur(a, (2*r + 1, 2*r + 1), borderType=cv2.BORDER_REFLECT)
def guided(I, p, r, e):   # направленный фильтр: край маски прилипает к краю на картине
    mI, mp = box(I, r), box(p, r); a = (box(I*p, r) - mI*mp)/(box(I*I, r) - mI*mI + e); b = mp - a*mI; return box(a, r)*I + box(b, r)
for f in sorted(glob.glob(PD + '/*_d.webp')):
    n = os.path.basename(f)[:-7]
    if ONLY and n not in ONLY or not os.path.exists(f'{DD}/{n}_s.npy'): continue
    im = Image.open(f'{PD}/{n}.webp').convert('RGB'); w = 1280; h = round(w*im.height/im.width); rgb = np.asarray(im.resize((w, h), Image.LANCZOS)); I = rgb.astype(np.float32)/255; g = cv2.cvtColor(I, cv2.COLOR_RGB2GRAY)
    old = np.asarray(Image.open(f).convert('L').resize((w, h), Image.BICUBIC)).astype(np.float32)/255
    wl = WL.get(n); yy = (np.arange(h) + .5)/h
    # небо: самое далёкое выше воды, светлее или ровнее листвы; край уточняется по картине
    sky = np.clip((cv2.resize(np.load(f'{DD}/{n}_s.npy').astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) - .25)/.5, 0, 1)
    if wl: sky[yy > wl - .01] = 0
    # глубина — прежняя карта (по ней расставлены существа), край уточнён по картине; небо — самое дальнее
    d = np.clip(guided(g, old, 5, 6e-4), 0, 1)
    top = sky.copy(); m = (top > .5).astype(np.uint8); num, lab, st, _ = cv2.connectedComponentsWithStats(m)      # только области, касающиеся верха кадра или крупные
    for k in range(1, num):
        if st[k, 1] > 3 and st[k, 4] < .004*w*h: m[lab == k] = 0
    blur = cv2.GaussianBlur(I, (0, 0), 12*w/1280); mm = cv2.erode(m, np.ones((5, 5), np.uint8)).astype(np.float32); W0 = np.maximum(cv2.GaussianBlur(mm, (0, 0), 30), 1e-3)[..., None]; loc = cv2.GaussianBlur(I*mm[..., None], (0, 0), 30)/W0
    dist = np.linalg.norm(I - loc, axis=2); near = cv2.dilate(m, np.ones((41, 41), np.uint8)); s = np.where(near > 0, np.clip(1 - (dist - .10)/.10, 0, 1), 0)*np.clip(W0[..., 0]*6, 0, 1); s = np.maximum(s*(cv2.GaussianBlur(sky, (0, 0), 3) > .02), mm*np.clip(1 - (dist - .30)/.1, 0, 1))
    s = np.clip((guided(g, s.astype(np.float32), 3, 4e-4) - .12)/.76, 0, 1)
    if wl: s *= np.clip((wl - .006 - yy)/.006, 0, 1)[:, None]
    wat = np.zeros((h, w), np.float32)
    if n in W:
        P = np.zeros((h, w), np.uint8)
        for pl in W[n]: cv2.fillPoly(P, [np.array([(x/100*w, y/100*h) for x, y in pl], np.int32)], 1)
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 13)); er, di = cv2.erode(P, k, borderValue=1), cv2.dilate(P, k); G = np.full((h, w), cv2.GC_BGD, np.uint8); G[di > 0] = cv2.GC_PR_BGD; G[P > 0] = cv2.GC_PR_FGD; G[er > 0] = cv2.GC_FGD if wl else cv2.GC_PR_FGD
        G[(s > .5)] = cv2.GC_BGD
        if wl: G[yy > wl + .004] = cv2.GC_BGD
        y0, y1 = max(0, np.where(di.any(1))[0][0] - 60), min(h, np.where(di.any(1))[0][-1] + 40); g2 = G[y0:y1].copy(); cv2.grabCut(cv2.cvtColor(rgb[y0:y1], cv2.COLOR_RGB2BGR).copy(), g2, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
        wat[y0:y1] = ((g2 == 1) | (g2 == 3)).astype(np.float32); wat = np.clip(guided(g, cv2.medianBlur((wat*255).astype(np.uint8), 5).astype(np.float32)/255, 3, 1e-3), 0, 1)
        if wl: wat[yy > wl] = np.maximum(wat[yy > wl], 0)
    elif wl and wl > .1:
        wat[(yy > wl - .05) & (yy < wl)] = 1; wat = cv2.GaussianBlur(wat, (0, 0), 4)*(1 - s)
    if wl:                                                                                         # у самой линии среза — всегда вода
        band = np.clip(1 - np.abs(yy - (wl - .004))/.008, 0, 1)[:, None]; wat = np.maximum(wat, band*(1 - s))
    d = d*(1 - s) + np.minimum(d, .01)*s; out = np.vstack([d, s, wat]); Image.fromarray((np.clip(out, 0, 1)*255).round().astype(np.uint8)).save(f'{PD}/{n}_m.webp', quality=82, method=6); print(n, w, h, os.path.getsize(f'{PD}/{n}_m.webp'), 'небо %.2f вода %.2f' % (s.mean(), wat.mean()))
