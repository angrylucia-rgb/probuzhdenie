/* ---------- v197: внутренний космос из материала ----------
   SOLID — общий «живой» материал и сборщик сеток для микромира: клетка, ядро, хромосома, нейроны, ДНК.
   Материал: мягкий свет сквозь ткань (рассеяние у края), влажный блик, лампа-курсор, лёгкая фактура шумом.
   SOLID.mb() собирает трубки, шары и поверхности в одну сетку: aCol — цвет, aX — четыре числа для шейдера сцены. */
const SOLID = (() => {
  const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }, cr = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], dt = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mad = (a, b, k) => [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k];
  const X0 = [0, 0, 0, 0], val = (f, ...a) => typeof f === "function" ? f(...a) : f;
  function mb(){
    const P = [], N = [], C = [], X = [], I = [];
    const v = (p, n, c, x) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); X.push(x[0], x[1], x[2], x[3]); return P.length/3 - 1; };
    const M = { v, tri(a, b, c){ I.push(a, b, c); }, quad(a, b, c, d){ I.push(a, b, c, a, c, d); },
      // трубка вдоль пути: r(t), col(t), ex(t, i) — радиус, цвет и данные; sq — сплющенность сечения [вдоль up, поперёк]; концы скруглены
      tube(path, r, col, ex, o){ o = o || {}; const S = o.sides || 7, n = path.length, sq = o.sq || [1, 1], base = P.length/3; let up = o.up || null; const cap = o.cap !== false && !o.loop;
        const rows = [];
        for (let i = 0; i < n; i++){ const a = path[o.loop ? (i - 1 + n) % n : Math.max(0, i - 1)], b = path[o.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], T = nz(sub(b, a)); if (!up) up = Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; if (!o.up) up = nz(mad(up, T, -dt(up, T))); const U = o.up ? nz(mad(o.up, T, -dt(o.up, T))) : up, B = cr(T, U), t = i/(n - 1), R = val(r, t);
          if (cap && i === 0) for (const q of [.12, .6]) rows.push([mad(path[0], T, -R*Math.min(...sq)*Math.cos(q*1.5708)), U, B, R*Math.sin(q*1.5708), T, -Math.cos(q*1.5708), 0, 0]);
          rows.push([path[i], U, B, R, T, 0, t, i]);
          if (cap && i === n - 1) for (const q of [.6, .12]) rows.push([mad(path[i], T, R*Math.min(...sq)*Math.cos(q*1.5708)), U, B, R*Math.sin(q*1.5708), T, Math.cos(q*1.5708), 1, i]); }
        for (const [p, U, B, R, T, k, t, i] of rows){ const c = val(col, t, i), x = ex ? val(ex, t, i) : X0; for (let j = 0; j < S; j++){ const a = j/S*TAU, cs = Math.cos(a), sn = Math.sin(a); v(mad(mad(p, U, cs*R*sq[0]), B, sn*R*sq[1]), nz(mad(mad(mad([0, 0, 0], U, cs/sq[0]*(1 - Math.abs(k)*.9)), B, sn/sq[1]*(1 - Math.abs(k)*.9)), T, k*1.6)), c, x); } }
        const m = rows.length; for (let i = 0; i < (o.loop ? m : m - 1); i++) for (let j = 0; j < S; j++){ const a = base + i*S + j, b = base + i*S + (j + 1) % S, c2 = base + ((i + 1) % m)*S + (j + 1) % S, d = base + ((i + 1) % m)*S + j; I.push(a, b, c2, a, c2, d); } },
      // шар или эллипсоид; bump(d) — множитель радиуса
      ball(c, r, col, ex, o){ o = o || {}; const U = o.u || 16, V = o.v || 10, R = typeof r === "number" ? [r, r, r] : r, base = P.length/3;
        for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++){ const th = j/V*Math.PI, ph = i/U*TAU, d = [Math.sin(th)*Math.cos(ph), Math.cos(th), Math.sin(th)*Math.sin(ph)], k = o.bump ? o.bump(d) : 1; v([c[0] + d[0]*R[0]*k, c[1] + d[1]*R[1]*k, c[2] + d[2]*R[2]*k], nz([d[0]/R[0], d[1]/R[1], d[2]/R[2]]), val(col, d), ex ? val(ex, d) : X0); }
        for (let j = 0; j < V; j++) for (let i = 0; i < U; i++){ const a = base + j*(U + 1) + i, b = a + 1, d = a + U + 1; I.push(a, b, d + 1, a, d + 1, d); } },
      // поверхность по сетке: f(u, v) → [точка, нормаль, цвет, данные]; без нормали — посчитается по соседям
      grid(U, V, f){ const base = P.length/3; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++){ const q = f(i/U, j/V); v(q[0], q[1] || [0, 0, 1], q[2], q[3] || X0); }
        for (let j = 0; j < V; j++) for (let i = 0; i < U; i++){ const a = base + j*(U + 1) + i, b = a + 1, d = a + U + 1; I.push(a, b, d + 1, a, d + 1, d); } },
      get n(){ return P.length/3; },
      geo(norm){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aX", new THREE.Float32BufferAttribute(X, 4)); g.setIndex(I); if (norm) g.computeVertexNormals(); return g; } };
    return M;
  }
  /* o: { vs — вставка в вершинный шейдер (p, n, x), fs — во фрагментный (c — цвет, x — данные, em — свечение, wet — блик, sss — просвечивание,
          n — нормаль, H — высота фактуры), decl — объявления, u — uniforms, main — камера основной сцены (станция VIII), side, bump, al } */
  const FO = { value: 0 };      // сдвиг дымки: в вертикальном кадре сцены микромира стоят дальше (−17 вместо −10)
  function mat(o){
    o = o || {};
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: o.dw !== false, side: o.side || THREE.FrontSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: Object.assign({ uOp: { value: 1 }, uOpacity: { value: 1 }, uTime: U.time, uFo: FO, uLk: U.lampK, uRay: o.main ? U.ray : U.rayM, uFog: { value: new THREE.Vector4(...(o.fog || [0, 0, 0, 0])) }, uFogZ: { value: new THREE.Vector2(...(o.fogZ || [-1e5, -1e4])) } }, o.u),
      vertexShader: `attribute vec3 aCol; attribute vec4 aX; ${o.attr || ""} uniform float uTime; varying vec3 vP, vN, vC, vO; varying vec4 vX; ${o.decl || ""}
${S_DECL}
void main(){ vec3 p = position, n = normal; vec4 x = aX; vC = aCol; { ${o.vs || ""} }
  #ifdef USE_INSTANCING
    p = (instanceMatrix*vec4(p, 1.0)).xyz; n = mat3(instanceMatrix)*n;
  #endif
 
  vO = position; vX = x; vec4 mv = modelViewMatrix*vec4(p, 1.0); vP = mv.xyz; vN = normalMatrix*n; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uOp, uOpacity, uTime, uLk; uniform vec3 uRay; uniform vec4 uFog; uniform vec2 uFogZ; uniform float uFo; varying vec3 vP, vN, vC, vO; varying vec4 vX; ${o.decl || ""}
${S_DECL}
vec3 bumpN(vec3 n, float h, float k){ vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d)*(dFdx(h)*r1 + dFdy(h)*r2); return normalize(abs(d)*n - k*g + n*1e-9); }
void main(){
  vec3 V = normalize(-vP), n = normalize(vN), c = vC, em = vec3(0.0); float back = dot(n, V) < 0.0 ? 1.0 : 0.0; if (back > 0.5) n = -n;
  vec4 x = vX; float wet = 0.35, sss = 0.5, H = 0.0, al = ${(o.al || 1).toFixed(3)}, ao = 1.0;
  { ${o.fs || ""} }
  ${o.bump ? `H += ${o.bump[2] ? `fbm(vO*${o.bump[0].toFixed(2)})` : `vn(vO*${o.bump[0].toFixed(2)})`}*${o.bump[1].toFixed(4)}; n = bumpN(n, H, 1.0);` : ""}
  float nv = max(dot(n, V), 0.0);
  const vec3 L1 = vec3(-0.459, 0.612, 0.643), L2 = vec3(0.746, -0.249, 0.617);
  float d1 = dot(n, L1), w1 = clamp(d1*0.62 + 0.38, 0.0, 1.0); w1 *= w1;
  vec3 deep = c*c*1.15 + c*0.10;                                                      // цвет в толще: насыщеннее, чем на поверхности
  vec3 col = mix(deep, c, w1)*(0.07 + 1.02*w1*vec3(1.0, 0.96, 0.90) + 0.20*max(dot(n, L2), 0.0)*vec3(0.62, 0.74, 1.0));
  float rim = pow(1.0 - nv, 2.6); col += mix(deep, c, 0.7)*rim*(0.25 + 0.75*w1)*sss*1.25;    // свет, прошедший у края
  vec3 h1 = normalize(L1 + V); float sp = pow(max(dot(n, h1), 0.0), 54.0)*0.9 + pow(max(dot(n, h1), 0.0), 12.0)*0.10; col += vec3(1.0, 0.97, 0.92)*sp*wet;
  if (uLk > 0.003){ vec3 q = uRay*(dot(uRay, vP) - 0.9) - vP; float d2 = dot(q, q); q *= inversesqrt(d2); float a = 1.0/(1.0 + d2*0.85);
    col += uLk*a*(c*vec3(1.0, 0.80, 0.55)*max(dot(n, q)*0.8 + 0.2, 0.0)*1.15 + vec3(1.0, 0.84, 0.62)*pow(max(dot(n, normalize(q + V)), 0.0), 40.0)*wet*0.8); }
  col *= ao; col = mix(uFog.rgb, col, mix(1.0, smoothstep(uFogZ.x, uFogZ.y, vP.z - uFo), uFog.a));
  gl_FragColor = vec4(col + em, al*uOp*uOpacity);
}` });
    m.extensions.derivatives = true; m.userData.dw = o.dw !== false; return m;
  }
  const mesh = (g, m, ro) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = ro == null ? -2 : ro; return q; };

  /* ===== двойная спираль ДНК в форме B, по измеренным параметрам ● =====
     Подъём 3,4 Å и поворот 34,3° на пару (10,5 пары на виток), поперечник ≈20 Å, две борозды — широкая и узкая.
     Единица сцены — радиус по фосфатам (≈10 Å). Пуриновые основания (А, Г) — два кольца, пиримидиновые (Т, Ц) — одно;
     А—Т держат две водородные связи, Г—Ц — три. Форма звеньев упрощена ○. Последовательность — теломерный повтор человека TTAGGG ●.
     Под курсором пары расходятся, как под ферментом-хеликазой. */
  const BASE = { A:[1.0, .66, .22], T:[.96, .36, .30], G:[.46, .52, 1.0], C:[.30, .82, .72] }, PAIR = { A:"T", T:"A", G:"C", C:"G" };
  function dna(o){
    o = o || {}; const n = o.bp || 22, seq = o.seq || "TTAGGG", RISE = .34, TW = 34.3*Math.PI/180, OFF = 2.42, m = mb(), y0 = -(n - 1)*RISE/2, S1 = o.c1 || [.98, .34, .66], S2 = o.c2 || [.28, .78, .92];
    const at = (r, a, y) => [Math.cos(a)*r, y, -Math.sin(a)*r];      // минус — спираль правая, как в жизни ● (до v197 она была закручена влево)
    // данные для шейдера: x — сторона (−1/+1), y — направление к своей нити (угол), z — свечение, w — высота
    const strand = (s, col) => { const pth = [], K = 6, A0 = s < 0 ? -OFF/2 : OFF/2; for (let i = -K; i <= (n - 1)*K + K; i++){ const q = i/K; pth.push(at(1, q*TW + A0, y0 + q*RISE)); }
      const N1 = pth.length; m.tube(pth, .105, col, t => { const q = t*(N1 - 1)/K - 1; return [s, q*TW + A0, 0, 0]; }, { sides: 9 });
      for (let i = 0; i < n; i++){ const a = i*TW + A0, y = y0 + i*RISE; m.ball(at(1.02, a + TW*.5, y + RISE*.5), .155, [Math.min(1, col[0]*1.05 + .10), Math.min(1, col[1]*1.05 + .16), Math.min(1, col[2]*1.05 + .10)], [s, a + TW*.5, 0, 0], { u: 12, v: 8 }); } };
    strand(-1, S1); strand(1, S2);
    const ring = (c, ux, uy, R, k, a0, th, col, ex) => { // плоское кольцо основания: призма со скошенным краем
      const nU = nz(cr(ux, uy)), top = [], mid = [], bot = []; const P2 = (a, r, h) => mad(mad(mad(c, ux, Math.cos(a)*r), uy, Math.sin(a)*r), nU, h);
      for (let j = 0; j < k; j++){ const a = a0 + j/k*TAU, d = nz(mad(mad([0, 0, 0], ux, Math.cos(a)), uy, Math.sin(a))); top.push(m.v(P2(a, R*.86, th/2), nz(mad(nU, d, .45)), col, ex)); mid.push([m.v(P2(a, R, th*.22), nz(mad(d, nU, .4)), col, ex), m.v(P2(a, R, -th*.22), nz(mad(d, nU, -.4)), col, ex)]); bot.push(m.v(P2(a, R*.86, -th/2), nz(mad([-nU[0], -nU[1], -nU[2]], d, .45)), col, ex)); }
      const ct = m.v(P2(0, 0, th/2*.82), nU, col, ex), cb = m.v(P2(0, 0, -th/2*.82), [-nU[0], -nU[1], -nU[2]], col, ex);
      for (let j = 0; j < k; j++){ const q = (j + 1) % k; m.tri(ct, top[j], top[q]); m.tri(cb, bot[q], bot[j]); m.quad(top[j], mid[j][0], mid[q][0], top[q]); m.quad(mid[j][0], mid[j][1], mid[q][1], mid[q][0]); m.quad(mid[j][1], bot[j], bot[q], mid[q][1]); } };
    for (let i = 0; i < n; i++){
      const y = y0 + i*RISE, a = i*TW, A1 = a - OFF/2, A2 = a + OFF/2, b1 = seq[i % seq.length], b2 = PAIR[b1];
      const c1 = at(.60, a - 1.20, y), c2 = at(.60, a + 1.20, y), ax = nz(sub(c2, c1)), L = Math.hypot(...sub(c2, c1)), w = nz(cr([0, 1, 0], ax));   // ось пары и направление поперёк неё, в сторону большой борозды
      const side = (b, c, dir, s, A) => { const col = BASE[b], pur = b === "A" || b === "G", ex = [s, A, 0, 0], u = [ax[0]*dir, ax[1]*dir, ax[2]*dir];
        m.tube([at(.985, A, y), mad(at(.80, A - s*.05, y), [0, 1, 0], .02), c], .058, [col[0]*.55 + .35, col[1]*.55 + .30, col[2]*.55 + .28], ex, { sides: 6 });       // сахар
        const h = .205, p = .172; let e;
        if (pur){ const q = mad(mad(c, u, .165), w, .035); ring(q, u, w, p, 5, .32, .135, col, ex); const g = mad(mad(c, u, .430), w, .060); ring(g, u, w, h, 6, 0, .135, col, ex); e = mad(mad(c, u, .60), w, .05); }
        else { const g = mad(mad(c, u, .225), w, .050); ring(g, u, w, h, 6, 0, .135, col, ex); e = mad(mad(c, u, .40), w, .05); }
        return e; };
      const e1 = side(b1, c1, 1, -1, A1), e2 = side(b2, c2, -1, 1, A2), nb = b1 === "G" || b1 === "C" ? 3 : 2;
      for (let q = 0; q < nb; q++){ const k = (q - (nb - 1)/2)*.135, p1 = mad(e1, w, k), p2 = mad(e2, w, k); m.tube([p1, mad(p1, sub(p2, p1), .5), p2], .017, [1, .84, .52], [0, 0, 1, 0], { sides: 5, cap: false }); }
    }
    const cu = o.cur || { uCur: { value: new THREE.Vector3(999, 999, 999) }, uHov: { value: 0 } };
    const M = mat({ main: o.main, u: Object.assign({ uCur: cu.uCur, uHov: cu.uHov, uK: { value: 1 } }, o.bend ? { uBd: o.bend } : {}), decl: "uniform vec3 uCur; uniform float uHov, uK;" + (o.bend ? " uniform vec2 uBd;" : ""),
      vs: (o.bend ? `{ float q = max(abs(p.y) - 1.7, 0.0); p.xz -= uBd*q*q; }` : "") + `float yy = p.y - uCur.y, op = uHov*exp(-yy*yy/0.55); float ca = cos(x.y), sa = sin(x.y);
        p.xz += vec2(ca, -sa)*abs(x.x)*op*0.62; p.y += abs(x.x)*op*yy*0.10; x.w = op;
        float br = sin(uTime*0.55 + p.y*0.9)*0.02; p.xz *= 1.0 + br;`,
      fs: `wet = 0.55; sss = 0.7; if (x.z > 0.5){ float pu = 0.5 + 0.5*sin(uTime*1.7 - vO.y*3.0); em = c*(0.35 + 0.75*pu)*(1.0 - x.w); al *= 1.0 - x.w; }
        ao = mix(1.0, smoothstep(0.0, 1.0, length(vO.xz)), 0.45);` });
    const g = mesh(m.geo(), M, 0); g.userData.h = (n - 1)*RISE; return g;
  }
  return { OUT: THREE.FrontSide, IN: THREE.BackSide, mb, mat, mesh, dna, FO, nz, cr, sub, mad, dt };
})();
