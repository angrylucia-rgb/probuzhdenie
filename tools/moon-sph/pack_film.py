# Кадры расчёта → две картинки без потерь: theia-film.webp (видимая поверхность, рукав, диск, Луна) и theia-cut.webp (срез по плоскости удара — ядра).
#   python3 pack_film.py каталог_кадров выход n_земли
# Частица — столбец картинки, кадр — две строки (младшие и старшие байты x, y, z в R, G, B) плюс строки температуры по три кадра в одной.
import sys, glob, json, os, numpy as np
from PIL import Image
D, OUT, n1 = sys.argv[1], sys.argv[2], int(sys.argv[3]); RE = 6.371; UN = .0015
def load(f):
    b = open(f, 'rb').read(); n = np.frombuffer(b, 'i4', 1)[0]; t = np.frombuffer(b, 'f8', 1, 4)[0]; a = np.frombuffer(b, 'f4', 10*n, 12).reshape(10, n); m = np.frombuffer(b, 'i4', 2*n, 12 + 40*n).reshape(2, n); o = np.argsort(m[1]); return t/3.6, a[:, o], m[0][o]
# температура: тепло сверх холодной кривой сжатия (та же, что в sph.c), К
def cold_tab():
    T = []
    for r0, a, b, A, B, E0 in ((3500, .5, 1.4, 1.31e11, 4.9e10, 5.5e8), (7800, .5, 1.5, 1.28e11, 1.05e11, 9.5e6)):
        R = np.arange(0, 30000, 5.); u = np.zeros_like(R); i0 = int(r0/5)
        for i in range(i0 + 1, len(R)): r = R[i] - 2.5; et = r/r0; mu = et - 1; P = (a + b/(u[i - 1]/(E0*et*et) + 1))*r*u[i - 1] + A*mu + B*mu*mu; u[i] = u[i - 1] + P/(r*r)*5
        T.append(u)
    return T
CT = cold_tab(); CV = (1000., 449.)
def temp(a, m):
    r = np.clip(a[8]*1e6, 0, 29990)/5; i = r.astype(int)
    q = np.where(m == 1, a[6]*1e6 - CT[1][i], a[6]*1e6 - CT[0][i]); cv = np.where(m == 1, CV[1], CV[0]); E1 = np.where(m == 1, 2.4e6, 4.5e6); E2 = np.where(m == 1, 8.67e6, 1.45e7)
    # испарение забирает тепло: между началом и концом кипения температура почти стоит (иначе нагретый пар вышел бы вдвое горячее)
    T1 = E1/cv; lo = np.minimum(q, E1)/cv; mid = np.clip((q - E1)/(E2 - E1), 0, 1)*1800; hi = np.maximum(0, q - E2)/(cv*1.6); return np.clip(lo + mid + hi, 0, 30000)
files = sorted(glob.glob(D + '/f*.bin')); TT = np.array([np.frombuffer(open(f, 'rb').read(12), 'f8', 1, 4)[0]/3.6 for f in files])
want = [-.3, -.2, -.1, *np.arange(-.0278, .72, .0417), *np.arange(.75, 2.0, .0834), *np.arange(2., 5.0, .167), *np.arange(5.0, 9.0, .334), *np.arange(9., 60, .75)]
idx = []; 
for w in want:
    i = int(np.abs(TT - w).argmin())
    if w <= TT[-1] + .1 and i not in idx: idx.append(i)
print('кадров', len(idx), 'из', len(files), 'до', TT[-1]); F = []
for i in idx:
    t, a, m = load(files[i]); x = a[:3].T.astype(float); fe = np.where((np.arange(len(m)) < n1) & (m == 1))[0]; c = np.median(x[fe], 0); k = fe[np.linalg.norm(x[fe] - c, axis=1) < 4.5]; c = x[k].mean(0); F.append((round(t, 4), (x - c)/RE, temp(a, m), a[8]*1e6))
n = len(m); M = float(load(files[0])[1][9].sum())
# --- что видно: частица хоть раз близко к поверхности (мало вещества над ней) или вне тел
G = 64; sph = np.array([[np.sqrt(1 - z*z)*np.cos(p), np.sqrt(1 - z*z)*np.sin(p), z] for z, p in zip(1 - (2*np.arange(3000) + 1)/3000, np.arange(3000)*2.39996)])
from scipy.spatial import cKDTree
seen = np.zeros(n); out = np.zeros(n, bool); sp = (4/3*np.pi/n1)**(1/3); S0 = cKDTree(sph)
for t, X, T, R in F:
    nb = cKDTree(X); 
    # «открытость»: центр масс соседей смещён от частицы — значит, она у края
    d, j = nb.query(X, 24, workers=-1); off = np.linalg.norm(X[j].mean(1) - X, axis=1)/d[:, -1]; op = off > .24; seen += op; out |= (np.linalg.norm(X, axis=1) > 1.35) & (np.arange(n) < n1)
orig = np.arange(n) >= n1; r_end = np.linalg.norm(F[-1][1], axis=1); arm = out | (orig & (np.max([np.linalg.norm(X, axis=1) for t, X, T, R in F if t > 1.5], axis=0) > 1.3))
A = np.where(arm)[0]; rng = np.random.RandomState(3); rest = np.where(~arm & (seen > 0))[0]; pr = np.minimum(seen[rest], 12); NB = int(sys.argv[4]) if len(sys.argv) > 4 else 9000; NA = int(sys.argv[5]) if len(sys.argv) > 5 else 6500
B = rng.choice(rest, min(NB, len(rest)), False, pr/pr.sum()); fA = 1.
if len(A) > NA: fA = NA/len(A); keep = r_end[A] > 1.6; pA = np.where(keep, 6., 1.); A = rng.choice(A, NA, False, pA/pA.sum())
print('рукав и диск', len(A), 'поверхность', len(B), 'из', len(rest)); P = np.concatenate([A, B]); sz = np.concatenate([np.full(len(A), sp/fA**(1/3)), np.full(len(B), sp*1.12*(len(rest)/len(B))**.5)])
def morton(X): 
    q = np.clip((X + 3)/6*1023, 0, 1023).astype(np.int64); k = np.zeros(len(X), np.int64)
    for b in range(10): 
        for c in range(3): k |= ((q[:, c] >> b) & 1) << (3*b + c)
    return k
def pack(P, sz, FR, name):
    K = len(P); mid = FR[min(len(FR) - 1, len(FR)//3)]; o = np.lexsort((morton(mid[1][P]), P >= n1)); P = P[o]; sz = sz[o]; Q = [np.clip(np.round(X[P]/UN), -32700, 32700).astype(np.int64) for t, X, T, R in FR]; rows = []
    for f, q in enumerate(Q):
        pd = 0 if f == 0 else Q[f - 1] if f == 1 else np.round(Q[f - 1] + (Q[f - 1] - Q[f - 2])*((FR[f][0] - FR[f - 1][0])/(FR[f - 1][0] - FR[f - 2][0]))).astype(np.int64)
        r = q - pd; r = ((r + 32768) & 65535) - 32768; z = np.where(r >= 0, 2*r, -2*r - 1) & 65535; rows.append((z & 255).astype('u1')); rows.append((z >> 8).astype('u1'))
    H = [(np.clip(np.round(np.sqrt(T[P]/12000)*127), 0, 127).astype('u1') << 1) | (R[P] > 900).astype('u1') for t, X, T, R in FR]   # младший бит: расплав (плотное) или пар
    while len(H) % 3: H.append(H[-1])
    for f in range(0, len(H), 3): rows.append(np.stack(H[f:f + 3], 1))
    st = np.stack([np.where(P >= n1, 255, 0), np.where(m[P] == 1, 255, 0), np.clip(np.round(sz/.12*255), 0, 255)], 1).astype('u1'); rows.append(st)
    im = np.stack(rows); Image.fromarray(im).save(f'{OUT}/{name}.webp', lossless=True, quality=100, method=6, exact=True); print(name, 'частиц', K, 'кадров', len(FR), 'байт', os.path.getsize(f'{OUT}/{name}.webp')); return dict(k=K, t=[round(float(q[0]), 4) for q in FR])
meta = dict(film=pack(P, sz, F, 'theia-film'), un=UN)
# срез: слой у плоскости удара
z0 = F[0][1][:, 2]; C = np.where(np.abs(z0) < .075)[0]; C = C if len(C) < 11000 else rng.choice(C, 11000, False); FC = [f for f in F if f[0] < 6.3]
meta['cut'] = pack(C, np.full(len(C), sp*1.12*(len(np.where(np.abs(z0) < .075)[0])/len(C))**.5), FC, 'theia-cut'); 
# Луна в последнем кадре: самый большой сгусток вне 3 радиусов Земли
X = F[-1][1]; k = np.where((np.linalg.norm(X, axis=1) > 3) & (F[-1][3] > 600))[0]; T = cKDTree(X[k]); nb = T.query_ball_point(X[k], .16); b = k[int(np.argmax([len(q) for q in nb]))]; q = np.where(np.linalg.norm(X - X[b], axis=1) < .5)[0]; c = X[q].mean(0); q = np.where(np.linalg.norm(X - c, axis=1) < .42)[0]; c = X[q].mean(0); meta['moon'] = [round(float(v), 3) for v in c]; print('Луна: частиц', len(q), 'место', c, 'радиус', np.percentile(np.linalg.norm(X[q] - c, axis=1), 90))
json.dump(meta, open(OUT + '/theia.json', 'w'), separators=(',', ':')); print('готово')
