/* ---------- v224: «Слияние чёрных дыр» ----------
   Движение: постньютоновское сближение по орбите (2-е приближение), затем модель слияния и затухающий «звон» новой дыры с частотой
   и затуханием из подгонок Берти; масса и вращение итога — подгонки численных расчётов ◐. Решение считается один раз и лежит в текстуре.
   Картинка: луч каждого пикселя идёт шагами через поле обеих дыр (сумма двух шварцшильдовских отклонений ◐): за дырами гнётся
   настоящее небо, а золотая сетка внизу — поверхность, по которой бежит двухрукавная волна. Высота волны усилена, длина уменьшена —
   так и подписано. Единица — гравитационный радиус всей пары (GM/c²). Газ светится только у сверхмассивных дыр. */
const OBS_GW = [
  { id:"gw250114", nm:"GW250114", m1:33.6, m2:32.2, ly:1.3e9,
    sub:"Самый чистый сигнал за всю историю",
    lead:"14 января 2025 года. Две чёрные дыры примерно по 33 массы Солнца слились, и волна пришла к нам такой чёткой, что впервые удалось расслышать «звон» новорождённой дыры и проверить теорему Хокинга.",
    sci:["● Теорема Хокинга: общая площадь горизонтов не может уменьшиться. До слияния — около 240 000 км², после — почти 400 000.", "● Около трёх масс Солнца за доли секунды ушли в волны пространства-времени.", "● Новая дыра звенит, как колокол: форма быстро сглаживается, звук гаснет за сотые доли секунды."] },
  { id:"gw150914", nm:"GW150914", m1:35.6, m2:30.6, ly:1.4e9,
    sub:"Первая волна, которую услышали люди",
    lead:"14 сентября 2015 года два детектора LIGO дрогнули почти одновременно — на тысячную долю размера протона. Волна шла к нам больше миллиарда лет.",
    sci:["● Плечи детектора длиной 4 км изменились всего на несколько 10⁻¹⁸ метра.", "● За последние доли секунды звук взлетел примерно с 35 до 250 герц — его так и назвали: «чирп», чириканье.", "● В миг слияния мощность волн превысила свет всех звёзд наблюдаемой Вселенной."] },
  { id:"gw231123", nm:"GW231123", m1:137, m2:103, ly:null, lyT:"миллиарды св. лет, неточно",
    sub:"Самая тяжёлая пара из уверенно услышанных",
    lead:"Две дыры в сто с лишним Солнц каждая. Обычные звёзды таких не оставляют: возможно, эти дыры сами родились в прежних слияниях.",
    sci:["● Итоговая дыра — около 225 масс Солнца.", "◐ Обе дыры вращались почти с предельной скоростью — это намёк на то, что они уже сливались раньше.", "● Чем больше масса, тем ниже тон: детекторы успели услышать лишь последнюю десятую долю секунды."] },
  { id:"gw190814", nm:"GW190814", m1:23.2, m2:2.6, ly:8e8,
    sub:"Девять к одному: дыра и загадка",
    lead:"Дыра в 23 Солнца проглотила нечто в 2,6. Для нейтронной звезды это слишком много, для чёрной дыры — слишком мало. Что это было, не знает никто.",
    sci:["● Самая неравная пара среди первых открытий: почти 9 : 1.", "◐ Лёгкий участник — либо самая тяжёлая нейтронная звезда, либо самая лёгкая чёрная дыра.", "● При неравных массах волна слабее, а сближение длится дольше: посмотрите, сколько витков она делает."] },
  { id:"smbh", nm:"Сверхмассивные", m1:6e6, m2:4e6, ly:null, lyT:"ждём услышать", gas:1,
    sub:"Когда сливаются галактики",
    lead:"Сердца двух галактик, по нескольку миллионов Солнц каждое. Вокруг таких дыр есть газ, поэтому они светятся: у каждой свой диск, а вокруг пары — общее кольцо.",
    sci:["● Один виток здесь длится не доли секунды, а от трёх часов до получаса. Такие волны ловит не LIGO, а будущая космическая LISA — три аппарата в миллионах километров друг от друга.", "◐ Общий гул множества таких пар с 2023 года видят по сбоям в ходе пульсаров.", "◐ Как именно светится газ у пары дыр, пока известно только по расчётам."] }
];
const OBGW = (() => {
  const SUN = 4.925491e-6, KM = 1.476625, sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
  /* решение: время в единицах M, t = 0 — слияние */
  function solve(q){       // q = m2/m1 ≤ 1
    const eta = q/(1 + q)**2, w0 = Math.pow(10.6, -1.5), O = [], jf = clamp(3.4641*eta - 3.871*eta*eta + 4.028*eta**3, 0, .98), Mf = 1 + (Math.sqrt(8/9) - 1)*eta - .498*eta*eta, wr = (1.5251 - 1.1568*Math.pow(1 - jf, .1292))/Mf, Qf = .7 + 1.4187*Math.pow(1 - jf, -.499), tau = 2*Qf/wr;
    let x = Math.pow(w0, 2/3), t = 0, ph = 0; const c1 = 743/336 + 11/4*eta, c2 = 34103/18144 + 13661/2016*eta + 59/18*eta*eta, rate = x => 64/5*eta*Math.pow(x, 5)*Math.max(.35, 1 - c1*x + 4*Math.PI*Math.pow(x, 1.5) + c2*x*x);
    while (Math.pow(x, 1.5) < .095 && t < 60000){ const w = Math.pow(x, 1.5), dt = Math.min(2, .02*x/rate(x)); O.push([t, ph, w, x]); const x2 = x + rate(x)*dt*.5; ph += Math.pow(x2, 1.5)*dt; x += rate(x2)*dt; t += dt; }
    // слияние: частота плавно выходит на звон, расстояние — к нулю
    const w1 = Math.pow(x, 1.5), dw = 1.5*Math.sqrt(x)*rate(x), wR = wr/2, B = Math.max(5, (wR - w1)/(4*dw)*.42), tm = t + B*2.1, a1 = 1/x, tc = t;
    for (; t < tm + 150; t += .5){ const s = .5 + .5*Math.tanh((t - tm)/B), s0 = .5 + .5*Math.tanh((tc - tm)/B), w = w1 + (wR - w1)*(s - s0)/(1 - s0); ph += w*.5; O.push([t, ph, w, null, t]); }
    const T0 = O[0][0] - tm, T1 = O[O.length - 1][0] - tm, N = 2048, D = new Float32Array(N*4); let j = 0; const Ap = 1.0, am = 3.17*eta/.25*.25;
    for (let i = 0; i < N; i++){ const T = T0 + (T1 - T0)*i/(N - 1), tt = T + tm; while (j < O.length - 2 && O[j + 1][0] < tt) j++; const A = O[j], C = O[j + 1], f = (tt - A[0])/(C[0] - A[0]), p = A[1] + (C[1] - A[1])*f, w = A[2] + (C[2] - A[2])*f;
      const xx = Math.pow(w, 2/3), hi = xx/.36, h = T < 0 ? Math.min(1, hi*(1 - .0*T)) : Math.exp(-T/tau); let a = tt < tc ? 1/xx : a1*Math.pow(1 - sm(tc, tm + 2, tt), .8); if (T > 0) a = 0; const hh = T < 0 ? h + (1 - h)*Math.exp(-Math.pow(T/9, 2)) : h; D.set([p, hh, a, w], i*4); }
    return { T0, T1, N, D, eta, jf, Mf, wr, tau, at(T){ const u = clamp((T - T0)/(T1 - T0), 0, 1)*(N - 1), i = Math.min(N - 2, u | 0), f = u - i, g = k => D[i*4 + k] + (D[i*4 + 4 + k] - D[i*4 + k])*f; return { ph:T < T0 ? D[0] + (T - T0)*D[3] : g(0), h:g(1), a:g(2), w:g(3) }; } };
  }
  const FS = `precision highp float; uniform mat4 uIP, uCW; uniform sampler2D tM, tW; uniform mat3 uM; uniform vec3 uP1, uP2; uniform vec2 uRs; uniform vec4 uTT; uniform float uPx, uC, uAmp, uGas, uT, uSt, uA, uSky, uGr, uLift, uOr; varying vec2 vUv; ${OSKY.MAPV} ${OSKY.GRAIN}
    float n2(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); return mix(mix(hs(vec3(i, 1.0)), hs(vec3(i + vec2(1, 0), 1.0)), f.x), mix(hs(vec3(i + vec2(0, 1), 1.0)), hs(vec3(i + vec2(1, 1), 1.0)), f.x), f.y); }
    float f2(vec2 p){ return 0.5*n2(p) + 0.28*n2(p*2.1 + 3.0) + 0.15*n2(p*4.3 + 9.0) + 0.07*n2(p*8.7 + 17.0); }
    // волна в точке плоскости: фаза и сила берутся в тот момент, когда она отсюда вышла
    vec3 wave(vec2 p){ float r = length(p), t = uTT.x - r/uC, u = (t - uTT.y)/(uTT.z - uTT.y)*(uTT.w - 1.0); vec4 w; if (u <= 0.0){ w = texelFetch(tW, ivec2(0, 0), 0); w.x += (t - uTT.y)*w.w; } else { float i = min(floor(u), uTT.w - 2.0), f = min(u - i, 1.0); w = mix(texelFetch(tW, ivec2(int(i) & 1023, int(i) >> 10), 0), texelFetch(tW, ivec2((int(i) + 1) & 1023, (int(i) + 1) >> 10), 0), f); }
      float an = atan(p.y, p.x), c = 2.0*(an + w.x), k = w.y*smoothstep(1.5, 7.0, r)*(9.0/(r + 9.0)); return vec3(cos(c)*k, sin(c)*k, k); }
    float surf(vec2 p){ return -uLift + wave(p).x*uAmp; }
    vec4 plane(vec3 q, vec3 d, float dist){ vec3 w = wave(q.xz); float r = length(q.xz), fd = smoothstep(150.0, 30.0, r); if (fd <= 0.0) return vec4(0.0);
      // сетка дышит вместе с волной: клетки сжимаются и растягиваются поперёк хода
      vec2 e = q.xz/max(r, 0.01), n = vec2(-e.y, e.x), g = q.xz + e*w.y*0.55*uAmp + n*w.x*0.45*uAmp; float px = uPx*dist, ca = max(0.10, abs(d.y)), S = 2.0; vec2 wd = vec2(px)*mix(vec2(1.0), vec2(1.0/ca), abs(normalize(d.xz + 1.0e-5))); vec2 a = abs(fract(g/S - 0.5) - 0.5)*S, l = vec2(0.020) + wd*0.75; vec2 ln = exp(-a*a/(l*l))*min(vec2(1.0), 0.050/l + 0.10); float li = max(ln.x, ln.y)*smoothstep(0.9, 0.25, max(wd.x, wd.y)/S);
      float up = max(0.0, w.x)/max(0.02, w.z), dn = max(0.0, -w.x)/max(0.02, w.z), an = atan(q.z, q.x), st = f2(vec2(r*1.7 - uT*0.15, (an + r*0.12)*5.0)), fil = pow(f2(vec2(r*4.6, an*3.0 + r*0.30)), 2.0)*2.2;
      float A = w.z*uAmp; vec3 gold = vec3(1.0, 0.66, 0.30), silv = vec3(0.62, 0.76, 1.0); vec3 c = gold*li*(0.17 + 1.15*A*pow(up, 2.0) + 0.20*A) + silv*li*A*0.55*pow(dn, 2.0);
      c += gold*A*(pow(up, 5.0)*(0.10 + 0.42*st*st) + pow(up, 26.0)*(0.55 + 0.9*fil)) + silv*A*(pow(dn, 9.0)*0.075*(0.4 + st) + pow(dn, 40.0)*0.22*fil);
      return vec4(c*fd*uGr, clamp((0.05 + 0.25*A*up)*fd*uGr, 0.0, 0.6)); }
    // газ сверхмассивной пары: два малых диска, перемычка и общее кольцо; цвет — по температуре и доплеровскому сдвигу
    vec4 gas(vec3 q, vec3 d){ float R = length(q.xz), sum = 0.0; vec3 c = vec3(0.0); vec2 dv = normalize(d.xz + 1.0e-5);
      for (int i = 0; i < 2; i++){ vec2 p = q.xz - (i == 0 ? uP1.xz : uP2.xz); float rs = i == 0 ? uRs.x : uRs.y, r = length(p)/rs, ro = max(1.0, uA*0.36/rs); if (r < 1.0 || uA < 2.2) continue; float an = atan(p.y, p.x), k = smoothstep(1.6, 2.7, r)*smoothstep(ro*1.25, ro*0.65, r), om = 1.6/pow(max(r, 1.0), 1.5), tx = f2(vec2(r*2.3, (an + uT*om*1.7)*2.2 + r*0.8)), v = 0.55/sqrt(max(r, 1.5)); vec2 vt = vec2(-p.y, p.x)/max(length(p), 0.01)*uOr; float dp = pow(1.0/(1.0 + v*dot(vt, dv)), 3.0), T = pow(max(r, 1.0)/2.6, -0.75);
        float I = k*(0.35 + 1.3*tx*tx)*T*T*dp; c += mix(vec3(1.0, 0.40, 0.13), vec3(1.0, 0.88, 0.74), clamp(T*dp*0.55, 0.0, 1.0))*I*1.05; sum += k*0.85*(0.5 + tx); }
      float an = atan(q.z, q.x), a1 = atan(uP1.z, uP1.x), ph = an - a1 + (R - uA)*0.20*uOr; float ri = max(uA*1.55, 5.0), k = smoothstep(ri*0.90, ri*1.18, R)*smoothstep(ri*2.9, ri*1.2, R), sp = 0.5 + 0.5*cos(2.0*ph + 0.6), tx = f2(vec2(R*0.85, (an + uT*0.10*uOr)*3.0 + R*0.35)); float ht = smoothstep(ri*1.9, ri*0.95, R), I = k*(0.05 + 0.75*tx*tx + 0.30*sp*tx)*(0.32 + 1.1*ht); c += mix(vec3(0.80, 0.36, 0.15), vec3(1.0, 0.70, 0.42), ht)*I*0.72; sum += k*0.60*tx*(0.5 + 0.5*ht);
      float bd = smoothstep(ri*1.05, uA*0.5, R)*smoothstep(0.25, 1.0, R/uA*2.0)*pow(sp, 6.0)*step(1.5, uA); c += vec3(1.0, 0.56, 0.26)*bd*(0.25 + tx)*0.75; sum += bd*0.4;
      return vec4(c, clamp(sum, 0.0, 0.92))*uGas; }
    void main(){ vec4 pp = uIP*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 v = normalize(mat3(uCW)*(pp.xyz/pp.w)), x = uCW[3].xyz, C = vec3(0.0); float T = 1.0, trav = 0.0; bool hole = false; float jt = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); float s0 = x.y - surf(x.xz), g0 = x.y;
      for (int i = 0; i < 150; i++){ if (float(i) > uSt) break; vec3 r1 = x - uP1, r2 = x - uP2; float d1 = length(r1), d2 = length(r2); if (d1 < uRs.x*1.015 || d2 < uRs.y*1.015){ hole = true; break; } float dc = min(d1 - uRs.x*0.55, d2 - uRs.y*0.55), R = length(x); if (R > 75.0 && dot(x, v) > 0.0 && (x.y*v.y > 0.0 || R > 170.0)) break;
        float ds = clamp(dc*0.17, 0.018, 9.0); if (i == 0) ds *= 0.6 + 0.4*jt; if (R > 32.0 && dot(x, v) < 0.0) ds = max(ds, (R - 30.0)*0.8);
        vec3 h1 = cross(r1, v), h2 = cross(r2, v); vec3 a = -1.5*uRs.x*dot(h1, h1)*r1/(d1*d1*d1*d1*d1) - 1.5*uRs.y*dot(h2, h2)*r2/(d2*d2*d2*d2*d2); vec3 vm = v + a*ds*0.5, xn = x + vm*ds; r1 = x + v*ds*0.5 - uP1; r2 = x + v*ds*0.5 - uP2; d1 = length(r1); d2 = length(r2); h1 = cross(r1, vm); h2 = cross(r2, vm); a = -1.5*uRs.x*dot(h1, h1)*r1/(d1*d1*d1*d1*d1) - 1.5*uRs.y*dot(h2, h2)*r2/(d2*d2*d2*d2*d2); v = normalize(v + a*ds); trav += ds;
        if (uGas > 0.01 && g0*xn.y < 0.0){ vec3 q = mix(x, xn, g0/(g0 - xn.y)); vec4 g = gas(q, v); C += T*g.rgb; T *= 1.0 - g.a; } g0 = xn.y;
        if (abs(xn.y + uLift) < uAmp*1.3 + abs(v.y)*ds + 0.4){ float s1 = xn.y - surf(xn.xz); if (s0*s1 < 0.0 && uGr > 0.01){ vec3 a0 = x, b0 = xn; float fa = s0, fb = s1; vec3 q = mix(a0, b0, fa/(fa - fb)); for (int j = 0; j < 3; j++){ float f = q.y - surf(q.xz); if (f*fa > 0.0){ a0 = q; fa = f; } else { b0 = q; fb = f; } q = mix(a0, b0, fa/(fa - fb)); } vec4 g = plane(q, v, trav); C += T*g.rgb; T *= 1.0 - g.a; } s0 = s1; } else s0 = xn.y + uLift;
        x = xn; if (T < 0.02) break; }
      if (!hole){ vec3 d = normalize(uM*v); vec4 t = texture2D(tM, eq(d)); C += T*((t.rgb*0.62 + vec3(0.0016, 0.0020, 0.0042))*uSky + grain(d, t.a*0.8 + 0.12, uPx*0.75)*2.6*uSky); }
      gl_FragColor = vec4(C, 1.0); }`;
  function make(X){
    let F = null, fi = 0, S = null, M = null, q = 1, T = 0, play = 1, rate = 30, t0 = performance.now(), real = 0, cx = 1, lift = 3.6;
    let az = .18, el = .33, zo = 1, azT = .18, elT = .33, zoT = 1, held = 0, ctx = null, osc = null, amp = null, snd = false, last = null, kGas = 0;
    const rt = new THREE.WebGLRenderTarget(8, 8, { depthBuffer:false, stencilBuffer:false, type:X.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
    let tW = null; const u = { uIP:{ value:new THREE.Matrix4() }, uCW:{ value:new THREE.Matrix4() }, tM:{ value:X.map.texture }, tW:{ value:null }, uM:{ value:new THREE.Matrix3() }, uP1:{ value:new THREE.Vector3() }, uP2:{ value:new THREE.Vector3() }, uRs:{ value:new THREE.Vector2(1, 1) }, uTT:{ value:new THREE.Vector4() }, uPx:{ value:.001 }, uC:{ value:.36 }, uAmp:{ value:1 }, uGas:{ value:0 }, uT:{ value:0 }, uSt:{ value:110 }, uA:{ value:10 }, uSky:{ value:.85 }, uGr:{ value:1 }, uLift:{ value:lift }, uOr:{ value:1 } };
    const mat = V3D.mat(FS, u), show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ tV:{ value:rt.texture }, uP:{ value:new THREE.Vector2() } }, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader:`uniform sampler2D tV; uniform vec2 uP; varying vec2 vUv; void main(){ vec3 c = texture2D(tV, vUv).rgb, a = texture2D(tV, vUv + vec2(uP.x, 0.0)).rgb, b = texture2D(tV, vUv - vec2(uP.x, 0.0)).rgb, d = texture2D(tV, vUv + vec2(0.0, uP.y)).rgb, e = texture2D(tV, vUv - vec2(0.0, uP.y)).rgb; gl_FragColor = vec4(c*0.60 + (a + b + d + e)*0.10, 1.0); }` })); show.frustumCulled = false; show.renderOrder = -10; X.scn.add(show); X.sky.g.visible = false;
    M = OSKY.frame(262, -27, -58);          // за дырами — центр Млечного Пути
    const sec = () => (F.m1 + F.m2)*SUN;    // секунд в единице времени
    function setQ(v){ q = clamp(v, .08, 1); S = solve(q); if (tW) tW.dispose(); tW = new THREE.DataTexture(S.D, 1024, 2, THREE.RGBAFormat, THREE.FloatType); tW.minFilter = tW.magFilter = THREE.NearestFilter; tW.needsUpdate = true; u.tW.value = tW; u.uTT.value.set(T, S.T0, S.T1, S.N); T = clamp(T, S.T0, S.T1); }
    function pick(i){ fi = i; F = OBS_GW[i]; T = -1e9; setQ(F.m2/F.m1); T = S.T0; play = 1; real = 0; t0 = performance.now(); }
    const octs = () => { const f = S.at(-60).w/Math.PI/sec(); let n = 0; while (f*Math.pow(2, n) < 40) n++; return n; };
    function sound(on){ snd = on; if (on && !ctx){ ctx = new (window.AudioContext || window.webkitAudioContext)(); osc = ctx.createOscillator(); osc.type = "sine"; const o2 = ctx.createOscillator(); o2.type = "sine"; const g2 = ctx.createGain(); g2.gain.value = .22; osc.o2 = o2; amp = ctx.createGain(); amp.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400; osc.connect(amp); o2.connect(g2); g2.connect(amp); amp.connect(lp); lp.connect(ctx.destination); osc.start(); o2.start(); } if (ctx){ if (on) ctx.resume(); amp.gain.setTargetAtTime(0, ctx.currentTime, .05); } }
    const phys = () => { const r = S.at(T), s = sec(); return { t:T*s, f:r.w/Math.PI/s, km:r.a*(F.m1 + F.m2)*KM, v:Math.min(.99, r.a*r.w), T, a:r.a, slow:1/(rate*s), oct:octs() }; };
    return {
      pick, mats:[mat, show.material], get i(){ return fi; }, get S(){ return S; }, get T(){ return T; }, set T(v){ T = clamp(v, S.T0, S.T1); play = 0; real = 0; }, get k(){ return (T - S.T0)/(S.T1 - S.T0); }, get playing(){ return !!play; }, play(){ play = play ? 0 : 1; if (play && T >= S.T1 - 1) T = S.T0; },
      get q(){ return q; }, setQ(v){ const k = T/S.T0; setQ(v); T = T < 0 ? k*S.T0 : T; }, get snd(){ return snd; }, sound, phys, now(){ T = Math.max(S.T0, -.22/sec()); play = 1; real = 1; }, get real(){ return real; },
      top(){ elT = elT > 1.1 ? .33 : 1.38; }, get up(){ return elT > 1.1; }, earth(){}, 
      drag(dx, dy){ held = performance.now(); azT -= dx*.0052; elT = clamp(elT + dy*.004, .04, 1.5); }, wheel(d){ held = performance.now(); zoT = clamp(zoT*Math.exp(d), .38, 3.2); }, home(){ azT = az + ((.18 - az) % TAU); elT = .33; zoT = 1; },
      upd(t, dt, w, h, pr, asp){
        const s = sec(); if (play){ T += dt*(real ? Math.min(1/s, 1e5) : rate*(T < -40 ? 1 : T < 30 ? .62 : 1)); if (T >= S.T1){ if (real){ real = 0; play = 0; T = S.T1; } else T = S.T0; } }
        if (performance.now() - held > 5000) azT += dt*.030*Math.cos(t*.055); const e = 1 - Math.exp(-dt*5); az += (azT - az)*e; el += (elT - el)*e; zo += (zoT - zo)*e;
        const r = S.at(T), m1 = 1/(1 + q), m2 = q/(1 + q), b = T > 0 ? Math.exp(-T/S.tau) : 1, a = T < 0 ? r.a : 0, ph = r.ph; // после слияния — одна дыра; её дрожь — две половинки на малом, гаснущем расстоянии
        const mg = sm(-3, 3, T), osz = .62*b*mg, aa = a*(1 - mg) + osz, c = Math.cos(-ph), n = Math.sin(-ph), k1 = mg < 1 ? m2 : .5, w1 = m1*(1 - mg) + .5*S.Mf*mg, w2 = m2*(1 - mg) + .5*S.Mf*mg, d1 = aa*(m2*(1 - mg) + .5*mg), d2 = aa*(m1*(1 - mg) + .5*mg);
        u.uP1.value.set(c*d1, 0, n*d1); u.uP2.value.set(-c*d2, 0, -n*d2); u.uRs.value.set(2*w1, 2*w2); u.uTT.value.set(T, S.T0, S.T1, S.N); u.uA.value = aa; kGas += ((F.gas ? 1 : 0) - kGas)*(1 - Math.exp(-dt*3)); u.uGas.value = kGas; u.uSky.value = .85 - .33*kGas; u.uT.value = t % 600; u.uAmp.value = 1.45*Math.sqrt(4*S.eta); u.uM.value.setFromMatrix4(new THREE.Matrix4().copy(M).transpose());
        const cam = X.cam, fov = 38, R = 50*zo*Math.max(1, .64/asp); cam.fov = fov; cam.near = .1; cam.far = 800; cam.up.set(0, 1, 0); cam.position.set(R*Math.sin(az)*Math.cos(el), R*Math.sin(el), R*Math.cos(az)*Math.cos(el)); cam.lookAt(0, -1.6, 0); X.fit(); cam.updateMatrixWorld();
        if (snd && ctx){ const P = phys(), f = clamp(P.f*Math.pow(2, P.oct), 20, 3000), on = play ? 1 : 0; osc.frequency.setTargetAtTime(f, ctx.currentTime, real ? .002 : .03); osc.o2.frequency.setTargetAtTime(f*2, ctx.currentTime, real ? .002 : .03); amp.gain.setTargetAtTime(on*.32*Math.pow(r.h, 1.3)*(T > S.T1 - 8 ? 0 : 1), ctx.currentTime, real ? .003 : .04); }
        X.labs.begin(cam, w, h); X.labs.end(); return phys();
      },
      pre(k, w, h, l){ const f = [.92, .8, .66, .56, .5, .46, .42][l] || .42, W = Math.max(8, Math.round(w*k*f)), H = Math.max(8, Math.round(h*k*f)); if (rt.width !== W || rt.height !== H) rt.setSize(W, H); const cam = X.cam; u.uIP.value.copy(cam.projectionMatrixInverse); u.uCW.value.copy(cam.matrixWorld); u.uPx.value = 2*Math.tan(cam.fov*Math.PI/360)/H; u.uSt.value = l < 2 ? 130 : l < 4 ? 100 : 76; show.material.uniforms.uP.value.set(.7/W, .7/H); V3D.pass(X.rend, mat, rt); },
      free(){ if (ctx){ try { ctx.close(); } catch(e){} ctx = null; } X.scn.remove(show); show.geometry.dispose(); show.material.dispose(); mat.dispose(); rt.dispose(); if (tW) tW.dispose(); X.sky.g.visible = true; }
    };
  }
  return { make, solve };
})();
