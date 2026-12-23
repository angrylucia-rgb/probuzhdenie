/* ---------- FORM: гладкие изогнутые трубки и бесшовные разветвления (проба, в сайт не входит) ----------
   1. Ось. Ломаная из плотных точек; relax() распрямляет изгибы, радиус которых меньше толщины (иначе стенка выворачивается).
   2. Трубка. Одна непрерывная сетка на всю ветвь от корня до кончика; рамка сечения переносится без скручивания.
      s — «пройденный путь в толщинах» (∫dl/r): узор коры не меняет масштаб скачком, когда ветвь тоньше.
   3. Развилка. Боковая ветвь не втыкается в ствол, а вырастает из него воротником: каждая линия её поверхности
      сползает по поверхности ПЛАВНОГО объединения (smooth union) обеих трубок, пока влияние ветви не станет нулём.
      Там воротник совпадает со стволом и положением, и нормалью; узор и цвет перетекают по весу w. */
const FORM = (() => {
  const add = (a, b, k = 1) => [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2],
    cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v)*t), cl = (v, a, b) => Math.min(b, Math.max(a, v));
  // pts: [{p, r, ...}] → равный шаг ds; mark — номера узлов, которые надо знать и после пересчёта
  function resample(p, r, ds, mark = []){
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + len(sub(p[i], p[i - 1]))); const T = L[L.length - 1], n = Math.max(4, Math.round(T/ds)), P = [], R = []; let j = 0;
    for (let i = 0; i <= n; i++){ const l = T*i/n; while (j < L.length - 2 && L[j + 1] < l) j++; const f = cl((l - L[j])/((L[j + 1] - L[j]) || 1), 0, 1); P.push(mix(p[j], p[j + 1], f)); R.push(r[j] + (r[j + 1] - r[j])*f); }
    return { P, R, ds: T/n, mark: mark.map(m => Math.round(L[m]/T*n)) };
  }
  // изгиб не круче, чем q толщин; pin — сколько первых точек не трогать
  function relax(P, R, q = 1.9, it = 260, pin = 1){
    const n = P.length; let C = P.map(v => v.slice());
    for (let k = 0; k < it; k++){ const N = C.map(v => v), W = new Float32Array(n); let bad = 0;
      for (let i = 1; i < n - 1; i++){ const a = sub(C[i], C[i - 1]), b = sub(C[i + 1], C[i]), la = len(a), lb = len(b), c = cl(dot(a, b)/(la*lb || 1), -1, 1), ang = Math.acos(c), rho = (la + lb)/2/Math.max(ang, 1e-4), ex = q*R[i]/rho; if (ex > 1){ bad++; const m = Math.ceil(R[i]/Math.max(la, 1e-4)) + 1; for (let j = Math.max(1, i - m); j <= Math.min(n - 2, i + m); j++) W[j] = Math.max(W[j], cl((ex - 1)*1.2, .12, 1)); } }
      if (!bad) break; for (let i = Math.max(1, pin); i < n - 1; i++) if (W[i]) N[i] = mix(C[i], mix(C[i - 1], C[i + 1], .5), W[i]); C = N; }
    return C;
  }
  // ветви расходятся: точки оси отталкиваются от чужих осей ob: [{c, i0, i1, free}], пока зазор меньше gap толщин; ближе free к развилке не трогаем
  function repel(P, R, ds, ob, gap = 1.6, it = 5){
    const n = P.length; let C = P.map(v => v.slice());
    for (let k = 0; k < it; k++){ let any = false; const M = C.map(() => [0, 0, 0]); for (let i = 2; i < n; i++) for (const o of ob){ if (i*ds < o.free) continue; const h = dist(o.c, C[i], o.i0, o.i1), need = R[i]*(1 + gap) - (h.d); if (need > 0 && h.d < need + R[i]){ any = true; const d = dirAt(o.c, h, C[i]); M[i] = add(M[i], d, need*.7); } }
      if (!any) break; for (let q = 0; q < 14; q++) for (let i = 1; i < n - 1; i++) M[i] = mix(M[i], mix(M[i - 1], M[i + 1], .5), .6); M[0] = [0, 0, 0]; C = C.map((p, i) => add(p, M[i], Math.min(1, i/6))); C = relax(C, R, 2.1, 60, 1); }
    return C;
  }
  function smoothR(R, m){ let A = R.slice(); for (let k = 0; k < m; k++){ const B = A.slice(); for (let i = 1; i < A.length - 1; i++) B[i] = (A[i - 1] + 2*A[i] + A[i + 1])/4; A = B; } return A; }
  // рамка без скручивания (двойное отражение) и путь в толщинах
  function chain(P, R, o = {}){
    const n = P.length, T = P.map((p, i) => nrm(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]))), U = [], V = [], S = [o.s0 || 0], L = [o.l0 || 0];
    let u = o.u || (Math.abs(T[0][2]) < .9 ? [0, 0, 1] : [1, 0, 0]); u = nrm(add(u, T[0], -dot(u, T[0]))); U.push(u); V.push(cross(T[0], u));
    for (let i = 1; i < n; i++){ const v1 = sub(P[i], P[i - 1]), c1 = dot(v1, v1) || 1, rL = add(u, v1, -2/c1*dot(v1, u)), tL = add(T[i - 1], v1, -2/c1*dot(v1, T[i - 1])), v2 = sub(T[i], tL), c2 = dot(v2, v2); u = c2 > 1e-12 ? add(rL, v2, -2/c2*dot(v2, rL)) : rL; u = nrm(add(u, T[i], -dot(u, T[i]))); U.push(u); V.push(cross(T[i], u)); const l = Math.sqrt(c1); L.push(L[i - 1] + l); S.push(S[i - 1] + l/((R[i] + R[i - 1])/2 + 1e-3)); }
    return { P, R, T, U, V, S, L, n };
  }
  // расстояние до поверхности ветви (только участок i0…i1), заодно — ближайшее место на оси
  function dist(c, p, i0, i1){
    let bd = 1e9, bi = 0, bf = 0; for (let i = i0; i < i1; i++){ const a = c.P[i], b = c.P[i + 1], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], f = cl((px*x + py*y + pz*z)/(x*x + y*y + z*z || 1), 0, 1), d = Math.hypot(px - x*f, py - y*f, pz - z*f) - (c.R[i] + (c.R[i + 1] - c.R[i])*f); if (d < bd){ bd = d; bi = i; bf = f; } }
    return { d: bd, i: bi, f: bf };
  }
  const dirAt = (c, h, p) => { const q = mix(c.P[h.i], c.P[h.i + 1], h.f); return nrm(sub(p, q)); };
  const uvAt = (c, h, p) => { const n = dirAt(c, h, p), a = dot(n, c.U[h.i]), b = dot(n, c.V[h.i]), l = Math.hypot(a, b) || 1; return [a/l, b/l, c.S[h.i] + (c.S[h.i + 1] - c.S[h.i])*h.f, c.L[h.i] + (c.L[h.i + 1] - c.L[h.i])*h.f]; };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0)/k; return [Math.min(a, b) - h*h*h*k/6, h]; };
  // буферы: положение, нормаль, A = (cos, sin, s, l) своей коры, B = то же у ствола, M = (вес ствола, толщина, номер ветви, номер ствола)
  const buf = () => ({ pos: [], nor: [], A: [], B: [], M: [], idx: [] });
  const vtx = (g, p, n, a, b, m) => { g.pos.push(...p); g.nor.push(...n); g.A.push(...a); g.B.push(...b); g.M.push(...m); };
  const grid = (g, base, rows, S) => { for (let k = 0; k < rows; k++) for (let s = 0; s < S; s++){ const a = base + k*(S + 1) + s, b = a + S + 1; g.idx.push(a, a + 1, b, b, a + 1, b + 1); } };
  function tube(g, c, id, S, i0 = 0, step = 1, caps = [0, 0]){
    const base = g.pos.length/3, I = []; for (let i = i0; i < c.n - 1; i += step) I.push(i); I.push(c.n - 1); let rows = 0;
    const ring = (i, off, k, tilt) => { const r = c.R[i]*k, q = add(c.P[i], c.T[i], off); for (let s = 0; s <= S; s++){ const a = s/S*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), d = add(c.U[i].map(v => v*ca), c.V[i], sa), e = [ca, sa, c.S[i] + off/c.R[i], c.L[i]]; vtx(g, add(q, d, r), nrm(add(d.map(v => v*Math.sqrt(1 - tilt*tilt)), c.T[i], tilt)), e, e, [0, c.R[i], id, id]); } rows++; };
    if (caps[0]) for (let k = 0; k < 6; k++){ const t = Math.PI/2*(1 - k/6); ring(i0, -Math.sin(t)*c.R[i0], Math.cos(t), -Math.sin(t)); }
    for (const i of I){ const dr = (c.R[Math.min(c.n - 1, i + 1)] - c.R[Math.max(0, i - 1)])/Math.max(1e-5, c.L[Math.min(c.n - 1, i + 1)] - c.L[Math.max(0, i - 1)]); ring(i, 0, 1, cl(-dr/Math.hypot(1, dr), -.9, .9)); }
    if (caps[1]) for (let k = 1; k <= 6; k++){ const t = Math.PI/2*k/6; ring(c.n - 1, Math.sin(t)*c.R[c.n - 1], Math.cos(t), Math.sin(t)); }
    grid(g, base, rows - 1, S); return g;
  }
  /* воротник ветви c: others — [{c, i0, i1, id}] ствол и соседние ветви рядом с развилкой; k — ширина плавного перехода.
     Возвращает номер кольца, с которого начинается обычная трубка */
  function collar(g, c, id, others, S, k, M = 16){
    // поле = расстояние + градиент; у плавного объединения градиент — смесь градиентов обеих трубок
    const one = (o, i0, i1, p) => { const h = dist(o, p, i0, i1); return { d: h.d, n: dirAt(o, h, p), h }; };
    const uni = (a, b) => { const h = Math.max(k - Math.abs(a.d - b.d), 0)/k, w = h*h/2, A = a.d < b.d; return { d: Math.min(a.d, b.d) - h*h*h*k/6, n: mix(a.n, b.n, A ? w : 1 - w) }; };
    const D = p => { let r = null, h = null, w = null, bd = 1e9; for (const o of others){ const x = one(o.c, o.i0, o.i1, p); if (x.d < bd){ bd = x.d; h = x.h; w = o; } r = r ? uni(r, x) : x; } return { d: r.d, n: r.n, h, o: w }; };
    const near = Math.ceil(c.n*.98), ringP = (i, s) => { const a = s/S*Math.PI*2; return add(c.P[i], add(c.U[i].map(v => v*Math.cos(a)), c.V[i], Math.sin(a)), c.R[i]); };
    let i0 = 1; for (; i0 < near - 2; i0++){ let ok = true; for (let s = 0; s < S && ok; s += 2) if (D(ringP(i0, s)).d < k) ok = false; if (ok) break; }
    const lim = Math.min(c.n - 1, i0 + 3), F = p => { const a = one(c, 0, lim, p), b = D(p), m = uni(a, b); return { f: m.d, g: m.n, a, b }; };
    const st = Math.min(k, c.R[i0])*.2, lines = [];
    for (let s = 0; s < S; s++){ let p = ringP(i0, s), x = F(p); const Q = [p]; for (let q = 0; q < 260; q++){ if (x.a.d - x.b.d >= k) break; const n = nrm(x.g); let u = sub(x.a.n, x.b.n); u = add(u, n, -dot(u, n)); const l = len(u); if (l < .02) break; p = add(p, u, st/l); for (let z = 0; z < 2; z++){ x = F(p); p = add(p, x.g, -x.f/(dot(x.g, x.g) || 1)); } x = F(p); Q.push(p); } lines.push(Q); }
    // линии — к одному числу точек: сетка ровная
    const base = g.pos.length/3, RL = lines.map(Q => { if (Q.length < 2) return Array.from({ length: M + 1 }, () => Q[0]); const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + len(sub(Q[i], Q[i - 1]))); const T = L[L.length - 1], O = []; let j = 0; for (let m = 0; m <= M; m++){ const l = T*m/M; while (j < L.length - 2 && L[j + 1] < l) j++; O.push(mix(Q[j], Q[j + 1], cl((l - L[j])/((L[j + 1] - L[j]) || 1), 0, 1))); } return O; });
    for (let m = M + 1; m >= 0; m--) for (let s = 0; s <= S; s++){ const a = (s % S)/S*Math.PI*2; let p = RL[s % S][Math.min(m, M)]; const x = F(p), n = nrm(x.g), wt = cl(.5 + (x.a.d - x.b.d)/(2*k), 0, 1); if (m > M) p = add(p, n, -k*.12);   // подол чуть уходит под кору ствола
        const o = x.b.o || others[0], B = uvAt(o.c, x.b.h, p), lo = c.S[i0] - RL[s % S].slice(0, Math.min(m, M) + 1).reduce((q, v, i, A) => i ? q + len(sub(v, A[i - 1])) : 0, 0)/c.R[i0]; const w = m >= M ? 1 : m === 0 ? 0 : wt*wt*(3 - 2*wt); vtx(g, p, n, [Math.cos(a), Math.sin(a), lo, c.L[i0]], B, [w, c.R[i0]*(1 - w) + o.c.R[x.b.h.i]*w, id, o.id]); }
    grid(g, base, M + 1, S); return i0;
  }
  return { resample, relax, repel, smoothR, chain, dist, tube, collar, buf, add, sub, dot, cross, nrm, len, mix, cl };
})();
if (typeof module !== "undefined") module.exports = FORM;
