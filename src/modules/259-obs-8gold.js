/* ---------- v225: «Рождение золота» ----------
   Слияние двух нейтронных звёзд 17 августа 2017 года. Сближение — по формуле Питерса (потеря энергии на гравитационные волны), дальше —
   вспышка, струи и разлёт вещества: облако расширяется равномерно, быстрые слои впереди. Экватор богат тяжёлыми элементами, непрозрачен
   и светит красным; полюса легче и сначала горят голубым. Облако считается лучом сквозь объёмный шум, испечённый один раз при входе. */
const OBS_KN = [
  { id:"dance", nm:"Последний танец", k:0,
    sub:"Два шара по двадцать километров",
    lead:"Две нейтронные звезды: каждая тяжелее Солнца, а размером с город. Они кружились друг возле друга миллиарды лет. Осталось меньше десятой доли секунды — и сотни оборотов в секунду.",
    sci:["● Волна от них шла к нам 130 миллионов лет, и детекторы слышали её около ста секунд — самый долгий сигнал того времени.", "● Чайная ложка такого вещества весила бы миллиарды тонн.", "◐ Перед самым касанием приливы, возможно, ломают кору звёзд — и она трескается, вспыхивая."],
    tiles:[["массы, солнц", "≈ 1,5 + 1,3"], ["размер каждой", "≈ 24 км"]],
    tr:"Чем ближе двое друг к другу, тем быстрее их танец — и тем меньше остаётся от двоих." },
  { id:"flash", nm:"Вспышка", k:.36,
    sub:"Через 1,7 секунды после волны",
    lead:"Звёзды сливаются. Из полюсов вырываются две струи, и через 1,7 секунды после гравитационной волны к Земле приходит вспышка гамма-лучей. Впервые одно событие и услышали, и увидели.",
    sci:["● Волна и свет летели 130 миллионов лет и пришли с разницей в 1,7 секунды: значит, скорость у них одинакова с точностью до одной квадриллионной.", "● За следующие часы на это место навели около семидесяти обсерваторий.", "◐ Что осталось в центре — чёрная дыра или сверхтяжёлая нейтронная звезда, — точно не известно."],
    tiles:[["от волны до вспышки", "1,7 секунды"], ["струя", "почти скорость света"]],
    tr:"Один и тот же миг мир произнёс дважды: дрожью и светом." },
  { id:"gold", nm:"Облако золота", k:.52,
    sub:"Килоновая: две недели света",
    lead:"Выброшенное вещество летит со скоростью до трети световой. В нём за секунды рождаются самые тяжёлые элементы: золото, платина, уран. Их распад и греет облако — сначала голубое, через несколько дней багровое.",
    sci:["● Выброшено около 5 % массы Солнца — примерно 16 тысяч масс Земли тяжёлых элементов.", "◐ Из них золота — от нескольких до десятков масс Земли.", "● В свете облака нашли стронций, а в другом таком событии, в 2023 году, телескоп «Уэбб» увидел теллур.", "◐ Это не единственный источник: в 2025 году показали, что тяжёлые элементы рождают и вспышки магнитаров, — возможно, до десятой части всех."],
    tiles:[["золота", "до десятков Земель ◐"], ["скорость облака", "до 0,3 световой"]],
    tr:"Обручальное кольцо старше Земли. Его золото родилось там, где двое стали одним." }
];
const OBKN = (() => {
  const sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const NV = `precision highp float; varying vec2 vUv; uniform float uZ; ${OSKY.HN}
    float w3(vec3 i, float n){ return hs(mod(i, n) + n*3.0); } float vn(vec3 p, float n){ vec3 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); return mix(mix(mix(w3(i, n), w3(i + vec3(1,0,0), n), f.x), mix(w3(i + vec3(0,1,0), n), w3(i + vec3(1,1,0), n), f.x), f.y), mix(mix(w3(i + vec3(0,0,1), n), w3(i + vec3(1,0,1), n), f.x), mix(w3(i + vec3(0,1,1), n), w3(i + vec3(1,1,1), n), f.x), f.y), f.z); }
    void main(){ vec3 p = vec3(vUv, uZ); float a = 0.0, r = 0.0, b = 0.0, m = 0.5, n = 4.0; for (int i = 0; i < 4; i++){ a += m*vn(p*n, n); float q = 1.0 - abs(vn(p*n + 0.5, n)*2.0 - 1.0); r += m*q*q; b += m*vn(p*n + 0.27, n + 0.0); m *= 0.52; n *= 2.0; }
      float d = 1.0; vec3 c = p*12.0, i = floor(c), f = c - i; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 g = vec3(x, y, z), j = mod(i + g, 12.0); vec3 o = vec3(hs(j + 50.0), hs(j + 90.0), hs(j + 130.0)); d = min(d, length(g + o - f)); } gl_FragColor = vec4(a, r, b, d); }`;
  const FS = `precision highp float; precision highp sampler3D; uniform mat4 uIP, uCW; uniform sampler2D tM; uniform sampler3D tN; uniform mat3 uM; uniform vec3 uA, uB; uniform vec4 uS; uniform vec4 uE; uniform vec4 uQ; uniform float uPx, uT, uSky, uCr, uJ, uFl, uMg; uniform int uN; varying vec2 vUv; ${OSKY.MAPV} ${OSKY.GRAIN}
    // тело: две капли, вытянутые навстречу друг другу; гладкое объединение даёт перемычку
    float el(vec3 p, vec3 c, vec3 ax, float r, float k){ vec3 q = p - c; float s = dot(q, ax); q -= ax*s; return (length(vec3(length(q)*(1.0 + 0.30*k), s/(1.0 + 0.55*k), 0.0)) - r)*0.82; }
    float sd(vec3 p){ vec3 ax = normalize(uB - uA + vec3(1.0e-5, 0.0, 0.0)); float a = el(p, uA, ax, uS.x, uS.z), b = el(p, uB, ax, uS.y, uS.z), k = uS.w, h = max(k - abs(a - b), 0.0)/k; return min(a, b) - h*h*k*0.25; }
    vec3 sky(vec3 v){ vec3 d = normalize(uM*v); vec4 t = texture2D(tM, eq(d)); return ((t.rgb*0.62 + vec3(0.0016, 0.0020, 0.0042)) + grain(d, t.a*0.8 + 0.12, uPx*0.75)*2.6)*uSky; }
    void main(){ vec4 pp = uIP*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 v = normalize(mat3(uCW)*(pp.xyz/pp.w)), o = uCW[3].xyz, C = vec3(0.0), v0 = v; float T = 1.0, jt = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (uS.x > 0.01){ // звёзды: их поле немного гнёт небо позади
        float t = max(0.0, length(o) - 9.0), m = 1.0e3; bool hit = false; for (int i = 0; i < 64; i++){ float d = sd(o + v*t); m = min(m, d); if (d < 0.0015*t*0.25 + 0.0005){ hit = true; break; } t += d; if (t > length(o) + 10.0) break; }
        for (int i = 0; i < 2; i++){ vec3 c = i == 0 ? uA : uB, r = c - o; float s = dot(r, v0); vec3 b = r - v0*s; float l = length(b); v = normalize(v + b/l*min(0.55, (i == 0 ? uS.x : uS.y)*0.62/max(l, 0.4))); }
        if (hit){ vec3 p = o + v0*t; vec2 e = vec2(0.004, 0.0); vec3 n = normalize(vec3(sd(p + e.xyy) - sd(p - e.xyy), sd(p + e.yxy) - sd(p - e.yxy), sd(p + e.yyx) - sd(p - e.yyx))); float mu = max(0.0, dot(n, -v0)); bool one = length(p - uA) < length(p - uB); vec3 c = one ? uA : uB, q = p - c; float an = uT*(one ? 0.23 : -0.31), cs = cos(an), sn = sin(an); q = vec3(q.x*cs - q.z*sn, q.y, q.x*sn + q.z*cs) + (one ? 0.0 : 5.0);
          vec4 a = texture(tN, q*0.23), b = texture(tN, q*0.71 + 0.3); float cr = pow(clamp(1.0 - abs(a.g + 0.35*b.g - 0.92)*7.0, 0.0, 1.0), 3.0), near = exp(-abs(length(p - uA) - length(p - uB))*1.3)*uCr; float hh = texture(tN, q*1.9).g, h = 0.30 + 0.75*a.r + 0.30*b.g + 0.30*hh; vec3 base = mix(vec3(0.16, 0.30, 0.80), vec3(0.86, 0.93, 1.0), smoothstep(0.62, 1.18, h)); C = base*(0.06 + 0.98*pow(mu, 1.7))*(0.25 + 0.85*h) + vec3(0.55, 0.72, 1.0)*pow(1.0 - mu, 3.0)*0.55; C += vec3(1.0, 0.86, 0.66)*(cr*uCr*2.6 + near*near*(1.1 + 0.9*a.g)*mix(1.0, 0.62, uFl)); C *= 1.0 - 0.5*uFl; T = 0.0; }
        else C += vec3(0.42, 0.60, 1.0)*0.16*exp(-max(m, 0.0)*2.2)*(0.7 + uCr) + vec3(1.0, 0.82, 0.60)*uCr*0.25*exp(-max(m, 0.0)*1.1); }
      if (uE.x > 0.0){ // облако: место частицы = скорость × время, поэтому узор только растёт
        float R = uE.x, b = dot(o, v0), c = dot(o, o) - R*R, D = b*b - c; if (D > 0.0){ float s = sqrt(D), t0 = max(0.0, -b - s), t1 = -b + s; int N = uN; float dt = (t1 - t0)/float(N); vec3 L = vec3(0.0); float tr = 1.0;
          for (int i = 0; i < 72; i++){ if (i >= N || tr < 0.02) break; vec3 p = (o + v0*(t0 + dt*(float(i) + jt)))/R; float r = length(p); vec3 d = p/max(r, 1.0e-3); float y = abs(d.y); vec4 a = texture(tN, d*0.30 + r*0.06 + uT*0.0010); vec3 q = p*(1.0 + 0.10*(a.b - 0.5)) + (a.rgb - 0.5)*0.34*r; float n1 = texture(tN, q*0.55).g, n2 = texture(tN, q*1.35 + 0.3).g, n3 = texture(tN, q*3.10 + 0.6).g, fg = texture(tN, d*0.85 + r*0.12 + 0.7).g, n4 = texture(tN, d*2.10 + r*0.30 + 0.2).g;
            float nz = 0.34*n1 + 0.30*n2 + 0.20*n3 + 0.16*n4, fl = smoothstep(0.30, 0.66, nz), th = pow(clamp((nz - 0.20)*2.25, 0.0, 1.3), 4.2)*1.25, pol = smoothstep(0.30, 0.88, y + (a.r - 0.48)*0.7), edge = 0.60 + 0.62*(fg - 0.40) + 0.40*(a.r - 0.45) + 0.16*pol, sh = smoothstep(edge + 0.05, edge - 0.10, r), rim = exp(-pow((r - edge + 0.06)/0.055, 2.0))*(0.3 + 1.2*n3);
            float eq0 = exp(-pow(d.y/(0.40 + 0.30*(a.b - 0.4)), 2.0))*smoothstep(0.10, 0.46, r)*(0.05 + 1.9*th + 0.35*rim), pl = pol*smoothstep(0.04, 0.35, r)*(0.02 + 0.95*th + 0.55*rim), core = exp(-r*r*20.0);
            float re = eq0*sh, bl = pl*sh; vec3 em = bl*uQ.x*mix(vec3(0.20, 0.40, 1.0), vec3(0.92, 0.96, 1.0), clamp(th*0.9 + rim*0.3, 0.0, 1.0))*1.3 + re*uQ.y*mix(vec3(0.70, 0.07, 0.03), vec3(1.0, 0.60, 0.22), clamp(th*0.75 + uQ.w*0.7*(1.0 - r) + 0.35*(1.0 - r), 0.0, 1.0))*1.6 + core*(uQ.w*2.4 + 0.25)*vec3(1.0, 0.80, 0.58);
            // искры — то, что родилось: образ, а не вид отдельных крупинок
            float g = texture(tN, p*1.9 + 0.13).a, tw = 0.5 + 0.5*sin(uT*0.9 + a.r*60.0 + p.x*30.0); em += vec3(1.0, 0.74, 0.30)*smoothstep(0.13, 0.02, g)*(re*3.0 + 0.30*sh)*uQ.z*(0.35 + 0.9*tw)*22.0;
            float ab = (re*3.2 + bl*1.0)*uE.y; L += tr*em*dt/R*uE.z; tr *= exp(-ab*dt/R); }
          C += T*L; T *= mix(1.0, tr, 0.92); } }
      if (uJ > 0.002){ vec3 oo = o; float dn = v0.y, q = max(1.0e-3, 1.0 - dn*dn), s = (dot(oo, -v0) + oo.y*dn)/q; vec3 p = oo + v0*max(s, 0.0); float y = abs(p.y), rr = length(p.xz), w = 0.08 + y*0.060, kn = 0.55 + 0.75*texture(tN, vec3(p.x*0.3, y*0.10 - uT*0.10, p.z*0.3)).g; C += mix(vec3(0.95, 0.97, 1.0), vec3(0.46, 0.58, 1.0), smoothstep(0.0, uMg*1.1, y))*uJ*kn*exp(-rr*rr/(w*w))*exp(-y/(uMg*0.75))*smoothstep(uE.x*0.25, uE.x*0.75 + 0.3, y)*1.05; }
      if (T > 0.01) C += T*sky(v); float th = length(cross(v0, normalize(-o)))*length(o), fw = dot(v0, -o) > 0.0 ? 1.0 : 0.0; C += fw*uFl*(vec3(1.0, 0.95, 0.88)*(1.7*exp(-th*th*2.6/max(uE.w, 0.01)) + 0.35*exp(-th*0.55)) + vec3(0.55, 0.70, 1.0)*0.30/(1.0 + th*th/max(uE.w, 0.01)*0.6)); gl_FragColor = vec4(C, 1.0); }`;
  function make(X){
    const sh = OBFALL.SHOW(X), u = { uIP:{ value:new THREE.Matrix4() }, uCW:{ value:new THREE.Matrix4() }, tM:{ value:X.map.texture }, tN:{ value:null }, uM:{ value:new THREE.Matrix3() }, uA:{ value:V(0, 0, 0) }, uB:{ value:V(0, 0, 0) }, uS:{ value:new THREE.Vector4(1.2, 1.2, 0, .5) }, uE:{ value:new THREE.Vector4(0, 1, 1, 1) }, uQ:{ value:new THREE.Vector4(1, 1, 0, 0) }, uPx:{ value:.001 }, uT:{ value:0 }, uSky:{ value:.85 }, uCr:{ value:0 }, uJ:{ value:0 }, uFl:{ value:0 }, uMg:{ value:8 }, uN:{ value:48 } };
    const mat = V3D.mat(FS, u); X.scn.add(sh.m); X.sky.g.visible = false; const vt = V3D.vol(64, 64, true), nm = V3D.mat(NV, { uZ:{ value:0 } }); for (let z = 0; z < 64; z++){ nm.uniforms.uZ.value = (z + .5)/64; V3D.pass(X.rend, nm, vt, z); } nm.dispose(); u.tN.value = vt.texture;
    const M = OSKY.frame(197.4, -23.4, 60), MT = new THREE.Matrix4().copy(M).transpose();       // NGC 4993, созвездие Гидры: откуда пришла волна
    const K1 = .30, K2 = .38, K3 = .50, PH0 = 107, DUR = 58; let i = 0, k = 0, play = 1, hold = 0, held = 0, az = .5, el = .34, zo = 1, azT = .5, elT = .34, zoT = 1, info = {};
    function pick(n){ i = n; k = OBS_KN[n].k; play = 1; hold = 0; azT = az = .5; elT = el = .34; zoT = zo = 1; }
    return { mats:[mat, sh.m.material], pick, get i(){ return i; }, get k(){ return k; }, set k(v){ k = clamp(v, 0, 1); play = 0; }, get playing(){ return !!play; }, play(){ play = play ? 0 : 1; if (play && k >= 1) k = 0; }, see(v, z, a, e){ k = v; play = 0; held = 1e12; if (z) zo = zoT = z; if (a != null) az = azT = a; if (e != null) el = elT = e; },
      drag(dx, dy){ held = performance.now(); azT -= dx*.0052; elT = clamp(elT + dy*.004, -1.45, 1.45); }, wheel(d){ held = performance.now(); zoT = clamp(zoT*Math.exp(d), .35, 2.4); }, home(){ azT = az + ((.5 - az) % TAU); elT = .34; zoT = 1; },
      upd(t, dt, w, h, pr, asp){
        if (play){ k += dt/DUR; if (k >= 1){ k = 1; hold += dt; if (hold > 5){ hold = 0; k = 0; } } } if (performance.now() - held > 5000) azT += dt*.035*Math.cos(t*.05); const e = 1 - Math.exp(-dt*5); az += (azT - az)*e; el += (elT - el)*e; zo += (zoT - zo)*e;
        let R = 11.5; const s = u.uS.value, q = u.uQ.value, E = u.uE.value; u.uT.value = t; u.uJ.value = 0; E.x = 0; u.uCr.value = 0; u.uSky.value = .85;
        // 1) сближение: расстояние — степень 0,4 от оставшейся фазы (формула Питерса)
        const x = clamp(k/K1, 0, 1), rem = Math.max(9, PH0*Math.pow(1 - x, 1.35) + 9*x), a0 = 6.0*Math.pow(rem/PH0, .4), ct = sm(.94, 1.0, x), y = clamp((k - K1)/(K2 - K1), 0, 1), ph = -(rem - 9) + (k > K1 ? (k - K1)*DUR*5.4 : 0); let a = a0*(1 - ct*.0); a = k > K1 ? a0*Math.pow(1 - sm(0, .55, y), 1) : a; const m1 = .535, c = Math.cos(ph), n = Math.sin(ph);
        u.uA.value.set(c*a*(1 - m1), 0, n*a*(1 - m1)); u.uB.value.set(-c*a*m1, 0, -n*a*m1); const pull = Math.pow(clamp(2.5/a, 0, 1.15), 3); s.set(1.20 + .22*sm(.1, .6, y), 1.22 - .1*sm(.1, .6, y), Math.min(.75, pull)*(1 - sm(.2, .6, y)), .35 + 1.1*sm(.80, 1, x) + .6*y); u.uCr.value = Math.pow(sm(.55, 1, x), 2)*.9 + 1.3*sm(0, .5, y);
        const fl = sm(.30, .82, y), dead = k > K2; u.uFl.value = fl*Math.pow(1 - sm(K2, K3 + .02, k), 1.5)*(dead ? 1 : .35 + .65*y); if (dead) s.x = 0;
        // 2) струи; 3) облако: время от получаса до двух недель, шкала логарифмическая
        const jt = sm(K2 - .035, K2 + .015, k)*(1 - sm(K3 - .05, K3 + .07, k)); u.uJ.value = jt; u.uMg.value = 2 + 11*sm(K2 - .03, K2 + .05, k);
        const g = clamp((k - K2)/(1 - K2), 0, 1), day = .02*Math.pow(700, Math.pow(g, .9)); if (dead){ E.x = .6 + 5.3*Math.pow(g, .55); E.y = 5.5*Math.pow(1 - g, 1.2) + .5; const hot = 1 - sm(0, .35, g); q.set(3.0*Math.exp(-day/1.6)*(1 - .0*hot) + .05, 1.7*sm(.02, .35, g)*Math.exp(-Math.max(0, day - 5)/9) + .25, sm(.45, .85, g), Math.exp(-day/1.1)*1.2); E.z = 1.5 + .5*hot + .15*g; u.uSky.value = .55 + .3*g; } E.w = .5 + 5*sm(.3, 1, y);
        R = 11.5 + 3.2*sm(K2, .75, k); const D = R*zo*Math.max(1, .78/asp), cam = X.cam; cam.fov = 40; cam.near = .05; cam.far = 200; cam.up.set(0, 1, 0); cam.position.set(D*Math.sin(az)*Math.cos(el), D*Math.sin(el), D*Math.cos(az)*Math.cos(el)); cam.lookAt(0, 0, 0); X.fit(); cam.updateMatrixWorld(); u.uM.value.setFromMatrix4(MT); X.labs.begin(cam, w, h); X.labs.end();
        // настоящее время до слияния и частота волны
        const Mg = 2.73*4.925e-6, am = a*10/(2.73*1.4766), tau = Math.pow(Math.max(am, 5.9), 4)/12.8*Mg, fz = Math.pow(Math.max(am, 5.9), -1.5)/Math.PI/Mg; info = { k, st:k < K1*.96 ? 0 : k < K2 ? 1 : k < K3 ? 2 : 3, ms:tau*1000, f:fz, km:a*10, day }; return info; },
      pre(kk, w, h, l){ const f = [.95, .85, .72, .62, .54, .48, .42][l] || .42, cam = X.cam; u.uIP.value.copy(cam.projectionMatrixInverse); u.uCW.value.copy(cam.matrixWorld); u.uN.value = l < 2 ? 60 : l < 4 ? 44 : 32; u.uPx.value = 2*Math.tan(cam.fov*Math.PI/360)/(h*kk*f); sh.pass(mat, kk, w, h, f); },
      free(){ sh.free(); mat.dispose(); vt.dispose(); X.sky.g.visible = true; } };
  }
  return { make };
})();
