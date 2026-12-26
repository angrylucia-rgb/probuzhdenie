const BIO_PR = { value: PR };                // своя плотность пикселей: общую U.pr меняет лестница качества кольца (189-kadr.js)
const BIO = (() => {
  const box = $("chBio"), sky = $("bioSky"), rcv = $("bioRock"), cvs = $("bioCv"), lab = $("bioLab"), cardEl = $("bioCard"), scr = $("bioScroll"), colEl = $("bioCol");
  const NE = BIO_ERAS.length;
  let open = false, built = false, rend, scn, cam, raf = 0, last = 0, W3 = 0, H3 = 0, DPR3 = 1, ctx2;
  let ST;                                   // «Пласты камня» (strata.js): стена породы с фонарём и расколом
  let fc = 0, cmp = false, cmpK = null, cmpInfo = null, skyWas = -1, rockOff = 0, cur = -1, view = null, life = 0, lifeT = 0, lifeAt = 0, trn = null, hov = -1, sel = -1, ptr = { x: -1, y: -1, nx: 0, ny: 0, in: false };
  const smooth = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
  const hex3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const ERA_C = BIO_ERAS.map(e => hex3(e.col));

  // ---- маски → точки ----
  function decode(k){
    const [W, H, b64] = BIO_MASK[k], raw = atob(b64), M = new Uint8Array(W*H);
    let i = 0, p = 0, on = 0;
    while (i < raw.length){ let v = 0, s = 0, c; do { c = raw.charCodeAt(i++); v |= (c & 127) << s; s += 7; } while (c > 127);
      if (on) M.fill(1, p, p + v); p += v; on ^= 1; }
    return { W, H, M };
  }
  function dist(W, H, M){
    const D = new Float32Array(W*H); for (let i = 0; i < W*H; i++) D[i] = M[i] ? 1e3 : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : D[y*W + x];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const i = y*W + x; if (M[i]) D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--){ const i = y*W + x; if (M[i]) D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4); }
    return D;
  }
  const POOL = 4200, SPC = {};
  function species(k){
    if (SPC[k]) return SPC[k];
    const S = BIO_SP[k] || { rot:0 }, { W, H, M } = decode(k), D = dist(W, H, M);
    const ins = [], edg = []; let dm = 1;
    for (let i = 0; i < W*H; i++){ if (!M[i]) continue; if (D[i] <= 1.5) edg.push(i); else ins.push(i); if (D[i] > dm) dm = D[i]; }
    const LM = new Float32Array(W*H), TM = new Float32Array(W*H), RR = 4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ let m = 0; for (let k = -RR; k <= RR; k++){ const xx = x + k; if (xx >= 0 && xx < W && D[y*W + xx] > m) m = D[y*W + xx]; } TM[y*W + x] = m; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ let m = 0; for (let k = -RR; k <= RR; k++){ const yy = y + k; if (yy >= 0 && yy < H && TM[yy*W + x] > m) m = TM[yy*W + x]; } LM[y*W + x] = m; }
    const r = (ARTD[k] ? 0 : S.rot || 0)*Math.PI/180, cr = Math.cos(r), sr = Math.sin(r);
    const nx = new Float32Array(POOL), ny = new Float32Array(POOL);
    const th = new Float32Array(POOL), u = new Float32Array(POOL), v = new Float32Array(POOL), d = new Float32Array(POOL), e = new Uint8Array(POOL), sg = new Float32Array(POOL);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let j = 0; j < POOL; j++){
      const isE = edg.length && (Math.random() < .16 || !ins.length), L = isE ? edg : ins, idx = L[(Math.random()*L.length) | 0];
      const fx = idx % W + Math.random(), fy = (idx/W | 0) + Math.random(), px = fx - W/2, py = -(fy - H/2); nx[j] = fx/W; ny[j] = fy/H;
      const rx = px*cr - py*sr, ry = px*sr + py*cr;
      u[j] = rx; v[j] = ry; d[j] = Math.pow(D[idx]/dm, .6); e[j] = isE ? 1 : 0; sg[j] = Math.random() < .5 ? -1 : 1; th[j] = 1 - smooth(2.2, 5.5, LM[idx]);
      x0 = Math.min(x0, rx); x1 = Math.max(x1, rx); y0 = Math.min(y0, ry); y1 = Math.max(y1, ry);
    }
    const cx = (x0 + x1)/2, cy = (y0 + y1)/2, sc = 1/Math.max(x1 - x0, y1 - y0, 1);
    for (let j = 0; j < POOL; j++){ u[j] = (u[j] - cx)*sc; v[j] = (v[j] - cy)*sc; }
    return SPC[k] = { u, v, d, e, sg, th, nx, ny, ar: (x1 - x0)/Math.max(1, y1 - y0), fill: (ins.length + edg.length)/(W*H) };
  }
  // миниатюра силуэта для карточек (золото на прозрачном)
  const THUMB = {};
  // рисунки Люсии (BIO_ART): декодируются сразу при загрузке; дают цвет частиц, портрет и миниатюры
  const ARTD = typeof BIO_ART !== "undefined" ? BIO_ART : {}, ART = {};
  // рисунки — отдельные файлы (art/img): грузятся при входе в главу; сцена, которой рисунок нужен, ждёт его
  const ARTW = {}, ARTX = {};
  function artLoad(k, cb){
    if (ART[k] || ARTX[k] || !ARTD[k]){ if (cb) cb(); return; }
    if (ARTW[k]){ if (cb) ARTW[k].push(cb); return; }
    ARTW[k] = cb ? [cb] : []; const im = new Image(), done = () => { const L = ARTW[k]; delete ARTW[k]; L.forEach(f => f()); };
    im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
      ART[k] = { im, w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }; Object.keys(THUMB).forEach(t => { if (new RegExp("^" + k + "\\d").test(t)) delete THUMB[t]; }); done(); };
    im.onerror = () => { ARTX[k] = 1; done(); };
    im.src = ARTD[k].img; }
  // true — сцена отложена до загрузки рисунков; again() вызовется, когда все придут
  function needArt(keys, again){
    const miss = [...new Set(keys)].filter(k => ARTD[k] && !ART[k] && !ARTX[k]); if (!miss.length) return false;
    let left = miss.length; miss.forEach(k => artLoad(k, () => { if (--left === 0) again(); })); return true; }
  let artAll = false;
  function artPreload(){ if (artAll) return; artAll = true; Object.keys(ARTD).forEach(k => artLoad(k)); }
  function thumb(k, w, h){
    const key = k + w + "x" + h; if (THUMB[key]) return THUMB[key];
    if (ART[k]){ const A = ART[k], c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), sc = Math.min(w/A.w, h/A.h)*.94;
      x.drawImage(A.im, (w - A.w*sc)/2, (h - A.h*sc)/2, A.w*sc, A.h*sc); return THUMB[key] = c.toDataURL("image/webp", .9); }
    if (!BIO_MASK[k]){ const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
      x.strokeStyle = "rgba(214,172,94,.45)"; x.setLineDash([4, 4]); x.strokeRect(w*.3, h*.12, w*.4, h*.76); x.fillStyle = "rgba(214,172,94,.6)"; x.font = `${Math.round(h*.4)}px Forum, serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("?", w/2, h/2);
      return THUMB[key] = c.toDataURL(); }
    const { W, H, M } = decode(k), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    const S = BIO_SP[k] || {}, r = (S.rot || 0)*Math.PI/180, f = S.face === -1 ? -1 : 1;
    const t = document.createElement("canvas"); t.width = W; t.height = H; const tx = t.getContext("2d"), im = tx.createImageData(W, H);
    for (let i = 0; i < W*H; i++) if (M[i]){ im.data[i*4] = 255; im.data[i*4 + 1] = 214; im.data[i*4 + 2] = 150; im.data[i*4 + 3] = 255; }
    tx.putImageData(im, 0, 0);
    const bw = Math.abs(W*Math.cos(r)) + Math.abs(H*Math.sin(r)), bh = Math.abs(W*Math.sin(r)) + Math.abs(H*Math.cos(r)), sc = Math.min(w/bw, h/bh)*.92;
    x.translate(w/2, h/2); x.scale(sc*f, sc); x.rotate(-r); x.drawImage(t, -W/2, -H/2);
    return THUMB[key] = c.toDataURL();
  }

  // ---- шейдеры: вся анимация на видеокарте; процессор каждый кадр передаёт лишь несколько чисел на существо ----
  const CV = `attribute float aE; attribute float aDel; attribute float aSg; attribute float aR; attribute float aTh; attribute vec3 aC;
uniform float uT, uPR, uS, uF, uTilt, uLife, uAnim, uAl, uPlant, uAct, uPh, uFa, uHov, uArt;
uniform vec3 uC, uFos, uCol, uStone;
varying vec3 vColor; varying float vAlpha;
void main(){
  float u = position.x, v = position.y, d = position.z;
  float ca = cos(uFa), sa = sin(uFa);
  vec3 fp = vec3(uFos.x + (u*ca - v*sa)*uS*0.92, uFos.y + (u*sa + v*ca)*uS*0.92, uFos.z);
  float k = uLife <= 0.0 ? 0.0 : smoothstep(aDel, aDel + 0.45, uLife);
  vec3 p = fp, col = uStone; float a, sz = 1.0;
  if (k > 0.0){
    float lx = u*uS, ly = v*uS;
    if (uAnim > 0.5 && uAnim < 1.5) ly += 0.07*uS*sin(u*9.0 - uT*(2.0 + 3.0*uAct) + uPh)*(0.35 + abs(u))*(0.3 + 0.7*uAct);
    else if (uAnim > 1.5 && uAnim < 2.5) ly += aE*0.045*uS*sin(u*12.0 - uT*(1.5 + 2.5*uAct) + uPh) + 0.012*uS*sin(u*5.0 - uT*1.6 + uPh);
    else if (uAnim > 5.5) lx += 0.045*uS*(v + 0.5)*(v + 0.5)*sin(uT*0.45 + uPh) + 0.008*uS*(v + 0.5)*sin(uT*1.7 + u*4.0 + uPh);
    float br = 1.0 + 0.014*sin(uT*1.3 + uPh);
    vec2 q = vec2(lx*uF*br, ly*br);
    float ct = cos(uTilt), st = sin(uTilt); q = vec2(q.x*ct - q.y*st, q.x*st + q.y*ct);
    if (uAnim > 4.5 && uAnim < 5.5) q += (vec2(aR, fract(aR*7.13)) - 0.5)*0.022*uS*aTh;
    vec3 lp = vec3(uC.x + q.x, uC.y + q.y, uC.z + aSg*d*0.16*uS*(uPlant > 0.5 ? 0.5 : 1.0));
    p = mix(fp, lp, k); p.z += sin(3.14159*k)*0.9*(aSg*0.3 + 0.7);
    vec3 lc = uArt > 0.5 ? aC*(1.2 + 0.4*d) + vec3(0.04) : uCol*(0.5 + 0.5*d + aE*0.25);
    col = mix(uStone, lc, k);
    a = (aE > 0.5 ? 0.75 : 0.55 + 0.35*d)*(uPlant > 0.5 ? 0.85 : 1.0)*(0.55 + 0.45*k) + (k < 1.0 ? sin(3.14159*k)*0.4 : 0.0);
    if (uAnim > 2.5 && uAnim < 4.5) a *= 1.0 + aTh*0.7*max(0.0, sin(uT*4.0 - u*26.0 + uPh))*(0.35 + 0.65*uAct);
    if (uAnim > 4.5 && uAnim < 5.5){ a *= mix(1.0, 0.55 + 0.75*abs(sin(uT*9.0 + aR*60.0 + u*8.0)), aTh); sz += aTh*0.2; col = mix(col, vec3(0.85, 0.97, 1.0), aTh*0.35*k); }
    a *= 0.88 + 0.12*sin(uT*2.0 + aR*40.0);
  } else a = aE > 0.5 ? 0.62 : 0.2 + 0.18*d;
  a *= uAl*(1.0 + uHov*0.35);
  vec4 mv = modelViewMatrix*vec4(p, 1.0); float dd = -mv.z;
  gl_PointSize = min(1.2*(0.8 + aE*0.25)*sz*uPR*(40.0/max(dd, 0.6)), 40.0*uPR);
  gl_Position = projectionMatrix*mv;
  vColor = col; vAlpha = a*smoothstep(0.3, 2.5, dd);
}`;
  const EV = `attribute vec3 aCol; attribute float aS; attribute float aPh; attribute float aTy; attribute float aSz;
uniform float uT, uPR, uA, uPort;
varying vec3 vColor; varying float vAlpha;
void main(){
  vec3 p = position; float a = 0.5, sz = aSz;
  if (aTy < 0.5){ p.y = mod(position.y + 3.6 - uT*0.08*(0.5 + aS), 10.0) - 3.6; p.x += sin(uT*0.3 + aPh)*0.15; a = 0.22 + 0.3*aS; }
  else if (aTy < 1.5){ float w = sin(uT*0.6 + aPh*1.7); a = 0.06 + 0.08*w*w + 0.05*(1.0 - aS); }
  else if (aTy < 2.5){ a = 0.32 + 0.3*aS; }
  else if (aTy < 3.5){ p.x += sin(uT*0.8 + aPh)*0.04*aS; a = 0.35 + 0.28*aS; }
  else if (aTy < 4.5){ a = 0.2 + 0.25*aS*(0.6 + 0.4*sin(uT*1.5 + aPh)); }
  else if (aTy < 5.5){ p.x += sin(uT*0.12 + aPh)*0.6; a = 0.07 + 0.08*aS; }
  else if (aTy < 6.5){ p.x += sin(uT*0.6 + aPh + p.y*0.8)*0.22*aS*aS; a = 0.3 + 0.3*aS; }
  else if (aTy < 7.5){ p.y += sin(uT*0.4 + aPh)*0.3; p.x += cos(uT*0.3 + aPh)*0.3; a = 0.3 + 0.5*max(0.0, sin(uT*1.6 + aPh*3.0)); }
  else if (aTy < 8.5){ float tr = mod(uT*(0.5 + 0.7*aS) + aPh*8.0, 8.0); p.y += tr; p.x += sin(uT*2.2 + aPh*5.0)*0.05; a = 0.55*(1.0 - smoothstep(5.5, 8.0, tr))*smoothstep(0.0, 0.3, tr); }
  else if (aTy < 9.5){ float tr = mod(uT*0.22*(0.6 + 0.6*aS) + aPh*5.0, 5.0); p.y += tr; p.x += (aS - 0.5)*tr*0.5 + sin(uT*0.5 + aPh)*0.1*tr; a = 0.32*(1.0 - tr/5.0)*smoothstep(0.0, 0.4, tr); sz *= 1.0 + tr*0.35; }
  else if (aTy < 10.5){ float tr = mod(uT*(0.35 + 0.5*aS) + aPh*6.0, 6.0); p.y += tr; p.x += sin(uT*1.3 + aPh*7.0)*0.25*tr/6.0; a = 0.8*(1.0 - tr/6.0)*(0.6 + 0.4*sin(uT*9.0 + aPh*40.0)); }
  else if (aTy < 12.5){ p.x += sin(uT*0.07 + aPh*1.3)*1.4 + sin(uT*0.3 + aPh)*0.05; p.y += cos(uT*0.05 + aPh*2.1)*0.9; a = 0.42*(0.6 + 0.4*aS); }
  else if (aTy < 13.5){ a = (0.3 + 0.5*aS)*(0.55 + 0.45*sin(uT*1.4 + position.x*0.9 + aPh)); }
  else { float t = mod(uT + aPh*9.0, 9.0); p += vec3(-1.0, -0.42, 0.0)*(t*7.0 - aS*0.9); a = t < 1.4 ? (1.0 - aS)*(1.0 - t/1.4) : 0.0; }
  a *= (0.78 + 0.22*sin(uT*1.3 + aPh*30.0))*uA*1.3;
  vec4 mv = modelViewMatrix*vec4(p, 1.0); float dd = -mv.z;
  gl_PointSize = min(2.1*sz*uPR*(40.0/max(dd, 0.6)), 40.0*uPR);
  gl_Position = projectionMatrix*mv;
  vec2 sc = gl_Position.xy/gl_Position.w;
  a *= uPort > 0.5 ? smoothstep(-0.2, 0.12, sc.y) : smoothstep(-0.4, -0.05, sc.x);
  vColor = aCol; vAlpha = a*smoothstep(0.3, 2.5, dd);
}`;
  const RV = `attribute float aG; attribute float aTh; attribute float aDr; attribute float aS;
uniform float uPR, uOff, uBy, uTr, uLife, uPort, uIA, uIB;
uniform vec3 uCA, uCB; uniform float uB0[${NE}]; uniform float uB1[${NE}]; uniform vec3 uBC[${NE}];
varying vec3 vColor; varying float vAlpha;
vec3 bandC(float y){ vec3 c = uBC[0]; for (int i = 0; i < ${NE}; i++){ if (y >= uB0[i] && y <= uB1[i]) c = uBC[i]; } if (y > uB1[${NE - 1}]) c = uBC[${NE - 1}]; return c; }
void main(){
  float y = mod(position.y + uOff + 7.2, 14.4) - 7.2;
  bool nw = uTr > 0.5 && y < uBy;
  vec3 ec = nw ? (uIB > 0.5 ? bandC(y) : uCB) : (uIA > 0.5 ? bandC(y) : uCA);
  float lam = 0.78 + 0.26*sin(y*6.3 + sin(y*1.7)*2.0) + 0.3*(aG - 0.5);
  vec3 c = mix(vec3(0.42, 0.38, 0.33), ec, 0.68)*lam;
  float a = (0.5 + 0.5*aG)*0.42;
  float k = smoothstep(aTh*0.7, aTh*0.7 + 0.3, uLife); a *= 1.0 - k; y -= k*aDr*2.2;
  if (uTr > 0.5 && abs(y - uBy) < 0.12) a *= 2.2;
  if (uPort < 0.5) a *= smoothstep(-7.5, -3.5, position.x);
  vec4 mv = modelViewMatrix*vec4(position.x, y, position.z, 1.0); float dd = -mv.z;
  gl_PointSize = min(1.9*(0.7 + aS)*uPR*(40.0/max(dd, 0.6)), 40.0*uPR);
  gl_Position = projectionMatrix*mv;
  vColor = c; vAlpha = a*smoothstep(0.3, 2.5, dd);
}`;
  const shMat = (vs, uni) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vs, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  function geo(n, attrs){ const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, new THREE.BufferAttribute(attrs[k], k === "position" || k === "aC" ? 3 : 1)); return g; }
  const RCAP = 9000;
  let pR, pEnv = null, glowS, RU, EU;
  const v3 = c => new THREE.Vector3(c[0], c[1], c[2]);
  function build(){
    built = true;
    rend = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true });
    scn = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, .05, 200);
    const P = new Float32Array(RCAP*3), G = new Float32Array(RCAP), TH = new Float32Array(RCAP), DR = new Float32Array(RCAP), SS = new Float32Array(RCAP);
    for (let i = 0; i < RCAP; i++){ P[i*3] = (Math.random()*2 - 1)*12; P[i*3 + 1] = (Math.random()*2 - 1)*7.2; P[i*3 + 2] = -.9 + Math.random()*.7 - Math.random()*Math.random()*1.2;
      G[i] = Math.random(); TH[i] = Math.random(); DR[i] = .3 + Math.random()*.9; SS[i] = Math.random()*.6; }
    RU = { uPR: BIO_PR, uOff:{ value:0 }, uBy:{ value:99 }, uTr:{ value:0 }, uLife:{ value:0 }, uPort:{ value:0 }, uIA:{ value:1 }, uIB:{ value:1 },
      uCA:{ value:v3(STONE) }, uCB:{ value:v3(STONE) }, uB0:{ value:BAND.map(b => b[0]) }, uB1:{ value:BAND.map(b => b[1]) }, uBC:{ value:ERA_C.map(v3) } };
    pR = new THREE.Points(geo(RCAP, { position:P, aG:G, aTh:TH, aDr:DR, aS:SS }), shMat(RV, RU)); pR.frustumCulled = false; scn.add(pR);
    EU = { uPR: BIO_PR, uT:{ value:0 }, uA:{ value:0 }, uPort:{ value:0 } };
    glowS = glow(0xffe2a8, 1, 0); scn.add(glowS);
    ctx2 = lab.getContext("2d");
  }
  // цвет породы: оттенок пласта, приглушённый в камень, со слойками и зерном
  const STONE = [.42, .38, .33];
  function rockCol(ei, y, g){
    const c = ERA_C[ei], lam = .78 + .26*Math.sin(y*6.3 + Math.sin(y*1.7)*2) + .3*(g - .5);
    const m = mixc(STONE, c, .68);
    return [m[0]*lam, m[1]*lam, m[2]*lam];
  }
  // ---- порода на 2D-холсте под сценой: цвет пласта, слойки, зерно; при спуске — новый пласт поднимается снизу ----
  const RTEX = {}; let rKey = "", rcx = null, rOp = -1;
  function rockPix(ctx, w, h, rowEra){
    const im = ctx.createImageData(w, h), D = im.data;
    let seed = 1; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647;
    const nz = new Float32Array(w*h); for (let i = 0; i < w*h; i++) nz[i] = rnd();
    for (let y = 0; y < h; y++){
      const ei = rowEra(y), c = ERA_C[ei], b = mixc(STONE, c, .55);
      for (let x = 0; x < w; x++){
        const wv = Math.sin(x*.0045 + y*.0012)*14 + Math.sin(x*.017)*3, yy = y + wv;
        let v = .25 + .045*Math.sin(yy*.19) + .025*Math.sin(yy*.53 + x*.002) + .07*(nz[y*w + x] - .5);
        const fr = (yy*.027) % 1; if (fr < .03) v *= .62; else if (fr < .055) v *= 1.12;
        const i = (y*w + x)*4; D[i] = b[0]*v*255; D[i + 1] = b[1]*v*255; D[i + 2] = b[2]*v*255; D[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }
  function rockTex(e){
    const w = Math.max(2, Math.round(W3/1.5)), h = Math.max(2, Math.round(H3/1.5)), key = e + ":" + w + "x" + h;
    if (RTEX[key]) return RTEX[key];
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    if (e >= 0) rockPix(x, w, h, () => e);
    else {
      const ys = BAND.map(b => [scr2(0, b[1], -.6)[1]/1.5, scr2(0, b[0], -.6)[1]/1.5]);
      rockPix(x, w, h, y => { for (let i = 0; i < NE; i++) if (y >= ys[i][0] && y < ys[i][1]) return i; return y < ys[NE - 1][0] ? NE - 1 : 0; });
      x.fillStyle = "rgba(255,236,200,.22)"; ys.forEach(([a]) => x.fillRect(0, Math.round(a), w, 1));
    }
    return RTEX[key] = c;
  }
  function drawRock(trT, op){
    if (!rcx) rcx = rcv.getContext("2d");
    const w = Math.round(W3/1.5), h = Math.round(H3/1.5);
    if (rcv.width !== w || rcv.height !== h){ rcv.width = w; rcv.height = h; rKey = ""; }
    if (trn){ const t = smooth(0, 1, trT), A = rockTex(trn.from), B = rockTex(trn.to);
      rcx.drawImage(A, 0, -t*h); rcx.drawImage(B, 0, h - t*h);
      const g = rcx.createLinearGradient(0, h - t*h - 10, 0, h - t*h + 10); g.addColorStop(0, "rgba(255,226,170,0)"); g.addColorStop(.5, "rgba(255,226,170,.55)"); g.addColorStop(1, "rgba(255,226,170,0)");
      rcx.fillStyle = g; rcx.fillRect(0, h - t*h - 10, w, 20); rKey = "";
    } else { const k = cur + ":" + w; if (k !== rKey){ rKey = k; rcx.drawImage(rockTex(cur), 0, 0); } }
    op = Math.round(op*100)/100; if (op !== rOp){ rOp = op; rcv.style.opacity = op; }
  }
  // срез «введения»: все пласты стопкой, сверху — сегодня
  const INTRO_Y0 = 6.6, INTRO_Y1 = -6.6;
  const W_ERA = BIO_ERAS.map(e => e.n <= 5 ? .55 : 1), W_SUM = W_ERA.reduce((a, b) => a + b, 0);
  const BAND = (() => { const B = []; let y = INTRO_Y0; for (let i = NE - 1; i >= 0; i--){ const h = (INTRO_Y0 - INTRO_Y1)*W_ERA[i]/W_SUM; B[i] = [y - h, y]; y -= h; } return B; })();
  const eraAtY = y => { for (let i = 0; i < NE; i++) if (y >= BAND[i][0] && y <= BAND[i][1]) return i; return y > INTRO_Y0 ? NE - 1 : 0; };

  // ---- сцена пласта: экземпляры существ ----
  let INST = [];
  const ANIM = { still:0, drift:0, eel:1, swim:2, crawl:3, walk:4, fly:5, sway:6 };
  const LANE = { drift:"water", eel:"water", swim:"water", crawl:"floor", walk:"floor", fly:"air" };
  function makeInst(e, custom, world){
    INST.forEach(I => { scn.remove(I.o); I.o.geometry.dispose(); I.o.material.dispose(); });
    const E = e >= 0 && !custom ? BIO_ERAS[e] : null; const L = custom || [];
    if (custom){}
    else if (e < 0){ // введение: несколько окаменелостей в своих пластах
      [["trilo", 6], ["anom", 6], ["megan", 10], ["lepid", 10], ["dimet", 11], ["trex", 14], ["ammon", 14], ["mammo", 17], ["dick", 5], ["ichsa", 13]].forEach(([k, i], j) => {
        if (!BIO_MASK[k]) return; const b = BAND[i], y = (b[0] + b[1])/2; L.push({ k, x: [-3.2, 1.6, -2.6, 3.4, .2, -1.4, 2.6, -3.6, 2.2, -.4][j % 10], y, z: -.35, h: Math.min(1.5, (b[1] - b[0])*1.7), v: 0, fossilOnly: true }); });
    } else if (E && BIO_SCENE[E.id]){
      BIO_SCENE[E.id].forEach(([k, x, y, h, z, v]) => L.push({ k, x, y, z, h, v }));
    } else if (E){ // не раскрытый пласт: пара окаменелостей эпохи из галереи силуэтов, если есть
      const ks = Object.keys(BIO_CREDITS).filter(k => BIO_ERA_OF[k] === E.id).slice(0, 3);
      ks.forEach((k, j) => L.push({ k, x: [-2.4, 1.8, 0][j], y: [.8, -1.4, 2.4][j], z: -.35, h: 1.8, v: 0, fossilOnly: true }));
    }
    for (let li = L.length - 1; li >= 0; li--) if (!BIO_MASK[L[li].k]) L.splice(li, 1);
    for (const I of L){
      const S = BIO_SP[I.k] || {}, AD = ARTD[I.k] || {}, sp = species(I.k), plant = !!S.plant, anim = AD.a || S.anim || "still";
      if (((E && E.ready) || world) && !I.fossilOnly && (LANE[anim] === "floor" || anim === "sway" || anim === "still")) I.y = (typeof world === "number" ? world : BIO_FLOOR[E ? E.world : world] ?? -3.7) + I.h*.5*(sp.ar >= 1 ? 1/sp.ar : 1) - .06;
      const n = Math.min(POOL, Math.round(clamp((plant ? 500 : 800) + (plant ? 300 : 900)*I.h, 500, 4200)*(I.fossilOnly ? .6 : 1)));
      Object.assign(I, { sp, n, plant, anim, X: I.x, Y: I.y, Z: I.z, ph: Math.random()*TAU, fa: (Math.random() - .5)*.7, face: AD.f || S.face || 1,
        lane: LANE[anim], spd: Math.max(.12, Math.abs(I.v)*.85), vx: 0, vy: 0, act: 0, tl: 0, st: "rest", tm: Math.random()*2.5, tx: I.x, ty: I.y });
      I.mv = !I.fossilOnly && !plant && !!I.lane && !!I.v;
      I.F = I.dir ? I.dir*I.face : I.v ? Math.sign(I.v)*I.face : 1;
      const P = new Float32Array(n*3), aE = new Float32Array(n), aDel = new Float32Array(n), aSg = new Float32Array(n), aR = new Float32Array(n), aTh = new Float32Array(n), aC = new Float32Array(n*3), A = ART[I.k];
      for (let j = 0; j < n; j++){ P[j*3] = sp.u[j]; P[j*3 + 1] = sp.v[j]; P[j*3 + 2] = sp.d[j]; aE[j] = sp.e[j]; aDel[j] = Math.random()*.45 + (sp.v[j] + .5)*.15; aSg[j] = sp.sg[j]; aR[j] = Math.random(); aTh[j] = sp.th[j];
        if (A){ const q = (Math.min(A.h - 1, sp.ny[j]*A.h | 0)*A.w + Math.min(A.w - 1, sp.nx[j]*A.w | 0))*4; aC[j*3] = A.d[q]/255; aC[j*3 + 1] = A.d[q + 1]/255; aC[j*3 + 2] = A.d[q + 2]/255; } }
      const stone = mixc(e >= 0 ? rockCol(e, I.y, .9) : rockCol(eraAtY(I.y), I.y, .9), [1, .95, .85], .45);
      I.U = { uPR: BIO_PR, uT:{ value:0 }, uS:{ value:I.h }, uF:{ value:I.F }, uTilt:{ value:0 }, uLife:{ value:0 }, uAnim:{ value:ANIM[anim] || 0 }, uAl:{ value:1 },
        uPlant:{ value:plant ? 1 : 0 }, uArt:{ value:A ? 1 : 0 }, uAct:{ value:0 }, uPh:{ value:I.ph }, uFa:{ value:I.fa }, uHov:{ value:0 },
        uC:{ value:new THREE.Vector3(I.x, I.y, I.z) }, uFos:{ value:new THREE.Vector3(I.x, I.y, -.32) }, uCol:{ value:v3(spCol(I.k)) }, uStone:{ value:v3(stone) } };
      I.o = new THREE.Points(geo(n, { position:P, aE, aDel, aSg, aR, aTh, aC }), shMat(CV, I.U)); I.o.frustumCulled = false; scn.add(I.o);
    }
    return L;
  }
  const SPCOL = { anom:[1, .62, .42], opab:[1, .7, .58], hall:[1, .66, .74], pika:[.95, .9, .78], trilo:[1, .78, .48], marr:[.75, .85, 1], wiwa:[.92, .86, .5],
    haik:[.72, .88, .98], lepid:[.62, .82, .5], megan:[.55, .9, .95], arthr:[1, .66, .38], hylo:[.95, .78, .52], pulmo:[.92, .62, .44] };
  const spCol = k => SPCOL[k] || [1, .85, .6];

  // ---- режиссура: одновременно идут 2–3 существа, остальные отдыхают; пути — плавные дуги ----
  function target(I){
    I.tx = -4.6 + Math.random()*8.8;
    I.ty = I.lane === "floor" ? I.y : I.lane === "air" ? .4 + Math.random()*3.2 : clamp(I.y + (Math.random()*2 - 1)*1.4, -2.4, 3.6);
  }
  function direct(dt, T){
    const M = INST.filter(I => I.mv), MAX = M.length > 6 ? 3 : 2, S = INST[sel];
    let act = M.filter(I => I.st === "go").length;
    for (const I of M){
      I.tm -= dt;
      if (I === S){ if (I.st === "go") act--; I.st = "rest"; I.tm = 3; continue; }
      if (I.st === "go"){
        if (I.tm <= 0){ I.st = "rest"; I.tm = 4 + Math.random()*6; act--; }
        else if (Math.hypot(I.tx - I.X, I.ty - I.Y) < .35) target(I);
      } else if (I.tm <= 0 && act < MAX){ I.st = "go"; I.tm = 8 + Math.random()*7; target(I); act++; }
    }
    for (const I of M){
      const go = I.st === "go"; let vx = 0, vy = 0;
      if (go){ const dx = I.tx - I.X, dy = I.ty - I.Y, L = Math.hypot(dx, dy) || 1, sp = I.spd*Math.min(1, L/1.2 + .25);
        vx = dx/L*sp; vy = dy/L*sp; const w = Math.sin(T*.5 + I.ph)*.35*I.spd; if (I.lane !== "floor"){ vx += -dy/L*w; vy += dx/L*w; } }
      if (I === S){ vx = (clamp(I.X, -3.5, 3) - I.X)*.6; vy = I.lane === "floor" ? 0 : (clamp(I.Y, -2, 2.6) - I.Y)*.6; }
      const kk = Math.min(1, dt*(go ? 1.1 : 1.6));
      I.vx += (vx - I.vx)*kk; I.vy += (vy - I.vy)*kk;
      I.X += I.vx*dt; I.Y += I.vy*dt; if (I.lane === "floor") I.Y = I.y;
      I.Z += ((I === S ? I.z + 1.6 : I.z) - I.Z)*Math.min(1, dt*.8);
      I.act += (Math.min(1, Math.hypot(I.vx, I.vy)/I.spd) - I.act)*Math.min(1, dt*2);
      if (Math.abs(I.vx) > .04){ const ft = Math.sign(I.vx)*I.face; I.F += (ft - I.F)*Math.min(1, dt*2.6); }
      if (I.lane !== "floor"){ const tl = clamp(Math.atan2(I.vy, Math.abs(I.vx) + .08), -.45, .45)*Math.sign(I.F || 1)*.7; I.tl += (tl - I.tl)*Math.min(1, dt*2); }
    }
  }

  // ---- среда эпохи: точки один раз, движение — в шейдере. Типы: 0 оседает · 1 луч · 2 неподвижно · 3 колышется ·
  //      4 вода · 5 туман · 6 водоросль · 7 спора · 8 пузырёк · 9 дым/пар · 10 искра · 12 клетка · 13 мерцает · 14 метеор ----
  let envN = 0;
  const ENVSZ = { 0:1, 1:1.5, 2:1, 3:1, 4:1, 5:2.1, 6:1, 7:1.2, 8:.8, 9:1.4, 10:.9, 12:.9, 13:1.1, 14:1.3 };
  function makeEnv(world){
    if (pEnv){ scn.remove(pEnv); pEnv.geometry.dispose(); pEnv.material.dispose(); pEnv = null; }
    envN = 0; if (!world) return;
    const R = Math.random, L = [], FL = BIO_FLOOR[world] ?? -3.7;
    const add = (ty, x, y, z, s, ph, c, sz) => L.push([x, y, z, s, ph, ty, c, (sz || 1)*(ENVSZ[ty] || 1)]);
    const jit = (c, k) => { const f = 1 - k/2 + R()*k; return [c[0]*f, c[1]*f, c[2]*f]; };
    const snow = (n, c) => { for (let i = 0; i < n; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, c); };
    const rays = (k, c, n) => { for (let j = 0; j < k; j++){ const x0 = -6 + j*(13/k) + R(), sl = .18 + R()*.12; for (let i = 0; i < (n || 260); i++){ const t = R(); add(1, x0 + t*sl*9, 6.5 - t*9.5, -4 - R()*2 + (R() - .5)*.5, t, j, c); } } };
    const floor = (n, c, ty) => { for (let i = 0; i < n; i++){ const x = (R()*2 - 1)*11, z = -7 + R()*9; add(ty || 2, x, FL - .05 + .12*Math.sin(x*1.3 + z) + .15*Math.sin(x*.4 - z*.7) - R()*R()*.9, z, R(), R()*TAU, jit(c, .3)); } };
    const sponges = (k, c) => { for (let j = 0; j < k; j++){ const x = (R()*2 - 1)*7.5, z = -6 + R()*7, h = .5 + R()*1.1; for (let i = 0; i < 70; i++){ const t = R(), a = R()*TAU, r = .07 + t*.12; add(3, x + Math.cos(a)*r, FL + t*h, z + Math.sin(a)*r, t, j, c); } } };
    const weeds = (k, c, hm) => { for (let j = 0; j < k; j++){ const x = (R()*2 - 1)*8, z = -6 + R()*7, h = (hm || 2)*(.4 + R()*.6), ph = R()*TAU; for (let i = 0; i < 40; i++){ const t = i/39; add(6, x + Math.sin(t*3 + ph)*.08, FL + t*h, z, t, ph, jit(c, .2)); } } };
    const crinoids = (k, c) => { for (let j = 0; j < k; j++){ const x = (R()*2 - 1)*7.5, z = -6 + R()*6.5, h = .8 + R()*1.4, ph = R()*TAU;
      for (let i = 0; i < 30; i++){ const t = i/29; add(6, x, FL + t*h, z, t*.6, ph, c); }
      for (let a = 0; a < 7; a++){ const an = -1.2 + a*.4; for (let i = 0; i < 9; i++){ const t = i/8; add(6, x + Math.sin(an)*t*.45, FL + h + Math.cos(an)*t*.45 - t*t*.15, z, .6 + .4*t, ph, jit(c, .2)); } } } };
    const stroms = (k, c, top) => { for (let j = 0; j < k; j++){ const x = (R()*2 - 1)*8, z = -6.5 + R()*7.5, r = .4 + R()*.9, h = r*(.6 + R()*.5);
      for (let i = 0; i < 160; i++){ const a = R()*TAU, q = Math.sqrt(R()), y = h*Math.sqrt(Math.max(0, 1 - q*q)), lay = .55 + .35*Math.sin(y*28);
        add(q < .35 && top ? 13 : 2, x + Math.cos(a)*q*r, FL + y, z + Math.sin(a)*q*r*.6, R(), j, q < .35 && top ? top : [c[0]*lay, c[1]*lay, c[2]*lay]); } } };
    const vent = (x, z, c, pc) => { for (let i = 0; i < 120; i++){ const t = R(); add(2, x + (R() - .5)*.3*(1.2 - t), FL + t*1.8, z + (R() - .5)*.2, R(), 0, c); }
      for (let i = 0; i < 360; i++) add(9, x + (R() - .5)*.15, FL + 1.8, z, R(), R(), pc); };
    const bubbles = (n, c) => { for (let i = 0; i < n; i++) add(8, (R()*2 - 1)*8, FL + .2, -6 + R()*7, R(), R(), c); };
    if (world === "sea" || world === "reef" || world === "coast" || world === "shallow"){
      const deep = world === "reef" ? [.5, .85, .9] : world === "shallow" ? [.62, .86, .8] : [.55, .82, .95];
      snow(world === "shallow" ? 1800 : 2400, deep); rays(world === "shallow" ? 8 : 6, world === "shallow" ? [.85, .95, .85] : [.7, .9, 1]);
      floor(3400, world === "shallow" ? [.78, .72, .5] : [.86, .74, .5]);
      if (world === "sea") sponges(14, [.95, .7, .5]);
      if (world === "reef"){ sponges(10, [.95, .72, .55]); crinoids(14, [.95, .62, .66]); }
      if (world === "coast"){ weeds(18, [.55, .8, .55], 1.8); sponges(6, [.9, .7, .55]); }
      if (world === "shallow"){ weeds(34, [.55, .82, .5], 2.6); }
    } else if (world === "swamp"){
      for (let i = 0; i < 3200; i++){ const x = (R()*2 - 1)*11, z = -8 + R()*10; add(4, x, FL + .05 + .05*Math.sin(x*2 + z*1.3) - R()*R()*.6, z, R(), R()*TAU, [.32, .5, .48]); }
      for (let i = 0; i < 2200; i++) add(5, (R()*2 - 1)*11, FL + .1 + R()*R()*4.5, -8 + R()*8, R(), R()*TAU, [.55, .68, .58]);
      for (let k = 0; k < 26; k++){ const x = (R()*2 - 1)*8, z = -5 + R()*6.5, h = .5 + R()*.9, n = 3 + (R()*3 | 0);
        for (let f = 0; f < n; f++){ const a = (f/(n - 1 || 1) - .5)*2.2 + (R() - .5)*.3; for (let i = 0; i < 26; i++){ const t = i/25; add(3, x + Math.sin(a)*t*h*1.1, FL + .05 + Math.cos(a)*t*h - t*t*h*.35, z, t, k, [.5, .78, .42]); } } }
      for (let i = 0; i < 700; i++) add(7, (R()*2 - 1)*9, -3 + R()*8, -5 + R()*6, R(), R()*TAU, [1, .9, .55]);
    } else if (world === "hadean"){
      for (let i = 0; i < 3600; i++){ const x = (R()*2 - 1)*12, z = -12 + R()*14; add(2, x, -3.6 + .1*Math.sin(x*.9 + z*.7) - R()*R()*.4, z, R()*.6, 0, jit([.42, .2, .14], .5)); }
      for (let c = 0; c < 22; c++){ let x = (R()*2 - 1)*10, z = -11 + R()*12, a = R()*TAU; for (let i = 0; i < 70; i++){ a += (R() - .5)*.9; x += Math.cos(a)*.09; z += Math.sin(a)*.09; add(13, x, -3.55, z, R(), c, jit([1, .5, .16], .3), 1.1); } }
      for (let i = 0; i < 900; i++) add(10, (R()*2 - 1)*9, -3.5, -9 + R()*10, R(), R(), [1, .62, .25]);
      for (let i = 0; i < 700; i++) add(9, (R()*2 - 1)*9, -3.5, -9 + R()*9, R(), R(), [.55, .45, .42], 1.6);
      for (let m = 0; m < 5; m++){ const x0 = 2 + R()*9, y0 = 3 + R()*3, z0 = -9 - R()*4, ph = R(); for (let i = 0; i < 26; i++) add(14, x0, y0, z0, i/26, ph, [1, .8, .5]); }
      for (let i = 0; i < 2400; i++){ const a = R()*TAU, r = Math.sqrt(R())*2.1, x = Math.cos(a)*r, y = Math.sin(a)*r, d = .6 + .4*Math.sin(x*2.1 + y*1.3)*Math.sin(x*.9 - y*2.4); add(2, 2.6 + x, 3.4 + y, -9, .5 + .5*d, 0, [.95*d, .88*d, .78*d], 1.5); }
    } else if (world === "archean"){
      snow(1600, [.75, .7, .45]); rays(5, [1, .8, .55]); floor(3000, [.62, .5, .42]);
      stroms(16, [.72, .62, .5], [.45, .8, .55]); vent(-4.2, -3.5, [.32, .28, .26], [.4, .36, .34]); vent(3.6, -5.5, [.32, .28, .26], [.4, .36, .34]);
    } else if (world === "goe"){
      snow(800, [.7, .8, .7]); rays(5, [.95, .85, .65]); floor(2800, [.7, .38, .26]);
      for (let i = 0; i < 1800; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, jit([.95, .45, .2], .4));
      stroms(18, [.66, .5, .4], [.4, .85, .5]); bubbles(900, [.85, .97, 1]);
    } else if (world === "cells"){
      snow(1800, [.6, .85, .8]); rays(4, [.8, .95, .9], 200);
      for (let c = 0; c < 26; c++){ const x = (R()*2 - 1)*8, y = -2.6 + R()*6.2, z = -6 + R()*6.5, r = .22 + R()*.32, ph = R()*TAU, el = .7 + R()*.5;
        for (let i = 0; i < 46; i++){ const a = i/46*TAU; add(12, x + Math.cos(a)*r, y + Math.sin(a)*r*el, z, .8, ph, [.6, .9, .85]); }
        for (let i = 0; i < 14; i++){ const a = R()*TAU, q = R()*r*.28; add(12, x + r*.15 + Math.cos(a)*q, y + Math.sin(a)*q, z, 1, ph, [1, .8, .55]); }
        for (let i = 0; i < 6; i++){ const a = R()*TAU, q = r*(.4 + R()*.4); add(12, x + Math.cos(a)*q, y + Math.sin(a)*q*el, z, .6, ph, [.95, .55, .45]); } }
    } else if (world === "ice"){
      for (let i = 0; i < 5200; i++){ const x = (R()*2 - 1)*13, z = -13 + R()*14; add(2, x, -3.6 + .06*Math.sin(x*.7 + z*.4) - R()*R()*.3, z, .5 + R()*.5, 0, jit([.9, .95, 1], .2), 1.5); }
      for (let c = 0; c < 16; c++){ let x = (R()*2 - 1)*10, z = -12 + R()*13, a = R()*TAU; for (let i = 0; i < 60; i++){ a += (R() - .5)*.6; x += Math.cos(a)*.1; z += Math.sin(a)*.1; add(13, x, -3.55, z, R()*.6, c, [.45, .75, 1]); } }
      for (let r = 0; r < 6; r++){ const x0 = -10 + r*4 + R()*2, w = 1.5 + R()*2, h = .5 + R()*1.1; for (let i = 0; i < 160; i++){ const t = R()*2 - 1; add(2, x0 + t*w, -3.6 + h*(1 - t*t)*R(), -12.5 + R()*.6, R()*.6, 0, [.75, .85, .95]); } }
      for (let i = 0; i < 2200; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, [.95, .97, 1]);
    } else if (world === "mat"){
      snow(1800, [.6, .82, .85]); rays(5, [.75, .9, .95], 200); floor(2600, [.58, .62, .42]);
      for (let i = 0; i < 1600; i++){ const x = (R()*2 - 1)*10, z = -6.5 + R()*8; add(13, x, FL + .04 + .1*Math.sin(x*1.3 + z) + .12*Math.sin(x*.4 - z*.7), z, R()*.5, R()*TAU, [.5, .7, .45]); }
    } else if (world === "ocean"){
      snow(1600, [.6, .85, 1]); rays(9, [.75, .92, 1], 320);
      for (let i = 0; i < 1600; i++) add(13, (R()*2 - 1)*10, -2.5 + R()*8, -8 + R()*8, R()*.6, R()*TAU, jit([.5, .95, .8], .3), .8);
      for (let i = 0; i < 2600; i++) add(5, (R()*2 - 1)*12, -4 + R()*R()*6, -10 + R()*9, R(), R()*TAU, [.25, .5, .8]);
      for (let i = 0; i < 1500; i++){ const x = (R()*2 - 1)*12, z = -9 + R()*9; add(4, x, 6.2 + .1*Math.sin(x*1.4 + z), z, R(), R()*TAU, [.7, .9, 1]); }
      bubbles(500, [.85, .97, 1]);
    } else if (world === "deep"){
      for (let i = 0; i < 1400; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, [.55, .6, .65]);
      floor(2600, [.32, .34, .38]);
      for (let i = 0; i < 700; i++) add(13, (R()*2 - 1)*10, -3 + R()*8, -8 + R()*8, R(), R()*TAU, R() < .5 ? [.35, .75, 1] : [.4, 1, .75], .9);
      vent(-2.6, -3, [.3, .26, .26], [.5, .46, .46]); vent(3.6, -5, [.3, .26, .26], [.5, .46, .46]);
      for (let j = 0; j < 22; j++){ const x = -2.6 + (R() - .5)*3, z = -3 + R()*2, h = .3 + R()*.6, ph = R()*TAU;
        for (let i = 0; i < 14; i++){ const t = i/13; add(6, x, FL + t*h, z, t*.4, ph, t > .8 ? [1, .3, .3] : [.9, .9, .85]); } }
    } else if (["triassic", "forest", "meadow", "jungle", "savanna", "steppe", "field", "taiga", "tundra"].includes(world)){
      const W = { triassic:{ g:[.78, .5, .3], gr:[.65, .55, .3], n:0 }, forest:{ g:[.4, .42, .26], gr:[.38, .62, .32], n:900 }, meadow:{ g:[.42, .5, .28], gr:[.48, .72, .36], n:2200 },
        jungle:{ g:[.3, .34, .22], gr:[.34, .62, .3], n:1200 }, savanna:{ g:[.7, .58, .34], gr:[.86, .74, .42], n:2600 }, steppe:{ g:[.66, .66, .58], gr:[.78, .76, .58], n:2000 },
        field:{ g:[.55, .45, .3], gr:[.95, .8, .42], n:2600 }, taiga:{ g:[.82, .86, .9], gr:[.5, .56, .5], n:500 }, tundra:{ g:[.5, .48, .38], gr:[.72, .5, .36], n:2600 } }[world];
      const gy = (x, z) => FL + .15*Math.sin(x*.5 + z*.3) + .1*Math.sin(x*1.3 - z*.6) - .1;
      for (let i = 0; i < 3800; i++){ const x = (R()*2 - 1)*13, z = -13 + R()*14; add(2, x, gy(x, z) - R()*R()*.3, z, R()*.7, 0, jit(W.g, .35)); }
      for (let i = 0; i < W.n; i++){ const x = (R()*2 - 1)*11, z = -9 + R()*10, h = (world === "savanna" ? .7 : world === "field" ? .55 : world === "tundra" ? .14 : .35)*(.5 + R()), y0 = gy(x, z);
        for (let k = 0; k < 4; k++) add(3, x + k*.02*h, y0 + k/3*h, z, k/3, R()*TAU, jit(W.gr, .3)); }
      const tree = (kind, x, z, h, c, tc) => { const y0 = gy(x, z);
        for (let i = 0; i < 22; i++) add(2, x + (R() - .5)*.06*h, y0 + i/22*h*.75, z, .6, 0, tc || [.42, .3, .22]);
        if (kind === "cone"){ for (let i = 0; i < 160; i++){ const q = R(), w = (1 - q)*h*.26; add(3, x + (R()*2 - 1)*w, y0 + .25*h + q*h*.8, z + (R() - .5)*.3, q, x, jit(c, .3)); } }
        else if (kind === "ball"){ for (let i = 0; i < 200; i++){ const a = R()*TAU, b = Math.acos(2*R() - 1), r = h*.32*Math.cbrt(R()); add(3, x + Math.sin(b)*Math.cos(a)*r, y0 + h*.8 + Math.cos(b)*r*.8, z + Math.sin(b)*Math.sin(a)*r*.5, .5 + .5*R(), x, jit(c, .3)); } }
        else if (kind === "flat"){ for (let i = 0; i < 170; i++){ const a = R()*TAU, r = Math.sqrt(R())*h*.55; add(3, x + Math.cos(a)*r, y0 + h*.78 + (R() - .5)*h*.12 - r*r*.08/h, z + Math.sin(a)*r*.35, .7, x, jit(c, .3)); } }
        else if (kind === "palm"){ for (let f = 0; f < 8; f++){ const an = f/8*TAU; for (let i = 0; i < 18; i++){ const t = i/17; add(3, x + Math.cos(an)*t*h*.38, y0 + h*.78 + .25*h*t - .5*h*t*t*.6, z + Math.sin(an)*t*h*.2, .4 + .6*t, x, jit(c, .25)); } } }
        else if (kind === "cycad"){ for (let f = 0; f < 10; f++){ const an = f/10*TAU; for (let i = 0; i < 10; i++){ const t = i/9; add(3, x + Math.cos(an)*t*h*.5, y0 + h*.3 + t*h*.3 - t*t*h*.35, z + Math.sin(an)*t*h*.25, t, x, jit(c, .25)); } } } };
      const forest = (n, kinds, c, hmin, hmax, zmin, zmax) => { for (let t = 0; t < n; t++){ const x = (R()*2 - 1)*11, z = zmin + R()*(zmax - zmin); tree(kinds[(R()*kinds.length) | 0], x, z, hmin + R()*(hmax - hmin), c); } };
      if (world === "triassic"){ forest(10, ["cone"], [.42, .5, .3], 1.5, 3.2, -12, -5); forest(8, ["cycad"], [.5, .62, .32], .8, 1.4, -6, 0);
        for (let i = 0; i < 1500; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*3, -9 + R()*9, R(), R()*TAU, [.9, .62, .4]); }
      if (world === "forest"){ forest(18, ["cone"], [.3, .5, .3], 4, 8, -13, -6); forest(12, ["cycad"], [.42, .66, .34], .9, 1.8, -6, .5);
        for (let i = 0; i < 1800; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*4, -10 + R()*9, R(), R()*TAU, [.6, .72, .6]); }
      if (world === "meadow"){ forest(12, ["ball", "cone"], [.36, .6, .32], 2.5, 5, -12, -5);
        const FC = [[1, .55, .7], [1, .9, .4], [.9, .9, 1], [.8, .5, 1]];
        for (let i = 0; i < 900; i++){ const x = (R()*2 - 1)*10, z = -8 + R()*9; add(3, x, gy(x, z) + .3 + R()*.25, z, .8, R()*TAU, FC[(R()*4) | 0], 1.3); }
        for (let i = 0; i < 500; i++) add(7, (R()*2 - 1)*9, -3 + R()*4, -6 + R()*6, R(), R()*TAU, [1, .9, .5]); }
      if (world === "jungle"){ forest(22, ["ball", "palm", "ball"], [.3, .6, .3], 3, 7, -13, -3); forest(6, ["palm"], [.38, .66, .34], 2, 3.5, -3, .5);
        for (let i = 0; i < 2000; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*5, -10 + R()*9, R(), R()*TAU, [.55, .7, .58]);
        for (let i = 0; i < 400; i++) add(7, (R()*2 - 1)*9, -3 + R()*5, -6 + R()*6, R(), R()*TAU, [.8, 1, .55]); }
      if (world === "savanna"){ forest(9, ["flat"], [.5, .6, .3], 2, 3.2, -12, -3);
        for (let i = 0; i < 1200; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*2.5, -10 + R()*9, R(), R()*TAU, [.95, .8, .55]); }
      if (world === "steppe"){ for (let i = 0; i < 2600; i++){ const x = (R()*2 - 1)*14, t = R(); add(2, x, FL + .2 + t*(1.6 + .6*Math.sin(x*.4)), -14 + R()*.8, .4 + .6*t, 0, jit([.85, .92, 1], .15), 1.3); }
        for (let i = 0; i < 1600; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, [.95, .97, 1]);
        for (let i = 0; i < 1000; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*2, -10 + R()*9, R(), R()*TAU, [.85, .88, .9]); }
      if (world === "taiga"){ forest(30, ["cone"], [.18, .36, .26], 4, 8.5, -13, -4); forest(6, ["cone"], [.22, .4, .3], 2.5, 4, -4, .5);
        for (let i = 0; i < 2000; i++) add(0, (R()*2 - 1)*10, -3.6 + R()*10, -7 + R()*8.5, R(), R()*TAU, [.95, .97, 1]);
        for (let i = 0; i < 900; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*3, -10 + R()*9, R(), R()*TAU, [.8, .85, .9]); }
      if (world === "tundra"){ for (let i = 0; i < 2600; i++){ const x = (R()*2 - 1)*14, t = R(); add(2, x, FL + .2 + t*(1.4 + .7*Math.sin(x*.35 + 1)), -14 + R()*.8, .4 + .6*t, 0, jit(t > .6 ? [.92, .94, 1] : [.55, .58, .62], .15), 1.3); }
        for (let i = 0; i < 700; i++){ const x = (R()*2 - 1)*10, z = -9 + R()*10; add(3, x, gy(x, z) + .08 + R()*.12, z, .8, R()*TAU, R() < .5 ? [.95, .95, .9] : [.9, .4, .5], 1.1); }
        for (let i = 0; i < 1400; i++){ const x = (R()*2 - 1)*12, z = -12 + R()*12; add(13, x, gy(x, z) + .02, z, R()*.5, R()*TAU, [.55, .66, .45]); }
        for (let i = 0; i < 900; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*2.5, -10 + R()*9, R(), R()*TAU, [.82, .84, .92]); }
      if (world === "field"){ forest(8, ["ball"], [.36, .58, .32], 2.4, 4, -12, -7);
        for (let h = 0; h < 4; h++){ const x = -9 + h*5 + R()*2, z = -10 - R()*2, y0 = gy(x, z); for (let i = 0; i < 160; i++){ const u = R()*1.6 - .8, v = R()*1.1; add(2, x + u, y0 + v + (v > .8 ? -(Math.abs(u) - .8)*0 : 0) + (v > .8 ? (.8 - Math.abs(u))*.5 : 0), z, .6, 0, v > .8 ? [.7, .4, .3] : [.85, .78, .62]); } }
        for (let i = 0; i < 800; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*2.5, -10 + R()*9, R(), R()*TAU, [.9, .85, .7]); }
    } else if (world === "today"){
      snow(2200, [.6, .85, .95]); rays(7, [.75, .92, 1]); floor(3200, [.8, .74, .58]); sponges(10, [1, .6, .5]); crinoids(6, [.95, .5, .7]); weeds(14, [.5, .8, .6], 1.8);
    } else if (world === "desert"){
      for (let i = 0; i < 4200; i++){ const x = (R()*2 - 1)*13, z = -13 + R()*15; add(2, x, FL + .25*Math.sin(x*.5 + z*.3) + .15*Math.sin(x*1.3 - z*.6) - .1 - R()*R()*.3, z, R()*.8, 0, jit([.85, .45, .3], .35)); }
      for (let t = 0; t < 12; t++){ const x = (R()*2 - 1)*11, z = -12 + R()*6, h = 1.2 + R()*1.8, y0 = FL + .2 + .25*Math.sin(x*.5 + z*.3);
        for (let i = 0; i < 110; i++){ const q = R(), w = (1 - q)*h*.28; add(3, x + (R()*2 - 1)*w, y0 + .3 + q*h, z, q, t, jit([.4, .55, .35], .3)); }
        for (let i = 0; i < 16; i++) add(2, x, y0 + i/16*.4, z, .5, 0, [.45, .3, .22]); }
      for (let i = 0; i < 1600; i++) add(5, (R()*2 - 1)*11, FL + R()*R()*3.5, -9 + R()*9, R(), R()*TAU, [.9, .55, .38]);
    }
    const n = envN = Math.min(L.length, 11000), P = new Float32Array(n*3), C = new Float32Array(n*3), aS = new Float32Array(n), aPh = new Float32Array(n), aTy = new Float32Array(n), aSz = new Float32Array(n);
    for (let i = 0; i < n; i++){ const q = L[i]; P[i*3] = q[0]; P[i*3 + 1] = q[1]; P[i*3 + 2] = q[2]; aS[i] = q[3]; aPh[i] = q[4]; aTy[i] = q[5]; C[i*3] = q[6][0]; C[i*3 + 1] = q[6][1]; C[i*3 + 2] = q[6][2]; aSz[i] = q[7]; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aCol", new THREE.BufferAttribute(C, 3));
    [["aS", aS], ["aPh", aPh], ["aTy", aTy], ["aSz", aSz]].forEach(([k, v]) => g.setAttribute(k, new THREE.BufferAttribute(v, 1)));
    pEnv = new THREE.Points(g, shMat(EV, EU)); pEnv.frustumCulled = false; scn.add(pEnv);
  }

  // ---- кадр ----
  function setEra(cu, fl, e){ if (e < 0) fl.value = 1; else { fl.value = 0; const c = ERA_C[e]; cu.value.set(c[0], c[1], c[2]); } }
  function frame(now){
    raf = open ? requestAnimationFrame(frame) : 0; if (menuOpen){ last = performance.now(); return; } fc++;
    if (FILM.opaque){ last = now; return; }   // v153: под фильмом сцена Биосферы не рисуется
    const dt = Math.min(.1, (now - last)/1000 || 0); last = now; const T = now/1000;
    if (mechOn){ mechFrame(dt, T); return; }
    const port = W3 < 760, mx = box.classList.contains("tm-max");
    // переход «спуск сквозь пласты»
    let trT = 1;
    if (trn){ trn.t += dt/1.15; trT = trn.t; rockOff += dt/1.15*6; if (trn.t >= 1){ const was = trn; trn = null; arrive(was.to); trT = 1; } }
    // оживание
    if (lifeAt && now > lifeAt){ lifeAt = 0; lifeT = 1; hint(); }
    const lp = life; life += (lifeT - life)*Math.min(1, dt*(lifeT > life ? .9 : 1.6)); if (Math.abs(lifeT - life) < .003) life = lifeT;
    if (lp < .97 && life >= .97) hint();
    // наведение: не чаще одного раза за кадр (мыши 500–1000 Гц шлют события чаще кадров)
    if (ptr.mv){ ptr.mv = false; const q = pick(ptr.x, ptr.y); if (q !== hov){ hov = q; cvs.style.cursor = q >= 0 ? "pointer" : ""; } }
    // камера: лёгкий параллакс за указателем
    ptr.nx += ((ptr.in ? ptr.x/W3*2 - 1 : 0) - ptr.nx)*Math.min(1, dt*2); ptr.ny += ((ptr.in ? ptr.y/H3*2 - 1 : 0) - ptr.ny)*Math.min(1, dt*2);
    { const bk = 1 - BARE.k; cam.setViewOffset(W3, H3, port ? 0 : -W3*(mx ? .25 : .17)*bk, port ? H3*.24*bk : 0, W3, H3); }
    const D = port ? 21 : 14;
    const intro = cur < 0 && !cmp && !bmOn; cam.position.set(ptr.nx*.35, -ptr.ny*.2 + (intro ? 0 : .2), D); cam.lookAt(0, intro ? 0 : .1, -2);
    // панорама эпохи: камера опускается и отъезжает, параллакс сильнее; переход — вместе с оживанием
    if (PAN && PAN.img){ cam.position.set(0, .2, D); cam.lookAt(0, .1, -2); cam.updateMatrixWorld(); }
    const pk = PAN && !PAN.img && !cmp && !bmOn ? smooth(.05, .85, life)*(trn ? Math.max(0, 1 - trT*3) : 1) : 0;
    if (pk > 0){ const K = PAN.S.camK, Dp = port ? K.Dp : K.D;
      cam.position.set(ptr.nx*(.35 + .9*pk), -ptr.ny*(.2 + .15*pk) + .2 + (K.y - .2)*pk, D + (Dp - D)*pk); cam.lookAt(ptr.nx*.25*pk, .1 + (K.look - .1)*pk, -2); }
    // порода: зёрна (шейдер) и 2D-холст
    RU.uOff.value = rockOff; RU.uTr.value = trn ? 1 : 0; RU.uBy.value = trn ? -7.6 + trT*15.2 : 99;
    setEra(RU.uCA, RU.uIA, trn ? trn.from : cur); setEra(RU.uCB, RU.uIB, trn ? trn.to : cur);
    RU.uLife.value = !trn && cur >= 0 ? life : 0; RU.uPort.value = port ? 1 : 0; pR.visible = !cmp && !bmOn && !(PAN && !trn && life > .9);
    if (ST){ ST.show(open && !FILM.opaque && !mechOn && !cmp && !bmOn && !gal.on && (lifeT < .5 || ST.busy)); if (ST.active !== box.classList.contains("bio-strata")) box.classList.toggle("bio-strata", ST.active); BBAG.attach(ST); BBAG.show(ST.active && !ST.busy && lifeT < .5 && cur >= 0 && !view && !BDET.on, cur >= 0 ? BIO_ERAS[cur].id : null); }
    const under = ST && ST.covers();                 // стена закрывает сцену целиком — её не рисуем
    if (!under) drawRock(trT, cmp || bmOn ? 0 : trn || cur < 0 ? 1 : 1 - smooth(.05, .8, life));
    // среда
    const envA = cmp ? 0 : bmOn ? 1 : smooth(.25, 1, life)*(trn ? Math.max(0, 1 - trT*3) : 1);
    EU.uT.value = T; EU.uA.value = envA; EU.uPort.value = port ? 1 : 0; if (pEnv) pEnv.visible = envA > .01;
    if (PAN){ const k = 1 - Math.exp(-Math.min(dt, .1)*2.4);
      sceneT = T;
      if (PAN.img){ const shown = bmOn ? !cmp : !cmp && !trn && lifeT > .5 && life > .5, id = bmOn ? "bm_" + BIO_BIOMES[bi].id : cur >= 0 ? BIO_ERAS[cur].id : null;
        if (shown && !view){ BSKY.enter(id, !bmOn); skyOn = true; } else if (!shown && skyOn){ BSKY.leave(); skyOn = false; }
        BSKY.show(!BEXT.on && !BDET.on && shown && !gal.on && envA > .6 && !(ST && ST.busy && ST.left > .4));
        const ik = skyOn && !BEXT.on ? BSKY.frame(dt, T, PAN, cam, ZP) : 0, ax = Math.sin(T*.052)*.9, tx = port ? gpx : gpx + (ax - gpx)*ik; panX += (tx - panX)*k*(1 - .75*ik); panY += (gpy*(1 - ik) - panY)*k*(1 - .75*ik); panZ += (ik*.07*(.5 + .5*Math.sin(T*.041 + 1)) - panZ)*Math.min(1, dt*.6); }
      if (PAN.img && BEXT.on) extStep(dt, T); else if (PAN.ext){ PAN.ext = null; BLIGHT.calm(); BSKY.set(.5); }
      // один сглаженный сигнал и для сдвига панорамы, и для глубинного параллакса — иначе два слоя движения с разной инерцией дают рывки
      PAN.update(T, cmp ? 0 : bmOn ? (PAN.img ? 1 : 0) : envA, port ? 0 : (PAN.img ? panX : ptr.nx)*.9, -(PAN.img ? panY : ptr.ny)*.5, dt);
      if (PAN.img){ if (!(fc % 30) && !fold){ const r = box.querySelector(".time-in").getBoundingClientRect(); panL = port ? 0 : Math.min(.6, (r.right + 24)/W3); }
        PAN.layout(cam, port, ZP, port ? -ptr.nx : panX, foldK, panL, panY, panZ); panoLayoutImg(); manFrame(T, envA);
        if (PAN.C.wl && PAN.st.rect && life > .5){ WLV.set(0, PAN.st.rect.y1 - PAN.C.wl*PAN.st.rect.H, ZP).project(cam); const under = (gpy + 1)/2 > (1 - WLV.y)/2 ? 1 : 0;   // v145: курсор ниже линии воды
          if (under !== wetSnd){ wetSnd = under; Music.muffle(under); } } else if (wetSnd){ wetSnd = 0; Music.muffle(0); } } }
    const pon = !!PAN && (bmOn ? !!PAN.img : envA > .35) && !cmp; if (pon !== box.classList.contains("bio-pano")) box.classList.toggle("bio-pano", pon);
    const hid = fold && pon; if (hid !== box.classList.contains("bio-hide")){ box.classList.toggle("bio-hide", hid); foldBtn(); }
    foldK += ((hid || BARE.on ? 1 : 0) - foldK)*Math.min(1, dt*3.2);
    // существа: режиссура на процессоре (несколько чисел), точки — в шейдере
    const instA = trn ? Math.max(0, 1 - trT*3.2) : 1, living = (cur >= 0 || bmOn) && !trn && !cmp;
    if (living && life > .6) direct(dt, T);
    if (cmp) life = lifeT = 1;
    // v146: сборка существ из частиц начинается, когда камень уже осыпался (раньше шла под падающей стеной и была не видна)
    if (PAN && PAN.img && !bmOn && !cmp && ST){ const go = lifeT > .5 && life > .97 && (!ST.busy || (ST.left > 0 && ST.left < 1.5));   /* v148: проявление — за 1,5 с до конца раскола */ asm = go ? Math.min(1, asm + dt/2.6) : (lifeT > .5 ? asm : Math.max(0, asm - dt/1.1)); } else asm = life;
    for (let q = 0; q < INST.length; q++){
      const I = INST[q], u = I.U, lifeI = I.fossilOnly ? 0 : asm;
      let Yb = I.Y;
      if (PAN){}
      else if (I.anim === "fly") Yb += Math.sin(T*1.1 + I.ph)*(I.st === "go" ? .08 : .2)*lifeI;
      else if (I.anim === "swim" || I.anim === "eel") Yb += Math.sin(T*.7 + I.ph)*.1*lifeI;
      else if (I.anim === "walk") Yb += .02*I.h*Math.abs(Math.sin(T*3.4 + I.ph))*I.act;
      u.uT.value = T; u.uLife.value = lifeI; u.uAl.value = PAN ? instA*(1 - smooth(.86, 1, asm)) : instA; u.uHov.value = q === hov || q === sel ? 1 : 0;
      if (I.spr){ const su = I.spr.material.uniforms, rev = smooth(.62, .97, asm)*(BEXT.on ? BEXT.life(I.k, (I.ph*7.13) % 1) : 1); su.uT.value = T; su.uRev.value = rev;   // v145: рисунок «проявляется» из частиц фронтом с золотой кромкой
        su.uA.value = instA*Math.min(1, rev*8)*(cmp || (bmOn && !(PAN && PAN.img)) ? 0 : 1); su.uHov.value = u.uHov.value; I.spr.visible = su.uA.value > .004; if (I.shd){ I.shd.material.uniforms.uA.value = su.uA.value*rev*.55*Math.max(0, 1 - 1.6*(I.hz || 0)); I.shd.visible = I.spr.visible; } if (I.cst){ const L = BLIGHT.S; I.cst.material.uniforms.uA.value = su.uA.value*rev*(.34*L.day + .40*L.gold + .16*L.night)*(1 - .85*BLIGHT.U.uStorm.value)*Math.max(0, 1 - 1.6*(I.hz || 0)); I.cst.visible = I.spr.visible; } }
      u.uC.value.set(I.X, Yb, I.Z); u.uF.value = I.F; u.uTilt.value = I.tl; u.uAct.value = I.act;
      I.o.visible = instA > .005 && !(PAN && life > .975);
      I.sx = I.X; I.sy = Yb;
    }
    // подсветка выбранного
    if (sel >= 0 && INST[sel] && life > .9 && !trn){ const I = INST[sel]; glowS.position.set(I.sx, I.sy, I.Z - .3); glowS.scale.setScalar(I.h*1.4); glowS.material.opacity += (.22 - glowS.material.opacity)*Math.min(1, dt*3); }
    else glowS.material.opacity *= Math.max(0, 1 - dt*4);
    const skyA = (envA*100 | 0)/100; if (skyA !== skyWas){ skyWas = skyA; sky.style.opacity = skyA; }
    if (!under) rend.render(scn, cam);
    overlay(T);
  }
  // экранный прямоугольник существа (для наведения и подписи)
  const V3 = new THREE.Vector3();
  function scr2(x, y, z){ V3.set(x, y, z).project(cam); return [(V3.x + 1)/2*W3, (1 - V3.y)/2*H3]; }
  function pick(px, py){
    if (cmp || (cur < 0 && !bmOn) || trn || life < .8 || BEXT.on) return -1;
    let best = -1, bs = 1e9;
    INST.forEach((I, q) => { if (I.fossilOnly) return; const sp = I.sp, hw = (sp.ar >= 1 ? .5 : .5*sp.ar)*I.h, hh = (sp.ar >= 1 ? .5/sp.ar : .5)*I.h;
      const a = scr2(I.sx - hw, I.sy + hh, I.Z), b = scr2(I.sx + hw, I.sy - hh, I.Z);
      const x0 = Math.min(a[0], b[0]) - 6, x1 = Math.max(a[0], b[0]) + 6, y0 = Math.min(a[1], b[1]) - 6, y1 = Math.max(a[1], b[1]) + 6;
      if (px < x0 || px > x1 || py < y0 || py > y1) return;
      const area = (x1 - x0)*(y1 - y0)*(I.plant ? 6 : 1) - I.Z*1e3; if (area < bs){ bs = area; best = q; } });
    return best;
  }
  // очистка слоя подписей; два вызова — обход редкой ошибки ускоренного 2D-холста (первый clearRect после текста иногда теряется)
  function labClear(){ ctx2.setTransform(1, 0, 0, 1, 0, 0); ctx2.clearRect(0, 0, lab.width, lab.height); ctx2.clearRect(0, 0, lab.width, lab.height); }
  let labDirty = true;
  function overlay(T){
    const c = ctx2, q = hov >= 0 ? hov : -1, draw = cmp || (q >= 0 && INST[q] && !trn);
    if (!draw && !labDirty && !webOn && webK <= .01) return;   // пустой слой подписей не перерисовываем каждый кадр
    if (webOn || webK > .01){ webK += ((webOn ? 1 : 0) - webK)*.06; labClear(); labDirty = true; c.setTransform(DPR3, 0, 0, DPR3, 0, 0); if (PAN && PAN.img && !trn && !BEXT.on && webK > .02) webDraw(c, T); return; }
    labClear(); labDirty = draw; c.setTransform(DPR3, 0, 0, DPR3, 0, 0);
    if (cmp){ cmpOverlay(c); return; }
    if (!draw) return;
    const I = INST[q], sp = I.sp, hh = (sp.ar >= 1 ? .5/sp.ar : .5)*I.h, p = scr2(I.sx, I.sy - hh - .12, I.Z), S = BIO_SP[I.k];
    c.font = "400 17px Forum, Georgia, serif"; c.textAlign = "center"; c.textBaseline = "top";
    c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = "rgba(5,6,12,.85)"; c.strokeText(S.ru, p[0], p[1] + 4);
    c.fillStyle = "rgba(255,222,170,.92)"; c.fillText(S.ru, p[0], p[1] + 4);
    c.font = "12px 'JetBrains Mono', monospace"; c.fillStyle = "rgba(220,205,180,.55)"; c.fillText("нажмите — портрет", p[0], p[1] + 26);
  }

  // пласты, которые закончились одним из пяти великих вымираний
  const MASS = { ordovician:"вымирание · 443 млн лет", devonian:"вымирание · 372–359 млн лет", permian:"вымирание · 252 млн лет", triassic:"вымирание · 201 млн лет", cretaceous:"вымирание · 66 млн лет" };
  // ---- колонна пластов ----
  function column(){
    // v215: керн — столбик настоящих пород (миниатюры стен); цветная кайма слева — цвет эпохи на международной шкале, красная черта — массовое вымирание на границе
    colEl.innerHTML = BIO_ERAS.slice().reverse().map(E => { const i = E.n - 1, x = MASS[E.id];
      return `<button data-e="${i}" class="${i === cur && !cmp ? "on" : ""} ${E.ready ? "rd" : ""}${x ? " mx" : ""}" style="--c:${E.col};--r:url(${"strata/th/"}${E.id}.webp);flex-grow:${W_ERA[i]}" aria-label="${esc(E.nm + ", " + E.t + (x ? ". На верхней границе — массовое вымирание" : ""))}" data-hover><span>${esc(E.nm)}${x ? `<em>${x}</em>` : ""}</span></button>`; }).join("");
    colEl.querySelectorAll("[data-e]").forEach(b => b.onclick = () => go(+b.dataset.e));
  }
  function hint(){
    const h = $("bioHint"); if (!h) return;
    h.textContent = mechOn ? (MK === "basics" ? "Живая схема · переключайте в карточке" : "Живая модель · меняйте условия в карточке") : bmOn ? "Биом сегодня · наведите на существо — имя · нажмите — портрет" : cmp ? "Сравнение размера · линейка внизу" : cur < 0 ? "Листайте вниз — вглубь времени · вверх — к корням сейбы · или выберите пласт в колонне справа"
      : !BIO_ERAS[cur].ready ? "Пласт ещё не раскрыт — листайте дальше вниз"
      : life < .5 ? (ST ? (ST.hasFossil(NE - 1 - cur) ? "Курсор — фонарь · найдите окаменелость и нажмите на неё" : "Курсор — фонарь · ведите по стене") : "Окаменелости в породе… сейчас они оживут") : "Наведите на существо — имя · нажмите — портрет";
    const mb = $("bioMechB"), ab = $("bioBasB"), bb = $("bioBmB"), mm = mechOn && MK === "mech", ba = mechOn && MK === "basics";
    const tt = (el, on, o) => { if (on) el.title = backLabel(o); else el.removeAttribute("title"); };
    if (mb){ mb.textContent = mm ? "← Назад" : "Механизмы эволюции"; mb.setAttribute("aria-pressed", String(mm)); tt(mb, mm, mOrigin); }
    if (ab){ ab.textContent = ba ? "← Назад" : "Основы биологии"; ab.setAttribute("aria-pressed", String(ba)); tt(ab, ba, mOrigin); }
    if (bb){ bb.textContent = bmOn ? "← Назад" : "Биомы Земли"; bb.setAttribute("aria-pressed", String(bmOn)); tt(bb, bmOn, bOrigin); }
    const gb = $("bioGalB"); if (gb){ gb.textContent = gal.on ? "← Назад" : "Галерея существ"; gb.setAttribute("aria-pressed", String(gal.on)); tt(gb, gal.on, gOrigin); }
    // v177: «Назад» туда, откуда пришли в Биосферу (слой станции и т. п.), — пока не включён ни один режим
    const xb = $("bioXBack"); if (xb){ xb.hidden = !(xOrigin && !mechOn && !bmOn && !gal.on); if (xOrigin) xb.title = backLabel(xOrigin); }
    const db = $("bioDetB"); if (db) db.hidden = mechOn || cmp || bmOn || gal.on; const lb = $("bioLife"); if (lb){ lb.hidden = mechOn || cmp || bmOn || !(cur >= 0 && BIO_ERAS[cur].ready); lb.textContent = lifeT > .5 ? "Вернуть в камень" : "Оживить окаменелости"; lb.setAttribute("aria-pressed", String(lifeT > .5)); }
    const fb = $("bioFilm"); if (fb) fb.hidden = mechOn || cmp || bmOn || gal.on || !(cur >= 0 && BIO_ERAS[cur].ready && FILM.has(BIO_ERAS[cur].id));
  }

  // ---- глобус эпохи: положение материков (BIO_PALEO), 2D-холст в карточке, ортографическая проекция ----
  const PALEO = {};
  function paleo(age){
    if (PALEO[age]) return PALEO[age];
    if (!BIO_PALEO[age]) return new Float32Array(0);   // файл материков не загрузился — глобус без суши, но без ошибки
    const raw = atob(BIO_PALEO[age]), M = new Uint8Array(360*180); let i = 0, p = 0, on = 0;
    while (i < raw.length){ let v = 0, s = 0, c; do { c = raw.charCodeAt(i++); v |= (c & 127) << s; s += 7; } while (c > 127); if (on) M.fill(1, p, p + v); p += v; on ^= 1; }
    const P = [];   // точки суши на сетке 1,5°, на сфере
    for (let la = -88.5; la < 90; la += 1.5){ const st = 1.5/Math.max(.2, Math.cos(la*Math.PI/180)); for (let lo = -180; lo < 180; lo += st){
      const yi = Math.min(179, Math.floor(la + 90)), xi = (Math.floor(lo + 180) + 360) % 360; if (!M[yi*360 + xi]) continue;
      const a = la*Math.PI/180, b = lo*Math.PI/180; P.push(Math.cos(a)*Math.cos(b), Math.sin(a), Math.cos(a)*Math.sin(b)); } }
    return PALEO[age] = new Float32Array(P);
  }
  let gRaf = 0, gRot = .6, gDrag = null;
  function globeStart(age, col){
    cancelAnimationFrame(gRaf); const cv = $("bioGlobe"); if (!cv) return;
    const P = paleo(age), d = Math.min(2, devicePixelRatio || 1), S = cv.clientWidth || 220; cv.width = cv.height = S*d; const x = cv.getContext("2d"); x.scale(d, d);
    const R = S*.44, c = S/2, cc = col.map(v => Math.round(v*255)), tilt = .35;
    cv.onpointerdown = e => { gDrag = { x: e.clientX, r: gRot }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (gDrag) gRot = gDrag.r + (e.clientX - gDrag.x)*.012; };
    cv.onpointerup = cv.onpointercancel = () => { gDrag = null; };
    let last = performance.now();
    const draw = now => {
      if (!open || !document.body.contains(cv)){ gRaf = 0; return; }
      // глобус ушёл из вида (карточку прокрутили, свернули или открыт опыт) — не рисуем, только ждём
      const vr = cv.getBoundingClientRect();
      if (vr.width === 0 || vr.bottom < 0 || vr.top > innerHeight || box.classList.contains("bio-hide")){ last = now; gRaf = requestAnimationFrame(draw); return; }
      const dt = Math.min(.1, (now - last)/1000); last = now; if (!gDrag) gRot += dt*.12;
      x.clearRect(0, 0, S, S);
      const g = x.createRadialGradient(c - R*.3, c - R*.35, R*.1, c, c, R); g.addColorStop(0, "rgba(40,70,110,.55)"); g.addColorStop(1, "rgba(8,14,30,.75)");
      x.fillStyle = g; x.beginPath(); x.arc(c, c, R, 0, TAU); x.fill(); x.strokeStyle = "rgba(214,172,94,.35)"; x.lineWidth = 1; x.stroke();
      const cr = Math.cos(gRot), sr = Math.sin(gRot), ct = Math.cos(tilt), st = Math.sin(tilt);
      for (let i = 0; i < P.length; i += 3){
        let X = P[i]*cr - P[i + 2]*sr, Z = P[i]*sr + P[i + 2]*cr, Y = P[i + 1];
        const Y2 = Y*ct - Z*st, Z2 = Y*st + Z*ct; if (Z2 < 0) continue;
        const l = .35 + .65*Math.max(0, X*-.4 + Y2*.5 + Z2*.75);
        x.fillStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${(.35 + .65*l).toFixed(2)})`; x.fillRect(c + X*R - .9, c - Y2*R - .9, 1.8, 1.8);
      }
      gRaf = requestAnimationFrame(draw); };
    gRaf = requestAnimationFrame(draw);
  }
  function globeHTML(E){
    if (E.map == null) return E.n <= 3 ? `<h4>Материки</h4><p class="tm-pr bio-p">${mk("h")} Какими были материки так давно, почти неизвестно: от тех пород сохранились лишь обломки.</p>`
      : `<h4>Материки</h4><p class="tm-pr bio-p">${mk("h")} Для эпох старше миллиарда лет реконструкции материков очень неуверенны — разные модели расходятся, поэтому глобуса здесь нет.</p>`;
    return `<h4>Материки · ${E.map ? "≈ " + E.map + " млн лет назад" : "сегодня"}</h4><div class="bio-globe"><canvas id="bioGlobe" aria-label="Глобус: положение материков в эту эпоху"></canvas>
      <p class="bio-cr">${mk("h")} ${E.map > 320 ? `Древние материки и микроконтиненты по модели движения плит Merdith et al. 2021 (GPlates, EarthByte). Для эпох старше ≈ 540 млн лет положения особенно неуверенны; долгота условна — глобус можно вращать.` : `Нынешние очертания материков, перенесённые в их положение той эпохи по палеомагнитным полюсам вращения (открытый пакет PmagPy). Древние берега и мелкие моря не показаны; долготу палеомагнетизм не определяет — глобус можно вращать.`}</p></div>`;
  }

  // ======== 13г · галерея существ: фильтры, поиск, сравнение размера с человеком ========
  const SP_ERA = {}; BIO_ERAS.forEach((E, i) => (E.sp || []).forEach(k => { if (SP_ERA[k] == null) SP_ERA[k] = i; }));
  const GAL_ALL = Object.keys(BIO_SP).filter(k => SP_ERA[k] != null);
  const TPAR = {}; (typeof TREE_ROWS !== "undefined" ? TREE_ROWS : []).forEach(r => TPAR[r[0]] = r[1]);
  const anc = id => { const A = new Set(); let x = id, g = 0; while (x && g++ < 60){ A.add(x); x = TPAR[x]; } return A; };
  const GROUPS = [["people", "Люди и гоминины", A => A.has("hominin")], ["mam", "Звероящеры и млекопитающие", A => A.has("syn")], ["birds", "Птицы", A => A.has("birds")],
    ["rept", "Рептилии и динозавры", A => A.has("amn")], ["tetra", "Земноводные и первые четвероногие", A => A.has("tetra")], ["fish", "Рыбы и ранние позвоночные", A => A.has("chord")],
    ["inv", "Беспозвоночные", A => A.has("ani")], ["plant", "Растения", A => A.has("apl")], ["micro", "Микробы и другие", A => true]];
  const GRP = {}; GAL_ALL.forEach(k => { const A = anc(BIO_SP[k].tree); GRP[k] = (GROUPS.find(g => g[2](A)) || GROUPS[GROUPS.length - 1])[0]; });
  const INV_TAGS = [
    ["oxy", "Фотосинтез и кислород", "cyano cooks lepid ginkg wheat"], ["eyes", "Глаза", "anom opab trilo isot octo"],
    ["armor", "Броня и панцирь", "trilo isot wiwa sacab astra dunk scut ankyl glypt limul trice"], ["jaws", "Челюсти, зубы, клыки", "guiyu dunk clado helic dimet inos trex megal smilo liopl"],
    ["land", "Выход на сушу", "cooks tikt acan ichth eusth arthr pulmo hylo"], ["flight", "Полёт", "megan eudim rhamp ptera quetz archx micro bee"],
    ["feather", "Перья", "archx anchi sinos micro veloc gasto dodo"], ["giant", "Гигантизм", "megan arthr brach diplo argen parac bwhale megal shoni quetz titan mammo deino isot"],
    ["sea", "Возвращение в воду", "notho shoni ichsa plesi liopl mosa meso pakic ambul basil bwhale"], ["mam", "Путь к млекопитающим", "dimet edaph inos estem lystr thrin morga jurama repen purga"],
    ["human", "Прямохождение и культура", "sahel austr erect neand sapie"], ["dom", "Одомашнивание", "dog cow wheat"],
    ["living", "Живые ископаемые", "nauti coela limul ginkg"], ["tough", "Стойкость и регенерация", "tardi axolo lystr physa"], ["lost", "Исчезли из-за человека", "dodo thyla cow"]];
  const gal = { on: false, era: "all", grp: "all", inv: "all", q: "", sort: "time" };
  function galList(){
    const q = gal.q.trim().toLowerCase(), tag = INV_TAGS.find(t => t[0] === gal.inv);
    let L = GAL_ALL.filter(k => (gal.era === "all" || SP_ERA[k] === +gal.era) && (gal.grp === "all" || GRP[k] === gal.grp) && (!tag || tag[2].split(" ").includes(k))
      && (!q || BIO_SP[k].ru.toLowerCase().includes(q) || BIO_SP[k].lat.toLowerCase().includes(q)));
    L.sort((a, b) => gal.sort === "size" ? BIO_SP[b].len - BIO_SP[a].len : SP_ERA[a] - SP_ERA[b] || GAL_ALL.indexOf(a) - GAL_ALL.indexOf(b));
    return L;
  }
  function galCard(){
    const L = galList(), opt = (v, t, s) => `<option value="${v}" ${String(s) === String(v) ? "selected" : ""}>${esc(t)}</option>`;
    return `<div class="tm-bar"><span class="mono eyebrow tm-cat">Биосфера · галерея</span><span class="tm-nav"><button id="bioGalX" title="${esc(backLabel(gOrigin))}" data-hover>← Назад</button></span></div>
      <h3>Галерея существ</h3><p class="tm-ago2">${GAL_ALL.length} существ · 3,5 миллиарда лет жизни</p>
      <p class="tm-lead">Выберите существо — на сцене оно встанет рядом с человеком в настоящем масштабе.</p>
      <div class="bio-flt">
        <label><span class="mono">Эпоха</span><select id="bgEra">${opt("all", "Все эпохи", gal.era)}${BIO_ERAS.map((E, i) => E.sp && E.sp.length ? opt(i, E.nm, gal.era) : "").join("")}</select></label>
        <label><span class="mono">Группа</span><select id="bgGrp">${opt("all", "Все группы", gal.grp)}${GROUPS.filter(g => GAL_ALL.some(k => GRP[k] === g[0])).map(g => opt(g[0], g[1], gal.grp)).join("")}</select></label>
        <label><span class="mono">Изобретение</span><select id="bgInv">${opt("all", "Любое", gal.inv)}${INV_TAGS.map(t => opt(t[0], t[1], gal.inv)).join("")}</select></label>
        <label class="bio-q"><span class="mono">Поиск</span><input id="bgQ" type="search" placeholder="имя или латынь" value="${esc(gal.q)}" autocomplete="off"></label>
        <div class="bio-sort"><button class="tm-tog" data-sort="time" aria-pressed="${gal.sort === "time"}" data-hover>По времени</button><button class="tm-tog" data-sort="size" aria-pressed="${gal.sort === "size"}" data-hover>По размеру</button></div>
      </div>
      <p class="bio-gn mono">найдено: ${L.length}</p>
      <div class="bio-chips bio-grid">${L.map(k => `<button class="bio-sp${cmpK === k ? " on" : ""}" data-gk="${k}" data-hover><img ${"src"}="${thumb(k, 84, 44)}" alt=""><span>${esc(BIO_SP[k].ru)}</span><i style="--c:${BIO_ERAS[SP_ERA[k]].col}">${esc(BIO_ERAS[SP_ERA[k]].nm)}</i></button>`).join("") || `<p class="tm-pr">Ничего не нашлось — попробуйте другой фильтр.</p>`}</div>
      <p class="bio-cr">${mk("h")} Размеры — по оценкам палеонтологов; у летающих указан размах крыльев, у растений — высота. Силуэты — PhyloPic.</p>`;
  }
  // v145: превью в галерее плавно «перелетает» в портрет карточки и обратно (View Transitions; без поддержки или при «меньше движения» — просто смена)
  function vt(from, swap, backK){
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches || !from){ swap(); return; }
    from.style.viewTransitionName = "bio-sp";
    const t = document.startViewTransition(() => { from.style.viewTransitionName = ""; swap();
      const to = backK ? cardEl.querySelector(`[data-gk="${backK}"] img`) : cardEl.querySelector(".bio-port"); if (to) to.style.viewTransitionName = "bio-sp"; });
    t.finished.finally(() => cardEl.querySelectorAll("img").forEach(i => { i.style.viewTransitionName = ""; }));
  }
  function galBind(){
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on("bioGalX", () => galExit());
    [["bgEra", "era"], ["bgGrp", "grp"], ["bgInv", "inv"]].forEach(([id, key]) => { const el = $(id); if (el) el.onchange = () => { gal[key] = el.value; card(); }; });
    const qi = $("bgQ"); if (qi){ qi.oninput = () => { gal.q = qi.value; const p = qi.selectionStart; card(); const n = $("bgQ"); if (n){ n.focus(); try { n.setSelectionRange(p, p); } catch(e){} } }; }
    cardEl.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { gal.sort = b.dataset.sort; card(); });
    cardEl.querySelectorAll("[data-gk]").forEach(b => b.onclick = () => { const k = b.dataset.gk; vt(b.querySelector("img"), () => { compare(k); view = k; jrMark("bio", "sp:" + view, BIO_SP[view].ru); card(); }); });
  }
  // сцена сравнения: существо и человек в одном масштабе, линейка внизу
  let CMP_FLOOR = -3.3;
  function compare(k){
    const HK = BIO_MASK.sapieR ? "sapieR" : "sapie";   // человек-линейка
    if (needArt([k, HK], () => { if (open && cmp && cmpK === k) compare(k); })){ cmpK = k; cmp = true; return; }
    cmpK = k; cmp = true; trn = null; sel = -1; hov = -1;
    const port = W3 < 760, S = BIO_SP[k], tiny = S.len < .05;
    CMP_FLOOR = port ? -1.0 : -3.3; const maxH = port ? 3.4 : 5.2, maxW = port ? 5.4 : 7.8;
    const sp = BIO_MASK[k] ? species(k) : null, ar = sp ? sp.ar : 1, arH = species(HK).ar;
    // размеры в метрах → общий масштаб, чтобы пара поместилась и по высоте, и по ширине
    const hCm = tiny ? 0 : (S.dim || S.len), wCm = ar >= 1 ? hCm : hCm*ar, tCm = ar >= 1 ? hCm/ar : hCm;
    const wHm = 1.7*arH, gapM = .25*Math.max(1.7, hCm);
    let sc = Math.min(maxH/Math.max(1.7, tCm), maxW/Math.max(1e-6, wCm + gapM + wHm));
    let hC = tiny ? (port ? 1.8 : 2.4) : hCm*sc; const hH = 1.7*sc;
    const wC = ar >= 1 ? hC : hC*ar, wH = hH*arH, gap = tiny ? .5 : gapM*sc;
    const total = wC + gap + wH, x0 = -total/2 - (port ? .25 : .5);
    const L = [];
    if (sp) L.push({ k, x: x0 + wC/2, y: CMP_FLOOR + (ar >= 1 ? hC/ar : hC)/2, z: 0, h: hC, v: 0 });
    if (k !== "sapie") L.push({ k: HK, x: x0 + wC + gap + wH/2, y: CMP_FLOOR + hH/2, z: 0, h: hH, v: 0 });
    INST = makeInst(-1, L); INST.forEach(I => { I.F = I.k === HK && k !== "sapie" ? -(I.face || 1) : (I.face || 1); });
    cmpInfo = { sc, tiny, mag: tiny ? hC/(S.len*sc) : 1, k };
    makeEnv(null); sky.dataset.w = ""; life = lifeT = 1; lifeAt = 0;
    Music.voice("bio:cells", false); column(); hint();
  }
  function cmpOverlay(c){
    if (!cmpInfo) return;
    const S = BIO_SP[cmpInfo.k], a = scr2(0, CMP_FLOOR, 0), b = scr2(1, CMP_FLOOR, 0), ppu = Math.abs(b[0] - a[0]), ppm = ppu*cmpInfo.sc;
    const steps = [.01, .05, .1, .5, 1, 2, 5, 10];
    let st = steps.find(v => v*ppm >= 50) || 10; const n = Math.max(1, Math.min(10, Math.floor(240/(st*ppm))));
    const y = a[1] + 18, xL = scr2(INST[0] ? INST[0].X - INST[0].h*.5 : -2, CMP_FLOOR, 0)[0];
    c.strokeStyle = "rgba(214,172,94,.7)"; c.fillStyle = "rgba(230,218,192,.75)"; c.lineWidth = 1; c.font = "12px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "top";
    c.beginPath(); c.moveTo(xL, y); c.lineTo(xL + n*st*ppm, y); for (let i = 0; i <= n; i++){ c.moveTo(xL + i*st*ppm, y - 4); c.lineTo(xL + i*st*ppm, y + 4); } c.stroke();
    const fmt = v => v >= 1 ? (v % 1 ? String(v).replace(".", ",") : v) + " м" : Math.round(v*100) + " см";
    c.fillText("0", xL, y + 7); c.fillText(fmt(st*n), xL + n*st*ppm, y + 7);
    c.font = "400 15px Forum, Georgia, serif"; c.textBaseline = "bottom";
    INST.forEach(I => { const hh = (I.sp.ar >= 1 ? .5/I.sp.ar : .5)*I.h, p = scr2(I.X, I.Y + hh + .12, 0), SS = BIO_SP[I.k];
      c.fillStyle = "rgba(255,222,170,.92)"; c.fillText(SS.ru, p[0], p[1]);
      c.font = "12px 'JetBrains Mono', monospace"; c.fillStyle = "rgba(220,205,180,.6)"; c.fillText(I.k === "sapieR" || I.k === "sapie" && cmpInfo.k !== "sapie" ? "рост 1,7 м" : SS.lenT, p[0], p[1] - 18); c.font = "400 15px Forum, Georgia, serif"; });
    if (cmpInfo.tiny){ c.font = "12px 'JetBrains Mono', monospace"; c.fillStyle = "rgba(160,200,255,.8)"; c.textBaseline = "top"; const p = scr2(INST[0].X, CMP_FLOOR, 0);
      c.fillText(`увеличено ≈ в ${Math.round(cmpInfo.mag).toLocaleString("ru-RU")} раз`, p[0], p[1] + 34); }
  }
  function galOn(k){ if (!gal.on) gOrigin = hereNow(); panoClear(); if (bmOn) bmLeave(); if (mechOn){ mechOn = false; mi = -1; box.classList.remove("bio-mech", "bio-jr-on"); } gal.on = true; view = null; compare(k || cmpK || "anom"); card(); }
  function galOff(){ gal.on = false; cmp = false; cmpK = null; view = null; labClear(); arrive(cur); life = lifeT = ST ? 0 : cur >= 0 && BIO_ERAS[cur].ready ? 1 : 0; if (ST) ST.go(cur >= 0 ? NE - 1 - cur : -1, true); lifeAt = 0; column(); card(); }

  // ======== 13д · механизмы эволюции: опыты на 2D-холсте #bioSim ========
  const simC = $("bioSim"); let simG = null, mechOn = false, mi = -1, MSET = BIO_MECH, MK = "mech"; const MS = {};
  function mechState(i){ const M = MSET[i]; if (!MS[M.id]){ MS[M.id] = {}; M.init(MS[M.id]); } return MS[M.id]; }
  function simRect(){
    const port = W3 < 760, mx = box.classList.contains("tm-max"), r = box.querySelector(".time-in").getBoundingClientRect();
    if (port) return { x: 18, y: 78, w: W3 - 70, h: Math.max(120, r.top - 110) };
    const x0 = mx ? r.right + 50 : Math.max(r.right + 60, W3*.36);
    const w = W3 - x0 - 90; return w >= 220 ? { x: x0, y: 110, w, h: H3 - 190 } : { x: Math.min(x0, W3 - 240), y: 110, w: Math.max(200, W3 - Math.min(x0, W3 - 240) - 24), h: Math.max(160, H3 - 190) };   // узкое окно: схема не сжимается в ноль
  }
  // фон опыта — фото того места, где механизм виден в природе; список опытов — «журнал натуралиста»
  let mbgEl = null, mbgK = "", jrEl = null, mOrigin = null, bOrigin = null, gOrigin = null, xOrigin = null;
  const MBG_OK = new Set(["bark", "bark_soot", "brom", "chloro", "cells", "leaf", "litter", "crown", "floor", "soil", "sea_jur", "kpg", "galapagos", "orchid", "nucleus", "taiga"]);
  function mbg(k){
    if (!mbgEl){ mbgEl = document.createElement("div"); mbgEl.className = "bio-mbg"; mbgEl.innerHTML = "<i></i><i></i>"; box.insertBefore(mbgEl, jbEl || simC); }
    if (k === mbgK) return; mbgK = k;
    const [a, b] = mbgEl.children, cur = a.classList.contains("on") ? a : b, nx = cur === a ? b : a;
    if (k && !MBG_OK.has(k)) k = "";
    nx.style.backgroundImage = k ? `url("mbg/${k}.webp")` : ""; nx.classList.toggle("none", !k);
    nx.classList.add("on"); cur.classList.remove("on");
  }
  const MHOME = (M) => M.home;
  function goHome(h){
    if (!h) return;
    if (h.t === "bsc"){ riseTo(h.d, () => { if (mechOn){ mechOn = false; mi = -1; box.classList.remove("bio-mech", "bio-jr-on"); } }, () => { if (h.dive) setTimeout(() => BSC.dbg.dive(h.dive[0], h.dive[1]), 900); }); return; }
    if (h.t === "era"){ const n = BIO_ERAS.findIndex(e => e.id === h.e); mechOff(); if (n >= 0) go(n); return; }
    if (h.t === "biome"){ const n = BIO_BIOMES.findIndex(b => b.id === h.b), o0 = hereNow(); mechOn = false; mi = -1; box.classList.remove("bio-mech", "bio-jr-on"); if (gal.on){ gal.on = false; cmp = false; cmpK = null; labClear(); } bmOn_(Math.max(0, n)); bOrigin = "o" in h ? h.o : o0; card(); }
  }
  // «механизм здесь»: какие опыты журнала видны в этом пласте или биоме
  const ERA_MECH = { now:["mech:moth"], pleistocene:["mech:finch"], paleogene:["mech:rad"], cretaceous:["mech:rad", "basics:clock"], jurassic:["mech:conv", "basics:fossil"], devonian:["basics:steno"], hadean:["basics:clock"], archean:["basics:clock"], cambrian:["basics:fossil"] };
  const BM_MECH = { taiga:["mech:queen"], sav:["basics:pyr"], rain:["mech:coev", "mech:sex"] };
  function hereHTML(L){
    if (!L || !L.length) return "";
    return `<h4>⚙ Механизм здесь</h4><div class="hd-fork bio-home">${L.map(x => { const [k, id] = x.split(":"), M = (k === "basics" ? BIO_BASICS : BIO_MECH).find(m => m.id === id);
      return M ? `<button data-mhere="${x}" data-hover><b>${esc(M.nm)}</b><span>${esc(M.sub)} — опыт из журнала натуралиста</span></button>` : ""; }).join("")}</div>`;
  }
  function hereBind(origin){ cardEl.querySelectorAll("[data-mhere]").forEach(b => b.onclick = () => { const [k, id] = b.dataset.mhere.split(":"); const L = k === "basics" ? BIO_BASICS : BIO_MECH, i = L.findIndex(m => m.id === id);
    const o = origin(); if (bmOn) bmLeave(); mechOn_(i, k); if (o) mOrigin = Object.assign({ ext:true }, o); card(); hint(); }); }
  // журнал — настоящая тетрадь на столе (картинка Люсии): карточки вклеены на её страницы
  // страницы на картинке: x .39–.655 и .665–.925, y .21–.88 (2752×1536); зарисовки по краям не закрываем
  let jbEl = null;
  function jrLayout(){
    if (!jrEl || !jbEl) return;
    const port = W3 < 760, B = box.getBoundingClientRect();
    if (port){ jbEl.style.display = "none"; jrEl.classList.remove("on-pages"); return; }
    const s = Math.max(B.width/2752, B.height/1536), iw = 2752*s, ih = 1536*s;
    const r = box.querySelector(".time-in").getBoundingClientRect(), need = r.right - B.left + 20;
    let ox = (B.width - iw)/2; if (ox + .39*iw < need) ox = Math.min(0, need - .39*iw); const oy = (B.height - ih)/2;
    jbEl.style.display = "block"; jbEl.style.width = iw + "px"; jbEl.style.height = ih + "px"; jbEl.style.transform = `translate(${ox.toFixed(0)}px,${oy.toFixed(0)}px)`;
    jrEl.classList.add("on-pages");
    const P = [[.452, .652], [.668, .862]], Y0 = .235, Y1 = .865, cards = [...jrEl.querySelectorAll(".bio-jr-c")], n = cards.length;
    const rows = 3, cw = (P[0][1] - P[0][0])/2*iw - 12, rh = (Y1 - Y0)/rows*ih;
    jrEl.style.fontSize = Math.max(9, Math.min(14, iw*.0052)) + "px";
    cards.forEach((c, i) => { const pg = i < 6 ? 0 : 1, k = pg ? i - 6 : i, col = k % 2, row = (k/2) | 0;
      const x = ox + (P[pg][0] + (P[pg][1] - P[pg][0])/2*col)*iw + 6, y = oy + Y0*ih + row*rh;
      Object.assign(c.style, { left: x + "px", top: y + "px", width: cw + "px", height: (rh - 8) + "px" }); });
    const h = jrEl.querySelector(".bio-jr-h"); if (h){ const pg = n <= 6 ? 1 : 1, x = ox + P[1][0]*iw + 6, y = oy + (n > 6 ? (Y0 + (Y1 - Y0)*(Math.ceil((n - 6)/2)/rows)) : Y0)*ih + 6;
      Object.assign(h.style, { left: x + "px", top: y + "px", width: ((P[1][1] - P[1][0])*iw - 12) + "px" }); }
  }
  function journal(){
    if (!jbEl){ jbEl = document.createElement("div"); jbEl.className = "bio-jrbg"; box.insertBefore(jbEl, simC); }
    if (!jrEl){ jrEl = document.createElement("div"); jrEl.className = "bio-jr"; box.insertBefore(jrEl, simC.nextSibling); }
    const B = MK === "basics";
    jrEl.innerHTML = `<div class="bio-jr-h"><span class="mono">Журнал натуралиста · ${B ? "основы биологии" : "механизмы эволюции"}</span><i>Каждая запись — опыт и место, где это видно в природе</i></div>
      <div class="bio-jr-g">${MSET.map((M, i) => `<article class="bio-jr-c"><button class="bio-jr-ph" data-ji="${i}" data-hover style="${M.bg && MBG_OK.has(M.bg) ? `background-image:url('mbg/${M.bg}.webp')` : ""}"><b>${i + 1}</b></button>
        <h5>${esc(M.nm)}</h5><p>${esc(M.place || M.sub)}</p><div><button data-ji="${i}" data-hover>Опыт ▸</button>${M.home ? `<button data-jh="${i}" data-hover>На месте ↗</button>` : ""}</div></article>`).join("")}</div>`;
    jrEl.querySelectorAll("[data-ji]").forEach(b => b.onclick = () => { mi = +b.dataset.ji; card(); });
    jrEl.querySelectorAll("[data-jh]").forEach(b => b.onclick = () => { mOrigin = null; goHome(MSET[+b.dataset.jh].home); });
    jrLayout();
  }
  function mechFrame(dt, T){
    if (!simG) simG = simC.getContext("2d"); BBAG.show(false, null); BSKY.show(false);
    const d = DPR3; if (simC.width !== Math.round(W3*d) || simC.height !== Math.round(H3*d)){ simC.width = Math.round(W3*d); simC.height = Math.round(H3*d); }
    simG.setTransform(1, 0, 0, 1, 0, 0); simG.clearRect(0, 0, simC.width, simC.height); simG.clearRect(0, 0, simC.width, simC.height); simG.setTransform(d, 0, 0, d, 0, 0);
    box.classList.toggle("bio-jr-on", mi < 0);
    if (mi < 0){ mbg(""); if (!(fc % 20)) jrLayout(); return; }
    const M = MSET[mi], S = mechState(mi); mbg(M.id === "moth" && S.p && S.p.bark === "soot" ? "bark_soot" : M.bg || "");
    const R = simRect(); M.step(S, Math.min(dt, .1)); BDR.plate(simG, R, W3, H3, MK === "basics" ? .92 : ({ conv:.25, coev:.22, rad:.38, moth:.35 })[M.id] || .55); BDR.hold(); try { M.draw(simG, R, S, T); if (M.id !== "moth") BDR.bloom(simG, simC, .62); } finally { BDR.flush(); }
  }
  function mechCard(){
    const B = MK === "basics", N = MSET.length;
    if (mi < 0) return `<div class="tm-bar"><span class="mono eyebrow tm-cat">Биосфера · ${B ? "основы" : "механизмы"}</span><span class="tm-nav"><button id="bioMechX" title="${esc(backLabel(mOrigin))}" data-hover>← Назад</button></span></div>
      <h3>${B ? "Основы биологии" : "Механизмы эволюции"}</h3><p class="tm-ago2">${N} ${B ? "тем" : "опытов"}</p>
      <p class="tm-lead">${B ? "Из чего сделано живое, как оно работает — и как о нём рассказывает камень: клетка, гены, энергия, окаменелости, возраст пород. Каждая тема — живая схема." : "Как из случайных изменений и отбора получается всё разнообразие жизни. Каждый опыт — маленькая живая модель: меняйте условия и смотрите, что происходит."}</p>
      <div class="bio-mlist">${MSET.map((M, i) => `<button data-mi="${i}" data-hover><b>${i + 1}</b><span><i>${esc(M.nm)}</i><small>${esc(M.sub)}</small></span></button>`).join("")}</div>
      <p class="bio-cr">${mk("h")} ${B ? "Схемы упрощены и не в масштабе; числа и факты — в каждой теме, с пометками надёжности." : "Модели упрощены: они показывают сам механизм, а не точные числа. Факты о природе — в каждом опыте."}</p>
      <div class="tm-gos"><button class="btn tm-go" id="bioMSwap" data-hover>${B ? "Механизмы эволюции →" : "Основы биологии →"}</button></div>`;
    const M = MSET[mi], S = mechState(mi);
    const ctl = M.ctl.map(c => c.t === "seg" ? `<div class="bio-seg">${c.o.map(([v, l]) => `<button class="tm-tog" data-mk="${c.k}" data-mv="${v}" aria-pressed="${String(S.p[c.k]) === String(v)}" data-hover>${esc(l)}</button>`).join("")}</div>`
      : c.t === "range" ? `<label class="bio-rng"><span class="mono">${esc(c.l)}</span><input type="range" data-mr="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${S.p[c.k]}"><b>${(+S.p[c.k]).toFixed(2)}</b></label>`
      : `<button class="btn tm-go" data-mb="${c.k}" data-hover>${esc(c.l)}</button>`).join("");
    return `<div class="tm-bar"><span class="mono eyebrow tm-cat">${B ? "Основы · тема" : "Механизмы · опыт"} ${mi + 1} из ${N}</span><span class="tm-nav"><button id="bioMPrev" ${mi ? "" : "disabled"} aria-label="Предыдущий" data-hover>←</button><button id="bioMNext" ${mi < N - 1 ? "" : "disabled"} aria-label="Следующий" data-hover>→</button></span></div>
      <h3>${esc(M.nm)}</h3><p class="tm-ago2">${esc(M.sub)}</p><p class="tm-lead">${esc(M.lead)}</p>
      <div class="bio-mctl">${ctl}</div>
      <h4>Что происходит</h4><p class="tm-pr bio-p">${esc(M.how)}</p>
      <h4>В природе</h4><p class="tm-pr bio-p">${esc(M.nature)}</p>
      <h4>Наука</h4><ul class="list">${M.sci.map(([m, t]) => `<li>${mk(m)}<span>${esc(t)}</span></li>`).join("")}</ul>
      ${M.place ? `<h4>Где это в природе</h4><div class="hd-fork bio-home">${mOrigin && mOrigin.ext ? `<button id="bioMBack" data-hover><b>← Назад</b><span>${esc(backLabel(mOrigin))}</span></button>` : `<button id="bioMHome" data-hover><b>На месте ↗</b><span>${esc(M.place)}</span></button>`}</div>` : ""}
      <div class="tm-gos"><button class="btn tm-go" id="bioMList" data-hover>← ${B ? "Журнал: все темы" : "Журнал: все опыты"}</button></div>`;
  }
  function mechBind(){
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on("bioMechX", () => goBack()); on("bioMList", () => { mi = -1; card(); });
    on("bioMHome", () => { mOrigin = null; goHome(MSET[mi].home); }); on("bioMBack", () => goBack());
    if (mi < 0) journal();
    on("bioMPrev", () => { mi = Math.max(0, mi - 1); card(); }); on("bioMNext", () => { mi = Math.min(MSET.length - 1, mi + 1); card(); });
    on("bioMSwap", () => mechOn_(-1, MK === "basics" ? "mech" : "basics"));
    cardEl.querySelectorAll("[data-mi]").forEach(b => b.onclick = () => { mi = +b.dataset.mi; card(); });
    if (mi < 0) return;
    const M = MSET[mi], S = mechState(mi);
    cardEl.querySelectorAll("[data-mk]").forEach(b => b.onclick = () => { const c = M.ctl.find(c => c.k === b.dataset.mk), o = c.o.find(o => String(o[0]) === b.dataset.mv);
      S.p[c.k] = o[0]; if (M.on) M.on(S, c.k); cardEl.querySelectorAll(`[data-mk="${c.k}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    cardEl.querySelectorAll("[data-mr]").forEach(r => r.oninput = () => { S.p[r.dataset.mr] = +r.value; r.nextElementSibling.textContent = (+r.value).toFixed(2); });
    cardEl.querySelectorAll("[data-mb]").forEach(b => b.onclick = () => { const k = b.dataset.mb; if (k === "reset"){ M.init(S); } else if (k === "cellst"){ close(); if (typeof goTo === "function") goTo(7); } else if (M.on) M.on(S, k); });
  }
  // откуда пришли в опыты: туда же и возвращаемся (слой Биосферы, пласт, биом, галерея)
  function hereNow(){ return mechOn ? { t:"mech", k:MK, i:mi, o:mOrigin } : gal.on ? { t:"gal", o:gOrigin } : bmOn ? { t:"biome", b:BIO_BIOMES[bi].id, o:bOrigin } : { t:"era", e: cur >= 0 ? BIO_ERAS[cur].id : null }; }
  // общий возврат: off — как закрыть текущий режим, если возвращаемся в пласты
  function backTo(o, off){
    // v177: пришли извне (слой станции, раздел) — туда и возвращаемся, глава закрывается
    if (o && o.t === "ext"){ xOrigin = null; if (typeof RT !== "undefined") RT.go(Object.assign({ now:true }, o.go)); return; }
    if (!o || (o.t === "era" && !o.e)){ off(); return; }
    if (o.t === "era"){ off(); const n = BIO_ERAS.findIndex(e => e.id === o.e); if (n >= 0) go(n); return; }
    if (o.t === "mech"){ mechOn_(o.i, o.k); mOrigin = o.o || null; card(); hint(); return; }
    if (o.t === "gal"){ galOn(); gOrigin = o.o || null; card(); return; }
    goHome(o); }
  function bmExit(){ const o = bOrigin; bOrigin = null; backTo(o, bmOff); }
  function galExit(){ const o = gOrigin; gOrigin = null; backTo(o, galOff); }
  function backLabel(o){
    if (!o) return "К пластам";
    if (o.t === "ext") return o.nm ? `Вернуться: ${o.nm}` : "Вернуться";
    if (o.t === "bsc") return ["К кроне сейбы", "К стволу сейбы", "К подстилке", "К корням сейбы"][Math.max(0, Math.min(3, (o.d || 7) - 7))];
    if (o.t === "era"){ const E = o.e && BIO_ERAS.find(e => e.id === o.e); return E ? `К пласту «${E.nm}»` : "К пластам"; }
    if (o.t === "biome"){ const B = BIO_BIOMES.find(b => b.id === o.b); return B ? `К биому «${B.nm}»` : "К биомам"; }
    if (o.t === "gal") return "В галерею";
    if (o.t === "mech"){ if (o.i < 0) return o.k === "basics" ? "К основам биологии" : "К журналу натуралиста"; const M = (o.k === "basics" ? BIO_BASICS : BIO_MECH)[o.i]; return M ? `К опыту «${M.nm}»` : "К журналу натуралиста"; }
    return "К пластам";
  }
  function goBack(){ const o = mOrigin; mOrigin = null; backTo(o, mechOff); }
  function mechOn_(i, kind){ if (!mechOn) mOrigin = hereNow();
    if (gal.on || cmp){ gal.on = false; cmp = false; cmpK = null; labClear(); } if (bmOn) bmLeave();
    MK = kind || "mech"; MSET = MK === "basics" ? BIO_BASICS : BIO_MECH;
    mechOn = true; mi = i == null ? -1 : i; view = null; box.classList.add("bio-mech"); Music.voice("bio:cells", false); hint(); card(); }
  function mechOff(){ mechOn = false; mi = -1; box.classList.remove("bio-mech", "bio-jr-on"); arrive(cur); life = lifeT = ST ? 0 : cur >= 0 && BIO_ERAS[cur].ready ? 1 : 0; if (ST) ST.go(cur >= 0 ? NE - 1 - cur : -1, true); lifeAt = 0; column(); card(); }
  // ======== 13е · биомы Земли: та же WebGL-сцена, без породы ========
  let bmOn = false, bi = 0;
  function bmShow(i){ const i2 = clamp(i, 0, BIO_BIOMES.length - 1), B0 = BIO_BIOMES[i2], P0 = BIO_PIMG["bm_" + B0.id];
    if (needArt(P0 ? P0.slots.map(r => r[0]) : (BIO_BSCENE[B0.id] || []).map(r => r[0]), () => { if (open && bmOn && bi === i2) bmShow(i2); })){ bi = i2; card(); return; }
    panoClear(); bi = i2; const B = BIO_BIOMES[bi]; sel = -1; hov = -1; view = null;
    const pid = "bm_" + B.id, PI = typeof PIMG !== "undefined" && PIMG.has(pid) ? BIO_PIMG[pid] : null;
    if (PI){   // фото-панорама биома (атлас): существа на картинке, как в эпохах
      INST = makeInst(-1, PI.slots.filter(r => BIO_SP[r[0]]).map(([k, u, v, sz, d, fl, hz]) => ({ k, fl, hz, x: (u - .5)*9, y: 2.4 - (v - .15)*5.5, z: -.35, h: clamp(sz*6, .7, 1.9), v: 0, dir: d, pu: u, pv: v, ps: sz, wet: !!PI.wl && v > PI.wl })), B.world);
      makeEnv(null); sky.dataset.w = ""; panoBuildImg({ id: pid }, PI);
    } else { INST = makeInst(-1, (BIO_BSCENE[B.id] || []).map(([k, x, y, h, z, v]) => ({ k, x, y, z, h, v })), B.world); makeEnv(B.world); sky.dataset.w = B.world; }
    life = lifeT = 1; lifeAt = 0;
    jrMark("bio", "biome:" + B.id, B.nm); Music.voice("bio:" + B.world, false); card(); }
  function bmOn_(i, ext){ if (!bmOn) bOrigin = ext || hereNow(); if (mechOn){ mechOn = false; mi = -1; box.classList.remove("bio-mech", "bio-jr-on"); } if (gal.on || cmp){ gal.on = false; cmp = false; cmpK = null; labClear(); }
    trn = null; bmOn = true; box.classList.add("bio-bm"); column(); bmShow(i == null ? bi : i); }
  function bmLeave(){ bmOn = false; box.classList.remove("bio-bm"); }
  function bmOff(){ bmLeave(); view = null; sel = -1; arrive(cur); life = lifeT = ST ? 0 : cur >= 0 && BIO_ERAS[cur].ready ? 1 : 0; if (ST) ST.go(cur >= 0 ? NE - 1 - cur : -1, true); lifeAt = 0; column(); card(); }
  function bmBar(nm, f, txt, na){ return `<div class="bio-g${na ? " na" : ""}"><span class="mono">${nm}</span><div class="bio-gt">${na ? "" : `<i style="width:${(clamp(f, .02, 1)*100).toFixed(1)}%"></i>`}</div><span class="bio-gv">${mk(na ? "s" : "h")}${esc(txt)}</span></div>`; }
  function bmCard(){
    const B = BIO_BIOMES[bi], L = (BIO_BSCENE[B.id] || []).map(r => r[0]).filter(k => BIO_SP[k]);
    return `<div class="tm-bar"><span class="mono eyebrow tm-cat">Биомы Земли · ${bi + 1} из ${BIO_BIOMES.length}</span><span class="tm-nav"><button id="bioBPrev" ${bi ? "" : "disabled"} aria-label="Предыдущий биом" data-hover>←</button><button id="bioBNext" ${bi < BIO_BIOMES.length - 1 ? "" : "disabled"} aria-label="Следующий биом" data-hover>→</button></span></div>
      <div class="bio-chips bio-bms">${BIO_BIOMES.map((b, i) => `<button class="tm-tog" data-bm="${i}" aria-pressed="${i === bi}" data-hover>${esc(b.nm)}</button>`).join("")}</div>
      <h3>${esc(B.nm)}</h3><p class="tm-ago2">${esc(B.where)}</p><p class="tm-lead">${esc(B.lead)}</p>
      <div class="bio-gs" aria-label="Типичные условия биома">
        ${bmBar("°C", (B.t[0] + 20)/50, B.t[1])}${bmBar("осадки", B.p[0] == null ? 0 : B.p[0]/4000, B.p[0] == null ? "под водой — не важны" : B.p[1], B.p[0] == null)}${bmBar("жизнь", B.npp[0]/2500, B.npp[1] + (B.npp[0] > 20 ? " г/м² в год" : ""))}
        <p class="bio-gn mono">«жизнь» — продуктивность: сколько граммов сухого вещества создают за год растения и водоросли на квадратном метре</p></div>
      <h4>Кто живёт</h4><p class="tm-pr bio-p">${esc(B.who)}</p>
      ${L.length ? `<div class="bio-chips">${L.map(k => `<button class="bio-sp" data-sp="${k}" data-hover><img ${"src"}="${thumb(k, 84, 44)}" alt=""><span>${esc(BIO_SP[k].ru)}</span></button>`).join("")}</div>` : ""}
      ${hereHTML(BM_MECH[B.id])}
      <h4>Удивительное</h4><p class="tm-pr bio-p">${esc(B.wow)}</p>
      <h4>Что ему грозит</h4><p class="tm-pr bio-p">${esc(B.threat)}</p>
      <h4>Наука</h4><ul class="list">${B.sci.map(([m, t]) => `<li>${mk(m)}<span>${esc(t)}</span></li>`).join("")}<li>${mk("h")}<span>Цифры приборов — типичные значения; внутри биома разброс большой</span></li></ul>
      <div class="tm-gos"><button class="btn tm-go" id="bioBmX" title="${esc(backLabel(bOrigin))}" data-hover>← Назад</button><button class="btn tm-go" id="bioBas2" data-hover>Основы биологии →</button></div>`;
  }
  function bmBind(){
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on("bioBPrev", () => bmShow(bi - 1)); on("bioBNext", () => bmShow(bi + 1)); on("bioBmX", () => bmExit()); on("bioBas2", () => mechOn_(-1, "basics"));
    cardEl.querySelectorAll("[data-bm]").forEach(b => b.onclick = () => bmShow(+b.dataset.bm));
  }
  // ---- карточки ----
  const licShort = l => /zero/.test(l) ? "CC0" : /mark/.test(l) ? "общественное достояние" : /by\/([\d.]+)/.test(l) ? "CC BY " + l.match(/by\/([\d.]+)/)[1] : l;
  const credit = k => { const c = BIO_CREDITS[k]; return c ? `${c[0] ? esc(c[0]) + " · " : ""}${esc(licShort(c[1]))} · PhyloPic` : "PhyloPic"; };
  function gauge(nm, now, val, txt, m, max, lg){
    const f = x => lg ? Math.log10(Math.max(1, x))/Math.log10(max) : x/max;
    if (val == null) return `<div class="bio-g na"><span class="mono">${nm}</span><div class="bio-gt"><b style="left:${(clamp(f(now), 0, 1)*100).toFixed(1)}%" title="сегодня"></b></div><span class="bio-gv">${mk(m)}${esc(txt)}</span></div>`;
    return `<div class="bio-g"><span class="mono">${nm}</span><div class="bio-gt"><i style="width:${(clamp(f(val), .02, 1)*100).toFixed(1)}%"></i><b style="left:${(clamp(f(now), 0, 1)*100).toFixed(1)}%" title="сегодня"></b></div><span class="bio-gv">${mk(m)}${esc(txt)}</span></div>`;
  }
  // v148: сноска об окраске — только там, где окраска действительно неизвестна
  const COL_KNOWN = new Set(["cyano","bwhale","octo","nauti","coela","limul","axolo","bee","tardi","ginkg","physa","sapie","dog","cow","wheat","thyla"]);
  const COL_PART = {
    sinos: "Окраска частично известна по меланосомам в перьях: рыжеватая, с полосатым хвостом и тёмной «маской» у глаз (Zhang et al., 2010; Smithwick et al., 2017)",
    anchi: "Окраска частично известна по меланосомам: серое тело, чёрно-белые крылья, рыжеватый хохолок (Li et al., 2010)",
    micro: "Окраска частично известна по меланосомам: чёрное оперение с переливчатым отливом, как у ворона (Li et al., 2012)",
    archx: "Известен цвет одного изученного пера — чёрный (Carney et al., 2012; 2020); окраска остального тела — реконструкция",
    mammo: "Шерсть известна по мёрзлым тушам — рыжевато-бурая, хотя за тысячелетия цвет мог измениться; по ДНК встречались и светлые особи (Römpler et al., 2006)",
    rhino: "Шерсть известна по мёрзлым тушам из Якутии — рыжевато-бурая; за тысячелетия цвет мог измениться",
    dodo: "Окраска известна по рисункам и описаниям XVII века — серо-бурое оперение; тушки с перьями не сохранились",
    neand: "По ДНК у части неандертальцев — светлая кожа и рыжие волосы (Lalueza-Fox et al., 2007); облик остальных — реконструкция"
  };
  function colNote(k, S){
    if (COL_KNOWN.has(k) || (S.bio && ARTD[k])) return "";
    if (COL_PART[k]) return `<li>${mk("s")}<span>${esc(COL_PART[k])}</span></li>`;
    return `<li>${mk("h")}<span>${S.bio ? "Цвета на сцене условные: силуэт показывает форму, а не окраску" : "Цвета на сцене — реконструкция: окраска этого существа неизвестна"}</span></li>`;
  }
  function card(){
    const E = cur >= 0 ? BIO_ERAS[cur] : null;
    let h;
    if (mechOn){ h = mechCard(); if (mi >= 0) jrMark("bio", MK + ":" + MSET[mi].id, MSET[mi].nm); }
    else if (bmOn && !view){ h = bmCard(); }
    else if (gal.on && !view){ h = galCard(); }
    else if (view && BIO_SP[view]){ const S = BIO_SP[view], k = view;
      const mxL = Math.max(1.7, S.len), wH = 1.7/mxL*100, wS = S.len/mxL*100;
      const SE = BIO_ERAS[SP_ERA[k]];
      h = `<div class="tm-bar"><span class="mono eyebrow tm-cat">${esc(gal.on ? "Галерея" : bmOn ? BIO_BIOMES[bi].nm : E ? E.nm : "")} · портрет</span><span class="tm-nav"><button id="bioBack" title="${esc(gal.on ? "В галерею" : bmOn ? "К биому «" + BIO_BIOMES[bi].nm + "»" : E ? "К пласту «" + E.nm + "»" : "")}" data-hover>${gal.on ? "← В галерею" : bmOn ? "← К биому" : "← К пласту"}</button></span></div>
        <img class="bio-port" ${"src"}="${thumb(k, 520, 240)}" alt="${ARTD[k] ? "Рисунок" : "Силуэт"}: ${esc(S.ru)}">
        <h3>${esc(S.ru)}</h3><p class="tm-ago2"><i>${esc(S.lat)}</i></p><p class="bio-grp mono">${esc(S.grp)}</p>
        <div class="bio-size" aria-label="Сравнение размера с человеком"><div><span>Человек · рост 1,7 м</span><i style="width:${Math.max(.6, wH).toFixed(2)}%"></i></div><div><span>${esc(S.ru)} · ${esc(S.lenT)}</span><i class="s" style="width:${Math.max(.6, wS).toFixed(2)}%"></i></div></div>
        <h4>${S.bio ? "Как приспособлен" : "Главное изобретение"}</h4><p class="tm-pr bio-p">${esc(S.inv)}</p>
        <h4>Удивительное</h4><p class="tm-pr bio-p">${esc(S.wow)}</p>
        <h4>${S.bio ? "Что ему грозит" : "Что досталось нам"}</h4><p class="tm-pr bio-p">${esc(S.legacy)}</p>
        <h4>Наука</h4><ul class="list">${S.sci.map(([m, t]) => `<li>${mk(m)}<span>${esc(t)}</span></li>`).join("")}${colNote(k, S)}</ul>
        <div class="tm-gos">${gal.on ? (SE ? `<button class="btn tm-go" id="bioToEra" data-hover>В пласт «${esc(SE.nm)}» →</button>` : "") : bmOn ? "" : `<button class="btn tm-go" id="bioCmp" data-hover>Рядом с человеком →</button>`}${S.tree ? `<button class="btn tm-go" id="bioTree" data-hover>В Древе жизни →</button>` : ""}</div>
        <p class="bio-cr">${ARTD[k] ? "Рисунок «Космолябии»" : "Силуэт: " + credit(k)}</p>`;
    } else if (!E){
      h = `<div class="tm-bar"><span class="mono eyebrow tm-cat">Биосфера · учебник жизни</span><span class="tm-nav"><button id="bioDown" aria-label="Вниз, в прошлое" data-hover>↓</button></span></div>
        <h3>Пласты камня</h3><p class="tm-ago2">20 пластов · 4,5 миллиарда лет</p>
        <p class="tm-lead">Земля сама записала историю жизни — слоями породы. Чем глубже пласт, тем он древнее.</p>
        <div class="tm-art"><p>Спускайтесь вниз, сквозь колонну. В каждом пласте — стена его породы: курсор светит на неё, как фонарь геолога. Найдите окаменелость и нажмите на неё — камень расколется по слоям, и за ним откроется мир той эпохи.</p></div>
        <div class="tm-gos"><button class="btn tm-go" id="bioGal" data-hover>Галерея существ · ${GAL_ALL.length} →</button><button class="btn tm-go" id="bioMech" data-hover>Механизмы эволюции · ${BIO_MECH.length} →</button><button class="btn tm-go" id="bioBas" data-hover>Основы биологии · ${BIO_BASICS.length} →</button><button class="btn tm-go" id="bioBm" data-hover>Биомы Земли · ${BIO_BIOMES.length} →</button></div>
        <h4>${BIO_ERAS.every(e => e.ready) ? "Пласты" : `Открыты сейчас · ${BIO_ERAS.filter(e => e.ready).length} из ${NE}`}</h4><div class="bio-chips">${BIO_ERAS.filter(e => e.ready).slice().reverse().map(e => `<button class="tm-tog" data-go="${e.n - 1}" data-hover>${esc(e.nm)}</button>`).join("")}</div>
        <p class="tm-pr">${BIO_ERAS.every(e => e.ready) ? "Открыты все пласты." : "Остальные пласты раскроются в следующих обновлениях; их породу уже можно пройти."} Чтобы пройти историю жизни по порядку, начните с самого дна — с гадея; чтобы идти от нас вглубь — листайте вниз.</p>
        <h4>Как читать</h4><ul class="list">
          <li>${mk("s")}<span>Цвета колонны — цвета Международной стратиграфической шкалы, по которой геологи всего мира раскрашивают карты.</span></li>
          <li>${mk("h")}<span>Толщина пластов не пропорциональна времени: древнейшие пласты сжаты, иначе они заняли бы почти всю колонну.</span></li>
          <li>${mk("h")}<span>На сцене существа не в масштабе — настоящий размер рядом с человеком показан в портрете.</span></li></ul>
        <h4>Наука</h4><ul class="list">
          <li>${mk("s")}<span>Принцип напластования: нижние слои отложились раньше верхних. Его сформулировал Николас Стено в 1669 году.</span></li>
          <li>${mk("s")}<span>Окаменелости — редкая удача: обычно сохраняются только раковины, кости и панцири. Мягкие тела — лишь в исключительных местах вроде сланцев Бёрджес.</span></li></ul>
        <p class="bio-cr">Силуэты существ — свободные научные рисунки PhyloPic; авторы указаны в портретах. Позже их заменят рисунки «Космолябии».</p>`;
    } else if (!E.ready){
      h = `<div class="tm-bar"><span class="mono eyebrow tm-cat">Пласт ${E.n} из ${NE}</span><span class="tm-nav"><button id="bioUp" aria-label="Выше, ближе к нам" data-hover>↑</button><button id="bioDown" ${cur ? "" : "disabled"} aria-label="Ниже, в прошлое" data-hover>↓</button></span></div>
        <h3>${esc(E.nm)}</h3><p class="tm-ago2">${esc(E.t)}</p><p class="tm-lead">${esc(E.sub)}</p>
        <p class="tm-pr bio-soon">Этот пласт раскроется в следующих обновлениях. Пока можно пройти его породу и спуститься дальше.</p>`;
    } else {
      const G = E.gauges;
      h = `<div class="tm-bar"><span class="mono eyebrow tm-cat">Пласт ${E.n} из ${NE} · ${esc(E.era)}</span><span class="tm-nav"><button id="bioUp" aria-label="Выше, ближе к нам" data-hover>↑</button><button id="bioDown" ${cur ? "" : "disabled"} aria-label="Ниже, в прошлое" data-hover>↓</button></span></div>
        <h3>${esc(E.nm)}</h3><p class="tm-ago2">${esc(E.t)}</p>
        <p class="tm-lead">${esc(E.lead)}</p>
        <div class="bio-gs" aria-label="Приборы эпохи; метка — сегодня">
          ${gauge("O₂", 21, G.o2[0], G.o2[1], G.o2[2], 35)}${gauge("CO₂", 427, G.co2[0], G.co2[1], G.co2[2], 8000, true)}${gauge("°C", 15, G.t[0], G.t[1], G.t[2], 35)}
          <p class="bio-gn mono">светлая метка — сегодня: 21 % · ≈ 427 ppm · ≈ 15 °C</p></div>
        <div class="tm-art">${E.what.split("\n\n").map(p => `<p>${esc(p)}</p>`).join("")}</div>
        ${globeHTML(E)}
        ${E.sp.length ? `<h4>Кто жил</h4>` : ""}<div class="bio-chips">${E.sp.map(k => `<button class="bio-sp" data-sp="${k}" data-hover><img ${"src"}="${thumb(k, 84, 44)}" alt=""><span>${esc(BIO_SP[k].ru)}</span></button>`).join("")}</div>
        <h4>Изобретение эпохи</h4><p class="tm-pr bio-p">${esc(E.inv)}</p>
        <h4>Что досталось нам</h4><p class="tm-pr bio-p">${esc(E.legacy)}</p>
        ${hereHTML(ERA_MECH[E.id])}
        <h4>Наука</h4><ul class="list">${E.sci.map(([m, t]) => `<li>${mk(m)}<span>${esc(t)}</span></li>`).join("")}</ul>
        <div class="tm-gos"><button class="btn tm-go" id="bioCal" data-hover>В календаре →</button><button class="btn tm-go" id="bioTree" data-hover>В Древе жизни →</button></div>`;
    }
    cardEl.innerHTML = h;
    cardEl.classList.remove("swap"); void cardEl.offsetWidth; cardEl.classList.add("swap"); scr.scrollTop = 0;
    if (!mechOn) hereBind(() => bmOn ? { t:"biome", b:BIO_BIOMES[bi].id } : cur >= 0 ? { t:"era", e:BIO_ERAS[cur].id } : null);
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on("bioUp", () => go(cur < NE - 1 ? cur + 1 : -1)); on("bioDown", () => go(cur < 0 ? NE - 1 : cur - 1));
    on("bioBack", () => { const k = view; vt(cardEl.querySelector(".bio-port"), () => { view = null; sel = -1; card(); }, k); });
    on("bioGal", () => galOn());
    on("bioMech", () => mechOn_());
    on("bioBas", () => mechOn_(-1, "basics")); on("bioBm", () => bmOn_(0));
    on("bioCmp", () => galOn(view));
    on("bioToEra", () => { const n = SP_ERA[view]; view = null; go(n); });
    if (gal.on && !view && !mechOn) galBind();
    if (mechOn) mechBind();
    if (bmOn && !view) bmBind();
    on("bioCal", () => { const y = E.cal; navMark(); close(); openTime(); CHR.goAgo(y); });
    on("bioTree", () => { const id = view ? BIO_SP[view].tree : E.tree; navMark(); close(); openTree(id); });
    cardEl.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(+b.dataset.go));
    cardEl.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => portrait(b.dataset.sp));
    if (E && E.ready && !view && E.map != null) globeStart(E.map, mixc(ERA_C[cur], [1, .86, .55], .55));
    hint();
  }
  function portrait(k, q){
    view = k; sel = q != null ? q : INST.findIndex(I => I.k === k && !I.fossilOnly);
    jrMark("bio", "sp:" + k, BIO_SP[k].ru); card();
  }
  // ======== панорама эпохи: пейзаж (bio_pano.js) + существа-рисунки на своих местах ========
  const reduceM = matchMedia("(prefers-reduced-motion: reduce)").matches; let sceneT = 0, skyOn = false;
  let PAN = null, fold = false, foldK = 0, panX = 0, panY = 0, panZ = 0, panL = .38, gpx = 0, gpy = 0;
  // по панораме водит курсор в любом месте главы (и над текстом, и над колонной)
  box.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; gpx = clamp(e.clientX/innerWidth*2 - 1, -1, 1); gpy = clamp(e.clientY/innerHeight*2 - 1, -1, 1); });
  // свернуть текст и смотреть панораму целиком
  const fb = $("bioFold");
  function foldBtn(){ const h = box.classList.contains("bio-hide"), m = innerWidth <= 760; fb.textContent = h ? (m ? "⌃" : "›") : (m ? "⌄" : "‹");
    fb.setAttribute("aria-pressed", String(h)); fb.title = h ? "Показать текст" : "Скрыть текст"; fb.setAttribute("aria-label", h ? "Показать текст" : "Скрыть текст и смотреть панораму"); }
  fb.onclick = () => { fold = !fold; }; addEventListener("sheet", () => { if (SHEET.on && box.classList.contains("open")) fold = SHEET.st === 0; }); foldBtn(); addEventListener("resize", foldBtn);
  const SPV = `uniform float uT, uPh, uAn, uZp; varying vec2 vUv, vW;
void main(){ vUv = uv; vec3 p = position; float sd = uv.x - 0.5, e = smoothstep(0.18, 0.5, abs(sd));
  if (uAn < 0.5){ p.y += uv.y*0.012*sin(uT*1.3 + uPh) + sin(uT*0.7 + uPh)*0.018*e*uv.y; }
  else if (uAn < 2.5){ p.y += sin(uv.x*6.5 - uT*1.9 + uPh)*0.03*(0.2 + abs(sd)*1.6) + sin(uT*0.6 + uPh)*0.035; p.x += sin(uT*0.41 + uPh)*0.025; }
  else if (uAn < 4.5){ p.y += uv.y*0.014*sin(uT*1.2 + uPh) + sin(uT*0.85 + uPh)*0.022*e*(0.3 + uv.y); }
  else if (uAn < 5.5){ p.y += sin(uT*1.5 + uPh)*0.05; p.x += sin(uT*0.47 + uPh)*0.04; }
  else { p.x += sin(uT*0.5 + uPh)*0.04*uv.y*uv.y; }
  vec4 wp = modelMatrix*vec4(p, 1.0); float tz = (uZp - cameraPosition.z)/(wp.z - cameraPosition.z); vW = cameraPosition.xy + (wp.xy - cameraPosition.xy)*tz;   // точка на плоскости панорамы под этим пикселем
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }`;
  // uHz/uHc (v138): воздушная дымка для дальних существ — цвет уходит к цвету дали, как у самой картинки
  // v145: uOcc — передний план панорамы (карта глубины ближе, чем низ существа uDs) закрывает существо: папоротники — лапы, коряги — рыбу;
  //       uAmb — средний цвет окружения: оттенок и яркость существа подстраиваются под свет места
  const SPF = `uniform sampler2D uTex, uDep, uPan; uniform float uA, uHov, uWet, uHz, uOcc, uDs, uKp, uAmbK, uGrass, uRev, uT, uWlv, uSd, uFar; uniform vec3 uWc, uHc, uAmb; uniform vec4 uRc; uniform vec2 uPar; varying vec2 vUv, vW;
${BLIGHT.GLSL}
void main(){ vec4 c = texture2D(uTex, vUv); float a = c.a*uA; if (a < 0.01) discard;
  vec3 col = c.rgb*(1.0 + 0.25*uHov);
  // v214: вода красит пловца в свой цвет — бурая в бурой, синяя в синей (раньше все были бирюзовые), вглубь гаснут тёплые тона
  if (uWet > 0.5){ float lm = dot(col, LW), am = max(dot(uAmb, LW), 0.03); vec3 tn = mix(uWc, uAmb/am, uAmbK); col = mix(col, vec3(lm), 0.25)*mix(vec3(1.0), tn, 0.62); col = mix(col, uAmb*1.05, 0.13*uAmbK); }
  float glow = 0.0;
  if (uRev < 0.999){ float n = 0.55*vn(vUv*vec2(11.0, 7.0)) + 0.25*vn(vUv*vec2(31.0, 23.0)) + 0.2*vUv.y, t = uRev*1.3 - 0.15;   // от лап вверх, рваным фронтом
    float m = smoothstep(n - 0.05, n, t); glow = smoothstep(n - 0.13, n - 0.04, t) - m; a *= max(m, glow*0.9); if (a < 0.01) discard; }
  if (uOcc > 0.5){ vec2 q = (vW - uRc.xy)/uRc.zw;
    if (uWet > 0.5 && uWlv > 0.0) a *= smoothstep(1.0 - uWlv + 0.003, 1.0 - uWlv - 0.002, q.y);   // v146: водное существо не высовывается над линией воды
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0){ float d0 = texture2D(uDep, q).r; vec2 uv = q - uPar*(d0 - 0.3)*uKp; float dp = texture2D(uDep, uv).r;
      float occ = 1.0 - smoothstep(uDs*1.25 + 0.012, uDs*1.5 + 0.03, dp);                // заметно ближе низа существа — закрывает
      // v176: в толще воды карта глубины ненадёжна (поверхность и блики снизу «ближе» пловца) — там, где у картинки
      // была бы только вода, она давала полупрозрачные квадраты. Под водой заслоняет лишь нижняя треть толщи: кораллы, камни, дно
      if (uWet > 0.5 && uWlv > 0.0) occ = mix(1.0, occ, 1.0 - smoothstep(0.30, 0.48, q.y/max(1.0 - uWlv, 0.05)));
      a *= occ;
      if (uGrass > 0.5 && vUv.y < 0.16){                                                  // трава и папоротники у лап: пиксель картинки с фактурой зелени — поверх ног
        vec3 pc = texture2D(uPan, uv).rgb, n1 = texture2D(uPan, uv + vec2(0.0012, 0.0)).rgb, n2 = texture2D(uPan, uv + vec2(0.0, 0.0021)).rgb;
        float tx = length(pc - n1) + length(pc - n2), band = 1.0 - smoothstep(0.015, 0.16, vUv.y);
        col = mix(col, pc, band*smoothstep(0.05, 0.16, tx)*smoothstep(0.0, 0.05, pc.g - pc.b)); } }
    if (a < 0.01) discard; }
  float la = max(dot(uAmb, vec3(0.299, 0.587, 0.114)), 0.02); col *= mix(vec3(1.0), uAmb/la, 0.22*uAmbK)*mix(1.0, clamp(la/0.42, 0.55, 1.12), 0.5*uAmbK);
  col = mix(col, uHc, uHz);
  if (uWet > 0.5){ vec2 g = vW*2.2; float n1 = vn(g + vec2(uT*0.34, uT*0.21)), n2 = vn(g*1.7 - vec2(uT*0.28, uT*0.37) + 5.0), cs = pow(1.0 - abs(n1 - n2), 9.0);   // солнечная сетка бежит по спине
    col += col*cs*smoothstep(0.35, 0.95, vUv.y)*0.55*(uLw.x + 0.7*uLw.y + 0.05*uLw.z)*(1.0 - 0.7*uStorm); }
  else if (uLw.y + uLw.z > 0.001){ float aL = texture2D(uTex, vUv + vec2(uSd*0.012, 0.016)).a; col += (uGh*0.34*uLw.y + vec3(0.30, 0.38, 0.55)*0.50*uLw.z)*(1.0 - aL)*c.a*(1.0 - uHz); }   // кромка, обращённая к низкому солнцу или Луне
  col = relight(col, clamp(uHz*1.6 + uFar, 0.0, 1.0), uWet);
  col = mix(col, vec3(1.0, 0.82, 0.45)*1.35, clamp(glow*1.6, 0.0, 1.0)); gl_FragColor = vec4(col, a); }`;
  // тень-силуэт на земле: рисунок существа, положенный на грунт в сторону от солнца
  const CSV = `uniform float uSx, uSy; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float h = uv.y; p.x += uSx*h; p.y = -0.5 + h*uSy; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }`;
  const CSF = `uniform sampler2D uTex; uniform float uA; varying vec2 vUv; void main(){ float a = 0.0; vec2 s = vec2(0.010, 0.018)*(0.4 + vUv.y); for (int i = 0; i < 8; i++){ float f = float(i), an = f*2.39996, r = sqrt((f + 0.5)/8.0); a += texture2D(uTex, vUv + vec2(cos(an), sin(an))*r*s).a; }
    gl_FragColor = vec4(0.02, 0.02, 0.04, a/8.0*uA*(1.0 - 0.55*vUv.y)); }`;
  const SHF = `uniform float uA; varying vec2 vUv; void main(){ vec2 d = vUv - 0.5; float r = dot(d, d)*4.0; gl_FragColor = vec4(0.0, 0.0, 0.0, smoothstep(1.0, 0.0, r)*uA); }`;
  // силуэт без рисунка: тёмная фигура с золотым ореолом
  function silCanvas(k){
    const { W, H, M } = decode(k), S = BIO_SP[k] || {}, r = (S.rot || 0)*Math.PI/180;
    const t = document.createElement("canvas"); t.width = W; t.height = H; const tx = t.getContext("2d"), im = tx.createImageData(W, H);
    for (let i = 0; i < W*H; i++) if (M[i]){ im.data[i*4] = 255; im.data[i*4 + 1] = 214; im.data[i*4 + 2] = 150; im.data[i*4 + 3] = 255; }
    tx.putImageData(im, 0, 0);
    const bw = Math.abs(W*Math.cos(r)) + Math.abs(H*Math.sin(r)), bh = Math.abs(W*Math.sin(r)) + Math.abs(H*Math.cos(r)), pad = 16;
    const c = document.createElement("canvas"); c.width = Math.ceil(bw) + pad*2; c.height = Math.ceil(bh) + pad*2; const x = c.getContext("2d");
    const draw = g => { g.save(); g.translate(c.width/2, c.height/2); g.rotate(-r); g.drawImage(t, -W/2, -H/2); g.restore(); };
    x.filter = "blur(10px)"; x.globalAlpha = .8; draw(x); x.filter = "blur(4px)"; x.globalAlpha = 1; draw(x); draw(x); x.filter = "blur(1.5px)"; draw(x); x.filter = "none";
    const d = document.createElement("canvas"); d.width = c.width; d.height = c.height; const dx = d.getContext("2d"); draw(dx);
    dx.globalCompositeOperation = "source-in"; const gr = dx.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, "#4a3b26"); gr.addColorStop(1, "#1d1710"); dx.fillStyle = gr; dx.fillRect(0, 0, c.width, c.height);
    x.drawImage(d, 0, 0);
    return { c, sx: c.width/bw, sy: c.height/bh };
  }
  let SHT = null;
  function panoBuild(E, PS){
    PAN = PANO.build(E.id); if (!PAN) return; scn.add(PAN.grp);
    const wc = new THREE.Vector3(.55, .95, .85);
    for (const I of INST){ if (I.fossilOnly) continue;
      const A = ART[I.k]; let tex, sx = 1, sy = 1;
      if (A){ tex = new THREE.Texture(A.im); tex.needsUpdate = true; } else { const s = silCanvas(I.k); tex = new THREE.CanvasTexture(s.c); sx = s.sx; sy = s.sy; }
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      const ar = I.sp.ar, w = (ar >= 1 ? I.h : I.h*ar)*sx, h = (ar >= 1 ? I.h/ar : I.h)*sy, wet = I.Y < PS.floor - .2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 14, 6), new THREE.ShaderMaterial({ vertexShader: SPV, fragmentShader: SPF, transparent: true, depthWrite: false,
        uniforms: { uTex:{ value:tex }, uT:{ value:0 }, uA:{ value:0 }, uPh:{ value:I.ph }, uAn:{ value:ANIM[I.anim] || 0 }, uHov:{ value:0 }, uWet:{ value:wet ? 1 : 0 }, uWc:{ value:wc }, uAmb:{ value:new THREE.Vector3(.5, .5, .5) }, ...BLIGHT.U } }));
      m.scale.set(w*I.F, h, 1); m.position.set(I.X, I.Y, I.Z); m.renderOrder = wet ? 850 + I.Z : 1000 + I.Z*10; m.visible = false; scn.add(m); I.spr = m;
      if (!wet && I.anim !== "fly"){ if (!SHT) SHT = new THREE.PlaneGeometry(1, 1);
        const sh = new THREE.Mesh(SHT, new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }", fragmentShader: SHF, transparent: true, depthWrite: false, uniforms: { uA:{ value:0 } } }));
        sh.rotation.x = -Math.PI/2; sh.scale.set(w*.95, w*.22, 1); sh.position.set(I.X, PS.floor + .02, I.Z); sh.renderOrder = 999 + I.Z*10; sh.visible = false; scn.add(sh); I.shd = sh; }
    }
  }
  const ZP = -4, PANO_BASE = "pano/";
  const WLV = new THREE.Vector3(); let wetSnd = 0, asm = 0;
  const RC = new THREE.Vector4(0, 0, 1, 1);   // прямоугольник картинки панорамы на её плоскости: x0, низ, ширина, высота — общий для всех спрайтов
  function sprite(I, wet, flatShadow){
    const A = ART[I.k]; let tex, sx = 1, sy = 1;
    if (A){ tex = new THREE.Texture(A.im); tex.needsUpdate = true; } else { const s = silCanvas(I.k); tex = new THREE.CanvasTexture(s.c); sx = s.sx; sy = s.sy; }
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 14, 6), new THREE.ShaderMaterial({ vertexShader: SPV, fragmentShader: SPF, transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uTex:{ value:tex }, uT:{ value:0 }, uA:{ value:0 }, uPh:{ value:I.ph }, uAn:{ value:ANIM[I.anim] || 0 }, uHov:{ value:0 }, uWet:{ value:wet ? 1 : 0 }, uWc:{ value:new THREE.Vector3(.55, .95, .85) }, uHz:{ value:0 }, uHc:{ value:new THREE.Vector3(.8, .82, .85) },
        uZp:{ value:-4 }, uDep:{ value:null }, uOcc:{ value:0 }, uDs:{ value:2 }, uPan:{ value:null }, uGrass:{ value:0 }, uRev:{ value:1 }, uWlv:{ value:0 }, uKp:{ value:.022 }, uRc:{ value:RC }, uPar:{ value:new THREE.Vector2() }, uAmb:{ value:new THREE.Vector3(.5, .5, .5) }, uAmbK:{ value:0 }, uSd:{ value:1 }, uFar:{ value:0 }, ...BLIGHT.U } }));
    m.userData = { sx, sy }; m.visible = false; scn.add(m); I.spr = m;
    if (!wet && I.anim !== "fly" && !I.plant){ if (!SHT) SHT = new THREE.PlaneGeometry(1, 1);
      const sh = new THREE.Mesh(SHT, new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }", fragmentShader: SHF, transparent: true, depthWrite: false, depthTest: false, uniforms: { uA:{ value:0 } } }));
      if (flatShadow) sh.rotation.x = -Math.PI/2; sh.visible = false; scn.add(sh); I.shd = sh;
      if (!flatShadow){ const cs = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({ vertexShader: CSV, fragmentShader: CSF, transparent: true, depthWrite: false, depthTest: false, uniforms: { uTex:{ value:tex }, uA:{ value:0 }, uSx:{ value:0 }, uSy:{ value:0 } } })); cs.visible = false; scn.add(cs); I.cst = cs; } }
    return m;
  }
  function panoBuildImg(E, PI){
    PAN = PIMG.build(E.id, PANO_BASE); if (!PAN) return; scn.add(PAN.grp);
    for (const I of INST){ if (I.fossilOnly || I.pu == null) continue; const m = sprite(I, I.wet, false); m.renderOrder = 100 + (I.pv + (I.anim === "fly" ? .5 : 0))*100;   // v140: летящие — перед дальними наземными
      const su = m.material.uniforms; su.uZp.value = ZP; su.uDep.value = PAN.dep; su.uPar.value = PAN.st.par; su.uKp.value = PAN.kPar.value; su.uOcc.value = I.anim === "fly" ? 0 : 1; su.uPan.value = PAN.tex; su.uWlv.value = PAN.C.wl || 0; su.uGrass.value = !I.wet && I.anim !== "fly" && I.lane !== "water" ? 1 : 0;
      if (I.hz){ su.uHz.value = I.hz; if (PI && PI.hc) su.uHc.value.fromArray(PI.hc); } if (I.shd) I.shd.renderOrder = 99 + I.pv*100; if (I.cst) I.cst.renderOrder = 98.5 + I.pv*100; }
  }
  // ======== v216 · вымирание на картине ========
  function extStep(dt, T){
    const V = BEXT.frame(dt), U = BLIGHT.U; if (!V) return; PAN.ext = V; U.uAsh.value = V.ash; U.uAshC.value.set(...V.ac); U.uExp.value = V.ex; U.uCold.value = V.cold; U.uSea.value.set(...V.sea); U.uFlash.value = V.flash*1.2; U.uStorm.value = 0; BSKY.set(.5 + .24*V.gold, true); BLIGHT.set(.5 + .24*V.gold);
    const im = PAN.IU.uImp.value; if (V.imp > .01 && V.imp < .995){ const x = Math.min(1, V.imp/.55); const sx = PAN.IU.uSun.value.x, hy = PAN.IU.uHz.value; im.set(sx - .42*(1 - x), hy + (1 - hy)*(.92 - .90*x), Math.min(1, V.imp*3)); } else im.z = 0;
    if (!reduceM && V.shake > .01){ panX += Math.sin(T*47)*.010*V.shake; panY += Math.sin(T*59 + 1)*.014*V.shake; }
    const ax = Math.sin(T*.06)*.5; panX += (ax - panX)*Math.min(1, dt*.35);
  }
  // «Палеодетектив»: стена без названий; после верного ответа камень раскалывается
  function detGo(){ if (BDET.on){ BDET.stop(); return; } if (bmOn) bmLeave(); BDET.start(); hint(); }
  Object.assign(BDET.IO, { go: n => { if (n === cur && !mechOn && !gal.on && !cmp && !bmOn){ if (lifeT > .5) toStone(); trn = null; return; } go(n); }, revive: () => reviveStone(), tool: k => { if (ST && ST.tool){ ST.tool(k); ST.aim(k === "acid" && BDET.on); } },
    end: id => { if (id) go(BIO_ERAS.findIndex(e => e.id === id)); card(); hint(); } });
  function extGo(){ const id = cur >= 0 ? BIO_ERAS[cur].id : null; if (!id || !BEXT.has(id) || BEXT.on) return; webOn = false; manOff(); hov = sel = -1; box.classList.add("bio-exting"); Music.weather("");
    BEXT.start(id, () => { box.classList.remove("bio-exting"); BLIGHT.calm(); if (PAN && PAN.img){ PAN.ext = null; BSKY.set(.27, true); BSKY.set(.5); } }, () => { if (cur < NE - 1) go(cur + 1); }); }
  // ======== v216 · человек рядом: размер — по перспективе картины ========
  let MAN = null, manDrag = false;
  const manId = () => bmOn ? null : cur >= 0 ? BIO_ERAS[cur].id : null;
  // сколько долей высоты картинки занимает один метр в точке (u, v)
  function perM(u, v, wet){ const S = BIO_SCL[manId()], q = S && (wet ? S.w : S.l); if (q && v > q[0] + .01) return (v - q[0])/q[1];
    let a = 0, b = 0; INST.forEach(I => { if (I.pu == null || !!I.wet !== wet || I.anim === "fly" || I.k === "sapieR") return; const L = (BIO_SP[I.k] || {}).len; if (!L || L < .3) return; const w = I.ps/(.02 + (I.pu - u)*(I.pu - u) + 6*(I.pv - v)*(I.pv - v)); a += w*Math.log(I.ps/L); b += w; }); return b ? Math.exp(a/b) : .1; }
  function manOff(){ if (!MAN) return; const m = MAN; MAN = null; [m.spr, m.shd, m.cst].forEach(o => { if (o){ scn.remove(o); o.material.dispose(); if (o !== m.shd) o.geometry.dispose(); } }); if (m.dtex) m.dtex.dispose(); }
  // водолаз: простой силуэт — под водой человек не ходит
  function diver(){ const c = document.createElement("canvas"); c.width = 640; c.height = 230; const x = c.getContext("2d"); x.lineJoin = x.lineCap = "round"; const P = (d, f) => { x.fillStyle = f; x.fill(new Path2D(d)); };
    const L = (pts, w, f) => { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
    L([[330, 128], [430, 138], [505, 122]], 30, "#1d2a33"); L([[330, 118], [425, 112], [500, 134]], 32, "#263741"); P("M495 112C540 104 600 92 632 82C628 108 580 128 505 134Z", "#d8a53a"); P("M490 126C540 136 596 152 626 168C596 176 536 160 494 146Z", "#b98a2c");
    P("M150 92C200 74 300 78 345 98C360 112 352 146 330 150C270 160 190 158 150 142C136 128 136 104 150 92Z", "#2c414d"); L([[196, 66], [292, 74]], 32, "#c9ced2"); L([[196, 58], [290, 66]], 7, "#eef2f4"); L([[180, 136], [128, 168], [86, 150]], 21, "#263741"); L([[92, 152], [70, 146]], 15, "#d9a987");
    x.fillStyle = "#1d2a33"; x.beginPath(); x.ellipse(116, 104, 35, 32, .1, 0, 7); x.fill(); P("M80 92C78 80 96 74 110 80L112 106C96 112 82 106 80 92Z", "#8fd0e4"); L([[84, 116], [100, 124], [150, 88], [190, 72]], 6, "#10181d"); return c; }
  function manOn(){ manOff(); const id = manId(); if (!id || !PAN || !PAN.img) return; const [u, v] = BIO_MAN[id] || [.6, .6]; manMake(u, v); BSKY.say(manText(), 14000); }
  function manMake(u, v){ manOff(); const wl = PAN.C.wl || 0, wet = !!wl && v > wl, A = ART.sapieR; if (!wet && !A) return;
    const H = { k: "sapieR", pu: u, pv: v, wet, ps: .1, F: 1, fl: 1, ph: 1, anim: wet ? "swim" : "still", lane: wet ? "water" : "floor", sp: { ar: wet ? 640/230 : A.w/A.h }, U: { uS: { value: 1 } }, hz: 0 };
    if (wet){ const c = diver(), was = ART.sapieR; ART.sapieR = { im: c, w: c.width, h: c.height }; sprite(H, true, false); ART.sapieR = was; } else sprite(H, false, false);
    const su = H.spr.material.uniforms; su.uZp.value = ZP; su.uDep.value = PAN.dep; su.uPar.value = PAN.st.par; su.uKp.value = PAN.kPar.value; su.uPan.value = PAN.tex; su.uWlv.value = wl; su.uRev.value = 1; su.uOcc.value = 0; H.spr.renderOrder = 100 + v*100 + .3; if (H.shd) H.shd.renderOrder = 99 + v*100; if (H.cst) H.cst.renderOrder = 98.5 + v*100; H.spr.visible = true; MAN = H; manPut(u, v); }
  function manPut(u, v){ const wl = PAN.C.wl || 0, S = BIO_SCL[manId()] || {}; const wet = !!wl && v > wl + .005; if (wet !== MAN.wet){ manMake(u, wet ? Math.max(v, wl + .03) : v); return; } const top = wet ? wl + .02 : (S.l ? S.l[0] + .02 : .2); MAN.pu = clamp(u, .02, .98); MAN.pv = clamp(v, top, .985); MAN.ps = perM(MAN.pu, MAN.pv, wet)*(wet ? 2.2 : 1.75); MAN.spr.renderOrder = 100 + MAN.pv*100 + .3; if (MAN.shd) MAN.shd.renderOrder = 99 + MAN.pv*100; }
  function manText(){ if (!MAN) return ""; let b = null, bd = 1e9; INST.forEach(I => { const S = BIO_SP[I.k]; if (!S || !S.len || I.pu == null || I.plant) return; const d = Math.hypot((I.pu - MAN.pu)*1.8, I.pv - MAN.pv) + (!!I.wet !== MAN.wet ? 1 : 0); if (d < bd){ bd = d; b = S; } });
    const n = b ? b.len/1.75 : 0, f = x => { const v = x >= 10 ? Math.round(x) : Math.round(x*10)/10, z = v % 1 ? "раза" : v % 10 >= 2 && v % 10 <= 4 && !(v % 100 >= 12 && v % 100 <= 14) ? "раза" : "раз"; return EN_L ? v + " times" : String(v).replace(".", ",") + " " + z; }; return `<b>Человек рядом</b>${MAN.wet ? "Водолаз с ластами — 2,2 м." : "Рост — 1,75 м."} Тяните его ${MAN.wet ? "по воде или на берег" : "по земле" + (PAN.C.wl ? " или в воду" : "")}: вдали он меньше, вблизи больше.${b ? ` Ближайший сосед — ${b.ru.toLowerCase()}: ${n >= 1.25 ? `в ${f(n)} больше вашего роста` : n > .8 ? "примерно с вас" : `в ${f(1/n)} меньше вас`}.` : ""} ${mk("h")}`; }
  function manFrame(T, envA){ if (!MAN) return; const r = PAN.st.rect; if (!r) return; const I = MAN, hs = I.ps*r.H, ar = I.sp.ar, sw = ar >= 1 ? hs : hs*ar, sh = ar >= 1 ? hs/ar : hs, [wx, wy] = PAN.toWorld(I.pu, I.pv), [dx, dy] = PAN.shift(I.pu, I.pv), u = I.spr.userData, bob = I.wet ? Math.sin(T*.8)*.006*r.H : 0;
    I.spr.scale.set(sw*u.sx, sh*u.sy, 1); I.spr.position.set(wx + dx, (I.wet ? wy : wy + sh/2) + dy + bob, ZP + .9); const su = I.spr.material.uniforms; su.uT.value = T; su.uA.value = envA; su.uHov.value = manDrag ? 1 : .25; if (!I.amb || !(fc % 40)){ const c = PAN.colorAt(I.pu, I.pv, .05); if (c){ su.uAmb.value.fromArray(c); su.uAmbK.value = 1; I.amb = true; } }
    if (I.shd){ I.shd.scale.set(sw*1.3, sw*.22, 1); I.shd.position.set(wx + dx, wy + dy + sw*.01, ZP + .895); I.shd.material.uniforms.uA.value = .55; I.shd.visible = true; }
    if (I.cst){ const S = BLIGHT.S, side = I.pu < S.sun ? -1 : 1, len = Math.min(.42, .10/Math.max(.12, Math.abs(S.elev))); I.cst.scale.set(sw, sh, 1); I.cst.position.set(wx + dx, wy + dy + sh*.52, ZP + .89); const cu = I.cst.material.uniforms; cu.uSx.value = side*len*2.2*(sh/sw); cu.uSy.value = -len; cu.uA.value = .34*(1 - .85*BLIGHT.U.uStorm.value); I.cst.visible = true; } }
  // точка экрана → координаты картинки
  function toUV(px, py){ const r = PAN && PAN.st.rect; if (!r) return null; V3.set(px/W3*2 - 1, 1 - py/H3*2, .5).unproject(cam).sub(cam.position).normalize(); const t = (ZP - cam.position.z)/V3.z; return [(cam.position.x + V3.x*t - r.x0)/r.W, (r.y1 - cam.position.y - V3.y*t)/r.H]; }
  function onMan(px, py){ if (!MAN) return false; const q = toUV(px, py), I = MAN, A = PAN.C.ar || 3168/1344; if (!q) return false; const ar = I.sp.ar, h = ar >= 1 ? I.ps/ar : I.ps, w = (ar >= 1 ? I.ps : I.ps*ar)/A, cy = I.wet ? I.pv : I.pv - h/2; return Math.abs(q[0] - I.pu) < w/2 + .012 && Math.abs(q[1] - cy) < h/2 + .02; }
  // ======== v216 · кто кого ест: дуги идут от пищи к едоку, как идёт энергия ========
  let webOn = false, webK = 0, webSel = null;
  function webNodes(id){ const W = BIO_WEB[id], r = PAN.st.rect, N = {}; for (const k in W.env){ const [t, u, v] = W.env[k], [x, y] = PAN.toWorld(u, v), p = scr2(x, y, ZP); N[k] = { x: p[0], y: clamp(p[1], 60, H3 - 30), t, env: true }; }
    INST.forEach(I => { if (I.pu == null) return; const p = scr2(I.sx, I.sy, I.Z), hh = ((I.sp.ar >= 1 ? .5/I.sp.ar : .5)*I.h), q = scr2(I.sx, I.sy + hh, I.Z); if (!N[I.k] || Math.abs(p[0] - W3*.6) < Math.abs(N[I.k].x - W3*.6)) N[I.k] = { x: p[0], y: p[1], top: q[1], t: BIO_SP[I.k].ru }; }); return N; }
  function webDraw(c, T){ const id = manId(), W = BIO_WEB[id]; if (!W || !PAN.st.rect) return; const N = webNodes(id), foc = webSel || (hov >= 0 && INST[hov] ? INST[hov].k : null), vis = p => p && p.x > -80 && p.x < W3 + 80;
    c.save(); c.globalAlpha = webK; c.lineCap = "round";
    W.e.forEach(([a, b, m], i) => { const A = N[a], B = N[b]; if (!vis(A) && !vis(B) || !A || !B) return; const on = !foc || foc === a || foc === b, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, lift = Math.min(120, 26 + L*.24), mx = (A.x + B.x)/2, my = (A.y + B.y)/2 - lift, gr = Math.min(1, Math.max(0, webK*2.2 - i*.05));
      const at = t => { const s = 1 - t; return [s*s*A.x + 2*s*t*mx + t*t*B.x, s*s*A.y + 2*s*t*my + t*t*B.y]; }; const col = m === "s" ? "255,214,132" : "190,176,255"; c.lineWidth = on ? 2.6 : 1; c.strokeStyle = `rgba(${col},${on ? .95 : .18})`; c.setLineDash(m === "s" ? [] : [7, 7]); c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 7; c.beginPath(); for (let k = 0; k <= 24*gr; k++){ const p = at(k/24); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]); if (!on || gr < 1) return;
      const e = at(1), d = at(.94), an = Math.atan2(e[1] - d[1], e[0] - d[0]); c.fillStyle = `rgba(${col},.95)`; c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[0] - 13*Math.cos(an - .42), e[1] - 13*Math.sin(an - .42)); c.lineTo(e[0] - 13*Math.cos(an + .42), e[1] - 13*Math.sin(an + .42)); c.fill();
      for (let k = 0; k < 2; k++){ const p = at((T*.16 + i*.37 + k*.5) % 1); c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fill(); } });
    // подписи не налезают друг на друга: сначала размеры, потом раздвигаем по высоте
    const LB = []; for (const k in N){ const n = N[k]; if (!vis(n) || !W.e.some(e => e[0] === k || e[1] === k)) continue; c.font = n.env ? "400 14px Inter, sans-serif" : "400 16px Forum, Georgia, serif"; n.w = c.measureText(n.t).width + 20; n.ly = n.env ? n.y : Math.max(24, (n.top || n.y) - 15); LB.push(n); }
    for (let it = 0; it < 6; it++) for (let i = 0; i < LB.length; i++) for (let j = i + 1; j < LB.length; j++){ const a = LB[i], b = LB[j]; if (Math.abs(a.x - b.x) < (a.w + b.w)/2 + 4 && Math.abs(a.ly - b.ly) < 29){ const d = (29 - Math.abs(a.ly - b.ly))/2, s = a.ly <= b.ly ? 1 : -1; a.ly = Math.max(20, a.ly - d*s); b.ly = Math.max(20, b.ly + d*s); } }
    c.shadowBlur = 4; c.textAlign = "center"; c.textBaseline = "middle"; for (const k in N){ const n = N[k], used = W.e.some(e => e[0] === k || e[1] === k); if (!used || !vis(n)) continue; const on = !foc || k === foc || W.e.some(e => (e[0] === foc && e[1] === k) || (e[1] === foc && e[0] === k)); c.font = n.env ? "400 14px Inter, sans-serif" : "400 16px Forum, Georgia, serif"; const w = n.w, y = n.ly; n.bx = [n.x - w/2, y - 13, w, 26];
      c.globalAlpha = webK*(on ? 1 : .28); c.fillStyle = n.env ? "rgba(20,44,26,.86)" : "rgba(6,8,12,.80)"; c.beginPath(); c.roundRect(n.x - w/2, y - 13, w, 26, 13); c.fill(); c.shadowBlur = 0; c.fillStyle = n.env ? "#cfeec2" : "#ffe7bb"; c.fillText(n.t, n.x, y + 1); c.shadowBlur = 4; }
    c.restore(); webDraw.N = N; }
  function webPick(k){ const W = BIO_WEB[manId()]; if (!W) return; webSel = webSel === k ? null : k; if (!webSel){ BSKY.say(webText(), 0x7fffffff); return; } const nm = x => (W.env[x] || [])[0] || (BIO_SP[x] || {}).ru || x, eats = W.e.filter(e => e[1] === k), by = W.e.filter(e => e[0] === k);
    BSKY.say(`<b>${nm(k)}</b>${eats.map(e => `<span class="bw-r"><u>ест: ${nm(e[0]).toLowerCase()}</u> ${e[3]} ${mk(e[2])}</span>`).join("")}${by.map(e => `<span class="bw-r"><u>достаётся: ${nm(e[1]).toLowerCase()}</u> ${e[3]} ${mk(e[2])}</span>`).join("")}`, 0x7fffffff); }
  const webText = () => `<b>Кто кого ест</b>${BIO_WEB[manId()].t}<span class="bw-r"><i class="bw-l"></i> есть прямые следы ${mk("s")} &nbsp; <i class="bw-l d"></i> вероятно ${mk("h")}</span><span class="bw-r">Нажмите на имя — чем это доказано.</span>`;
  // кнопки сцены под прибором суток
  BSKY.extra = id => { const m = !bmOn && BIO_MAN[id], w = !bmOn && BIO_WEB[id], x = !bmOn && BEXT.has(id); return (m ? `<button class="bi-b" data-man aria-pressed="${!!MAN}" data-hover>Человек рядом</button>` : "") + (w ? `<button class="bi-b" data-web aria-pressed="${webOn}" data-hover>Кто кого ест</button>` : "") + (!bmOn && BAIR.has(id) ? `<button class="bi-b" data-air data-hover>Вдохнуть здесь</button>` : "") + (x ? `<button class="bi-b bi-x" data-ext data-hover>Вымирание</button>` : ""); };
  BSKY.bind = el => { const on = (s, f) => { const b = el.querySelector(s); if (b) b.onclick = () => f(b); };
    on("[data-man]", b => { if (MAN){ manOff(); BSKY.hush(); } else { webOn = false; const w = el.querySelector("[data-web]"); if (w) w.setAttribute("aria-pressed", "false"); manOn(); } b.setAttribute("aria-pressed", String(!!MAN)); });
    on("[data-web]", b => { webOn = !webOn; webSel = null; if (webOn){ manOff(); const m = el.querySelector("[data-man]"); if (m) m.setAttribute("aria-pressed", "false"); } b.setAttribute("aria-pressed", String(webOn)); if (webOn) BSKY.say(webText(), 0x7fffffff); else BSKY.hush(); });
    on("[data-air]", () => { BSKY.say(BAIR.text(BSKY.id), 22000); BAIR.breathe(BSKY.id); }); on("[data-ext]", () => extGo()); };
  // раскладка существ по картинке: размер — доля высоты, ступни на земле картинки, сдвиг — тот же параллакс, что у её пикселей
  // окаменелость в породе: место по слоту картинки, разнесено по всему срезу; те же числа задают uFos при создании (v105: иначе все окаменелости — в одной точке)
  const fosPos = I => [(I.pu - .5)*9, 2.4 - (I.pv - .15)*5.5, -.35, clamp(I.ps*6, .7, 1.9)];
  function panoLayoutImg(){
    const r = PAN.st.rect, kF = r ? smooth(.12, .72, life) : 0;
    INST.forEach((I, q) => { if (I.pu == null) return;
      const F = fosPos(I);
      if (!r){ I.h = F[3]; I.U.uS.value = F[3]; I.X = F[0]; I.Y = F[1]; I.Z = F[2]; return; }
      const hs = I.ps*r.H, ar = I.sp.ar, sw = ar >= 1 ? hs : hs*ar, sh = (ar >= 1 ? hs/ar : hs)*(I.fl || 1), [wx, wy] = PAN.toWorld(I.pu, I.pv), [dx, dy] = PAN.shift(I.pu, I.pv);
      const land = !I.wet && I.anim !== "fly" && I.lane !== "water";
      // v214: пловцы и летуны медленно ходят по картине (пути разной длины, без петель), сидящие и наземные стоят
      let mx = 0, my = 0; if (!land && !I.plant && I.fl == null && I.anim !== "still" && !reduceM){ const f = I.anim === "fly" ? 1 : 0, A = (f ? .045 : .022)*r.W, w = (f ? .16 : .085)/(1 + I.ps*2); mx = A*Math.sin(sceneT*w + I.ph)*(1 - .8*(q === sel ? 1 : 0)); my = (f ? .020 : .010)*r.H*Math.sin(sceneT*w*1.7 + I.ph*2); }
      const PX = wx + dx + mx, PY = (land ? wy + sh/2 : wy) + dy + my, PZ = ZP + .5 + q*.01, mixF = (a, b) => a + (b - a)*kF;
      I.h = mixF(F[3], hs); I.U.uS.value = I.h; I.X = mixF(F[0], PX); I.Y = mixF(F[1], PY); I.Z = mixF(F[2], PZ);
      if (I.spr){ const u = I.spr.userData; I.spr.scale.set(sw*u.sx*I.F, sh*u.sy, 1); I.spr.position.set(PX, PY, PZ);
        const su = I.spr.material.uniforms;
        if (su.uOcc.value) su.uDs.value = PAN.depthAt(I.pu, land ? I.pv : I.pv + sh*.5/r.H);   // глубина низа существа: лапы — или нижний край пловца
        if (!I.amb){ const cA = PAN.colorAt(I.pu, land ? I.pv - sh*.3/r.H : I.pv, .05); if (cA){ su.uAmb.value.fromArray(cA); su.uAmbK.value = 1; I.amb = true; } } }
      if (I.shd){ I.shd.scale.set(sw*.9, sw*.09, 1); I.shd.position.set(PX, wy + dy + sw*.01, PZ - .005); }
      if (I.cst && I.spr){ const S = BLIGHT.S, side = I.pu < S.sun ? -1 : 1, el = Math.max(.12, Math.abs(S.elev)), len = Math.min(.42, .10/el), u = I.spr.userData;   // чем ниже солнце, тем длиннее тень; падает к зрителю и вбок от солнца
        I.cst.scale.set(sw*u.sx*I.F, sh*u.sy, 1); I.cst.position.set(PX, wy + dy + sh*u.sy*.5 + sh*.03, PZ - .006); const cu = I.cst.material.uniforms; cu.uSx.value = side*len*2.2*(sh/sw)*I.F; cu.uSy.value = -len; }
      if (I.spr){ const su = I.spr.material.uniforms; su.uSd.value = (I.pu < BLIGHT.S.sun ? 1 : -1)*I.F; su.uFar.value = I.wet ? 0 : Math.max(0, .30 - su.uDs.value)*1.2; } });
    if (r) RC.set(r.x0, r.y1 - r.H, r.W, r.H);
  }
  function panoClear(){
    BEXT.stop(); BLIGHT.calm(); manOff(); webOn = false; webK = 0;
    if (skyOn){ BSKY.leave(); BSKY.show(false); skyOn = false; }
    for (const I of INST){ if (I.spr){ scn.remove(I.spr); I.spr.geometry.dispose(); I.spr.material.uniforms.uTex.value.dispose(); I.spr.material.dispose(); I.spr = null; } if (I.shd){ scn.remove(I.shd); I.shd.material.dispose(); I.shd = null; } if (I.cst){ scn.remove(I.cst); I.cst.geometry.dispose(); I.cst.material.dispose(); I.cst = null; } }
    if (PAN){ scn.remove(PAN.grp); PAN.dispose(); PAN = null; }
  }
  // ---- переходы по пластам ----
  function go(n){
    if (mechOn){ mechOn = false; mi = -1; box.classList.remove("bio-mech"); }
    let wasCmp = false;
    if (gal.on || cmp || bmOn){ gal.on = false; cmp = false; cmpK = null; cur = -99; wasCmp = true; labClear(); bmLeave(); }
    n = clamp(n, -1, NE - 1); if (n === cur && !trn) { view = null; card(); return; }
    const from = wasCmp ? n : trn ? trn.to : cur;
    view = null; sel = -1; hov = -1;
    trn = { from, to: n, t: 0 }; lifeT = 0; lifeAt = 0;
    cur = n; column(); card();
    if (ST) ST.go(n >= 0 ? NE - 1 - n : -1);
  }
  // оживление: камень раскалывается по слоям, за ним — живая панорама эпохи
  function reviveStone(){
    if (!ST){ lifeT = 1; lifeAt = 0; hint(); return; }
    if (cur < 0 || !BIO_ERAS[cur].ready || !ST.revive()) return;
    life = lifeT = 1; lifeAt = 0; hint(); Music.crack(); Music.voice("bio:" + BIO_ERAS[cur].world, false);
  }
  function toStone(){
    if (!ST){ lifeT = 0; lifeAt = 0; hint(); return; }
    ST.back(); hint();
  }
  function arrive(n){
    const E = n >= 0 ? BIO_ERAS[n] : null, PI = E && E.ready && typeof PIMG !== "undefined" && PIMG.has(E.id) ? BIO_PIMG[E.id] : null;
    const PS = !PI && E && E.ready && typeof PANO !== "undefined" && PANO.has(E.id) ? BIO_PANO[E.id] : null;
    if (needArt(PI ? PI.slots.map(r => r[0]) : PS ? PS.slots.map(r => r[0]) : E && BIO_SCENE[E.id] ? BIO_SCENE[E.id].map(r => r[0]) : [], () => { if (open && cur === n && !mechOn && !bmOn && !gal.on && !cmp) arrive(n); })) return;
    panoClear();
    INST = PI ? makeInst(n, PI.slots.filter(r => BIO_SP[r[0]]).map(([k, u, v, sz, d, fl, hz]) => ({ k, fl, hz, x: (u - .5)*9, y: 2.4 - (v - .15)*5.5, z: -.35, h: clamp(sz*6, .7, 1.9), v: 0, dir: d, pu: u, pv: v, ps: sz, wet: !!PI.wl && v > PI.wl })))
      : PS ? makeInst(n, PS.slots.map(([k, x, y, z, h, d]) => ({ k, x, y, z, h, v: 0, dir: d })), PS.floor) : makeInst(n); life = 0; lifeT = 0;
    makeEnv(E && E.ready && !PS && !PI ? E.world : null); sky.dataset.w = E && E.ready ? E.world : "";
    if (PI) panoBuildImg(E, PI); else if (PS) panoBuild(E, PS);
    if (E && E.ready && !ST) lifeAt = performance.now() + 1300;
    if (E && !BDET.on) jrMark("bio", E.id, E.nm);
    Music.voice("bio:" + (E && E.ready && !ST ? E.world : "rock"), false);   // со стеной пород: пока камень — гул породы, мир эпохи звучит после раскола
    hint();
  }
  // ---- ввод ----
  cvs.addEventListener("pointermove", e => { const r = cvs.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = true; ptr.mv = true; if (manDrag && MAN){ const q = toUV(ptr.x, ptr.y); if (q){ const h = MAN.wet ? 0 : MAN.ps*.45; manPut(q[0], q[1] + h); } ptr.mv = false; } });
  const manUp = () => { if (manDrag){ manDrag = false; cvs.style.cursor = ""; if (MAN) BSKY.say(manText(), 14000); } }; cvs.addEventListener("pointerup", manUp); cvs.addEventListener("pointercancel", manUp);
  cvs.addEventListener("pointerleave", () => { ptr.in = false; hov = -1; cvs.style.cursor = ""; });
  cvs.addEventListener("pointerdown", e => { const r = cvs.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; if (BEXT.on) return;
    if (onMan(mx, my)){ manDrag = true; cvs.setPointerCapture(e.pointerId); cvs.style.cursor = "grabbing"; e.preventDefault(); return; }
    if (webOn){ const N = webDraw.N || {}; for (const k in N){ const b = N[k].bx; if (b && mx > b[0] - 4 && mx < b[0] + b[2] + 4 && my > b[1] - 4 && my < b[1] + b[3] + 4){ webPick(k); return; } } const q = pick(mx, my); if (q >= 0){ webPick(INST[q].k); return; } webSel = null; return; }
    const q = pick(e.clientX - r.left, e.clientY - r.top); if (q >= 0) portrait(INST[q].k === "sapieR" ? "sapie" : INST[q].k, q); });
  let wheelAt = 0;
  // вверх: с самого верха (введение или верхний пласт, если пришли от корней) — обратно к корням сейбы
  function up(){
    if (cur < 0 || (cur === NE - 1 && typeof BSC !== "undefined" && BSC.fromRoots)){ toRoots(); return; }
    go(cur < NE - 1 ? cur + 1 : -1);
  }
  let rising = false;
  function toRoots(){ riseTo(10); }
  // уход из главы в слой сейбы через темноту: без пролёта по другим слоям Земли
  function riseTo(d, pre, post){
    if (rising || typeof BSC === "undefined" || typeof openJourney !== "function") return; rising = true; BSC.preload();
    box.classList.add("bio-rise");
    setTimeout(() => { if (pre) pre(); close(); if (typeof closeBio === "function") closeBio(); setTimeout(() => box.classList.remove("bio-rise"), 1000);
      let n = 0; const tryOpen = () => { openJourney("earth");
        if (!(humanOpen && jId === "earth")){ if (++n < 20) setTimeout(tryOpen, 200); else rising = false; return; }
        setBranch("bio", d); depth = depthT = d; lastDepthInput = performance.now(); BSC.rise(); rising = false; if (post) post(); };
      tryOpen(); }, 650);
  }
  box.addEventListener("wheel", e => { if (!open) return; if (e.target.closest && e.target.closest(".time-in, .bio-jr, .bio-col, .bio-det, button, input")) return; e.preventDefault(); if (cmp || mechOn || bmOn || BDET.on) return; const now = performance.now(); if (now - wheelAt < 650 || Math.abs(e.deltaY) < 8) return; wheelAt = now;
    if (e.deltaY > 0){ if (cur !== 0) go(cur < 0 ? NE - 1 : cur - 1); } else up(); }, { passive:false });
  let tY = null;
  const tOk = e => !(e.target.closest && e.target.closest(".time-in, .bio-jr, .bio-col, .bio-det, button, input"));
  box.addEventListener("touchstart", e => { tY = tOk(e) ? e.touches[0].clientY : null; }, { passive:true });
  box.addEventListener("touchend", e => { if (tY == null) return; const dy = tY - e.changedTouches[0].clientY; tY = null; if (Math.abs(dy) < 40 || cmp || mechOn || bmOn || BDET.on) return;
    if (dy > 0){ if (cur !== 0) go(cur < 0 ? NE - 1 : cur - 1); } else up(); }, { passive:true });
  addEventListener("keydown", e => { if (!open || (e.target && e.target.tagName === "INPUT")) return;
    if (e.key === "Escape"){ e.stopPropagation(); if (mechOn){ if (mi >= 0){ mi = -1; card(); } else goBack(); } else if (view){ view = null; sel = -1; card(); } else if (bmOn) bmExit(); else if (gal.on) galExit(); else close(); }
    else if (cmp || mechOn || bmOn || BDET.on) return;
    else if (e.key === "ArrowDown" || e.key === "PageDown"){ e.preventDefault(); if (cur !== 0) go(cur < 0 ? NE - 1 : cur - 1); }
    else if (e.key === "ArrowUp" || e.key === "PageUp"){ e.preventDefault(); up(); } }, true);
  function size(){ DPR3 = Math.min(1.6, devicePixelRatio || 1); W3 = cvs.clientWidth || box.clientWidth || innerWidth; H3 = cvs.clientHeight || box.clientHeight || innerHeight;   // в опытах этот холст скрыт (ширина 0)
    rend.setPixelRatio(DPR3); rend.setSize(W3, H3, false); lab.width = W3*DPR3; lab.height = H3*DPR3; cam.aspect = W3/Math.max(1, H3); cam.updateProjectionMatrix(); }
  function openB(target){
    if (!built) build(); open = bioOn = true; size(); artPreload();
    if (ST === undefined){ ST = typeof STRATA !== "undefined" ? STRATA.init(box, "strata/") : null;
      if (ST){ ST.cb.fossil = () => { if (BDET.on) BDET.fossil(); else if (lifeT < .5) reviveStone(); }; ST.cb.opened = () => hint(); ST.cb.closed = () => { life = lifeT = 0; hint(); Music.voice("bio:rock", false); }; } }
    if (target != null && target !== -2 && bmOn) bmLeave();
    const spE = typeof target === "string" && BIO_SP[target] ? BIO_ERAS.findIndex(e => e.sp && e.sp.includes(target)) : -1, n = spE >= 0 ? spE : typeof target === "string" ? BIO_ERAS.findIndex(e => e.id === target) : target;
    if (n != null && n !== -2){ cur = n; trn = null; view = null; arrive(n); column(); card(); if (ST) ST.go(n >= 0 ? NE - 1 - n : -1, true); }
    else if (!INST.length && cur < 0){ arrive(-1); column(); card(); }
    else { column(); card(); }
    if (spE >= 0) portrait(target);
    $("bioLife").onclick = () => { if (lifeT > .5) toStone(); else reviveStone(); };
    $("bioFilm").onclick = () => { if (cur >= 0) FILM.open(BIO_ERAS[cur].id); };
    $("bioGalB").onclick = () => gal.on ? galExit() : galOn();
    $("bioMechB").onclick = () => mechOn && MK === "mech" ? goBack() : mechOn_();
    $("bioDetB").onclick = () => detGo(); $("bioBasB").onclick = () => mechOn && MK === "basics" ? goBack() : mechOn_(-1, "basics");
    $("bioBmB").onclick = () => bmOn ? bmExit() : bmOn_();
    $("bioXBack").onclick = () => { if (xOrigin) backTo(xOrigin); };
    if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function close(){ if (!open) return; BDET.stop(); BAIR.stop(); open = bioOn = false; xOrigin = null; if (typeof shown !== "undefined" && shown >= 0) Music.voice("st:" + shown, false); else Music.voice("", false); box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); }
  addEventListener("resize", () => { if (open) size(); });
  const mxb = $("bioMax");
  mxb.onclick = () => { const on = !box.classList.contains("tm-max"); box.classList.toggle("tm-max", on); mxb.setAttribute("aria-pressed", String(on)); mxb.textContent = on ? "⤡ Сцена" : "⤢ Читать"; };
  return { open: openB, close, detective: () => { if (!BDET.on) detGo(); }, get on(){ return open; }, go, portrait,
    place: () => BDET.on && !BDET.done ? {} : bmOn ? { bm: bi } : !mechOn && !gal.on && cur >= 0 ? { e: BIO_ERAS[cur].id } : {},
    gallery: k => galOn(k), journal: () => { mechOn_(-1, "mech"); }, mech: (i, ext) => { mechOn_(i); if (ext) mOrigin = ext; card(); hint(); }, basics: (i, ext) => { mechOn_(i, "basics"); if (ext) mOrigin = ext; card(); hint(); },
    // откуда пришли в главу (v177): ext = { t:"ext", go:<шаг RT>, nm }
    from: ext => { xOrigin = ext || null; hint(); },
    mechAt: (id, kind, origin) => { const L = kind === "basics" ? BIO_BASICS : BIO_MECH, i = L.findIndex(m => m.id === id); mechOn_(i, kind || "mech"); if (origin) mOrigin = Object.assign({ ext:true }, origin); card(); hint(); }, biome: (i, ext) => { bmOn_(i, ext); }, dbg: { strata: () => ST, revive: () => reviveStone(), stone: () => toStone(), fc: () => fc, gal: () => ({ on: gal.on, cmp, cmpK, n: galList().length, grp: GRP }), setGal: o => { Object.assign(gal, o); card(); }, env: () => envN, cur: () => cur, life: v => { if (v != null){ life = lifeT = v; lifeAt = 0; } return life; }, inst: () => INST.map(I => [I.k, I.n, +I.X.toFixed(2), I.st]), hov: () => hov, view: () => view, trn: () => !!trn, pano: () => !!PAN, panoOk: () => !PAN || !PAN.img || PAN.st.ok, fold: v => { if (v != null) fold = !!v; return fold; },
      pickAt: (x, y) => pick(x, y), scr: k => { const I = INST.find(I => I.k === k && !I.fossilOnly); return I ? scr2(I.sx, I.sy, I.Z) : null; } } };
})();
const chBio = $("chBio");
// then — что сделать сразу после открытия (журнал, механизм, биом): глава может ждать файл силуэтов
function openBio(t, then){ chFrom("bio"); closeChapters(); toggleMenu(false); surface(); chBio.classList.add("open"); chBio.setAttribute("aria-hidden", "false");
  const go = () => { if (!chBio.classList.contains("open")) return; BIO.open(t); if (then) then(); $("bioClose").focus({ preventScroll:true }); };
  if (bioDataOk) go(); else { chBio.classList.add("bio-wait"); bioData().then(() => { chBio.classList.remove("bio-wait"); go(); }); } }
function closeBio(){ BIO.close(); }
$("bioClose").onclick = () => { if (!chBack("bio")) closeBio(); };
// ---- 13ж · связи: из Древа и Календаря — в «Биосферу» ----
// начало каждого пласта, лет назад (порядок BIO_ERAS); событие на границе относим к пласту, который оно открывает,
// кроме вымираний — они закрывают свой пласт
const BIO_START = [4.57e9, 4.03e9, 2.5e9, 1.8e9, 7.17e8, 6.35e8, 5.388e8, 4.869e8, 4.431e8, 4.196e8, 3.589e8, 2.989e8, 2.519e8, 2.014e8, 1.431e8, 6.6e7, 2.3e7, 2.58e6, 11700, 75];
const BIO_EV_FIX = { perm:"permian", kpg:"cretaceous", trj:"triassic", petm:"paleogene", zancl:"neogene" };
function bioOfEvent(e){
  const id = BIO_EV_FIX[e.id]; if (id) return BIO_ERAS.find(E => E.id === id);
  if (!(e.ago > 0) || e.ago > 4.57e9) return null;
  let i = 0; for (let k = 0; k < BIO_START.length; k++) if (BIO_START[k] >= e.ago) i = k;
  return BIO_ERAS[i];
}
function bioOfTree(id){
  const E = BIO_ERAS.find(E => E.tree === id); if (E) return [E.id, "пласт «" + E.nm + "»"];
  const k = Object.keys(BIO_SP).find(k => BIO_SP[k].tree === id && !BIO_SP[k].bio); return k ? [k, "портрет «" + BIO_SP[k].ru + "»"] : null;
}

// ---- Слой «Биосфера» в фотореализме: вертикальный разрез «от кроны до камня» (сейба) ----
// Своё полотно WebGL1 под панелью погружения. Картинка — одна (день), плюс закат и ночь той же раскладки;
// карта maps.webp: R — глубина (Depth Anything), G — листва (качается), B — небо. Лупа натуралиста, нырок сквозь масштабы,
// солнце (день → закат → ночь), золотая схема Древа жизни на кроне. Шейдер маленький: на D3D11 собирается мгновенно.
const BSC = (() => {
  const BASE = "bsc/", AR = 2752/1536;
  const HOT = [
    { id:"leaf", u:.70, v:.105, r:.075, lv:0, chain:[
      { img:"lens_leaf_1", m:"basics:photo", t:"Лист на просвет", s:"≈ 5 см", tx:"Пальчатый лист сейбы. Жилки — водопровод и опора: вода поднимается сюда из почвы на 60 м вверх, её тянет испарение с листьев ●" },
      { img:"lens_leaf_2", t:"Устьица", s:"≈ 300 мкм", tx:"На изнанке листа — сотни устьиц на квадратный миллиметр. Две клетки-замыкающие открывают щель: внутрь входит CO₂, наружу уходят вода и кислород ●" },
      { img:"lens_leaf_3", m:"basics:cell", t:"Клетки с хлоропластами", s:"≈ 60 мкм", tx:"Столбчатые клетки листа набиты зелёными хлоропластами — по 20–100 в каждой ●" },
      { img:"lens_leaf_4", m:"mech:symb", t:"Хлоропласт", s:"≈ 5 мкм", tx:"Стопки мембран-тилакоидов — граны. В них хлорофилл ловит свет. Хлоропласт — потомок цианобактерии, которая больше миллиарда лет назад поселилась внутри клетки ●" },
      { img:"chl", mol:1, t:"Хлорофилл a", s:"≈ 1,5 нм", tx:"C₅₅H₇₂MgN₄O₅. В центре кольца — атом магния (зелёный), длинный хвост держит молекулу в мембране. Модель по атомам из PubChem ●", alt:{ img:"heme", t:"Гем", s:"≈ 1 нм", tx:"C₃₄H₃₂FeN₄O₄. То же порфириновое кольцо, но в центре железо (оранжевое) — оно держит кислород в гемоглобине вашей крови ●" } } ] },
    { id:"brom", u:.555, v:.415, r:.05, lv:1, chain:[
      { img:"lens_bromeliad", m:"mech:drift", t:"Бромелия: пруд на дереве", s:"≈ 15 см", tx:"В розетке листьев собирается дождь. В этой чашке живут личинки, головастики, бактерии — целая экосистема на высоте десятков метров ●" } ] },
    { id:"bark", u:.515, v:.49, r:.04, lv:1, chain:[
      { img:"lens_bark", m:"mech:moth", t:"Кора: мох и лишайники", s:"≈ 3 см", tx:"Серые и оранжевые корочки — лишайники, союз гриба и водоросли. Подушки мха держат воду, как губка ●" } ] },
    { id:"litter", u:.46, v:.676, r:.05, lv:2, chain:[
      { img:"lens_litter", m:"basics:cycle", t:"Подстилка", s:"≈ 3 см", tx:"Белые нити — гифы грибов: они растворяют лист снаружи ферментами. Рядом ногохвостка и клещ — тоже разложители ●" } ] },
    { id:"root", u:.60, v:.745, r:.05, lv:3, chain:[
      { img:"lens_root", t:"Кончик корня", s:"≈ 5 мм", tx:"Корневые волоски и тонкие белые нити грибов уходят в красную глину ●" },
      { img:"lens_myco", t:"Микориза внутри корня", s:"≈ 100 мкм", tx:"Окрашенный срез корня: внутри клеток — ветвистые арбускулы гриба, здесь дерево и гриб меняют сахар на фосфор. Круглые пузырьки — запасы гриба ●" } ] },
    { id:"down", u:.53, v:.955, r:.05, lv:3, act:"strata", t:"Вниз в прошлое" }
  ];
  // v170: обитатели сейбы — рисунки Люсии на картине (u, v — центр; w — ширина в долях картины; масштаб увеличен, как у лупы натуралиста)
  const BEINGS = [
    { k:"harpy", u:.40, v:.1746, w:.06, lv:0, an:"perch", z:"Крона" },
    { k:"squir", u:.465, v:.585, w:.085, lv:1, an:"climb", z:"Ствол" },
    { k:"beetl", u:.665, v:.673, w:.036, lv:2, an:"crawl", z:"Подстилка" },
    { k:"worm", u:.22, v:.79, w:.075, lv:3, an:"wriggle", z:"Почва" }
  ];
  // золотая схема родства на ветвях кроны (u, v) — упрощено ◐
  const TOL = [
    { p:[[.515,.655],[.515,.42],[.515,.19]], l:"LUCA — общий предок · ≈ 4 млрд лет", at:[.535,.40], a:"start" },
    { p:[[.515,.19],[.42,.172],[.30,.158],[.16,.15]], l:"Бактерии", at:[.16,.138], a:"start" },
    { p:[[.515,.195],[.60,.205],[.70,.21],[.78,.212]], l:"Археи", at:[.70,.236], a:"middle" },
    { p:[[.60,.205],[.585,.16],[.57,.125]], l:"Эукариоты · ≈ 2 млрд лет", at:[.574,.168], a:"end" },
    { p:[[.57,.125],[.62,.095],[.67,.065],[.70,.045]], l:"Растения", at:[.665,.036], a:"middle" },
    { p:[[.57,.125],[.54,.095]], l:"", at:[0,0] },
    { p:[[.54,.095],[.49,.07],[.45,.05]], l:"Грибы", at:[.44,.045], a:"end" },
    { p:[[.54,.095],[.555,.06],[.56,.035]], l:"Животные", at:[.566,.072], a:"start" }
  ];
  let cv = null, gl = null, P = null, U = {}, built = false, failed = false, loaded = 0, loading = false;
  const T = {}, L = {};
  let A = 0, aim = 0, holdBlack = 0, dark = 0, darkAim = 0, sun = 0, sunAim = 0, sway = 0, vcS = -1, mob = false;
  let px = -1e4, py = -1e4, over = false, lastMove = 0, spd = 0, lensA = 0, hot = null, hotMix = 0, lensImg = null, lensImgPrev = null;
  let rect = [0, 0, 1, 1], free = [0, 0, 1, 1], W = 1, H = 1, DPR = 1, lv = 0;
  let dive = null, tolOn = false, tolA = 0;
  let ov, sunEl, lab, dv, spc, spB = null, hb = null;
  let fromRoots = false, riseWait = false, pk = false, zq = 0, tree = false, base = 0, sunN = 0;      // pk — снимок под микроскопом поверх объёмных слоёв; zq — «уменьшение» к подстилке (v232)
  const cb = { toStrata: () => { closeHuman(); openBio("now"); fromRoots = true; }, toHuman: () => { depth = Math.max(depth, DMAX - .4); depthT = DMAX; lastDepthInput = performance.now(); } };
  const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uD, uS, uN, uM, uL, uA, uB;
uniform vec2 uRes, uPar; uniform vec4 uRect, uLens, uDive, uDz; uniform float uT, uSun, uSway, uLensMix, uHasL, uDark, uMolA, uMolB, uDiveMix;
vec3 img(vec2 uv){ vec2 q = clamp(uv, vec2(.001), vec2(.999)); vec3 d = texture2D(uD, q).rgb, s = texture2D(uS, q).rgb, n = texture2D(uN, q).rgb;
  return uSun < .5 ? mix(d, s, uSun*2.) : mix(s, n, uSun*2. - 1.); }
vec2 warp(vec2 uv){ vec4 m = texture2D(uM, clamp(uv, vec2(.001), vec2(.999)));
  uv += uPar*(m.r - .45)*vec2(.010, .004);
  float w = m.g*uSway; uv.x += w*(sin(uT*1.3 + uv.y*42. + uv.x*13.)*.0011 + sin(uT*2.7 + uv.y*95.)*.0004); uv.y += w*sin(uT*1.6 + uv.x*55.)*.0005;
  uv.x += m.b*sin(uT*.07 + uv.y*3.)*.006;
  return uv; }
vec3 dsamp(sampler2D t, vec2 q, float mol){ vec4 c = texture2D(t, clamp(q, vec2(.0), vec2(1.)));
  float inb = smoothstep(0., .07, q.x)*smoothstep(1., .93, q.x)*step(0., q.y)*step(q.y, 1.);
  vec3 bg = vec3(.024, .027, .04)*(1.3 - .6*length(q - .5));
  return mol > .5 ? mix(bg, c.rgb, c.a*inb) : mix(bg, c.rgb, inb); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv0 = (px - uRect.xy)/uRect.zw, uv = warp(uv0);
  vec3 c = img(uv);
  float day = 1. - smoothstep(.05, .55, uSun);
  float ray = (sin(uv.x*26. - uv.y*14. + uT*.25)*.5 + .5)*(sin(uv.x*9. - uv.y*5. - uT*.17)*.5 + .5);
  c += day*vec3(1., .96, .85)*ray*ray*.07*smoothstep(.04, .14, uv.y)*(1. - smoothstep(.36, .62, uv.y))*(1. - texture2D(uM, clamp(uv, .001, .999)).b);
  float edge = smoothstep(-.06, .05, uv0.x)*smoothstep(1.06, .95, uv0.x);   // v171: мягче край
  c *= .06 + .94*edge;
  c *= 1. - .74*(1. - smoothstep(20.*uRes.y/900., 185.*uRes.y/900., px.y));
  c *= 1. - .55*smoothstep(.90, 1., uv0.y);
  if (uLens.z > 0.){
    vec2 q = (px - uLens.xy)/uLens.z; float r = length(q);
    if (r < 1.06){
      vec2 cu = (uLens.xy - uRect.xy)/uRect.zw;
      vec2 mu = cu + q*(1. - .12*r*r)*uLens.z/uRect.zw/2.4;
      vec3 lc = img(mu);
      if (uHasL > .5){ vec2 lq = .5 + q*.5*(1. - .1*r*r); lc = mix(lc, texture2D(uL, lq).rgb, uLensMix); }
      lc *= 1. - .28*pow(r, 5.);
      float e = smoothstep(1., .965, r);
      c = mix(c*.92, lc, e*uLens.w);
      c += vec3(1., .9, .72)*smoothstep(.035, .0, abs(r - .985))*.55*uLens.w;
      c *= 1. - .25*smoothstep(1.06, .99, r)*(1. - e)*uLens.w;
    }
  }
  if (uDive.z > 0.){
    float dd = length(px - uDive.xy), e = smoothstep(uDive.z, uDive.z - 3., dd);
    if (e > 0.){
      vec2 q = (px - uDive.xy)/uDive.w;
      vec3 a = dsamp(uA, .5 + q/uDz.x, uMolA), b = dsamp(uB, .5 + q/uDz.y, uMolB);
      vec3 dc = mix(a, b, uDiveMix);
      dc *= 1. - .35*smoothstep(.5, 1., dd/uDive.z);
      c = mix(c, dc, e);
      c += vec3(1., .88, .66)*smoothstep(2.5, 0., abs(dd - uDive.z))*.5*(1. - smoothstep(.97, 1., uDive.z/max(uRes.x, uRes.y)));
    }
  }
  c *= 1. - uDark;
  gl_FragColor = vec4(c, 1.);
}`;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a)/(b - a))); return t*t*(3 - 2*t); };
  function mkTex(im, mip){
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  const load = (src) => new Promise((ok, no) => { const im = new Image(); im.decoding = "async"; im.onload = () => ok(im); im.onerror = no; im.src = src; });
  function build(){
    if (built) return !failed; built = true;
    cv = document.createElement("canvas"); cv.className = "bsc-cv"; cv.setAttribute("aria-hidden", "true");
    gl = cv.getContext("webgl", { alpha:false, antialias:false, premultipliedAlpha:false, powerPreference:"high-performance" });
    if (!gl){ failed = true; return false; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error("[bsc]", gl.getShaderInfoLog(o)); return o; };
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)){ console.error("[bsc] link", gl.getProgramInfoLog(P)); failed = true; return false; }
    gl.useProgram(P);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["uD", "uS", "uN", "uM", "uL", "uA", "uB", "uRes", "uPar", "uRect", "uLens", "uDive", "uDz", "uT", "uSun", "uSway", "uLensMix", "uHasL", "uDark", "uMolA", "uMolB", "uDiveMix"].forEach(n => U[n] = gl.getUniformLocation(P, n));
    ["uD", "uS", "uN", "uM", "uL", "uA", "uB"].forEach((n, i) => gl.uniform1i(U[n], i));
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); failed = true; });
    ui();
    document.body.append(cv, ov, sunEl, lab, dv, spc);
    return true;
  }
  function blank(){ const c = document.createElement("canvas"); c.width = c.height = 2; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, 2, 2); return c; }
  function preload(){
    if (loading || !build() || failed) return; loading = true;
    mob = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    const sfx = mob ? "_m" : "";
    const b0 = blank(); ["d", "s", "n", "m", "l", "a", "b"].forEach(k => T[k] = mkTex(b0, false));
    Promise.all([load(BASE + "master" + sfx + ".webp"), load(BASE + "maps.webp")]).then(([d, m]) => { T.d = mkTex(d, false); T.s = T.d; T.n = T.d; T.m = mkTex(m, false); loaded = 1; if (riseWait){ riseWait = false; A = 1; dark = 1; darkAim = 1; }
      return Promise.all([load(BASE + "sunset" + sfx + ".webp"), load(BASE + "night" + sfx + ".webp")]); })
      .then(([s, n]) => { T.s = mkTex(s, false); T.n = mkTex(n, false); loaded = 2; sunEl.classList.add("ok"); })
      .catch(e => console.warn("[bsc] load", e));
  }
  function lensTex(name){
    if (L[name]) return L[name].t;
    L[name] = { t:null }; load(BASE + name + ".webp").then(im => { L[name].t = mkTex(im, true); }).catch(() => {});
    return null;
  }
  // ---- интерфейс поверх полотна ----
  function ui(){
    ov = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ov.setAttribute("class", "bsc-ov"); ov.setAttribute("viewBox", "0 0 1000 " + Math.round(1000*AR));
    const Y = v => (v*1000*AR).toFixed(1), X = u => (u*1000).toFixed(1);
    let s = `<g class="bsc-tol">`;
    TOL.forEach((b, i) => { s += `<path d="M${b.p.map(q => X(q[0]) + " " + Y(q[1])).join(" L")}" pathLength="1" style="--i:${i}"/>`; if (b.l) s += `<text x="${X(b.at[0])}" y="${Y(b.at[1])}" text-anchor="${b.a}" style="--i:${i}">${b.l}</text>`; });
    s += `<circle class="bsc-tol-h" cx="${X(.56)}" cy="${Y(.035)}" r="6"/><text class="bsc-tol-hl" x="${X(.548)}" y="${Y(.031)}" text-anchor="end">Человек · 300 тыс. лет</text></g>`;
    HOT.forEach(h => { s += `<circle class="bsc-hs" data-h="${h.id}" cx="${X(h.u)}" cy="${Y(h.v)}" r="${(h.r*1000*.45).toFixed(1)}"/>`; });
    s += `<text class="bsc-down" x="${X(.53)}" y="${Y(.93)}" text-anchor="middle">↓ вниз в прошлое</text>`;
    // обитатели: SVG-картинки поверх полотна, движутся вместе с картиной; ночью темнеют вместе с ней
    const AD = typeof BIO_ART !== "undefined" ? BIO_ART : {};
    s += `<g class="bsc-sp">` + BEINGS.filter(b => AD[b.k]).map(b => { const ar = b.k === "harpy" ? 1.094 : b.k === "squir" ? .631 : b.k === "beetl" ? .584 : .25, w = b.w*1000, h = w*ar;
      b.ar = ar; return `<g class="bsc-b" data-b="${b.k}"><image class="bsc-bi bsc-${b.an}" href="${AD[b.k].img}" x="${(b.u*1000 - w/2).toFixed(1)}" y="${(b.v*1000*AR - h/2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></g>`; }).join("") + `</g>`;
    ov.innerHTML = s;
    sunEl = document.createElement("div"); sunEl.className = "bsc-sun";
    sunEl.innerHTML = `<span class="mono">☀ время суток</span><input type="range" min="0" max="100" value="0" aria-label="Время суток: день, закат, ночь"><span class="mono bsc-sun-l"><i>день</i><i>закат</i><i>ночь</i></span>`;
    const rg = sunEl.querySelector("input");
    rg.addEventListener("input", () => { sunAim = rg.value/100; co2(); });
    sunEl.querySelectorAll("i").forEach((el, k) => el.onclick = () => { rg.value = k*50; sunAim = k*.5; co2(); });
    lab = document.createElement("div"); lab.className = "bsc-lab"; lab.setAttribute("aria-hidden", "true");
    spc = document.createElement("div"); spc.className = "bsc-dive bsc-spc"; spc.setAttribute("role", "dialog"); spc.setAttribute("aria-label", "Обитатель сейбы");
    spc.innerHTML = `<div class="bsc-dv-h"><span class="mono bsc-dv-s"></span><b class="bsc-dv-t"></b><i class="bsc-sp-l"></i></div><p class="bsc-dv-x bsc-sp-a"></p><p class="bsc-dv-x bsc-sp-b"></p><div class="bsc-dv-b"><button data-a="bio" data-hover>Портрет в Биосфере →</button><button data-a="x" data-hover>✕ закрыть</button></div>`;
    spc.querySelectorAll("button").forEach(bt => bt.onclick = e => { e.stopPropagation(); const k = spB && spB.k; closeSp(); if (bt.dataset.a === "bio" && k && typeof RT !== "undefined") RT.go({ t:"bio", sp:k }); });
    dv = document.createElement("div"); dv.className = "bsc-dive"; dv.setAttribute("role", "dialog"); dv.setAttribute("aria-label", "Нырок сквозь масштабы");
    dv.innerHTML = `<div class="bsc-dv-h"><span class="mono bsc-dv-s"></span><b class="bsc-dv-t"></b></div><p class="bsc-dv-x"></p><div class="bsc-dv-b"><button data-a="up" data-hover>↑ крупнее</button><button data-a="dn" data-hover>глубже ↓</button><button data-a="mol" data-hover>Mg → Fe: гем крови</button><button data-a="mech" data-hover>⚙ опыт</button><button data-a="x" data-hover>✕ закрыть</button></div>`;
    dv.querySelectorAll("button").forEach(bt => bt.onclick = e => { e.stopPropagation(); const a = bt.dataset.a; if (a === "up") step(-1); else if (a === "dn") step(1); else if (a === "x") closeDive(); else if (a === "mol") morph(); else if (a === "mech"){ const it = dive.h.chain[dive.i]; if (it.m){ closeDive(); bscMech(it.m); } } });
    cv.addEventListener("pointermove", e => { const t = performance.now(); spd = Math.min(1, spd + Math.hypot(e.clientX - px, e.clientY - py)/180); px = e.clientX; py = e.clientY; over = true; lastMove = t; });
    cv.addEventListener("pointerleave", () => { over = false; });
    cv.addEventListener("pointerdown", e => { px = e.clientX; py = e.clientY; over = e.pointerType !== "touch"; });
    cv.addEventListener("click", e => { if (dive){ if (!dive.closing && dive.t >= 1) step(1); return; } px = e.clientX; py = e.clientY;
      if (!tree) return; const tch = e.pointerType === "touch" || mob, b = beingAt(px, py, tch ? 22 : 4); if (b){ openSp(b); return; } if (spB){ closeSp(); return; }
      const h = hitAt(px, py, tch ? 46 : 0); if (h) act(h, true); });
    addEventListener("wheel", e => { if (!dive || dive.closing) return; e.preventDefault(); e.stopImmediatePropagation(); const t = performance.now(); if (t - (dive.wl || 0) < 650) return; dive.wl = t; step(e.deltaY > 0 ? 1 : -1); }, { capture:true, passive:false });
    addEventListener("keydown", e => { if (dive && e.key === "Escape"){ e.stopImmediatePropagation(); closeDive(); } else if (spB && e.key === "Escape"){ e.stopImmediatePropagation(); closeSp(); } }, true);
  }
  function co2(){
    const el = document.getElementById("bscCO2"); if (!el) return;
    const s = sunAim, ph = Math.max(0, 1 - s*1.6), rs = .32;
    const tx = s < .25 ? "День: фотосинтез сильнее дыхания — лес поглощает CO₂ и выдыхает кислород ●" : s < .75 ? "Закат: света меньше, фотосинтез затихает — вдох и выдох леса почти уравновешены ●" : "Ночь: фотосинтеза нет, лес только дышит — отдаёт CO₂ и забирает кислород ●";
    el.querySelector(".bsc-co2-t").textContent = tx;
    el.querySelector(".bsc-co2-p").style.width = (ph*100).toFixed(0) + "%";
    el.querySelector(".bsc-co2-r").style.width = (rs*100).toFixed(0) + "%";
  }
  // обитатель под курсором: прямоугольник рисунка на экране (+ запас)
  function beingAt(x, y, extra){
    if (!ov || A < .5) return null; let best = null, bd = 1e9;
    for (const b of BEINGS){ if (!b.ar) continue;
      const cx = rect[0] + b.u*rect[2], cy = rect[1] + b.v*rect[3], w = b.w*rect[2]/2 + extra, h = b.w*rect[2]*b.ar/2 + extra;
      if (cy < free[1] || cy > free[1] + free[3] || cx < free[0]) continue;
      if (Math.abs(x - cx) < w && Math.abs(y - cy) < h){ const d = Math.hypot(x - cx, y - cy); if (d < bd){ bd = d; best = b; } } }
    return best;
  }
  function openSp(b){
    const S = typeof BIO_SP !== "undefined" ? BIO_SP[b.k] : null; if (!S) return;
    spB = b; lab.classList.remove("on");
    spc.querySelector(".bsc-dv-s").textContent = b.z + " · " + S.lenT; spc.querySelector(".bsc-dv-t").textContent = S.ru; spc.querySelector(".bsc-sp-l").textContent = S.lat;
    spc.querySelector(".bsc-sp-a").textContent = S.inv; spc.querySelector(".bsc-sp-b").textContent = S.wow;
    spc.classList.add("on"); if (typeof jrMark === "function") jrMark("bio", "sp:" + b.k, S.ru);
  }
  function closeSp(){ spB = null; if (spc) spc.classList.remove("on"); }
  function hitAt(x, y, extra){
    let best = null, bd = 1e9;
    for (const h of HOT){ if (h.lv > lv + .6 || h.lv < lv - 1.6) continue;
      const sx = rect[0] + h.u*rect[2], sy = rect[1] + h.v*rect[3], r = h.r*rect[2] + (extra || 0), d = Math.hypot(x - sx, y - sy);
      if (d < r && d < bd){ bd = d; best = h; } }
    return best;
  }
  function act(h){
    if (h.act === "strata"){ goStrata(); return; }
    openDive(h, 0);
  }
  // ---- нырок ----
  function openDive(h, i){
    const it = h.chain[i];
    h.chain.forEach(c => { lensTex(c.img); if (c.alt) lensTex(c.alt.img); });
    const cx = over ? px : free[0] + free[2]/2, cy = over ? py : free[1] + free[3]/2;
    dive = { h, i, prev:i, t:1, o:0, oa:1, cx, cy, molB:false, mt:0, closing:false, dir:0 };
    lab.classList.remove("on"); fill(); dv.classList.add("on"); document.body.classList.add("bsc-diving");
  }
  function closeDive(){ if (!dive) return; dive.closing = true; dive.oa = 0; dv.classList.remove("on"); document.body.classList.remove("bsc-diving"); }
  function step(k){
    if (!dive || dive.closing) return;
    const n = dive.h.chain.length, j = dive.i + k;
    if (j < 0 || j >= n){ if (j < 0) closeDive(); return; }
    dive.prev = dive.i; dive.i = j; dive.t = 0; dive.dir = k; dive.molB = false; dive.mt = 0; fill();
  }
  function morph(){ if (!dive) return; dive.molB = !dive.molB; fill(); }
  function fill(){
    const it = dive.h.chain[dive.i], c = dive.molB && it.alt ? it.alt : it, n = dive.h.chain.length;
    dv.querySelector(".bsc-dv-s").textContent = `${dive.i + 1} / ${n} · ${c.s}`;
    dv.querySelector(".bsc-dv-t").textContent = c.t; dv.querySelector(".bsc-dv-x").textContent = c.tx;
    dv.querySelector('[data-a="up"]').disabled = false;
    dv.querySelector('[data-a="dn"]').style.display = dive.i < n - 1 ? "" : "none";
    const me = dv.querySelector('[data-a="mech"]'), mm = it.m ? it.m.split(":") : null, MM = mm ? (mm[0] === "basics" ? BIO_BASICS : BIO_MECH).find(x => x.id === mm[1]) : null;
    me.style.display = MM ? "" : "none"; if (MM) me.textContent = "⚙ опыт: " + MM.nm.toLowerCase();
    const mb = dv.querySelector('[data-a="mol"]'); mb.style.display = it.alt ? "" : "none"; mb.textContent = dive.molB ? "Fe → Mg: снова хлорофилл" : "Mg → Fe: гем крови";
    dv.querySelector('[data-a="up"]').textContent = dive.i > 0 ? "↑ крупнее" : "↑ к дереву";
  }
  function goStrata(){
    if (holdBlack) return;
    if (A < .2) dark = 1; darkAim = 1; holdBlack = performance.now() + 2600;
    setTimeout(() => { if (cb.toStrata) cb.toStrata(); }, 1150);
  }
  // снимок под микроскопом: открывается прямо из объёмного слоя, без картины дерева под ним
  function peek(id, i){ const h = HOT.find(x => x.id === id); preload(); if (failed || !h) return; pk = base < .5; if (pk) over = false; openDive(h, i || 0); }
  function goHuman(){
    const h = HOT[0]; peek(h.id, h.chain.length - 1);
    setTimeout(() => { if (dive && dive.h === h){ dive.molB = true; fill(); } }, 900);
    setTimeout(() => { closeDive(); if (cb.toHuman) cb.toHuman(); }, 4200);
  }
  function setTol(on){ tolOn = on; if (on && !NEDRA.S.tree && humanOpen && earthBranch === "bio") NEDRA.S.tree = 1; if (ov) ov.classList.toggle("tol", on); document.querySelectorAll("[data-bsctree]").forEach(b => { b.setAttribute("aria-pressed", String(on)); b.querySelector("b").textContent = on ? "Скрыть Древо жизни" : "Показать Древо жизни на кроне"; }); }
  // ---- кадр ----
  function vcAt(d, hf, hi){
    const top = .5*hf/hi, bot = 1 - .5*hf/hi, K = [[7, top], [8, .45], [8.4, .676]];
    if (d <= 7) return top; if (d >= 8.4) return .676;
    for (let i = 0; i < 2; i++){ const [a, va] = K[i], [b, vb] = K[i + 1]; if (d <= b){ const t = sm(0, 1, (d - a)/(b - a)); return Math.min(bot, Math.max(top, va + (vb - va)*t)); } }
    return bot;
  }
  function update(o){
    const now = performance.now();
    if (!o.on || o.d < 6.5 || o.d > 8.5) NEDRA.S.tree = 0; tree = !!NEDRA.S.tree;
    // v232: сейба видна между мирами — на входе, по пути к стволу и к подстилке; остановиться на ней можно кнопкой «Увидеть всё дерево»
    const D = o.d, w0 = sm(6.3, 6.56, D)*(1 - sm(6.72, 6.90, D)), w1 = sm(7.14, 7.30, D)*(1 - sm(7.70, 7.87, D)), w2 = sm(8.13, 8.28, D)*(1 - sm(8.42, 8.66, D));
    base = tree ? sm(6.3, 6.6, D)*(1 - sm(8.42, 8.66, D)) : Math.max(w0, w1, w2); aim = o.on ? dive && !dive.closing ? 1 : base : 0; if (dive && !dive.closing) darkAim = 0;
    const lf = [.70, .105], br = [.555, .415]; let zt = [.46, .676]; if (tree) zq = sm(8.04, 8.66, D); else if (D < 7){ zq = sm(6.6, 6.92, D); zt = lf; } else if (D < 7.5){ zq = 1 - sm(7.08, 7.44, D); zt = lf; } else if (D < 8){ zq = sm(7.52, 7.90, D); zt = br; } else if (D < 8.3){ zq = 1 - sm(8.06, 8.30, D); zt = br; } else zq = sm(8.30, 8.66, D); if (pk) zq = 0;
    if (!tree && D > 6.6 && D < 8.4 && NEDRA.S.a < .5 && o.on && !(dive && !dive.closing)){ aim = 1; if (D > 6.9 && D < 7.14 || D > 7.87 && D < 8.13) zq = 0; }      // мир ещё грузится — подождать можно, глядя на дерево
    { const s = NEDRA.S.uv ? 1 : 0; if (!tree && s !== sunN){ sunN = s; sunAim = s; sunEl && (sunEl.querySelector("input").value = s*100); co2(); } }
    if (!o.on && !holdBlack && A < .002 && !dive){ if (cv && cv.style.display !== "none"){ cv.style.display = "none"; ov.style.display = "none"; sunEl.classList.remove("on"); lab.classList.remove("on"); } A = 0; return; }
    if (o.on && o.d > 5.4) preload();
    if (!built || failed) return;
    if (holdBlack && now > holdBlack){ holdBlack = 0; darkAim = 0; dark = 0; A = 0; vcS = -1; }
    const dt = Math.min(.05, o.dt || .016);
    A += ((holdBlack ? 1 : aim) - A)*Math.min(1, dt*(aim > A ? 3.2 : 5));
    if (!loaded) A = Math.min(A, .001);
    if (cv.style.display !== "block"){ cv.style.display = "block"; ov.style.display = "block"; }
    cv.style.opacity = A.toFixed(3); cv.classList.toggle("th", !tree && !dive); ov.style.opacity = (A*(dive ? 0 : 1)*(tree ? 1 - sm(.0, .12, zq) : 0)).toFixed(3); ov.style.visibility = !tree || zq > .12 || pk ? "hidden" : ""; if (A < .01 && !holdBlack && darkAim){ darkAim = 0; dark = 0; }
    sunEl.classList.toggle("on", tree && A > .6 && loaded > 1 && !dive && o.d > 6.8 && o.d < 8.3);
    W = innerWidth; H = innerHeight; mob = o.portrait || W <= 760;
    DPR = Math.min(1.5, devicePixelRatio || 1);
    const cw = Math.round(W*DPR), ch = Math.round(H*DPR); if (cv.width !== cw || cv.height !== ch){ cv.width = cw; cv.height = ch; }
    lv = Math.max(0, Math.min(3, o.d - 7));
    // место для картины: справа от панели (ПК) или над ней (телефон)
    let x0, Wi, xc, yc, hf;
    if (!mob){ const pw = Math.min(640, W*.5); free = [pw, 0, W - pw, H]; xc = pw + (W - pw)/2; Wi = Math.max((W - pw)*1.3, (xc - .55*pw)/.515); yc = H/2; hf = H; }
    else { const y1 = SHEET.on ? Math.min(SHEET.y, H*.72) : H*.42; free = [0, 0, W, y1]; xc = W/2; Wi = Math.max(W*1.12, y1*1.0); yc = y1/2; hf = y1; }
    const vb = vcAt(o.d, hf, Wi*AR), cu = .515 + (zt[0] - .515)*zq; Wi *= Math.exp(2.1*zq*zq);
    const Hi = Wi*AR, vc = vb + (zt[1] - vb)*zq;
    vcS = vcS < 0 ? vc : vcS + (vc - vcS)*Math.min(1, dt*6);
    const pxn = o.mx/W - .5, pyn = o.my/H - .5;
    x0 = xc - cu*Wi - (mob ? 0 : pxn*18); const y0 = yc - vcS*Hi - (mob ? 0 : pyn*10);
    rect = [x0, y0, Wi, Hi];
    if (tree && zq <= .12){ ov.style.width = Wi + "px"; ov.style.height = Hi + "px"; ov.style.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`; } ov.style.setProperty("--px", (1000/Wi).toFixed(4));
    tolA += ((tolOn && !dive ? 1 : 0) - tolA)*Math.min(1, dt*3);
    sun += (sunAim - sun)*Math.min(1, dt*2.2);
    spd *= Math.exp(-dt*1.6); sway = .35 + spd*1.8;
    dark += (darkAim - dark)*Math.min(1, dt*2.6);
    // лупа
    // над обитателем лупа гаснет: рисунок поверх картины, увеличивать под ним нечего
    hb = tree && over && !mob && !dive && A > .5 && px > free[0] && now - lastMove < 6000 ? beingAt(px, py, 4) : null;
    const lensOn = tree && over && !mob && !dive && !hb && A > .5 && px > free[0] && now - lastMove < 6000;
    lensA += ((lensOn ? 1 : 0) - lensA)*Math.min(1, dt*8);
    document.body.classList.toggle("bsc-lens", lensA > .3);
    const h = lensOn && !hb ? hitAt(px, py, 30) : null;
    if (h !== hot){ hot = h; if (h && h.chain) h.chain.forEach(c => { lensTex(c.img); if (c.alt) lensTex(c.alt.img); }); }
    const img0 = hot && hot.chain ? hot.chain[0].img : null;
    if (img0){ lensImg = img0; lensTex(img0); }
    hotMix += (((img0 && L[img0] && L[img0].t) ? 1 : 0) - hotMix)*Math.min(1, dt*6);
    if (lensA > .02 || hb){
      const tl = hb ? BIO_SP[hb.k].ru + " · клик — знакомство" : hot ? (hot.act ? hot.t + " · клик" : hot.chain[0].t + (hot.chain.length > 1 ? " · клик — глубже" : " · клик — ближе")) : "";
      if (lab.textContent !== tl) lab.textContent = tl;
      lab.classList.toggle("on", !!tl && (lensA > .5 || !!hb) && !spB);
      lab.style.transform = `translate(${px.toFixed(0)}px,${(py + (hb ? 26 : 104)).toFixed(0)}px)`;
    } else lab.classList.remove("on");
    if (!ov._hs) ov._hs = [...ov.querySelectorAll(".bsc-hs")].map(c => [c, HOT.find(h => h.id === c.dataset.h)]);
    ov._hs.forEach(([c, h]) => { const sy = rect[1] + h.v*rect[3], sx = rect[0] + h.u*rect[2], vis = sy > free[1] + 20 && sy < free[1] + free[3] - 20 && sx > free[0] + 10 && Math.abs(h.lv - lv) < 1.3 && !tolA && tree;
      c.classList.toggle("hot", !!hot && h === hot); c.classList.toggle("off", !vis); });
    ov.style.setProperty("--tol", tolA.toFixed(3));
    // обитатели: подсветка под курсором, ночью темнеют вместе с картиной; карточка закрывается при уходе со слоя
    if (!ov._bs) ov._bs = [...ov.querySelectorAll(".bsc-b")].map(g => [g, BEINGS.find(b => b.k === g.dataset.b)]);
    ov._bs.forEach(([g, b]) => g.classList.toggle("hot", b === hb || b === spB));
    ov.style.setProperty("--lum", (1 - .25*Math.min(1, sun*2) - .42*Math.max(0, sun*2 - 1)).toFixed(3));
    ov.style.setProperty("--spo", (1 - dark).toFixed(3));
    if (spB && (A < .5 || dive || Math.abs(spB.lv - lv) > 1.4)) closeSp();
    // нырок
    let dz = [1, 1], dmix = 0, dA = null, dB = null, molA = 0, molB = 0, dr = 0, dcx = 0, dcy = 0, dsz = 1;
    if (dive){
      if (pk) dive.o = 1; else dive.o += (dive.oa - dive.o)*Math.min(1, dt*(dive.oa ? 3.4 : 4.5));
      if (dive.closing && (pk ? A < .02 : dive.o < .01)){ dive = null; pk = false; }
      else {
        dive.t = Math.min(1, dive.t + dt/1.15);
        const it = dive.h.chain[dive.i], pv = dive.h.chain[dive.prev];
        dcx = free[0] + free[2]/2; dcy = free[1] + free[3]/2;
        const big = pk ? Math.hypot(W, H)*1.1 : Math.hypot(free[2], free[3])*.56, e = sm(0, 1, dive.o);
        const cx = dive.cx + (dcx - dive.cx)*e, cy = dive.cy + (dcy - dive.cy)*e; dcx = cx; dcy = cy;
        const r0 = dive.closing ? 0 : 90; dr = r0 + (big - r0)*e; dsz = Math.max(free[2], free[3])*.92;
        const q = sm(0, 1, dive.t), z = 5.5;
        const tA = dive.t < 1 && dive.prev !== dive.i ? pv : it;
        dive.mt += ((dive.molB ? 1 : 0) - dive.mt)*Math.min(1, dt*1.8);
        if (dive.t < 1 && dive.prev !== dive.i){
          const fwd = dive.dir > 0;
          dA = L[pv.img] && L[pv.img].t; dB = L[it.img] && L[it.img].t; molA = pv.mol ? 1 : 0; molB = it.mol ? 1 : 0;
          dz = fwd ? [1 + (z - 1)*q*q, 1/z + (1 - 1/z)*q] : [1 - (1 - 1/z)*q, z - (z - 1)*Math.sqrt(q)];
          dmix = sm(.25, .85, dive.t);
        } else {
          const alt = it.alt; dA = L[it.img] && L[it.img].t; molA = it.mol ? 1 : 0;
          if (alt){ dB = L[alt.img] && L[alt.img].t; molB = 1; dmix = dive.mt; dz = [1 + .15*dive.mt, 1.15 - .15*dive.mt]; }
          else { dB = dA; molB = molA; dmix = 0; dz = [1 + .03*Math.sin(now/2600), 1]; }
        }
        dz[0] *= 1 + .02*(1 - e);
      }
    }
    // отрисовка
    gl.viewport(0, 0, cw, ch);
    const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t || T.l); };
    bind(0, T.d); bind(1, T.s); bind(2, T.n); bind(3, T.m);
    const lt = lensImg && L[lensImg] && L[lensImg].t;
    bind(4, lt); bind(5, dA || T.l); bind(6, dB || dA || T.l);
    const k = DPR;
    gl.uniform2f(U.uRes, cw, ch); gl.uniform2f(U.uPar, mob ? 0 : pxn*2, mob ? 0 : pyn*2);
    gl.uniform4f(U.uRect, rect[0]*k, rect[1]*k, rect[2]*k, rect[3]*k);
    gl.uniform4f(U.uLens, px*k, py*k, lensA > .01 ? 92*k : 0, lensA);
    gl.uniform1f(U.uLensMix, hot ? hotMix : 0); gl.uniform1f(U.uHasL, lt ? 1 : 0);
    gl.uniform4f(U.uDive, dcx*k, dcy*k, dive ? dr*k : 0, dsz*k); gl.uniform4f(U.uDz, dz[0], dz[1], 0, 0);
    gl.uniform1f(U.uDiveMix, dmix); gl.uniform1f(U.uMolA, molA); gl.uniform1f(U.uMolB, molB);
    gl.uniform1f(U.uT, now/1000 % 600); gl.uniform1f(U.uSun, sun); gl.uniform1f(U.uSway, sway); gl.uniform1f(U.uDark, dark);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    update, preload, cb, goStrata, goHuman, peek, setTol, co2,
    get tol(){ return tolOn; },
    covers(){ return A > .995 && !failed; },
    get fromRoots(){ return fromRoots; }, set fromRoots(v){ fromRoots = !!v; },
    // подъём из пластов к корням: из темноты, обратным ходом спуска
    rise(){ fromRoots = false; preload(); if (failed) return false; if (loaded){ A = 1; dark = 1; darkAim = 1; } else riseWait = true; vcS = -1; return true; },
    get active(){ return A > .02; }, get diving(){ return !!dive; },
    dbg: { sun: v => { sunAim = v; }, dive: (id, i) => { const h = HOT.find(x => x.id === id); if (h) peek(id, i || 0); }, step, at: (x, y) => { px = x; py = y; over = true; lastMove = performance.now(); }, st: () => ({ A, loaded, lv, hot: hot && hot.id, dive: dive && { i: dive.i, t: dive.t, o: dive.o }, rect }) }
  };
})();


