/* ---------- v196: касание ----------
   WAKE — память движения. Невидимая жидкость во весь кадр (сетка ≈160×90, расчёт на видеокарте): курсор или палец
   толкает её, в ней закручиваются вихри. Из скорости копится смещение D — на него сдвигаются все частицы сайта
   (общий вершинный шейдер pts, текстура U.wake). Рука прошла — остаётся вихрь, потом форма собирается снова.
   D: rg — смещение в долях высоты кадра, b — «разогрев» следа (частицы ярче).
   GRAB — объект можно взять, повернуть и отпустить: инерция, затем медленный возврат к исходному виду.
   LAMP — курсор как тёплая лампа: латунь, Луна и планеты, анатомия.                                              */
const WAKE = (() => {
  const NOP = { step(){}, move(){}, burst(){}, on: false };
  if (reduce || !film || !film.hdr || renderer.capabilities.maxVertexTextures < 1) return NOP;
  const scn = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scn.add(quad);
  const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const S = { px:{ value:new THREE.Vector2() }, asp:{ value:1 }, dt:{ value:0 }, a:{ value:new THREE.Vector2(9, 9) }, b:{ value:new THREE.Vector2(9, 9) }, f:{ value:new THREE.Vector2() }, bu:{ value:new THREE.Vector3(9, 9, 0) } };
  const mk = (fs, u) => new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.NoBlending, vertexShader:VS, uniforms:Object.assign({}, S, u),
    fragmentShader:`varying vec2 v; uniform vec2 px, a, b, f; uniform vec3 bu; uniform float asp, dt; uniform sampler2D V, P, C, D; ${fs}` });
  const T1 = () => ({ value:null });
  const seg = `float sg(vec2 x){ vec2 k = vec2(asp, 1.0), p = (x - a)*k, d = (b - a)*k; float h = clamp(dot(p, d)/max(dot(d, d), 1e-7), 0.0, 1.0); p -= d*h; return dot(p, p); }`;
  const M = {
    // перенос скорости и толчок вдоль пути курсора; bu — всплеск от касания
    adv: mk(`${seg} void main(){ vec2 u = texture2D(V, v - dt*texture2D(V, v).xy*vec2(1.0/asp, 1.0)).xy*exp(-dt*0.85);
      float s = exp(-sg(v)/0.0030); u += (f - u)*s*min(1.0, dt*22.0)*step(1e-4, dot(f, f));
      vec2 q = (v - bu.xy)*vec2(asp, 1.0); float r2 = dot(q, q); u += q/sqrt(r2 + 1e-4)*bu.z*exp(-r2/0.012)*(1.0 - exp(-r2/0.0008));
      vec2 e = smoothstep(vec2(0.0), vec2(0.03), v)*smoothstep(vec2(0.0), vec2(0.03), 1.0 - v); gl_FragColor = vec4(u*e.x*e.y, 0.0, 1.0); }`, { V:T1() }),
    curl: mk(`void main(){ float l = texture2D(V, v - vec2(px.x, 0.0)).y, r = texture2D(V, v + vec2(px.x, 0.0)).y, d = texture2D(V, v - vec2(0.0, px.y)).x, t = texture2D(V, v + vec2(0.0, px.y)).x; gl_FragColor = vec4(0.5*(r - l - t + d), 0.0, 0.0, 1.0); }`, { V:T1() }),
    // подкрутка: не даёт мелким вихрям размазаться по сетке
    vort: mk(`void main(){ float l = abs(texture2D(C, v - vec2(px.x, 0.0)).r), r = abs(texture2D(C, v + vec2(px.x, 0.0)).r), d = abs(texture2D(C, v - vec2(0.0, px.y)).r), t = abs(texture2D(C, v + vec2(0.0, px.y)).r), c = texture2D(C, v).r;
      vec2 g = vec2(t - d, l - r); g /= length(g) + 1e-4; gl_FragColor = vec4(texture2D(V, v).xy + g*c*dt*11.0, 0.0, 1.0); }`, { V:T1(), C:T1() }),
    div: mk(`void main(){ float l = texture2D(V, v - vec2(px.x, 0.0)).x, r = texture2D(V, v + vec2(px.x, 0.0)).x, d = texture2D(V, v - vec2(0.0, px.y)).y, t = texture2D(V, v + vec2(0.0, px.y)).y; gl_FragColor = vec4(0.5*(r - l + t - d), 0.0, 0.0, 1.0); }`, { V:T1() }),
    jac: mk(`void main(){ float l = texture2D(P, v - vec2(px.x, 0.0)).r, r = texture2D(P, v + vec2(px.x, 0.0)).r, d = texture2D(P, v - vec2(0.0, px.y)).r, t = texture2D(P, v + vec2(0.0, px.y)).r; gl_FragColor = vec4((l + r + d + t - texture2D(C, v).r)*0.25, 0.0, 0.0, 1.0); }`, { P:T1(), C:T1() }),
    grad: mk(`void main(){ float l = texture2D(P, v - vec2(px.x, 0.0)).r, r = texture2D(P, v + vec2(px.x, 0.0)).r, d = texture2D(P, v - vec2(0.0, px.y)).r, t = texture2D(P, v + vec2(0.0, px.y)).r; gl_FragColor = vec4(texture2D(V, v).xy - 0.5*vec2(r - l, t - d), 0.0, 1.0); }`, { V:T1(), P:T1() }),
    // смещение: растёт вдоль течения и пружиной возвращается к нулю
    disp: mk(`${seg} void main(){ vec2 u = texture2D(V, v).xy; vec3 q = texture2D(D, v - dt*u*vec2(1.0/asp, 1.0)*0.6).rgb;
      q.xy = q.xy*exp(-dt*0.95) + u*dt*0.62; float m = length(q.xy); q.xy *= 0.20*(1.0 - exp(-m/0.20))/max(m, 1e-4);
      q.z = max(q.z*exp(-dt*1.35), exp(-sg(v)/0.0036)*min(1.0, length(f)*0.9)); gl_FragColor = vec4(q, 1.0); }`, { V:T1(), D:T1() })
  };
  let R = null, w = 0, h = 0, last = -1e9, quiet = true;
  const rt = () => new THREE.WebGLRenderTarget(w, h, { type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false, stencilBuffer:false, generateMipmaps:false });
  function alloc(){ const nh = mobile ? 64 : 90, nw = Math.round(clamp(nh*innerWidth/innerHeight, 40, 230)); S.asp.value = innerWidth/innerHeight; if (nw === w && nh === h) return; w = nw; h = nh; S.px.value.set(1/w, 1/h);
    if (R) for (const k in R) R[k].dispose(); R = { v0:rt(), v1:rt(), p0:rt(), p1:rt(), c:rt(), d0:rt(), d1:rt() }; clear(); }
  function clear(){ const o = renderer.getRenderTarget(), c = new THREE.Color(), a = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setClearColor(0, 0); for (const k in R){ renderer.setRenderTarget(R[k]); renderer.clear(true, false, false); } renderer.setRenderTarget(o); renderer.setClearColor(c, a); U.wake.value = R.d0.texture; }
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scn, cam); };
  const sw = (x, y) => { const t = R[x]; R[x] = R[y]; R[y] = t; };
  const P0 = { x:9, y:9, on:false }, P1 = { x:9, y:9 }; let bz = 0, has = false;
  addEventListener("resize", () => { if (R) alloc(); });
  return { on: true,
    // положение указателя в долях кадра (0…1, y вверх); on — указатель над сценой
    move(x, y, on){ if (!on){ has = false; return; } if (!has){ P0.x = P1.x = x; P0.y = P1.y = y; has = true; return; } P1.x = x; P1.y = y; },
    burst(x, y, k){ S.bu.value.set(x, y, k); bz = 1; last = performance.now(); quiet = false; },
    step(dt, now){
      if (!R) alloc();
      const asp = S.asp.value, dx = (P1.x - P0.x)*asp, dy = P1.y - P0.y, l = Math.hypot(dx, dy), sp = l/Math.max(dt, .008);
      if (has && l > .0008){ last = now; quiet = false; }
      if (now - last > 7000){ if (!quiet){ quiet = true; clear(); } P0.x = P1.x; P0.y = P1.y; return; }
      const k = has && l > .0004 ? Math.min(1, 1.9/Math.max(sp, 1e-3)) : 0; S.a.value.set(P0.x, P0.y); S.b.value.set(P1.x, P1.y); S.f.value.set(dx/Math.max(dt, .008)*k, dy/Math.max(dt, .008)*k); S.dt.value = Math.min(dt, .034);
      if (!bz) S.bu.value.z = 0; bz = 0; P0.x = P1.x; P0.y = P1.y;
      const o = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false;
      M.adv.uniforms.V.value = R.v0.texture; pass(M.adv, R.v1); sw("v0", "v1");
      M.curl.uniforms.V.value = R.v0.texture; pass(M.curl, R.c); M.vort.uniforms.V.value = R.v0.texture; M.vort.uniforms.C.value = R.c.texture; pass(M.vort, R.v1); sw("v0", "v1");
      M.div.uniforms.V.value = R.v0.texture; pass(M.div, R.c); M.jac.uniforms.C.value = R.c.texture;
      for (let i = 0, n = mobile ? 6 : 10; i < n; i++){ M.jac.uniforms.P.value = R.p0.texture; pass(M.jac, R.p1); sw("p0", "p1"); }
      M.grad.uniforms.V.value = R.v0.texture; M.grad.uniforms.P.value = R.p0.texture; pass(M.grad, R.v1); sw("v0", "v1");
      M.disp.uniforms.V.value = R.v0.texture; M.disp.uniforms.D.value = R.d0.texture; pass(M.disp, R.d1); sw("d0", "d1");
      U.wake.value = R.d0.texture; renderer.setRenderTarget(o); renderer.autoClear = ac;
    } };
})();

const GRAB = (() => {
  const S = { q:new THREE.Quaternion(), iq:new THREE.Quaternion(), yaw:0, pit:0, vy:0, vp:0, on:false, moved:false, t0:-1e9, k:1 };
  const qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
  let d = null, lim = 0, lx = 0, ly = 0, lt = 0;
  const FLAT = new Set([0, 6, 9, 10, 11]);         // плоские рисунки поворачиваем лишь слегка
  S.can = () => !menuOpen && !tr && !zm && !bhDv && !insideOpen && (humanOpen ? (hm > .6 && (jKind === "g" || jKind === "h" && (depth > 8.8 || depth > 4.7 && depth < 8.04) || jKind === "e" && depth < 6.2 || jId === "bh")) : pos > -.5 && Math.abs(target - pos) < .05 && !locked());
  const down = e => { if (e.button > 0 || !S.can()) return; d = { id:e.pointerId, x:e.clientX, y:e.clientY, touch:e.pointerType === "touch" }; lx = e.clientX; ly = e.clientY; lt = performance.now(); S.moved = false; };
  const move = e => {
    if (!d || e.pointerId !== d.id) return;
    const ox = e.clientX - d.x, oy = e.clientY - d.y;
    if (!S.on){ if (Math.hypot(ox, oy) < 8) return; if (d.touch && Math.abs(oy) > Math.abs(ox)*.9){ d = null; return; }   // палец вверх-вниз — листание, как раньше
      S.on = S.moved = true; lx = e.clientX; ly = e.clientY; S.vy = S.vp = 0; document.body.classList.add("grab"); tip(false); try { glc.setPointerCapture(e.pointerId); } catch(_){} }
    const now = performance.now(), dt = Math.max(.008, (now - lt)/1000), k = Math.PI/Math.min(innerWidth, innerHeight)*1.15, dx = (e.clientX - lx)*k, dy = (e.clientY - ly)*k*(d.touch ? .35 : .8);
    S.yaw += dx; S.pit += dy; const a = Math.min(1, dt*18); S.vy += (dx/dt - S.vy)*a; S.vp += (dy/dt - S.vp)*a; lx = e.clientX; ly = e.clientY; lt = now; S.t0 = now;
  };
  const up = e => { if (!d || (e.pointerId !== undefined && e.pointerId !== d.id)) return; d = null; if (!S.on) return; S.on = false; S.t0 = performance.now(); if (S.t0 - lt > 90) S.vy = S.vp = 0; S.vy = clamp(S.vy, -7, 7); S.vp = clamp(S.vp, -4, 4); document.body.classList.remove("grab"); };
  glc.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", () => up({}));
  // подсказка у курсора — один раз, пока объект ни разу не повернули
  let seen = false; try { seen = localStorage.getItem("cosmo-grab") === "1"; } catch(_){}
  const el = document.createElement("span"); el.className = "grab-tip mono"; el.textContent = "Потяните — повернётся"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el);
  let tk = 0, still = 0;
  function tip(on){ if (!on && !seen && S.moved){ seen = true; try { localStorage.setItem("cosmo-grab", "1"); } catch(_){} } el.classList.toggle("on", on && !seen); }
  let key = "";
  S.step = (dt, now) => {
    const st = humanOpen ? jId + Math.round(depth) : "r" + Math.round(pos), can = S.can() || S.on;
    lim = humanOpen ? (jId === "dream" ? .16 : jKind === "g" && FLAT.has(jSt) ? .7 : jKind === "h" ? (depth < 8.5 ? .175 : .85) : 0) : FLAT.has(stopOf(mod(Math.round(pos), 14)).st) ? (stopOf(mod(Math.round(pos), 14)).st === 6 ? .26 : .7) : 0;
    S.lim2 = humanOpen && (jKind === "h" && depth < 8.5 || jId === "dream"); const plim = S.lim2 ? .10 : 1.15;      // рельеф Человека: до 10° вбок и 6° вверх-вниз
    if (!S.on){
      S.yaw += S.vy*dt; S.pit += S.vp*dt; const f = Math.exp(-dt*1.15); S.vy *= f; S.vp *= Math.exp(-dt*2.4);
      // ушли с места — вернуть вид быстро; остались — через несколько секунд, очень мягко
      const idle = smooth(2.6, 5.5, (now - S.t0)/1000), r = !can || st !== key ? 3.2 : .42*idle;
      if (r > 0){ S.yaw -= Math.round(S.yaw/TAU)*TAU; S.yaw *= Math.exp(-dt*r); if (r > 1) S.vy *= Math.exp(-dt*4); }
      S.pit *= Math.exp(-dt*(r > 1 ? r : .30 + .5*idle));
      if (st !== key && Math.abs(S.yaw) + Math.abs(S.pit) < .02) key = st;
      if (Math.abs(S.yaw) + Math.abs(S.pit) + Math.abs(S.vy) < 1e-4){ S.yaw = S.pit = 0; key = st; }
    } else key = st;
    const p = plim*Math.tanh(S.pit/plim), y = lim ? lim*Math.tanh(S.yaw/lim) : S.yaw; S.y = y; S.p = p;
    S.q.copy(qx.setFromAxisAngle(X, p)).multiply(qy.setFromAxisAngle(Y, y)); S.iq.copy(S.q).invert(); U.dq.value.setFromMatrix4(m4.makeRotationFromQuaternion(S.iq));
    if (!seen && !coarse){ still = can && pointerIn && !INTRO.on && (humanOpen ? hm > .95 : hoverI >= 0) ? still + dt : 0; tk = still > 1.6 ? 1 : 0; tip(!!tk); if (tk) el.style.transform = `translate(calc(${mx}px - 50%),${my + 58}px)`; }
  };
  return S;
})();

const LAMP = { x:0, y:0, k:0, w:new THREE.Vector3(), step(dt){
  const on = pointerIn && !menuOpen && !coarse ? 1 : 0; this.k += (on - this.k)*Math.min(1, dt*(on ? 3 : 1.6)); const f = 1 - Math.exp(-dt*7); this.x += (ndc.x - this.x)*f; this.y += (ndc.y - this.y)*f;
  U.lampK.value = this.k; U.ray.value.set(this.x, this.y, .5).applyMatrix4(camera.projectionMatrixInverse).normalize(); U.rayM.value.set(this.x, this.y, .5).applyMatrix4(mcam.projectionMatrixInverse).normalize();
  // точка на латуни под курсором: луч из камеры до плоскости прибора
  this.w.copy(U.ray.value).transformDirection(camera.matrixWorld); const t = this.w.y < -.01 ? Math.min(260, camera.position.y/-this.w.y) : 1e4; BRASS.lamp(camera.position, this.w, t, this.k*(t < 1e4 ? 1 : 0)); } };
