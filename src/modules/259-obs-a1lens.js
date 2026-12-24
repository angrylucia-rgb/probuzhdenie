/* ---------- v229: «Линза в руках» ----------
   Далёкие галактики нарисованы один раз в две карты (ближние и дальние источники), дальше работает только уравнение линзы: пиксель неба θ
   показывает место β = θ − α(θ). α — для сплюснутой изотермической сферы (галактика) или суммы гало и членов (скопление).
   Дуги, кольца и кресты никто не рисует: они получаются сами. */
const OBS_LENS = [
  { id:"ring", nm:"Кольцо", lm:[10.8, 12.9], m0:12.05, fov:15, q:.96,
    sub:"Галактика становится лупой",
    lead:"Тяжёлая галактика гнёт пространство, и свет того, что за ней, обходит её со всех сторон. Поведите её рукой: когда далёкая галактика окажется точно позади, она развернётся в кольцо.",
    sci:["● Кольцо появляется, если источник, масса и наблюдатель стоят на одной прямой. Чуть в сторону — и кольцо рвётся на дуги.", "● Размер кольца говорит, сколько весит линза, вместе с тёмной материей: взвешивают свет, а не звёзды.", "● Линза — любая масса. У звезды вроде Солнца кольцо в тысячу с лишним раз меньше: доли угловой миллисекунды или около неё. Такое разрешают только связанные вместе телескопы."],
    tiles:[["масса", "от карлика до гиганта"], ["кольцо", "≈ 2 угловые секунды"]],
    tr:"То, что загораживает свет, может оказаться тем, что его собирает." },
  { id:"cross", nm:"Крест Эйнштейна", lm:[10.8, 12.6], m0:12.0, fov:9.5, q:.62, qso:1,
    sub:"Один квазар — четыре раза",
    lead:"Если масса не круглая, а вытянутая, яркая точка за ней распадается не в кольцо, а в крест: четыре изображения одного и того же квазара.",
    sci:["● Свет четырёх изображений идёт разными дорогами и приходит в разное время — разница от часов до месяцев.", "◐ По этой задержке измеряют скорость расширения Вселенной.", "● Сверхновую Рефсдаля увидели четырежды в 2014 году, а пятое её появление предсказали заранее — и дождались в декабре 2015-го."],
    tiles:[["изображений", "четыре, пятое не видно"], ["форма массы", "вытянутая"]],
    tr:"Одно и то же приходит к нам разными путями и в разное время. Узнать его — работа смотрящего." },
  { id:"clus", nm:"Скопление", lm:[13.6, 15.2], m0:14.55, fov:150, q:.8, cl:1,
    sub:"Тысяча галактик и то, чего не видно",
    lead:"Скопление — самая сильная линза природы. Галактики в нём видны, но держит их вместе невидимое: тёмной материи раз в шесть больше, чем обычной. Дуги вокруг выдают, где она лежит.",
    sci:["● Скопления работают как природные телескопы: с их помощью «Хаббл» и «Уэбб» разглядели отдельные звёзды на расстоянии больше 12 миллиардов световых лет.", "● По дугам строят карты тёмной материи.", "● В скоплении «Пуля» масса и горячий газ лежат в разных местах: тёмная материя прошла сквозь столкновение, а газ отстал."],
    tiles:[["масса", "сотни триллионов солнц"], ["дуги", "до минуты дуги"]],
    tr:"Невидимое узнают по тому, как оно меняет путь света." },
  { id:"find", nm:"Найди линзу", lm:[11.7, 12.3], m0:12, fov:58, q:.75, game:1,
    sub:"Одна из этих галактик — не такая",
    lead:"Перед вами кусочек глубокого неба. Одна из галактик на нём — линза: вокруг неё голубеют дуги чужого света. Коснитесь её. Остальные похожи, но обманывают: у них просто спиральные рукава или спутники.",
    sci:["● В ноябре 2026 года «Евклид» выпустил каталог сильных линз — больше, чем все найденные прежде вместе.", "● Кандидатов сначала отбирает программа, а потом их смотрят люди, в том числе тысячи добровольцев.", "● На миллион галактик приходится лишь несколько сотен таких линз или меньше."],
    tiles:[["каталог", "«Евклид», 2026"], ["ищут", "программа и люди"]],
    tr:"Глаз учится замечать не яркое, а чуть-чуть неправильное." }
];
const OBLENS = (() => {
  const sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
  const GAL = `${OSKY.HN}
    float n2(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); return mix(mix(hs(vec3(i, 7.0)), hs(vec3(i + vec2(1, 0), 7.0)), f.x), mix(hs(vec3(i + vec2(0, 1), 7.0)), hs(vec3(i + vec2(1, 1), 7.0)), f.x), f.y); }
    float f2(vec2 p){ return 0.5*n2(p) + 0.27*n2(p*2.1 + 3.0) + 0.15*n2(p*4.3 + 9.0) + 0.08*n2(p*8.7 + 17.0); }
    // галактика: p — в её радиусах, s — четыре случайных числа; вид: спираль, эллипс, ребром, клочковатая
    vec3 gal(vec2 p, vec4 s, float ty){ float an = s.x*6.2832, c = cos(an), n = sin(an); p = vec2(p.x*c - p.y*n, p.x*n + p.y*c); if (dot(p, p) > 16.0) return vec3(0.0); vec3 o = vec3(0.0);
      if (ty < 0.36){ float q = mix(0.30, 0.95, s.y); vec2 d = vec2(p.x, p.y/q); float r = length(d), a = atan(d.y, d.x), w = (s.z > 0.5 ? 1.0 : -1.0)*(2.2 + 1.6*s.w), arm = 0.5 + 0.5*cos(2.0*(a - w*log(r + 0.08)) + 2.6*(f2(d*2.2 + s.xy*50.0) - 0.5)); float cl = f2(d*4.6 + s.yz*70.0), disk = exp(-r*2.3)*(0.30 + 1.7*pow(arm, 2.2)*(0.35 + 1.1*cl)); vec3 bl = mix(vec3(0.42, 0.62, 1.0), vec3(0.70, 0.80, 1.0), s.w), yl = vec3(1.0, 0.80, 0.52); o = bl*disk*1.1 + yl*(exp(-r*r*26.0)*1.7 + exp(-r*6.0)*0.55); o += vec3(1.0, 0.36, 0.50)*pow(cl, 7.0)*arm*exp(-r*2.0)*4.0; o *= 1.0 - 0.45*smoothstep(0.5, 0.72, f2(d*3.6 + s.zw*40.0))*exp(-r*1.6); }
      else if (ty < 0.62){ float q = mix(0.55, 1.0, s.y), r = length(vec2(p.x, p.y/q)); o = mix(vec3(1.0, 0.66, 0.36), vec3(1.0, 0.84, 0.62), s.z)*(exp(-6.6*(pow(r + 0.002, 0.33) - 0.42))*0.42); o = min(o, vec3(2.4, 1.9, 1.4)); }
      else if (ty < 0.78){ float q = 0.13 + 0.08*s.y, r = length(vec2(p.x, p.y/q)), b = length(vec2(p.x, p.y/0.55)); o = mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.76, 0.50), s.z)*exp(-r*2.6)*1.3 + vec3(1.0, 0.80, 0.55)*exp(-b*b*40.0)*1.4; o *= 1.0 - 0.75*exp(-p.y*p.y*900.0)*smoothstep(1.0, 0.2, abs(p.x))*(0.5 + f2(p*vec2(6.0, 20.0) + s.xy*30.0)); }
      else { float r = length(p), k = f2(p*2.6 + s.xy*80.0), kn = pow(f2(p*5.0 + s.zw*60.0), 3.0); o = mix(vec3(0.38, 0.60, 1.0), vec3(0.72, 0.62, 1.0), s.w)*exp(-r*2.5)*(0.25 + 6.5*kn + 0.9*k); }
      return o*smoothstep(4.0, 2.4, length(p)); }`;
  // карта источников: плитка неба, повторяется без швов
  const BAKE = `precision highp float; varying vec2 vUv; uniform float uSd, uRd; ${GAL}
    void main(){ vec3 c = vec3(0.0); for (int L = 0; L < 3; L++){ float n = L == 0 ? 7.0 : L == 1 ? 17.0 : 41.0, sz = L == 0 ? 0.30 : L == 1 ? 0.26 : 0.22, br = L == 0 ? 1.0 : L == 1 ? 0.72 : 0.46; vec2 g = vUv*n, i = floor(g), f = g - i;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 q = vec2(x, y), j = mod(i + q, n); vec3 k = vec3(j, float(L)*13.0 + uSd); vec4 s = vec4(hs(k), hs(k + 31.0), hs(k + 67.0), hs(k + 101.0)); if (hs(k + 151.0) > (L == 0 ? 0.62 : 0.80)) continue; vec2 o = vec2(hs(k + 211.0), hs(k + 251.0)); float R = sz*mix(0.30, 1.0, pow(hs(k + 307.0), 1.7)); c += gal((f - q - o)/R, s, hs(k + 359.0))*br*mix(0.5, 1.15, hs(k + 401.0)); } }
      c = mix(c, c*vec3(1.25, 0.72, 0.46), uRd); gl_FragColor = vec4(sqrt(clamp(c*0.25, 0.0, 1.0)), 1.0); }`;
  const FS = `precision highp float; varying vec2 vUv; uniform sampler2D tA, tB; uniform vec4 uV; uniform vec2 uL, uSh, uQs; uniform vec4 uM; uniform float uOn, uMs, uAs, uPx, uGm, uT, uQk, uHit; uniform vec4 uG[16]; uniform vec4 uH[16]; uniform int uNg; ${GAL}
    vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x*c + p.y*s, -p.x*s + p.y*c); }
    // сплюснутая изотермическая сфера с маленьким ядром (Корман)
    vec2 sie(vec2 p, float b, float q, float a, float rc){ p = rot(p, a); q = min(q, 0.985); float f = sqrt(1.0 - q*q), w = sqrt(q*q*(rc*rc + p.x*p.x) + p.y*p.y); vec2 d = b*sqrt(q)/f*vec2(atan(f*p.x/(w + rc)), atanh(clamp(f*p.y/(w + q*q*rc), -0.9999, 0.9999))); return rot(d, -a); }
    vec2 defl(vec2 t){ vec2 a = vec2(0.0); if (uGm < 0.5 || uGm > 1.5){ a = sie(t - uL, uM.x, uM.y, uM.z, uM.w); }
      if (uGm > 0.5 && uGm < 1.5){ a = sie(t - uL, uM.x*0.74, uM.y, uM.z, uM.w) + sie(t - uL - uM.x*vec2(0.95, 0.42), uM.x*0.30, 0.8, 1.1, uM.w*0.7); for (int i = 0; i < 16; i++){ if (i >= uNg) break; vec2 d = t - uL - uG[i].xy*uM.x; a += d/sqrt(dot(d, d) + 0.02)*uG[i].z*uM.x*0.055; } }
      return a*uOn; }
    vec3 src(sampler2D s, vec2 b, vec2 dx, vec2 dy, float k){ vec3 c = textureGrad(s, b*uV.w + uSh*k, dx*uV.w, dy*uV.w).rgb; return c*c*4.6; }
    void main(){ vec2 t = (vUv*2.0 - 1.0)*uV.xy; vec2 a = defl(t), b1 = t - a, b2 = t - a*1.12; vec2 e = vec2(uPx, 0.0); vec2 ax = defl(t + e.xy), ay = defl(t + e.yx); vec2 dx = e.xy - (ax - a), dy = e.yx - (ay - a); float det = abs(dx.x*dy.y - dx.y*dy.x)/(uPx*uPx), mu = 1.0/max(det, 0.02);
      vec3 c = src(tB, b2*0.8 + 0.37, dx*0.8, dy*0.8, 0.7)*0.55 + src(tA, b1, dx, dy, 1.0); 
      if (uQk > 0.0){ vec2 d = b1 - uQs; float s = 0.035, r2 = dot(d, d); c += vec3(0.78, 0.88, 1.0)*uQk*(exp(-r2/(s*s))*9.0 + 0.05*exp(-r2/(s*s*30.0))); vec2 g = rot(d, 0.7); c += vec3(0.60, 0.70, 1.0)*0.35*exp(-length(vec2(g.x, g.y*1.6))*5.5)*uQk; }
      if (uQk < 0.0){ vec2 d = b1 - uQs; c += uGm > 1.5 ? gal(rot(d, 0.3)/0.50, vec4(0.2, 0.8, 0.7, 0.2), 0.9)*vec3(0.80, 1.0, 1.25)*0.80*uOn : gal(rot(d, 0.3)/0.80, vec4(0.2, 0.62, 0.7, 0.35), 0.1)*vec3(0.85, 1.0, 1.15)*1.5; }
      // сами линзы: их свет лежит на небе как есть
      vec3 lg = vec3(0.0); if (uGm < 0.5 || uGm > 1.5){ vec2 d = rot(t - uL, uM.z); float r = length(vec2(d.x, d.y/mix(uM.y, 1.0, 0.25)))/(uM.x*(uGm > 1.5 ? 0.62 : 0.50)); lg += vec3(1.0, 0.72, 0.42)*min(2.4, exp(-5.2*(pow(r*0.45 + 0.002, 0.33) - 0.52))*0.30); }
      if (uGm > 0.5){ for (int i = 0; i < 16; i++){ if (i >= uNg) break; vec2 d = t - (uGm < 1.5 ? uL + uG[i].xy*uM.x : uG[i].xy); float R = uGm < 1.5 ? uM.x*uG[i].z*0.24 : uG[i].z; if (dot(d, d) < R*R*16.0) lg += gal(d/R, uH[i], uG[i].w)*(uGm < 1.5 ? 1.05 : 0.9); } }
      if (uGm > 0.5 && uGm < 1.5){ float r = length(rot(t - uL, uM.z)*vec2(1.0, 1.25))/uM.x; lg += vec3(1.0, 0.74, 0.48)*0.055*exp(-r*2.6); }
      c += lg;
      // «где масса»: лёгкая дымка по плотности и тонкая золотая линия, вдоль которой свет усилен сильнее всего
      if (uMs > 0.01){ float h = uPx*3.0; vec2 a1 = defl(t + vec2(h, 0.0)), a2 = defl(t + vec2(0.0, h)); float kap = max(0.0, 0.5*((a1.x - a.x) + (a2.y - a.y))/h); float sg = dx.x*dy.y - dx.y*dy.x, g = sg/(uPx*uPx); float wd = fwidth(g) + 1.0e-4, ln = exp(-pow(g/(wd*1.3), 2.0)); c = mix(c, c*0.55, uMs) + uMs*(vec3(0.34, 0.46, 0.80)*0.42*(1.0 - exp(-kap*0.8)) + vec3(1.0, 0.72, 0.34)*0.75*ln*smoothstep(6.0, 2.0, wd)); }
      if (uHit > 0.0){ float r = length(t - uL)/uM.x; c += vec3(1.0, 0.76, 0.40)*uHit*0.30*exp(-pow((r - 2.3)/0.05, 2.0)); }
      vec2 vg = vUv - 0.5; c *= 1.0 - 0.35*dot(vg, vg)*2.0; gl_FragColor = vec4(c*0.95 + vec3(0.0030, 0.0034, 0.0060), 1.0); }`;
  function make(X){
    const V2 = (x, y) => new THREE.Vector2(x, y), sh = OBFALL.SHOW(X), Z = mobile ? 2048 : 4096, bake = (sd, rd) => { const rt = new THREE.WebGLRenderTarget(Z, Z, { depthBuffer:false, stencilBuffer:false, minFilter:THREE.LinearMipmapLinearFilter, magFilter:THREE.LinearFilter, wrapS:THREE.RepeatWrapping, wrapT:THREE.RepeatWrapping, generateMipmaps:true }); rt.texture.anisotropy = 4; const m = V3D.mat(BAKE, { uSd:{ value:sd }, uRd:{ value:rd } }); V3D.pass(X.rend, m, rt); m.dispose(); return rt; };
    const A = bake(3, 0), B = bake(19, .75), ar = n => Array.from({ length:n }, () => new THREE.Vector4());
    const u = { tA:{ value:A.texture }, tB:{ value:B.texture }, uV:{ value:new THREE.Vector4(1, 1, 0, .03) }, uL:{ value:V2(0, 0) }, uSh:{ value:V2(0, 0) }, uQs:{ value:V2(0, 0) }, uM:{ value:new THREE.Vector4(1, .8, .5, .03) }, uOn:{ value:1 }, uMs:{ value:0 }, uAs:{ value:1 }, uPx:{ value:.01 }, uGm:{ value:0 }, uT:{ value:0 }, uQk:{ value:0 }, uHit:{ value:0 }, uG:{ value:ar(16) }, uH:{ value:ar(16) }, uNg:{ value:0 } };
    const mat = V3D.mat(FS, u); X.scn.add(sh.m); X.sky.g.visible = false; const off = V2(0, 0); let fld = 1, st = {}, i = 0, O = OBS_LENS[0], lm = 12, on = 1, onT = 1, ms = 0, msT = 0, x = 0, y = 0, xT = 0, yT = 0, zo = 1, zoT = 1, held = -1e9, hx = 1, hy = 1, cx = 0, cy = 0, seed = 5, found = 0, msg = 0, tries = 0, zg = 0;
    const rnd = () => { seed = (seed*16807) % 2147483647; return seed/2147483647; }, thE = () => 2.03*Math.sqrt(Math.pow(10, lm - 12));
    function field(){ const G = u.uG.value, H = u.uH.value; if (O.cl){ u.uNg.value = 16; seed = 77; for (let k = 0; k < 16; k++){ const r = k ? .16 + 1.5*Math.pow(rnd(), 1.1) : 0, a = rnd()*TAU; G[k].set(r*Math.cos(a), r*Math.sin(a)*.8, k ? .45 + .8*Math.pow(rnd(), 2) : 2.3, .5); H[k].set(rnd(), rnd(), rnd(), rnd()); } }
      else if (O.game){ u.uNg.value = 15; const P = []; found = tries = msg = 0; let k = 0, g = 0; const fx = O.fov*.5*.86, fy = fx/Math.max(.45, X.free.asp)*.92; while (k < 16 && g++ < 900){ const px = (rnd()*2 - 1)*fx, py = (rnd()*2 - 1)*fy; if (P.some(q => Math.hypot(q[0] - px, q[1] - py) < Math.min(8.5, fy*.42))) continue; P.push([px, py]); if (k < 15){ const t = rnd(); G[k].set(px, py, 1.0 + 1.5*rnd(), t < .5 ? .1 : t < .72 ? .5 : t < .88 ? .7 : .9); H[k].set(rnd(), rnd(), rnd(), rnd()); } else { x = xT = px; y = yT = py; } k++; } if (P.length < 16){ x = xT = 0; y = yT = 0; } const a = rnd()*TAU, q = .55 + .45*rnd(); u.uQs.value.set(x + q*Math.cos(a), y + q*Math.sin(a)); u.uM.value.z = rnd()*3; } else u.uNg.value = 0; }
    function pick(n){ i = n; O = OBS_LENS[n]; lm = O.m0; on = onT = 1; ms = msT = 0; zo = zoT = 1; zg = 0; held = -1e9; x = y = xT = yT = 0; u.uGm.value = O.cl ? 1 : O.game ? 2 : 0; u.uQs.value.set(0, 0); u.uM.value.z = .5; if (O.game) seed = 1 + Math.floor(Math.random()*1e6); fld = 1; }
    const toW = (px, py) => { const w = X.wh[0], h = X.wh[1], cxp = X.free.x0/2 + w/2, cyp = (X.free.y0 + X.free.y1)/2; return [(px - cxp)/w*2*hx, -(py - cyp)/h*2*hy]; };
    return { mats:[mat, sh.m.material], pick, get i(){ return i; }, get lm(){ return lm; }, set lm(v){ lm = v; }, get on(){ return onT; }, flip(){ onT = onT ? 0 : 1; }, get mass(){ return msT; }, showMass(){ msT = msT ? 0 : 1; }, next(){ found = 0; zg = 0; zoT = 1; msT = 0; field(); }, get found(){ return found; },
      grab(px, py){ if (O.game) return false; held = performance.now(); return true; }, pull(px, py, dx, dy){ held = performance.now(); xT = clamp(xT + dx/X.wh[0]*2*hx, -hx*.9, hx*.9); yT = clamp(yT - dy/X.wh[1]*2*hy, -hy*.9, hy*.9); }, drop(){},
      drag(){}, tap(px, py){ if (!O.game || found) return; const [a, b] = toW(px, py); if (Math.hypot(a - x, b - y) < Math.max(3.4, hx*.05)){ found = 1; msg = 1; zoT = .24; zg = 1; msT = 0; } else { tries++; msg = -1; } },
      wheel(d){ zoT = clamp(zoT*Math.exp(d), .18, 1.8); }, home(){ if (!O.game){ xT = yT = 0; } zoT = found ? .24 : 1; }, see(a, b, c, d){ held = 1e12; if (a != null) x = xT = a; if (b != null) y = yT = b; if (c != null) lm = c; if (d != null) zo = zoT = d; },
      upd(t, dt, w, h, pr, asp){
        X.wh = [w, h]; if (fld){ fld = 0; field(); } const e = 1 - Math.exp(-dt*6), e2 = 1 - Math.exp(-dt*2.6); if (performance.now() - held > 7000 && !O.game){ const q = t*.21, A = O.cl ? .16 : .13; xT = O.fov*A*Math.sin(q)*.8; yT = O.fov*A*.45*Math.sin(q*1.7 + .6); } x += (xT - x)*e*.5; y += (yT - y)*e*.5; zo += (zoT - zo)*e2; on += (onT - on)*e2; ms += (msT - ms)*e2; zg += ((found ? 1 : 0) - zg)*e2;
        const W = O.fov*.5*zo*(O.game ? 1 : Math.max(1, .0 + 1/Math.max(.62, Math.min(1, X.free.asp)))), fw = X.free.w, sc = W/fw; hx = sc; hy = sc*h/w; if (hy*X.free.h < W*.55 && !O.game){ const q = W*.55/(hy*X.free.h); hx *= q; hy *= q; }
        // поле зрения сдвинуто от панели, а в игре после находки — наезд на линзу
        const ox = X.free.x0/w*hx, oy = (1 - (X.free.y0 + X.free.y1)/h)*hy, gx = x*zg, gy = y*zg; cx = gx; cy = gy; u.uV.value.set(hx, hy, 0, O.cl ? 1/112 : O.game ? 1/64 : 1/30);
        const L = u.uL.value.set(x - gx + ox, y - gy + oy); L.x = x + ox - gx; u.uSh.value.set((gx - ox)*u.uV.value.w, (gy - oy)*u.uV.value.w); const th = thE(); u.uM.value.x = th; u.uM.value.y = O.q; u.uM.value.w = O.cl ? th*.10 : .02; u.uOn.value = on; u.uMs.value = ms; u.uQk.value = O.qso ? 1 : O.cl ? 0 : -1; u.uHit.value = zg*.0;
        if (O.game){ const a = u.uQs.value; if (!a.o) a.o = 1; } st = { th, on:onT, found, msg, tries, off:Math.hypot(x, y)/th }; off.set(ox - gx, oy - gy); return st; },
      pre(kk, w, h, l){ const f = [1, 1, .9, .8, .7, .62, .55][l] || .55; u.uPx.value = 2*hy/(h*kk*f); if (O.game) shift(1); else if (!O.cl) u.uQs.value.set(off.x, off.y); sh.pass(mat, kk, w, h, f); if (O.game) shift(-1); },
      free(){ sh.free(); mat.dispose(); A.dispose(); B.dispose(); X.sky.g.visible = true; } };
    // в игре галактики лежат на небе: сдвигаем их вместе с полем зрения
    function shift(s){ const G = u.uG.value; for (let k = 0; k < u.uNg.value; k++){ G[k].x += off.x*s; G[k].y += off.y*s; } u.uQs.value.x += off.x*s; u.uQs.value.y += off.y*s; }
  }
  return { make, GAL };
})();
