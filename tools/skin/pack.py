# tree.bin (skin) + tree.json → maps/<имя>.webp: данные сетки в пикселях без потерь (webp сжимает их сам и отдаётся любым сервером как картинка)
import sys, json, struct, numpy as np
from PIL import Image
src, meta, out = sys.argv[1:4]; b = open(src, 'rb').read(); nv, ni = struct.unpack('ii', b[:8]); K = 23
A = np.frombuffer(b, 'f4', nv*K, 8).reshape(nv, K); J = np.frombuffer(b, 'i4', nv*K, 8).reshape(nv, K)[:, 19:]; I = np.frombuffer(b, 'i4', ni, 8 + nv*K*4).reshape(-1, 3)
# порядок треугольников — под кэш вершин (Tipsify), вершин — по первому использованию
def tips(I, n, k=20):
    deg = np.bincount(I.ravel(), minlength=n); st = np.concatenate([[0], np.cumsum(deg)]); adj = np.empty(I.size, int); p = st[:-1].copy()
    for t, q in enumerate(I):
        for v in q: adj[p[v]] = t; p[v] += 1
    live = deg.copy(); ts = np.zeros(n, int); em = np.zeros(len(I), bool); O = []; dead = []; s = k + 1; cur = 0; f = 0
    while f >= 0:
        cand = []
        for t in adj[st[f]:st[f + 1]]:
            if em[t]: continue
            em[t] = True; O.append(t)
            for v in I[t]:
                dead.append(v); cand.append(v); live[v] -= 1
                if s - ts[v] > k: ts[v] = s; s += 1
        best, m = -1, -1
        for v in cand:
            if live[v] > 0:
                q = s - ts[v] if s - ts[v] + 2*live[v] <= k else 0
                if q > m: m, best = q, v
        if best < 0:
            while dead:
                v = dead.pop()
                if live[v] > 0: best = v; break
            else:
                while cur < n and live[cur] <= 0: cur += 1
                best = cur if cur < n else -1
        f = best
    return I[O]
I = tips(I, nv); first = np.full(nv, -1); o = []
for v in I.ravel():
    if first[v] < 0: first[v] = len(o); o.append(v)
I = first[I]; A = A[o]; J = J[o]; nv = len(o); assert nv < 65536
lo, hi = A[:, :3].min(0), A[:, :3].max(0); sc = float((hi - lo).max()); l0 = float(A[:, 11].min()); lm, sm = float(A[:, 11].max()) - l0, float(A[:, 12:14].max())
u16 = lambda x: np.clip(np.round(x*65535), 0, 65535).astype(int); i8 = lambda x: (np.clip(np.round(x*127), -127, 127).astype(int) & 255); u8 = lambda x: np.clip(np.round(x*255), 0, 255).astype(int)
n = A[:, 3:6]; q = n/np.abs(n).sum(1, keepdims=True); ox, oy = q[:, 0], q[:, 1]; m = q[:, 2] < 0; ox, oy = np.where(m, (1 - np.abs(q[:, 1]))*np.where(q[:, 0] >= 0, 1, -1), ox), np.where(m, (1 - np.abs(q[:, 0]))*np.where(q[:, 1] >= 0, 1, -1), oy)
buf = []; M = json.load(open(meta)); M.setdefault('rm', .35)
def p16(x): d = np.diff(np.concatenate([[0], x])); d = np.where(d >= 0, d*2, -d*2 - 1) & 0xffff if False else d & 0xffff; z = ((d << 1) ^ np.where(d & 0x8000, 0xffff, 0)) & 0xffff; buf.append((z >> 8).astype('u1')); buf.append((z & 255).astype('u1'))   # приращение, знак — в младший бит
def p8(x): buf.append((np.diff(np.concatenate([[0], x])) & 255).astype('u1'))
for c in range(3): p16(u16((A[:, c] - lo[c])/sc))
p8(i8(ox)); p8(i8(oy))
for c in range(6, 10): p8(i8(A[:, c]))
p8(u8(A[:, 10])); p16(u16((A[:, 11] - l0)/lm)); p16(u16(A[:, 12]/sm)); p16(u16(A[:, 13]/sm)); p8(u8(A[:, 14])); p8(u8(A[:, 15])); p8(u8(A[:, 16]/M['rm'])); p8(u8(A[:, 17])); p8(J[:, 0]); p8(J[:, 1]); p8(u8(A[:, 18])); p8(J[:, 2]); p8(J[:, 3])
# индексы: сколько до самой новой вершины
hw = 0; c = np.empty(I.size, int)
for k, v in enumerate(I.ravel()):
    c[k] = hw - v
    if v == hw: hw += 1
buf.append((c >> 8).astype('u1')); buf.append((c & 255).astype('u1'))
M.update(nv=nv, ni=int(I.size), lo=[round(float(x), 5) for x in lo], sc=sc, l0=l0, lm=lm, sm=sm); js = json.dumps(M, separators=(',', ':'), ensure_ascii=False).encode(); js += b' '*(-len(js) % 4)
d = np.concatenate([np.frombuffer(struct.pack('<I', len(js)) + js, 'u1')] + buf); W = 768; rows = -(-len(d)//(W*3)); d = np.concatenate([d, np.zeros(rows*W*3 - len(d), 'u1')]).reshape(rows, W, 3)
Image.fromarray(d).save(out, lossless=True, quality=100, method=6, exact=True); import os; print('вершин', nv, 'треугольников', I.size//3, 'байт', os.path.getsize(out), 'из', d.size)
