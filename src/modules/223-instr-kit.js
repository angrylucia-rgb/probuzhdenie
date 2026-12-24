/* ---------- v220: малые приборы — «Компас пути» и «Моя астролябия» ----------
   Оба живут в nscene, как меню и календарь: тот же рендерер, камера и «проявитель». Кадр рисуется, только пока что-то движется.
   IKIT.make — общее для прибора: место на экране, наклон за курсором, сборка, кадр по надобности.
   IKIT.gems — россыпь камней одной сеткой: у каждого своё место, размер, цвет и свет. */
const IKIT = (() => {
  const V3 = THREE.Vector3, D2R = Math.PI/180;
  const uMs = { value:new THREE.Vector2() }, NU = { uTi:{ value:0 }, uLum:{ value:1 }, uSL:{ value:0 }, uSwK:{ value:0 }, uLp:{ value:new V3(0, 1e3, 0) }, uLk:{ value:0 }, uMs };
  const mesh = (g, m, ro) => { const x = new THREE.Mesh(g, m); x.renderOrder = ro || 0; x.frustumCulled = false; return x; };
  const shm = (fs, u, o) => { const m = new THREE.ShaderMaterial({ uniforms:{ uTime:U.time, uMs, ...u }, vertexShader:`varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`, fragmentShader:`uniform float uTime, uOp; uniform vec2 uMs; varying vec3 vP;\n` + fs, transparent:true, depthWrite:false, side:THREE.DoubleSide, ...(o || {}) }); m.extensions = { derivatives:true }; return m; };
  const disc = (r, h, seg) => BRASS.ring([[r, 0], [r, h - .03], [r - .03, h], [.001, h]], seg || 28);
  // вытянутая грань стрелки: ребро посередине, два ската; p — [полуширина, радиус], dir — в какую сторону от центра
  function blade(p, h, dir){ const P = [], N = [], I = [], d = dir || 1; for (const s of [-1, 1]) for (let i = 0; i < p.length - 1; i++){ const [w1, r1] = p[i], [w2, r2] = p[i + 1], b = P.length/3, n = new V3(s*h, .16, 0).normalize(); P.push(0, h, -r1*d, 0, h, -r2*d, s*w1, 0, -r1*d, s*w2, 0, -r2*d); for (let q = 0; q < 4; q++) N.push(n.x, n.y, n.z); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } return BRASS.geo(P, N, I); }
  // лимб с именами двенадцати станций (та же гравировка, что у прибора меню)
  let nameT = null; const names = () => nameT || (nameT = NAVM.names());
  const BEZEL = [[8.22,-1.25],[8.22,.02],[8.28,.10],[8.36,.10],[8.40,.02],[10.22,.02],[10.28,.10],[10.38,.10],[10.44,.0],[10.44,-.45]];
  // ---- камни ----
  function gems(n, op, ro){
    const Q = new Float32Array(n*8), A = new Float32Array(n*16), C = new Float32Array(n*16), P = new Float32Array(n*12), I = []; for (let i = 0; i < n; i++){ [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q, j) => Q.set(q, (i*4 + j)*2)); const b = i*4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(), at = (nm, a, s) => { const x = new THREE.BufferAttribute(a, s); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, x); return x; }; g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aQ", new THREE.BufferAttribute(Q, 2)); const aA = at("aA", A, 4), aC = at("aC", C, 4); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ uniforms:{ uOp:op }, transparent:true, depthWrite:false, side:THREE.DoubleSide, extensions:{ derivatives:true }, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec2 aQ; attribute vec4 aA; attribute vec4 aC; varying vec2 vQ; varying vec4 vC; void main(){ vQ = aQ*3.0; vC = aC; gl_Position = projectionMatrix*modelViewMatrix*vec4(aA.x + vQ.x*aA.w, aA.y, aA.z - vQ.y*aA.w, 1.0); }`,
      fragmentShader:CALI.GEM + `uniform float uOp; varying vec2 vQ; varying vec4 vC; void main(){ float d = length(vQ), f = fwidth(d), l = vC.a; float body = 1.0 - smoothstep(1.0 - f, 1.0 + f, d), bz = 1.0 - smoothstep(1.28 - f, 1.28 + f, d); vec3 gb = vec3(0.95, 0.70, 0.36)*(0.30 + 0.75*pow(0.5 + 0.5*dot(normalize(vQ + 1e-4), vec2(-0.6, 0.8)), 3.0));
        vec3 c = mix(gb, gem(vQ, vC.rgb*(0.30 + 0.90*min(l, 1.0)), 0.75*l), body); float gl = exp(-d*d*0.75)*0.62*l*smoothstep(3.0, 2.2, d); gl_FragColor = vec4((c*bz + vC.rgb*gl*(1.0 - bz))*uOp, bz*uOp); }` });
    const S = { n, m:mesh(g, m, ro || 4), put(i, x, y, z, r, c, l){ for (let j = 0; j < 4; j++){ const k = (i*4 + j)*4; A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = r; C[k] = c[0]; C[k + 1] = c[1]; C[k + 2] = c[2]; C[k + 3] = l; } }, off(i){ S.put(i, 0, 0, 0, 0, [0, 0, 0], 0); }, push(){ aA.needsUpdate = aC.needsUpdate = true; } };
    return S; }
  const col = s => { const c = new THREE.Color(s); return [c.r, c.g, c.b].map(v => Math.pow(v, 1.9)); };
  // стекло над циферблатом: два мягких отблеска ходят за курсором
  const glass = (r, op) => mesh(BRASS.ring([[r, 0], [.001, 0]], 72), shm(`void main(){ vec2 p = vec2(vP.x, -vP.z)/${r.toFixed(2)}; float l = length(p), z = sqrt(max(0.0, 1.0 - l*l*0.55)); vec3 n = normalize(vec3(p*0.62, z)); vec3 L = normalize(vec3(-0.46 + uMs.x*0.30, 0.52 - uMs.y*0.25, 0.72)); float s = max(0.0, dot(n, L)); float w = smoothstep(0.965, 0.985, s)*(0.35 + 0.65*smoothstep(0.0, 0.03, abs(p.x*0.8 + p.y*0.6 + 0.02))); vec3 c = vec3(1.0, 0.96, 0.88)*(w*0.050 + pow(s, 90.0)*0.10) + vec3(0.35, 0.46, 0.85)*pow(l, 6.0)*0.055*smoothstep(-0.4, 0.8, dot(p, vec2(0.6, -0.7))); gl_FragColor = vec4(c*uOp, 1.0); }`, { uOp:op }, { blending:THREE.AdditiveBlending }), 8);
  const list = [];
  function make(o){
    let root = null, veil = null, on = false, W = 1, H = 1, unit = 30, cx = 0, cy = 0, port = false, k = 0, asm = 0, seen = false, hot = false, dirty = 0, was = false, key = "", lean = [0, 0], leanT = [0, 0];
    const op = { value:1 }, ms = [], bm = q => { const m = BRASS.mat({ nv:2, ...q, u:{ ...NU, uYb:{ value:0 }, uSc:{ value:1 }, ...(q.u || {}) } }); ms.push(m); return m; };
    function build(){ root = new THREE.Group(); root.visible = false; nscene.add(root);
      veil = mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ uF:op, uC:{ value:new THREE.Vector2(.6, .5) }, uU:{ value:.03 }, uAs:{ value:1.6 } }, transparent:true, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vU; void main(){ vU = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader:`uniform float uU, uAs, uF; uniform vec2 uC; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } void main(){ vec2 q = (vU - uC)*vec2(uAs, 1.0)/uU; float r = length(q); vec3 c = mix(${o.sky || "vec3(0.014, 0.014, 0.027)"}, vec3(0.0035, 0.0042, 0.010), smoothstep(6.0, 30.0, r)); c += vec3(0.05, 0.030, 0.012)*exp(-r*r/160.0); vec2 s = floor(gl_FragCoord.xy/2.0); float n = h(s); c += vec3(0.8, 0.85, 1.0)*step(0.9996, n)*(0.2 + 0.5*h(s + 3.0)); gl_FragColor = vec4(c, uF); }` }), -50); root.add(veil); o.build(api); }
    function layout(now){ W = innerWidth; H = innerHeight; port = W <= 760; const b = BARE.k, L = (p, q) => p + (q - p)*b, q = now ? 1 : .14, R = o.R || 11; let x, y, u;
      if (port){ x = W/2; const top = 62, bot = SHEET.on ? Math.max(SHEET.y, H*.40) : H*.44; y = L((top + bot)/2, H*.48); u = Math.min(W*.46, (bot - top)*.49, H*.36)/R; if (b > .01) u = Math.max(u, L(u, Math.min(W*.46, H*.36)/R)); }
      else { const p = o.pane().getBoundingClientRect(), pr = p.width ? p.right : W*.42; x = L((pr + W)/2 + 4, W/2); y = H*.525; u = Math.min(H*.415, L(Math.max(120, (W - pr)/2 - (o.side || 30)), W*.4))/R; }
      const d = Math.abs(x - cx) + Math.abs(y - cy) + Math.abs(u - unit)*10; if (d < .4) return false; cx += (x - cx)*q; cy += (y - cy)*q; unit += (u - unit)*q; if (d < 2){ cx = x; cy = y; unit = u; } return true; }
    function pose(){ ncam.aspect = W/H; const D = H/(2*Math.tan(ncam.fov*D2R/2)*unit), tl = (port ? o.tiltP || 16 : o.tilt || 24)*D2R, az = lean[0]*2.4*D2R; ncam.position.set(Math.sin(az)*Math.sin(tl)*D, Math.cos(tl)*D, Math.cos(az)*Math.sin(tl)*D); ncam.up.set(0, 0, -1); ncam.lookAt(0, 0, 0); ncam.setViewOffset(W, H, W/2 - cx, H/2 - cy, W, H); ncam.updateProjectionMatrix(); ncam.updateMatrixWorld(); const v = veil.material.uniforms; v.uAs.value = W/H; v.uU.value = unit/H; v.uC.value.set(cx/W, 1 - cy/H); }
    const v3 = new V3();
    const api = { op, ms, bm, NU, lean, get root(){ return root; }, get on(){ return on; }, get hot(){ return hot; }, get k(){ return k; }, get asm(){ return asm; }, get port(){ return port; }, get unit(){ return unit; }, get use(){ return !!composer && renderer.capabilities.isWebGL2; }, get under(){ return k < .995; }, n:0,
      wake(q){ dirty = Math.max(dirty, q || 2); },
      proj(x, y, z, from){ v3.set(x, y, z); if (from) from.localToWorld(v3); v3.project(ncam); return [(v3.x + 1)/2*W, (1 - v3.y)/2*H]; },
      hide(){ if (root) root.visible = false; if (on) dirty = 2; else { k = 0; was = false; } hot = false; },
      open(){ on = true; asm = reduce ? 1 : 0; key = ""; if (!root) build(); document.documentElement.classList.add("cal-on"); layout(true); dirty = 3; },
      // прогрев в простое: модель и шейдеры готовы до первого входа
      warm(){ if (root || !api.use) return; build(); W = innerWidth; H = innerHeight; root.visible = true; try { renderer.compile(nscene, ncam); } catch(e){} root.visible = false; },
      close(){ if (!on) return; on = false; document.documentElement.classList.remove("cal-on"); },
      frame(dt, T){
        hot = false; if (!on && k <= 0){ if (was){ was = false; if (film) film.show(3, false); if (root) root.visible = false; } return false; }
        was = true; const k0 = k, a0 = asm; k = clamp(k + (on ? dt/(reduce ? .01 : .55) : -dt/(reduce ? .01 : .35)), 0, 1); if (on) asm = Math.min(1, asm + dt/(reduce ? .01 : seen ? 1.0 : 1.7)); if (asm >= 1) seen = true; if (k !== k0 || asm !== a0) dirty = 2; if (k <= 0) return true;
        const rk = BARE.on + ":" + BARE.k.toFixed(2) + (SHEET.on ? SHEET.y.toFixed(0) : "") + innerWidth + "x" + innerHeight; if (rk !== key){ key = rk; dirty = 2; } if (layout(false)) dirty = 2;
        if (Math.abs(leanT[0] - lean[0]) + Math.abs(leanT[1] - lean[1]) > .003 && on){ const q = Math.min(1, dt*3.2); lean[0] += (leanT[0] - lean[0])*q; lean[1] += (leanT[1] - lean[1])*q; dirty = Math.max(dirty, 1); }
        if (o.step(dt, T)) dirty = Math.max(dirty, 1);
        if (dirty <= 0) return true;
        dirty--; hot = true; root.visible = true; uMs.value.set(lean[0], lean[1]); op.value = k*k*(3 - 2*k); for (const m of ms) m.uniforms.uOpacity.value = op.value; pose(); o.draw(1 - Math.pow(1 - asm, 3)); api.n++; return true; } };
    addEventListener("pointermove", e => { if (!on || reduce || e.pointerType === "touch") return; leanT[0] = e.clientX/innerWidth*2 - 1; leanT[1] = e.clientY/innerHeight*2 - 1; }, { passive:true });
    document.addEventListener("visibilitychange", () => { dirty = 2; });
    list.push(api); return api; }
  return { make, list, mesh, shm, disc, blade, names, BEZEL, gems, col, glass, uMs, NU,
    frame(dt, T){ for (const i of list) if (i.frame(dt, T)) return i; return null; }, hide(){ for (const i of list) i.hide(); } };
})();
