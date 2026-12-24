// Рождение Луны: расчёт гигантского столкновения методом сглаженных частиц (SPH) с собственной гравитацией.
// Своя программа, без сторонних библиотек. Уравнение состояния — Тиллотсон (железо, оливин), как в классических работах по теме.
//   gcc -Ofast -march=native -fopenmp sph.c -o sph -lm
//   ./sph relax out.bin N M(в массах Земли) Tпов время_с          — собрать и успокоить планету
//   ./sph run target.bin theia.bin out/ b v(в v_esc) часы шаг_кадра_с — столкновение
// Единицы: 1000 км, 1e24 кг, 1000 с → скорость 1 = 1 км/с; давление 1 = 1e24/(1e6·1e6) = 1e12/1e6… (см. PU)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
typedef float F;
// длина L=1e6 м, масса M=1e24 кг, время T=1e3 с. V=1e3 м/с. Энергия на кг: 1e6 Дж/кг. Плотность: 1e24/1e18=1e6 кг/м3. Давление: 1e6*1e6=1e12 Па. G=6.674e-11*1e24*1e6/1e18=66.74e-0
static const double GG = 66.743, RE = 6.371, ME = 5.972;
static const F EU = 1e-6f, DU = 1e-6f, PU = 1e-12f;
typedef struct { F r0, a, b, A, B, E0, Ev, Ec, al, be, cv; } Mat;   // в единицах кода
static Mat MT[2];
static void mats(void){
  // оливин (Marinova и др. 2011) и железо (Melosh 1989; Benz & Asphaug 1999)
  MT[0] = (Mat){ 3500*DU, .5f, 1.4f, 1.31e11f*PU, 4.9e10f*PU, 5.5e8f*EU, 4.5e6f*EU, 1.45e7f*EU, 5, 5, 1000*EU };
  MT[1] = (Mat){ 7800*DU, .5f, 1.5f, 1.28e11f*PU, 1.05e11f*PU, 9.5e6f*EU, 2.4e6f*EU, 8.67e6f*EU, 5, 5, 449*EU };
}
static inline void eos(const Mat *m, F r, F u, F *P, F *c){
  F et = r/m->r0, mu = et - 1, w0 = u/(m->E0*et*et) + 1, iw = 1/w0, g = m->a + m->b*iw;
  F Pc = g*r*u + m->A*mu + m->B*mu*mu;
  F dPc_r = m->a*u + m->b*u*iw*iw*(3*w0 - 2) + (m->A + 2*m->B*mu)/m->r0, dPc_u = m->a*r + m->b*r*iw*iw;
  F P1 = Pc, c1 = dPc_r + dPc_u*Pc/(r*r);
  if (et < 1 && u > m->Ev){
    F z = 1/et - 1, ez = expf(-m->be*z), e2 = expf(-m->al*z*z);
    F t = m->b*r*u*iw + m->A*mu*ez, Pe = m->a*r*u + t*e2;
    F dt = m->b*u*iw*iw*(3*w0 - 2) + m->A*ez*(1 + mu*m->be/(et*et))/m->r0;
    F dPe_r = m->a*u + e2*(dt + t*2*m->al*z/(et*et*m->r0)), dPe_u = m->a*r + m->b*r*iw*iw*e2, ce = dPe_r + dPe_u*Pe/(r*r);
    if (u >= m->Ec){ P1 = Pe; c1 = ce; } else { F k = (u - m->Ev)/(m->Ec - m->Ev); P1 = Pe*k + Pc*(1 - k); c1 = ce*k + c1*(1 - k); }
  }
  F cm = .25f*m->A/m->r0; if (et < 1) cm *= et; if (!(c1 > cm)) c1 = cm;
  *P = P1 > 0 ? P1 : 0; *c = sqrtf(c1);
}
// холодная кривая (энергия сжатия без тепла): таблица по плотности → температура
#define NC 4000
static F UC[2][NC]; static const F RMAX = 30000*DU;
static void cold(void){
  for (int m = 0; m < 2; m++){ double r0 = MT[m].r0, dr = RMAX/(double)NC; int i0 = r0/dr; UC[m][i0] = 0; double u = 0;
    for (int i = i0 + 1; i < NC; i++){ F P, c; double r = (i - .5)*dr; eos(&MT[m], r, u, &P, &c); u += P/(r*r)*dr; UC[m][i] = u; } for (int i = i0 - 1; i >= 0; i--) UC[m][i] = 0; }
}
static inline F ucold(int m, F r){ F x = r/RMAX*NC; int i = x; if (i < 0) i = 0; if (i > NC - 2) i = NC - 2; x -= i; if (x > 1) x = 1; return UC[m][i]*(1 - x) + UC[m][i + 1]*x; }
static inline F temp(int m, F r, F u){ return (u - ucold(m, r))/MT[m].cv; }   // К

// ---------- частицы ----------
static int N; static F *X, *Y, *Z, *VX, *VY, *VZ, *U_, *H, *RHO, *P_, *CS, *AX, *AY, *AZ, *DU_, *MS, *BAL, *VSG; static int *MA, *ID;
static F *tmpF; static int *tmpI;
#define ALF(p) p = aligned_alloc(64, ((size_t)n*4 + 127)/64*64)
static void allocN(int n){ N = n; ALF(X);ALF(Y);ALF(Z);ALF(VX);ALF(VY);ALF(VZ);ALF(U_);ALF(H);ALF(RHO);ALF(P_);ALF(CS);ALF(AX);ALF(AY);ALF(AZ);ALF(DU_);ALF(MS);ALF(BAL);ALF(VSG);ALF(MA);ALF(ID);ALF(tmpF);ALF(tmpI); }
static void permF(F *a, const int *o){
  #pragma omp parallel for
  for (int i = 0; i < N; i++) tmpF[i] = a[o[i]];
  memcpy(a, tmpF, N*4); }
static void permI(int *a, const int *o){ for (int i = 0; i < N; i++) tmpI[i] = a[o[i]]; memcpy(a, tmpI, N*4); }

// ---------- дерево (кривая Мортона, листья ≤ LEAF) ----------
#define LEAF 24
typedef struct { F x, y, z, m; F q[6]; F cx, cy, cz, hx, hy, hz; F hm; int a, n, c0, nc; F rm; } Node;   // c0 — первый ребёнок
static Node *ND; static int nN, capN; static unsigned long long *KEY; static int *ORD; static int *LF, nL;
static inline unsigned long long spread(unsigned long long v){ v &= 0x1fffff; v = (v | v << 32) & 0x1f00000000ffffULL; v = (v | v << 16) & 0x1f0000ff0000ffULL; v = (v | v << 8) & 0x100f00f00f00f00fULL; v = (v | v << 4) & 0x10c30c30c30c30c3ULL; v = (v | v << 2) & 0x1249249249249249ULL; return v; }
static void radix(void){ static unsigned long long *k2; static int *o2; static int cap; if (cap < N){ k2 = realloc(k2, 8L*N); o2 = realloc(o2, 4L*N); cap = N; }
  for (int s = 0; s < 64; s += 11){ int c[2049] = {0}; for (int i = 0; i < N; i++) c[((KEY[i] >> s) & 2047) + 1]++; for (int i = 0; i < 2048; i++) c[i + 1] += c[i]; for (int i = 0; i < N; i++){ int j = c[(KEY[i] >> s) & 2047]++; k2[j] = KEY[i]; o2[j] = ORD[i]; } unsigned long long *t = KEY; KEY = k2; k2 = t; int *q = ORD; ORD = o2; o2 = q; } }
static void fillNode(Node *d){   // снизу вверх
  if (d->nc == 0){ double m = 0, x = 0, y = 0, z = 0; F x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, hm = 0;
    for (int i = d->a; i < d->a + d->n; i++){ m += MS[i]; x += MS[i]*X[i]; y += MS[i]*Y[i]; z += MS[i]*Z[i]; x0 = fminf(x0, X[i]); x1 = fmaxf(x1, X[i]); y0 = fminf(y0, Y[i]); y1 = fmaxf(y1, Y[i]); z0 = fminf(z0, Z[i]); z1 = fmaxf(z1, Z[i]); hm = fmaxf(hm, H[i]); }
    d->m = m; d->x = x/m; d->y = y/m; d->z = z/m; d->cx = (x0 + x1)/2; d->cy = (y0 + y1)/2; d->cz = (z0 + z1)/2; d->hx = (x1 - x0)/2; d->hy = (y1 - y0)/2; d->hz = (z1 - z0)/2; d->hm = hm;
    F q[6] = {0}; for (int i = d->a; i < d->a + d->n; i++){ F a = X[i] - d->x, b = Y[i] - d->y, c = Z[i] - d->z, r2 = a*a + b*b + c*c, mm = MS[i]; q[0] += mm*(3*a*a - r2); q[1] += mm*(3*b*b - r2); q[2] += mm*(3*c*c - r2); q[3] += mm*3*a*b; q[4] += mm*3*a*c; q[5] += mm*3*b*c; } memcpy(d->q, q, sizeof q); }
  else { double m = 0, x = 0, y = 0, z = 0; F x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, hm = 0;
    for (int k = 0; k < d->nc; k++){ Node *c = ND + d->c0 + k; m += c->m; x += (double)c->m*c->x; y += (double)c->m*c->y; z += (double)c->m*c->z; x0 = fminf(x0, c->cx - c->hx); x1 = fmaxf(x1, c->cx + c->hx); y0 = fminf(y0, c->cy - c->hy); y1 = fmaxf(y1, c->cy + c->hy); z0 = fminf(z0, c->cz - c->hz); z1 = fmaxf(z1, c->cz + c->hz); hm = fmaxf(hm, c->hm); }
    d->m = m; d->x = x/m; d->y = y/m; d->z = z/m; d->cx = (x0 + x1)/2; d->cy = (y0 + y1)/2; d->cz = (z0 + z1)/2; d->hx = (x1 - x0)/2; d->hy = (y1 - y0)/2; d->hz = (z1 - z0)/2; d->hm = hm;
    F q[6] = {0}; for (int k = 0; k < d->nc; k++){ Node *c = ND + d->c0 + k; F a = c->x - d->x, b = c->y - d->y, e = c->z - d->z, r2 = a*a + b*b + e*e, mm = c->m; q[0] += c->q[0] + mm*(3*a*a - r2); q[1] += c->q[1] + mm*(3*b*b - r2); q[2] += c->q[2] + mm*(3*e*e - r2); q[3] += c->q[3] + mm*3*a*b; q[4] += c->q[4] + mm*3*a*e; q[5] += c->q[5] + mm*3*b*e; } memcpy(d->q, q, sizeof q); }
  F dx = fabsf(d->x - d->cx) + d->hx, dy = fabsf(d->y - d->cy) + d->hy, dz = fabsf(d->z - d->cz) + d->hz; d->rm = sqrtf(dx*dx + dy*dy + dz*dz);
}
static void tree(int sort){
  if (sort){ if (!KEY){ KEY = malloc(8L*N); ORD = malloc(4L*N); }
    F s = 0; for (int i = 0; i < N; i++) s = fmaxf(s, fmaxf(fabsf(X[i]), fmaxf(fabsf(Y[i]), fabsf(Z[i])))); s = s*1.0001f + 1e-6f; F k = 1048575.f/s;
    #pragma omp parallel for
    for (int i = 0; i < N; i++){ KEY[i] = spread((unsigned long long)((X[i] + s)*k)) | spread((unsigned long long)((Y[i] + s)*k)) << 1 | spread((unsigned long long)((Z[i] + s)*k)) << 2; ORD[i] = i; }
    radix(); F *L[] = { X, Y, Z, VX, VY, VZ, U_, H, RHO, P_, CS, AX, AY, AZ, DU_, MS, BAL, VSG }; for (int q = 0; q < 18; q++) permF(L[q], ORD); permI(MA, ORD); permI(ID, ORD);
    if (!ND){ capN = N + 1000; ND = malloc(sizeof(Node)*(size_t)capN); LF = malloc(4L*capN); }
    // построение вширь: дети одного узла лежат подряд
    nN = 1; nL = 0; ND[0].a = 0; ND[0].n = N; static int *lev; if (!lev) lev = malloc(4L*capN); lev[0] = 20;
    for (int d = 0; d < nN; d++){ Node *p = ND + d; p->nc = 0; p->c0 = 0; if (p->n <= LEAF || lev[d] < 0){ LF[nL++] = d; continue; }
      int sh = lev[d]*3, i = p->a, e = p->a + p->n; p->c0 = nN; for (int o = 0; o < 8; o++){ int j = i; int lo = i, hi = e; while (lo < hi){ int md = (lo + hi)/2; if (((KEY[md] >> sh) & 7) <= (unsigned)o) lo = md + 1; else hi = md; } j = lo; if (j > i){ ND[nN].a = i; ND[nN].n = j - i; lev[nN] = lev[d] - 1; nN++; p->nc++; } i = j; } }
  }
  for (int d = nN - 1; d >= 0; d--) fillNode(ND + d);
}
// ---------- ядро Вендланда C2, носитель 2h → пишем через H = радиус носителя ----------
static const F WN = 21.f/(2*(F)M_PI);   // W(q) = WN/H^3 (1-q)^4 (1+4q), q = r/H
static F THETA = .62f, NGB = 90;        // цель: H^3 · rho = NGB·m·3/(4π)
static double Epot;
#define MAXC 24000
static void density(void){
  #pragma omp parallel for schedule(dynamic, 16)
  for (int l = 0; l < nL; l++){ Node *g = ND + LF[l]; static __thread F cx[MAXC], cy[MAXC], cz[MAXC], cm[MAXC], vx[MAXC], vy[MAXC], vz[MAXC]; int st[512], sp, nc = 0;
    F hm = 0; for (int i = g->a; i < g->a + g->n; i++) hm = fmaxf(hm, H[i]);
    st[0] = 0; sp = 1; while (sp){ Node *d = ND + st[--sp]; F dx = fmaxf(0, fabsf(d->cx - g->cx) - d->hx - g->hx), dy = fmaxf(0, fabsf(d->cy - g->cy) - d->hy - g->hy), dz = fmaxf(0, fabsf(d->cz - g->cz) - d->hz - g->hz); if (dx*dx + dy*dy + dz*dz > hm*hm) continue; if (d->nc) for (int k = 0; k < d->nc; k++) st[sp++] = d->c0 + k; else for (int j = d->a; j < d->a + d->n && nc < MAXC; j++){ cx[nc] = X[j]; cy[nc] = Y[j]; cz[nc] = Z[j]; cm[nc] = MS[j]; vx[nc] = VX[j]; vy[nc] = VY[j]; vz[nc] = VZ[j]; nc++; } }
    for (int i = g->a; i < g->a + g->n; i++){ F x = X[i], y = Y[i], z = Z[i], ih = 1/H[i], s = 0; F dv = 0, w1 = 0, w2 = 0, w3 = 0, ux = VX[i], uy = VY[i], uz = VZ[i];
      #pragma omp simd reduction(+:s,dv,w1,w2,w3)
      for (int j = 0; j < nc; j++){ F a = x - cx[j], b = y - cy[j], c = z - cz[j], r = sqrtf(a*a + b*b + c*c + 1e-20f), q = r*ih, t = q < 1 ? 1 - q : 0, t3 = t*t*t; s += cm[j]*t3*t*(1 + 4*q); F gw = -20*t3*cm[j]; F p = ux - vx[j], o = uy - vy[j], w = uz - vz[j]; dv += gw*(p*a + o*b + w*c); w1 += gw*(o*c - w*b); w2 += gw*(w*a - p*c); w3 += gw*(p*b - o*a); }
      F h3 = WN*ih*ih*ih; RHO[i] = s*h3; F f = h3*ih*ih/RHO[i]; dv = fabsf(dv*f); F cu = sqrtf(w1*w1 + w2*w2 + w3*w3)*f; eos(&MT[MA[i]], RHO[i], U_[i], P_ + i, CS + i); BAL[i] = dv/(dv + cu + 1e-4f*CS[i]*ih*2); } }
}
static F HMAX = 2.2f;
static void newH(void){
  #pragma omp parallel for
  for (int i = 0; i < N; i++){ F t = cbrtf(NGB*MS[i]*.2387324f/RHO[i]); F h = .5f*(H[i] + t); if (h > 1.25f*H[i]) h = 1.25f*H[i]; if (h > HMAX) h = HMAX; H[i] = h; } }
static void forces(void){ double E = 0;
  #pragma omp parallel for schedule(dynamic, 16) reduction(+:E)
  for (int l = 0; l < nL; l++){ Node *g = ND + LF[l]; static __thread F b[14][MAXC], nx[MAXC], ny[MAXC], nz[MAXC], nm[MAXC], nq[6][MAXC], px[MAXC], py[MAXC], pz[MAXC], pm[MAXC], pe[MAXC]; int st[512], sp, nc = 0, nn = 0, np = 0;
    F hm = 0; for (int i = g->a; i < g->a + g->n; i++) hm = fmaxf(hm, H[i]);
    // соседи: взаимно (r < max(Hi, Hj))
    st[0] = 0; sp = 1; while (sp){ Node *d = ND + st[--sp]; F dx = fmaxf(0, fabsf(d->cx - g->cx) - d->hx - g->hx), dy = fmaxf(0, fabsf(d->cy - g->cy) - d->hy - g->hy), dz = fmaxf(0, fabsf(d->cz - g->cz) - d->hz - g->hz), hh = fmaxf(hm, d->hm); if (dx*dx + dy*dy + dz*dz > hh*hh) continue; if (d->nc) for (int k = 0; k < d->nc; k++) st[sp++] = d->c0 + k; else for (int j = d->a; j < d->a + d->n && nc < MAXC; j++){ b[0][nc] = X[j]; b[1][nc] = Y[j]; b[2][nc] = Z[j]; b[3][nc] = VX[j]; b[4][nc] = VY[j]; b[5][nc] = VZ[j]; b[6][nc] = MS[j]; F ih = 1/H[j]; b[7][nc] = ih; b[8][nc] = -20*WN*ih*ih*ih*ih*ih*.5f; b[9][nc] = P_[j]/(RHO[j]*RHO[j]); b[10][nc] = CS[j]; b[11][nc] = RHO[j]; b[12][nc] = BAL[j]; b[13][nc] = H[j]; nc++; } }
    // гравитация: узлы и ближние частицы
    st[0] = 0; sp = 1; while (sp){ Node *d = ND + st[--sp]; F dx = fmaxf(0, fabsf(d->x - g->cx) - g->hx), dy = fmaxf(0, fabsf(d->y - g->cy) - g->hy), dz = fmaxf(0, fabsf(d->z - g->cz) - g->hz), r2 = dx*dx + dy*dy + dz*dz; F rr = d->rm/THETA; if (r2 > rr*rr && r2 > d->hm*d->hm*.25f){ nx[nn] = d->x; ny[nn] = d->y; nz[nn] = d->z; nm[nn] = d->m; for (int k = 0; k < 6; k++) nq[k][nn] = d->q[k]; nn++; } else if (d->nc) for (int k = 0; k < d->nc; k++) st[sp++] = d->c0 + k; else for (int j = d->a; j < d->a + d->n && np < MAXC; j++){ px[np] = X[j]; py[np] = Y[j]; pz[np] = Z[j]; pm[np] = MS[j]; F e = .35f*fminf(H[j], .6f); pe[np] = e*e*.5f; np++; } }
    for (int i = g->a; i < g->a + g->n; i++){ F x = X[i], y = Y[i], z = Z[i], ax = 0, ay = 0, az = 0, ph = 0;
      #pragma omp simd reduction(+:ax,ay,az,ph)
      for (int j = 0; j < nn; j++){ F a = nx[j] - x, bb = ny[j] - y, c = nz[j] - z, r2 = a*a + bb*bb + c*c, i2 = 1/r2, i1 = sqrtf(i2), i3 = i1*i2, i5 = i3*i2; F qx = nq[0][j]*a + nq[3][j]*bb + nq[4][j]*c, qy = nq[3][j]*a + nq[1][j]*bb + nq[5][j]*c, qz = nq[4][j]*a + nq[5][j]*bb + nq[2][j]*c, rq = (qx*a + qy*bb + qz*c)*i2; F s = nm[j]*i3 + 2.5f*rq*i5; ax += s*a - qx*i5; ay += s*bb - qy*i5; az += s*c - qz*i5; ph += nm[j]*i1 + .5f*rq*i3; }
      F ei = .35f*fminf(H[i], .6f); ei = ei*ei*.5f;
      #pragma omp simd reduction(+:ax,ay,az,ph)
      for (int j = 0; j < np; j++){ F a = px[j] - x, bb = py[j] - y, c = pz[j] - z, r2 = a*a + bb*bb + c*c + ei + pe[j], i1 = 1/sqrtf(r2), i3 = i1*i1*i1*pm[j]; ax += a*i3; ay += bb*i3; az += c*i3; ph += pm[j]*i1; }
      ph -= MS[i]/sqrtf(2*ei); E -= .5*GG*ph*MS[i]; ax *= GG; ay *= GG; az *= GG;
      F ih = 1/H[i], wi = -20*WN*ih*ih*ih*ih*ih*.5f, pi = P_[i]/(RHO[i]*RHO[i]), ci = CS[i], ri = RHO[i], bi = BAL[i], hi = H[i], ux = VX[i], uy = VY[i], uz = VZ[i], du = 0, vs = 0;
      #pragma omp simd reduction(+:ax,ay,az,du) reduction(max:vs)
      for (int j = 0; j < nc; j++){ F a = x - b[0][j], bb = y - b[1][j], c = z - b[2][j], r2 = a*a + bb*bb + c*c, r = sqrtf(r2 + 1e-20f), q1 = 1 - r*ih, q2 = 1 - r*b[7][j]; q1 = q1 > 0 ? q1 : 0; q2 = q2 > 0 ? q2 : 0; F g1 = wi*q1*q1*q1, g2 = b[8][j]*q2*q2*q2, gw = g1 + g2;   // среднее градиентов; вектор = gw·r
        F p = ux - b[3][j], o = uy - b[4][j], w = uz - b[5][j], vr = p*a + o*bb + w*c, hb = .25f*(hi + b[13][j]), mu = vr < 0 ? hb*vr/(r2 + .01f*hb*hb) : 0, cb = .5f*(ci + b[10][j]), pv = mu*(-1.5f*cb + 3*mu)*.5f*(bi + b[12][j])/(.5f*(ri + b[11][j]));
        F m = b[6][j], s = m*(pi + b[9][j] + pv)*gw; ax -= s*a; ay -= s*bb; az -= s*c; du += m*(pi + .5f*pv)*gw*vr; F sg = gw != 0 ? ci + b[10][j] - 3*mu : 0; vs = vs > sg ? vs : sg; }
      AX[i] = ax; AY[i] = ay; AZ[i] = az; DU_[i] = du; VSG[i] = vs; } }
  Epot = E; }
static F stepDt(void){ F d = 1e9;
  #pragma omp parallel for reduction(min:d)
  for (int i = 0; i < N; i++){ F v = VSG[i] > CS[i] ? VSG[i] : CS[i]; F a = .30f*H[i]/v; F g = sqrtf(AX[i]*AX[i] + AY[i]*AY[i] + AZ[i]*AZ[i]) + 1e-9f; F b = .2f*sqrtf(.5f*H[i]/g); F e = DU_[i] < 0 ? .3f*U_[i]/(-DU_[i] + 1e-12f) : 1e9f; if (e < .2f*a) e = .2f*a; d = fminf(d, fminf(a, fminf(b, e))); } return d; }
static void save(const char *f, double t){ FILE *o = fopen(f, "wb"); fwrite(&N, 4, 1, o); fwrite(&t, 8, 1, o); F *L[] = { X, Y, Z, VX, VY, VZ, U_, H, RHO, MS }; for (int k = 0; k < 10; k++) fwrite(L[k], 4, N, o); fwrite(MA, 4, N, o); fwrite(ID, 4, N, o); fclose(o); }
static int loadP(const char *f, F **L, int **I){ FILE *o = fopen(f, "rb"); int n; double t; if (!o){ perror(f); exit(1); } if (fread(&n, 4, 1, o) != 1 || fread(&t, 8, 1, o) != 1) exit(1); for (int k = 0; k < 10; k++){ L[k] = malloc(4L*n); if (fread(L[k], 4, n, o) != (size_t)n) exit(1); } for (int k = 0; k < 2; k++){ I[k] = malloc(4L*n); if (fread(I[k], 4, n, o) != (size_t)n) exit(1); } fclose(o); return n; }
static void diag(double t, double dt, int st){ double ek = 0, ei = 0, lz = 0, px = 0, py = 0; F rm = 0, um = 0; for (int i = 0; i < N; i++){ ek += .5*MS[i]*(VX[i]*VX[i] + VY[i]*VY[i] + VZ[i]*VZ[i]); ei += MS[i]*U_[i]; lz += MS[i]*(X[i]*VY[i] - Y[i]*VX[i]); px += MS[i]*VX[i]; py += MS[i]*VY[i]; rm = fmaxf(rm, RHO[i]); um = fmaxf(um, temp(MA[i], RHO[i], U_[i])); }
  printf("t %.3f ч шаг %d dt %.2f с  E %.3f (k %.2f u %.2f g %.2f)  L/Lem %.4f  p %.1e %.1e  rho %.0f T %.0f\n", t/3.6, st, dt*1000, ek + ei + Epot, ek, ei, Epot, lz/34.93, px, py, rm*1e6, um); fflush(stdout); }
// ---------- планета: слоистое гидростатическое равновесие ----------
static double pMass(double rc, double fe, double Ts, double M, double *R, double *rr, double *mr, double *rhor, double *ur, int *mat, int *nr);
static double uAd(int m, double rho, double Ts){ // тепло вдоль адиабаты: T ~ Ts·(rho/rho0)^1.0 (мантия), ядро горячее
  double x = rho/MT[m].r0; return ucold(m, rho) + MT[m].cv*Ts*pow(x > 1 ? x : 1, m ? 1.2 : 1.0)*(m ? 1.9 : 1); }
static double rhoP(int m, double P, double Ts){ double a = MT[m].r0*.8, b = RMAX*.98; for (int k = 0; k < 60; k++){ double r = .5*(a + b); F p, c; eos(&MT[m], r, uAd(m, r, Ts), &p, &c); if (p < P) a = r; else b = r; } return .5*(a + b); }
static double pMass(double Pc, double fe, double Ts, double M, double *R, double *rr, double *mr, double *rhor, double *ur, int *mat, int *nr){
  double r = 0, m = 0, P = Pc, dr = .004; int n = 0; while (P > 1e-6 && n < 5000 && m < 3*M){ int q = m < fe*M; double rho = rhoP(q, P, Ts); rr[n] = r; mr[n] = m; rhor[n] = rho; ur[n] = uAd(q, rho, Ts); mat[n++] = q; double r2 = r + dr, dm = 4./3*M_PI*(r2*r2*r2 - r*r*r)*rho; P -= GG*(m + .5*dm)/((r + .5*dr)*(r + .5*dr))*rho*dr; m += dm; r = r2; } rr[n] = r; mr[n] = m; rhor[n] = rhor[n - 1]; ur[n] = ur[n - 1]; mat[n] = mat[n - 1]; *nr = n; *R = r; return m; }
int main(int c, char **v){ mats(); cold(); if (c < 2) return 1;
  if (!strcmp(v[1], "eos")){ for (double r = 1000; r < 16000; r += 1000){ F p, s, p2, s2; eos(&MT[0], r*DU, 5, &p, &s); eos(&MT[1], r*DU, 5, &p2, &s2); printf("%.0f  оливин P %.3g ГПа c %.2f uc %.3f | железо P %.3g c %.2f uc %.3f\n", r, p*1000, s, ucold(0, r*DU), p2*1000, s2, ucold(1, r*DU)); } return 0; }
  if (!strcmp(v[1], "relax")){ int n = atoi(v[3]); double M = atof(v[4])*ME, Ts = atof(v[5]), T = atof(v[6])/1000, fe = .30; static double rr[6000], mr[6000], rh[6000], ur[6000]; static int mt[6000]; int nr; double R, a = .001, b = 3;
    for (int k = 0; k < 50; k++){ double p = .5*(a + b); if (pMass(p, fe, Ts, M, &R, rr, mr, rh, ur, mt, &nr) < M) a = p; else b = p; }
    printf("масса %.4f ME радиус %.0f км давл. в центре %.0f ГПа плотн. %.0f..%.0f T центра %.0f\n", M/ME, R*1000, a*1000, rh[0]*1e6, rh[nr - 1]*1e6, temp(1, rh[0], ur[0]));
    allocN(n); double m1 = M/n; int i = 0, k = 0; double off = 0; // оболочки: в каждой столько частиц, чтобы расстояние по поверхности = толщине
    int nfe = lround(fe*n); while (i < n){ int q = i < nfe; int lim = q ? nfe : n; double m0 = i*m1; while (k < nr && mr[k] < m0) k++; double r0 = i ? rr[k] : 0, rho = rh[k]; double d = cbrt(m1/rho); int ns = i == 0 ? 1 : 0; if (!ns){ double rmid = r0 + d*.5; ns = lround(4*M_PI*rmid*rmid*d*rho/m1); if (ns < 6) ns = 6; if (i + ns > lim - ns/3) ns = lim - i; } double mh = (i + ns*.5)*m1; int k2 = k; while (k2 < nr && mr[k2] < mh) k2++; double f = k2 ? (mh - mr[k2 - 1])/(mr[k2] - mr[k2 - 1]) : 0, rs = k2 ? rr[k2 - 1] + f*(rr[k2] - rr[k2 - 1]) : 0; if (ns == 1) rs = 0;
      off += 1.7; double ca = cos(off*1.3), sa = sin(off*1.3); for (int j = 0; j < ns; j++){ double z = 1 - (2*j + 1.)/ns, s = sqrt(1 - z*z), p = j*2.399963229728653 + off; double x = s*cos(p), y = s*sin(p); double y2 = y*ca - z*sa, z2 = y*sa + z*ca; X[i] = rs*x; Y[i] = rs*y2; Z[i] = rs*z2; VX[i] = VY[i] = VZ[i] = 0; MS[i] = m1; MA[i] = q; ID[i] = i; int kk = k2 < nr ? k2 : nr - 1; U_[i] = ur[kk]; RHO[i] = rh[kk]; H[i] = cbrt(NGB*m1*.2387324/RHO[i]); i++; } }
    double t = 0; int st = 0; tree(1); for (int q = 0; q < 6; q++){ density(); newH(); tree(0); } density(); forces(); double w0 = omp_get_wtime();
    while (t < T){ double dt = stepDt(); double kv = exp(-dt/(t < T*.7 ? .12 : 1.2));
      #pragma omp parallel for
      for (int j = 0; j < N; j++){ VX[j] = (VX[j] + AX[j]*dt)*kv; VY[j] = (VY[j] + AY[j]*dt)*kv; VZ[j] = (VZ[j] + AZ[j]*dt)*kv; X[j] += VX[j]*dt; Y[j] += VY[j]*dt; Z[j] += VZ[j]*dt;
        double e = uAd(MA[j], RHO[j], Ts); U_[j] = e; }   // держим заданный тепловой профиль, пока планета успокаивается
      newH(); tree(st % 8 == 0); density(); forces(); t += dt; st++; if (st % 100 == 0){ diag(t, dt, st); printf("   %.3f с/шаг\n", (omp_get_wtime() - w0)/st); } }
    double cx = 0, cy = 0, cz = 0, ux = 0, uy = 0, uz = 0; for (int j = 0; j < N; j++){ cx += X[j]; cy += Y[j]; cz += Z[j]; ux += VX[j]; uy += VY[j]; uz += VZ[j]; } for (int j = 0; j < N; j++){ X[j] -= cx/N; Y[j] -= cy/N; Z[j] -= cz/N; VX[j] -= ux/N; VY[j] -= uy/N; VZ[j] -= uz/N; } save(v[2], 0); return 0; }
  if (!strcmp(v[1], "run") || !strcmp(v[1], "cont")){ int ct = v[1][0] == 'c'; F *A[10], *B[10]; int *I[2], *J[2]; double t, Tend, fr; const char *out; int k = 0;
    if (!ct){ int n1 = loadP(v[2], A, I), n2 = loadP(v[3], B, J); out = v[4]; double bb = atof(v[5]), vv = atof(v[6]); Tend = atof(v[7])*3.6; fr = atof(v[8])/1000; double pre = c > 9 ? atof(v[9])*3.6 : 1.0*3.6; allocN(n1 + n2); F *L[] = { X, Y, Z, VX, VY, VZ, U_, H, RHO, MS };
      for (int q = 0; q < 10; q++){ memcpy(L[q], A[q], 4L*n1); memcpy(L[q] + n1, B[q], 4L*n2); } memcpy(MA, I[0], 4L*n1); memcpy(MA + n1, J[0], 4L*n2); for (int j = 0; j < N; j++) ID[j] = j;
      double M1 = 0, M2 = 0; F *q1 = malloc(4L*n1), *q2 = malloc(4L*n2); for (int j = 0; j < n1; j++){ M1 += MS[j]; q1[j] = sqrtf(X[j]*X[j] + Y[j]*Y[j] + Z[j]*Z[j]); } for (int j = 0; j < n2; j++){ int e = j + n1; M2 += MS[e]; q2[j] = sqrtf(X[e]*X[e] + Y[e]*Y[e] + Z[e]*Z[e]); }
      int cmp(const void *a, const void *b){ F x = *(F*)a, y = *(F*)b; return x < y ? -1 : x > y; } qsort(q1, n1, 4, cmp); qsort(q2, n2, 4, cmp); double R1 = q1[(int)(n1*.995)], R2 = q2[(int)(n2*.995)], S = R1 + R2, mu = GG*(M1 + M2), ve = sqrt(2*mu/S), vc = vv*ve;
      // касание: относительная скорость vc, параметр удара bb (sin угла); откатываем движение двух тел назад на pre секунд
      double x = S*sqrt(1 - bb*bb), y = S*bb, z1 = -vc, z2 = 0; double tt = 0, h = -1e-3; while (tt < pre){ for (int s = 0; s < 1; s++){ double r = sqrt(x*x + y*y), a = -mu/(r*r*r); z1 += .5*h*a*x; z2 += .5*h*a*y; x += h*z1; y += h*z2; r = sqrt(x*x + y*y); a = -mu/(r*r*r); z1 += .5*h*a*x; z2 += .5*h*a*y; } tt -= h; }
      double f1 = M1/(M1 + M2), f2 = M2/(M1 + M2); for (int j = 0; j < n1; j++){ X[j] -= f2*x; Y[j] -= f2*y; VX[j] -= f2*z1; VY[j] -= f2*z2; } for (int j = n1; j < N; j++){ X[j] += f1*x; Y[j] += f1*y; VX[j] += f1*z1; VY[j] += f1*z2; }
      printf("R1 %.0f R2 %.0f км v_esc %.3f v %.3f км/с b %.3f N %d+%d старт %.2f ч до касания, расстояние %.1f RE\n", R1*1000, R2*1000, ve, vc, bb, n1, n2, pre/3.6, sqrt(x*x + y*y)/RE); t = -pre; }
    else { int n1 = loadP(v[2], A, I); out = v[3]; Tend = atof(v[4])*3.6; fr = atof(v[5])/1000; allocN(n1); F *L[] = { X, Y, Z, VX, VY, VZ, U_, H, RHO, MS }; for (int q = 0; q < 10; q++) memcpy(L[q], A[q], 4L*n1); memcpy(MA, I[0], 4L*n1); memcpy(ID, I[1], 4L*n1); FILE *o = fopen(v[2], "rb"); int nn; fread(&nn, 4, 1, o); fread(&t, 8, 1, o); fclose(o); k = atoi(v[6]); }
    double nf = ct ? t + fr : t; int st = 0; tree(1); for (int q = 0; q < 4; q++){ density(); newH(); tree(0); } density(); forces(); double w0 = omp_get_wtime(); char fn[400];
    F *VPX = malloc(4L*N), *VPY = malloc(4L*N), *VPZ = malloc(4L*N);
    while (t < Tend){ if (t >= nf - 1e-9){ snprintf(fn, 400, "%s/f%04d.bin", out, k++); save(fn, t); nf += fr; }
      double dt = stepDt(); if (t + dt > nf) dt = nf - t + 1e-7; F d = dt, hd = .5*dt;
      #pragma omp parallel for
      for (int j = 0; j < N; j++){ VX[j] += AX[j]*hd; VY[j] += AY[j]*hd; VZ[j] += AZ[j]*hd; U_[j] += DU_[j]*hd; if (U_[j] < 1e-3f) U_[j] = 1e-3f; X[j] += VX[j]*d; Y[j] += VY[j]*d; Z[j] += VZ[j]*d; VX[j] += AX[j]*hd; VY[j] += AY[j]*hd; VZ[j] += AZ[j]*hd; U_[j] += DU_[j]*hd; if (U_[j] < 1e-3f) U_[j] = 1e-3f; P_[j] = AX[j]; RHO[j] = RHO[j]; }
      // предсказание сделано со старым ускорением; после пересчёта — поправка на половину шага
      F *a0 = VPX, *a1 = VPY, *a2 = VPZ; int srt = st % 4 == 0; if (srt){ tree(1); } memcpy(a0, AX, 4L*N); memcpy(a1, AY, 4L*N); memcpy(a2, AZ, 4L*N); static F *u0; if (!u0) u0 = malloc(4L*N); memcpy(u0, DU_, 4L*N); newH(); tree(0); density(); forces();
      #pragma omp parallel for
      for (int j = 0; j < N; j++){ VX[j] += (AX[j] - a0[j])*hd; VY[j] += (AY[j] - a1[j])*hd; VZ[j] += (AZ[j] - a2[j])*hd; U_[j] += (DU_[j] - u0[j])*hd; if (U_[j] < 1e-3f) U_[j] = 1e-3f; }
      t += dt; st++; if (st % 200 == 0){ diag(t, dt, st); printf("   %.3f с/шаг\n", (omp_get_wtime() - w0)/st); fflush(stdout); } }
    snprintf(fn, 400, "%s/f%04d.bin", out, k); save(fn, t); return 0; }
  return 0; }
