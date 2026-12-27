/* ---------- v234: рисовальщик «Изнанки» ----------
   Порядок кадра: мир или чёрная дыра (в свой буфер, только внутри своего шара) → ближние шары → выбранный шар → фон из карты → свечение → плёнка.
   Все программы собираются в фоне; пока чего-то нет, кадр обходится без этого и не замирает. */
function createVisualEngine(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('webgl2');
  const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'), par = gl.getExtension('KHR_parallel_shader_compile'), tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  gl.getExtension('OES_texture_float_linear');
  const { L, nN, R, FAR, crs, nrm } = IZL, TAU2 = Math.PI*2, coarse = matchMedia('(pointer: coarse)').matches;
  let P = {}, queue = [], lost = false, broken = false, X = {}, W = 0, H = 0, lv = coarse ? 2 : 1, ping = 0, prevI = null, baked = 0, qs = [], ms = [], cool = 0, slow = 0, med = 0, shown = '', painted = 0;
  const LV = [1, .86, .72, .6, .5, .42];
  // ---- программы ----
  function prog(vs, fs){ const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); if (vs === VERT) gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); return { p, a, b, st: 0, u: null }; }
  const SRC = { ball: () => [IZG.VB, IZG.FB], quad: () => [IZG.VQ, IZG.FQ], down: () => [IZG.VQ, IZG.DOWN], up: () => [IZG.VQ, IZG.UP], film: () => [IZG.VQ, IZG.FILM], map: () => [IZG.VQ, IZG.MAP()], hole: () => [IZG.VQ, IZG.HOLE()], uni: () => [IZG.VQ, IZG.UNI()], v1: () => [VERT, VOLFS] };
  // снимки объёмных миров: живут в видеопамяти, пока человек в «Изнанке» рядом с ними
  const PN = {}, pano = k => VOL[k] ? PN[k] || (PN[k] = createPano(gl, k)) : null;
  const want = k => P[k] || (P[k] = prog(...(SRC[k] ? SRC[k]() : [VERT, sceneVariant(k)])));
  function ok(k){ const q = want(k); if (q.st) return q.st > 0; if (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)){ if (!lost) console.error('[iznanka] shader ' + k + ' not compiled: ' + (gl.getShaderInfoLog(q.b) || gl.getShaderInfoLog(q.a) || gl.getProgramInfoLog(q.p))); q.st = -1; return false; }
    q.u = {}; for (let i = 0, n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i < n; i++){ const a = gl.getActiveUniform(q.p, i), nm = a.name.replace('[0]', ''); q.u[nm] = [gl.getUniformLocation(q.p, a.name), a.type, a.size]; } q.st = 1; gl.deleteShader(q.a); gl.deleteShader(q.b); return true; }
  const T0 = { tV: 0, tD: 1, tE: 3, tC: 4, tW: 5, tB: 6, tM: 7, tU: 8, uPrev: 0, tPa: 9, tPl: 10, tPz: 11 };
  function use(k, u){ const q = P[k]; gl.useProgram(q.p); for (const n in T0) if (q.u[n]) gl.uniform1i(q.u[n][0], T0[n]); set(q, u); return q; }
  function set(q, u){ for (const n in u){ const l = q.u[n]; if (!l) continue; const v = u[n], t = l[1], a = l[0];
      if (t === gl.FLOAT) l[2] > 1 ? gl.uniform1fv(a, v) : gl.uniform1f(a, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(a, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(a, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(a, v); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(a, false, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(a, false, v); else gl.uniform1i(a, v); } }
  const bind = (n, t, k) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(k || gl.TEXTURE_2D, t); };
  // ---- буферы ----
  function target(w, h, depth, f8){ const t = gl.createTexture(); bind(0, t); const F = hdr && !f8; gl.texImage2D(gl.TEXTURE_2D, 0, F ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (depth){ d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, fb, d, w, h }; }
  const drop = b => { if (!b) return; gl.deleteTexture(b.t); gl.deleteFramebuffer(b.fb); if (b.d) gl.deleteRenderbuffer(b.d); };
  function size(){ const pr = Math.min(devicePixelRatio || 1, 2), cw = Math.max(8, Math.round(innerWidth*pr)), ch = Math.max(8, Math.round(innerHeight*pr)); if (canvas.width !== cw || canvas.height !== ch){ canvas.width = cw; canvas.height = ch; }
    // бюджет пикселей: на 4K-экранах сцена считается чуть мельче, зерно и свет остаются в полном размере
    const k = LV[lv]*Math.min(1, Math.sqrt(4.2e6/(cw*ch))), w = Math.max(64, Math.round(cw*k)), h = Math.max(64, Math.round(ch*k)); if (w === W && h === H && X.main) return; W = w; H = h;
    [X.main, ...(X.w || []), ...(X.bl || [])].forEach(drop); X.main = target(W, H, true); const q = .72; X.w = [0, 1].map(() => target(Math.max(32, Math.round(W*q)), Math.max(32, Math.round(H*q)))); drop(X.wv); X.wv = X.seen = null; X.bl = []; for (let i = 1; i <= 6; i++) X.bl.push(target(Math.max(2, W >> i), Math.max(2, H >> i))); }
  // ---- то, что считается один раз ----
  function geometry(){
    X.vao = gl.createVertexArray(); gl.bindVertexArray(X.vao); const o = []; for (let i = 0; i < 8; i++) o.push(Math.cos((i + .5)*TAU2/8), Math.sin((i + .5)*TAU2/8)); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const a = new Float32Array(L.length*5); L.forEach((p, i) => a.set([p[0], p[1], p[2], R, i + 1], i*5)); X.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, X.ib); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    X.ev = gl.createVertexArray(); X.tv = gl.createVertexArray(); gl.bindVertexArray(X.tv); const t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // R — звёздная пыль, G — мягкий бесшовный шум
    const N = 512, A = new Float32Array(N*N), B = new Float32Array(N*N); let s = 7; const rn = () => (s = (s*16807) % 2147483647)/2147483647;
    for (let i = 0; i < 2600; i++){ const x = rn()*N, y = rn()*N, r = .62 + rn()*.75, q = .22 + Math.pow(rn(), 3)*1.2; for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++){ const dx = Math.floor(x) + j - x, dy = Math.floor(y) + k - y; A[((Math.floor(y) + k + N) % N)*N + (Math.floor(x) + j + N) % N] += q*Math.exp(-(dx*dx + dy*dy)/(r*r)); } }
    for (let c = 0, g = 4, am = .5; c < 6; c++, g *= 2, am *= .55){ const G = Array.from({ length: g*g }, rn); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const u = x/N*g, v = y/N*g, i = u | 0, j = v | 0, f = u - i, h = v - j, p = f*f*(3 - 2*f), q = h*h*(3 - 2*h), e = (m, n) => G[(n % g)*g + m % g]; B[y*N + x] += am*((e(i, j)*(1 - p) + e(i + 1, j)*p)*(1 - q) + (e(i, j + 1)*(1 - p) + e(i + 1, j + 1)*p)*q); } }
    const D = new Uint8Array(N*N*4); for (let i = 0; i < N*N; i++){ D[i*4] = Math.min(255, A[i]*255); D[i*4 + 1] = Math.min(255, Math.max(0, (B[i] - .25)*1.7)*255); D[i*4 + 3] = 255; }
    X.dust = gl.createTexture(); bind(1, X.dust); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const cube = (n, mip) => { const c = gl.createTexture(); bind(3, c, gl.TEXTURE_CUBE_MAP); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, mip ? Math.log2(n) + 1 : 1, gl.RGBA8, n, n); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return c; };
    X.cs = coarse ? 768 : 1024; X.env = cube(256, true); X.far = cube(X.cs, false); baked = 0;
    X.un = coarse ? 384 : 640; X.uni = gl.createTexture(); bind(8, X.uni, gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(X.un)) + 1, gl.RGBA8, X.un, X.un, IZG.NU); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); painted = 0;
  }
  const persp = (fy, as) => { const t = 1/Math.tan(fy/2); return [t/as, 0, 0, 0, 0, t, 0, 0, 0, 0, -1, -1, 0, 0, -.02, 0]; }, mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j*4 + i] += a[k*4 + i]*b[j*4 + k]; return o; };
  const basis = (f, up) => { const x = nrm(crs(f, up)), y = crs(x, f); return { I: new Float32Array([...x, ...y, -f[0], -f[1], -f[2]]), V: [x[0], y[0], -f[0], 0, x[1], y[1], -f[1], 0, x[2], y[2], -f[2], 0, 0, 0, 0, 1] }; };
  function balls(u, a, n){ use('ball', u); gl.bindVertexArray(X.vao); gl.bindBuffer(gl.ARRAY_BUFFER, X.ib); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, a*20); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, a*20 + 16); gl.vertexAttribDivisor(2, 1); gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 8, n); }
  const FACES = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
  const fogU = { uL: [0, 0, -1] };
  // портреты вселенных: по полосе за кадр, пока идёт погружение
  const STRIPS = 5;
  function paint(){ const n = IZG.NU*STRIPS; if (painted >= n) return true; if (!ok('uni') || !milky()) return false; const l = Math.floor(painted/STRIPS), b = painted % STRIPS, N = X.un, y0 = Math.floor(N*b/STRIPS), y1 = Math.floor(N*(b + 1)/STRIPS); if (!X.uf) X.uf = gl.createFramebuffer(); bind(8, null, gl.TEXTURE_2D_ARRAY); gl.bindFramebuffer(gl.FRAMEBUFFER, X.uf); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, X.uni, 0, l);
    gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, N, y1 - y0); bind(7, X.map.t); quad('uni', IZUNI(l)); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(8, X.uni, gl.TEXTURE_2D_ARRAY); painted++; if (painted === n){ gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.deleteFramebuffer(X.uf); X.uf = null; } return painted >= n; }
  // карты неба: по две грани за кадр, чтобы вход не споткнулся. Сначала маленькая — для отражений, потом большая — дальние шары
  function bake(){ if (baked >= 12) return true; if (!paint()) return false; const env = baked < 6, f = baked % 6, n = env ? 256 : X.cs, tex = env ? X.env : X.far; if (!X.bf){ X.bf = gl.createFramebuffer(); X.bd = gl.createRenderbuffer(); } bind(3, null, gl.TEXTURE_CUBE_MAP); bind(4, null, gl.TEXTURE_CUBE_MAP); gl.bindFramebuffer(gl.FRAMEBUFFER, X.bf); if (!f){ gl.bindRenderbuffer(gl.RENDERBUFFER, X.bd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, X.bd); }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, 0); gl.viewport(0, 0, n, n); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); if (!env) bind(3, X.env, gl.TEXTURE_CUBE_MAP);
    const [d, up] = FACES[f]; balls({ ...fogU, uVP: mul(persp(Math.PI/2, 1), basis(d, up).V), uT: 0, uS: 1, uA: [0, 0, -1], uNo: -1, uNr: [0, 0], uFw: [0, 0], uRv: 9, uJ: 0, uPx: 2/n, uLo: env ? 0 : 1, uHm: IZL.home + 1, uPl: 1, uWm: 1, uUr: X.un, uHv: [-9, 0] }, env ? 0 : nN, env ? Math.min(L.length, 5200) : L.length - nN);
    if (baked === 5){ bind(3, X.env, gl.TEXTURE_CUBE_MAP); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); } baked++; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (baked === 12){ gl.deleteFramebuffer(X.bf); gl.deleteRenderbuffer(X.bd); X.bf = null; } return baked >= 12; }
  function milky(){ if (X.map) return true; if (!ok('map')) return false; const w = coarse ? 2048 : 3072; X.map = target(w, w/2); gl.bindTexture(gl.TEXTURE_2D, X.map.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.bindFramebuffer(gl.FRAMEBUFFER, X.map.fb); gl.viewport(0, 0, w, w/2); gl.disable(gl.DEPTH_TEST); quad('map', {}); return true; }
  function quad(k, u, z){ use(k, u); if (P[k].u.uZ) gl.uniform1f(P[k].u.uZ[0], z || 0); gl.bindVertexArray(X.ev); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // ---- качество по времени видеокарты ----
  function ladder(dt){ let t = null; while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)){ const q = qs.shift(); if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT)/1e6); gl.deleteQuery(q); } if (ms.length >= 24) med = [...ms].sort((a, b) => a - b)[12]; if (cool > 0){ cool -= dt; if (ms.length >= 24) ms.length = 0; else if (cool < 1e6) ms.length = 0; return; }
    if (tq){ if (ms.length < 24) return; ms.sort((a, b) => a - b); t = ms[12]; ms.length = 0; if (t > 13.5 && lv < LV.length - 1){ lv++; cool = 1; } else if (lv > (coarse ? 1 : 0) && t*Math.pow(LV[lv - 1]/LV[lv], 2) < 8.5){ lv--; cool = 3; } }
    else { slow = dt > .030 ? slow + 1 : Math.max(0, slow - 1); if (slow > 40 && lv < LV.length - 1){ lv++; slow = 0; cool = 1; } } }

  /* кадр. c: { f — взгляд, up, fov, s, tg — выбранный шар, A — его направление, rv — проявленность решётки, jit, t, hv:[шар, сила], home, fade, ca, bl, flash,
     ct — чем заполнен выбранный шар: null | {k:'hole', fz} | {k:'sky'} | {k:ключ мира, u:{…}}, wk — сколько его видно, wl — сила стенки } */
  function render(c, dt){
    if (lost || broken) return false; if (!ok('ball') | !ok('quad') | !ok('down') | !ok('up') | !ok('film')){ if (['ball', 'quad', 'film'].some(k => P[k] && P[k].st < 0)) broken = true; return false; }
    fogU.uL = c.L; if (baked < 12 && c.go){ bake(); if (baked) bake(); }
    ladder(dt); size(); let q = null; if (tq && qs.length < 4){ q = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, q); }
    const as = W/H, B = basis(c.f, c.up || [0, 1, 0]), ty = Math.tan(c.fov/2), fv = [ty*as, ty], VP = mul(persp(c.fov, as), B.V), px = 2*ty/H, al = Math.asin(R/c.D), ta = Math.tan(al), K = c.s*Math.tan(al/2), Xa = nrm(crs([.03, 1, .02], c.A)), Ya = crs(c.A, Xa), dome = c.s > 1.0005 || !!c.ct;
    // где на экране выбранный шар: всё тяжёлое считается только внутри этой рамки
    const half = 2*Math.atan(K), fx = c.A[0]*B.I[0] + c.A[1]*B.I[1] + c.A[2]*B.I[2], fy = c.A[0]*B.I[3] + c.A[1]*B.I[4] + c.A[2]*B.I[5], fz = -(c.A[0]*B.I[6] + c.A[1]*B.I[7] + c.A[2]*B.I[8]); let box = null;
    if (half < 1.2 && Math.acos(Math.max(-1, Math.min(1, fz))) + half < 1.5){ const cx = fx/fz, cy = fy/fz, r = Math.tan(Math.min(1.5, half + Math.acos(Math.min(1, fz)))) - Math.tan(Math.acos(Math.min(1, fz))) + .01; box = [(cx - r)/fv[0]*.5 + .5, (cy - r)/fv[1]*.5 + .5, 2*r/fv[0]*.5, 2*r/fv[1]*.5]; }
    const scis = (w, h) => { if (!box) return true; const x0 = Math.max(0, Math.floor(box[0]*w) - 2), y0 = Math.max(0, Math.floor(box[1]*h) - 2), x1 = Math.min(w, Math.ceil((box[0] + box[2])*w) + 2), y1 = Math.min(h, Math.ceil((box[1] + box[3])*h) + 2); if (x1 <= x0 || y1 <= y0) return false; gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0); return true; };
    const common = { uT: c.t, uI: B.I, uFv: fv, uA: c.A, uAx: c.A, uX: Xa, uY: Ya, uS: c.s, uTa: ta, uK: K };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); bind(1, X.dust); bind(3, X.env, gl.TEXTURE_CUBE_MAP); bind(4, X.far, gl.TEXTURE_CUBE_MAP); bind(8, X.uni, gl.TEXTURE_2D_ARRAY);
    let wk = 0, live = true;
    if (c.ct){ const k = c.ct.k, vol = pano(k), src = X.w[ping]; live = ok(k) && (k !== 'hole' || milky()) && (!vol || vol.ok); if (vol && live && !X.wv) X.wv = target(W, H); const w = vol && live ? X.wv : X.w[1 - ping]; if (vol && live) ['a', 'l', 'z'].forEach((s, i) => bind(9 + i, vol.t[s])); if (X.map) bind(7, X.map.t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, w.fb); gl.viewport(0, 0, w.w, w.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); if (live && scis(w.w, w.h)){ bind(0, src.t);
        if (k === 'hole'){ quad('hole', { ...common, uWd: [4.9, 6.4], ...c.ct.u, uSt: lv < 2 ? 110 : lv < 4 ? 90 : 74 }); } else { use(k, { ...common, uPI: prevI || B.I, uRes: [w.w, w.h], uTime: c.t, uPxS: 1, ...c.ct.u }); gl.bindVertexArray(X.tv); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
      gl.disable(gl.SCISSOR_TEST); if (w !== X.wv) ping = 1 - ping; X.seen = w.t; if (live){ wk = c.wk; shown = k; } }
    bind(5, X.seen || X.w[ping].t); prevI = B.I;
    gl.bindFramebuffer(gl.FRAMEBUFFER, X.main.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    const sL = c.sL || c.s, bu = { ...fogU, uT: c.t, uS: sL, uFw: c.fw || [0, 0], uA: c.A, uRv: c.rv, uJ: c.jit, uNr: [c.D, c.nr || 0], uPx: px, uLo: baked > 5 ? 1 : 0, uHm: c.home + 1, uPl: 1, uWm: c.wm || 0, uUr: X.un, uHv: c.hv }; if (c.rv > .001) balls({ ...bu, uVP: VP, uNo: dome ? c.tg + 1 : -1 }, 0, nN);
    gl.depthFunc(gl.LEQUAL); if (dome && scis(W, H)){ quad('quad', { ...bu, ...common, uSd: c.tg + 1, uDm: 1, uWk: wk, uWl: c.wl, uSf: c.ct && c.ct.k !== 'hole' ? 1 : 0 }, c.D/(FAR + 2)*2 - 1); gl.disable(gl.SCISSOR_TEST); }
    const wb = c.ct && c.ct.k === 'hole' && wk > 0 ? c.wb : 0; if (c.rv > .3 || wb > 0) quad('quad', { ...bu, ...common, uS: sL, uDm: 0, uWb: wb }, .99999);
    // свечение
    gl.disable(gl.DEPTH_TEST); let s = X.main; X.bl.forEach((b, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); bind(0, s.t); quad('down', { uP: [.75/s.w, .75/s.h], uTh: i ? 0 : .30 }); s = b; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = X.bl.length - 2; i >= 0; i--){ const b = X.bl[i], f = X.bl[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); bind(0, f.t); quad('up', { uP: [1.1/f.w, 1.1/f.h], uG: .82 }); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); bind(0, X.main.t); bind(6, X.bl[0].t); quad('film', { uRs: [canvas.width, canvas.height], uT: c.t, uFd: c.fade, uCa: c.ca, uBl: c.bl, uFlash: c.flash, uLn: c.ln || 0 });
    if (q){ gl.endQuery(tq.TIME_ELAPSED_EXT); qs.push(q); } pump(); return true; }
  function pump(){ for (const k in PN) PN[k].pump(); if (!par || !queue.length) return; for (const k in P) if (!P[k].st){ ok(k); return; } want(queue.shift()); }
  function boot(){ P = {}; for (const k in PN){ PN[k].drop(); delete PN[k]; } X = {}; W = H = 0; broken = false; qs = []; ms = []; prevI = null; ['ball', 'quad', 'down', 'up', 'film'].forEach(want); geometry(); size(); }
  boot();
  // контекст потерян (сон ноутбука, сброс драйвера): браузер обычно возвращает его сам, тогда всё собирается заново
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; console.warn('[iznanka] webgl context lost'); }); canvas.addEventListener('webglcontextrestored', () => { lost = false; boot(); });
  const onSize = () => { if (!lost) size(); }; addEventListener('resize', onSize);
  return { render, prefetch: k => { if (k && !lost){ want(k); pano(k); } }, ready: k => !lost && ok(k) && (!VOL[k] || pano(k).ok), pano: k => PN[k], free(){ for (const k in PN){ PN[k].drop(); delete PN[k]; } }, warm: list => { queue = list.filter(k => !P[k]); }, get shown(){ return shown; }, get full(){ return baked >= 12; }, reset(){ if (lost) return; shown = ''; X.seen = null; (X.w || []).forEach(b => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); prevI = null; },
    dispose(){ removeEventListener('resize', onSize); }, get lost(){ return lost; }, get broken(){ return broken; }, set lv(v){ lv = v; cool = 1e9; size(); }, get lv(){ return lv; }, get ms(){ return med; }, gl };
}
