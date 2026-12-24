/* ---------- v220: «Компас пути» — прибор ----------
   Компас в кардановом подвесе: два кольца на осях качаются за курсором, картушка остаётся ровной. Каждый ответ — камень на краю картушки;
   стрелка качнётся и встанет на выбранный. Шесть камней у оси — шесть вопросов. В конце камни загораются у станций маршрута на лимбе,
   между ними бежит нить, а стрелка показывает, откуда начать. Вопросы и сборка маршрута — в 252-compass.js. */
const CPI = (() => {
  const V3 = THREE.Vector3, RK = 6.55, SC = .90, YC = -.62, GOLD = [.95, .62, .22], FILE = [.16, .30, .62];
  const ZC = { cos:"#8fa8ff", earth:"#7fe0a8", body:"#ff9fcf", mind:"#c9a6ff", micro:"#7fe4ff" };
  let labs = null, G = null, gA = null, gB = null, inn = null, needle = null, shadow = null, thr = null, cardU = null, bez = null;
  let ans = [], sel = -1, hov = -1, done = 0, mode = "q", route = [], first = 0, th = .5, om = 0, tgt = .35, swap = 1, swT = 1, prevAns = null, prog = 0, lastT = 0, warm = 0;
  const lit = new Float32Array(5), D = new Float32Array(6), rl = new Float32Array(12), hits = [];
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), aOf = (i, n) => (i/n + (n === 2 ? .75 : n === 4 ? .125 : 0))*TAU;
  // картушка: роза ветров с гранёными лучами, рисуется один раз
  function card(){ const n = mobile ? 768 : 1280, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"), u = n/2/8.2; x.translate(n/2, n/2); x.fillStyle = "#05070f"; x.fillRect(-n/2, -n/2, n, n);
    { const g = x.createRadialGradient(0, 0, 0, 0, 0, 8.2*u); g.addColorStop(0, "#16203a"); g.addColorStop(.55, "#0b1122"); g.addColorStop(1, "#060913"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 8.2*u, 0, TAU); x.fill(); }
    const ln = (r, w, s) => { x.strokeStyle = s; x.lineWidth = w*u; x.beginPath(); x.arc(0, 0, r*u, 0, TAU); x.stroke(); };
    ln(7.95, .05, "#c9994f"); ln(7.32, .03, "#8f6c36"); ln(5.86, .03, "#8f6c36"); ln(5.70, .012, "#6f5530");
    for (let i = 0; i < 180; i++){ const a = i/180*TAU, b = i % 15 === 0, m = i % 5 === 0; x.save(); x.rotate(a); x.fillStyle = b ? "#f0cf8a" : m ? "#c9994f" : "#7a5d33"; const w = (b ? .07 : m ? .05 : .03)*u; x.fillRect(-w/2, -7.92*u, w, (b ? .52 : m ? .36 : .22)*u); x.restore(); }
    const ray = (a, L, w, l, d) => { x.save(); x.rotate(a); for (const s of [-1, 1]){ const g = x.createLinearGradient(0, 0, 0, -L*u); const [p, q] = s < 0 ? l : d; g.addColorStop(0, q); g.addColorStop(.9, p); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(s*w*u, -w*2.0*u); x.lineTo(0, -L*u); x.closePath(); x.fill(); } x.restore(); };
    for (let i = 0; i < 16; i++) if (i % 2) ray(i/16*TAU, 3.7, .40, ["#8b6c3c", "#3a2c18"], ["#4a371d", "#1c150c"]);
    for (let i = 0; i < 4; i++) ray((i + .5)/4*TAU, 4.75, .62, ["#93a6cf", "#39476b"], ["#3d4d78", "#151c30"]);
    for (let i = 0; i < 4; i++) ray(i/4*TAU, 5.62, .80, ["#f3d592", "#a3773a"], ["#8a6430", "#3d2a12"]);
    for (const [r, w, s] of [[2.55, .045, "#c9994f"], [1.62, .045, "#c9994f"]]){ x.fillStyle = "#070a14"; if (r > 2){ x.globalAlpha = .88; x.beginPath(); x.arc(0, 0, r*u, 0, TAU); x.fill(); x.globalAlpha = 1; } ln(r, w, s); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  const tcv = document.createElement("canvas"); let tTex = null;
  // нить маршрута: чем дальше по пути, тем ярче красный канал — по нему шейдер открывает её постепенно
  function thread(){ const n = 768; tcv.width = tcv.height = n; const x = tcv.getContext("2d"), u = n/2/8.2; x.fillStyle = "#000"; x.fillRect(0, 0, n, n); x.translate(n/2, n/2); x.lineCap = "round"; x.globalCompositeOperation = "lighter"; const S = route.map(r => r.i), M = Math.max(1, S.length - 1);
    const P = []; for (let j = 0; j < S.length - 1; j++){ const a = S[j]/12*TAU, b = S[j + 1]/12*TAU, q = [Math.sin(a)*RK, -Math.cos(a)*RK], w = [Math.sin(b)*RK, -Math.cos(b)*RK], m = [(q[0] + w[0])*.18, (q[1] + w[1])*.18]; for (let k = 0; k < 26; k++){ const f = t => [(1 - t)*(1 - t)*q[0] + 2*(1 - t)*t*m[0] + t*t*w[0], (1 - t)*(1 - t)*q[1] + 2*(1 - t)*t*m[1] + t*t*w[1]]; if (S[j] !== S[j + 1]) P.push([f(k/26), f((k + 1)/26), (j + (k + .5)/26)/M]); } }
    x.globalCompositeOperation = "lighten"; for (const [lw, v] of [[.30, 70], [.15, 140], [.055, 255]]) for (const [a, b, s] of P){ x.strokeStyle = `rgb(${Math.round(20 + 230*s)},${v},0)`; x.lineWidth = lw*u; x.beginPath(); x.moveTo(a[0]*u, a[1]*u); x.lineTo(b[0]*u, b[1]*u); x.stroke(); }
    if (!tTex){ tTex = new THREE.CanvasTexture(tcv); tTex.minFilter = THREE.LinearFilter; tTex.generateMipmaps = false; thr.material.uniforms.uT.value = tTex; } tTex.needsUpdate = true; }
  const I = IKIT.make({ R:11.3, side:122, tilt:25, tiltP:17, pane:() => document.querySelector("#chCompass .cp-in"), build, step, draw });
  function build(A){
    const { mesh, shm, disc, blade, gems, glass, BEZEL } = IKIT, r = A.root, tn = [1.0, .80, .48], pale = A.bm({ tone:[1.0, .87, .64] }), steel = A.bm({ tone:[.74, .80, .92] }), gold = A.bm({ tone:tn });
    // подвес: наружное кольцо качается вокруг оси X, среднее — вокруг Z; оси — стальные цапфы
    gA = new THREE.Group(); gB = new THREE.Group(); inn = new THREE.Group(); r.add(gA); gA.add(gB); gB.add(inn); const seg = mobile ? 140 : 240;
    gA.add(mesh(BRASS.ring([[10.62,-.42],[10.62,.06],[10.70,.16],[11.02,.16],[11.10,.06],[11.10,-.42]], seg), gold)); gB.add(mesh(BRASS.ring([[9.72,-.36],[9.72,.04],[9.79,.13],[10.10,.13],[10.17,.04],[10.17,-.36]], seg), A.bm({ tone:[1.0, .68, .46] })));
    const pin = (p, m, z, l, ax) => { const g = new THREE.CylinderGeometry(.13, .13, l, 18); g.rotateZ(Math.PI/2); const o = mesh(g, m), c = mesh(new THREE.CylinderGeometry(.24, .24, .12, 20).rotateZ(Math.PI/2), pale); o.position.set(z, -.10, 0); c.position.set(z + Math.sign(z)*l*.5, -.10, 0); const h = new THREE.Group(); h.add(o, c); h.rotation.y = ax ? Math.PI/2 : 0; p.add(h); };
    for (const s of [-1, 1]){ pin(gA, steel, s*10.42, .62, 1); pin(gB, steel, s*9.52, .60, 0); }
    // корпус и лимб с именами станций
    const lim = new THREE.Group(); lim.scale.setScalar(SC); inn.add(lim); bez = A.bm({ eng:3, tone:tn, u:{ uTn:{ value:IKIT.names() }, uHi:{ value:-1 }, uSe:{ value:-1 } } }); lim.add(mesh(BRASS.ring(BEZEL, mobile ? 180 : 288), bez));
    cardU = { uOp:A.op, uC:{ value:card() } }; const cd = mesh(BRASS.ring([[8.2, 0], [.001, 0]], 120), shm(`uniform sampler2D uC; void main(){ vec2 p = vec2(vP.x, -vP.z), d = normalize(p + 1e-4); float r = length(p), a = atan(p.x, p.y); vec3 c = pow(texture2D(uC, p/16.4 + 0.5).rgb, vec3(2.0)); float lum = max(c.r, max(c.g, c.b));
      float w0 = -0.92 + uMs.x*0.55 + uMs.y*0.25, s = pow(abs(dot(d, vec2(sin(w0), cos(w0)))), 6.0);                                 // свет ложится клиньями, как на точёной эмали
      float gu = sin(a*96.0 + sin(r*5.2)*1.4)*0.5 + 0.5, f = clamp(fwidth(a*96.0)/3.0, 0.0, 1.0); c += vec3(0.022, 0.032, 0.070)*mix(gu, 0.5, f)*(0.35 + 1.5*s)*smoothstep(0.10, 0.02, lum)*smoothstep(8.0, 7.2, r);   // гильоше под эмалью
      c *= 0.62 + 1.15*s; c *= mix(0.42, 1.0, smoothstep(8.25, 7.3, r)); gl_FragColor = vec4(c, uOp); }`, cardU, { depthWrite:true }), 0); cd.position.y = YC; lim.add(cd);
    thr = mesh(BRASS.ring([[7.4, 0], [.001, 0]], 72), shm(`uniform sampler2D uT; uniform float uP; void main(){ vec4 t = texture2D(uT, vec2(vP.x, -vP.z)/16.4 + 0.5); float s = (t.r*255.0 - 20.0)/230.0, on = step(0.12, t.g)*smoothstep(uP + 0.01, uP - 0.02, s), hd = exp(-pow((s - uP)*22.0, 2.0))*step(uP, 0.995); vec3 c = vec3(1.0, 0.66, 0.26)*t.g*t.g*(on*(0.55) + hd*2.2*step(0.12, t.g)); gl_FragColor = vec4(c*uOp, 1.0); }`, { uOp:A.op, uT:{ value:null }, uP:{ value:0 } }, { blending:THREE.AdditiveBlending }), 2); thr.position.y = YC + .05; thr.visible = false; lim.add(thr);
    G = gems(5 + 6 + 12 + 5, A.op, 4); lim.add(G.m);
    // стрелка: синее воронёное остриё и латунный противовес, втулка с рубином
    needle = new THREE.Group(); const blue = A.bm({ tone:[.10, .26, 1.0], dim:2.7 }), N1 = [[.0, 0], [.52, .95], [.30, 3.1], [.012, 5.75]], S1 = [[.0, 0], [.52, .95], [.22, 2.9], [.30, 3.5], [.012, 4.35]];
    needle.add(mesh(blade(N1, .17, 1), blue)); needle.add(mesh(blade(S1, .17, -1), A.bm({ tone:[1.0, .84, .56], dim:1.25 }))); needle.add(mesh(BRASS.ring([[.78, .02], [.78, .20], [.70, .30], [.46, .34], [.40, .44], [.24, .52], [.001, .54]], 40), pale)); { const ru = mesh(disc(.20, .10, 20), A.bm({ tone:[1.0, .05, .16], dim:3.0 })); ru.position.y = .52; needle.add(ru); }
    needle.position.y = YC + .62; lim.add(needle);
    shadow = mesh(new THREE.PlaneGeometry(2.2, 11.4).rotateX(-Math.PI/2), shm(`void main(){ float y = -vP.z, w = y > 0.0 ? mix(0.62, 0.05, clamp((y - 0.9)/4.9, 0.0, 1.0)) : mix(0.62, 0.16, clamp((-y - 0.9)/3.4, 0.0, 1.0)); w = max(w, sqrt(max(0.0, 0.85*0.85 - y*y))); float a = smoothstep(w + 0.24, w - 0.14, abs(vP.x))*smoothstep(5.9, 5.4, y)*smoothstep(-4.6, -4.2, y); gl_FragColor = vec4(0.0, 0.0, 0.0, a*0.62*uOp); }`, { uOp:A.op }), 3); shadow.position.y = YC + .04; lim.add(shadow);
    const gl = glass(8.2, A.op); gl.position.y = .06; lim.add(gl); A.lim = lim; }
  // ---- движение ----
  function step(dt){
    let mv = false; const go = (a, b, r) => { const n = Math.abs(b - a) < .004 ? b : a + (b - a)*(1 - Math.exp(-dt*r)); if (Math.abs(n - a) > 1e-5) mv = true; return n; };   // допуск: во Float32Array .16 хранится неточно, строгое сравнение не дало бы прибору уснуть
    // стрелка — затухающий маятник: качается и встаёт сама
    if (I.asm > .55){ const e = wrap(tgt - th); if (reduce){ if (Math.abs(e) > 1e-4){ th = tgt; om = 0; mv = true; } } else if (Math.abs(e) > .0012 || Math.abs(om) > .004){ const n = Math.max(1, Math.ceil(dt/.008)), h = dt/n; for (let i = 0; i < n; i++){ om += (15*Math.sin(clamp(wrap(tgt - th), -1.57, 1.57)) - 1.75*om)*h; th += om*h; } mv = true; } }
    if (swT < 1){ swT = Math.min(1, swT + dt/(reduce ? .01 : .55)); mv = true; }
    for (let i = 0; i < 5; i++) lit[i] = go(lit[i], mode === "q" && i < ans.length ? (i === sel ? 1.35 : i === hov ? .85 : .16) : 0, 7);
    for (let i = 0; i < 6; i++) D[i] = go(D[i], i < done ? 1 : i === done && mode === "q" && ans.length ? .42 : .05, 5);
    if (mode === "r"){ if (prog < 1){ prog = Math.min(1, prog + dt/(reduce ? .01 : 2.6)); mv = true; } } const M = Math.max(1, route.length - 1);
    for (let i = 0; i < 12; i++){ const j = mode === "r" ? route.findIndex(r => r.i === i) : -1; rl[i] = go(rl[i], j < 0 ? 0 : prog*M + .02 >= j ? (hov === i || hov < 0 && j === 0 ? 1.4 : .85) : .1, 6); }
    return mv; }
  const pt = (a, r) => [Math.sin(a)*r, -Math.cos(a)*r];
  function draw(e){
    const q = 1 - e, A = I; gA.rotation.set(A.lean[1]*.085 + q*1.1, 0, 0); gB.rotation.set(0, 0, -A.lean[0]*.085 - q*1.3); inn.rotation.set(-A.lean[1]*.060 - q*.7, q*2.2, A.lean[0]*.060 + q*.8);
    const s = .30 + .70*e; gA.scale.setScalar(s); needle.rotation.y = shadow.rotation.y = -th; shadow.position.x = .16; shadow.position.z = .22; thr.visible = mode === "r" && route.length > 1; thr.material.uniforms.uP.value = prog*1.02; bez.uniforms.uSe.value = mode === "r" && route.length ? (hov >= 0 ? hov : route[0].i) : -1;
    const sw = swT*swT*(3 - 2*swT), n = ans.length; for (let i = 0; i < 5; i++){ if (i < n){ const [x, z] = pt(aOf(i, n), RK); G.put(i, x, YC + .10, z, .27*(.6 + .4*sw), ans[i].c, lit[i]*sw); } else G.off(i); }
    for (let i = 0; i < 6; i++){ const [x, z] = pt((i + .5)/6*TAU, 2.08); G.put(5 + i, x, YC + .10, z, .145, GOLD, D[i]*.8); }
    for (let i = 0; i < 12; i++){ if (rl[i] < .02 && mode !== "r"){ G.off(11 + i); continue; } const [x, z] = pt(i/12*TAU, RK), k = route.some(r => r.i === i); if (!k) G.off(11 + i); else G.put(11 + i, x, YC + .10, z, .27, IKIT.col(FXC[i]), rl[i]); }
    for (let i = 0; i < 5; i++){ const p = prevAns && prevAns[i]; if (p && sw < 1){ const [x, z] = pt(aOf(i, prevAns.length), RK); G.put(23 + i, x, YC + .09, z, .27*(1 - sw), p.c, .2*(1 - sw)); } else G.off(23 + i); }
    G.push(); place(); }
  // подписи и попадания: вокруг прибора на компьютере, номера шагов — рядом с камнями на телефоне
  function place(){ if (!labs) return; hits.length = 0; const ph = I.port, out = ph ? 5.15 : 12.15, el = labs.children, L = I.lim; for (let j = 0; j < el.length; j++){ const b = el[j], a = +b.dataset.a, i = +b.dataset.i, g = I.proj(...((q) => [q[0], YC, q[1]])(pt(a, RK)), L); hits.push([g[0], g[1], i]);
      if (ph && mode === "q"){ b.style.display = "none"; continue; } const p = I.proj(...((q) => [q[0], 0, q[1]])(pt(a, out/SC)), L), s = Math.sin(a), w = b.offsetWidth, h = b.offsetHeight; let x = p[0] - w/2 + (ph ? 0 : s*(w/2 - 6)), y = p[1] - h/2; x = clamp(x, 8, innerWidth - w - 8); b.style.display = ""; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.style.opacity = I.asm < 1 ? 0 : 1; b.classList.toggle("on", mode === "q" ? i === sel || i === hov : i === hov || hov < 0 && i === route[0].i); } }
  const short = s => s.split(/\s*[—:,(]/)[0];
  function setLabs(L){ labs = $("cpLabs"); labs.innerHTML = L.map(l => `<button type="button" tabindex="-1" data-i="${l.i}" data-a="${l.a}" data-hover>${l.h}</button>`).join(""); I.wake(4); }
  return { I, get on(){ return I.on; }, get use(){ return I.use; }, open(){ mode = "q"; ans = []; sel = hov = -1; done = 0; route = []; prevAns = null; lit.fill(0); D.fill(0); rl.fill(0); th = 2.4; om = 0; tgt = .35; swT = 1; I.open(); setLabs([]); }, close(){ I.close(); if (labs) labs.innerHTML = ""; },
    // вопрос n: ответы [[ключ, текст]], выбранный — v
    ask(n, a, v){ prevAns = mode === "q" && ans.length ? ans : null; mode = "q"; done = n; route = []; hov = -1; ans = a.map(([k, t]) => ({ k, c: IKIT.col(ZC[k] || "#ffcf7a") })); sel = a.findIndex(x => x[0] === v); if (sel >= 0) tgt = aOf(sel, ans.length); swT = 0; lit.fill(0); setLabs(a.map(([k, t], i) => ({ i, a:aOf(i, a.length), h:esc(short(t)) }))); I.wake(); },
    choose(i){ sel = i; tgt = aOf(i, ans.length); done = Math.max(done, 0); if (typeof Music !== "undefined" && Music.click) Music.click(true); I.wake(); },
    over(i){ if (i === hov) return; hov = i; if (mode === "q"){ const j = i >= 0 ? i : sel; if (j >= 0) tgt = aOf(j, ans.length); } else if (route.length) tgt = (i >= 0 ? i : route[0].i)/12*TAU; I.wake(4); },
    // маршрут: станции шагов по порядку
    result(st){ mode = "r"; prevAns = null; ans = []; sel = hov = -1; done = 6; route = []; st.forEach((i, n) => { const r = route.find(q => q.i === i); if (r) r.n.push(n + 1); else route.push({ i, n:[n + 1] }); }); prog = 0; rl.fill(0); thread(); tgt = route[0].i/12*TAU; om += 5; setLabs(route.map(r => ({ i:r.i, a:r.i/12*TAU, h:`<i>${I.port ? r.n[0] : r.n.join(" · ")}</i>${I.port ? "" : `<span>${esc(ST[r.i].short)}</span>`}` }))); I.wake(); },
    home(){ mode = "q"; prevAns = ans.length ? ans : null; ans = []; sel = hov = -1; done = 0; route = []; swT = 0; tgt = .35; setLabs([]); I.wake(); },
    at(x, y){ let b = -1, d = I.port ? 30 : 24; for (const [hx, hy, i] of hits){ const q = Math.hypot(hx - x, hy - y); if (q < d){ d = q; b = i; } } return b; }, dbg:() => ({ th, tgt, om, mode, prog, n:I.n }) };
})();
