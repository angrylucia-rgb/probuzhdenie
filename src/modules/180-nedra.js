/* ---------- v228: «Погружение к ядру» — движок слоёв ----------
   Место рассчитано заранее в Blender (tools/nedra): лучи, преломление, дымка. Сюда приходят опорные кадры вдоль пути камеры:
   жар недр и свет фонаря — отдельными картинками (e = √(x/(1+x))), и точная глубина. Сетка раздвигает кадр по глубине обратно в
   пространство, поэтому камера правда летит, а свет остаётся живым: фонарь водят и гасят, жар дышит. Физики и лучей в кадре нет. */
const NEDRA = (() => {
  // путь: место s → камера (Blender: x — вправо, y — вверх, смотрим вниз по −z); из tools/nedra/path.json
  const SC = { 10:{ id:"nd-mantle", near:.4, far:90, keys:NEDRA_META.mantle.keys, pose:NEDRA_META.mantle.pose, s0:-2, s1:3, film:"nd-mantle",
    glow:[.0, -.137], heat:.76, lamp:1 } };
  const SET = { w:{ p:"", tx:1.0588, ty:.59558, cx:-.2541, cy:0 }, p:{ p:"p", tx:.42, ty:.74667, cx:.03, cy:-.40 } };
  const S = { a:0, lamp:1, film:0, filmT:0, on:false, L:0 }; let st = null;
  const DEC = `vec3 dc(vec3 e){ vec3 q = min(e*e, vec3(0.9985)); return q/(1.0 - q); }`;
  const VS = `attribute vec2 aU; uniform sampler2D tD; uniform mat3 uR; uniform vec3 uC; uniform vec4 uF; uniform vec2 uZ; varying vec2 vU; varying float vL; varying vec3 vP;
    void main(){ vec4 t = texture2D(tD, aU); float d = (floor(t.r*255.0 + 0.5)*4.0 + floor(t.g*3.0 + 0.5))/1023.0; vL = uZ.x + (uZ.y - uZ.x)*d; vU = aU;
      vec3 r = normalize(vec3(uF.z + (aU.x*2.0 - 1.0)*uF.x, uF.w + (aU.y*2.0 - 1.0)*uF.y, -1.0)); vP = uC + uR*r*exp(vL); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); }`;
  const FS = `uniform sampler2D tH, tL; uniform float uT, uHk, uLk, uW; uniform vec2 uPtr, uRes; varying vec2 vU; varying float vL; varying vec3 vP; ${DEC}
    void main(){ float w = uW;
      if (w < 1.0){ float g = length(vec2(dFdx(vL), dFdy(vL)))/max(1.0e-6, max(length(vec2(dFdx(vU.x), dFdy(vU.x))), length(vec2(dFdx(vU.y), dFdy(vU.y))))); w *= 1.0 - smoothstep(26.0, 60.0, g); vec2 e = min(vU, 1.0 - vU); w *= smoothstep(0.0, 0.05, min(e.x, e.y)); if (w < 0.004) discard; }
      float d = exp(vL); vec3 h = dc(texture2D(tH, vU).rgb), l = dc(texture2D(tL, vU).rgb);
      // жар дышит: медленная волна идёт из глубины к зрителю
      float b = 1.0 + 0.20*sin(uT*0.55 + d*0.33) + 0.08*sin(uT*0.91 + vP.x*0.5 + vP.y*0.4);
      vec2 q = (gl_FragCoord.xy/uRes - uPtr)*vec2(uRes.x/uRes.y, 1.0); float sp = exp(-dot(q, q)*7.0);
      gl_FragColor = vec4(h*uHk*b + l*uLk*(0.42 + 1.35*sp)*(0.55 + 0.45*smoothstep(1.5, 4.0, d)), w); }`;
  // искры и пыль: летят из глубины мимо камеры, прячутся за кристаллами
  const PV = `attribute vec4 aS; uniform float uT, uPx; uniform vec3 uEye, uAx; varying float vA, vK; void main(){ float sp = 0.35 + aS.w*0.55, z = mod(aS.z*46.0 + uT*sp, 46.0); vec3 p = uEye + uAx*(44.0 - z); float an = aS.x*6.2832 + uT*0.07*(aS.w - 0.5), r = mix(0.5, 3.6, sqrt(aS.y)); p.xy += vec2(cos(an), sin(an))*r + 0.25*vec2(sin(uT*0.4 + aS.x*40.0), cos(uT*0.33 + aS.y*50.0));
      vec4 m = viewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*m; float d = max(0.3, -m.z); gl_PointSize = clamp(uPx*(0.010 + 0.016*aS.w*aS.w)/d, 1.0, uPx*0.012); vA = smoothstep(0.7, 2.2, d)*smoothstep(44.0, 26.0, d)*(0.35 + 0.65*pow(0.5 + 0.5*sin(uT*(0.6 + aS.w) + aS.x*60.0), 2.0)); vK = smoothstep(2.0, 26.0, d); }`;
  const PF = `uniform float uHk, uLk; varying float vA, vK; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.10, 0.11, 0.10)*uLk + vec3(0.30, 0.09, 0.02)*uHk, vec3(3.2, 1.15, 0.28)*uHk, vK)*vA*(1.0 - r)*(1.0 - r), 1.0); }`;
  // проявка: AgX, марево у самого жара, виньетка; поверх — запись «ускоренного времени»
  const SF = `uniform sampler2D tS, tV; uniform float uA, uT, uV, uAs, uBl; uniform vec2 uG; uniform vec4 uVm; varying vec2 vUv; float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    vec3 agx(vec3 v){ v = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104)*v; v = clamp((log2(max(v, vec3(1.0e-10))) + 12.47393)/16.5, 0.0, 1.0); vec3 a = v*v, b = a*a;
      v = 15.5*b*a - 40.14*b*v + 31.96*b - 6.868*a*v + 0.4298*a + 0.1191*v - 0.00232; v = pow(max(v, vec3(0.0)), vec3(1.25)); float l = dot(v, vec3(0.2126, 0.7152, 0.0722)); v = l + (v - l)*1.25;
      return clamp(mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116)*v, 0.0, 1.0); }
    void main(){ vec2 g = (vUv - uG)*vec2(uAs, 1.0); float r = length(g), sh = exp(-r*r*22.0)*0.00045; vec2 u = vUv + sh*vec2(sin(vUv.y*90.0 - uT*2.3) + sin(vUv.y*47.0 + uT*1.7), cos(vUv.x*80.0 + uT*1.9));
      vec3 c = agx(texture2D(tS, u).rgb*(1.0 + uBl)); if (uV > 0.001){ vec3 v = texture2D(tV, uVm.xy + vUv*uVm.zw).rgb; c = mix(c, v, uV); }
      vec2 q = vUv - 0.5; c *= 1.0 - 0.42*smoothstep(0.30, 0.80, length(q*vec2(1.0, 0.86))); c += (h21(gl_FragCoord.xy*0.31 + fract(uT)) - 0.5)*0.009; gl_FragColor = vec4(c, uA); }`;

  function make(){
    const LOW = mobile || (navigator.deviceMemory && navigator.deviceMemory < 4), gx = LOW ? 256 : 512, gy = LOW ? 144 : 288;
    const u = { uT:U.time, uHk:{ value:1 }, uLk:{ value:1 }, uPtr:{ value:new THREE.Vector2(.65, .5) }, uRes:{ value:new THREE.Vector2(1, 1) } };
    const grid = (a, b) => { a--; b--; const n = (a + 1)*(b + 1), uv = new Float32Array(n*2), ix = new Uint32Array(a*b*6); let k = 0; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++){ uv[k++] = (i + .5)/(a + 1); uv[k++] = (j + .5)/(b + 1); } k = 0;
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++){ const p = j*(a + 1) + i, q = p + a + 1; ix[k++] = p; ix[k++] = p + 1; ix[k++] = q; ix[k++] = q; ix[k++] = p + 1; ix[k++] = q + 1; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute("aU", new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
    const GW = grid(gx, gy), GP = grid(gy, gx), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 200); cam.matrixAutoUpdate = false;
    const side = () => { const own = { tH:{ value:null }, tL:{ value:null }, tD:{ value:null }, uR:{ value:new THREE.Matrix3() }, uC:{ value:new THREE.Vector3() }, uF:{ value:new THREE.Vector4() }, uZ:{ value:new THREE.Vector2() }, uW:{ value:1 } };
      const mt = o => new THREE.ShaderMaterial(Object.assign({ uniforms:Object.assign({}, u, own), vertexShader:VS, fragmentShader:FS, extensions:{ derivatives:true }, side:THREE.DoubleSide, blending:THREE.NoBlending }, o)); return { own, mt }; };
    const A = side(), B = side(), mA = new THREE.Mesh(GW, A.mt()), mZ = new THREE.Mesh(GW, B.mt({ colorWrite:false })), mB = new THREE.Mesh(GW, B.mt({ transparent:true, blending:THREE.NormalBlending, depthFunc:THREE.LessEqualDepth, depthWrite:false }));
    [mA, mZ, mB].forEach(m => { m.frustumCulled = false; m.matrixAutoUpdate = false; });
    const n = LOW ? 160 : 380, aS = new Float32Array(n*4); for (let i = 0; i < n*4; i++) aS[i] = Math.random(); const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n*3), 3)); pg.setAttribute("aS", new THREE.BufferAttribute(aS, 4)); pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const pu = { uT:U.time, uHk:u.uHk, uLk:u.uLk, uPx:{ value:900 }, uEye:{ value:new THREE.Vector3() }, uAx:{ value:new THREE.Vector3(0, 0, -1) } }, pts_ = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms:pu, vertexShader:PV, fragmentShader:PF, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })); pts_.frustumCulled = false;
    const s1 = new THREE.Scene(), s2 = new THREE.Scene(), s3 = new THREE.Scene(); s1.add(mA); s2.add(mZ, mB); mZ.renderOrder = 0; mB.renderOrder = 1; s3.add(pts_);
    const rt = new THREE.WebGLRenderTarget(8, 8, { type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:true, stencilBuffer:false });
    const uQ = { tS:{ value:rt.texture }, tV:{ value:null }, uA:{ value:0 }, uT:U.time, uV:{ value:0 }, uAs:{ value:1 }, uBl:{ value:0 }, uG:{ value:new THREE.Vector2(.6, .4) }, uVm:{ value:new THREE.Vector4(0, 0, 1, 1) } };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:uQ, transparent:true, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader:SF })); quad.frustumCulled = false; quad.renderOrder = -98; quad.visible = false;
    const J = SHC.job(renderer, [[s1, cam], [s2, cam], [s3, cam]]);
    return { J, u, A, B, mA, mZ, mB, pts:pts_, pu, s1, s2, s3, cam, rt, uQ, quad, GW, GP, LOW, F:null, set:null, sz:0 };
  }
  /* ---- картинки: сперва место остановки, потом — путь ---- */
  const q = { run:0, l:[] }, TEX = {};
  function pump(){ while (q.run < 3 && q.l.length){ const j = q.l.shift(); q.run++; const im = new Image(); im.decoding = "async"; const end = ok => { q.run--; if (ok) j.f(im); else if (++j.n < 3) setTimeout(() => { q.l.push(j); pump(); }, 900*j.n); pump(); }; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => end(1), () => end(1)); im.onerror = () => end(0); im.src = j.u; } }
  function want(F, k, V){ const id = F.id + V + k; if (TEX[id]) return TEX[id]; const o = TEX[id] = { n:0, ok:false }, base = "maps/" + F.id + V;
    for (const [c, nm] of [["d", "tD"], ["h", "tH"], ["l", "tL"]]) q.l.push({ u:base + "-" + c + k + ".webp", n:0, f:im => { const t = new THREE.Texture(im); t.premultiplyAlpha = false; if (c === "d"){ t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } else { t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } t.needsUpdate = true; o[nm] = t; o.ar = im.width/im.height; if (++o.n === 3){ [o.tD, o.tH, o.tL].forEach(x => renderer.initTexture(x)); o.ok = true; } } });
    pump(); return o; }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), up = new THREE.Vector3(), rt_ = new THREE.Vector3(), fw = new THREE.Vector3();
  const mat = (p, m) => m.set(p[4], p[5], p[6], 0, p[7], p[8], p[9], 0, p[10], p[11], p[12], 0, 0, 0, 0, 1);
  const bind = (X, F, i, V, o) => { const p = F.pose[i], w = X.own, C = SET[V || "w"]; w.tH.value = o.tH; w.tL.value = o.tL; w.tD.value = o.tD; w.uC.value.set(p[1], p[2], p[3]); w.uR.value.set(p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11], p[12]); w.uF.value.set(C.tx, C.ty, C.cx, C.cy); w.uZ.value.set(Math.log(F.near), Math.log(F.far)); };
  let ms = 0, mx_ = 0, my_ = 0, lk = 1, vis = 0, still = 0;

  /* ---- запись «ускоренного времени» ---- */
  const V = { el:null, tx:null, ok:false, k:0, set:"" };
  function film(on){ const F = st && st.F; if (!F || !F.film) return; if (!on){ S.film = 0; return; }
    if (V.el && V.set !== st.set){ V.el.remove(); V.el = null; V.ok = false; }
    if (!V.el){ const e = V.el = document.createElement("video"); V.set = st.set; e.muted = true; e.playsInline = true; e.setAttribute("playsinline", ""); e.preload = "auto"; const p = "film/" + F.film + (st.set === "p" ? "p" : "");
      for (const [x, t] of [["-av1.mp4", 'video/mp4; codecs="av01.0.05M.08"'], [".mp4", 'video/mp4; codecs="avc1.64001f"']]){ const s = document.createElement("source"); s.src = p + x; s.type = t; e.appendChild(s); }
      V.tx = new THREE.VideoTexture(e); V.tx.minFilter = V.tx.magFilter = THREE.LinearFilter; e.addEventListener("playing", () => { V.ok = true; }); e.addEventListener("error", () => { S.film = 0; }, true); st.uQ.tV.value = V.tx; }
    S.film = 1; V.el.currentTime = 0; const pr = V.el.play(); if (pr) pr.catch(() => { S.film = 0; }); }

  // картинки остановки — заранее, ещё на подходе и до того, как построен мир Земли
  const near = D => { for (const k in SC) if (Math.abs(D - k) < 2.6) want(SC[k], 0, W/H < .8 ? "p" : ""); };
  return { S, SC, near, get quad(){ if (!st) st = make(); return st.quad; }, film, get el(){ return V; },
    lamp(on){ S.lamp = on ? 1 : 0; },
    ready:L => !!(st && SC[L] && st.set && TEX[SC[L].id + SET[st.set].p + 0] && TEX[SC[L].id + SET[st.set].p + 0].ok),
    // D — глубина слоя с «остановками» (warp), a — видимость мира Земли
    update(D, wD, a, px, py, portrait, dt){
      if (!st) return 0; let L = 0; for (const k in SC) if (Math.abs(D - k) < 1.15) L = +k; const F = SC[L]; S.L = L;
      if (!F || a < .01){ st.quad.visible = false; S.a = 0; S.on = false; if (S.film) film(0); return 0; }
      const set = W/H < .8 ? "p" : "w"; st.F = F; if (st.set !== set){ st.set = set; [st.mA, st.mZ, st.mB].forEach(m => m.geometry = set === "p" ? st.GP : st.GW); if (S.film) film(0); }
      const C = SET[set], o0 = want(F, 0, C.p); if (!o0.ok || !st.J.step(5)){ st.quad.visible = false; S.a = 0; S.on = false; return 0; }
      if (Math.abs(D - L) < .6 || o0.ok && still > 1.2) for (const k of F.keys) want(F, k, C.p); still += dt;
      const e = wD - L, o = smooth(-.60, -.40, D - L)*(1 - smooth(.42, .60, D - L)); vis += (o - vis)*Math.min(1, dt*9); S.a = Math.min(o, vis + .02)*a; S.on = S.a > .5 && Math.abs(D - L) < .25;
      if (S.film && Math.abs(D - L) > .10) film(0);
      const lv = S.film && V.ok && V.el && V.el.readyState >= 2 ? 1 : 0; V.k += (lv - V.k)*(1 - Math.exp(-dt*2.6)); if (V.k < .002) V.k = 0; S.filmT = V.el && V.el.duration ? V.el.currentTime/V.el.duration : 0;
      const hold = 1 - smooth(0, .5, V.k + (S.film ? .25 : 0)), dr = (coarse ? .5 : 1)*hold; mx_ += (px*dr - mx_)*Math.min(1, dt*3); my_ += (py*dr - my_)*Math.min(1, dt*3);
      let s = e < 0 ? e*4.4 : e*4.7; s += (reduce ? 0 : .10*(.5 - .5*Math.cos(U.time.value*.13)))*hold*(1 - smooth(.02, .2, Math.abs(e))); if (S.force != null) s = S.force; s = clamp(s, F.s0, F.s1); ms = s;
      // какие кадры готовы: A — последний позади камеры, B — первый впереди
      const K = F.keys; let ia = -1, ib = -1; for (let i = 0; i < K.length; i++){ const t = TEX[F.id + C.p + K[i]]; if (!t || !t.ok) continue; if (K[i] <= s + 1e-4) ia = i; else { ib = i; break; } } if (ia < 0){ ia = ib; ib = -1; }
      const sa = K[ia], w = ib >= 0 ? smooth(.30, .92, (s - sa)/(K[ib] - sa)) : 0; bind(st.A, F, ia, C.p, TEX[F.id + C.p + K[ia]]); st.useB = w > .004; if (st.useB){ bind(st.B, F, ib, C.p, TEX[F.id + C.p + K[ib]]); st.B.own.uW.value = Math.min(.9999, w); }
      // камера: между опорными точками пути, с лёгким сдвигом за курсором
      const P = F.pose; let j = 0; while (j < K.length - 2 && s > K[j + 1]) j++; const f = clamp((s - K[j])/(K[j + 1] - K[j]), 0, 1), p0 = P[j], p1 = P[j + 1]; qa.setFromRotationMatrix(mat(p0, m4)); qb.setFromRotationMatrix(mat(p1, m4)); qa.slerp(qb, f);
      rt_.set(1, 0, 0).applyQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa); fw.set(0, 0, -1).applyQuaternion(qa); v3.set(p0[1] + (p1[1] - p0[1])*f, p0[2] + (p1[2] - p0[2])*f, p0[3] + (p1[3] - p0[3])*f).addScaledVector(rt_, mx_*.15).addScaledVector(up, -my_*.10);
      qb.setFromAxisAngle(up, mx_*.016); qa.premultiply(qb); qb.setFromAxisAngle(rt_, my_*.010); qa.premultiply(qb); st.cam.matrixWorld.compose(v3, qa, tmpN.set(1, 1, 1)); st.cam.matrixWorldInverse.copy(st.cam.matrixWorld).invert(); st.pu.uEye.value.copy(v3); st.pu.uAx.value.copy(fw);
      // кадр: окно внутри картинки, с запасом по краям
      const z = 1.06, asp = W/H; let hy = C.ty/z, hx = hy*asp, cx = C.cx, cy = C.cy; if (hx > C.tx/z){ hx = C.tx/z; hy = hx/asp; } if (set === "w"){ const rm = C.tx/z - hx; cx = clamp(F.glow[0] - hx*.30, C.cx - rm, C.cx + rm); cy = 0; } const n = .1; st.cam.projectionMatrix.makePerspective((cx - hx)*n, (cx + hx)*n, (cy + hy)*n, (cy - hy)*n, n, 200); st.cam.projectionMatrixInverse.copy(st.cam.projectionMatrix).invert();
      st.uQ.uVm.value.set((cx - hx - C.cx + C.tx)/(2*C.tx), (cy - hy - C.cy + C.ty)/(2*C.ty), hx/C.tx, hy/C.ty); st.uQ.uG.value.set(.5 + (F.glow[0] - cx)/(2*hx), .5 + (F.glow[1] - cy)/(2*hy)); st.uQ.uAs.value = asp;
      lk += (S.lamp - lk)*(1 - Math.exp(-dt*3.2)); st.u.uLk.value = F.lamp*lk*(set === "p" ? 1.2 : 1); st.u.uHk.value = F.heat*(set === "p" ? .72 : 1)*(1 + .28*(1 - lk));   // без фонаря глаза привыкают к темноте
      st.uQ.uBl.value = 1.6*smooth(.30, .55, D - L); st.uQ.uV.value = V.k; st.uQ.uA.value = S.a; st.quad.visible = S.a > .003; st.go = st.quad.visible && !(V.k > .997); return S.a; },
    pre(){ if (!st || !st.go || !st.quad.visible) return; const v = renderer.getDrawingBufferSize(WAKE_SZ), k = Math.min(1, (st.LOW ? 1100 : 2200)/Math.max(v.x, v.y)), w = Math.max(8, Math.round(v.x*k)), h = Math.max(8, Math.round(v.y*k)); if (st.rt.width !== w || st.rt.height !== h) st.rt.setSize(w, h);
      st.u.uRes.value.set(w, h); st.pu.uPx.value = h; { const c = coarse && !touchOn; const tx = c ? .62 : (mx + .5)/W, ty = c ? .62 : 1 - my/H; st.u.uPtr.value.x += (tx - st.u.uPtr.value.x)*.10; st.u.uPtr.value.y += (ty - st.u.uPtr.value.y)*.10; }
      const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(st.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); st.A.own.uW.value = 1; renderer.render(st.s1, st.cam); if (st.useB){ renderer.clearDepth(); renderer.render(st.s2, st.cam); } renderer.render(st.s3, st.cam); renderer.setRenderTarget(old); renderer.setClearColor(0x05060c, 1); renderer.autoClear = ac; },
    dbg:() => ({ s:ms, set:st && st.set, a:S.a, vk:V.k, tex:Object.keys(TEX).filter(k => TEX[k].ok) }) };
})();
