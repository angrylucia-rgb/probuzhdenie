/* Проба: то же Древо и те же «трубки жизни», собранные через FORM. demo.html?s=tree&n=oste&d=3.4&a=.4&t=.3 | ?s=life */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); }, TAU = Math.PI*2, F = FORM, q_ = new URLSearchParams(location.search), num = (k, d) => q_.has(k) ? +q_.get(k) : d;
function buildTree(){
  const NODES = TREE_ROWS.map(([id, p, nm, t0, t1, g]) => ({ id, p, nm, t0, t1, g, ch: [] })), BY = {}; NODES.forEach(n => BY[n.id] = n); NODES.forEach(n => { if (n.p) BY[n.p].ch.push(n); }); const PATH = new Set(TREE_PATH);
  const RAD = t => t >= 2500 ? .04 + (4200 - t)/1700*.16 : t >= 541 ? .2 + (2500 - t)/1959*.2 : t >= 252 ? .4 + (541 - t)/289*.2 : t >= 66 ? .6 + (252 - t)/186*.18 : .78 + .22*(1 - Math.log(1 + t)/Math.log(67));
  const LW = { bac:3.2, arc:3.2, pro:1.8, pla:1.4, fun:1.6, ani:1.1, ver:1, root:1 }, root = BY.luca;
  (function weigh(n){ n.w = n.ch.length ? n.ch.reduce((s, c) => s + weigh(c), 0) : LW[n.g]; return n.w; })(root);
  (function place(n, a0, a1){ n.a0 = a0; n.a1 = a1; let a = a0; for (const c of n.ch){ const span = (a1 - a0)*c.w/n.w; place(c, a, a + span); a += span; } n.a = n.ch.length ? (n.ch[0].a + n.ch[n.ch.length - 1].a)/2 : (a0 + a1)/2; n.r = RAD(n.t0); n.re = n.ch.length ? null : RAD(n.t1); })(root, 0, TAU); root.r = 0;
  const RS = 6, HZ = r => 6.4*Math.pow(Math.max(0, r), .62) - 3.0, RX = r => RS*(.10*r + .90*Math.pow(r, 1.75)), P = (a, r, up) => { const q = RX(r); return [Math.cos(a)*q, Math.sin(a)*q, HZ(r) + (up || 0)*smooth(.30, 1, r)]; }, hs = i => { const v = Math.sin(i*127.1 + 3.7)*43758.5453; return v - Math.floor(v); };
  NODES.forEach((n, i) => { n.i = i; let c = 0; (function f(q){ if (!q.ch.length) c++; q.ch.forEach(f); })(n); n.lv = c; });
  NODES.forEach(n => { const v = Math.sin(n.i*91.7 + 1.3)*9631.7, h = (v - Math.floor(v))*2 - 1, p = n.p ? BY[n.p] : null; n.up = n === root ? 0 : clamp((p.up || 0)*.72 + h*(1.05 - .35*n.r) + .25, -1.1, 2.1); });
  const wd = n => .010 + .165*Math.pow(n.lv/root.lv, .55), G3 = g => TREE_GRP[g][1].split(",").map(v => +v/255);
  // отрезок родитель → узел в прежней раскладке
  const legOf = n => { const p = BY[n.p], da = n.a - p.a, dr = n.r - p.r, m = 26, O = []; for (let k = 0; k <= m; k++){ const t = k/m, e = p === root ? 1 : 1 - Math.pow(1 - t, 2.2), a = p === root ? n.a : p.a + da*e; O.push(P(a, p.r + dr*t, p.up + (n.up - p.up)*t)); } return O; };
  const tail = n => { const O = []; for (let k = 1; k <= 30; k++){ const t = k/30; O.push(P(n.a, n.r + (n.re - n.r)*t, n.up + .22*Math.sin(t*1.57)*(n.t1 > 0 ? -.6 : 1))); } return O; };
  const CH = [], T0 = performance.now();
  // главная ветвь: по нашей линии, иначе — самая многолюдная
  const mainOf = n => n.ch.find(c => PATH.has(c.id)) || n.ch.slice().sort((a, b) => b.lv - a.lv)[0];
  // ветвь отходит от ствола не острее, чем на 45–50°: иначе она долго лежит на нём и развилки не видно
  const leave = (D, T, spread, min) => { let e = F.add(D, T, -F.dot(D, T)), l = F.len(e); const h = F.nrm(F.cross(T, Math.abs(T[2]) < .9 ? [0, 0, 1] : [1, 0, 0])); e = l > .02 ? F.nrm(e) : h; e = F.add(e.map(v => v*Math.cos(spread)), F.cross(T, e), Math.sin(spread)); const th = clamp(Math.acos(clamp(F.dot(D, T), -1, 1)), min, 1.25); return F.nrm(F.add(T.map(v => v*Math.cos(th)), e, Math.sin(th))); };
  function grow(first, par, at, spread = 0){                                              // first — узел, с которого начинается цепочка; par — цепочка-родитель, at — кольцо, из которого растём
    const nodes = []; let n = first; while (n){ nodes.push(n); n = n.ch.length ? mainOf(n) : null; } const lastN = nodes[nodes.length - 1];
    let pts = [], rr = [], mk = []; if (first === root) { pts.push(P(0, 0)); rr.push(wd(root)); mk.push(0); }
    for (const q of nodes){ if (q !== root){ const L = legOf(q), a = BY[q.p], w1 = wd(q), w0 = pts.length ? rr[rr.length - 1] : Math.min(par.c.R[at]*.78, w1*1.35 + .010); for (let i = pts.length ? 1 : 0; i < L.length; i++){ pts.push(L[i]); rr.push(w0 + (w1 - w0)*i/(L.length - 1)); } mk.push(pts.length - 1); } }
    const wl = wd(lastN); tail(lastN).forEach((p, i) => { pts.push(p); rr.push(wl*(1 - .78*(i + 1)/30) + .003); });
    const w = wd(first); 
    if (par){ // выход из ствола: сперва вдоль ствола с отклонением, затем — к прежней линии
      const A = par.c.P[at], TT = par.c.T[at], Lb = Math.max(5*par.c.R[at], 9*rr[0]); let l = 0; const D0 = F.nrm(F.sub(pts[Math.min(pts.length - 1, 14)], A)), dir = leave(D0, TT, spread, .95), O = []; for (let i = 0; i < pts.length; i++){ if (i) l += F.len(F.sub(pts[i], pts[i - 1])); const f = smooth(0, 1, l/Lb); O.push(F.mix(F.add(A, dir, l), pts[i], f)); } pts = O; }
    const ds = Math.max(.022, Math.min(.05, w*.45)), re = F.resample(pts, rr, ds, mk), R = F.smoothR(re.R, Math.round(.10/ds*3)), C0 = F.relax(re.P, R, 2.1, 400, 1), C = par ? F.repel(C0, R, re.ds, [{ c: par.c, i0: Math.max(0, at - 60), i1: Math.min(par.c.n - 1, at + 60), free: par.c.R[at]*2.2 }, ...CH.filter(b => b.par === par && Math.abs(b.at - at)*par.c.L[1] < 1.2).map(b => ({ c: b.c, i0: 0, i1: Math.min(b.c.n - 1, 60), free: 0 }))]) : C0, c = F.chain(C, R, par ? { s0: hs(first.i)*40 } : {}), me = { c, nodes, id: first.i, par, at, on: PATH.has(first.id) }; CH.push(me);
    nodes.forEach((q, i) => { q.ring = re.mark[i]; q.pos = C[q.ring]; });
    const kids = []; nodes.forEach(q => { const M = q.ch.length ? mainOf(q) : null, side = q.ch.filter(z => z !== M); side.forEach((z, i) => { const off = Math.round((i - (side.length - 1)/2)*1.5*(R[q.ring] + wd(z))/re.ds); kids.push([z, clamp(q.ring + off, 3, c.n - 4), (i - (side.length - 1)/2)*1.25]); }); });
    kids.sort((a, b) => a[1] - b[1]).forEach(([z, i, sp]) => grow(z, me, i, sp));
  }
  grow(root, null, 0);
  const g = F.buf(), kids = new Map(); CH.forEach(m => { if (m.par){ const L = kids.get(m.par) || []; L.push(m); kids.set(m.par, L); } });
  // корни растут из низа ствола так же, как ветви
  const tr = CH[0]; for (let k = 0; k < 9; k++){ const a = k/9*TAU + hs(k)*.5, l = 1.1 + hs(k + 9)*1.1, at = 2 + (k % 3)*2, A = tr.c.P[at], O = [], rr = []; for (let i = 0; i <= 40; i++){ const t = i/40, q = l*Math.pow(t, 1.1), b = a + t*.5*(hs(k + 20) - .5); O.push([A[0] + Math.cos(b)*q, A[1] + Math.sin(b)*q, A[2] - .55*Math.pow(t, 1.1) - .10*Math.sin(t*7 + k)*t]); rr.push(.085*Math.pow(1 - t, 1.1) + .004); }
    const re = F.resample(O, rr, .03), c = F.chain(F.relax(re.P, re.R, 2, 200, 1), re.R, { s0: k*7 }); CH.push({ c, id: root.i, par: tr, at, root: true, nodes: [root] }); kids.get(tr).push(CH[CH.length - 1]); }
  for (const m of CH){ const S = m.c.R[0] > .06 ? 28 : m.c.R[0] > .03 ? 18 : 12; let i0 = 0;
    if (m.par){ const pr = m.par, rp = pr.c.R[m.at], rc = m.c.R[0], w = Math.ceil((7*rp + 10*rc)/(pr.c.L[1] || .03)), oth = [{ c: pr.c, i0: Math.max(0, m.at - w), i1: Math.min(pr.c.n - 1, m.at + w), id: pr.id }];
      for (const b of kids.get(pr)) if (b !== m && Math.abs(b.at - m.at)*(pr.c.L[1]) < 3.2*rp) oth.push({ c: b.c, i0: 0, i1: Math.min(b.c.n - 1, Math.ceil((6*rp + 14*rc)/b.c.L[1])), id: b.id });
      i0 = F.collar(g, m.c, m.id, oth, S, rc*1.15, 16); }
    F.tube(g, m.c, m.id, S, i0, 1, [m.par ? 0 : 1, 1]); }
  console.log("tree", CH.length, "ветвей", g.pos.length/3, "вершин", Math.round(performance.now() - T0), "мс");
  const col = [], on = []; for (const n of NODES) { const c = PATH.has(n.id) ? [1, .80, .46] : G3(n.g); col.push(...c, PATH.has(n.id) ? 1 : 0); }
  return { g, col, NODES, BY, rot: true };
}
function buildLife(){
  const T0 = performance.now(), g = F.buf(), col = [], A0 = -12, A1 = 84, TY = a => -3.2 + (a - A0)/(A1 - A0)*6.4, kfp = K => a => { if (a <= K[0][0]) return [K[0][1], K[0][2]]; for (let i = 1; i < K.length; i++) if (a <= K[i][0]){ const p = K[i - 1], q = K[i], u = smooth(0, 1, (a - p[0])/(q[0] - p[0])); return [p[1] + (q[1] - p[1])*u, p[2] + (q[2] - p[2])*u]; } const L = K[K.length - 1]; return [L[1], L[2]]; };
  const TUBES = [["me", [1, .80, .42], 0, 84, [[0, .05, .05], [6, .12, .1], [16.5, .2, .15], [21, -1.55, 1.25], [23.5, -1.5, 1.3], [27, 1.15, -.6], [84, 1.25, -.55]]], ["mo", [1, .45, .66], -28, 76, [[-12, -.9, .7], [-3, -.05, -.05], [0, .05, .05], [5, .38, -.18], [60, .42, -.22], [76, .42, -.22]]], ["fa", [.40, .66, 1], -31, 71, [[-12, 1.1, -.9], [-5, .3, -.35], [60, .32, -.4], [71, .32, -.4]]], ["fr", [.42, .95, .58], -1, 84, [[-1, -1.5, -1.1], [6, -1.2, -.9], [7.5, -.32, .32], [16.5, -.28, .36], [21, 2.0, -1.7], [84, 2.15, -1.85]]], ["pa", [.62, .48, 1], -2, 84, [[-2, 2.5, 1.7], [22, 2.1, 1.1], [27, 1.45, -.32], [84, 1.5, -.3]]], ["ch", [1, .90, .62], 31, 84, [[31, 1.32, -.46], [48, 1.36, -.48], [52, -.75, -1.75], [84, -.85, -1.85]]]];
  TUBES.forEach(([id, c, a0, a1, K], i) => { const f = kfp(K), lo = Math.max(a0, A0), O = [], R = []; for (let k = 0; k <= 900; k++){ const a = lo + (a1 - lo)*k/900, q = f(a); O.push([q[0]*.62, TY(a), q[1]*.62]); R.push(.035 + .055*smooth(0, 18, a - a0)); }
    const re = F.resample(O, R, .035), ch = F.chain(F.relax(re.P, re.R, 2.4, 500, 1), F.smoothR(re.R, 6)); F.tube(g, ch, i, 24, 0, 1, [1, 1]); col.push(...c, i ? 0 : 1); });
  console.log("life", g.pos.length/3, "вершин", Math.round(performance.now() - T0), "мс"); return { g, col, rot: false };
}
const life = q_.get("s") === "life", M = life ? buildLife() : buildTree(), g = M.g, G = new THREE.BufferGeometry(), att = (n, a, k) => G.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
att("position", g.pos, 3); att("normal", g.nor, 3); att("aA", g.A, 4); att("aB", g.B, 4); att("aM", g.M, 4); G.setIndex(g.idx);
const n = M.col.length/4, CT = new THREE.DataTexture(new Float32Array(M.col), n, 1, THREE.RGBAFormat, THREE.FloatType); CT.needsUpdate = true;
const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uC:{ value:CT }, uN:{ value:n }, uT:{ value:num("time", 3) }, uG:{ value:life ? 1 : 0 } },
  vertexShader: `attribute vec4 aA, aB, aM; uniform sampler2D uC; uniform float uN; varying vec4 vA, vB, vM, vC; varying vec3 vN, vP; void main(){ vA = aA; vB = aB; vM = aM; vC = mix(texture2D(uC, vec2((aM.z + 0.5)/uN, 0.5)), texture2D(uC, vec2((aM.w + 0.5)/uN, 0.5)), aM.x); vN = normalMatrix*normal; vec4 p = modelViewMatrix*vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }`,
  fragmentShader: `uniform float uT, uG; varying vec4 vA, vB, vM, vC; varying vec3 vN, vP;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
    float ridge(vec2 cs, float l, float s){ vec2 q = cs*2.1; float w = n2(q*1.3 + l*0.5 + s)*1.4; return abs(n2(vec2(q.x*1.6 + w, l + q.y*1.6 + s)) - 0.5)*2.0; }
    vec2 bark(vec4 A, float s){ vec2 c = normalize(A.xy); float l = A.z*0.34; return vec2(ridge(c, l, s), ridge(vec2(c.y, -c.x), l*2.6, s + 7.0)); }
    void main(){ vec3 n = normalize(vN), v = normalize(-vP), L = normalize(vec3(-0.45, 0.80, 0.42)); if (dot(n, v) < 0.0 && !gl_FrontFacing) n = n;
      vec3 vC3 = vC.rgb, c; float w = vM.x, px = clamp(vM.y*900.0/max(-vP.z, 0.5)*0.16 - 0.25, 0.0, 1.0);
      if (uG < 0.5){ vec2 g = mix(bark(vA, vM.z), bark(vB, vM.w), smoothstep(0.15, 0.85, w)); float cv = 1.0 - smoothstep(0.02, 0.34, min(g.x, g.y*1.3 + 0.10)), hgt = -cv*0.10*vM.y;
        vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 gr = sign(det)*(dFdx(hgt)*r1 + dFdy(hgt)*r2); n = normalize(mix(n, normalize(abs(det)*n - gr), px));
        float df = max(0.0, dot(n, L)), rim = pow(1.0 - max(0.0, dot(n, v)), 3.0), up = 0.5 + 0.5*n.y; vec3 wood = mix(mix(vec3(0.185, 0.110, 0.066), vec3(0.30, 0.205, 0.125), g.y), vC3*0.34, 0.30 + 0.45*(1.0 - px)); c = wood*mix(1.0, 1.0 - 0.72*cv, px)*(0.13 + 1.35*df + 0.18*up) + vC3*rim*0.26;
        float l = mix(vA.w, vB.w, w), pl = pow(0.5 + 0.5*cos(6.2832*(l*0.30 - uT*0.085)), 22.0), cr = mix(1.0, cv*cv, px); c += vC3*(0.03 + 0.26*(1.0 - px)) + vC3*pl*(0.12 + 1.25*cr)*(0.55 + 0.75*vC.a) + vC3*vC.a*(0.95*cr*mix(0.45, 1.0, px) + 0.03); }
      else { float nv = max(0.0, dot(n, v)), rim = pow(1.0 - nv, 2.2), sp = pow(max(0.0, dot(n, normalize(L + v))), 70.0); float pl = pow(0.5 + 0.5*sin(vA.w*3.0 - uT*1.2), 6.0); c = vC3*(0.10 + 0.62*rim + 0.22*max(0.0, dot(n, L)) + pow(nv, 5.0)*(0.42 + 0.7*pl*vC.a)) + mix(vC3, vec3(1.0), 0.65)*sp*0.55; }
      gl_FragColor = vec4(pow(c/(1.0 + 0.25*c), vec3(0.4545*1.15)), 1.0); }` }); mat.extensions.derivatives = true;
const R3 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setSize(innerWidth, innerHeight); R3.setPixelRatio(1); R3.setClearColor(0x100c08); document.body.appendChild(R3.domElement);
const S3 = new THREE.Scene(), C3 = new THREE.PerspectiveCamera(42, innerWidth/innerHeight, .02, 200), gr = new THREE.Group(); if (M.rot) gr.rotation.x = -Math.PI/2; gr.add(new THREE.Mesh(G, mat)); S3.add(gr); gr.updateMatrixWorld();
if (q_.has("wire")){ const wm = new THREE.LineSegments(new THREE.WireframeGeometry(G), new THREE.LineBasicMaterial({ color: 0x66ccff, transparent: true, opacity: .25 })); gr.add(wm); }
const tg = new THREE.Vector3(0, .45, 0); if (q_.has("n")) tg.set(...M.BY[q_.get("n")].pos).applyMatrix4(gr.matrixWorld); const d = num("d", life ? 9 : 18), a = num("a", 0), t = num("t", life ? .15 : .34);
C3.position.set(Math.sin(a)*Math.cos(t)*d, Math.sin(t)*d, Math.cos(a)*Math.cos(t)*d).add(tg); C3.lookAt(tg); R3.render(S3, C3); window.done = 1;
