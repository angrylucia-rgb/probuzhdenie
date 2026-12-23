# Восемь нейронов слоя «Нейроны»: тело, ветвящиеся дендриты, аксон к соседу с концевыми веточками — одна кожа на клетку
import sys, json, math, numpy as np
from seglib import *
OUT = sys.argv[1]; rng = np.random.RandomState(5); rn = lambda: rng.rand()*2 - 1; nz = lambda v: np.asarray(v, float)/(np.linalg.norm(v) + 1e-9); DS = .014
SOM = [[-3.3,1.7,-.6],[-.6,2.5,.7],[2.7,1.5,-.5],[-2.5,-1.6,.5],[.6,-.35,0],[3.8,-1.9,.4],[-5,-.4,-.9],[1.6,3.4,-1.2]]; SOM = [np.array(c) for c in SOM]
S = Seg(); meta = dict(ax=[], ends=[], axl=[])
def walk(p, d, L, amt, pull=None, k=0.0):
    p = p.copy(); d = nz(d); X = [p.copy()]; w = np.zeros(3)
    for i in range(int(L/DS)):
        w = w*.965 + np.array([rn(), rn(), rn()*.6])*amt*.035; d = nz(d + w*DS*9 + (0 if pull is None else nz(pull - p)*k*DS)); p = p + d*DS; X.append(p.copy())
    return np.array(X), d
def dend(p, d, L, depth, r0, par, nid, l0, away):
    # главная линия идёт насквозь через развилки, боковые отходят
    X, pts, D, r, q, l = [p], [], d, r0, p, L; R = [r0]; cur = p; dep = depth; seg = []
    Xs = [np.array([p])]; Rs = [np.array([r0])]; marks = []
    while True:
        Y, D2 = walk(cur, D + away*.10, l, 1.0); r1 = r*(.70 if dep > 0 else .42); Xs.append(Y[1:]); Rs.append(r + (r1 - r)*np.linspace(0, 1, len(Y))[1:]); cur = Y[-1]; r = r1; D = D2
        if dep == 0: break
        ax = nz(np.cross(D, nz([rn(), rn(), rn()*.6]))); a = math.radians(rng.uniform(16, 26)); b = math.radians(rng.uniform(38, 55)); marks.append((sum(len(x) for x in Xs) - 1, nz(D*math.cos(b) - ax*math.sin(b)), r*rng.uniform(.66, .85), dep - 1, l*.72)); D = nz(D*math.cos(a) + ax*math.sin(a)); l *= .74; dep -= 1
    X = np.concatenate(Xs); R = np.maximum(np.concatenate(Rs), .0062)
    for _ in range(10): X[1:-1] = (X[:-2] + 2*X[1:-1] + X[2:])/4
    k = S.add(X, R, l0, nid, 0, 0, par); Lk = S.L[k]['L']
    for j, d2, r2, dp, l2 in marks: dend(X[j], d2, l2, dp, r2, (k, j), nid, Lk[j], away)
TG = []
for i, c in enumerate(SOM): d = [np.linalg.norm(o - c) if j != i and np.linalg.norm(o - c) > 1.8 else 9 for j, o in enumerate(SOM)]; TG.append(int(np.argmin(d)))
for nid, c in enumerate(SOM):
    tgt = SOM[TG[nid]]; dt = nz(tgt - c); el = nz([rn(), rn(), 0]); so = S.add(np.array([c - el*.035, c - el*.012, c + el*.012, c + el*.035]), [.178, .19, .19, .178], -.24, nid, 0, 1)
    n = 5 + nid % 3; ph = math.atan2(dt[1], dt[0])
    for k in range(n): a = ph + (k + .5)/n*2*math.pi + rn()*.16; q = nz([math.cos(a), math.sin(a), rn()*.45]); dend(c + q*.10, q, .62 + rng.rand()*.26, 3, .058, (so, 1), nid, -.10, q)
    q = nz(dt + np.array([rn(), rn(), rn()])*.35); L = np.linalg.norm(tgt - c)*.80
    X, d = walk(c + q*.10, q, L, .8, tgt, 1.5); 
    for _ in range(14): X[1:-1] = (X[:-2] + 2*X[1:-1] + X[2:])/4
    t = lens(X); R = .0185 + .030*np.exp(-np.maximum(0, t - .06)*9); ak = S.add(X, R, -.10, nid, 1, 0, (so, 2)); meta['ax'].append([round(float(v), 3) for v in even(X, .06).reshape(-1)]); meta['axl'].append(round(float(t[-1]) - .10, 3)); L0 = S.L[ak]['L']
    # концевые веточки: отходят от последнего участка одна за другой
    for k in range(6):
        j = len(X) - 1 - int((k*.034)/DS) if k else len(X) - 1; T = nz(X[j] - X[j - 3]); a = k*2.4; u = nz(np.cross(T, [0, 0, 1.])); v = np.cross(T, u); o = u*math.cos(a) + v*math.sin(a); dd = nz(T*(1 if k == 0 else .62) + o*(.15 if k == 0 else .9)); Y, _ = walk(X[j], dd, .26 + .06*rng.rand(), 1.2, tgt, 1.2)
        for _ in range(8): Y[1:-1] = (Y[:-2] + 2*Y[1:-1] + Y[2:])/4
        m = len(Y); rr = .0125*np.ones(m); q2 = np.linspace(0, 1, m); rr += .022*np.exp(-((q2 - 1)/.10)**2); S.add(Y, rr, L0[j], nid, 1, 0, (ak, j)); meta['ends'].append([nid, *[round(float(z), 3) for z in Y[-1]]])
S.save(OUT + '/neuron.seg'); json.dump(meta, open(OUT + '/neuron.json', 'w'), separators=(',', ':')); print('ветвей', len(S.L), 'точек', sum(len(l['X']) for l in S.L))
