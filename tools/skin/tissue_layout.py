# Слой «Ткани»: сосуды и нервы каналов кости с перемычками и двигательный нерв, ветвящийся по мышечным волокнам. Числа — из 179-tissue.js
import sys, json, math, numpy as np
from seglib import *
OUT = sys.argv[1]; S = Seg(); DS = .02; BOT = float(sys.argv[2]); ZF = lambda x: 2.10 + .20*math.sin(1.7*x + .5) + .07*math.sin(5*x); w = lambda x, y, k=.03: [x, y, ZF(x) + k]; wig = lambda y, a: a*math.sin(y*2.3) + a*.6*math.sin(y*5.1 + 1)
GO, RE, BL = 2, 0, 1; col = {}
for x0, k in ((-1.75, 1), (-3.85, .8), (-.12, .8)):
    for dx, r, ty, y1, z in ((0, .052*k, GO, 1.05 if k == 1 else .9, .045), (.085*k, .034*k, RE, .9, .03), (-.085*k, .036*k, BL, .9, .03)):
        P = [w(x0 + dx + wig(y + dx*9, .022), y, z) for y in np.linspace(BOT + .15, y1, 51)]; col[(x0, ty)] = S.add(spline(P, DS), r, 0, ty, 0)
def br(xa, ya, xb, yb, r, ty, sg, z=.045):
    P = [w(xa + (xb - xa)*t, ya + (yb - ya)*t + sg*.16*math.sin(t*math.pi) + .03*math.sin(t*14), z) for t in np.linspace(0, 1, 31)]; a = col[(xa, ty)]; ja = S.near(a, P[0]); P[0] = S.L[a]['X'][ja]; end = None
    if (xb, ty) in col: b = col[(xb, ty)]; jb = S.near(b, P[-1]); P[-1] = S.L[b]['X'][jb]; end = (b, jb)
    X = spline([P[0], *P[3:-3:3], P[-1]], DS); n = len(X); R = np.full(n, r); 
    if not end: R = r*np.linspace(1, .55, n)
    S.add(X, R, S.L[a]['L'][ja], ty, 0, 0, (a, ja), end)
c = -1.75; br(c, .05, -3.85, .32, .036, GO, 1); br(c, -1.35, -3.85, -1.05, .034, GO, -1); br(c, -.35, -.12, -.10, .036, GO, 1); br(c, -2.05, -.12, -1.75, .034, GO, -1); br(c, -.46, -.12, -.21, .020, RE, 1, .03); br(c, -1.46, -3.85, -1.16, .020, RE, -1, .03); br(-3.85, -.3, -4.9, -.05, .026, GO, 1); br(-3.85, -2.2, -4.9, -2.4, .026, GO, -1); br(-.12, -.9, .55, -.75, .026, GO, 1)
# двигательный нерв
RF = .445; FB = [[1.42 + k*.90, .62, .7 + .22*math.sin(k*2.1), k] for k in range(5)]
fp = lambda f, z: [f[0] + .10*math.sin(z*.55 + f[0]), f[1] + .10*math.sin(z*.7 + 1) - .030*max(0, z + 1)**2, z]
def tp(f, z, k=.045): p = fp(f, z); return [p[0], p[1] + RF + k, p[2]]
def nerve(pts, r0, r1, par=None, l0=0):
    if par is not None: j = S.near(par, pts[0]); pts = [S.L[par]['X'][j], *pts[1:]]; l0 = S.L[par]['L'][j]
    X = spline(pts, DS); R = r0 + (r1 - r0)*np.linspace(0, 1, len(X)); return S.add(X, R, l0, GO, 0, 0, (par, j) if par is not None else None)
A = nerve([[2.7, 1.55, -4.4], tp(FB[1], -3.0, .14), [2.85, 1.22, -1.7], tp(FB[2], -.6, .06), tp(FB[2], .3, .02)], .085, .040)
B = nerve([[2.85, 1.22, -1.7], [2.62, 1.21, -1.35], [2.30, 1.17, -1.0], tp(FB[1], -.3, .05), [1.86, 1.12, -.02], tp(FB[0], .15, .02)], .052, .028, A)
C = nerve([[2.76, 1.25, -2.3], [3.05, 1.25, -2.05], [3.6, 1.19, -1.75], tp(FB[3], -1.0, .06), [4.52, 1.12, -.68], tp(FB[4], -.4, .02)], .056, .028, A)
D = nerve([tp(FB[2], -.6, .06), [3.45, 1.13, -.35], [3.68, 1.09, 0], tp(FB[3], .45, .02)], .038, .024, A)
# концевая пластинка: веточки расходятся по волокну и чуть утолщены на концах
for k, f in ((A, 2), (B, 0), (C, 4), (D, 3)):
    X = S.L[k]['X']; e = X[-1]; T = X[-1] - X[-4]; T /= np.linalg.norm(T); r = S.L[k]['R'][-1]
    for q in range(6):
        a = (q + .5)/6*2*math.pi if q else 0; a = -2.0 + q*.8; ca, sa = math.cos(a), math.sin(a); d = T*ca + np.cross(T, [0, 1, 0])*sa; j = len(X) - 1 - (0 if abs(a) < .9 else 2); L = .15 + .03*math.sin(q*3)
        P = []
        for t in np.linspace(0, 1, 6): p = X[j] + d*L*t; c0 = fp(FB[f], p[2]); dx = p[0] - c0[0]; yy = c0[1] + math.sqrt(max(.01, (RF + .004)**2 - dx*dx)); p[1] = X[j][1]*(1 - t)**2 + yy*(1 - (1 - t)**2); P.append(p)
        Y = spline(P, .012); m = len(Y); q2 = np.linspace(0, 1, m); S.add(Y, r*.62*(1 - .35*q2) + .016*np.exp(-((q2 - 1)/.22)**2), S.L[k]['L'][j], GO, 0, 0, (k, j))
for i in range(4): S.add(spline([[fp(FB[i], z)[0] + .45, fp(FB[i], z)[1] + RF*.62 + .03*math.sin(k*2 + i), z] for k, z in enumerate(-4.4 + np.arange(6.))], DS), np.linspace(.034, .030, 2)[0], 0, RE)
S.save(OUT + '/tissue.seg'); json.dump({}, open(OUT + '/tissue.json', 'w')); print('ветвей', len(S.L))
