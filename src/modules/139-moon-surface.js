/* ---------- v195: настоящая Луна — одна на весь сайт ----------
   Цвет — снимки LRO (камера LROC), рельеф — высотомер LOLA ●: NASA's Scientific Visualization Studio, набор CGI Moon Kit.
   Карты: maps/moon-color (цвет) и moon-slope-e/-n (наклон поверхности на восток и на север — по нему шейдер строит нормаль).
   Наклоны усилены в несколько раз, иначе днём рельефа почти не видно ○.
   MMAP — загрузчик; BMAP отвечает на запросы карты «moon» через него. Если карты не загрузились, BMAP рисует прежнюю Луну. */
const MMAP = (() => {
  let st = 0, left = 3; const T = {}; let grid = null, disc = null, job = null;
  function load(k, src, fmt){ const im = new Image(); im.decoding = "async";
    im.onload = () => { const go = () => { const t = new THREE.Texture(im, undefined, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping); t.format = fmt; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; T[k] = t; if (!--left) done(); }; im.decode ? im.decode().then(go, go) : go(); };
    im.onerror = () => { st = -1; }; im.src = src; }
  // небольшая копия карты на процессоре: альбедо для частиц и рисунок диска для значка и полёта к Луне
  function done(){
    const w = 1024, h = 512, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true });
    const rd = im => { x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }, A = rd(T.color.image), E = rd(T.e.image), N = rd(T.n.image);
    const g = { w, h, C: new Float32Array(w*h*3), A: new Float32Array(w*h), E: new Float32Array(w*h), N: new Float32Array(w*h) };
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++){ const s = ((h - 1 - y)*w + i), q = y*w + i;                       // строки с юга на север, как в BMAP
      for (let k = 0; k < 3; k++) g.C[q*3 + k] = A[s*4 + k]/255; g.A[q] = Math.pow((A[s*4] + A[s*4 + 1] + A[s*4 + 2])/765, 1.7)*1.5; g.E[q] = E[s*4]/127.5 - 1; g.N[q] = N[s*4]/127.5 - 1; }
    grid = g; T.color.userData = { M: g, nasa: 1 }; job = paint(); st = 2; step();
  }
  // диск Луны, как его видно с Земли: тот же свет и та же сторона, что у шара на её странице
  function* paint(){
    const S = 900, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), im = x.createImageData(S, S), d = im.data, L = MOON_L, g = grid;
    for (let j = 0; j < S; j++){ const Y = 1 - (j + .5)/S*2;
      for (let i = 0; i < S; i++){ const X = (i + .5)/S*2 - 1, r2 = X*X + Y*Y; if (r2 >= 1) continue; const Z = Math.sqrt(1 - r2);
        const u = (Math.atan2(X, Z)/6.2831853 + .5)*g.w - .5, v = (Math.asin(Y)/Math.PI + .5)*g.h - .5, u0 = Math.floor(u), v0 = Math.max(0, Math.min(g.h - 2, Math.floor(v))), fu = u - u0, fv = Math.min(1, Math.max(0, v - v0));
        const a = v0*g.w + ((u0 % g.w) + g.w) % g.w, b = v0*g.w + ((u0 + 1) % g.w + g.w) % g.w, mx = (Q, k, n) => (Q[a*n + k]*(1 - fu) + Q[b*n + k]*fu)*(1 - fv) + (Q[(a + g.w)*n + k]*(1 - fu) + Q[(b + g.w)*n + k]*fu)*fv;
        const e = mx(g.E, 0, 1)*MOON_B, n = mx(g.N, 0, 1)*MOON_B, h = Math.hypot(X, Z) || 1, Ex = Z/h, Ez = -X/h, Nx = -Y*X/h, Ny = h, Nz = -Y*Z/h;
        let nx = X - e*Ex - n*Nx, ny = Y - n*Ny, nz = Z - e*Ez - n*Nz; const l = Math.hypot(nx, ny, nz), m0 = X*L[0] + Y*L[1] + Z*L[2], mu = Math.max(0, (nx*L[0] + ny*L[1] + nz*L[2])/l);
        const t = Math.min(1, Math.max(0, (m0 + .05)/.13)), lit = mu/(mu + .35)*1.12*t*t*(3 - 2*t), lum = Math.pow(mx(g.A, 0, 1)/1.5, .41), k = (j*S + i)*4, al = Math.min(1, (1 - Math.sqrt(r2))*S*.5);
        for (let q = 0; q < 3; q++){ const cc = mx(g.C, q, 3); d[k + q] = 255*Math.min(1, cc*lum*Math.pow(lum, .4)*1.02*(.018 + 1.65*lit)); } d[k + 3] = 255*al; }
      if (j % 12 === 11) yield; }
    x.putImageData(im, 0, 0); disc = c;
  }
  function step(){ const t0 = performance.now(); while (job && performance.now() - t0 < 9) if (job.next().done) job = null; if (job) setTimeout(step, 0); }
  return { want(){ if (st) return; st = 1; const b = MAPS_BIG(); load("color", b ? "maps/moon-color-4096.webp" : "maps/moon-color-2048.webp", THREE.RGBFormat); load("e", b ? "maps/moon-slope-e-4096.webp" : "maps/moon-slope-e-2048.webp", THREE.LuminanceFormat); load("n", b ? "maps/moon-slope-n-4096.webp" : "maps/moon-slope-n-2048.webp", THREE.LuminanceFormat); },
    get st(){ return st; }, get disc(){ return disc; }, T };
})();
const MOON_L = [Math.cos(.7), 0, Math.sin(.7)], MOON_B = .55;     // свет на странице Луны (uSolid = 0,7) и сила рельефа
function moonMesh(){
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
    uniforms: { uMap: { value: MMAP.T.color }, uE: { value: MMAP.T.e }, uN: { value: MMAP.T.n }, uTime: U.time, uSolid: { value: 0 }, uSpin: { value: 0 }, uA: { value: 0 }, uRay: U.ray, uLk: { value: 0 }, uDq: { value: new THREE.Matrix3() }, uB: { value: MOON_B }, uTx: { value: new THREE.Vector2() }, uTurb: { value: 0 } },
    vertexShader: BODY_VS,
    fragmentShader: `uniform sampler2D uMap, uE, uN; uniform float uSolid, uSpin, uA, uB, uLk; uniform mat3 uDq; varying vec3 vLp; varying vec3 vObj; varying vec3 vNv; varying vec3 vPv;
${S_DECL}
vec2 uvOf(vec3 n){ float a = atan(n.x, n.z)/6.2831853 + 0.5, b = fract(a + 0.5) - 0.5; return vec2(fwidth(a) < fwidth(b) + 0.0005 ? a : b, asin(clamp(n.y, -1.0, 1.0))/3.1415927 + 0.5); }
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
void main(){
  mat3 R = rotY(uSpin); vec3 ns = normalize(R*vObj), L = normalize(R*(uDq*vec3(cos(uSolid), 0.0, sin(uSolid)))); vec2 uv = uvOf(ns);
  vec3 c = texture2D(uMap, uv).rgb; float lum = dot(c, vec3(0.3333)); c = mix(vec3(lum), c, 1.35)*pow(lum, 0.98)*1.02;   // моря и материки контрастнее, цвет чуть насыщеннее
  float px = length(fwidth(ns))*60.0;                                         // мелкие кратеры и реголит — шум, только вблизи: карта их уже не различает
  float near = 1.0 - smoothstep(0.35, 1.2, px);
  float e = (texture2D(uE, uv).r*2.0 - 1.0)*uB, n = (texture2D(uN, uv).r*2.0 - 1.0)*uB;
  vec3 E = normalize(vec3(ns.z, 0.0, -ns.x) + vec3(1e-5, 0.0, 0.0)), N = cross(ns, E);
  if (near > 0.0){ float d1 = fbm(ns*90.0), d2 = fbm(ns*90.0 + E*0.03), d3 = fbm(ns*90.0 + N*0.03); e += near*(d2 - d1)*0.55; n += near*(d3 - d1)*0.55; c *= 1.0 + near*0.12*(d1 - 0.5); }
  vec3 nn = normalize(ns - e*E - n*N);
  float mu = max(dot(nn, L), 0.0), mu0 = dot(ns, L);
  float lit = mu/(mu + 0.35)*1.12*smoothstep(-0.05, 0.08, mu0);                 // закон Ломмеля — Зеелигера: диск почти не темнеет к краю
  vec3 col = c*(vec3(0.014, 0.018, 0.026) + 1.65*lit);
  // лампа-курсор: свет низко над грунтом — на ночной стороне из темноты проступают кратеры
  if (uLk > 0.003){ vec3 q = R*vLp - ns; float d2 = dot(q, q), a = max(dot(nn, q)*inversesqrt(d2), 0.0); col += c*vec3(1.0, 0.74, 0.42)*uLk*a/(a + 0.35)*1.7/(1.0 + d2*15.0); }
  gl_FragColor = vec4(col, uA);
}` });
  m.extensions.derivatives = true;
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), m); o.renderOrder = 2; return o;
}
