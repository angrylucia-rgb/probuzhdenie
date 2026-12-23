import numpy as np, struct, math
def spline(pts, ds):
    """гладкая кривая через опорные точки (Катмулл — Ром, центростремительная), равный шаг"""
    P = np.array(pts, float); P = np.vstack([2*P[0] - P[1], P, 2*P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]; t0 = 0; t1 = t0 + np.linalg.norm(p1 - p0)**.5; t2 = t1 + np.linalg.norm(p2 - p1)**.5; t3 = t2 + np.linalg.norm(p3 - p2)**.5
        for t in np.linspace(t1, t2, 40, endpoint=False):
            a1 = (t1 - t)/(t1 - t0)*p0 + (t - t0)/(t1 - t0)*p1; a2 = (t2 - t)/(t2 - t1)*p1 + (t - t1)/(t2 - t1)*p2; a3 = (t3 - t)/(t3 - t2)*p2 + (t - t2)/(t3 - t2)*p3; b1 = (t2 - t)/(t2 - t0)*a1 + (t - t0)/(t2 - t0)*a2; b2 = (t3 - t)/(t3 - t1)*a2 + (t - t1)/(t3 - t1)*a3; out.append((t2 - t)/(t2 - t1)*b1 + (t - t1)/(t2 - t1)*b2)
    out.append(P[-2]); return even(np.array(out), ds)
def even(X, ds):
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]); n = max(4, int(s[-1]/ds) + 1); S = np.linspace(0, s[-1], n); return np.stack([np.interp(S, s, X[:, c]) for c in range(3)], 1)
def lens(X): return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))])
class Seg:
    def __init__(s): s.L = []
    def add(s, X, R, l0=0, I=0, G=0, E=0, par=None, end=None):
        n = len(X); f = lambda v: np.broadcast_to(np.asarray(v, float), (n,)).copy(); s.L.append(dict(X=np.asarray(X, float), R=f(R), L=l0 + lens(np.asarray(X, float)), I=f(I), G=f(G), E=f(E), par=par, end=end)); return len(s.L) - 1
    def near(s, k, p): d = np.linalg.norm(s.L[k]['X'] - np.asarray(p), axis=1); return int(d.argmin())
    def save(s, fn):
        with open(fn, 'wb') as f:
            f.write(struct.pack('i', len(s.L)))
            for l in s.L: a, b = l['par'] or (-1, 0), l['end'] or (-1, 0); f.write(struct.pack('5i', len(l['X']), a[0], a[1], b[0], b[1])); f.write(np.stack([*l['X'].T, l['R'], l['L'], l['I'], l['G'], l['E']], 1).astype('f4').tobytes())
