// ===== Ветка станции VII «Сон и сознание» (итерация 6) =====
// Четыре слоя по Мандукья-упанишаде: засыпание (А) → сновидения (У) → осознанный сон → глубокий сон и
// турия (М и тишина). Сцена живёт в той же группе станции, что и фигура человека: фигура рассыпается и собирается лёжа,
// становится спящим, над ним — облако сна, под ним — «монитор» с записью: ЭЭГ засыпания, гипнограмма
// ночи, сигнал глазами из осознанного сна, медленные дельта-волны. Всё перетекает по глубине плавно:
// вес каждого слоя — треугольная функция от глубины, облако и запись смешиваются по весам.
// v202: точки уступили место свету. Небо сна — один лист с шейдером (пелена, узоры порога, туманность, кольцо, волны), спереди — тонкая дымка;
// спящий — рельеф с глубиной (141-sleeper.js); запись — латунный прибор: линия, шкала и подписи. Порядок центров — по Брахма-упанишаде.
const SKY_F = `uniform vec4 uW; uniform float uT, uTn, uRem, uL, uA, uDark; uniform vec2 uHd; varying vec2 q;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fb(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*vn(p); p = mat2(0.80, 0.60, -0.60, 0.80)*p*2.03 + 3.7; a *= 0.5; } return s; }
  const float CY = CYV; const float VT = VTV;
  // пелена: занавес с мягкими складками и светящимся нижним краем
  vec3 veil(vec2 p, float sd){ float e = VT - uL + 0.26*sin(p.x*0.85 + uT*0.16 + sd) + 0.15*sin(p.x*2.1 - uT*0.21 + sd*2.0) + 0.05*sin(p.x*5.3 + uT*0.3), h = p.y - e; if (h < -0.02) return vec3(0.0);
    float x = p.x + 0.35*sin(h*0.8 + uT*0.10 + sd), r = 0.30 + 0.70*vn(vec2(x*3.1 + sd*5.0, uT*0.10)); r *= 0.45 + 0.55*vn(vec2(x*11.0, uT*0.17 + sd)); r *= 0.75 + 0.25*vn(vec2(x*41.0, h*0.6));
    float b = smoothstep(-0.02, 0.10, h)*exp(-h*1.5)*1.10 + smoothstep(0.0, 0.8, h)*exp(-h*0.42)*0.42; vec3 c = mix(vec3(1.0, 0.44, 0.74), vec3(0.48, 0.38, 1.0), smoothstep(0.0, 0.75, h)); c = mix(c, vec3(0.14, 0.26, 0.78), smoothstep(0.7, 2.8, h));
    return c*r*b; }
  float hexd(vec2 p){ const vec2 s = vec2(1.0, 1.7320508); vec2 a = mod(p, s) - s*0.5, b = mod(p - s*0.5, s) - s*0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return 0.5 - max(dot(g, vec2(0.5, 0.8660254)), g.x); }
  float ln(float d, float w){ return 1.0 - smoothstep(w*0.5, w*1.9, d) + 0.30*exp(-d/(w*5.0)); }
  // формы-константы Клювера: простые полосы и соты, если смотреть на них в координатах коры (логарифм радиуса, угол)
  float form(float k, vec2 p, float px){ float r = max(length(p), 0.03), lr = log(r), th = atan(p.y, p.x)/6.2831853, e = px/r;
    if (k < 0.5) return ln(abs(fract(lr*2.1 - uT*0.05) - 0.5), 2.1*e*1.3);
    if (k < 1.5) return ln(abs(fract(lr*1.15 + th*5.0 - uT*0.04) - 0.5), 1.4*e*1.3);
    if (k < 2.5) return ln(hexd(vec2(th*16.0, lr*16.0/6.2831853 - uT*0.10)), 2.55*e*1.2);
    float a = abs(fract(th*14.0 + uT*0.006) - 0.5), b = abs(fract(lr*1.9 + 0.10*cos(fract(th*14.0 + uT*0.006)*6.2831853) - uT*0.03) - 0.5); return max(ln(a, 2.3*e*1.1), ln(b, 1.9*e*1.2)); }
  // туманность сновидений: одна текучая дымка с нитями; во время быстрого сна живее
  vec3 neb(vec2 p, out float dn){ vec2 z = p*0.62, w = vec2(fb(z + vec2(0.0, uTn*0.05)), fb(z + vec2(5.2, 1.3 - uTn*0.04))); vec2 v = z + 1.9*w; float a = fb(v*1.25 + vec2(uTn*0.03, -uTn*0.05)), b = vn(v*0.9 + 9.0 + uTn*0.03), r = 1.0 - abs(fb(v*2.3 + 4.0)*2.0 - 1.0);
    vec2 m = (p - vec2(0.25, CY + 0.15))/vec2(3.7, 1.75); float k = 1.0 - smoothstep(0.25, 1.05, length(m) + (w.x - 0.5)*0.8);
    // сон поднимается от головы спящего
    float s = clamp((p.y - uHd.y)/(CY - 0.7 - uHd.y), 0.0, 1.0), tx = mix(uHd.x, uHd.x + 1.0, s*s) + 0.16*sin(s*7.0 - uTn*0.5)*s, tw = 0.10 + 0.55*s; float tl = exp(-pow((p.x - tx)/tw, 2.0))*smoothstep(-0.02, 0.10, s)*(1.0 - smoothstep(0.75, 1.0, s)); k = max(k, tl*0.75);
    dn = smoothstep(0.30, 0.78, a + 0.12)*k; vec3 c = mix(vec3(0.32, 0.26, 0.98), vec3(0.98, 0.34, 0.66), smoothstep(0.32, 0.68, b)); c = mix(c, vec3(0.16, 0.74, 0.86), smoothstep(0.52, 0.80, w.y)); c = mix(c, vec3(1.0, 0.68, 0.36), smoothstep(0.60, 0.85, w.x)*0.75);
    return c*(dn*dn*0.95 + pow(r, 7.0)*k*0.55) + vec3(1.0, 0.92, 0.95)*pow(max(a - 0.42, 0.0)*3.0, 4.0)*k*0.20; }`;
function makeDream(root, fig, figObjs){
  const CY = 1.55, TY = -3.22, SCY = -1.02, SK = .00633, X0 = -3.12, X1 = 3.72, YM = .15, YS = .80;      // центр сна, ось прибора, ось спящего, поле записи
  const grp = new THREE.Group(); grp.visible = false; root.add(grp);
  const VTOP = CY + 3.2, VL = [2.75, VTOP - (SCY - 1.25)], add = { transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, extensions:{ derivatives:true } };
  const self = (o, ro) => { o.userData.self = true; o.frustumCulled = false; o.renderOrder = ro; return o; };
  // ---- спящий ----
  const slp = makeSleeper(SK), bed = slp.grp; bed.position.set(0, SCY, 0); grp.add(bed);
  const HX = slp.X(205), HY = SCY + slp.Y(60);
  // ---- небо сна ----
  const uS = { uW:{ value:new THREE.Vector4(1, 0, 0, 0) }, uT:U.time, uTn:{ value:0 }, uRem:{ value:0 }, uL:{ value:0 }, uA:{ value:0 }, uDark:{ value:0 }, uHd:{ value:new THREE.Vector2(HX, HY) } };
  const SV = `varying vec2 q; void main(){ q = position.xy + vec2(0.0, 1.10); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`, SF = SKY_F.replace("CYV", CY.toFixed(2)).replace("VTV", VTOP.toFixed(2));
  const sky = self(new THREE.Mesh(new THREE.PlaneGeometry(12.4, 8.0), new THREE.ShaderMaterial({ ...add, uniforms:uS, vertexShader:SV, fragmentShader:SF + `
    void main(){ vec3 c = vec3(0.0); float px = fwidth(q.x), dn = 0.0, ed = smoothstep(6.1, 3.6, abs(q.x))*smoothstep(5.05, 3.4, q.y)*smoothstep(-2.85, -2.3, q.y); if (ed < 0.004) discard;
      float calm = 1.0 - 0.80*uDark; c += (veil(q, 0.0) + 0.55*veil(q + vec2(0.7, -0.35), 2.4))*0.62*calm*(1.0 - 0.45*uW.y - 0.55*uW.z);
      vec2 o = q - vec2(0.0, CY);
      if (uW.x > 0.004){ float t = uT*0.10, k = mod(floor(t), 4.0), f = smoothstep(0.60, 1.0, fract(t)); vec2 p = o/vec2(1.12, 0.92); float v = form(k, p, px)*(1.0 - f); if (f > 0.0) v += form(mod(k + 1.0, 4.0), p, px)*f;
        float m = (1.0 - smoothstep(0.35, 1.0, length(o/vec2(3.3, 1.65))))*smoothstep(0.05, 0.30, length(o)), tw = smoothstep(0.30, 0.68, fb(q*0.85 + vec2(uT*0.10, -uT*0.07))); vec3 pc = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.56, 1.0), vn(q*0.8 + uT*0.08)); c += pc*min(v, 1.2)*m*(0.10 + 0.62*tw)*uW.x + vec3(0.30, 0.26, 0.62)*m*0.05*uW.x; }
      float wn = uW.y + 0.42*uW.z, ab = 1.0; vec2 ra = vec2(1.86, 1.20), pr = o; float rv = length(pr/ra), rg = max(length(pr/(ra*ra))/max(rv, 1e-3), 1e-3), rd = (rv - 1.0)/rg;      // кольцо осознанности: расстояние до эллипса
      if (wn > 0.004){ vec3 n = neb(q, dn); float win = mix(1.0, smoothstep(-0.05, 0.35, rd), uW.z); float fl = 0.0; for (int i = 0; i < 3; i++){ float fi = float(i), ph = uT*0.13 + fi*0.37, id = floor(ph); vec2 fc = vec2(h2(vec2(id, fi)) - 0.5, h2(vec2(id, fi + 5.0)) - 0.5)*vec2(4.6, 1.7); vec2 fd = o - fc; fl += pow(sin(fract(ph)*3.14159), 6.0)*exp(-dot(fd, fd)*2.6); }
        c += n*wn*win*(0.62 + 0.34*uRem)*(1.0 + fl*(0.4 + 0.9*uRem)); }
      if (uW.z > 0.004){ float an = atan(pr.y/ra.y, pr.x/ra.x), w = px*1.1, a = abs(rd); vec3 go = vec3(1.0, 0.76, 0.40);
        float gl = pow(0.5 + 0.5*cos(an - uT*0.22), 14.0) + 0.6*pow(0.5 + 0.5*cos(an - uT*0.22 - 2.7), 22.0); float ri = (1.0 - smoothstep(0.012, 0.012 + w, a))*(0.60 + 0.9*gl) + exp(-a*16.0)*(0.13 + 0.22*gl) + exp(-a*3.5)*0.050;
        float r2 = abs(rd - 0.13), tk = abs(fract(an/6.2831853*72.0 + uT*0.05) - 0.5)*6.2831853/72.0*1.5; ri += (1.0 - smoothstep(0.003, 0.003 + w, r2))*0.32 + (1.0 - smoothstep(0.004, 0.004 + w, tk))*smoothstep(0.05, 0.05 + w, rd)*(1.0 - smoothstep(0.095, 0.095 + w, rd))*0.30;
        c += go*ri*uW.z; if (rd < 0.0){ vec2 sq = q*13.0; float sh = h2(floor(sq)); vec2 sf = fract(sq) - 0.5; c += (vec3(0.022, 0.034, 0.105)*(1.0 - rv*rv*0.85) + vec3(0.9, 0.93, 1.0)*step(0.90, sh)*smoothstep(0.13, 0.0, length(sf))*(0.4 + 0.4*sin(uT*0.8 + sh*300.0)))*uW.z; }
        // луч от кольца к голове спящего
        vec2 A = vec2(-0.55, CY - 1.14), B = uHd + vec2(0.05, 0.10), d = B - A; float t = clamp(dot(q - A, d)/dot(d, d), 0.0, 1.12), dd = length(q - A - d*t), bw = mix(0.16, 0.46, t); float bm = exp(-dd*dd/(bw*bw))*smoothstep(0.0, 0.10, t)*(1.0 - smoothstep(0.92, 1.12, t)); bm *= 0.75 + 0.25*vn(vec2(dd*9.0, t*3.0 - uT*0.15)); c += go*bm*0.26*uW.z; }
      if (uW.w > 0.004){ vec2 p = o*vec2(1.0, 1.32); float r = length(p), ph = r*1.05 - uT*0.055, l = abs(fract(ph) - 0.5)/1.05, fo = exp(-r*0.62)*smoothstep(0.12, 0.6, r); c += (vec3(0.42, 0.56, 1.0)*((1.0 - smoothstep(0.006, 0.006 + px*1.4, l))*0.50 + exp(-l*9.0)*0.13)*fo + vec3(1.0, 0.92, 0.78)*(exp(-r*r*34.0)*0.95 + exp(-r*2.6)*0.24) + vec3(0.10, 0.15, 0.42)*exp(-r*0.7)*0.32)*uW.w; }
      // край тёмной воды под спящим
      float wy = YBV - q.y; if (wy > -0.03){ float g = vn(vec2(q.x*2.2 + uT*0.05, wy*34.0 - uT*0.22)); vec3 kc = uW.x*vec3(0.60, 0.50, 1.0) + uW.y*vec3(0.80, 0.42, 0.90) + uW.z*vec3(1.0, 0.76, 0.42) + uW.w*vec3(0.32, 0.46, 1.0); c += kc*(pow(g, 5.0)*0.36 + 0.030)*exp(-wy*3.4)*smoothstep(-0.03, 0.02, wy)*smoothstep(4.6, 1.5, abs(q.x)); }
      gl_FragColor = vec4(c*ed*uA, 1.0); }`.replace("YBV", (SCY + slp.YB).toFixed(3)) })), 2); sky.position.set(0, 1.10, -.35); grp.add(sky);
  // передняя дымка: пелена, накрывшая спящего, — прозрачнее и ближе к зрителю
  const haze = self(new THREE.Mesh(new THREE.PlaneGeometry(12.4, 8.0), new THREE.ShaderMaterial({ ...add, uniforms:uS, vertexShader:SV, fragmentShader:SF + `
    void main(){ float ed = smoothstep(6.0, 3.4, abs(q.x))*smoothstep(1.7, 0.2, q.y)*smoothstep(-2.75, -2.1, q.y), k = uA*(uW.y + 0.55*uW.z + 0.35*uW.w); if (ed*k < 0.004) discard;
      float a = fb(vec2(q.x*0.55 - uT*0.030, q.y*1.25 + uT*0.02)); a = smoothstep(0.40, 0.85, a); vec3 c = mix(vec3(0.40, 0.30, 0.95), vec3(0.95, 0.42, 0.70), vn(q*0.7 + 3.0)); c = mix(c, vec3(1.0, 0.74, 0.44), 0.55*uW.z); c = mix(c, vec3(0.22, 0.34, 0.95), uW.w);
      gl_FragColor = vec4((c*a*0.17 + veil(q, 4.0)*0.10*uW.y)*ed*k, 1.0); }` })), 9); haze.position.set(0, 1.10, 1.1); grp.add(haze);
  // в окне осознанности — сам спящий: он видит, что спит
  slp.mini.scale.setScalar(.335); slp.mini.position.set(0, CY - .10, -.1); grp.add(slp.mini);
  // ---- точки силуэта: дымка сна и перетекание «сидящий → лежащий» ----
  const slW = (px, py) => [slp.X(px), SCY + slp.Y(py)], sraw = atob(SLEEPER.d), u16 = k => sraw.charCodeAt(k) | (sraw.charCodeAt(k + 1) << 8);
  const SP = []; for (let i = 0; i < SLEEPER.n; i++){ const b = i*6; SP.push([u16(b)/65535*SLEEPER.W, u16(b + 2)/65535*SLEEPER.H, sraw.charCodeAt(b + 4)/255, sraw.charCodeAt(b + 5)]); }
  const topY = {}; SP.forEach(q => { if (q[3] > 3) return; const b = Math.floor(q[0]/12); topY[b] = Math.min(topY[b] ?? 1e9, q[1]); });
  const upE = SP.filter(q => q[3] <= 3 && q[1] < topY[Math.floor(q[0]/12)] + 6);
  const sAura = pts(520*Q, (i, o) => { const q = upE[Math.floor(Math.random()*upE.length)], [wx, wy] = slW(q[0], q[1]);
      o.p = [wx, wy, .25 + rn()*.2]; o.c = mixc(C(0xb9a6ff), C(0xfff1dc), Math.random()*.6); o.s = .35 + Math.random()*.55; },
    `float life = fract(aSeed*5.3 + uTime*(0.03 + aSeed*0.025));
     p = position + vec3(sin(life*5.0 + aSeed*30.0)*0.10, life*0.95, 0.0);
     a = sin(life*3.14159)*(1.0 - life)*0.42*uSharp;`);
  sAura.userData.self = true; grp.add(sAura);
  // position — точка сидящей фигуры (маска HM), aRnd — точка лежащей; середина пути — общее облако, медленно кружащее
  const mStart = HM.inside, MN = Math.round(5200*Math.max(.6, Q));
  const morph = pts(MN, (i, o) => {
      const id = mStart[Math.floor(Math.random()*mStart.length)], [x, y] = HM.toW(id % MS + Math.random(), Math.floor(id/MS) + Math.random());
      const q = SP[Math.floor(Math.random()*SP.length)], [ex, ey] = slW(q[0], q[1]);
      o.p = [x, y, rn()*.12]; o.rnd = [ex, ey, rn()*Math.min(q[3], 40)*SK*.9];
      o.c = mixc(C(0xbfd0ff), C(0xfff1dc), Math.random()*.5); o.s = .6 + Math.random()*.8; },
    `float m = clamp((uM - aSeed*0.22)/0.78, 0.0, 1.0);
     float e1 = smoothstep(0.0, 0.55, m), e2 = smoothstep(0.45, 1.0, m);
     vec3 S = position, E = aRnd, Cc = mix(S, E, 0.5) + vec3(0.0, 0.3, 0.0);
     vec3 h = fract(sin(vec3(aSeed*91.7, aSeed*37.3, aSeed*13.1))*vec3(4375.5, 2375.1, 7357.9)) - 0.5;
     vec3 off = h*vec3(6.2, 4.0, 2.4)*(0.75 + 0.25*sin(uTime*0.8 + aSeed*20.0));
     float an = m*2.6 + uTime*0.15;
     off.xy = mat2(cos(an), sin(an), -sin(an), cos(an))*off.xy;
     p = mix(mix(S, Cc + off, e1), E, e2);
     float mid = sin(m*3.14159);
     col = mix(col, mix(vec3(1.0, 0.86, 0.62), vec3(0.74, 0.66, 1.0), h.x + 0.5), mid*0.7);
     a = uA*(0.42 + 0.12*mid)*(0.7 + 0.3*sin(uTime*3.0 + aSeed*50.0));
     s *= 1.0 + 0.15*mid;`, 1, "uniform float uM; uniform float uA;\n");
  morph.material.uniforms.uM = { value: 0 }; morph.material.uniforms.uA = { value: 0 };
  morph.userData.self = true; morph.renderOrder = 10; grp.add(morph);
  // ---- гипнограмма: типичная ночь здорового взрослого, ≈ 8 часов, циклы около 90 минут.
  // В начале ночи больше глубокого сна (N3), к утру длиннее периоды REM
  const STG = { W: .44, R: .22, N1: 0, N2: -.22, N3: -.44 };
  const NIGHT = [["W",12],["N1",5],["N2",15],["N3",38],["N2",10],["R",10],
                 ["N2",25],["N3",28],["N2",14],["R",20],
                 ["N1",3],["N2",38],["N3",8],["N2",14],["R",26],
                 ["N2",48],["R",34],["W",3],
                 ["N1",3],["N2",46],["R",40],["W",4]];
  const NT_MIN = NIGHT.reduce((s, x) => s + x[1], 0);
  const stageAt = s => { let m = s*NT_MIN; for (const [k, d] of NIGHT){ if (m < d) return k; m -= d; } return "W"; };
  const HN = 1024, hd = new Uint8Array(HN*4); for (let i = 0; i < HN; i++){ const st = stageAt((i + .5)/HN); hd[i*4] = Math.round((STG[st] + .5)*255); hd[i*4 + 1] = st === "R" ? 255 : 0; hd[i*4 + 3] = 255; }
  const hTex = new THREE.DataTexture(hd, HN, 1, THREE.RGBAFormat); hTex.minFilter = hTex.magFilter = THREE.LinearFilter; hTex.needsUpdate = true;
  // ---- прибор: латунная оправа, тёмное стекло, шкала и живая линия ----
  const uP = { uW:uS.uW, uT:U.time, uA:uS.uA, uCur:{ value:0 }, uHv:{ value:0 }, uH:{ value:hTex } };
  const plate = self(new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.72), new THREE.ShaderMaterial({ transparent:true, depthTest:false, depthWrite:false, extensions:{ derivatives:true }, uniforms:uP,
    vertexShader:`varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader:`uniform vec4 uW; uniform float uT, uA, uCur, uHv; uniform sampler2D uH; varying vec2 q;
      const float X0 = ${X0.toFixed(2)}, X1 = ${X1.toFixed(2)}, YM = ${YM.toFixed(2)}, YS = ${YS.toFixed(2)};
      float bx(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
      // четыре записи; формулы повторены в JS для сигнала глазами
      float sig(float s){ float v = 0.0;
        if (uW.x > 0.004){ float t = s*4.0 + uT*0.9, m = 0.5 + 0.5*sin(t*0.45); v += uW.x*((1.0 - m)*0.13*sin(62.8318*t) + m*0.24*sin(34.5575*t + 1.3) + 0.05*sin(13.1947*t + 0.4) + 0.03*sin(106.814*t + 2.2)); }
        if (uW.y > 0.004) v += uW.y*(texture2D(uH, vec2(s, 0.5)).r - 0.5);
        if (uW.z > 0.004){ float t = s*5.0 + uT, z = mod(t, 7.0), y = 0.04*sin(10.681*t) + 0.03*sin(24.504*t + 1.0); if (z > 1.0 && z < 3.0) y += 0.42*clamp(sin(6.2831853*(z - 1.0))*4.0, -1.0, 1.0)*smoothstep(1.0, 1.12, z)*(1.0 - smoothstep(2.88, 3.0, z)); v += uW.z*y; }
        if (uW.w > 0.004){ float t = s*5.0 + uT*0.6; v += uW.w*(0.34*sin(6.9115*t + 0.3) + 0.10*sin(3.4558*t + 1.9) + 0.035*sin(43.982*t)); }
        return v*YS + YM; }
      float sg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d*clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0)); }
      void main(){ float d = bx(q, vec2(4.16, 0.80), 0.20), px = fwidth(q.x); vec3 c = vec3(0.0); float a = 0.0; if (d > px) discard;
        float ins = d + 0.075; vec2 g = normalize(vec2(dFdx(d), dFdy(d)) + 1e-6);
        // стекло
        c = mix(vec3(0.020, 0.028, 0.062), vec3(0.008, 0.011, 0.026), smoothstep(0.7, -0.7, q.y)) + vec3(0.10, 0.13, 0.24)*smoothstep(0.22, 0.0, abs(q.y - 0.62 + q.x*0.02))*0.22; a = 0.80;
        float s = (q.x - X0)/(X1 - X0), inx = smoothstep(-0.004, 0.0, s)*smoothstep(1.004, 1.0, s); vec3 gr = vec3(0.86, 0.64, 0.34);
        // сетка и деления
        float gx = abs(fract(s*8.0 + 0.5) - 0.5)*(X1 - X0)/8.0, gm = abs(fract(s*48.0 + 0.5) - 0.5)*(X1 - X0)/48.0, w = px*0.9, y0 = YM - 0.5*YS - 0.03; float iny = step(y0, q.y)*step(q.y, YM + 0.5*YS + 0.03);
        c += gr*(1.0 - smoothstep(0.0, w*1.3, gx))*iny*inx*0.16; float hy = abs(fract((q.y - YM)/(0.22*YS) + 0.5) - 0.5)*0.22*YS; c += gr*(1.0 - smoothstep(0.0, w*1.3, hy))*iny*inx*(0.05 + 0.10*uW.y);
        float big = 1.0 - smoothstep(0.004, 0.004 + w, gx), tk = max((1.0 - smoothstep(0.002, 0.002 + w, gm))*step(y0 - 0.055, q.y), big*step(y0 - 0.10, q.y))*step(q.y, y0 - 0.005); c += gr*tk*inx*0.85; c += gr*(1.0 - smoothstep(0.003, 0.003 + w, abs(q.y - y0 + 0.002)))*inx*0.60;
        // линия записи: расстояние до ломаной
        if (s > -0.02 && s < 1.02){ float h = 0.0105, m = 9.0; vec2 A = vec2(q.x - 4.0*h, 0.0); A.y = sig((A.x - X0)/(X1 - X0)); for (int i = 0; i < 8; i++){ vec2 B = vec2(A.x + h, 0.0); B.y = sig(clamp((B.x - X0)/(X1 - X0), 0.0, 1.0)); m = min(m, sg(q, A, B)); A = B; }
          float past = mix(1.0, mix(0.26, 1.0, step(s, uCur)), uW.y), rem = texture2D(uH, vec2(clamp(s, 0.0, 1.0), 0.5)).g*uW.y; vec3 tc = mix(vec3(1.0, 0.90, 0.72), vec3(0.74, 0.80, 1.0), uW.w + 0.55*uW.y); tc = mix(tc, vec3(1.0, 0.50, 0.76), rem); float ef = smoothstep(0.0, 0.05, s)*inx;
          c += tc*((1.0 - smoothstep(0.010, 0.010 + px*1.2, m))*0.95 + exp(-m*26.0)*0.30)*past*ef; float yy = sig(clamp(s, 0.0, 1.0)); c += tc*step(q.y, yy)*step(y0, q.y)*(0.05 + 0.13*rem)*past*uW.y*inx*smoothstep(-0.5, 0.4, q.y);
          float cx = X0 + uCur*(X1 - X0); c += vec3(1.0, 0.80, 0.46)*(1.0 - smoothstep(0.004, 0.004 + px, abs(q.x - cx)))*iny*uW.y*(0.45 + 0.4*uHv); }
        // латунь
        float t = clamp((d + 0.0375)/0.0375, -1.0, 1.0), k = smoothstep(-0.075 - px, -0.075, d); vec3 n = vec3(g*t, sqrt(max(0.0, 1.0 - t*t))); float df = max(dot(n, normalize(vec3(-0.45, 0.78, 0.45))), 0.0), sp = pow(max(dot(n, normalize(vec3(-0.35, 0.70, 0.90))), 0.0), 30.0);
        vec3 br = vec3(0.82, 0.56, 0.26)*(0.13 + 0.80*df + 0.10*sin(q.x*1.3 + 0.6)) + vec3(1.0, 0.86, 0.58)*sp*(0.55 + 0.45*sin(q.x*0.9 - uT*0.25)) + vec3(0.20, 0.26, 0.50)*max(-n.y, 0.0)*0.25; c = mix(c, br, k); a = mix(a, 1.0, k); c *= mix(1.0, 0.45 + 0.55*smoothstep(0.0, 0.10, -ins), 1.0 - k);
        // винты по углам
        vec2 sc = vec2(abs(q.x) - 3.98, abs(q.y) - 0.62); float sr = length(sc), sm = 1.0 - smoothstep(0.045, 0.045 + px, sr); vec3 sn = vec3(sc*vec2(sign(q.x), sign(q.y))/0.045, 0.6); c = mix(c, vec3(0.74, 0.50, 0.24)*(0.35 + 0.75*max(dot(normalize(sn), normalize(vec3(-0.45, 0.78, 0.6))), 0.0))*(1.0 - 0.75*(1.0 - smoothstep(0.006, 0.006 + px, abs(sc.x*0.8 + sc.y*0.6)))), sm);
        gl_FragColor = vec4(c, a*(1.0 - smoothstep(-px, 0.0, d))*uA); }` })), 12); plate.position.set(0, TY, .2); grp.add(plate);
  const cursor = glow(0xffd88a, .42, 0); cursor.userData.self = true; cursor.renderOrder = 13; cursor.material.depthTest = false; grp.add(cursor);
  // подписи
  // текст на стекле прибора лежит в его плоскости
  const flat = (txt, x, y, h, c) => { const k = document.createElement("canvas"), g = k.getContext("2d"), F = "400 60px Forum, Georgia, serif"; g.font = F; k.width = Math.ceil(g.measureText(txt).width) + 24; k.height = 80; g.font = F; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(txt, k.width/2, 42);
    const tx = new THREE.CanvasTexture(k); tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4; const o = self(new THREE.Mesh(new THREE.PlaneGeometry(h*k.width/80, h), new THREE.MeshBasicMaterial({ map:tx, transparent:true, opacity:0, depthTest:false, depthWrite:false, fog:false })), 13); o.position.set(x, y, .21); grp.add(o); return o; };
  const lab = (txt, x, y, h, c) => { const s = haloLabel(txt, h, c); s.position.set(x, y, .22); grp.add(s); return s; };
  const yl = [["Бодр.", "W"], ["REM", "R"], ["N1", "N1"], ["N2", "N2"], ["N3", "N3"]].map(([t, k]) => flat(t, X0 - .42, TY + YM + STG[k]*YS, .235, k === "R" ? "#FFB3D9" : "#CFC6FF"));
  const capY = TY - .54, CH0 = innerWidth < 760 ? .37 : .285;
  const caps = [flat("ЭЭГ засыпания: альфа 8–12 Гц → тета 4–7 Гц", .30, capY, CH0, "#F1E4C6"),
                flat("Гипнограмма ночи · ≈ 8 часов, циклы около 90 минут", .30, capY, CH0, "#F1E4C6"),
                flat("Движения глаз: Л-П-Л-П — знак, поданный из сна", .30, capY, CH0, "#F1E4C6"),
                flat("Глубокий сон: медленные дельта-волны 0,5–4 Гц", .30, capY, CH0, "#F1E4C6")];
  const syl = [lab("А · бодрствование", 0, CY + 2.35, .52), lab("У · сновидение", 0, CY + 2.35, .52),
               lab("У · сон узнан", 0, CY + 2.35, .52), lab("М · глубокий сон → турия", 0, CY + 2.35, .52)];
  const fb = []; for (const o of figObjs) if (o.material) fb.push([o, o.material.uniforms && o.material.uniforms.uOpacity ? -1 : o.material.opacity]);
  let lie = 0, lastT = 0, rem = 0, dimWas = 1, figSaved = null, vL = 0, vDark = 0, bP = 0, bF = 13, cur = 0, hs = -1, HIT = null;
  const W4 = [0, 0, 0, 0], KEY = [[.60, .58, 1.02], [.84, .58, .98], [1.05, .82, .54], [.34, .46, .98]], LT = [0, .16, .26, .86], CHW = [[.1, .1, .1, .1, .2, 1, .3], [.1, .1, .1, .2, 1, .25, .15], [.1, .1, .1, .2, .9, .9, .35], [.05, .05, .05, .85, .1, .15, 1]];      // свет ключа, «тело → свет», центры: глаза → горло → горло и лоб → сердце и темя
  const eog = tt => { const q = ((tt % 7) + 7) % 7; return q > 1 && q < 3 ? clamp(Math.sin(TAU*(q - 1))*4, -1, 1)*smooth(1, 1.12, q)*(1 - smooth(2.88, 3, q)) : 0; }, eA = tt => { const q = ((tt % 7) + 7) % 7; return smooth(.8, 1.1, q)*(1 - smooth(2.9, 3.4, q)); };
  const STN = { W:["Бодрствование", "Короткие пробуждения бывают у всех, утром их обычно не помнят.", "к утру таких пробуждений больше"],
    R:["Быстрый сон (REM)", "Глаза быстро движутся под веками, мышцы тела расслаблены, сны самые яркие и сюжетные.", "к утру эти периоды длиннее"],
    N1:["Стадия N1 · порог сна", "Мысли теряют порядок, вспыхивают узоры и обрывки сцен. Разбудить легко.", "занимает лишь несколько минут за раз"],
    N2:["Стадия N2 · лёгкий сон", "На записи появляются сонные веретёна и K-комплексы, сердце и дыхание замедляются.", "на неё приходится около половины ночи"],
    N3:["Стадия N3 · глубокий сон", "Большие медленные дельта-волны. Разбудить труднее всего.", "больше всего её в первой половине ночи"] };
  const va = new THREE.Vector3(), eu = new THREE.Euler(), gq = new THREE.Quaternion(), bM = new THREE.Matrix4(), bT = new THREE.Matrix4();
  return {
    grp, get dim(){ return 1 - smooth(.02, .22, lie); },      // видимость сидящей фигуры
    // курсор над гипнограммой: ночь идёт за ним, стадия называет себя
    probe(mx, my, on){ HIT = null; if (!on || W4[1] < .8 || lie < .99){ hs = -1; return null; } const pr = (x, y) => { va.set(x, y, .2); grp.localToWorld(va); va.project(camera); return [(va.x + 1)/2*W, (1 - va.y)/2*H]; };
      const A = pr(X0, TY + YM - .5*YS), B = pr(X1, TY + YM + .5*YS), s = (mx - A[0])/(B[0] - A[0]); if (s < -.01 || s > 1.01 || my < B[1] - 8 || my > A[1] + 22){ hs = -1; return null; }
      hs = clamp(s, 0, .9999); const k = stageAt(hs), n = STN[k]; return HIT = { kind:"slp", h:1, box:{ x:mx, y:B[1] - 104, r:0 }, m:{ id:k, name:n[0], desc:n[1], note:n[2] } }; },
    update(t, on, d, v){
      const dt = Math.min(.1, Math.max(0, t - lastT)); lastT = t;
      if (on) SLP.want();
      // переход без вспышки: сидящая фигура рассыпается облаком, облако собирается в лежащую (и обратно при выходе)
      lie = on ? Math.min(1, lie + dt/3.6) : Math.max(0, lie - dt/2.8);
      const le = smooth(.8, 1, lie), kr = SLP.k;     // проявление лежащей
      const dim = 1 - smooth(.02, .22, lie);         // растворение сидящей
      // пока сидящая растворена, прячем её совсем: общий фейд станции может вернуть ей прозрачность
      const hide = lie > .26;
      if (hide){ if (!figSaved) figSaved = fb.map(([o]) => o.visible); for (const [o] of fb) o.visible = false; }
      else if (figSaved){ fb.forEach(([o], k) => o.visible = figSaved[k]); figSaved = null; }
      if (dim !== 1 || dimWas !== 1){
        for (const [o, b] of fb){ if (b < 0) o.material.uniforms.uOpacity.value = v*dim; else o.material.opacity = b*v*dim; }
        dimWas = dim;
      }
      grp.visible = lie > 0;
      if (lie <= 0) return 0;
      const mk = le*kr; morph.visible = lie < .999 || kr < 1;
      morph.material.uniforms.uM.value = lie; morph.material.uniforms.uA.value = v*smooth(0, .05, lie)*(1 - mk);
      const pres = smooth(.6, 1, lie);
      { const as = W/H, k = as > 1 ? clamp((as - .55)/1.15, .67, 1) : 1, m = smooth(.25, .85, lie), sc = 1 + (k - 1)*m; grp.scale.setScalar(sc); grp.position.set((1 - k)*2.5*m, (1 - k)*-.35*m, 0); }      // узкое окно: сцена меньше и правее, чтобы голова не уходила под текст
      if (on) for (let k = 0; k < 4; k++) W4[k] = Math.max(0, 1 - Math.abs(clamp(d, 0, 3) - k));
      // пелена опускается медленно: и при входе, и от слоя к слою
      const tL = on && lie > .55 ? W4[0]*VL[0] + (1 - W4[0])*VL[1] : 0;
      vL += (tL - vL)*Math.min(1, dt*(tL > vL ? .45 : 1.2)); vDark += (W4[3] - vDark)*Math.min(1, dt);
      // курсор ночи: 8 часов за 48 секунд или рука читателя
      cur = hs >= 0 ? cur + (hs - cur)*Math.min(1, dt*9) : (cur + dt/48) % 1; const stg = stageAt(cur);
      rem += ((stg === "R" ? 1 : 0) - rem)*Math.min(1, dt*2); const rw = W4[1]*rem;
      uS.uW.value.set(W4[0], W4[1], W4[2], W4[3]); uS.uRem.value = Math.max(rem*W4[1], .35*W4[2]); uS.uTn.value += dt*(.55 + 1.1*rw); uS.uL.value = vL; uS.uDark.value = vDark; uS.uA.value = pres*v; uP.uCur.value = cur; uP.uHv.value = hs >= 0 ? 1 : 0;
      haze.visible = W4[0] < .98;
      // дыхание меняется с фазой: ровное и медленное в медленном сне, чаще и неровнее в быстром
      const fT = 13*W4[0] + (12.5 + (4 + 2*Math.sin(t*.9) + 1.5*Math.sin(t*2.3))*rem)*W4[1] + 15*W4[2] + 11*W4[3]; bF += (fT - bF)*Math.min(1, dt*1.5); bP += dt*bF/60*TAU; const br = reduce ? 0 : .5 - .5*Math.cos(bP);
      const sh = slp.sh; sh.uBt.value = br*(1 + .25*W4[3]); let r = 0, g = 0, b = 0, lt = 0; for (let k = 0; k < 4; k++){ r += W4[k]*KEY[k][0]; g += W4[k]*KEY[k][1]; b += W4[k]*KEY[k][2]; lt += W4[k]*LT[k]; }
      const kb = .92 + .10*br + .16*rw*Math.sin(t*.7); sh.uKey.value.setRGB(r*kb, g*kb, b*kb); sh.uLt.value = lt; sh.uGold.value = W4[2];
      for (let k = 0; k < 7; k++){ let c = 0; for (let j = 0; j < 4; j++) c += W4[j]*CHW[j][k]; slp.uCh.value[k] = c*(.78 + .34*br); }
      const te = 5 + t; slp.set(v, mk < .999 ? mk : 1, le*kr*v*.95, eog(te), W4[2]*v*pres*eA(te)*.9, W4[2]*v*pres*.95);
      // фигура чуть поворачивается сама, за курсором и рукой
      const f = reduce ? 0 : 1; eu.set(Math.sin(t*.13)*.012*f, Math.sin(t*.19)*.045*f + (pointerIn && W > 760 ? ndc.x*.05 : 0), 0); bed.quaternion.setFromEuler(eu); if (GRAB.lim2 && on) bed.quaternion.premultiply(gq.copy(GRAB.q));
      // камера в осях неповёрнутой фигуры: сдвиг рельефа идёт вдоль её лучей
      bM.copy(grp.matrixWorld).multiply(bT.makeTranslation(bed.position.x, bed.position.y, bed.position.z)); sh.uM0.value.getNormalMatrix(bT.multiplyMatrices(camera.matrixWorldInverse, bM)); sh.uCb.value.copy(camera.position).applyMatrix4(bM.invert());
      slp.mini.position.y = CY - .10 + .03*Math.sin(t*.3); slp.mini.rotation.y = Math.sin(t*.19 + .6)*.12*f;
      sAura.material.uniforms.uSharp.value = le*v*(1 - .6*W4[3]);
      // перо прибора: на гипнограмме — у текущей минуты, на живых записях — у правого края
      cursor.position.set(X0 + cur*(X1 - X0), TY + YM + STG[stg]*YS, .24); cursor.material.opacity = pres*v*W4[1]*.9;
      yl.forEach(s => s.material.opacity = pres*v*W4[1]*.95);
      caps.forEach((s, k) => s.material.opacity = pres*v*smooth(.45, .9, W4[k]));
      syl.forEach((s, k) => s.material.opacity = (W < 760 ? 0 : 1)*pres*v*.9*smooth(.45, .9, W4[k]));   // в портрете слог уходит под шапку
      return 1 - dim;
    }
  };
}
const DREAM_LV = [
  { short:"Засыпание", kind:"dream", name:"Засыпание", sub:"Гипнагогия · порог сна", scale:"ЭЭГ: альфа → тета",
    lead:"Между бодрствованием и сном есть короткая полоса — гипнагогия. Мысли теряют порядок, перед закрытыми глазами вспыхивают узоры, лица, сцены; тело может вздрогнуть, будто оступилось. Это первая стадия сна, N1: всего несколько минут за ночь.",
    hint:"Листайте — глубже в сон",
    sci:[["s","На ЭЭГ в спокойном бодрствовании с закрытыми глазами — альфа-ритм 8–12 Гц. При засыпании он распадается и сменяется тета-волнами 4–7 Гц, а глаза медленно плавают под веками"],
         ["s","Lacaux и соавт., 2021 (Science Advances): 103 человека решали задачу со скрытым правилом. Кто провёл в стадии N1 хотя бы 15 секунд, находил правило в 83% случаев, оставшиеся бодрыми — в 31%, а провалившиеся глубже, в N2, — лишь в 14%"],
         ["s","Метод опыта — тот, что приписывают Эдисону и Дали: задремать с лёгким предметом в руке. Он выпадает, будит — и мысль с порога сна можно успеть записать"],
         ["s","Вздрагивание при засыпании — гипнические подёргивания — бывает у большинства людей и обычно безвредно"],
         ["h","Почему именно такие узоры: в 2001 году Бресслофф, Коуэн и соавт. показали на модели, что полосы спонтанной активности в первичной зрительной коре (V1) из-за её «логарифмической» карты сетчатки видятся как туннели и спирали. Модель многое объясняет, но остаётся моделью"],
         ["t","Сверху опускается пелена — образ перехода в другой мир сна. В ней тускло мерцают узоры, которые люди часто видят на пороге сна: туннели, спирали, решётки, паутина («формы-константы» Генриха Клювера). Это образ, а не запись чьих-то видений"]],
    trad:["Мандукья-упанишада: сознание проходит четыре состояния. Первое — бодрствование, Вайшванара, «обращённое вовне»; ему соответствует звук А в слоге АУМ",
          "Брахма-упанишада даёт каждому состоянию место в теле: бодрствование — в глазах, сновидение — в горле, глубокий сон — в сердце, турия — в темени. Эти центры и загораются на спящем от слоя к слою",
          "Тибетская йога сна начинается на этом пороге: засыпать, удерживая внимание — на образе света в горловом центре, — чтобы не потерять нить сознания",
          "Йога-нидра, «сон йогина»: лёжа, в полном расслаблении, оставаться в сознании на самой грани сна"],
    prac:"Перед сном лечь на спину, расслабить тело по частям и следить, как мысли превращаются в образы. Не удерживать и не гнать их — только заметить момент перехода. Если проснулись с идеей — запишите сразу." },
  { short:"Сновидения", kind:"dream", name:"Сон и сновидения", sub:"Ритм ночи · быстрый сон", scale:"циклы ≈ 90 мин",
    lead:"Ночь — не провал, а ритм: четыре–шесть циклов примерно по 90 минут. Медленный сон чередуется с быстрым (REM). В начале ночи больше глубокого медленного сна, к утру длиннее периоды REM — и сновидения в них ярче и сюжетнее.",
    hint:"Ведите курсор по записи ночи — сон изменится", hintT:"Проведите пальцем по записи ночи — сон изменится",
    sci:[["s","Быстрый сон открыли Юджин Азеринский и Натаниэл Клейтман в 1953 году: глаза под веками быстро движутся, мозг активен почти как днём, а мышцы тела выключены — поэтому сон не разыгрывается движениями"],
         ["s","У взрослого REM занимает около 20–25% ночи. Остальное — медленный сон: лёгкие стадии N1 и N2 и глубокая N3"],
         ["s","Разбуженные в REM чаще всего рассказывают о сновидениях, но сны бывают и в медленном сне — обычно короче и ближе к обрывкам мыслей"],
         ["s","Сон нужен памяти: в медленном сне гиппокамп «проигрывает» события дня, и они закрепляются в коре"],
         ["h","Очищает ли сон мозг? В 2013 году у мышей нашли, что во сне межклеточное пространство мозга расширяется примерно на 60% и отходы выводятся быстрее (глимфатическая система). В 2024 году группа Miao и Франкса получила у мышей обратное — во сне выведение медленнее. Спор не закрыт"],
         ["t","На экране — типичная гипнограмма здорового взрослого. У каждого ночь своя. Пелена накрыла спящего: внешний мир отрезан, сознание живёт среди собственных образов. Цвета и формы сна — художественный образ"]],
    trad:["Мандукья: второе состояние — сон со сновидениями, Тайджаса, «сияющее». Сознание обращено внутрь и само творит образы; ему соответствует У",
          "Аборигены Австралии — Время сновидений: мир сотворён во сне предков и продолжает им сниться",
          "Античность и Библия: сон как послание — лестница Иакова; в святилищах Асклепия больные спали ради исцеляющего сна (инкубация)",
          "Юнг: сновидение уравновешивает однобокость дневного сознания и говорит языком символов"],
    prac:"Дневник снов: тетрадь у кровати. Утром, не вставая и не беря телефон, запишите всё, что помнится, даже обрывок. Через две-три недели снов вспоминается заметно больше." },
  { short:"Осознанный сон", kind:"dream", name:"Осознанные сновидения", sub:"Знать, что спишь", scale:"REM + ясность",
    lead:"Иногда во сне вспыхивает понимание: «это сон». Сон продолжается, но спящий уже видит его как сон и может в нём действовать. Наука долго считала это байкой — пока спящие не научились подавать знаки из сна глазами.",
    hint:"Следите за записью: Л-П-Л-П — это сигнал спящего",
    sci:[["s","Кит Херн (1975) и Стивен Лаберж (1981): во сне мышцы тела выключены, а глаза — нет. Осознав сон, человек двигает глазами по договорённости — влево-вправо-влево-вправо, — и этот рисунок виден на записи, хотя ЭЭГ в тот же момент показывает быстрый сон"],
         ["s","Konkoly и соавт., 2021 (Current Biology): лаборатории в США, Франции, Германии и Нидерландах задавали спящим вопросы — например, простые примеры на сложение — и получали ответы движениями глаз прямо из сна"],
         ["s","Хотя бы раз осознанный сон видели около 55% людей, почти четверть — раз в месяц и чаще (мета-анализ Saunders и соавт., 2016)"],
         ["s","В осознанном сне сильнее работают лобные отделы коры — те, что днём отвечают за самонаблюдение и контроль; в обычном REM они приглушены"],
         ["t","Золотое кольцо — образ осознанности. В нём спящий видит самого себя: сон продолжается, но виден как сон. Огоньки на веках повторяют сигнал Л-П-Л-П с записи. Это образ, а не изображение сна"]],
    trad:["Тибетский буддизм — йога сна (милам), одна из Шести йог Наропы: узнать сон как сон, научиться менять его и наконец увидеть, что и дневной мир той же природы",
          "Чжуан-цзы: ему приснилось, что он бабочка, и, проснувшись, он не мог решить — Чжуан Чжоу ли снилась бабочка, или бабочке снится Чжуан Чжоу",
          "Аристотель, «О сновидениях»: иногда во сне что-то в нас говорит, что являющееся — лишь сон"],
    prac:"Проверка реальности: несколько раз в день всерьёз спросите себя «сплю ли я?» и проверьте — перечитайте текст (во сне он меняется), посмотрите на руки, попробуйте вдохнуть с зажатым носом. Привычка переходит в сон, и однажды проверка сработает там." },
  { short:"Турия", kind:"dream", name:"Глубокий сон и турия", sub:"Без образов · свидетель", scale:"ЭЭГ: дельта 0,5–4 Гц",
    lead:"В глубоком медленном сне образов нет: мозг идёт большими медленными волнами. Традиции называют это блаженным покоем, а за ним указывают четвёртое — турию: чистое осознавание, присутствующее во всех трёх состояниях.",
    hint:"Дальше — вглубь тела, к клетке",
    sci:[["s","Стадия N3 — дельта-волны 0,5–4 Гц большой амплитуды. Глубже всего этот сон в первых циклах ночи; в нём выделяется больше всего гормона роста"],
         ["s","Lutz и соавт., 2004 (PNAS): у буддийских монахов с многолетней практикой медитация сострадания вызывала мощные согласованные гамма-колебания, каких не было у новичков"],
         ["h","Сохранение осознанности в глубоком сне описывают опытные практики («ясный свет», турия). Лабораторные работы об этом есть, но пока на малых группах"],
         ["h","На пороге смерти: van Lommel и соавт., 2001 (Lancet) — 18% из 344 пациентов после остановки сердца рассказали о переживаниях, близких к смерти. AWARE II (Parnia и соавт., 2023): у части реанимируемых ЭЭГ возвращалась к почти нормальной — местами спустя час реанимации, — а часть выживших помнила осознанные переживания"],
         ["h","Borjigin и соавт.: в 2013 году у крыс в первые 30 секунд после остановки сердца — всплеск согласованных гамма-волн; в 2023 году похожий всплеск увидели у двух из четырёх умирающих пациентов после отключения ИВЛ. Это говорит об остаточной работе мозга, но не решает, что такое сознание"],
         ["t","Пелена темнеет и затихает, тело становится светом; расходящиеся кольца — образ медленных волн; неподвижный свет в центре — символ «свидетеля», о котором говорят традиции"]],
    trad:["Мандукья: третье состояние — глубокий сон, Праджня, «сплошное сознание», без желаний и без образов; ему соответствует М. Четвёртое, турия, — тишина после АУМ: не обращённое ни внутрь, ни вовне, мирное, недвойственное — это Атман",
          "Тибетский буддизм — йога ясного света: узнать свет сознания в глубоком сне. По учению, то же узнавание нужно и в момент смерти, в бардо",
          "Рамана Махарши: то «Я», что было и в бодрствовании, и во сне, и в глубоком сне, и есть истинное; путь к нему — вопрос «Кто я?»"],
    prac:"Утром, едва проснувшись, прежде чем вспомнить дела, спросите себя: «Что было, пока я спал без снов?» Не ищите ответа словами — побудьте в той тишине, из которой проснулись, и заметьте: что-то знает, что спалось хорошо." }
];


// радиусы орбит сжаты по корню из большой полуоси, периоды — по a^0.75 (тот же
// корень от кеплеровского a^1.5). Порядок и соотношения сохранены: Меркурий явно
// быстрее Земли, Земля явно быстрее Юпитера, но Нептун не стоит на месте
// сжатие радиусов: a^0.38 со сдвигом. Чистый корень прижимал Меркурий, Венеру, Землю и Марс
// вплотную к Солнцу — они тонули в его ореоле; этот закон даёт им различимый зазор, сохраняя
// порядок и монотонность. Нептун ровно 2.9 — вся система помещается в кадр, камеру двигать не надо
const S_ORB = a => (.30 + Math.pow(a, .38))*0.7351;
const S_PER = a => 12.86*Math.pow(a, .75);          // секунд на оборот; Земля — 12,9
const S_RAD = rk => .078*Math.pow(rk/6371, .40);   // видимый радиус планеты: без сжатия Меркурий
                                                   // рядом с Юпитером был бы невидим

const PLN = [
  { k:"mer", nm:"Меркурий", a:.387,  e:.206, inc:7.00, M0:0.7, rk:2440,  c1:0xb9a893, c2:0x6a5f55, ax:0.0, hal:0xc9a978 },
  { k:"ven", nm:"Венера",   a:.723,  e:.007, inc:3.39, M0:2.3, rk:6052,  c1:0xf2dc9e, c2:0xc98f4e, ax:177.4, hal:0xffd070 },
  { k:"ear", nm:"Земля",    a:1.000, e:.017, inc:0.00, M0:4.1, rk:6371,  c1:0x3f8fe0, c2:0x57b77a, ax:23.4, hal:0x5aa8ff },
  { k:"mar", nm:"Марс",     a:1.524, e:.093, inc:1.85, M0:5.6, rk:3390,  c1:0xd06b3c, c2:0x8a3f22, ax:25.2, hal:0xff6b35 },
  { k:"jup", nm:"Юпитер",   a:5.203, e:.049, inc:1.30, M0:1.2, rk:69911, c1:0xd8c0a0, c2:0x9a7550, ax:3.1, hal:0xffc27a },
  { k:"sat", nm:"Сатурн",   a:9.537, e:.057, inc:2.49, M0:3.4, rk:58232, c1:0xe8d7a8, c2:0xb79a63, ax:26.7, hal:0xffd98a },
  { k:"ura", nm:"Уран",     a:19.19, e:.046, inc:0.77, M0:0.2, rk:25362, c1:0x9fe0e2, c2:0x5fa8bd, ax:97.8, hal:0x7fe6ea },
  { k:"nep", nm:"Нептун",   a:30.07, e:.009, inc:1.77, M0:5.0, rk:24622, c1:0x5a7bd8, c2:0x2c3f8f, ax:28.3, hal:0x5a78ff }
];
PLN.forEach(p => { p.R = S_ORB(p.a); p.T = S_PER(p.a); p.d = S_RAD(p.rk); });
const S_RMAX = Math.max(...PLN.map(p => p.R));   // орбита Нептуна — по ней вписываем систему в кадр

// содержание карточек: наука (● факт, ◐ гипотеза), традиции и эзотерика, интересное
const PLN_TXT = {
  mer:{ sub:"Вестник · ближайший к Солнцу",
    lead:"Голый камень без атмосферы: в полдень плавится свинец, ночью — минус сто восемьдесят. И при этом в вечной тени полярных кратеров лежит лёд.",
    sci:[["s","Год длится 88 земных суток, а солнечные сутки — 176: планета делает ровно три оборота вокруг оси за два оборота вокруг Солнца (резонанс 3:2)"],
         ["s","Атмосферы нет: от +430 °C в подсолнечной точке до −180 °C ночью"],
         ["s","В кратерах у полюсов, куда никогда не попадает свет, лежит водяной лёд — радар в 1992-м, подтверждение зондом MESSENGER"],
         ["s","Смещение перигелия Меркурия — 43 угловые секунды за век — не объяснялось Ньютоном и стало первым подтверждением общей теории относительности"]],
    trad:["Гермес и Меркурий — вестник богов и проводник душ между мирами",
          "Алхимия — ртуть, подвижное начало, без которого нет превращения",
          "Веды — Будха: разум, речь, различение",
          "Астрология — ум, слово, посредничество, торговля"],
    fun:"В среднем по времени Меркурий — ближайшая к Земле планета, а вовсе не Венера: он чаще других оказывается по нашу сторону Солнца." },
  ven:{ sub:"Утренняя звезда · мир под облаками",
    lead:"Самая яркая точка на нашем небе и самое неприветливое место в системе: 464 градуса и давление, как под девятисотметровой толщей воды.",
    sci:[["s","Сутки длиннее года: оборот вокруг оси — 243 земных суток, вокруг Солнца — 225"],
         ["s","Вращается в обратную сторону: Солнце там восходит на западе"],
         ["s","Атмосфера на 96% из углекислого газа; парниковый эффект держит у поверхности +464 °C"],
         ["h","В 2020 году сообщили о фосфине в облаках как возможном признаке жизни; последующие проверки результат не подтвердили"]],
    trad:["Афродита, Венера, Иштар, Шукра — любовь, красота, притяжение",
          "Утренняя и вечерняя звезда — один и тот же объект; у майя 584-дневный цикл Венеры лежал в основе календаря",
          "Закон Одного — Ра называет Венеру родиной своей расы и говорит, что в шестой плотности их тела были золотистыми"],
    fun:"Орбита Венеры — самая круглая в системе: её эксцентриситет 0,007, то есть почти идеальная окружность." },
  ear:{ sub:"Голубая точка · дом",
    lead:"Единственное известное место, где вещество научилось спрашивать себя, что оно такое.",
    sci:[["s","Единственное известное тело с жидкой водой на поверхности и с жизнью"],
         ["s","Магнитное поле и озоновый слой держат солнечный ветер и жёсткое излучение снаружи"],
         ["s","Луна стабилизирует наклон оси — отсюда устойчивые сезоны на миллиарды лет"],
         ["s","Кислород в атмосфере — продукт жизни: его накопили цианобактерии около 2,4 млрд лет назад"]],
    trad:["Гея, Пачамама, Мать-Сыра-Земля — живое существо, а не площадка",
          "Закон Одного — третья плотность, плотность самоосознания и выбора",
          "Гурджиев, Луч творения — Земля и Луна суть нижние ступени нисходящей октавы"],
    fun:"С расстояния Сатурна Земля занимает меньше одного пикселя. Снимок «Вояджера-1» 1990 года так и называется — «Бледная голубая точка»." },
  mar:{ sub:"Красная пустыня · следы воды",
    lead:"Планета, на которой когда-то текли реки, а теперь остались их русла, полярные шапки и пыль, поднимающаяся на весь шар.",
    sci:[["s","Олимп — вулкан высотой около 22 км, вдвое выше Эвереста над уровнем моря"],
         ["s","Русла, дельты и глинистые минералы говорят о том, что вода текла по поверхности миллиарды лет назад"],
         ["s","Красный цвет даёт окисленное железо в пыли — та же ржавчина"],
         ["s","Пылевые бури иногда затягивают всю планету и держатся неделями"]],
    trad:["Арес и Марс — воля, напор, разделение",
          "Веды — Мангала, Куджа: энергия действия, кровь, решимость",
          "Астрология — инициатива и её тень: гнев и разрушение"],
    fun:"Сутки на Марсе длятся 24 часа 37 минут — почти как земные; операторы марсоходов живут по марсианскому времени и каждый день сдвигают режим на сорок минут." },
  jup:{ sub:"Хранитель · несостоявшаяся звезда",
    lead:"Газовый шар, в который поместились бы все остальные планеты, и вихрь, который крутится дольше, чем существует телескопная астрономия.",
    sci:[["s","Масса Юпитера в два с половиной раза больше массы всех прочих планет вместе"],
         ["s","Большое Красное Пятно — шторм, который наблюдают с XIX века; последние десятилетия он сжимается"],
         ["s","Известно 115 спутников (апрель 2026); под льдом Европы — солёный океан, воды в нём больше, чем во всех земных"],
         ["s","Центр масс пары Солнце—Юпитер лежит вне Солнца: строго говоря, Солнце обращается вокруг общей точки вместе с ним"]],
    trad:["Зевс и Юпитер — закон, порядок, щедрость",
          "Веды — Брихаспати, Гуру: учитель богов, расширение и смысл",
          "Астрология — рост, вера, покровительство"],
    fun:"В 1994 году комета Шумейкеров—Леви 9 разорвалась на куски и врезалась в Юпитер — впервые люди наблюдали столкновение двух тел Солнечной системы." },
  sat:{ sub:"Время · Совет колец",
    lead:"Планета легче воды, опоясанная кольцами толщиной в несколько десятков метров и шириной в сотни тысяч километров.",
    sci:[["s","Кольца почти целиком из водяного льда; при ширине в сотни тысяч километров их толщина — обычно десятки метров"],
         ["s","Средняя плотность меньше плотности воды"],
         ["s","С Энцелада бьют гейзеры из подлёдного океана; у Титана — плотная атмосфера и метановые озёра"],
         ["s","На северном полюсе — устойчивый шестиугольный вихрь шириной около 30 000 км"]],
    trad:["Кронос и Сатурн — время, предел, жатва",
          "Веды — Шани: закон следствий, терпение, зрелость",
          "Закон Одного — Совет, по словам Ра, пребывает в октаве Сатурна: в трёхмерном мире мы видим это место как его кольца"],
    fun:"Кольца молоды и временны: вещество осыпается на планету, и через сотни миллионов лет их не станет. Нам повезло смотреть именно сейчас." },
  ura:{ sub:"Внезапность · планета на боку",
    lead:"Единственная планета, которая катится по орбите лёжа: её полюса по сорок два года смотрят прямо на Солнце.",
    sci:[["s","Ось наклонена на 98° — планета вращается «на боку», и каждый полюс освещён по 42 года подряд"],
         ["s","Самая холодная атмосфера в системе: минимум около −224 °C"],
         ["s","Кольца узкие и тёмные, как уголь; открыты в 1977 году по затмению звезды"],
         ["s","Первая планета, найденная телескопом, — Гершель, 1781 год; до этого границей системы считался Сатурн"]],
    trad:["Уран — древнее Небо, отец титанов, старший слой мифа",
          "В современной астрологии — внезапное пробуждение, разрыв привычного, свобода"],
    fun:"Уран открыли, когда границы мира буквально раздвинулись: за одну ночь известная Солнечная система стала вдвое больше." },
  nep:{ sub:"Глубина · найден на кончике пера",
    lead:"Планету вычислили по возмущениям чужой орбиты и нашли в первую же ночь наблюдений — самое чистое торжество расчёта в истории астрономии.",
    sci:[["s","Положение вычислили Леверье и Адамс по отклонениям Урана; Галле нашёл планету в первую же ночь, 23 сентября 1846 года"],
         ["s","Самые быстрые ветры в системе — до 2000 км/ч"],
         ["s","Излучает примерно вдвое больше тепла, чем получает от Солнца"],
         ["s","Тритон обращается в обратную сторону — вероятно, это захваченное тело пояса Койпера"]],
    trad:["Посейдон и Нептун — океан, глубина, то, что под поверхностью",
          "В астрологии — сны, мистика, растворение границ и иллюзия"],
    fun:"С момента открытия Нептун сделал вокруг Солнца ровно один оборот: он завершился в 2011 году." },
  bel:{ sub:"Пояс астероидов · Малдек",
    lead:"Между Марсом и Юпитером — вещество, которому так и не дали собраться в планету. В эзотерической традиции здесь помнят другое.",
    sci:[["s","Суммарная масса всех астероидов пояса меньше 5% массы Луны — разрушенная планета столько вещества не оставила бы"],
         ["s","Собраться в планету помешала гравитация Юпитера: она разгоняла зародыши так, что они дробились, а не слипались"],
         ["s","Церера — карликовая планета поперечником около 940 км; под корой, по-видимому, солёный рассол"],
         ["s","Пояс почти пуст: между крупными телами — миллионы километров, все зонды прошли его без единого столкновения"]],
    trad:["Закон Одного — здесь была планета Малдек, разрушенная своими обитателями; её сущности воплотились затем на Земле",
          "Античность — Фаэтон, юноша, не удержавший солнечную колесницу, и обломки его падения"],
    fun:"Версия о разрушенной планете старше двух веков: её высказал Ольберс сразу после открытия первых астероидов. Измеренная масса пояса её не поддерживает — но как образ вины и последствий она пережила науку." }
};

// Голос планеты: характер сонификаций плазменных волн и радиоизлучения, синтезированный
// заново. Уран намеренно расстроен (1.498 против 1.5) — отсюда медленные биения, которыми
// запомнилась запись «Вояджера-2»
const PLN_SND = {
  mer:{ base:.75,  parts:[1,2.02],     wave:"sine",     det:6,  lvl:.13, cut:700,  q:1.2, noise:.010, nf:1900, nq:8,   nlfo:.20, nsw:.35, ev:"click",   every:2.6, vol:.30 },
  ven:{ base:.50,  parts:[1,1.5],      wave:"sine",     det:5,  lvl:.20, cut:380,  q:1.0, noise:.035, nf:220,  nq:1.6, nlfo:.045,nsw:.55, ev:"gust",    every:6.0, vol:.34 },
  ear:{ base:1.00, parts:[1,1.5,2],    wave:"sine",     det:7,  lvl:.14, cut:900,  q:0.9, noise:.012, nf:1400, nq:4,   nlfo:.10, nsw:.45, ev:"chirp",   every:2.2, vol:.30 },
  mar:{ base:.60,  parts:[1,1.33],     wave:"triangle", det:9,  lvl:.15, cut:300,  q:1.1, noise:.055, nf:150,  nq:0.9, nlfo:.06, nsw:.70, ev:"gust",    every:5.0, vol:.32 },
  jup:{ base:.375, parts:[1,1.5,2.25], wave:"sawtooth", det:11, lvl:.10, cut:260,  q:1.4, noise:.030, nf:340,  nq:1.2, nlfo:.05, nsw:.60, ev:"whistle", every:3.4, vol:.36 },
  sat:{ base:.50,  parts:[1,1.5,3],    wave:"sine",     det:8,  lvl:.12, cut:1500, q:1.0, noise:.024, nf:2600, nq:3,   nlfo:.28, nsw:.50, ev:"bell",    every:2.0, vol:.32 },
  ura:{ base:.40,  parts:[1,1.498],    wave:"sine",     det:3,  lvl:.20, cut:420,  q:1.0, noise:.014, nf:520,  nq:2.2, nlfo:.03, nsw:.35, ev:"bell",    every:6.0, vol:.30 },
  nep:{ base:.33,  parts:[1,1.5],      wave:"sine",     det:10, lvl:.18, cut:240,  q:1.2, noise:.048, nf:190,  nq:1.0, nlfo:.09, nsw:.75, ev:"whistle", every:3.0, vol:.34 },
  bel:{ base:.66,  parts:[1,2.4],      wave:"sine",     det:4,  lvl:.08, cut:1100, q:1.0, noise:.016, nf:1700, nq:6,   nlfo:.35, nsw:.60, ev:"click",   every:1.4, vol:.26 }
};
const PLN_SND_TXT = {
  mer:"щелчки и звон — сухая магнитосфера без атмосферы",
  ven:"низкий гул ионосферы: его поймал «Паркер» в 2020 году",
  ear:"хоровые волны — те самые «птичьи трели» радиационных поясов",
  mar:"ветер: первый звук, записанный на другой планете (InSight, 2018)",
  jup:"нисходящие свисты — атмосферики Юпитера с «Вояджеров» и «Юноны»",
  sat:"шелест и звон: радиоизлучение и удары пылинок о «Кассини»",
  ura:"ровный тон с медленными биениями — запись «Вояджера-2»",
  nep:"глубокий ветер и редкие свисты — «Вояджер-2», 1989",
  bel:"редкие щелчки: пояс почти пуст, встречи наперечёт"
};

// два слоя станции V
const SUNLV = [
  { short:"Система", kind:"sol", name:"Солнечная система", sub:"Семья одной звезды", scale:"4,5·10¹² м",
    lead:"Одна звезда, восемь планет и пояс обломков — всё, что удержала её тяжесть. Свет идёт от Солнца до Нептуна четыре с лишним часа.",
    sci:[["s","На Солнце приходится 99,86% всей массы системы; на всё остальное — меньше одной седьмой процента"],
         ["s","Планеты обращаются почти в одной плоскости и в одну сторону — след того самого диска, из которого они собрались"],
         ["s","Гелиосфера — пузырь солнечного ветра вокруг системы; «Вояджер-1» вышел за её границу в 2012 году"],
         ["h","Девятая планета — гипотеза, объясняющая сгруппированность далёких орбит; её ищут, но пока не нашли"]],
    trad:["Гурджиев, Луч творения — Все солнца → Солнце → Планеты → Земля → Луна: ступени, на каждой из которых воля делится и уплотняется",
          "Закон Одного — каждая солнечная система есть со-Творец со своими «естественными законами»",
          "Халдейский ряд семи планет лёг в основу семидневной недели и названий её дней",
          "Кеплер, «Гармония мира» — отношения угловых скоростей планет как музыкальные интервалы"],
    prac:"Найти вечером на небе планету — Венеру или Юпитер — и десять минут удерживать мысль, что это шар, а не точка.",
    q:"Что удерживает меня на моей орбите?",
    hint:"Наведите на планету — она откликнется. Нажмите — подлетим" },
  { short:"Солнце", kind:"sol", name:"Солнце", sub:"Звезда · податель жизни", scale:"1,39·10⁹ м",
    lead:"Шар плазмы, в котором каждую секунду четыре миллиона тонн вещества превращаются в свет. Этот свет — почти вся энергия, которая когда-либо была у жизни.",
    sci:null, trad:null, prac:null, q:null },
  ...SUN_LV
];

