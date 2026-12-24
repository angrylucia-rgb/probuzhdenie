/* ---------- v206: электронное облако атома — объём, а не точки ----------
   Плотность вероятности |ψ|² считается один раз на видеокарте и кладётся в 3D-текстуру (цвет — орбиталь или знак волны,
   альфа — плотность со сжатой яркостью), затем луч из камеры проходит сквозь неё. Две текстуры — чтобы одно облако
   перетекало в другое. Радиальная часть — точные водородоподобные функции (n, l, эффективный заряд), угловая —
   вещественные сферические гармоники. Масштаб: у атомов с несколькими оболочками радиус растянут по корню
   (внутренние оболочки иначе слились бы в точку), у водорода — без растяжения.
   V3D — общие приёмы для объёмов: им пользуются и туманности (254-nebula.js). */
const V3D = (() => {
  const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new THREE.Scene();
  const ok = R => !!(R.capabilities.isWebGL2 && THREE.DataTexture3D);
  const vol = (n, nz, rep) => { const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer:false, stencilBuffer:false }); rt.depth = nz;
    const t = new THREE.DataTexture3D(null, n, n, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = false; rt.setTexture(t); return rt; };
  // свой экранный прямоугольник у каждого рендерера: геометрия не должна жить в чужом контексте
  const Q = new WeakMap(), quad = R => { let q = Q.get(R); if (!q){ q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; Q.set(R, q); } return q; };
  function pass(R, m, rt, l){ const p = R.getRenderTarget(), ac = R.autoClear, q = quad(R); q.material = m; scn.children.length = 0; scn.children.push(q); R.autoClear = false; R.setRenderTarget(rt, l || 0); R.render(scn, cam); R.setRenderTarget(p); R.autoClear = ac; }
  const mat = (f, u) => new THREE.ShaderMaterial({ uniforms:u, vertexShader:VS, fragmentShader:f, depthTest:false, depthWrite:false });
  return { ok, vol, pass, mat, first:[] };       // first — нужны уже первому кадру титула (190)
})();

const ORB = (() => {
  const HB = 5.4, N = 96, NR = 512, MAXO = 16;
  const lag = (k, a, x) => { if (k === 0) return 1; let l0 = 1, l1 = 1 + a - x; for (let j = 1; j < k; j++){ const l2 = ((2*j + 1 + a - x)*l1 - (j + a)*l0)/(j + 1); l0 = l1; l1 = l2; } return l1; };
  const R_ = (n, l, Z, r) => { const rho = 2*Z*r/n; return Math.pow(rho, l)*Math.exp(-rho/2)*lag(n - l - 1, 2*l + 1, rho); };
  const meanR = (n, l, Z) => (3*n*n - l*(l + 1))/(2*Z);
  // вещественные гармоники, наибольшее значение — единица
  const ANG = [d => 1, d => d[0], d => d[1], d => d[2], d => 2*d[0]*d[1], d => 2*d[0]*d[2], d => 2*d[1]*d[2], d => d[0]*d[0] - d[1]*d[1], d => (3*d[1]*d[1] - 1)/2, d => 5.19615*d[0]*d[1]*d[2]];
  const COL = [0x70d8ff, 0x5ff0bf, 0x7f96ff, 0xbf8cff, 0xff9a3c, 0xff5f9e, 0xffc23c, 0xff7a4c, 0xe07cff, 0xffd27a];
  const FIRST = [0, 1, 4, 9];
  // водород: одна орбиталь, золотое и голубое — знак волновой функции
  const HST = { "1s":[1, 0, 0, .30, 1.7], "2s":[2, 0, 0, .21, 1.05], "2p":[2, 1, 2, .40, 1.25], "3d":[3, 2, 4, .42, 1.25], "4f":[4, 3, 9, .42, 1.2] };
  // правило Хунда: сначала по одному электрону на орбиталь, потом пары
  const occ = (m, ne) => { const o = new Array(m).fill(0); for (let k = 0; k < ne; k++) o[k < m ? k : k - m]++; return o; };
  // описание облака: список орбиталей { k — гармоника, w — вес, n, l, Z } и радиусы: r(ρ) — из экранного в атомный
  function desc(sh, hs){
    if (hs){ const [n, l, k, gm, f] = HST[hs], s = 3.2/(meanR(n, l, 1)*f); return { phase:1, gm, lv:[.20, .46], r:p => p/s, p:r => r*s, o:[{ k, w:1, pw:1, n, l, Z:1 }] }; }
    const last = sh[sh.length - 1], rr = meanR(last[0], last[1], last[3]), o = [];
    for (const [n, l, ne, Z] of sh){ const m = 2*l + 1, oc = occ(m, ne), val = n === last[0] || l === 2;
      for (let j = 0; j < m; j++) if (oc[j]) o.push({ k:FIRST[l] + j, w:val ? (l ? 1.12 + .14*(oc[j] - 1) : last[0] > 3 ? .24 : .13) : .42, pw:oc[j]*(val ? 1 : .3), n, l, Z }); }
    const q = last[0] > 3 ? 4.2 : 3.2; return { phase:0, gm:1.05, lv:[.40, .70], r:p => rr*Math.pow(p/q, 2), p:r => q*Math.sqrt(r/rr), o };
  }
  // точки — «где электрон обнаружили»: та же плотность, что у объёма
  function sample(D, M){
    const P = new Float32Array(M*3), K = new Float32Array(M), tot = D.o.reduce((s, x) => s + x.pw, 0), rows = new Map(); let i = 0;
    D.o.forEach((x, q) => { const key = x.n + "," + x.l; let c = rows.get(key);
      if (!c){ c = new Float32Array(NR + 1); const rm = D.r(HB*.97); let s = 0; for (let j = 1; j <= NR; j++){ const r = rm*j/NR, v = R_(x.n, x.l, x.Z, r); s += r*r*v*v; c[j] = s; } c.rm = rm; rows.set(key, c); }
      const cnt = q === D.o.length - 1 ? M - i : Math.round(M*x.pw/tot), f = ANG[x.k];
      for (let e = 0; e < cnt && i < M; e++, i++){ const t = Math.random()*c[NR]; let a = 0, b = NR; while (b - a > 1){ const m = (a + b) >> 1; if (c[m] < t) a = m; else b = m; }
        const rd = D.p(c.rm*(a + (t - c[a])/Math.max(1e-9, c[b] - c[a]))/NR); let d; do { d = dir(); } while (Math.random() > f(d)**2);
        P[i*3] = d[0]*rd; P[i*3 + 1] = d[1]*rd; P[i*3 + 2] = d[2]*rd; const R0 = D.phase ? Math.sign(f(d)*R_(x.n, x.l, x.Z, D.r(rd))) : 0; K[i] = D.phase ? (R0 > 0 ? -1 : -2) : x.k; } });
    return { P, K };
  }
  const PHC = [0xffc469, 0x55c4ff], colOf = k => new THREE.Color(k < 0 ? PHC[-1 - k] : COL[k]);

  const BAKE = `precision highp sampler2D; uniform float uZ; uniform sampler2D uRad; uniform int uNo; uniform float uPh, uGm; uniform vec4 uO[${MAXO}]; uniform vec3 uC[${MAXO}]; uniform vec3 uP0; uniform vec3 uP1; varying vec2 vUv;
    float ang(int k, vec3 d){ if (k == 0) return 1.0; if (k == 1) return d.x; if (k == 2) return d.y; if (k == 3) return d.z; if (k == 4) return 2.0*d.x*d.y; if (k == 5) return 2.0*d.x*d.z; if (k == 6) return 2.0*d.y*d.z; if (k == 7) return d.x*d.x - d.y*d.y; if (k == 8) return (3.0*d.y*d.y - 1.0)*0.5; return 5.19615*d.x*d.y*d.z; }
    float rad(int row, float x){ float f = x*${NR - 1}.0, i = floor(f); int a = int(i); return mix(texelFetch(uRad, ivec2(a, row), 0).r, texelFetch(uRad, ivec2(min(a + 1, ${NR - 1}), row), 0).r, f - i); }
    void main(){ vec3 p = vec3(vUv, uZ)*2.0 - 1.0; float r = length(p); vec3 d = p/max(r, 1.0e-4), c = vec3(0.0); float D = 0.0, M = 0.0; if (r >= 1.0){ gl_FragColor = vec4(0.0); return; }
      for (int i = 0; i < ${MAXO}; i++){ if (i >= uNo) break; float f = rad(int(uO[i].x), r)*ang(int(uO[i].y), d), w = uO[i].z*f*f; float w2 = w*w; M += w2*w2; if (uPh < 0.5) w = w2; D += w; c += w*(uPh > 0.5 ? (f > 0.0 ? uP0 : uP1) : uC[i]); }
      float K = D; if (uPh < 0.5) D = pow(M, 0.25);   // у атома с несколькими орбиталями берём не сумму (она почти шар), а наибольшую: каждая видна отдельно
      float a = pow(D, uGm)*smoothstep(1.0, 0.86, r); gl_FragColor = vec4(c/max(K, 1.0e-9), clamp(a*0.80, 0.0, 1.0)); }`;
  const MARCH = `precision highp sampler3D; uniform sampler3D uA, uB; uniform float uM, uSt, uT; uniform vec4 uLv; uniform mat4 uInv; varying vec2 vUv;
    vec4 S(vec3 u){ if (uM >= 1.0) return texture(uB, u); vec4 a = texture(uA, u), b = texture(uB, u); float d = mix(a.a, b.a, uM); return vec4(mix(a.rgb*a.a, b.rgb*b.a, uM)/max(d, 1.0e-4), d); }
    void main(){ vec4 a = uInv*vec4(vUv*2.0 - 1.0, -1.0, 1.0), b = uInv*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 o = a.xyz/a.w, dr = normalize(b.xyz/b.w - o);
      float bq = dot(o, dr), cq = dot(o, o) - 1.0, h = bq*bq - cq; if (h <= 0.0){ gl_FragColor = vec4(0.0); return; } h = sqrt(h); float t = max(0.0, -bq - h), tb = -bq + h; if (tb <= t){ gl_FragColor = vec4(0.0); return; }
      float ds = 2.0/uSt; t += ds*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); float T = 1.0; vec3 C = vec3(0.0); const float e = 0.022;
      for (int i = 0; i < 96; i++){ if (t >= tb || T < 0.02) break; vec3 P = o + dr*t, u = P*0.5 + 0.5; vec4 s = S(u); t += ds; if (s.a < 0.012) continue;
        vec3 g = vec3(S(u + vec3(e, 0.0, 0.0)).a, S(u + vec3(0.0, e, 0.0)).a, S(u + vec3(0.0, 0.0, e)).a) - s.a; float gl = length(g); vec3 n = -g/max(gl, 1.0e-4); float nv = abs(dot(n, dr)), k = smoothstep(0.004, 0.035, gl);
        // тонкие слои равной вероятности: край каждого ловит свет, как у мыльного пузыря
        vec2 lv = mix(uLv.xy, uLv.zw, uM); float w = max(gl*0.55, 0.012), f1 = exp(-pow((s.a - lv.x)/w, 2.0)), f2 = exp(-pow((s.a - lv.y)/w, 2.0)), lit = 0.35 + 0.65*max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.5))));
        float film = (f1*0.9 + f2*0.6)*k*(0.10 + 1.25*pow(1.0 - nv, 2.5));
        vec3 E = s.rgb*(s.a*s.a*1.9*lit + s.a*0.16) + mix(s.rgb, vec3(1.0), 0.30)*film*1.25; float D = s.a*s.a*2.8 + film*1.0;
        float tr = exp(-D*ds*2.6); C += T*E*ds*2.6*(D*ds > 1.0e-3 ? (1.0 - tr)/(D*ds*2.6) : 1.0); T *= tr; }
      gl_FragColor = vec4(C, 1.0 - T); }`;

  // R — рендерер, вызывается уже после его создания; hdr — можно ли писать свет ярче единицы
  function make(R, hdr){
    if (!V3D.ok(R)) return null;
    const vA = V3D.vol(N, N), vB = V3D.vol(N, N), rt = new THREE.WebGLRenderTarget(8, 8, { depthBuffer:false, stencilBuffer:false, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
    const rd = new Float32Array(NR*MAXO*4), tx = new THREE.DataTexture(rd, NR, MAXO, THREE.RGBAFormat, THREE.FloatType); tx.minFilter = tx.magFilter = THREE.NearestFilter;
    const v3 = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
    const mB = V3D.mat(BAKE, { uZ:{ value:0 }, uRad:{ value:tx }, uNo:{ value:0 }, uPh:{ value:0 }, uGm:{ value:.5 }, uO:{ value:Array.from({ length:MAXO }, () => new THREE.Vector4()) }, uC:{ value:Array.from({ length:MAXO }, () => new THREE.Vector3()) }, uP0:{ value:v3(PHC[0]) }, uP1:{ value:v3(PHC[1]) } });
    const mu = { uA:{ value:vA.texture }, uB:{ value:vB.texture }, uM:{ value:1 }, uSt:{ value:48 }, uT:{ value:0 }, uLv:{ value:new THREE.Vector4(.2, .46, .2, .46) }, uInv:{ value:new THREE.Matrix4() } }, mM = V3D.mat(MARCH, mu); V3D.first.push(mM);
    let A = vA, B = vB, op = 0;
    function bake(D){
      rd.fill(0); D.o.forEach((x, i) => { let m = 0; const row = i*NR*4, v = [];
        for (let j = 0; j < NR; j++){ const p = HB*j/(NR - 1), r = D.r(p), f = R_(x.n, x.l, x.Z, r)*(D.phase ? 1 : Math.pow(p, 1.5)); v.push(f); m = Math.max(m, Math.abs(f)); }
        v.forEach((f, j) => { rd[row + j*4] = f/m; }); mB.uniforms.uO.value[i].set(i, x.k, x.w, 0); mB.uniforms.uC.value[i].copy(v3(COL[x.k])); });
      tx.needsUpdate = true; mB.uniforms.uNo.value = D.o.length; mB.uniforms.uPh.value = D.phase; mB.uniforms.uGm.value = D.gm;
      for (let z = 0; z < N; z++){ mB.uniforms.uZ.value = (z + .5)/N; V3D.pass(R, mB, B, z); }
    }
    const show = new THREE.ShaderMaterial({ uniforms:{ tV:{ value:rt.texture }, uP:{ value:new THREE.Vector2() }, uK:{ value:0 } }, transparent:true, premultipliedAlpha:true, depthWrite:false,
      vertexShader:`varying vec4 vC; void main(){ vec4 c = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); c.xy += position.xy*${(HB*1.12).toFixed(2)}*s; vC = projectionMatrix*c; gl_Position = vC; }`,
      fragmentShader:`uniform sampler2D tV; uniform vec2 uP; uniform float uK; varying vec4 vC; void main(){ vec2 u = vC.xy/vC.w*0.5 + 0.5, a = uP; vec4 c = texture2D(tV, u)*0.4 + (texture2D(tV, u + a) + texture2D(tV, u - a) + texture2D(tV, u + vec2(a.x, -a.y)) + texture2D(tV, u + vec2(-a.x, a.y)))*0.15; gl_FragColor = c*uK; }` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), show); mesh.frustumCulled = false; mesh.userData.self = mesh.userData.tit = true; mesh.visible = false;
    const M = new THREE.Matrix4(), sc = new THREE.Matrix4().makeScale(HB, HB, HB);
    return { mesh,
      set(D, instant){ const t = A; A = B; B = t; bake(D); { const l = mu.uLv.value; l.set(l.z, l.w, D.lv[0], D.lv[1]); } mu.uA.value = A.texture; mu.uB.value = B.texture; mu.uM.value = instant ? 1 : 0; },
      mix(v){ mu.uM.value = v; }, op(v){ op = v; mesh.visible = v > .004; show.uniforms.uK.value = v; },
      // перед отрисовкой кадра, когда камера и группы уже на местах; w, h — буфер кадра
      pre(cam, w, h, t){ if (op <= .004) return; for (let p = mesh; p; p = p.parent) if (!p.visible) return;
        const f = Math.min(.6, Math.sqrt(3.6e5/(w*h))), a = Math.max(8, Math.round(w*f)), b = Math.max(8, Math.round(h*f)); if (rt.width !== a || rt.height !== b) rt.setSize(a, b);
        mesh.updateWorldMatrix(true, false); cam.updateMatrixWorld(); mu.uInv.value.copy(M.copy(mesh.matrixWorld).multiply(sc).invert()).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse); mu.uT.value = t; show.uniforms.uP.value.set(.8/a, .8/b);
        V3D.pass(R, mM, rt); } };
  }
  return { make, desc, sample, colOf, HST };
})();
