/* ---------- v225: «Звезда, разорванная чёрной дырой» ----------
   Звезда — облако частиц. До приливного предела она летит целиком и вытягивается; на пределе связь рвётся («замороженная» модель:
   у каждой частицы остаётся её место и скорость), и дальше каждая летит сама в поле дыры (потенциал Пачиньского — Виты: он даёт и поворот
   орбиты, и захват). Половина связана и возвращается, половина улетает. Единицы: приливный радиус и время свободного падения на нём.
   Дыра, её тень и диск — трассировка лучей из 259-obs-6fall.js; размеры дыры и орбиты верны между собой, звезда увеличена. */
const OBS_TDE = [
  { id:"full", nm:"Разорвана", M:1e6, rp:.80, tint:0,
    sub:"Звезда становится нитью",
    lead:"Звезда вроде Солнца пролетает мимо дыры в миллион солнечных масс. Ближнюю сторону тянет сильнее дальней — и на приливном пределе звезда перестаёт держать себя. Через несколько часов вместо шара — светящаяся лента.",
    sci:["● Примерно половина вещества улетает навсегда, со скоростью до 10 000 км/с. Другая половина возвращается и падает на дыру.", "● Возвращение идёт по закону: поток слабеет как время в степени −5/3. По этой кривой такие вспышки и узнают.", "◐ Как именно газ скручивается в диск — считают до сих пор: струя врезается сама в себя и разогревается."],
    tiles:[["масса дыры", "1 млн солнц"], ["приливный предел", "100 радиусов Солнца"]],
    tr:"Ничто не исчезло. Вещество звезды стало светом, диском и облаком, которое однажды войдёт в новые звёзды." },
  { id:"part", nm:"Уцелевшая", M:1e6, rp:1.32, tint:0,
    sub:"Прошла чуть дальше — и осталась собой",
    lead:"Та же звезда, но чуть большее расстояние. Дыра срывает только внешние слои, а плотное ядро собирается снова и летит дальше, похудев.",
    sci:["● Такие звёзды известны: вспышка ASASSN-14ko повторяется примерно каждые 114 дней — вероятно, дыра на каждом витке отщипывает от звезды понемногу ◐.", "● Граница резкая: сдвиньте ползунок «близко — далеко» на волос, и судьба звезды меняется.", "◐ Уцелевшая звезда распухает и вращается быстрее прежнего."],
    tiles:[["масса дыры", "1 млн солнц"], ["теряет", "часть оболочки"]],
    tr:"Иногда встреча с огромным меняет, но не разрушает. Всё решает расстояние." },
  { id:"whole", nm:"Проглочена целиком", M:3e8, rp:.80, tint:0,
    sub:"Самые большие дыры едят тихо",
    lead:"Дыра в триста миллионов Солнц. У неё такой огромный горизонт, что приливный предел лежит уже внутри. Звезда переходит край целой — и снаружи не видно почти ничего.",
    sci:["● Чем больше дыра, тем слабее прилив у её края. Для звезды вроде Солнца граница — около ста миллионов масс Солнца.", "● Поэтому вспышки разорванных звёзд выдают именно небольшие дыры в сердцах тихих галактик.", "◐ Если дыра очень быстро вращается, граница сдвигается, и вспышка возможна при большей массе."],
    tiles:[["масса дыры", "300 млн солнц"], ["вспышка", "нет"]],
    tr:"Самое сильное часто происходит без шума." },
  { id:"wd", nm:"Белый карлик и струя", M:1e4, rp:.72, tint:1,
    sub:"Загадка 2 июля 2025 года",
    lead:"В июле 2025 года гамма-телескопы поймали вспышку, которая повторялась почти сутки: обычные длятся секунды или минуты. Одно из объяснений — дыра средней массы разорвала белый карлик, крошечную сверхплотную звезду.",
    sci:["◐ Событие называют GRB 250702B и EP250702a. Белый карлик — лишь одна из версий: спорят и о массе дыры, и о самой звезде.", "● Белый карлик размером с Землю, а массой почти с Солнце: разорвать его может только сравнительно небольшая дыра — крупная проглотит целиком.", "● Часть вещества дыра выбросила узкой струёй почти со скоростью света, и струя смотрела на нас."],
    tiles:[["масса дыры", "≈ 10 тыс. солнц ◐"], ["вспышка", "около суток"]],
    tr:"Самые короткие послания Вселенной иногда рассказывают самые длинные истории." }
];
const OBTDE = (() => {
  const N = 9000, V = (x, y, z) => new THREE.Vector3(x, y, z);
  function make(X){
    const sh = OBFALL.SHOW(X), u = { ...OBFALL.uni(X), tD:{ value:null }, uH:{ value:new THREE.Vector4(0, 0, 0, 0) }, uTi:{ value:0 }, uJ:{ value:0 } }; X.scn.add(sh.m); X.sky.g.visible = false;
    const FS = `precision highp float; uniform mat4 uIP, uCW; uniform vec3 uP; uniform float uR, uBt, uEx, uPx, uTi, uJ; uniform vec4 uH; uniform sampler2D tD; varying vec2 vUv; ${OBFALL.UN} ${OBFALL.HOLE}
      void main(){ vec4 pp = uIP*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 n = normalize(mat3(uCW)*(pp.xyz/pp.w)); vec3 c = hole(uP, uR, uBt, n).rgb;
        vec4 d = texture2D(tD, vUv); float D = d.r + d.g, k = 1.0 - exp(-D*1.5), fb = d.r/max(D, 1.0e-4); vec3 a = mix(vec3(0.26, 0.42, 0.86), vec3(1.0, 0.50, 0.17), fb), hi = mix(vec3(0.80, 0.90, 1.0), vec3(1.0, 0.86, 0.62), fb); a = mix(a, vec3(0.62, 0.78, 1.0), uTi*0.65); hi = mix(hi, vec3(0.90, 0.95, 1.0), uTi*0.8);
        c = c*(1.0 - 0.55*k) + a*k*0.62 + hi*(1.0 - exp(-D*0.16))*1.5 + vec3(1.0, 0.90, 0.78)*d.b*0.9;
        // свечение вокруг вспышки: горячий газ, поднятый с диска
        vec3 hd = -uP; float ca = dot(n, hd), th = length(cross(n, hd))*uR; if (ca > 0.0){ c += uH.rgb*uH.w*(0.50/(1.0 + pow(th/uDk.y*1.6, 2.2)) + 0.05*exp(-th/uDk.y*0.22)); }
        if (uJ > 0.001){ // струя: ближайшее расстояние луча до оси — мягкий расходящийся свет
          vec3 o = uP*uR; float dn = n.y, q = 1.0 - dn*dn, s = (dot(o, -n) + o.y*dn)/max(q, 1.0e-3); vec3 p = o + n*max(s, 0.0); float y = abs(p.y), rr = length(p.xz), w = 1.2 + y*0.055; float kn = 0.55 + 0.45*fq(vec3(y*0.045 - uT*0.020, 3.0, rr/w)); c += mix(vec3(0.75, 0.86, 1.0), vec3(0.50, 0.55, 1.0), smoothstep(0.0, 160.0, y))*uJ*kn*exp(-rr*rr/(w*w))*exp(-y/150.0)*smoothstep(3.0, 14.0, y)*1.3; }
        gl_FragColor = vec4(c*uEx, 1.0); }`;
    const mat = V3D.mat(FS, u);
    /* облако: вытянутые мягкие мазки вдоль ленты, складываются в буфер плотности */
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new THREE.InstancedBufferAttribute(new Float32Array(N*4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(N*4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(N*4), 4); [A, B, C].forEach(a => a.setUsage(THREE.DynamicDrawUsage)); g.setAttribute("iA", A); g.setAttribute("iB", B); g.setAttribute("iC", C); g.instanceCount = N;
    const pm = new THREE.ShaderMaterial({ uniforms:{ uA:{ value:1 }, uPy:{ value:.002 }, uK:{ value:1 }, uE:{ value:V(0, 0, 1) }, uD:{ value:100 } }, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader:`attribute vec4 iA, iB, iC; uniform float uA, uPy, uK, uD; uniform vec3 uE; varying vec2 vQ; varying vec4 vC;
        // свет от частицы за дырой огибает её: главный образ точечной линзы
        vec3 len(vec3 p){ float z = -dot(p, uE); if (z <= 0.0) return p; vec3 q = p + uE*z; float b = length(q); if (b < 1.0e-4) return p; float t = 4.0*z*uD/(uD + z), bb = (b + sqrt(b*b + 4.0*t))*0.5; return q/b*bb - uE*z; }
        void main(){ vC = vec4(0.0); if (iC.w <= 0.0){ gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; } vec3 c0 = len(iA.xyz), c1 = len(iA.xyz + iB.xyz); vec4 a = projectionMatrix*viewMatrix*vec4(c0, 1.0), b = projectionMatrix*viewMatrix*vec4(c1, 1.0); if (a.w < 0.1 || b.w < 0.1){ gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; }
          vec2 s = a.xy/a.w*vec2(uA, 1.0), e = b.xy/b.w*vec2(uA, 1.0) - s; float w = iA.w*projectionMatrix[1][1]/a.w, L = length(e); vec2 d = L > 1.0e-6 ? e/L : vec2(1.0, 0.0); float w1 = max(w, uPy*1.5), l1 = max(L, w1); vQ = position.xy*2.2; vec2 p = s + (d*position.x*l1 + vec2(-d.y, d.x)*position.y*w1)*2.2; gl_Position = vec4(p/vec2(uA, 1.0), 0.0, 1.0);
          float m = iC.w*uK/(w1*l1); vC = vec4(iC.xyz*m, 0.0); }`,
      fragmentShader:`varying vec2 vQ; varying vec4 vC; void main(){ float r = dot(vQ, vQ); if (r > 4.8) discard; gl_FragColor = vec4(vC.rgb*exp(-r*1.0), 1.0); }` });
    const mesh = new THREE.Mesh(g, pm), sc = new THREE.Scene(); mesh.frustumCulled = false; sc.add(mesh); const rd = new THREE.WebGLRenderTarget(8, 8, { depthBuffer:false, stencilBuffer:false, type:X.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter }); u.tD.value = rd.texture;
    const SK = OSKY.frame(250, -40, 35), MT = new THREE.Matrix4().copy(SK).transpose();
    // частицы
    const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N), ox = new Float32Array(N), oy = new Float32Array(N), oz = new Float32Array(N), st = new Uint8Array(N), ap = new Uint8Array(N), br = new Float32Array(N), eb = new Float32Array(N), ord = new Uint32Array(N), RS = .10;
    const tg = V(0, 0, 0), ce = V(0, 0, 0); let oS = 1, Rm = 0, ret = 0, i = 0, O = OBS_TDE[0], mass = 1e6, rp = .8, rg = 1/47, rtg = 47, t = 0, play = 1, rel = false, cx = 0, cz = 0, cu = 0, cw = 0, gone = false, Md = 0, Lum = 0, idle = 0, keep = 0, nB = 0, sw = 0, tRel = 0, pk = 0;
    let az = .35, el = .50, azT = .35, elT = .50, zo = 1, zoT = 1, dist = 3.7, held = 0;
    const rng = (() => { let s = 7; return () => { s = (s*16807) % 2147483647; return s/2147483647; }; })();
    // шар с плотным ядром; порядок в ленте задаётся позже, по энергии
    for (let j = 0; j < N; j++){ const q = Math.pow(rng(), .62)*Math.pow(rng(), .12), a = rng()*TAU, c = rng()*2 - 1, s = Math.sqrt(1 - c*c); ox[j] = q*s*Math.cos(a)*RS; oy[j] = q*c*RS; oz[j] = q*s*Math.sin(a)*RS; }
    const acc = r => { const d = Math.max(.02*rg, r - 2*rg); return 1/(d*d*r); };
    function restart(){ rg = O.tint ? 1/12*Math.pow(mass/1e4, 2/3) : Math.pow(mass/1e6, 2/3)/47; rtg = 1/rg; t = 0; rel = gone = false; Md = Lum = idle = nB = sw = pk = 0; ret = Rm = 0; ce.set(0, 0, 0); st.fill(0); ap.fill(0); br.fill(1); for (let j = 0; j < N; j++) ord[j] = j;
      oS = Math.max(1, .5/(RS*rtg)); const r0 = Math.max(3.3, 15/rtg), L = Math.sqrt(2*rp), v = Math.sqrt(2/(r0 - 2*rg)), vt = Math.min(v*.98, L/r0), vr = -Math.sqrt(v*v - vt*vt), a = .95; cx = r0*Math.cos(a); cz = r0*Math.sin(a); cu = vr*Math.cos(a) - vt*Math.sin(a); cw = vr*Math.sin(a) + vt*Math.cos(a); keep = rp > .98 ? clamp((rp - .98)/.75, 0, 1) : 0; keep = keep > 0 ? .30 + .70*keep : 0; }
    // ядро уцелевшей звезды и звезда до предела летят одной точкой
    function com(dt){ let q = dt; for (let n = 0; n < 40 && q > 1e-6; n++){ const r = Math.hypot(cx, cz), h = Math.min(q, .03*Math.pow(Math.max(r - 2*rg, .02), 1.5)); let a = acc(r); cu -= cx*a*h/2; cw -= cz*a*h/2; cx += cu*h; cz += cw*h; const r2 = Math.hypot(cx, cz); a = acc(r2); cu -= cx*a*h/2; cw -= cz*a*h/2; q -= h; if (r2 < 2.08*rg){ gone = true; return; } } }
    const stretch = r => { const k = Math.min(1.1, Math.pow(Math.min(1.3, 1/r), 3)*.5); return k; };
    function place(j, r){ const k = stretch(r), ux = cx/r, uz = cz/r, s = (ox[j]*ux + oz[j]*uz)*oS, tt = (-ox[j]*uz + oz[j]*ux)*oS, s2 = s*(1 + k), t2 = tt*(1 - .22*k); x[j] = cx + ux*s2 - uz*t2; z[j] = cz + uz*s2 + ux*t2; y[j] = oy[j]*oS*(1 - .22*k); }
    function release(){ rel = true; tRel = t; const r = Math.hypot(cx, cz); for (let j = 0; j < N; j++){ const q = Math.hypot(ox[j], oy[j], oz[j])/RS; if (keep > 0 && q < keep) continue; place(j, r); vx[j] = cu; vy[j] = 0; vz[j] = cw; st[j] = 1; const R = Math.hypot(x[j], y[j], z[j]); eb[j] = .5*(cu*cu + cw*cw) - 1/(R - 2*rg); if (eb[j] < 0) nB++; }
      ord.sort((a, b) => st[a] - st[b] || eb[a] - eb[b]); }
    function step(dt){
      if (!gone && !(rel && !keep)) com(dt); const r = Math.hypot(cx, cz); if (!rel && !gone && r < Math.max(1.0, rp*1.04) && rtg > 3.2) release(); let add = 0, sx = 0, sz = 0, sR = 0, sn = 0; const rc = Math.max(rp*2, 8*rg);
      for (let j = 0; j < N; j++){ if (st[j] === 0){ if (gone){ br[j] *= Math.exp(-dt*6); if (br[j] < .01) st[j] = 3; } else place(j, r); continue; } if (st[j] === 3) continue; let q = dt, X0 = x[j], Y0 = y[j], Z0 = z[j], a = vx[j], b = vy[j], c = vz[j];
        for (let n = 0; n < 26 && q > 1e-6; n++){ let R = Math.sqrt(X0*X0 + Y0*Y0 + Z0*Z0); const h = Math.min(q, .055*Math.pow(Math.max(R - 2*rg, .02), 1.5)); let k = acc(R)*h/2; a -= X0*k; b -= Y0*k; c -= Z0*k; X0 += a*h; Y0 += b*h; Z0 += c*h; R = Math.sqrt(X0*X0 + Y0*Y0 + Z0*Z0); if (R < 2.1*rg){ st[j] = 3; sw++; add += .4; break; } k = acc(R)*h/2; a -= X0*k; b -= Y0*k; c -= Z0*k; q -= h;
          const rv = X0*a + Y0*b + Z0*c; if (!ap[j]){ if (rv > 0) ap[j] = 1; } else if (ap[j] === 1){ if (rv < 0) ap[j] = 2; } else if (R < rc*1.35){ // вернулась: трение о встречную струю скругляет орбиту
            const vc = Math.sqrt(R)/(R - 2*rg), hx = Y0*c - Z0*b, hy = Z0*a - X0*c, hz = X0*b - Y0*a, H = Math.hypot(hx, hy, hz) || 1, tx = (hy*Z0 - hz*Y0)/(H*R), ty = (hz*X0 - hx*Z0)/(H*R), tz = (hx*Y0 - hy*X0)/(H*R), f = Math.min(1, h/(1.1*Math.pow(R, 1.5) + .05)); a += (tx*vc*.985 - a)*f; b += (ty*vc*.985 - b)*f; c += (tz*vc*.985 - c)*f; b -= Y0*f*.5; const l = br[j]; br[j] -= h*.085; if (br[j] < .02){ st[j] = 3; } add += Math.max(0, l - br[j]); } }
        if (st[j] === 1 && ap[j] !== 2){ const R = Math.hypot(X0, Z0), k = Math.min(1, 9/R); sx += X0*k; sz += Z0*k; sR += R*k; sn++; } x[j] = X0; y[j] = Y0; z[j] = Z0; vx[j] = a; vy[j] = b; vz[j] = c; }
      if (sn > 60){ ce.set(sx/sn, 0, sz/sn); Rm = sR/sn; } Md += add/N; Md *= Math.exp(-dt/(O.tint ? 30 : 18)); Lum += (Md - Lum)*(1 - Math.exp(-dt/2.5)); pk = Math.max(pk, Lum); }
    function pick(n){ i = n; O = OBS_TDE[n]; mass = O.M; rp = O.rp; play = 1; azT = az = .35; elT = el = .50; zoT = zo = 1; dist = 3.7; restart(); }
    const MS = [1e5, 1e6, 1e7, 3e7, 3e8]; pick(0);
    return { mats:[mat, sh.m.material, pm], pick, get i(){ return i; }, get playing(){ return !!play; }, play(){ play = play ? 0 : 1; }, again(){ restart(); play = 1; }, get rp(){ return rp; }, setRp(v){ rp = v; restart(); play = 1; }, get mass(){ return mass; }, next(){ if (O.tint) return; mass = MS[(MS.findIndex(q => q >= mass*.99) + 1) % MS.length]; restart(); play = 1; },
      drag(dx, dy){ held = performance.now(); azT -= dx*.0052; elT = clamp(elT + dy*.004, .05, 1.5); }, wheel(d){ held = performance.now(); zoT = clamp(zoT*Math.exp(d), .22, 2.6); }, home(){ azT = az + ((.35 - az) % TAU); elT = .50; zoT = 1; }, run(T){ while (t < T) step1(.05); play = 0; dist = 0; ret = pk > .012 && t - tRel > 30 ? 1 : 0; }, get t(){ return t; }, dbg:{ A, B, C, rd, mesh, R:X.rend, sc, cam:X.cam, get c(){ return [t, Lum, pk, Md, Rm, dist, ret]; } }, set zoom(v){ zo = zoT = v; },
      upd(tt, dt, w, h, pr, asp){
        if (performance.now() - held > 5000) azT += dt*.028*Math.cos(tt*.05); const e = 1 - Math.exp(-dt*5); az += (azT - az)*e; el += (elT - el)*e; zo += (zoT - zo)*e;
        if (play) step1(Math.min(dt, .05));
        // камера отходит вслед за лентой
        const T = rel ? t - tRel : 0, wh = rtg < 3.2; ret += ((pk > .012 && T > 30 ? 1 : 0) - ret)*(1 - Math.exp(-dt*.45)); const far = rel && !wh ? (1 - ret)*(1 - Math.exp(-T/3)) : 0, dT = (wh ? 2.9 : 3.7) + Math.min(9, Rm*.95)*far; if (!dist){ dist = dT; tg.set(ce.x*.60*far, 0, ce.z*.60*far); } dist += (dT - dist)*(1 - Math.exp(-dt*1.2)); tg.lerp(V(ce.x*.60*far, 0, ce.z*.60*far), 1 - Math.exp(-dt*1.2)); const cam = X.cam, S = Math.max(rtg, 12), D0 = dist*S*zo*Math.max(1, .74/asp), P = V(Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)); cam.fov = 38; cam.near = D0*.002; cam.far = D0*20; cam.up.set(0, 1, 0); cam.position.copy(P).multiplyScalar(D0).addScaledVector(tg, S*Math.min(1, zo*1.2)); { const q = V().copy(tg).multiplyScalar(S*Math.min(1, zo*1.2)); cam.lookAt(q); } const D = cam.position.length(); P.copy(cam.position).divideScalar(D); X.fit(); cam.updateMatrixWorld();
        const L = Math.min(1, Lum*(O.tint ? 20 : 32)), fk = .93 + .07*Math.sin(tt*7.3)*Math.sin(tt*3.1); u.uM.value.setFromMatrix4(MT); u.uP.value.copy(P); u.uR.value = D; u.uBt.value = Math.sqrt(2/D); u.uSky.value = .80 - .25*L; u.uT.value = 40 + t*Math.min(60, rtg*.6) % 1e5; u.uDk.value.set(6, Math.max(14, rp*2.3*rtg), L*1.15, O.tint ? 2.4 : 1.9); u.uH.value.set(.62, .74, 1, L*L*.55*fk); u.uTi.value = O.tint; u.uJ.value = O.tint ? Math.pow(L, 1.4)*(.55 + .45*Math.pow(.5 + .5*Math.sin(tt*1.7 + 2*Math.sin(tt*.6)), 2)) : 0;
        fill(rtg); X.labs.begin(cam, w, h); if (!gone && (!rel || keep)) X.labs.add(V(cx*rtg, 0, cz*rtg), "звезда", "", .9, 0, 5); X.labs.add(V(0, 0, 0), "чёрная дыра", "", L > .15 ? 0 : .8, 1, 4); X.labs.end();
        return { t, stage:gone ? 5 : !rel ? (Math.hypot(cx, cz) > 1.7 ? 0 : 1) : T < 5 ? (keep ? 6 : 2) : L < .12 && pk < .02 ? 3 : 4, L, rel, keep, frac:nB, whole:rtg < 3.2, mass, rp }; },
      pre(kk, w, h, l){ const f = [1, .9, .78, .66, .58, .5, .44][l] || .44, cam = X.cam, W = Math.max(8, Math.round(w*kk*Math.min(f, .75))), H = Math.max(8, Math.round(h*kk*Math.min(f, .75))); if (rd.width !== W || rd.height !== H) rd.setSize(W, H); pm.uniforms.uA.value = cam.projectionMatrix.elements[5]/cam.projectionMatrix.elements[0]; pm.uniforms.uPy.value = 2/H; const o = X.rend.getRenderTarget(), cc = X.rend.getClearColor(new THREE.Color()).clone(), ca = X.rend.getClearAlpha(); X.rend.setRenderTarget(rd); X.rend.setClearColor(0, 0); X.rend.clear(); X.rend.render(sc, cam); X.rend.setRenderTarget(o); X.rend.setClearColor(cc, ca);
        u.uIP.value.copy(cam.projectionMatrixInverse); u.uCW.value.copy(cam.matrixWorld); u.uSt.value = l < 2 ? 90 : l < 4 ? 74 : 60; u.uPx.value = 2*Math.tan(cam.fov*Math.PI/360)/(h*kk*f); sh.pass(mat, kk, w, h, f); },
      free(){ sh.free(); mat.dispose(); pm.dispose(); g.dispose(); rd.dispose(); X.sky.g.visible = true; } };
    function step1(dt){ const r = Math.hypot(cx, cz), T = rel ? t - tRel : 0, sp = gone && !rel ? 1 : !rel ? .30 + .55*clamp(r - 1, 0, 1.6) : .38 + 3.0*(1 - Math.exp(-Math.max(0, T - 1.5)/6)); { const q = sp*(rel ? 1 : Math.pow(Math.max(1, 15/rtg/3.3), 1.5)); step(dt*q); t += dt*q; } if ((gone && !rel && (idle += dt) > 7) || T > 150){ idle = 0; restart(); } }
    // мазок вытянут вдоль ленты — к соседу по энергии
    function fill(S){ const a = A.array, b = B.array, c = C.array, m = 24, r = Math.hypot(cx, cz), cf = rel ? clamp((t - tRel)/1.4, 0, 1) : 0, dm = gone ? 0 : 1; for (let q = 0; q < N; q++){ const j = ord[q], s = st[j], o = q*4; if (s === 3 || br[j] <= 0){ c[o + 3] = 0; continue; } a[o] = x[j]*S; a[o + 1] = y[j]*S; a[o + 2] = z[j]*S; let ww = RS*.20*oS, ax = 0, ay = 0, az2 = 0, hb = 1, hu = 0, ht = 0, k = br[j]*Math.max(0, 1 - 2*rg/Math.hypot(x[j], y[j], z[j]));
        if (s === 1 && ap[j] < 3){ const p = ord[Math.min(N - 1, q + m)], n = ord[Math.max(0, q - m)]; if (st[p] === 1 && st[n] === 1){ ax = (x[p] - x[n])*.5; ay = (y[p] - y[n])*.5; az2 = (z[p] - z[n])*.5; const L = Math.hypot(ax, ay, az2), mx = .55; if (L > mx){ ax *= mx/L; ay *= mx/L; az2 *= mx/L; } if (ap[j] === 2 && br[j] < 1){ ax = vx[j]*.24; ay = vy[j]*.24; az2 = vz[j]*.24; ww = .05; ht = .10; } else if (O.tint && t - tRel > 4){ ax = vx[j]*.45; ay = vy[j]*.45; az2 = vz[j]*.45; } } const R = Math.hypot(x[j], y[j], z[j]); ww = Math.max(.012, (O.tint ? .013 : ap[j] === 2 ? .0040 : .0070)*R + .008); hu = eb[j] > 0 ? cf : 0; hb = 1 - hu; if (ap[j] === 2){ const q = 1 + 3.5*Math.exp(-R*R/2.6); hb *= q; ht += .25*Math.exp(-R*R/1.2); } ht += .10*Math.exp(-Math.pow(R/.9, 2)); }
        else { ht = .05; } b[o] = ax*S; b[o + 1] = ay*S; b[o + 2] = az2*S; a[o + 3] = ww*S; c[o] = hb; c[o + 1] = hu; c[o + 2] = ht; c[o + 3] = k*oS*oS; } A.needsUpdate = B.needsUpdate = C.needsUpdate = true; { const T = rel ? t - tRel : 0; pm.uniforms.uK.value = 1.7e-6*(1 + Math.min(22, T*.55)); } pm.uniforms.uE.value.copy(X.cam.position).normalize(); pm.uniforms.uD.value = X.cam.position.length(); }
  }
  return { make };
})();
