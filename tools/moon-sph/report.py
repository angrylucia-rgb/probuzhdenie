# Итоги расчёта: спутник, диск, сутки, температура.  python3 report.py каталог n_земли
import sys, glob, numpy as np; sys.argv = [sys.argv[0], sys.argv[1], '/tmp', sys.argv[2]]
src = open(__file__.replace('report', 'pack_film')).read(); exec(src[:src.index('files = sorted')]); from scipy.spatial import cKDTree
GG, ML, LEM = 66.743, .07346, 34.93; fs = sorted(glob.glob(D + '/f*.bin')); import itertools
for f in fs[::max(1, len(fs)//14)] + [fs[-1]]:
    t, a, m = load(f); x = a[:3].T.astype(float); v = a[3:6].T.astype(float); M = a[9].astype(float); fe = np.where((np.arange(len(m)) < n1) & (m == 1))[0]; c = np.median(x[fe], 0); k = fe[np.linalg.norm(x[fe] - c, axis=1) < 4.5]; c = x[k].mean(0); vc = v[k].mean(0); X = x - c; V = v - vc; r = np.linalg.norm(X, axis=1); T = temp(a, m)
    pl = r < 1.05*RE; w = (X[pl, 0]*V[pl, 1] - X[pl, 1]*V[pl, 0]).sum()/(X[pl, 0]**2 + X[pl, 1]**2).sum(); mu = GG*M[r < 1.4*RE].sum(); E = .5*(V**2).sum(1) - mu/r; h = np.linalg.norm(np.cross(X, V), axis=1); p = h*h/mu; e = np.sqrt(np.maximum(0, 1 + 2*E*h*h/mu**2)); per = p/(1 + e); dk = (E < 0) & (per > RE*1.02); s = '%6.2f ч  сутки %.1f ч  на орбитах %.2f Л (железо %.3f, Земля %.2f)  улетело %.2f Л  T>8000: %.4f макс %.0f' % (t, 2*np.pi/w/3.6 if w else 0, M[dk].sum()/ML, (M*(m == 1))[dk].sum()/max(1e-9, M[dk].sum()), M[dk & (np.arange(len(M)) < n1)].sum()/max(1e-9, M[dk].sum()), M[E > 0].sum()/ML, (T > 8000).mean(), np.percentile(T, 99.9))
    q = np.where((r > 2*RE) & (a[8]*1e6 > 900))[0]
    if len(q) > 40:
        P = cKDTree(X[q]).query_pairs(.36, output_type='ndarray'); import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; n, l = cc(sp.coo_matrix((np.ones(len(P)), (P[:, 0], P[:, 1])), (len(q), len(q))), False)
        for z in np.argsort(-np.bincount(l))[:3]:
            i = q[l == z]
            if len(i) < 60: continue
            mm = M[i].sum(); pp = (M[i, None]*X[i]).sum(0)/mm; u = (M[i, None]*V[i]).sum(0)/mm; near = np.linalg.norm(X - pp, axis=1) < .42*RE; mb = M[near].sum(); En = .5*u @ u - mu/np.linalg.norm(pp); hh = np.linalg.norm(np.cross(pp, u)); ec = np.sqrt(max(0, 1 + 2*En*hh*hh/mu**2)); A = -mu/2/En; s += '\n          сгусток %.2f Л, r %.1f, орбита %.1f × %.1f RE, e %.2f, железо %.4f, земного %.2f, T %.0f К' % (mb/ML, np.linalg.norm(pp)/RE, A*(1 - ec)/RE, A*(1 + ec)/RE, ec, M[i][m[i] == 1].sum()/mm, M[i][i < n1].sum()/mm, np.median(T[i]))
    print(s)
