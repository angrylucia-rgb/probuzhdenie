/* ---------- v210: меню-прибор — модель ----------
   Своя сцена nscene, но тот же рендерер и тот же «проявитель» кадра: второго 3D-движка нет. Пока меню открыто, основная сцена не рисуется.
   Этажи снизу вверх: воронёная плата → часовой ход → сателлиты, центральное колесо, звёздочка → зубчатое кольцо со стрелкой → лимб → мосты и камни.
   Снаружи из-под лимба выезжает веер: по бусине на каждый слой выбранной станции. В центре — око: снимок места, на которое смотрит курсор.
   Кинематика — 172-navi-gears.js. Положения считаются одной функцией от угла стрелки, поэтому механизм нельзя «рассинхронизировать». */
const nscene = new THREE.Scene(), ncam = new THREE.PerspectiveCamera(26, 1, 1, 400);
const NAVM = (() => {
  const G3 = GEARS, D2R = Math.PI/180, V3 = THREE.Vector3;
  const LIFT = 46;                                                    // отсюда деталь видна уже за краем экрана: камера висит примерно на 50
  let quick = false, built = false, root = null, W = 1, H = 1, unit = 30, cx = 0, cy = 0, port = false;
  let k = 0, kT = 0, th = 0, thT = 0, thV = 0, drag = false, sel = 0, tick = 0, wt = 0, wSp = 1, lean = [0, 0], leanT = [0, 0], prog = 0, progT = 0;
  const NU = { uTi:{ value:0 }, uLum:{ value:1 }, uSL:{ value:0 }, uSwK:{ value:0 }, uLp:{ value:new V3(0, 1e3, 0) }, uLk:{ value:0 } };
  const SU = { uTime:U.time, uA:{ value:1 } }, parts = [], arb = {};
  const LU = { uTn:{ value:null }, uHi:{ value:-1 }, uSe:{ value:0 } };
  const bm = o => BRASS.mat({ nv:1, ...o, u:{ ...NU, ...(o.u || {}) } });
  const shm = (fs, u, o) => { const m = new THREE.ShaderMaterial({ uniforms:{ ...SU, ...u }, vertexShader:`varying vec3 vP; varying vec3 vW; void main(){ vP = position; vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader:`uniform float uTime, uA; varying vec3 vP; varying vec3 vW;\n` + fs, transparent:true, depthWrite:false, side:THREE.DoubleSide, ...(o || {}) }); m.extensions = { derivatives:true }; return m; };
  const mesh = (g, m, ro) => { const x = new THREE.Mesh(g, m); x.renderOrder = ro || 0; x.frustumCulled = false; return x; };
  // kind: "c" — растёт из центра, "r" — неподвижная деталь со своим поворотом, иначе угол каждый кадр задаёт механизм
  const put = (o, y, lift, p, kind) => { o.position.y = y; (p || root).add(o); if (lift != null){ const q = [o, y, lift, kind || "r"]; q.r0 = o.rotation.y; parts.push(q); } return o; };
  // колесо: зубчатый обод, окна между спицами, ступица
  function wheel(z, m, o = {}){
    const sh = new THREE.Shape(), P = G3.rim(z, m, false); P.forEach(([a, r], i) => sh[i ? "lineTo" : "moveTo"](Math.sin(a)*r, Math.cos(a)*r)); sh.closePath();
    const rp = G3.rp ? m*z/2 : 0, r2 = rp - m*1.16 - (o.rim || .16), r1 = o.hub || Math.max(.16, rp*.26), n = o.sp || 5, w = o.w || .11;
    if (r2 > r1 + .12) for (let i = 0; i < n; i++){ const h = new THREE.Path(), a0 = i/n*TAU, a1 = (i + 1)/n*TAU, p = [], o2 = Math.asin(Math.min(.9, w/2/r2)), o1 = Math.asin(Math.min(.9, w/2/r1)), N = 9;
      for (let j = 0; j <= N; j++){ const a = a0 + o2 + (a1 - a0 - 2*o2)*j/N; p.push([Math.sin(a)*r2, Math.cos(a)*r2]); } for (let j = N; j >= 0; j--){ const a = a0 + o1 + (a1 - a0 - 2*o1)*j/N; p.push([Math.sin(a)*r1, Math.cos(a)*r1]); }
      p.forEach(([x, y], j) => h[j ? "lineTo" : "moveTo"](x, y)); h.closePath(); sh.holes.push(h); }
    if (o.bore){ const h = new THREE.Path(); h.absarc(0, 0, o.bore, 0, TAU, true); sh.holes.push(h); }
    return BRASS.flat(sh, o.h || .13, .018, 20);
  }
  const disc = (r, h, seg) => BRASS.ring([[r, 0], [r, h - .03], [r - .03, h], [.001, h]], seg || 28);
  function inner(){                                                   // зубчатое кольцо стрелки: зубья внутрь, снаружи — гладкий борт
    const sh = new THREE.Shape(); sh.absarc(0, 0, 6.98, 0, TAU, false); const h = new THREE.Path(), P = G3.rim(G3.ZR, G3.M, true); P.forEach(([a, r], i) => h[i ? "lineTo" : "moveTo"](Math.sin(a)*r, Math.cos(a)*r)); h.closePath(); sh.holes.push(h);
    for (let i = 0; i < 12; i++){ const q = new THREE.Path(), a = (i + .5)*30*D2R; q.absarc(Math.sin(a)*6.56, Math.cos(a)*6.56, .11, 0, TAU, true); sh.holes.push(q); }
    return BRASS.flat(sh, .16, .025, 120); }
  const poly = (p, h, bev) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y)); s.closePath(); return BRASS.flat(s, h, bev, 10); };
  // текст в ячейках: cells — строки, w × h — сетка
  function cells(list, w, sz, font){ const c = document.createElement("canvas"), n = Math.ceil(list.length/w); c.width = sz*w; c.height = sz*n; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    list.forEach((s, i) => { let p = sz*font; x.font = `400 ${p}px Forum, Georgia, serif`; const q = x.measureText(s).width; if (q > sz*.80){ p *= sz*.80/q; x.font = `400 ${p}px Forum, Georgia, serif`; } x.fillText(s, (i % w + .5)*sz, ((i/w | 0) + .53)*sz); });
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }

  // ---- поверхности на шейдерах ----
  const RU = { uTx:{ value:null }, uSel:{ value:0 }, uHov:{ value:-1 }, uSeen:{ value:0 }, uHere:{ value:-1 }, uMark:{ value:null } };
  const TU = { uMk:{ value:null }, uOn:{ value:new Float32Array(5) }, uHv:{ value:-1 }, uCl:{ value:[] } };
  const EU = { uT0:{ value:null }, uI0:{ value:new THREE.Vector4(0, 0, 0, 0) }, uI1:{ value:new THREE.Vector4(0, 0, 0, 0) }, uMix:{ value:1 }, uC0:{ value:new THREE.Color() }, uC1:{ value:new THREE.Color() }, uMs:{ value:new THREE.Vector2() }, uHv:{ value:0 } };
  const PU = { uPr:{ value:0 } };
  const VU = { uK:{ value:0 }, uC:{ value:new THREE.Vector2(.5, .5) }, uU:{ value:.03 }, uAs:{ value:1.6 } };
  const fans = [];
  const DISC = `vec3 enamel(vec2 q, vec3 c, float g){ float d = length(q), z = sqrt(max(0.0, 1.0 - d*d)); vec3 n = normalize(vec3(q*0.75, z + 0.25)); float sp = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.62, 0.70)))), 38.0), rm = pow(1.0 - z, 2.0); return c*(0.30 + 0.75*max(0.0, dot(n, normalize(vec3(-0.35, 0.60, 0.80))))) + vec3(1.0, 0.95, 0.85)*sp*0.55 + c*rm*0.5 + c*g; }\n`;

  function build(){
    built = true; root = new THREE.Group(); nscene.add(root); const mob = mobile;
    // фон: ночь и тонкие круги небесной карты
    const veil = mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ ...SU, ...VU, uTint:{ value:new THREE.Color(TINT[0]) } }, transparent:true, depthTest:false, depthWrite:false, extensions:{ derivatives:true }, vertexShader:`varying vec2 vU; void main(){ vU = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader:`uniform float uK, uU, uAs, uTime; uniform vec2 uC; uniform vec3 uTint; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float l(float d, float w){ float f = fwidth(d); return 1.0 - smoothstep(w, w + f*1.5, d); }
      void main(){ vec2 q = (vU - uC)*vec2(uAs, 1.0)/uU; float r = length(q), a = atan(q.x, q.y)*57.29578; vec3 c = mix(vec3(0.0105, 0.0125, 0.026), vec3(0.0035, 0.0042, 0.010), smoothstep(2.0, 26.0, r)); c += uTint*0.20*exp(-r*r/130.0);
        float g = l(abs(r - 13.6), 0.006) + l(abs(r - 16.4), 0.006)*0.7 + l(abs(r - 21.0), 0.006)*0.5 + l(abs(r - 27.5), 0.006)*0.35; float t = abs(fract(a/30.0) - 0.5)*2.0; g += (1.0 - smoothstep(0.004, 0.004 + fwidth(a/30.0)*3.0, 1.0 - t))*0.35*smoothstep(12.8, 13.6, r);
        g += (1.0 - smoothstep(0.0, 0.10, abs(fract(a/5.0) - 0.5)*0.0 + abs(r - 13.72)))*step(0.94, abs(fract(a/5.0) - 0.5)*2.0)*0.8; c += vec3(0.84, 0.67, 0.37)*g*0.085;
        vec2 s = floor(gl_FragCoord.xy/2.0); float n = h(s); c += vec3(0.8, 0.85, 1.0)*step(0.99965, n)*(0.25 + 0.5*h(s + 3.0))*(0.7 + 0.3*sin(uTime*(0.5 + n*2.0) + n*900.0)); gl_FragColor = vec4(c, uK); }` }), -50); root.add(veil); build.veil = veil;
    const gold = bm({ tone:[1.0, .80, .50] }), pale = bm({ tone:[1.0, .87, .64] }), red = bm({ tone:[1.0, .68, .46] }), steel = bm({ tone:[.74, .80, .92] }), blue = bm({ tone:[.10, .22, .95], dim:2.2 }), ruby = bm({ tone:[1.0, .06, .20], dim:2.6 }), black = bm({ tone:[.40, .40, .52], dim:1.6 });
    // плата и борт
    put(mesh(BRASS.ring([[10.25, -.12], [10.25, 0], [.001, 0]], mob ? 90 : 160), black), -1.08, 0, null, "c");
    // часовой ход
    const lo = [-.86, -.62], wg = wheel(G3.ZW, G3.m2, { h:.08, rim:.12, sp:4, w:.10 }), pg = wheel(G3.ZT, G3.m2, { h:.30, hub:.7 }); arb.w = []; let lv = 0;
    for (let i = 1; i <= G3.NW; i++){ const [x, z] = G3.ARB[i], g = new THREE.Group(); g.position.set(x, 0, z); const a = mesh(wg, i % 2 ? red : gold); a.position.y = lo[lv]; g.add(a); lv ^= 1; if (i < G3.NW){ const b = mesh(pg, steel); b.position.y = Math.min(lo[0], lo[1]) - .02; b.scale.y = 1; g.add(b); } put(g, 0, -.9 - i*.12, null, "m"); arb.w.push(g); }
    { const [x, z] = G3.at(G3.AE, G3.RW), g = new THREE.Group(); g.position.set(x, 0, z); const n = G3.ZE, p = []; for (let i = 0; i < n; i++) for (const [u, r] of [[0, .46], [.10, .47], [.42, .69], [.60, .70], [.56, .60], [.80, .47]]) p.push([Math.sin((i + u)/n*TAU)*r, Math.cos((i + u)/n*TAU)*r]);
      const sh = new THREE.Shape(); p.forEach(([a, b], i) => sh[i ? "lineTo" : "moveTo"](a, b)); sh.closePath(); for (let i = 0; i < 4; i++){ const h = new THREE.Path(), a = i/4*TAU; h.absarc(Math.sin(a)*.27, Math.cos(a)*.27, .10, 0, TAU, true); sh.holes.push(h); }
      const e = mesh(BRASS.flat(sh, .07, .012, 12), steel); e.position.y = -.16; g.add(e); const b = mesh(pg, steel); b.position.y = -.88; g.add(b); const st = mesh(disc(.07, .98, 14), steel); st.position.y = -.88; g.add(st); const j = mesh(disc(.10, .05, 18), ruby); j.position.y = .10; g.add(j); put(g, 0, .9, null, "m"); arb.e = g; }
    // вилка и баланс
    const bA = G3.at(G3.AB, G3.RW), eA = G3.at(G3.AE, G3.RW), dEB = G3.dir(eA, bA), pA = [eA[0] + Math.sin(dEB)*G3.DPL, eA[1] - Math.cos(dEB)*G3.DPL];
    { const g = new THREE.Group(); g.position.set(pA[0], 0, pA[1]); arb.fA = dEB; const L = .92, f = mesh(poly([[-.07, 0], [-.05, L - .16], [-.13, L], [-.06, L + .02], [0, L - .10], [.06, L + .02], [.13, L], [.05, L - .16], [.07, 0], [.42, -.30], [.40, -.40], [.02, -.13], [-.02, -.13], [-.40, -.40], [-.42, -.30]], .06, .01), steel); f.position.y = -.10; g.add(f);
      for (const s of [-1, 1]){ const j = mesh(new THREE.BoxGeometry(.07, .09, .16), ruby); j.position.set(s*.38, -.06, .42); j.rotation.y = s*.5; g.add(j); } const c = mesh(disc(.08, .06, 16), ruby); c.position.y = .0; g.add(c); put(g, 0, 1.1, null, "m"); arb.f = g; }
    { const g = new THREE.Group(); g.position.set(bA[0], 0, bA[1]); const s = new THREE.Shape(); s.absarc(0, 0, 1.19, 0, TAU, false); for (let i = 0; i < 2; i++){ const h = new THREE.Path(), a = i*Math.PI + .09, b = (i + 1)*Math.PI - .09; h.absarc(0, 0, 1.03, a, b, false); h.absarc(0, 0, .17, b - .25, a + .25, true); h.closePath(); s.holes.push(h); }
      const w = mesh(BRASS.flat(s, .09, .02, 40), pale); w.position.y = .06; g.add(w); for (let i = 0; i < 12; i++){ const a = (i + .5)/12*TAU, c = mesh(disc(.055, .09, 10), i % 3 ? gold : blue); c.position.set(Math.sin(a)*1.16, .09, Math.cos(a)*1.16); g.add(c); }
      const c = mesh(disc(.12, .16, 20), ruby); c.position.y = .16; g.add(c); put(g, 0, 1.6, null, "m"); arb.b = g;
      // волосок: спираль сжимается и раскрывается вместе с балансом
      const N = 220, sp = new THREE.BufferGeometry(); sp.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1)*6), 3)); const ix = []; for (let i = 0; i < N; i++) ix.push(i*2, i*2 + 1, i*2 + 2, i*2 + 2, i*2 + 1, i*2 + 3); sp.setIndex(ix); const hs = mesh(sp, shm(`void main(){ gl_FragColor = vec4(vec3(0.35, 0.50, 1.05), uA); }`, {}, { depthWrite:true }), 2); hs.position.set(bA[0], 0, bA[1]); put(hs, .27, 1.7); arb.hs = hs; arb.hN = N; }
    // сателлиты, центр, звёздочка
    const pw = wheel(G3.ZP, G3.M, { h:.13, rim:.17, sp:6, w:.12, hub:.42 }); arb.p = G3.PL.map((a, i) => { const [x, z] = G3.at(a, G3.RPL), g = new THREE.Group(); g.position.set(x, 0, z); const m = mesh(pw, i % 2 ? pale : gold); m.position.y = -.24; g.add(m); const h = mesh(disc(.30, .12), steel); h.position.y = -.10; g.add(h); put(g, 0, .5 + i*.2, null, "m"); return g; });
    arb.s = put(mesh(wheel(G3.ZS, G3.M, { h:.13, bore:2.52, hub:9 }), red), -.24, .35, null, "m");
    { const [x, z] = G3.at(G3.AX, G3.RX), g = new THREE.Group(); g.position.set(x, 0, z); const a = mesh(wheel(G3.ZX, G3.M, { h:.13, hub:.5 }), steel); a.position.y = -.24; g.add(a); const p = []; for (let i = 0; i < 6; i++){ const c = i/6*TAU; p.push([Math.sin(c)*.92, Math.cos(c)*.92]); for (const u of [.25, .5, .75]){ const d = c + u*TAU/6, r = u === .5 ? .60 : .70; p.push([Math.sin(d)*r, Math.cos(d)*r]); } }
      const b = mesh(poly(p, .08, .015), pale); b.position.y = -.05; g.add(b); const j = mesh(disc(.13, .10, 18), ruby); j.position.y = .06; g.add(j); put(g, 0, .7, null, "m"); arb.x = g;
      // фиксатор: рычаг с роликом катится по звёздочке
      const A = G3.AX - 24*D2R, [ux, uz] = G3.at(A, 5.35), l = new THREE.Group(); l.position.set(ux, 0, uz); arb.jd = G3.dir([ux, uz], [x, z]); arb.jl = Math.hypot(x - ux, z - uz); const m = mesh(poly([[-.11, -.12], [-.06, arb.jl - .92], [.06, arb.jl - .92], [.11, -.12]], .07, .012), blue); m.position.y = -.04; l.add(m); const c = mesh(disc(.15, .10, 18), steel); c.position.y = -.04; l.add(c); const r = mesh(disc(.10, .11, 16), ruby); r.position.set(0, -.05, -(arb.jl - .86)); l.add(r); put(l, 0, .9, null, "m"); arb.j = l; }
    // малый циферблат: сколько станций пройдено
    { const [x, z] = G3.at(90*D2R, 4.5), g = new THREE.Group(); g.position.set(x, 0, z); const f = mesh(BRASS.ring([[1.22, -.1], [1.22, .06], [1.18, .10], [1.06, .10], [1.03, .06], [1.03, -.1]], 64), pale); g.add(f);
      const d = mesh(new THREE.CircleGeometry(1.05, 48), shm(`uniform float uPr; float l(float d, float w){ float f = fwidth(d); return 1.0 - smoothstep(w, w + f, d); } void main(){ vec2 q = vP.xy; float r = length(q), a = atan(q.x, q.y)/6.2831853; a = a < 0.0 ? a + 1.0 : a; vec3 c = vec3(0.020, 0.024, 0.05)*(1.4 - r); float s = abs(fract(a*12.0 + 0.5) - 0.5)*r*0.5236; float t = l(s, 0.012)*step(0.66, r)*step(r, 0.84); float on = step(a, uPr - 0.002);
        c += vec3(1.0, 0.76, 0.38)*t*0.55 + vec3(1.0, 0.62, 0.24)*on*l(abs(r - 0.92), 0.035)*1.3 + vec3(0.6, 0.48, 0.3)*l(abs(r - 0.92), 0.008)*0.5; gl_FragColor = vec4(c, uA); }`, PU, { depthWrite:true })); d.rotation.x = -Math.PI/2; d.position.y = .0; g.add(d);
      const h = new THREE.Group(), n = mesh(poly([[-.045, -.22], [-.02, .74], [0, .82], [.02, .74], [.045, -.22]], .03, .006), pale); n.position.y = .10; h.add(n); const c = mesh(disc(.08, .06, 16), blue); c.position.y = .12; h.add(c); g.add(h); put(g, 0, 1.0); arb.hand = h; }
    // кольцо со стрелкой
    { const g = new THREE.Group(); g.add(mesh(inner(), gold)); const st = mesh(poly([[-.34, 6.35], [-.20, 7.3], [-.16, 8.22], [.16, 8.22], [.20, 7.3], [.34, 6.35], [0, 6.15]], .10, .025), pale); st.position.y = .16; g.add(st);
      const [x, z] = G3.at(0, 8.94), cl = mesh(BRASS.ring([[.66, .0], [.66, .14], [.70, .19], [.80, .19], [.84, .14], [.84, .0]], 48), pale); cl.position.set(x, .22, z); g.add(cl); const tp = mesh(poly([[-.13, 9.74], [0, 10.62], [.13, 9.74]], .10, .02), pale); tp.position.y = .22; g.add(tp);
      for (const y of [6.62, 7.55]){ const s = mesh(disc(.11, .07, 16), y < 7 ? blue : ruby); s.position.set(0, .28, -y); g.add(s); } put(g, -.21, 1.4, null, "m"); arb.r = g; }
    // дорожки тем
    { const m = shm(`uniform sampler2D uMk; uniform float uOn[5]; uniform float uHv; uniform vec3 uCl[5]; float l(float d, float w){ float f = fwidth(d); return 1.0 - smoothstep(w - f*0.5, w + f, d); }
        void main(){ float r = length(vP.xz), a = atan(vP.x, -vP.z)/6.2831853*12.0; a = mod(a + 12.0, 12.0); vec3 c = vec3(0.012, 0.014, 0.030)*(1.0 + 0.8*smoothstep(7.1, 8.2, r)); float b = l(abs(r - 7.06), 0.02) + l(abs(r - 8.20), 0.02); c += vec3(0.9, 0.7, 0.4)*b*0.35;
          float q = (r - 7.16)/0.196, i = floor(q); if (i >= 0.0 && i < 5.0){ float y = (fract(q) - 0.5)*0.196, s0 = floor(a), s1 = mod(s0 + 1.0, 12.0), v = (i + 0.5)/5.0; float m0 = texture2D(uMk, vec2((s0 + 0.5)/12.0, v)).r, m1 = texture2D(uMk, vec2((s1 + 0.5)/12.0, v)).r, li = texture2D(uMk, vec2((s0 + 0.5)/12.0, v)).g;
            float on = 0.0; vec3 cl = vec3(0.0); for (int k = 0; k < 5; k++) if (float(k) == i){ on = uOn[k]; cl = uCl[k]; } float hv = 1.0 - step(0.5, abs(uHv - i)); float glow = 0.24 + 1.05*on + 0.5*hv;
            float dash = li > 0.75 ? 1.0 : li > 0.25 ? smoothstep(0.30, 0.40, abs(fract(a*7.0) - 0.5)*2.0*0.9) : 0.0; float run = 0.55 + 0.45*pow(0.5 + 0.5*sin((a - uTime*0.55)*1.3), 6.0)*on;
            c += cl*dash*l(abs(y), 0.022)*glow*run*1.2 + cl*dash*exp(-y*y*900.0)*0.35*on; float n0 = length(vec2((a - floor(a + 0.5))*0.5236*r, y)), mk = floor(a + 0.5) > s0 + 0.5 ? m1 : m0; if (mk > 0.5){ c += cl*(l(n0, 0.062)*glow*1.3 + exp(-n0*n0*160.0)*0.8*on); c = mix(c, vec3(1.0, 0.95, 0.85)*(0.25 + on), l(n0, 0.026)); }
            c += vec3(0.8, 0.65, 0.4)*l(abs(y + 0.098), 0.004)*0.10; }
          gl_FragColor = vec4(c, uA); }`, TU, { depthWrite:true }); put(mesh(BRASS.ring([[8.22, 0], [7.02, 0]], mob ? 120 : 240), m, 1), -.02, .2); }
    // лимб
    put(mesh(BRASS.ring([[8.22, -.42], [8.22, .06], [8.28, .12], [8.36, .12], [8.42, .06], [10.20, .06], [10.26, .12], [10.36, .12], [10.42, .05], [10.42, -.42]], mob ? 160 : 320), bm({ eng:3, u:LU, tone:[1.0, .82, .54] })), 0, .25); 
    // гнёзда станций: эмаль с номером
    { const m = shm(DISC + `uniform sampler2D uTx, uMark; uniform float uSel, uHov, uSeen, uHere; void main(){ float a = atan(vP.x, -vP.z)/6.2831853*12.0, i = mod(floor(a + 12.5), 12.0), t = i/12.0*6.2831853; vec2 p = vec2(vP.x - sin(t)*8.94, -(vP.z + cos(t)*8.94))/0.53; float d = length(p), f = fwidth(d); if (d > 1.0 + f) discard;
          vec2 uv = p*0.5 + 0.5; float tx = texture2D(uTx, vec2((mod(i, 4.0) + clamp(uv.x, 0.0, 1.0))/4.0, 1.0 - (floor(i/4.0) + 1.0 - clamp(uv.y, 0.0, 1.0))/3.0)).r, sn = texture2D(uMark, vec2((i + 0.5)/12.0, 0.5)).r;
          float se = 1.0 - step(0.5, abs(uSel - i)), hv = 1.0 - step(0.5, abs(uHov - i)), he = 1.0 - step(0.5, abs(uHere - i));
          vec3 on = vec3(0.020, 0.022, 0.046), pe = vec3(0.60, 0.555, 0.50), am = vec3(1.0, 0.46, 0.08); vec3 b = mix(on, pe, sn); vec3 c = enamel(p, b, 0.0); vec3 ink = mix(vec3(1.35, 1.05, 0.62), vec3(0.09, 0.055, 0.03), sn);
          if (he > 0.5){ c = enamel(p, am*0.9, 0.55 + 0.20*sin(uTime*1.7)); ink = vec3(0.10, 0.035, 0.0); } c = mix(c, ink*(sn > 0.5 || he > 0.5 ? 1.0 : 0.75 + 0.9*max(se, hv)), tx); c += vec3(1.0, 0.72, 0.34)*(0.55*se*(1.0 - he) + 0.35*hv)*smoothstep(0.62, 1.0, d);
          gl_FragColor = vec4(c, uA*(1.0 - smoothstep(1.0 - f, 1.0 + f, d))); }`, RU); put(mesh(BRASS.ring([[9.52, 0], [8.36, 0]], 144), m, 3), .10, .55);
      const rg = BRASS.ring([[.52, 0], [.52, .08], [.56, .12], [.61, .12], [.65, .06], [.65, 0]], 40); for (let i = 0; i < 12; i++){ const [x, z] = G3.at(i*30*D2R, 8.94), q = mesh(rg, pale); q.position.set(x, 0, z); put(q, .05, .45 + i*.05); } }
    // мосты: держат оси; камни и винты
    { const arm = (a, r, w) => { const g = new THREE.Group(), m = mesh(poly([[-w*1.5, 2.45], [-w*.75, 3.2], [-w*.55, r - .40], [-w*1.25, r - .10], [-w*1.05, r + .20], [0, r + .34], [w*1.05, r + .20], [w*1.25, r - .10], [w*.55, r - .40], [w*.75, 3.2], [w*1.5, 2.45]], .07, .022), gold); g.add(m); const j = mesh(disc(.12, .05, 20), ruby); j.position.set(0, .08, -r); g.add(j); const rr = mesh(BRASS.ring([[.12, .06], [.12, .11], [.18, .11], [.19, .06]], 24), pale); rr.position.set(0, .02, -r); g.add(rr); const s = mesh(disc(.10, .05, 14), blue); s.position.set(0, .08, -2.92); g.add(s); g.rotation.y = -a; put(g, .12, 1.9); };
      G3.PL.forEach(a => arm(a, G3.RPL, .20)); arm(G3.AX, G3.RX, .15); arm(G3.AB, G3.RW, .16); 
      put(mesh(BRASS.ring([[2.20, -.5], [2.20, .20], [2.28, .34], [2.40, .38], [2.62, .30], [2.70, .18], [2.70, -.5]], 120), pale), .02, .9, null, "c"); }
    // око
    { const m = shm(`uniform sampler2D uT0; uniform vec4 uI0, uI1; uniform float uMix, uHv; uniform vec3 uC0, uC1; uniform vec2 uMs;
        vec3 pic(vec4 I, vec3 c, vec2 q, float r){ if (I.w > 0.5){ vec2 u = clamp(q*0.5 + 0.5, 0.006, 0.994); return pow(texture2D(uT0, vec2((I.x + u.x)/8.0, 1.0 - (I.y + 1.0 - u.y)/I.z)).rgb, vec3(1.9))*1.35; }
          float a = atan(q.y, q.x) + 2.4*log(r + 0.12) - uTime*0.10, s = pow(0.5 + 0.5*cos(a*2.0), 2.0); return c*(0.12 + 0.9*s*exp(-r*1.6)) + vec3(1.0, 0.86, 0.62)*exp(-r*r*26.0)*1.4; }
        void main(){ vec2 p = vec2(vP.x, -vP.z)/2.24; float r = length(p); if (r > 1.0) discard; float z = sqrt(1.0 - r*r); vec2 q = p*(0.80 + 0.20*r*r) + uMs*0.05*z; vec3 c = mix(pic(uI0, uC0, q, r), pic(uI1, uC1, q, r), smoothstep(uMix*1.35 - 0.35, uMix*1.35, 1.0 - r) < 0.5 ? 1.0 : 0.0);
          c = mix(pic(uI0, uC0, q, r), pic(uI1, uC1, q, r), clamp((uMix*1.4 - r)/0.4, 0.0, 1.0)*step(0.001, uMix)); c *= 1.0 - 0.80*smoothstep(0.62, 1.0, r); vec3 n = normalize(vec3(p, z)); float sp = pow(max(0.0, dot(n, normalize(vec3(-0.50 + uMs.x*0.2, 0.62, 0.60)))), 60.0), rm = pow(1.0 - z, 3.0);
          c += vec3(1.0, 0.97, 0.9)*sp*0.85 + vec3(0.30, 0.38, 0.65)*rm*0.30 + vec3(1.0, 0.72, 0.34)*uHv*smoothstep(0.80, 1.0, r)*0.6; gl_FragColor = vec4(c, uA); }`, EU, { depthWrite:true }); put(mesh(BRASS.ring([[2.24, 0], [.001, 0]], 72), m, 4), .16, 1.6, null, "c"); }
    // веер слоёв: до трёх пластин
    const strip = new THREE.PlaneGeometry(1, 1, 60, 1); for (let i = 0; i < 3; i++){ const u = { uPm:{ value:new THREE.Vector4(0, .4, 10.5, .8) }, uN:{ value:1 }, uSl:{ value:0 }, uHov:{ value:-1 }, uCur:{ value:-1 }, uMk:{ value:null }, uTx:{ value:null }, uRv:{ value:0 } };
      const m = new THREE.ShaderMaterial({ uniforms:{ ...SU, ...u }, transparent:true, depthWrite:false, side:THREE.DoubleSide, extensions:{ derivatives:true },
        vertexShader:`uniform vec4 uPm; uniform float uSl; varying vec2 vU; varying vec2 vQ; void main(){ vU = position.xy + 0.5; float a = uPm.x + (vU.x - 0.5)*uPm.y*mix(0.35, 1.0, uSl), r = uPm.z + vU.y*uPm.w - (1.0 - uSl)*1.9; vQ = vec2(sin(a), cos(a))*r; gl_Position = projectionMatrix*modelViewMatrix*vec4(vQ.x, 0.0, -vQ.y, 1.0); }`,
        fragmentShader: DISC + `uniform vec4 uPm; uniform float uN, uHov, uCur, uA, uSl, uTime; uniform sampler2D uMk, uTx; uniform float uRv; varying vec2 vU; varying vec2 vQ; float l(float d, float w){ float f = fwidth(d); return 1.0 - smoothstep(w - f*0.5, w + f, d); }
          void main(){ float r = length(vQ), sw = uPm.y*mix(0.35, 1.0, uSl); vec2 e = vec2((0.5 - abs(vU.x - 0.5))*sw*r, (0.5 - abs(vU.y - 0.5))*uPm.w), q = max(vec2(0.16) - e, 0.0); float d = 0.16 - length(q); d = min(d, min(e.x, e.y)); if (length(q) > 0.16) discard;
            vec3 c = vec3(0.020, 0.024, 0.048) + vec3(0.05, 0.055, 0.09)*vU.y; float al = 0.86; c += vec3(1.0, 0.76, 0.40)*(l(abs(d - 0.022), 0.012)*0.75 + l(abs(d - 0.075), 0.005)*0.35);
            float i0 = floor(vU.x*uN), i = uRv > 0.5 ? uN - 1.0 - i0 : i0, a = uPm.x + ((i0 + 0.5)/uN - 0.5)*sw, R = min(uPm.w*0.38, sw*uPm.z/uN*0.45); vec2 p = (vQ - vec2(sin(a), cos(a))*(uPm.z + uPm.w*0.5 - (1.0 - uSl)*1.9))/R; float b = length(p), f = fwidth(b); float sn = texture2D(uMk, vec2((i + 0.5)/32.0, 0.5)).r, hv = 1.0 - step(0.5, abs(uHov - i)), he = 1.0 - step(0.5, abs(uCur - i));
            vec2 uv = clamp(p*0.5 + 0.5, 0.0, 1.0); float tx = texture2D(uTx, vec2((mod(i, 8.0) + uv.x)/8.0, 1.0 - (floor(i/8.0) + 1.0 - uv.y)/3.0)).r; vec3 bc = mix(vec3(0.045, 0.050, 0.095), vec3(0.52, 0.48, 0.43), sn), ink = mix(vec3(1.5, 1.20, 0.74), vec3(0.09, 0.055, 0.03), sn);
            if (he > 0.5){ bc = vec3(1.0, 0.46, 0.08); ink = vec3(0.10, 0.035, 0.0); } vec3 k = mix(enamel(p, bc, he*0.5), ink*(sn > 0.5 || he > 0.5 ? 1.0 : 0.9), tx*0.95) + vec3(1.0, 0.72, 0.34)*(0.9*hv + 0.16)*smoothstep(0.74, 1.0, b); float m = 1.0 - smoothstep(1.0 - f, 1.0 + f, b); c = mix(c, k, m*smoothstep(0.55, 1.0, uSl)); al = max(al, m);
            gl_FragColor = vec4(c, al*uA*smoothstep(0.0, 0.35, uSl)); }` });
      const x = mesh(strip, m, -2); x.position.y = -.52 - i*.10; x.visible = false; root.add(x); fans.push({ o:x, u, g:null, k:0 }); }
    RU.uTx.value = cells(ST.map(s => s.n), 4, 160, .60); const nums = cells(Array.from({ length:24 }, (_, i) => String(i + 1)), 8, 96, .62); fans.forEach(f => f.u.uTx.value = nums);
    names(); marks([], -1);
  }
  // имена станций на лимбе: в нижней половине повёрнуты, чтобы читались не вверх ногами
  function names(){ if (LU.uTn.value) return LU.uTn.value; const q = mobile ? .5 : 1; return LU.uTn.value = BRASS.atlas(1536*q, 128*q, (x, i, w, h) => { const pu = w/(9.79*30*D2R), pv = h/.47; x.save(); x.translate(w/2, h/2); if (i > 3 && i < 9) x.rotate(Math.PI); x.scale(1, pv/pu); const s = [...ST[i].short.toUpperCase()]; let p = .36, sp = .06; const F = v => { x.font = `400 ${v*pu*1.36}px Forum, Georgia, serif`; }; F(p); const wd = () => s.reduce((a, c) => a + x.measureText(c).width + sp*pu, -sp*pu); let t = wd(); const mx = 4.55*pu; if (t > mx){ p *= mx/t; sp *= mx/t; F(p); t = wd(); } let X = -t/2; for (const c of s){ const cw = x.measureText(c).width; x.fillText(c, X + cw/2, .01*pu); X += cw + sp*pu; } x.restore(); }); }
  const tex1 = (a, n) => { const d = new Uint8Array(n*4); for (let i = 0; i < n; i++) d[i*4] = d[i*4 + 1] = d[i*4 + 2] = a[i] ? 255 : 0; const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  function marks(seen, here){ if (RU.uMark.value) RU.uMark.value.dispose(); RU.uMark.value = tex1(seen, 12); RU.uHere.value = here; progT = seen.filter(Boolean).length/12; }
  // темы: [{ on:[станции], link:[промежутки], c:[r, g, b] }]
  function themes(L){ const d = new Uint8Array(12*5*4); L.forEach((t, j) => { for (let i = 0; i < 12; i++){ const q = (j*12 + i)*4; d[q] = t.on.has(i) ? 255 : 0; d[q + 1] = t.link[i]*255; } }); const t = new THREE.DataTexture(d, 12, 5, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; TU.uMk.value = t; TU.uCl.value = L.map(t => new V3(...t.c)); }
  const thOn = [0, 0, 0, 0, 0];
  // веер: G — группы слоёв [{ n, seen:[…], cur }], первая — основная, остальные — ветки во втором ряду
  let fanQ = null, fanAt = 0;
  function fan(i, G){ fanQ = { a:i*30*D2R, G:G || [] }; }
  function fanTick(dt){
    if (fanQ){ let out = 0; for (const f of fans) out = Math.max(out, f.k); if (out < .04 || fans.every(f => !f.g)){ const { a, G } = fanQ; fanQ = null; fanAt = a; const st = .088, W2 = G.slice(1).reduce((s, g) => s + g.n*st + .06, -.06); let x = -W2/2; const rv = Math.cos(a) < -.2;
        fans.forEach((f, j) => { const g = f.g = G[j] || null; if (!g) return; const sp = Math.max(.12, g.n*st); if (j === 0) f.u.uPm.value.set(a, sp, 10.52, .86); else { f.u.uPm.value.set(a + (rv ? -1 : 1)*(x + g.n*st/2), sp, 11.44, .82); x += g.n*st + .06; } f.u.uN.value = g.n; f.rv = Math.cos(a) < -.2; f.u.uRv.value = f.rv ? 1 : 0; if (f.u.uMk.value) f.u.uMk.value.dispose(); f.u.uMk.value = tex1(Array.from({ length:32 }, (_, q) => g.seen[q]), 32); f.u.uCur.value = g.cur == null ? -1 : g.cur; }); } }
    const go = !port && !fanQ && !drag && Math.abs(thV) < 1.6 && k > .72; fans.forEach((f, j) => { const t = f.g && go ? 1 : 0; f.k += (t - f.k)*(1 - Math.exp(-dt*(t ? 6 - j : 13))); if (f.k < .004) f.k = 0; f.o.visible = f.k > 0; const e = f.k; f.u.uSl.value = e*e*(3 - 2*e); });
  }
  // ---- камера и размеры ----
  // box — область прибора на экране (пиксели): { x, y, w, h }
  function size(w, h, box){ W = w; H = h; port = box.port; const R = port ? 11.5 : 12.5; unit = Math.min(box.h*.5/R/.965, box.w*.5/(port ? R : 14)); cx = box.x + box.w/2; cy = box.y + box.h/2; ncam.aspect = w/h; VU.uAs.value = w/h; VU.uU.value = unit/h; VU.uC.value.set(cx/w, 1 - cy/h); }
  let fr = null;                                                      // откуда вырастает прибор: место и размер большой астролябии титула или малого циферблата в углу
  function pose(){ const e = k*k*(3 - 2*k), m = fr ? smooth(.0, .80, k) : 1, U1 = fr ? Math.exp(lerp1(Math.log(fr[2]), Math.log(unit), m)) : unit, X1 = fr ? lerp1(fr[0], cx, m) : cx, Y1 = fr ? lerp1(fr[1], cy, m) : cy; VU.uU.value = U1/H; VU.uC.value.set(X1/W, 1 - Y1/H); const D = H/(2*Math.tan(ncam.fov*D2R/2)*U1), tl = (lerp1(fr && fr[3] != null ? fr[3] : 52, port ? 14 : 19, e) + lean[1]*3.2)*D2R, az = lean[0]*4.5*D2R + (1 - e)*.22;
    ncam.position.set(Math.sin(az)*Math.sin(tl)*D, Math.cos(tl)*D, Math.cos(az)*Math.sin(tl)*D); ncam.up.set(0, 0, -1); ncam.lookAt(0, 0, 0); ncam.setViewOffset(W, H, W/2 - X1, H/2 - Y1, W, H); ncam.updateProjectionMatrix(); ncam.updateMatrixWorld(); }
  const lerp1 = (a, b, t) => a + (b - a)*t;
  function update(dt, T){
    if (!built) return; kT = kT; k += clamp(kT - k, -dt/(reduce ? .01 : .45), dt/(reduce ? .01 : quick ? .95 : 1.9)); if (k <= 0 && kT === 0){ k = 0; root.visible = false; return; }
    lean[0] += (leanT[0] - lean[0])*Math.min(1, dt*3); lean[1] += (leanT[1] - lean[1])*Math.min(1, dt*3); EU.uMs.value.set(lean[0], -lean[1]);
    // стрелка: пружина с лёгким перелётом, как у настоящего прыгающего хода
    if (!drag){ const d = thT - th; thV += (d*46 - thV*10.5)*dt; th += thV*dt; if (Math.abs(d) < 1e-4 && Math.abs(thV) < 1e-3){ th = thT; thV = 0; } }
    const c = Math.floor(th/(10*D2R) + .5); if (c !== tick){ if (tick !== 99 && typeof Music !== "undefined") Music.click(c % 3 === 0); tick = c; }
    wt += reduce ? 0 : dt; const g = G3.train(th), w = G3.watch(wt); arb.r.rotation.y = -g.ring; arb.p.forEach((o, i) => o.rotation.y = -g.pl[i]); arb.s.rotation.y = -g.sun; arb.x.rotation.y = -g.star;
    { const u = ((g.star - arb.jd - Math.PI)/TAU*6 % 1 + 1) % 1, q = Math.abs(u - .5)*2; arb.j.rotation.y = -(arb.jd) - .20*q*q; }
    arb.b.rotation.y = -w.bal; arb.f.rotation.y = -(arb.fA + w.fork); arb.e.rotation.y = -w.esc; arb.w.forEach((o, i) => o.rotation.y = -w.W[i]);
    { const P = arb.hs.geometry.attributes.position, N = arb.hN; for (let i = 0; i <= N; i++){ const u = i/N, a = u*TAU*6 + 1.2 + w.bal*(1 - u), r = .16 + .60*u + .018*w.bal*Math.sin(u*Math.PI); for (let s = 0; s < 2; s++){ const q = r + (s ? .013 : -.013); P.setXYZ(i*2 + s, Math.sin(a)*q, 0, -Math.cos(a)*q); } } P.needsUpdate = true; }
    prog += (progT - prog)*Math.min(1, dt*2); PU.uPr.value = prog; arb.hand.rotation.y = -prog*TAU;
    fanTick(dt); for (let i = 0; i < 5; i++) TU.uOn.value[i] += (thOn[i] - TU.uOn.value[i])*Math.min(1, dt*6); EU.uMix.value = Math.min(1, EU.uMix.value + dt*2.2);
    // сборка: этажи прибора опускаются на свои места
    // порядок сборки: борт и плата, часовой ход, колёса, кольцо со стрелкой, мосты; око раскрывается последним
    for (const p of parts){ const [o, y, l] = p; if (!p.h) p.h = { x:o.position.x, z:o.position.z, c:Math.hypot(o.position.x, o.position.z) < .1 && p[3] === "c" }; const t0 = .06 + Math.abs(l)*.235, s = clamp((k - t0)/.42, 0, 1), q = 1 - s, w = q*q*q; o.visible = s > 0;
      if (p.h.c){ const g = 1 - w; o.scale.setScalar(Math.max(.001, g)); o.position.y = y; } else { o.position.y = y + w*LIFT; o.position.x = p.h.x*(1 + w*.8); o.position.z = p.h.z*(1 + w*.8); } const tw = w*(l*2.6 + 1.1); if (p[3] === "m") o.rotation.y += tw; else o.rotation.y = p.r0 + tw; }
    VU.uK.value = smooth(0, kT ? .42 : .75, k); SU.uA.value = 1; if (k >= 1) quick = true; root.visible = k > .001;
    RU.uSel.value = LU.uSe.value = sel; pose();
  }
  // что под курсором: { t:"st"|"th"|"lv"|"eye"|"prog"|null }
  const rc = new THREE.Raycaster(), pl = new THREE.Plane(new V3(0, 1, 0), -.06), q3 = new V3(), n2 = new THREE.Vector2();
  function hit(x, y, touch){ n2.set(x/W*2 - 1, 1 - y/H*2); rc.setFromCamera(n2, ncam); const at = h => { pl.constant = -h; return rc.ray.intersectPlane(pl, q3) ? [Math.hypot(q3.x, q3.z), Math.atan2(q3.x, -q3.z)] : [99, 0]; };
    for (const f of fans) if (f.g && f.k > .8){ const [r, a] = at(f.o.position.y), P = f.u.uPm.value; let d = a - P.x; d = Math.atan2(Math.sin(d), Math.cos(d)); if (r > P.z - (touch ? .1 : 0) && r < P.z + P.w && Math.abs(d) < P.y/2) { const i = clamp(Math.floor((d/P.y + .5)*f.g.n), 0, f.g.n - 1); return { t:"lv", g:fans.indexOf(f), i:f.rv ? f.g.n - 1 - i : i, r, a }; } }
    const [r, a] = at(.06); if (r < 2.3) return { t:"eye", r, a }; if (r > 8.2 && r < 10.5) return { t:"st", i:mod(Math.round(a/(30*D2R)), 12), r, a }; if (r > 7.14 && r < 8.16){ return { t:"th", i:clamp(Math.floor((r - 7.16)/.196), 0, 4), r, a }; } if (Math.hypot(Math.sin(a)*r - 4.5, Math.cos(a)*r) < 1.2) return { t:"prog", r, a }; return { t:r < 7.1 ? "in" : null, r, a }; }
  function proj(a, r, y){ q3.set(Math.sin(a)*r, y || 0, -Math.cos(a)*r).project(ncam); return [(q3.x + 1)/2*W, (1 - q3.y)/2*H]; }
  function near(i){ const t = i*30*D2R; let d = t - thT; d = Math.atan2(Math.sin(d), Math.cos(d)); return thT + d; }
  return { names,
    from(f){ if (k < .02) fr = f; }, get k(){ return k; }, get on(){ return kT > 0 || k > .001; }, get full(){ return k > .55 && kT > 0 && VU.uK.value > .995; }, get sel(){ return sel; }, get port(){ return port; }, get unit(){ return unit; },
    open(v){ if (v && !built) build(); kT = v ? 1 : 0; if (v){ tick = 99; } }, prebuild(){ if (!built){ build(); size(innerWidth, innerHeight, { x:0, y:0, w:innerWidth, h:innerHeight }); pose(); try { renderer.compile(nscene, ncam); } catch(e){} root.visible = false; } },
    select(i, now){ sel = mod(i, 12); thT = near(sel); if (now){ th = thT; thV = 0; } }, nudge(d){ sel = mod(sel + d, 12); thT = near(sel); },
    grab(a){ drag = true; thV = 0; }, turn(d){ th += d; thT = th; sel = mod(Math.round(th/(30*D2R)), 12); }, drop(){ drag = false; thT = Math.round(th/(30*D2R))*30*D2R; sel = mod(Math.round(thT/(30*D2R)), 12); return sel; }, get dragging(){ return drag; },
    hover(h){ RU.uHov.value = LU.uHi.value = h && h.t === "st" ? h.i : -1; TU.uHv.value = h && h.t === "th" ? h.i : -1; EU.uHv.value = h && h.t === "eye" ? 1 : 0; fans.forEach((f, j) => { f.u.uHov.value = h && h.t === "lv" && h.g === j ? h.i : -1; }); },
    lamp(h, on){ if (h && h.r < 13) NU.uLp.value.set(Math.sin(h.a)*h.r, 1.6, -Math.cos(h.a)*h.r); NU.uLk.value += ((on ? .55 : 0) - NU.uLk.value)*.12; }, lean(x, y){ leanT[0] = reduce ? 0 : x; leanT[1] = reduce ? 0 : y; },
    eye(I, c){ const E = EU, v = I ? [I[0], I[1], I[2], 1] : [0, 0, 1, 0]; if (E.uI1.value.x === v[0] && E.uI1.value.y === v[1] && E.uI1.value.w === v[3] && E.uC1.value.equals(c)) return; E.uI0.value.copy(E.uI1.value); E.uC0.value.copy(E.uC1.value); E.uI1.value.set(...v); E.uC1.value.copy(c); E.uMix.value = 0; if (build.veil) build.veil.material.uniforms.uTint.value.copy(c); }, sheet(t){ EU.uT0.value = t; },
    lit(a){ for (let i = 0; i < 5; i++) thOn[i] = a[i] || 0; }, marks, themes, fan, size, update, hit, proj, get fanA(){ return fanAt; }, fans
  };
})();
