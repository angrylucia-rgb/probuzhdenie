/* ---------- v225: «Падение в чёрную дыру» ----------
   Невращающаяся дыра, точное решение Шварцшильда. Луч каждого пикселя — уравнение Бине u'' = 3u² − u (Рунге — Кутта), оно верно и снаружи,
   и под горизонтом. Наблюдатель задан в «реке пространства» (координаты Гульстранда — Пенлеве): свободно падающий плывёт вместе с ней,
   висящий гребёт против течения со скоростью β = v. Отсюда же — сдвиг цвета. Единица длины и времени — GM/c² и GM/c³. */
const OBS_FALL = [
  { id:"out", nm:"Смотреть снаружи",
    sub:"Зонд, который не может исчезнуть",
    lead:"Вы далеко от дыры, а к ней падает маленький зонд. Он мигает раз в несколько мгновений по своим часам. Чем ближе к горизонту, тем реже вспышки и тем они краснее. Переход через край вы не увидите никогда.",
    sci:["● Часы зонда не ломаются: для него всё идёт как обычно. Это свет всё дольше выбирается наружу.", "● «Застывший» зонд не остаётся на небе навсегда. Он гаснет очень быстро: для дыры в центре нашей Галактики — за считаные минуты.", "● Тёмный круг больше самого горизонта в 2,6 раза: дыра собирает и свет, который прошёл рядом."],
    tiles:[["тень шире горизонта", "в 2,6 раза"], ["зонд гаснет", "за считаные минуты"]],
    tr:"Для провожающих путник всё ещё стоит на пороге. А он уже давно вошёл." },
  { id:"in", nm:"Упасть вместе с зондом",
    sub:"Граница, которую не заметить",
    lead:"Теперь вы внутри зонда, двигатели выключены. Горизонт не вспыхнет и не ударит: в этой точке не стоит никакой стены. Просто с этого мига все дороги ведут внутрь.",
    sci:["● Небо не схлопывается в точку. Оно остаётся над вами и сжимается в яркий голубой пояс вокруг зонда — под самый конец.", "● Миф: «падающий увидит всю будущую историю Вселенной». Нет: до него дойдёт лишь короткий её кусок.", "● У самого горизонта тень впереди закрывает лишь около восьмой части неба, если падать издалека.", "● У огромных дыр горизонт переходишь целым. У дыры в десять Солнц тело вытянуло бы в нить ещё на подлёте."],
    tiles:[["до центра, у Стрельца A*", "28 секунд"], ["тень у горизонта", "≈ 1/8 неба"]],
    tr:"Самый важный порог в жизни часто проходишь, не заметив. Понимаешь потом, по тому, что назад дороги уже нет." },
  { id:"hov", nm:"Зависнуть у края",
    sub:"Здесь минута, вдали — годы",
    lead:"Двигатель держит вас над самым горизонтом. Чем ниже, тем меньше неба: вся Вселенная стягивается в яркое голубое пятно над головой. И тем быстрее в ней идёт время.",
    sci:["● Вот кто видит ускоренную Вселенную: не падающий, а тот, кто висит. Замедление времени здесь можно накрутить сколь угодно большое.", "● Свет, падающий к вам, голубеет: видимый становится ультрафиолетом, а затем рентгеном.", "● Такого двигателя не бывает: у дыры в центре Галактики он должен толкать в миллионы раз сильнее земного тяготения.", "● Остановите двигатель — и вы падаете. Небо сразу раскрывается обратно."],
    tiles:[["время вдали", "быстрее в сотни раз"], ["небо", "стянуто в пятно"]],
    tr:"Чем крепче держишься за край, тем меньше неба остаётся. Отпустивший видит его целиком." }
];
const OBS_HOLE = [["10 Солнц", 10], ["Стрелец A*", 4.3e6], ["M87*", 6.5e9]];
const OBFALL = (() => {
  const G = OSKY.GRAIN;
  /* ---- общий кусок: небо и диск, увиденные через искривлённое пространство ---- */
  const HOLE = `${OSKY.MAPV} ${G}
    float v3(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fq(vec3 p){ return 0.50*v3(p) + 0.27*v3(p*2.13 + 5.0) + 0.15*v3(p*4.41 + 11.0) + 0.08*v3(p*9.2 + 23.0); }
    // сдвиг цвета: g = принятая частота / исходная
    vec3 shf(vec3 c, float g){ float h = clamp(g, 0.02, 3.2); vec3 t = pow(vec3(h), vec3(0.25, 1.0, 1.8)); t /= dot(t, vec3(0.30, 0.55, 0.15)); return c*t*(g < 1.0 ? g*g*g : 1.0 + 1.5*log2(min(g, 64.0))); }
    vec3 bbc(float T){ return T < 1.0 ? mix(vec3(0.75, 0.10, 0.02), vec3(1.0, 0.46, 0.15), smoothstep(0.35, 1.0, T)) : T < 2.0 ? mix(vec3(1.0, 0.46, 0.15), vec3(1.0, 0.84, 0.66), T - 1.0) : mix(vec3(1.0, 0.84, 0.66), vec3(0.70, 0.82, 1.0), clamp((T - 2.0)*0.45, 0.0, 1.0)); }
    vec3 skyAt(vec3 v, float g){ vec3 d = normalize(uM*v), a = dFdx(d), b = dFdy(d); float la = length(a), lb = length(b), px = clamp(sqrt(la*lb), 1.0e-5, 1.0); vec2 e = eq(d); vec4 t = texture2D(tM, e); vec3 c = t.rgb*0.62 + vec3(0.0016, 0.0020, 0.0042); float mx = max(la, lb), nb = smoothstep(0.022, 0.007, mx); float fd = smoothstep(0.0042, 0.0016, px)*nb;
      if (fd > 0.0) c += grain(d, t.a*0.8 + 0.15, px*0.80)*2.6*fd; c += vec3(0.012, 0.013, 0.016)*(0.3 + t.a)*(1.0 - fd);
      if (px < 0.02 && nb > 0.0){ vec3 p = d*24.0, i = floor(p), f = p - i; float h = hs(i); if (h < 0.34){ vec3 o = vec3(hs(i + 71.0), hs(i + 131.0), hs(i + 197.0))*0.6 + 0.2, q = normalize(i + o); float r = length(d - q)/(px*1.25), m = fract(h*771.3); c += mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.78, 0.54), fract(h*331.7))*(exp(-r*r*1.4) + 0.05*exp(-r*0.9))*(0.35 + 5.0*m*m*m*m)*smoothstep(0.02, 0.008, px)*nb; } }
      return shf(c, g); }
    // тонкий диск: r — в единицах M, ph — угол, gE — принятая частота на единицу энергии луча, bz — прицельный параметр вдоль оси диска
    vec4 disk(float r, vec2 q, float gE, float bz){ float in0 = smoothstep(uDk.x*0.94, uDk.x*1.16, r), k = in0*smoothstep(uDk.y, uDk.y*0.55, r); if (k < 0.003) return vec4(0.0); float om = pow(r, -1.5), g = gE*sqrt(max(0.02, 1.0 - 3.0/r))/max(0.05, 1.0 - om*bz), an = atan(q.y, q.x);
      float P = 90.0, u = uT/P, f1 = fract(u), f2 = fract(u + 0.5), w = abs(f1*2.0 - 1.0); vec3 n; float s = 0.0; for (int j = 0; j < 2; j++){ float f = j == 0 ? f1 : f2, wj = j == 0 ? 1.0 - w : w; if (wj < 0.02) continue; float a = an - om*(f - 0.5)*P + float(j)*2.4 + floor(j == 0 ? u : u + 0.5)*1.7; s += wj*fq(vec3(cos(a)*2.1, sin(a)*2.1, log(r)*13.0 + float(j)*17.0)); }
      float fil = 0.5 + 0.5*sin(log(r)*78.0 + s*11.0), I = smoothstep(0.24, 0.78, s); I = 0.10 + 1.25*I*I + 0.16*fil*I; float T0 = pow(uDk.x*1.25/r, 0.75/uDk.w)*2.05, T = T0*g*uDk.w; float B = T0*T0*T0*0.115*(g < 1.0 ? g*g*g : 1.0 + 1.7*log2(min(g, 40.0)));
      return vec4(bbc(T)*B*I*k*uDk.z, clamp(k*(0.30 + 0.95*s), 0.0, 0.96)*min(1.0, uDk.z)); }
    // взгляд n (единичный) из точки P·r; bt — скорость наблюдателя вверх по реке
    vec4 hole(vec3 P, float r0, float bt, vec3 n){ float vv = sqrt(2.0/r0), ca = clamp(dot(n, P), -1.0, 1.0), gm = 1.0/sqrt(1.0 - bt*bt), dn = 1.0 - bt*ca; float c1 = (ca - bt)/dn, s1 = sqrt(max(1.0e-9, 1.0 - ca*ca))/(gm*dn), E = 1.0 + vv*c1; vec3 e2 = n - P*ca; float l = length(e2); if (E <= 0.0005) return vec4(0.0, 0.0, 0.0, 1.0); e2 = l > 1.0e-6 ? e2/l : normalize(cross(P, vec3(0.31, 0.77, 0.55))); s1 = max(s1, 1.0e-5);
      float gE = 1.0/(E*gm*dn), b = r0*s1/E, bz = b*cross(P, e2).y*uOr, u = 1.0/r0, w = -(c1 + vv)/(r0*s1), ph = 0.0; float pc = atan(-P.y, e2.y); if (pc < 0.0) pc += 3.14159265; if (pc < 1.0e-5) pc += 3.14159265;
      vec3 C = vec3(0.0); float T = 1.0; bool cap = true;
      for (int i = 0; i < 120; i++){ if (float(i) > uSt) break; float h = min(0.115, 0.30*max(u, 0.012)/max(abs(w), 1.0e-6)); float k1 = 3.0*u*u - u, ua = u + 0.5*h*w, wa = w + 0.5*h*k1, k2 = 3.0*ua*ua - ua, ub = u + 0.5*h*wa, wb = w + 0.5*h*k2, k3 = 3.0*ub*ub - ub, uc = u + h*wb, wc = w + h*k3, k4 = 3.0*uc*uc - uc; float un = u + h/6.0*(w + 2.0*wa + 2.0*wb + wc), wn = w + h/6.0*(k1 + 2.0*k2 + 2.0*k3 + k4);
        if (pc > ph && pc <= ph + h){ float t = (pc - ph)/h, t2 = t*t, t3 = t2*t, uu = (2.0*t3 - 3.0*t2 + 1.0)*u + (t3 - 2.0*t2 + t)*h*w + (3.0*t2 - 2.0*t3)*un + (t3 - t2)*h*wn; if (uu > 0.01 && uDk.z > 0.01){ float r = 1.0/uu; if (r < uDk.y && r > uDk.x*0.9){ vec3 q = (P*cos(pc) + e2*sin(pc))*r; vec4 d = disk(r, q.xz, gE, bz); C += T*d.rgb; T *= 1.0 - d.a; } } pc += 3.14159265; }
        if (un <= 0.0){ float f = u/max(u - un, 1.0e-9); ph += h*f; cap = false; break; } if (un > 0.3334 && wn > 0.0) break; if (T < 0.015) break; u = un; w = wn; ph += h; }
      if (cap && T > 0.015 && u < 0.05) cap = false; vec3 v = P*cos(ph) + e2*sin(ph); vec3 S = skyAt(v, gE); if (!cap) C += T*S*uSky; return vec4(C, cap ? 1.0 : 0.0); }`;
  const UN = `uniform sampler2D tM; uniform mat3 uM; uniform vec4 uDk; uniform float uT, uSt, uSky, uOr;`;
  const FS = `precision highp float; uniform mat4 uIP, uCW; uniform vec3 uP; uniform float uR, uBt, uEx, uPx; uniform vec4 uL, uLc; varying vec2 vUv; ${UN} ${HOLE}
    void main(){ vec4 pp = uIP*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 n = normalize(mat3(uCW)*(pp.xyz/pp.w)); vec3 c = hole(uP, uR, uBt, n).rgb;
      if (uL.w > 0.0){ float a = length(n - uL.xyz)/uPx, s = uLc.a; c += uLc.rgb*(uL.w*(exp(-a*a/(s*s)) + 0.10*exp(-a/(s*2.6))) + 0.0); }
      gl_FragColor = vec4(c*uEx, 1.0); }`;
  const uni = X => ({ uIP:{ value:new THREE.Matrix4() }, uCW:{ value:new THREE.Matrix4() }, tM:{ value:X.map.texture }, uM:{ value:new THREE.Matrix3() }, uP:{ value:new THREE.Vector3(0, 0, 1) }, uR:{ value:24 }, uBt:{ value:0 }, uEx:{ value:1 }, uPx:{ value:.001 }, uT:{ value:0 }, uSt:{ value:90 }, uSky:{ value:.85 }, uOr:{ value:1 }, uDk:{ value:new THREE.Vector4(6, 24, 1, 1) }, uL:{ value:new THREE.Vector4(0, 0, 1, 0) }, uLc:{ value:new THREE.Vector4(1, 1, 1, 2) } });
  // куда смотреть, чтобы увидеть точку (rp, угол psi): подбор угла по тому же уравнению; возвращает угол от направления «наружу»
  function aim(r0, bt, rp, psi){
    const vv = Math.sqrt(2/r0), at = A => { const ca = Math.cos(A), dn = 1 - bt*ca, c1 = (ca - bt)/dn, s1 = Math.max(1e-6, Math.sin(A)*Math.sqrt(1 - bt*bt)/dn); let u = 1/r0, w = -(c1 + vv)/(r0*s1); const n = 64, h = psi/n; for (let i = 0; i < n; i++){ const k1 = 3*u*u - u, ua = u + .5*h*w, wa = w + .5*h*k1, k2 = 3*ua*ua - ua, ub = u + .5*h*wa, wb = w + .5*h*k2, k3 = 3*ub*ub - ub, uc = u + h*wb, wc = w + h*k3, k4 = 3*uc*uc - uc; u += h/6*(w + 2*wa + 2*wb + wc); w += h/6*(k1 + 2*k2 + 2*k3 + k4); if (u <= 0) return 0; if (u > 3) return 3; } return u; };
    let a = .01, b = Math.PI - .001; const U = 1/rp; for (let i = 0; i < 30; i++){ const m = (a + b)/2; if (at(m) < U) a = m; else b = m; } return (a + b)/2; }
  const SHOW = X => { const rt = new THREE.WebGLRenderTarget(8, 8, { depthBuffer:false, stencilBuffer:false, type:X.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ tV:{ value:rt.texture }, uP:{ value:new THREE.Vector2() } }, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader:`uniform sampler2D tV; uniform vec2 uP; varying vec2 vUv; void main(){ vec3 c = texture2D(tV, vUv).rgb, a = texture2D(tV, vUv + vec2(uP.x, 0.0)).rgb, b = texture2D(tV, vUv - vec2(uP.x, 0.0)).rgb, d = texture2D(tV, vUv + vec2(0.0, uP.y)).rgb, e = texture2D(tV, vUv - vec2(0.0, uP.y)).rgb; gl_FragColor = vec4(c*0.60 + (a + b + d + e)*0.10, 1.0); }` })); m.frustumCulled = false; m.renderOrder = -10;
    return { rt, m, pass(mat, k, w, h, f){ const W = Math.max(8, Math.round(w*k*f)), H = Math.max(8, Math.round(h*k*f)); if (rt.width !== W || rt.height !== H) rt.setSize(W, H); m.material.uniforms.uP.value.set(.7/W, .7/H); V3D.pass(X.rend, mat, rt); return H; }, free(){ X.scn.remove(m); m.geometry.dispose(); m.material.dispose(); rt.dispose(); } }; };

  function make(X){
    const u = uni(X), mat = V3D.mat(FS, u), sh = SHOW(X), sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); }, V = (x, y, z) => new THREE.Vector3(x, y, z), D = .4714045; X.scn.add(sh.m); X.sky.g.visible = false;
    const M = OSKY.frame(262, -27, -58), MT = new THREE.Matrix4().copy(M).transpose(); let i = 0, id = "out", hole = 1, k = 0, play = 1, held = 0, hold = 0;
    let yaw = 0, pit = 0, yT = 0, pT = 0, az = .5, el = .16, azT = .5, elT = .16, zo = 1, zoT = 1, r = 24, tD = 40, T = 0, st = {};
    /* снаружи: часы зонда и часы наблюдателя. dt = dr/(v(1 − v)), dτ = dr/v */
    const TB = (() => { const A = []; let t = 0, tau = 0, q = 15; while (q > 2 + 1e-9){ A.push([t, tau, q]); const h = Math.min(.05, (q - 2)*.02), m = q - h/2, v = Math.sqrt(2/m); t += h/(v*(1 - v)); tau += h/v; q -= h; if (t > 200) break; } return A; })(), TE = 96;
    const tb = t => { let a = 0, b = TB.length - 1; while (b - a > 1){ const m = a + b >> 1; if (TB[m][0] <= t) a = m; else b = m; } const A = TB[a], B = TB[b], f = clamp((t - A[0])/(B[0] - A[0] || 1), 0, 1); return { tau:A[1] + (B[1] - A[1])*f, r:A[2] + (B[2] - A[2])*f }; };
    const rIn = k => k < .62 ? Math.exp(Math.log(22) + (Math.log(2) - Math.log(22))*Math.pow(k/.62, .9)) : 2*Math.exp(-Math.pow((k - .62)/.38, 1.15)*3.6), fH = k => Math.exp(Math.log(.8) + (Math.log(1e-4) - Math.log(.8))*k);
    const DUR = { out:34, in:46, hov:44 };
    function pick(n){ i = n; id = OBS_FALL[n].id; k = 0; play = 1; hold = 0; yT = pT = yaw = pit = 0; azT = az = .5; elT = el = id === "out" ? .16 : .20; zo = zoT = 1; tD = 40; r = id === "out" ? 27 : id === "in" ? rIn(0) : 2/(1 - fH(0)); }
    return { mats:[mat, sh.m.material], pick, get i(){ return i; }, get k(){ return k; }, set k(v){ k = clamp(v, 0, 1); play = 0; }, get playing(){ return !!play; }, play(){ play = play ? 0 : 1; if (play && k >= 1) k = 0; }, get id(){ return id; }, get hole(){ return hole; },
      // отпустить двигатель или включить его: сцена меняется, высота остаётся
      swap(){ const q = Math.max(r, 2.0001); return id === "hov" ? [1, .62*Math.pow(clamp((Math.log(22) - Math.log(Math.min(22, q)))/Math.log(11), 0, 1), 1/.9)] : [2, clamp((Math.log(1 - 2/q) - Math.log(.8))/(Math.log(1e-4) - Math.log(.8)), 0, 1)]; }, from(v){ k = v; r = id === "in" ? rIn(v) : 2/(1 - fH(v)); }, next(){ hole = (hole + 1) % OBS_HOLE.length; },
      drag(dx, dy){ held = performance.now(); if (id === "out"){ azT -= dx*.0052; elT = clamp(elT + dy*.004, -1.2, 1.3); } else { const s = X.cam.fov*Math.PI/180/X.H(); yT += dx*s; pT = clamp(pT + dy*s, -3, 3); } }, wheel(d){ held = performance.now(); zoT = clamp(zoT*Math.exp(d), id === "out" ? .45 : .5, id === "out" ? 2.2 : 1.35); }, home(){ yT = pT = 0; azT = az + ((.5 - az) % TAU); elT = id === "out" ? .16 : .20; zoT = 1; },
      see(v, z, a, e){ k = v; play = 0; held = 1e12; if (z) zo = zoT = z; if (id === "out"){ if (a != null) az = azT = a; if (e != null) el = elT = e; } else { if (a != null) yaw = yT = a; if (e != null) pit = pT = e; } },
      upd(t, dt, w, h, pr, asp){
        if (play){ k += dt/DUR[id]; if (k >= 1){ k = 1; hold += dt; if (hold > (id === "in" ? 9 : 4)){ hold = 0; k = 0; } } } const e = 1 - Math.exp(-dt*5); if (performance.now() - held > 6000 && id === "out") azT += dt*.014*Math.cos(t*.045); az += (azT - az)*e; el += (elT - el)*e; yaw += (yT - yaw)*e; pit += (pT - pit)*e; zo += (zoT - zo)*e;
        const cam = X.cam, P = V(Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)); cam.near = .1; cam.far = 100; cam.position.set(0, 0, 0); u.uM.value.setFromMatrix4(MT); u.uL.value.w = 0; st = { id, k };
        if (id === "out"){ const R = 27*zo*Math.max(1/clamp(X.free.h + .22, .6, 1), .72/asp); r += (R - r)*(1 - Math.exp(-dt*8)); if (Math.abs(R - r) > 8) r = R; T = k*TE; const q = tb(T); tD = 40 + T; u.uBt.value = Math.sqrt(2/r); cam.fov = 40; cam.up.set(0, 1, 0); cam.lookAt(P.clone().multiplyScalar(-1)); u.uSky.value = .85; u.uEx.value = 1; u.uDk.value.set(6, 21, .95, 1);
          const pA = .5 + 1.12, pe = .30, L = V(Math.sin(pA)*Math.cos(pe), Math.sin(pe), Math.cos(pA)*Math.cos(pe)), psi = Math.acos(clamp(L.dot(P), -1, 1)), z = 1/(1 - Math.sqrt(2/Math.max(q.r, 2.0000001))); if (psi > .02){ const A = aim(r, u.uBt.value, q.r, psi), e2 = L.clone().addScaledVector(P, -L.dot(P)).normalize(), d = P.clone().multiplyScalar(Math.cos(A)).addScaledVector(e2, Math.sin(A)); u.uL.value.set(d.x, d.y, d.z, 1); }
          const g = clamp((1 - Math.sqrt(2/q.r))/(1 - Math.sqrt(2/15)), 0, 1), bl = q.tau/2 % 1, fl = Math.exp(-bl*2*2.2) + .16, I = Math.pow(g, 1.5)*fl*11; u.uLc.value.set(I*(.9 + .1*g), I*.80*Math.pow(g, .55), I*.62*Math.pow(g, 1.3), 2.6 + 1.4*Math.min(1, fl)); st.tau = q.tau; st.T = T; st.z = z; st.r = q.r; st.lum = Math.pow(g, 4); }
        else { const inn = id === "in"; if (inn){ const r1 = rIn(k), v = Math.sqrt(2/r1); tD += Math.min(3, Math.abs(r - r1)/v); r = r1; u.uBt.value = 0; st.tau = D*(Math.pow(r, 1.5) - Math.pow(2, 1.5)); } else { const f = fH(k); r = 2/(1 - f); u.uBt.value = Math.sqrt(2/r); st.dil = 1/Math.sqrt(f); tD += dt*Math.min(30, .8*st.dil); } st.r = r;
          // взгляд: сначала вниз, на дыру; у горизонта — в сторону; под конец — на светлый пояс (или, если висим, — вверх, на остаток неба)
          const sa = Math.min(1, 5.19615*Math.sqrt(Math.max(1e-9, 1 - 2/r))/r), ae = r > 3 ? Math.PI - Math.asin(sa) : Math.asin(sa); const th = (asp < .8 && !inn ? .28*sm(.9, 2, ae) : 0) + (inn ? .30 + .75*sm(9, 2, r) + .52*sm(2, .35, r) : (Math.PI - ae) - .16*sm(1.2, 2.3, ae) + .30*(1 - sm(1.2, 2.3, ae))*sm(.25, 1.1, ae) + ae*(1 - sm(.25, 1.1, ae))), sd = V().crossVectors(V(0, 1, 0), P).normalize(), up = V().crossVectors(P, sd), dn = P.clone().multiplyScalar(-1); const A = clamp(th + pit, -.2, Math.PI + .2); const f = dn.clone().multiplyScalar(Math.cos(A)).addScaledVector(up, Math.sin(A)), uu = dn.clone().multiplyScalar(-Math.sin(A)).addScaledVector(up, Math.cos(A)); f.applyAxisAngle(P, yaw); uu.applyAxisAngle(P, yaw); cam.up.copy(uu); cam.fov = clamp((inn ? 74 : 40 + 38*sm(.10, .9, ae))*zo*(asp < .8 ? 1.12 : 1), 25, 112); cam.lookAt(f);
          u.uDk.value.set(6, 21, .8, 1); u.uSky.value = inn ? .95 : .95; u.uEx.value = inn ? (1 - .0*k)*(1 - sm(.985, 1, k)) : 1/(1 + .10*Math.log2(st.dil)); }
        u.uP.value.copy(P); u.uR.value = r; u.uT.value = tD; X.fit(); cam.updateMatrixWorld(); X.labs.begin(cam, w, h);
        if (id === "out" && u.uL.value.w && st.lum > .004) X.labs.add(V(u.uL.value.x, u.uL.value.y, u.uL.value.z), "зонд", "", 1, 0, 9); X.labs.end();
        const m = OBS_HOLE[hole][1]*4.925491e-6, Rm = OBS_HOLE[hole][1]*1476.625; st.s = m; st.tide = 2*9e16/Rm/Rm*2/(r*r*r)/9.81; st.g = 9e16/Rm/(r*r)/Math.sqrt(Math.max(1e-12, 1 - 2/r))/9.81; return st; },
      pre(kk, w, h, l){ const f = [1, .9, .78, .66, .58, .5, .44][l] || .44, cam = X.cam; u.uIP.value.copy(cam.projectionMatrixInverse); u.uCW.value.copy(cam.matrixWorld); u.uSt.value = l < 2 ? 110 : l < 4 ? 90 : 74; u.uPx.value = 2*Math.tan(cam.fov*Math.PI/360)/(h*kk*f); sh.pass(mat, kk, w, h, f); },
      free(){ sh.free(); mat.dispose(); X.sky.g.visible = true; } };
  }
  return { make, HOLE, UN, uni, SHOW, aim };
})();
