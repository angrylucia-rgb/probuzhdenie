#!/usr/bin/env node
// Меню-прибор: проверка, что зубья входят во впадины и нигде не проходят друг сквозь друга. node tests/gears.js
const fs = require('fs'), path = require('path');
const G = new Function(fs.readFileSync(path.join(__dirname, '../src/modules/172-navi-gears.js'), 'utf8') + '; return GEARS;')();
const poly = (z, m, ins, phi, c) => G.rim(z, m, ins).map(([a, r]) => [c[0] + Math.sin(a + phi)*r, c[1] - Math.cos(a + phi)*r]);
const inside = (p, P) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++){ const [x, y] = P[i], [u, v] = P[j]; if ((y > p[1]) !== (v > p[1]) && p[0] < (u - x)*(p[1] - y)/(v - y) + x) q = !q; } return q; };
// глубина захода вершин A в тело B (для кольца тело — снаружи контура)
const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0])*x + (p[1] - a[1])*y)/(x*x + y*y))); return Math.hypot(p[0] - a[0] - x*t, p[1] - a[1] - y*t); };
const depth = (A, B, ring) => { let d = 0; for (const p of A){ if (inside(p, B) === !ring){ let m = 1e9; for (let i = 0, j = B.length - 1; i < B.length; j = i++) m = Math.min(m, seg(p, B[j], B[i])); d = Math.max(d, m); } } return d; };
let worst = 0, bad = 0; const lim = .012; const rec = (nm, d) => { if (d > worst) worst = d; if (d > lim){ bad++; if (bad < 8) console.log('пересечение', nm, d.toFixed(4)); } };
for (let i = 0; i < 90; i++){ const t = i*.0731, k = G.train(t), ring = poly(G.ZR, G.M, true, k.ring, [0, 0]), sun = poly(G.ZS, G.M, false, k.sun, [0, 0]);
  G.PL.forEach((a, j) => { const p = poly(G.ZP, G.M, false, k.pl[j], G.at(a, G.RPL)); rec('сателлит ' + j + ' — кольцо', depth(p, ring, true)); rec('сателлит ' + j + ' — солнце', Math.max(depth(p, sun), depth(sun, p))); });
  rec('звёздочка — кольцо', depth(poly(G.ZX, G.M, false, k.star, G.at(G.AX, G.RX)), ring, true));
  const w = G.watch(i*.37); let pr = w.esc; for (let j = 1; j <= G.NW; j++){ const A = poly(G.ZT, G.m2, false, pr, G.ARB[j - 1]), B = poly(G.ZW, G.m2, false, w.W[j - 1], G.ARB[j]); rec('часовой ход ' + j, Math.max(depth(A, B), depth(B, A))); pr = w.W[j - 1]; } }
// передаточные числа: 30° стрелки → 120°, −60°, 180°
const a = G.train(0), b = G.train(Math.PI/6), dg = x => Math.round(x*180/Math.PI*100)/100, R = [dg(b.pl[0] - a.pl[0]), dg(b.sun - a.sun), dg(b.star - a.star)];
console.log('на одну станцию: сателлит', R[0] + '°, центр', R[1] + '°, звёздочка', R[2] + '°; наибольшее касание', worst.toFixed(4), 'ед.');
const ok = !bad && R[0] === 120 && R[1] === -60 && R[2] === 180; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
