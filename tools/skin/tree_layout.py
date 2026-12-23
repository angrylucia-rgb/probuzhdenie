# Раскладка Древа жизни: TREE_ROWS из 231-tree.js → оси ветвей (tree.seg) и положения узлов (tree.json).
# Ветвь-потомок отходит от ствола родителя там, где это случилось во времени; на развилке толстая ветвь идёт дальше
# без излома, тонкая отходит вбок. Рост — «преследование цели» с ограниченной кривизной, поэтому трубка нигде не выворачивается.
import re, json, math, struct, sys, os
import numpy as np
from scipy.spatial import cKDTree
H = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/skin'; os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(H, '../../src/modules/230-tree-rows.js') if os.path.exists(os.path.join(H, '../../src/modules/230-tree-rows.js')) else os.path.join(H, '../../src/modules/231-tree.js'), encoding='utf8').read()
rows = re.findall(r'\["(\w+)", (null|"\w+"), "([^"]+)", ([\d.]+), ([\d.]+), "(\w+)"\]', src)
N = [dict(id=a, p=None if b == 'null' else b[1:-1], nm=c, t0=float(d), t1=float(e), g=g, ch=[]) for a, b, c, d, e, g in rows]
BY = {n['id']: n for n in N}
for i, n in enumerate(N):
    n['i'] = i
    if n['p']: BY[n['p']]['ch'].append(n)
PATH = set(re.search(r'TREE_PATH = \[(.*?)\]', src).group(1).replace('"', '').split(','))
def RAD(t): return .04 + (4200 - t)/1700*.16 if t >= 2500 else .2 + (2500 - t)/1959*.2 if t >= 541 else .4 + (541 - t)/289*.2 if t >= 252 else .6 + (252 - t)/186*.18 if t >= 66 else .78 + .22*(1 - math.log(1 + t)/math.log(67))
RS = 6
def RX(r): return RS*(.10*r + .90*r**1.75)
def HZ(r): return 6.4*max(0, r)**.62 - 3.0
def smooth(a, b, x): x = min(1, max(0, (x - a)/(b - a))); return x*x*(3 - 2*x)
def P(a, r, up): q = RX(r); return np.array([math.cos(a)*q, math.sin(a)*q, HZ(r) + up*smooth(.30, 1, r)])
LW = dict(bac=3.2, arc=3.2, pro=1.8, pla=1.4, fun=1.6, ani=1.1, ver=1, root=1)
rng = np.random.RandomState(11)
def hs(i): v = math.sin(i*127.1 + 3.7)*43758.5453; return v - math.floor(v)
def prep(n):
    n['lv'] = sum(prep(c) for c in n['ch']) if n['ch'] else 1
    n['w'] = sum(c['w'] for c in n['ch']) if n['ch'] else LW[n['g']]
    return n['lv']
root = BY['luca']; prep(root)
def place(n, a0, a1, up):
    n['a0'], n['a1'], n['up'] = a0, a1, up
    C = sorted(n['ch'], key=lambda c: c['t0'])           # поздние — в середине сектора, ранние — по краям
    order = []
    for k, c in enumerate(C): order.insert(0 if k % 2 else len(order), c)
    a = a0; m = len(order)
    for k, c in enumerate(order):
        s = (a1 - a0)*c['w']/n['w']; h = hs(c['i'])*2 - 1
        u = max(-1.25, min(2.0, up*.66 + (1.15*(k % 2*2 - 1)*(.55 + .45*hs(c['i'] + 7)) if m > 1 else 0)*(1.05 - .55*RAD(c['t0'])) + .16)); place(c, a, a + s, u); a += s
place(root, 0, 2*math.pi, 0)
def leaves(n): return [n] if not n['ch'] else [q for c in n['ch'] for q in leaves(c)]
WR = lambda f: .0095 + .118*(f/root['lv'])**.62          # радиус ветви по числу потомков
# куски: (узел, оставшиеся дети) → двоичное дерево развилок
class Pc: pass
def piece(n, kids, r0):
    q = Pc(); q.n = n; q.r0 = r0; q.L = [l for c in kids for l in leaves(c)] if kids else [n]
    q.lv = len(q.L); w = np.array([l['w'] for l in q.L]); ev = (w[:, None]*np.array([[math.cos((l['a0'] + l['a1'])/2), math.sin((l['a0'] + l['a1'])/2)] for l in q.L])).sum(0)/w.sum(); q.a = math.atan2(ev[1], ev[0]); q.e = ev*(1 if len(q.L) > 1 else 1); q.u = sum(w*[l['up'] for l in q.L])/w.sum(); q.R = WR(q.lv); q.out = []
    if not kids: q.r1 = max(RAD(n['t1']), r0 + .05); return q
    kids = sorted(kids, key=lambda c: -c['t0']); c = kids[0]; rest = kids[1:]
    rq = min(.97, r0); gap = (1.15*q.R + .5*WR(min(c['lv'], max(1, q.lv - c['lv']))))/(RX(rq + .02) - RX(rq) + HZ(rq + .02) - HZ(rq))*.02
    q.r1 = max(RAD(c['t0']), r0 + gap if len(kids) > 1 or r0 else 0); q.dep = c
    A = piece(c, c['ch'], q.r1); q.out = [A] + ([piece(n, rest, q.r1)] if rest else [])
    q.out.sort(key=lambda z: (-z.lv, z.n['id'] not in PATH)); return q
top = piece(root, root['ch'], 0.0)
# ветви (limbs): толстая линия без излома
limbs = []
# распрямить там, где изгиб круче трёх толщин; концы на месте
def unbend(X, R, its, soft=60):
    X = X.copy()
    for it in range(its):
        a = X[1:-1] - X[:-2]; b = X[2:] - X[1:-1]; la = np.linalg.norm(a, axis=1); lc = np.linalg.norm(b, axis=1); an = np.arccos(np.clip((a*b).sum(1)/(la*lc + 1e-12), -1, 1)); ex = an/((la + lc)/2)*np.maximum(.20, 4.6*R[1:-1])
        bad = np.clip((ex - .9)*2, 0, 1) + (.15 if it < soft else 0)
        if it > soft and ex.max() < 1.02: break
        m = int(3 + 60*R.max()); ww = np.convolve(np.pad(bad, m, 'edge'), np.ones(2*m + 1)/(2*m + 1), 'valid') if len(bad) > 1 else bad; ww = np.minimum(1, np.maximum(bad, ww*2)); ww[0] *= .3
        X[1:-1] += ((X[:-2] + X[2:])/2 - X[1:-1])*ww[:, None]
    return X
def limb(first, par, p0, h0, l0):
    pcs = [first]
    while pcs[-1].out: pcs.append(pcs[-1].out[0])
    idx = len(limbs); lb = dict(par=par, pcs=pcs); limbs.append(lb); ph = hs(first.n['i'] + 31)*9; h0 = h0/np.linalg.norm(h0)
    # цель: к концу куска ветвь смотрит в середину сектора своих потомков (чем шире сектор, тем ближе к оси дерева)
    KR = [first.r0] + [q.r1 for q in pcs]; KE = [None] + [q.e for q in pcs]; KU = [None] + [q.u for q in pcs]
    s0 = smooth(.30, 1, first.r0); KE[0] = p0[:2]/max(.05, RX(first.r0)) if first.r0 > .1 else np.zeros(2); KU[0] = (p0[2] - HZ(first.r0))/s0 if s0 > .05 else first.u*.3
    n1 = max(24, int((KR[-1] - KR[0])*420)); rs = np.linspace(KR[0], KR[-1], n1); T = []
    for r in rs:
        j = max(0, min(len(pcs) - 1, int(np.searchsorted(KR, r)) - 1)); f = min(1, max(0, (r - KR[j])/max(1e-6, KR[j + 1] - KR[j]))); e = KE[j] + (KE[j + 1] - KE[j])*f; u = KU[j] + (KU[j + 1] - KU[j])*f; q = RX(r); w = .10*min(1, (r - first.r0)*5)*min(1, q/2)
        T.append([e[0]*q + w*math.sin(ph + r*21), e[1]*q + w*math.cos(ph*1.3 + r*17), HZ(r) + u*smooth(.30, 1, r) + w*math.sin(ph*1.7 + r*19)])
    T = np.array(T); of = p0 - T[0]; ln = np.linalg.norm(np.diff(T, axis=0), axis=1).sum(); T += of*np.exp(-np.arange(n1)/n1*min(5, 1.6*ln/(np.linalg.norm(of) + 1e-3)))[:, None]
    # начало идёт по заданному направлению
    seg = np.linalg.norm(np.diff(T, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)]); lb0 = min(s[-1]*.8, .55 + 7*first.R); w = np.clip(s/lb0, 0, 1); w = w*w*(3 - 2*w); T = (p0 + h0*s[:, None])*(1 - w)[:, None] + T*w[:, None]
    seg = np.linalg.norm(np.diff(T, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)]); n = max(12, int(s[-1]/.02)); S = np.linspace(0, s[-1], n); X = np.stack([np.interp(S, s, T[:, c]) for c in range(3)], 1); RR = np.interp(S, s, rs)
    R = [first.R]; I = []; k = 0; forks = []
    for m in range(n):
        while k < len(pcs) - 1 and RR[m] >= pcs[k].r1: 
            if len(pcs[k].out) > 1: forks.append((k, m))
            k += 1
        q = pcs[k]; I.append(q.n['i']); tR = q.R*(1 - .62*min(1, max(0, (RR[m] - q.r0)/max(1e-6, q.r1 - q.r0)))**1.3) if not q.out else q.R
        if m: R.append(R[-1] + (tR - R[-1])*min(1, .02/(2.2*R[-1])))
    R = np.array(R)
    if par is None: R = R*(1 + .95*np.exp(-(X[:, 2] - X[0, 2])/.42) + .22*np.exp(-(X[:, 2] - X[0, 2])/1.8))   # комель
    G = np.array([1. if any(l['id'] == 'sap' for l in pcs[min(len(pcs) - 1, int(np.searchsorted([q.r1 for q in pcs], r, 'right')))].L) else 0. for r in RR]); q = pcs[-1]; E_ = np.clip((RR - q.r0)/max(1e-6, q.r1 - q.r0), 0, 1) if q.n['t1'] > 0 and not q.n['ch'] else np.zeros(n)
    X = unbend(X, R, 900)
    L = l0 + np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))])
    lb.update(X=X, R=np.maximum(R, .0095), I=np.array(I), L=L, RR=RR, G=G, E=E_)
    for kk, j in forks:
        side = pcs[kk].out[1]; j0 = max(0, min(len(X) - 2, j)); p = lb['X'][j0]; T = lb['X'][min(len(X) - 1, j0 + 2)] - lb['X'][max(0, j0 - 2)]; T /= np.linalg.norm(T)
        rt = min(1, side.r0 + max(.10, (side.r1 - side.r0)*.6)); e = np.array([side.e[0]*RX(rt), side.e[1]*RX(rt), HZ(rt) + side.u*smooth(.30, 1, rt)]) - p; o = e - T*(e @ T); nO = np.linalg.norm(o)
        if nO < 1e-3: o = np.cross(T, [0, 0, 1.]); nO = np.linalg.norm(o)
        o /= nO; fi = math.radians(44 if side.lv < pcs[kk].lv*.4 else 34); up = np.array([0, 0, .42])
        limb(side, (idx, j0), p + o*lb['R'][j0]*.15, T*math.cos(fi) + o*math.sin(fi) + up, lb['L'][j0])
limb(top, None, P(0, 0, 0), np.array([.02, .01, 1.]), 0.0)
# корни
base = P(0, 0, 0)
nb = len(limbs)
for k in range(9):
    a = k/9*2*math.pi + hs(k)*.55; l = 1.15 + hs(k + 9)*1.15; pt = base + np.array([math.cos(a)*.07, math.sin(a)*.07, .34 - .1*hs(k + 3)]); hd = np.array([math.cos(a)*.45, math.sin(a)*.45, -1.]); hd /= np.linalg.norm(hd); X, R = [pt], [.115]; s = 0; ph = hs(k + 40)*9
    while s < l:
        dn = -.10 - .55*max(0, 1 - s/.35) - .10*(s/l); want = np.array([math.cos(a + .55*math.sin(ph + s*2.6)*min(1, s)), math.sin(a + .55*math.sin(ph + s*2.6)*min(1, s)), dn + .22*math.sin(ph*2 + s*5)]); want /= np.linalg.norm(want); hd = hd + (want - hd)*.075; hd /= np.linalg.norm(hd); pt = pt + hd*.02; s += .02; X.append(pt); R.append(.105*max(0, 1 - s/l)**1.05 + .010)
    par = len(limbs); limbs.append(dict(par=(0, 6), X=np.array(X), R=np.array(R), I=np.zeros(len(X), int), L=np.linspace(0, l*.4, len(X)), RR=np.zeros(len(X)), root=1))
    for j in range(2):
        f = .38 + .25*j; j0 = int(len(X)*f); T = X[j0 + 1] - X[j0]; T = T/np.linalg.norm(T); sd = np.cross(T, [0, 0, 1.])*(1 if (j + k) % 2 else -1); hd2 = T*.72 + sd*.66 + np.array([0, 0, -.12]); hd2 /= np.linalg.norm(hd2); p2 = X[j0].copy(); X2, R2 = [p2], [R[j0]*.62]; l2 = l*(.55 - .15*j); s = 0
        while s < l2: hd2 = hd2 + (np.array([0, 0, -.25]) + T*.25 + sd*.2*math.sin(ph + s*6))*.03; hd2 /= np.linalg.norm(hd2); p2 = p2 + hd2*.02; s += .02; X2.append(p2); R2.append(R2[0]*max(0, 1 - s/l2) + .008)
        limbs.append(dict(par=(par, j0), X=np.array(X2), R=np.array(R2), I=np.zeros(len(X2), int), L=np.linspace(.2, .5, len(X2)), RR=np.zeros(len(X2)), root=1))
# чужие ветви не касаются: расталкивание, плавно вдоль ветви; место отхода стоит на стволе
off = np.cumsum([0] + [len(l['X']) for l in limbs]); lid = np.concatenate([np.full(len(l['X']), k) for k, l in enumerate(limbs)]); RA = np.concatenate([l['R'] for l in limbs])
def near_ok(k, j, i, m):   # близость у общей развилки допустима
    pa, pb = limbs[k]['par'], limbs[m]['par']
    if pa and pa[0] == m and j < 26 + 200*limbs[k]['R'][0]: return True
    if pb and pb[0] == k and i < 26 + 200*limbs[m]['R'][0]: return True
    if pa and pb and pa[0] == pb[0] and j < 14 and i < 14: return True
    return False
for it in range(70):
    XA = np.concatenate([l['X'] for l in limbs]); T = cKDTree(XA); D = np.zeros_like(XA); cnt = 0
    PR = T.query_pairs(.34, output_type='ndarray'); PR = PR[lid[PR[:, 0]] != lid[PR[:, 1]]]; dd = np.linalg.norm(XA[PR[:, 0]] - XA[PR[:, 1]], axis=1); PR = PR[dd < (RA[PR[:, 0]] + RA[PR[:, 1]])*1.35 + .035]
    for a, b in PR:
        need = (RA[a] + RA[b])*1.35 + .035; d = XA[a] - XA[b]; q = math.sqrt(d @ d)
        if q >= need or near_ok(lid[a], a - off[lid[a]], b - off[lid[b]], lid[b]): continue
        cnt += 1; u = d/(q + 1e-6); w = (need - q)*.5; m = RA[a]/(RA[a] + RA[b]); 
        if np.abs(D[a]).sum() < w*2: D[a] += u*w*(1 - m)*1.2
        if np.abs(D[b]).sum() < w*2: D[b] -= u*w*m*1.2
    if it % 10 == 0 or cnt == 0: print('сближений', it, cnt)
    if not cnt: break
    for k, l in enumerate(limbs):
        d = D[off[k]:off[k + 1]].copy(); n = len(d); K = 14; ker = np.hanning(2*K + 1); ker /= ker.sum()
        d = np.stack([np.convolve(np.pad(d[:, c], K, 'edge'), ker, 'valid') for c in range(3)], 1)*2.2
        d *= np.clip(np.arange(n)/12, 0, 1)[:, None]**2; l['D'] = d
    def app(k, base):
        l = limbs[k]; d = l['D'] + base*np.exp(-np.arange(len(l['X']))/60)[:, None]; l['X'] = l['X'] + d; l['D'] = np.zeros_like(d)
        for m, q in enumerate(limbs):
            if q['par'] and q['par'][0] == k and not q.get('root'): app(m, d[q['par'][1]])
    app(0, np.zeros(3))
    for k, l in enumerate(limbs):
        if not l.get('root') and it % 3 == 2: Y = unbend(l['X'], l['R'], 60, 0); l['D'] = Y - l['X']; app(k, np.zeros(3))
# проверка кривизны
wr = 9
for k, l in enumerate(limbs):
    X = l['X']; a = X[1:-1] - X[:-2]; b = X[2:] - X[1:-1]; ang = np.arccos(np.clip((a*b).sum(1)/np.linalg.norm(a, axis=1)/np.linalg.norm(b, axis=1), -1, 1)); 
    if len(X) < 8: print('короткая ветвь', k, len(X)); continue
    rho = np.linalg.norm(b, axis=1)/np.maximum(ang, 1e-6)/l['R'][1:-1]; q = np.percentile(rho, 1); wr = min(wr, q)
print('ветвей', len(limbs), 'точек', off[-1], 'наименьший радиус изгиба, в толщинах (1 %):', round(wr, 2))
with open(OUT + '/tree.seg', 'wb') as f:
    f.write(struct.pack('i', len(limbs)))
    for l in limbs:
        n = len(l['X']); f.write(struct.pack('5i', n, l['par'][0] if l['par'] else -1, l['par'][1] if l['par'] else 0, -1, 0)); f.write(np.concatenate([l['X'], l['R'][:, None], l['L'][:, None], l['I'][:, None], l.get('G', np.zeros(n))[:, None], l.get('E', np.zeros(n))[:, None]], 1).astype('f4').tobytes())
# узлы: место на своей ветви; у листьев — дорожка для листвы
pos = {}; tip = {}; ln_ = {}
for l in limbs:
    if l.get('root'): continue
    I = l['I']
    for i in np.unique(I):
        j = np.where(I == i)[0]; 
        if N[i]['id'] in pos: continue
        s = j[0] + (0 if j[0] == 0 and l['par'] is None else min(len(j) - 1, int(5 + 90*l['R'][j[0]]) if j[0] == 0 else 2)); pos[N[i]['id']] = l['X'][min(s, len(I) - 1)]; ln_[N[i]['id']] = float(l['L'][min(s, len(I) - 1)])
        if not N[i]['ch']: jj = j[np.linspace(0, len(j) - 1, 9).astype(int)]; tip[N[i]['id']] = l['X'][jj]
print('узлов', len(pos), 'из', len(N), [n['id'] for n in N if n['id'] not in pos])
json.dump(dict(len={k: round(v, 2) for k, v in ln_.items()}, pos={k: [round(float(q), 3) for q in v] for k, v in pos.items()}, tip={k: [round(float(q), 3) for q in v.reshape(-1)] for k, v in tip.items()}), open(OUT + '/tree.json', 'w'), separators=(',', ':'))
if '-v' in sys.argv:
    from PIL import Image, ImageDraw
    W = 900; im = Image.new('RGB', (W*3, W), (8, 9, 16)); dr = ImageDraw.Draw(im); C = dict(root=(255, 226, 160), bac=(92, 214, 190), arc=(176, 146, 255), pro=(120, 200, 240), pla=(130, 222, 120), fun=(236, 172, 112), ani=(255, 150, 200), ver=(255, 206, 130))
    for v, (ca, sa, tl) in enumerate([(1, 0, .34), (0, 1, .34), (1, 0, 1.35)]):
        def pr(p): x = p[0]*ca + p[1]*sa; y = -p[0]*sa + p[1]*ca; return (W*v + W/2 + x*68, W*.5 - (p[2]*math.cos(tl) - y*math.sin(tl) - .45*math.cos(tl))*68)
        for l in limbs:
            for i in range(0, len(l['X']) - 3, 3): dr.line([pr(l['X'][i]), pr(l['X'][i + 3])], fill=C[N[l['I'][i]]['g']] if not l.get('root') else (120, 90, 60), width=max(1, int(l['R'][i]*136)))
    im.save(OUT + '/tree.png')
if '-d' in sys.argv:
    import collections
    XA = np.concatenate([l['X'] for l in limbs]); T = cKDTree(XA); C = collections.Counter()
    for a, b in T.query_pairs(.3, output_type='ndarray'):
        if lid[a] == lid[b]: continue
        q = np.linalg.norm(XA[a] - XA[b])
        if q < (RA[a] + RA[b])*1.05 and not near_ok(lid[a], a - off[lid[a]], b - off[lid[b]], lid[b]): C[(lid[a], lid[b])] += 1
    for (a, b), c in C.most_common(20): print(a, N[limbs[a]['I'][0]]['id'], limbs[a]['par'], '|', b, N[limbs[b]['I'][0]]['id'], limbs[b]['par'], c, bool(limbs[a].get('root')), bool(limbs[b].get('root')))
