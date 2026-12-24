/* ---------- v204: бусины на нити ----------
   Между хромосомой и двойной спиралью раньше ничего не было: спираль торчала прямо из хроматиды, толстая, как её витки.
   Теперь погружение идёт к нити нуклеосом ●: ДНК делает около 1,65 левого оборота вокруг восьми белков-гистонов (по два H2A, H2B, H3, H4),
   дальше — свободный участок и следующая бусина. Мы влетаем в свободный участок: он и есть спираль, которую рисует SOLID.dna.
   Единица длины — радиус ДНК, 1 нм ●: шаг пар 0,34, радиус намотки 4,2, шаг намотки 2,8. Укладка бусин в пространстве — условная ○.
   Нить посчитана один раз (ось P и две поперечины N, B); положение каждой цепи находит шейдер, поэтому вся ДНК вращается вместе со спиралью. */
function* makeNucleosomes(uPh, uFd){
  const S = SOLID, { nz, cr, mad, dt, sub } = S, RISE = .34, TW = 34.3*Math.PI/180, OFF = 2.42, RN = 4.2, PIT = 2.8, NB = mobile ? 3 : 5, Y0 = 21*RISE/2 + RISE, rot = (v, a, t) => { const c = Math.cos(t), s = Math.sin(t), k = dt(v, a)*(1 - c), x = cr(a, v); return [0, 1, 2].map(j => v[j]*c + x[j]*s + a[j]*k); };
  const beads = [], marks = [], g = new THREE.Group();
  // куда тянется нить: из хроматиды петлёй к зрителю и обратно
  const guide = (s, k) => [s*(k*3.2 - 5.5)*(k % 2 ? 1 : .55) + 5.4*(k % 2 ? 1 : -1), s*(5 + k*8.6), -1.5 - k*k*1.05];
  yield; const arms = [1, -1].map(sg => { let p = [0, sg*Y0, 0], T = [0, sg, 0]; const Q = [[p, T]], put = (q, t) => { Q.push([q, t]); };
    for (let k = 0; k < NB; k++){
      let best = null; const e = Math.abs(T[2]) < .9 ? [0, 0, 1] : [1, 0, 0], n0 = nz(cr(T, e));
      for (let j = 0; j < 48; j++){ const N = rot(n0, T, j/48*TAU), A = cr(T, N).map(v => -v), C = mad(mad(p, N, RN), A, PIT*.82), G0 = guide(sg, k); let sc = -Math.hypot(...sub(C, G0)); for (const b of beads){ const d = Math.hypot(...sub(b.C, C)); if (d < 12.5) sc -= (12.5 - d)*14; }
        // выход нити не должен упираться в соседей
        const ph = 1.65*TAU, T2 = nz(mad(mad([0, 0, 0], N, Math.sin(ph)), T, Math.cos(ph))), P2 = mad(mad(mad(mad(p, N, RN), N, -RN*Math.cos(ph)), T, RN*Math.sin(ph)), A, PIT*1.65), E2 = mad(P2, T2, 9); for (const b of beads){ const d = Math.hypot(...sub(b.C, E2)); if (d < 8) sc -= (8 - d)*9; } { const d = Math.hypot(...E2.slice(0, 2)); if (Math.abs(E2[1]) < Y0 + 3) sc -= 60; } sc -= Math.hypot(...sub(E2, guide(sg, k + 1)))*.35;
        if (!best || sc > best.sc) best = { sc, N, A, C, T2, P2 }; }
      const { N, A } = best, O = mad(p, N, RN); beads.push({ C:best.C, A, N, T, sg, k });
      for (let i = 1; i <= 90; i++){ const a = i/90*1.65*TAU; put(mad(mad(mad(O, N, -RN*Math.cos(a)), T, RN*Math.sin(a)), A, PIT*a/TAU), nz(mad(mad(mad([0, 0, 0], N, Math.sin(a)), T, Math.cos(a)), A, PIT/TAU/RN))); }
      p = best.P2; T = nz(mad(best.T2, A, PIT/TAU/RN)); const L = k === NB - 1 ? 16 : 7.5 + (k*37 % 5)*.7; for (let i = 1; i <= 12; i++) put(mad(p, T, L*i/12), T); p = mad(p, T, L);
    }
    return Q; });
  // ось с равным шагом и переносом поперечин без скручивания
  yield; const frames = (Q, sg, step) => { let N = [1, 0, 0], B = [0, 0, -1], T0 = Q[0][1]; const F = []; let acc = 0, s = 0; const push = (p, t) => { const ax = cr(T0, t), sn = Math.hypot(...ax); if (sn > 1e-6){ const a = Math.asin(Math.min(1, sn)), u = ax.map(v => v/sn); N = rot(N, u, a); B = rot(B, u, a); } N = nz(mad(N, t, -dt(N, t))); B = nz(mad(mad(B, t, -dt(B, t)), N, -dt(B, N))); T0 = t; F.push([p, N.slice(), B.slice(), s]); };
    push(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++){ const a = Q[i - 1], b = Q[i], d = Math.hypot(...sub(b[0], a[0])); let u = step - acc; while (u <= d){ const f = u/d; s += step; push(mad(a[0], sub(b[0], a[0]), f), nz(mad(a[1], sub(b[1], a[1]), f))); u += step; } acc = d - (u - step); } return F; };
  yield; const P = [], N_ = [], B_ = [], C = [], X = [], I = [], v = (f, c, x) => { P.push(...f[0]); N_.push(...f[1]); B_.push(...f[2]); C.push(...c); X.push(...x); return P.length/3 - 1; };
  const S1 = [.98, .34, .66], S2 = [.28, .78, .92], BC = [[.93, .55, .20], [.36, .42, .92], [.36, .78, .50], [.95, .74, .30]], K = mobile ? 1 : 1.6, SD = mobile ? 5 : 6;
  yield; for (const [ai, Q] of [...arms].entries()){ if (LAZY.due()) yield; const sg = ai ? -1 : 1, F = frames(Q, sg, RISE/K), q0 = (Y0 + 21*RISE/2)/RISE, ph = s => (sg > 0 ? q0 + s/RISE : -1 - s/RISE)*TW, n = F.length;
    for (const st of [-1, 1]){ if (LAZY.due()) yield; const base = P.length/3; for (const [i, f] of [...F].entries()){ if (LAZY.due()) yield; for (let j = 0; j < SD; j++) v(f, st < 0 ? S1 : S2, [ph(f[3]) + st*OFF/2, j/SD*TAU, st, sg]); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < SD; j++){ const a = base + i*SD + j, b = base + i*SD + (j + 1) % SD; if (sg > 0) I.push(a, b, b + SD, a, b + SD, a + SD); else I.push(a, b + SD, b, a, a + SD, b + SD); } }
    // пары оснований — перекладины из двух половин
    for (let q = 1; q*RISE < F[n - 1][3]; q++){ if (LAZY.due()) yield; const f = F[Math.round(q*K)]; if (!f) break; const c1 = BC[(q*7 + ai) % 4], c2 = BC[((q*7 + ai) % 4) ^ 1], base = P.length/3; for (const [u, c] of [[-.93, c1], [-.03, c1], [.03, c2], [.93, c2]]){ if (LAZY.due()) yield; for (let j = 0; j < 4; j++) v(f, c, [ph(f[3]), j/4*TAU + .78, 10 + u, sg]); } for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++){ const a = base + r*4 + j, b = base + r*4 + (j + 1) % 4; I.push(a, b, b + 4, a, b + 4, a + 4); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N_, 3)); geo.setAttribute("aB1", new THREE.Float32BufferAttribute(B_, 3)); geo.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute("aX", new THREE.Float32BufferAttribute(X, 4)); geo.setIndex(I);
  const u = { uPh, uFd }, FG = { fog:[.050, .018, .085, 1], fogZ:[-22, -10] }, TOP = `c *= mix(0.30, 1.0, smoothstep(0.45, 0.31, vP.y/max(-vP.z, 0.1)));`;      // верх кадра темнее: там меню
  const dna = S.mat({ ...FG, side:THREE.DoubleSide, u, attr:"attribute vec3 aB1;", decl:"uniform float uPh, uFd;",
    vs:`vec3 N0 = normal, B0 = aB1, T0 = cross(N0, B0)*-1.0; if (x.z < 5.0){ float a = x.x + uPh; vec3 e = N0*cos(a) + B0*sin(a), w = -N0*sin(a) + B0*cos(a), t = normalize(T0*0.34 + w*0.5986), h = cross(e, t); n = e*cos(x.y) + h*sin(x.y); p += e + n*0.150; }
      else { float o = 1.21, a = x.x + uPh, u1 = x.z - 10.0; vec3 e1 = N0*cos(a - o) + B0*sin(a - o), e2 = N0*cos(a + o) + B0*sin(a + o), c = mix(e1, e2, 0.5 + 0.5*u1), d = normalize(e2 - e1), h = cross(d, T0); n = T0*cos(x.y) + h*sin(x.y); p += c + n*0.125; }`,
    fs:TOP + ` if (x.z > 5.0) c = mix(vec3(dot(c, vec3(0.333))), c, 0.78)*0.80; wet = 0.5; sss = 0.7; al *= uFd;` });
  yield; g.add(S.mesh(geo, dna, .2));
  // ---- гистоны: восемь белков и их гибкие хвосты с метками ----
  yield; const mH = S.mb(), HC = { A:[.84, .66, .40], B:[.80, .46, .50], C:[.46, .52, .84], D:[.40, .64, .64] }, ORD = ["A", "B", "D", "C", "C", "D", "B", "A"], rs = (() => { let q = 11; return () => (q = (q*16807) % 2147483647)/2147483647; })();
  yield; for (const [bi, b] of [...beads].entries()){ if (LAZY.due()) yield; const O = mad(b.C, b.A, -PIT*.82);
    for (const [i, k] of [...ORD].entries()){ if (LAZY.due()) yield; const a = (i + .5)/8*1.65*TAU, r = 1.85, c = mad(mad(mad(O, b.N, -r*Math.cos(a)), b.T, r*Math.sin(a)), b.A, PIT*a/TAU), R = 1.62; mH.ball(c, R, HC[k], [bi, i, 0, 0], { u:mobile ? 16 : 24, v:mobile ? 11 : 16, bump:d => 1 + .07*Math.sin(d[0]*5 + i*2 + bi)*Math.sin(d[1]*6 + i) + .05*Math.sin(d[2]*9 + d[0]*4 + i) });
      // хвост выходит между витками ДНК
      const T1 = nz(mad(mad([0, 0, 0], b.N, -Math.cos(a)), b.T, Math.sin(a))), sd = i < 4 ? -1 : 1, pt = []; let q = mad(c, T1, 1.1), d = nz(mad(T1, b.A, sd*(.45 + rs()*.8))); for (let j = 0; j < 15; j++){ if (LAZY.due()) yield; pt.push(q); d = nz([d[0] + (rs() - .5)*.75, d[1] + (rs() - .5)*.75, d[2] + (rs() - .5)*.75]); q = mad(q, d, .46); }
      mH.tube(pt, t => .20 - .07*t, HC[k].map(z => z*.92 + .06), t => [bi, i, 1, t], { sides:6 });
      if ((i + bi) % 2 === 0) marks.push(pt[11]) && mH.ball(pt[11], .34, (i + bi) % 4 ? [1, .80, .36] : [.76, .56, 1], [bi, i, 2, .78], { u:12, v:9 }); } }
  yield; g.add(S.mesh(mH.geo(), S.mat({ ...FG, u, decl:"uniform float uPh, uFd;", bump:[1.0, .035, 1], vs:`if (x.z > 0.5){ float k = x.w*x.w*0.55; p += vec3(sin(uTime*0.7 + x.y*2.1 + x.x), cos(uTime*0.6 + x.y*1.7), sin(uTime*0.53 + x.y*2.9 + x.x*1.3))*k; }`,
    fs:TOP + ` wet = 0.42; sss = 0.95; c *= 0.72 + 0.5*fbm(vO*1.1); if (x.z > 1.5){ em = c*(0.35 + 0.30*sin(uTime*1.3 + x.y*2.0 + x.x)); wet = 0.8; } al *= uFd;` }), .1));
  // дальние петли той же нити — в дымке: видно, что бусин множество
  yield; if (!mobile) for (const [p, r, s] of [[[-17, 6, -17], [.5, 1.1, 1.9], 1.05], [[19, -9, -21], [2.2, -.7, .6], 1.15]]){ if (LAZY.due()) yield; const c = new THREE.Group(); for (const o of g.children.slice(0, 2)){ if (LAZY.due()) yield; const q = new THREE.Mesh(o.geometry, o.material); q.frustumCulled = false; q.renderOrder = o.renderOrder - .3; c.add(q); } c.position.set(...p); c.rotation.set(...r); c.scale.setScalar(s); g.add(c); }
  return { g, beads, marks, nv:P.length/3 };
}
