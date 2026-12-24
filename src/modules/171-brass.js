/* ---------- v194: астролябия — настоящий латунный прибор ----------
   Раньше кольцо было плоскими светящимися линиями. Теперь это объёмный прибор:
   · лимб — широкое кольцо с фасками и гравировкой: градусы, числа, имена и номера двенадцати станций;
   · внешнее кольцо с внутренними зубьями и двенадцать шестерён между ним и лимбом (зацепление честное:
     модуль зуба общий, угловые скорости относятся как числа зубьев);
   · «паук» (rete) — смещённый круг эклиптики со знаками зодиака и язычками-указателями звёзд;
   · алидада — визирная линейка с прорезями, штифт в центре;
   · наклонное кольцо эклиптики — тонкий светлый круг.
   Металл считается одним шейдером: источников света в сцене нет, отражается придуманное ночное небо (env).
   Точёная латунь отражает анизотропно: микробороздки идут по кругу, поэтому нормаль «размазана» вдоль радиуса,
   и блик превращается в расходящиеся лучи, как на тарелке или часах. Каждую станцию латунь под ней отражает её цветом.
   Прибор рисуется первым, до станций; затем глубина сбрасывается (BRASS.cut) — объекты станций всегда перед металлом. */
const BRASS = (() => {
  const U0 = { uTime:U.time, uMs:{ value:new THREE.Vector2() }, uLum:{ value:1 }, uTi:{ value:0 }, uSw:{ value:99 }, uSwK:{ value:0 }, uSL:{ value:1 }, uSC:{ value:null }, uTx:{ value:null }, uTz:{ value:null }, uNz:{ value:null }, uLp:{ value:new THREE.Vector3(0, 1e3, 0) }, uLk:{ value:0 } };
  // шум — готовой картинкой 128×128: одна выборка вместо восьми вычислений
  { const n = 128, d = new Uint8Array(n*n*4); for (let i = 0; i < d.length; i++) d[i] = Math.random()*256; const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U0.uNz.value = t; }
  const VS = `varying vec3 vP; varying vec3 vW; varying vec3 vN; varying vec3 vR;
  void main(){ vP = position;
    #ifdef USE_INSTANCING
      mat4 mm = modelMatrix*instanceMatrix;
    #else
      mat4 mm = modelMatrix;
    #endif
    vec4 w = mm*vec4(position, 1.0); vW = w.xyz; vN = mat3(mm)*normal;
    #if BRUSH == 1
      vR = mat3(mm)*vec3(1.0, 0.0, 0.0);
    #else
      vR = mat3(mm)*vec3(position.x, 0.0, position.z);
    #endif
    gl_Position = projectionMatrix*viewMatrix*w; }`;
  const FS = `
  uniform float uTime, uOpacity, uLum, uTi, uSw, uSwK, uSL, uDim; uniform vec2 uMs; uniform vec3 uTone, uLp; uniform float uLk; uniform sampler2D uSC, uTx, uTz, uNz;
  varying vec3 vP; varying vec3 vW; varying vec3 vN; varying vec3 vR;
  const float PI = 3.14159265;
  float n2(vec2 x){ return texture2D(uNz, x/128.0).r; }
  // ночь, которую отражает латунь: тёплое окно (ходит за курсором), холодный край неба, полоса у горизонта
  vec3 env(vec3 d){
    vec3 c = mix(vec3(0.016, 0.014, 0.030), vec3(0.075, 0.065, 0.095), smoothstep(-0.3, 1.0, d.y));
    vec3 k = normalize(vec3(-0.42 + uMs.x*0.55, 0.86, -0.34 + uMs.y*0.45)); float a = max(dot(d, k), 0.0), a2 = a*a, a4 = a2*a2, a8 = a4*a4;
    c += vec3(1.00, 0.86, 0.64)*(a8*a8*a4*2.3 + a4*0.26);
    vec3 q = normalize(vec3(0.62, 0.52, 0.58)); a = max(dot(d, q), 0.0); a2 = a*a; a4 = a2*a2; a8 = a4*a4; c += vec3(0.42, 0.52, 1.00)*(a8*a4*0.75);
    float s = (d.y - 0.30)/0.17; c += vec3(1.00, 0.76, 0.48)*exp(-s*s)*(0.34 + 0.22*d.x*d.z);
    c += vec3(0.150, 0.100, 0.060)*smoothstep(0.15, -0.55, d.y);                     // снизу — отсвет самого прибора, иначе боковины проваливаются в чёрное
    return c; }
  // черта гравировки: d — расстояние до оси в мировых единицах, w — полуширина
  float ln(float d, float w){ float f = fwidth(d); return (1.0 - smoothstep(w - f*0.5, w + f, d))*min(1.0, 2.4*w/max(f, 0.0001)); }
  #if ENG > 0
  float tick(float deg, float st, float r, float w){ float q = abs(fract(deg/st + 0.5) - 0.5)*st*PI/180.0*r; return ln(q, w); }
  float band(float r, float a, float b){ float f = fwidth(r)*0.7; return smoothstep(a - f, a + f, r)*(1.0 - smoothstep(b - f, b + f, r)); }
  #endif
  #if ENG == 1
  float eng(float deg, float r){                                    // лимб
    float g = 0.0;
    g = max(g, tick(deg, 1.0, r, 0.022)*band(r, 42.02, 42.52));
    g = max(g, tick(deg, 5.0, r, 0.034)*band(r, 41.78, 42.52));
    g = max(g, tick(deg, 10.0, r, 0.046)*band(r, 41.52, 42.52));
    g = max(g, ln(abs(r - 42.56), 0.022)); g = max(g, ln(abs(r - 41.98), 0.012));
    g = max(g, ln(abs(r - 40.74), 0.020)); g = max(g, ln(abs(r - 38.56), 0.030)); g = max(g, ln(abs(r - 38.72), 0.012));
    float s = deg/30.0 + 0.5, k = mod(floor(s), 12.0), fu = fract(s), fv = (r - 38.8)/2.72;
    if (fv > 0.0 && fv < 1.0) {
      #if GL2 == 1
        // стык двух полос гравировки: уровень детализации берём по непрерывной координате, иначе по стыку идёт пунктир
        g = max(g, texture2DGradEXT(uTx, vec2(fu, (k + 1.0 - fv)/12.0), vec2(dFdx(s), -dFdx(fv)/12.0), vec2(dFdy(s), -dFdy(fv)/12.0)).r);
      #else
        g = max(g, texture2D(uTx, vec2(fu, (k + 1.0 - fv)/12.0)).r);
      #endif
    }
    return g; }
  #endif
  #if ENG == 2
  float eng(float deg, float r){                                    // круг эклиптики на «пауке»
    float g = 0.0;
    g = max(g, tick(deg, 5.0, r, 0.030)*band(r, 21.75, 22.2)); g = max(g, tick(deg, 30.0, r, 0.05)*band(r, 20.2, 22.2));
    g = max(g, ln(abs(r - 21.72), 0.022)); g = max(g, ln(abs(r - 20.28), 0.022));
    float s = deg/30.0, k = mod(floor(s), 12.0), fv = (r - 20.35)/1.3;
    if (fv > 0.0 && fv < 1.0) g = max(g, texture2D(uTz, vec2(fract(s), (k + 1.0 - fv)/12.0)).r);
    return g; }
  #endif
  #if ENG == 3
  uniform sampler2D uTn; uniform float uHi, uSe; float g3 = 0.0;                    // лимб меню-прибора: имена двенадцати станций, шкала по краю
  float eng(float deg, float r){
    float g = 0.0;
    g = max(g, tick(deg, 1.0, r, 0.010)*band(r, 10.06, 10.20)); g = max(g, tick(deg, 5.0, r, 0.014)*band(r, 9.99, 10.20)); g = max(g, tick(deg + 15.0, 30.0, r, 0.020)*band(r, 8.42, 10.20));
    g = max(g, ln(abs(r - 10.21), 0.009)); g = max(g, ln(abs(r - 9.96), 0.007)); g = max(g, ln(abs(r - 8.40), 0.009));
    float s = deg/30.0 + 0.5, k = mod(floor(s), 12.0), fu = fract(s), fv = (r - 9.555)/0.47;
    if (fv > 0.0 && fv < 1.0) {
      #if GL2 == 1
        g3 = max(g3, texture2DGradEXT(uTn, vec2(fu, (k + 1.0 - fv)/12.0), vec2(dFdx(s), -dFdx(fv)/12.0), vec2(dFdy(s), -dFdy(fv)/12.0)).r);
      #else
        g3 = max(g3, texture2D(uTn, vec2(fu, (k + 1.0 - fv)/12.0)).r);
      #endif
    }
    return g; }
  #endif
  #if NV == 2
  uniform float uYb, uSc;
  #endif
  #if ENG == 4
  uniform sampler2D uTn; uniform float uG0, uEd, uLife; float g4 = 0.0;                     // кольцо календаря: гравировка — готовой полосой, 8 рядов по 45°
  float eng(float deg, float r){
    float s = deg/45.0, k = mod(floor(s), 8.0), fv = (r - 8.40)/1.50, g = 0.0;
    if (fv > 0.0 && fv < 1.0){
      #if GL2 == 1
        g = texture2DGradEXT(uTn, vec2(fract(s), (k + 1.0 - fv)/8.0), vec2(dFdx(s), -dFdx(fv)/8.0), vec2(dFdy(s), -dFdy(fv)/8.0)).r;
      #else
        g = texture2D(uTn, vec2(fract(s), (k + 1.0 - fv)/8.0)).r;
      #endif
    }
    if (r < 9.05){ g4 = g; return 0.0; } return g; }
  #endif
  void main(){
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
    vec3 B = normalize(vR - N*dot(vR, N) + vec3(1e-5)); vec3 T = cross(N, B);
    float r = length(vP.xz), top = smoothstep(0.75, 0.95, abs(N.y));
    // микрорельеф: бороздки точения и редкие царапины; вдали усредняются сами
    #if BRUSH == 1
      float u = vP.x*26.0, along = vP.z;
    #else
      float u = r*26.0, along = atan(vP.x, -vP.z)*r;
    #endif
    float lod = clamp(1.0 - fwidth(u)*0.55, 0.0, 1.0);
    vec2 gn = texture2D(uNz, vec2(u, 7.3)/128.0).rg; float gr = (gn.r*0.9 + gn.g*0.6 - 0.75)*lod;
    float pat = n2(vP.xz*0.42 + 3.0)*0.6 + n2(vP.xz*1.7)*0.4;                       // патина пятнами
    N = normalize(N + B*gr*0.10*top + T*(n2(vec2(along*0.35, u*0.02)) - 0.5)*0.05);
    // анизотропное отражение: три пробы вдоль радиуса
    vec3 I = -V; float spr = mix(0.10, 0.30, top);
    vec3 ref = env(reflect(I, N))*0.40 + env(reflect(I, normalize(N + B*spr*0.95)))*0.30 + env(reflect(I, normalize(N - B*spr*0.95)))*0.30;
    float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0);
    #if NV > 0
      // точёная поверхность: свет ложится клиньями от центра детали; клинья поворачиваются за курсором
      { vec2 rd = normalize(vR.xz + vec2(1e-5)); float w0 = -0.92 + uMs.x*0.55 + uMs.y*0.25, w1 = w0 + 1.75, w2 = w0 + 2.55; float c0 = abs(dot(rd, vec2(sin(w0), -cos(w0)))), c1 = abs(dot(rd, vec2(sin(w1), -cos(w1)))), c2 = abs(dot(rd, vec2(sin(w2), -cos(w2))));
        #if BRUSH == 1
          c0 = 0.90; c1 = 0.2; c2 = 0.2;
        #endif
        vec3 q = vec3(0.115, 0.108, 0.112) + vec3(1.00, 0.93, 0.80)*(pow(c0, 22.0)*0.62 + pow(c0, 5.0)*0.17) + vec3(1.0, 0.86, 0.66)*pow(c1, 30.0)*0.30 + vec3(0.55, 0.68, 1.0)*pow(c2, 12.0)*0.085; float fa = clamp(dot(normalize(vN), normalize(vec3(-0.55 + uMs.x*0.3, 0.55, -0.45 + uMs.y*0.3)))*0.9 + 0.25, 0.0, 1.0); ref = mix(vec3(0.055, 0.050, 0.055) + vec3(0.62, 0.55, 0.45)*fa*fa, q*(1.0 + gr*0.55), top); }
    #endif
    vec3 tone = uTone*mix(1.0, 0.62, smoothstep(0.42, 0.85, pat)*0.8);
    tone = mix(tone, vec3(1.0, 0.92, 0.80), fr*0.6);
    vec3 col = tone*ref*(1.55 + gr*0.5);
    // свет ближайшей станции
    #if STL == 1
      float th = atan(vW.x, -vW.z)/(2.0*PI), sc = floor(th*12.0 + 0.5)/12.0*2.0*PI;
      vec3 P = vec3(sin(sc)*40.0, 3.4, -cos(sc)*40.0), L = P - vW; float d2 = dot(L, L); L *= inversesqrt(d2);
      vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.02), tH = dot(T, H)/0.16, bH = dot(B, H)/0.42;
      vec3 lc = texture2D(uSC, vec2(fract(sc/(2.0*PI) + 0.5/12.0), 0.5)).rgb;
      float sp = exp(-(tH*tH + bH*bH)/(nh*nh)), att = 1.0/(1.0 + d2*0.030);
      col += tone*lc*(sp*1.5 + 0.10*max(dot(N, L), 0.0))*att*uSL;
    #endif
    // v196: курсор — тёплая лампа над металлом: блик тянется вдоль бороздок, гравировка под ней читается
    float lm = 0.0;
    if (uLk > 0.003){
      vec3 L = uLp - vW; float d2 = dot(L, L); L *= inversesqrt(d2); vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.02), tH = dot(T, H)/0.20, bH = dot(B, H)/0.46; lm = uLk/(1.0 + d2*0.055);
      col += tone*vec3(1.0, 0.80, 0.52)*(exp(-(tH*tH + bH*bH)/(nh*nh))*1.35 + 0.34*max(dot(N, L), 0.0))*lm;
    }
    #if ENG > 0
      float deg = atan(vP.x, -vP.z)*180.0/PI; deg = mod(deg + 360.0, 360.0);
      float g = eng(deg, r)*top;
      col *= 1.0 - 0.90*g;
      col += tone*clamp(dFdy(g), 0.0, 1.0)*0.10*(0.4 + ref);                            // блик на дальней кромке черты
      #if STL == 1
        float dg = abs(mod(deg + 15.0, 30.0) - 15.0);
        col += lc*g*uSL*0.95*exp(-dg*dg/40.0);                                        // гравировка под станцией светится её цветом
      #endif
      // проход света по гравировке (вступление): фронт uSw бежит по кругу и зажигает линии
      float bk = mod(uSw - deg + 720.0, 360.0);
      col += vec3(1.0, 0.72, 0.36)*g*uSwK*(3.2*exp(-bk*bk/90.0) + 0.55*exp(-bk/70.0));
    #endif
    #if ENG == 3
      float st3 = mod(floor(deg/30.0 + 0.5), 12.0); float b3 = band(r, 9.55, 10.03)*top, s3 = 1.0 - step(0.5, abs(st3 - uSe)), h3 = 1.0 - step(0.5, abs(st3 - uHi)); col = mix(col, col*0.10 + vec3(0.006, 0.007, 0.016), b3); col += mix(vec3(0.80, 0.70, 0.52), vec3(1.25, 0.78, 0.30), max(s3, h3*0.7))*g3*top*(0.85 + 0.45*max(s3, h3));   // имена — светлая эмаль на чернёной полосе
    #endif
    #if NV == 1
      { float ra = length(vW.xz), lowK = smoothstep(-0.02, -0.12, vW.y);         col *= mix(1.0, mix(0.42, 1.0, smoothstep(6.0, 5.1, ra)*smoothstep(2.7, 3.7, ra)), lowK); }                                              // тень от борта кольца и от оправы ока
      col *= mix(0.16, 1.0, smoothstep(-1.05, 0.02, vW.y));                            // чем глубже колесо, тем темнее: видно, что механизм в несколько этажей
    #endif
    #if ENG == 4
      { float tp = abs(vN.y) > 0.7 ? 1.0 : 0.0, b4 = band(r, 8.41, 8.92)*tp, c4 = band(r, 9.06, 9.51)*tp, u4 = deg/360.0, fu4 = 0.0006, gt = smoothstep(uG0 - fu4, uG0, u4), tg = step(uG0 - uEd, u4)*(1.0 - step(1.0 - uEd, u4));
        col = mix(col, col*0.09 + vec3(0.006, 0.007, 0.016), max(b4, c4)); col += vec3(1.0, 0.50, 0.12)*gt*(b4*0.16 + c4*0.30); col += mix(vec3(0.86, 0.76, 0.58), vec3(1.35, 0.86, 0.36), tg)*g4*b4;
        if (uLife > 0.0){ float lf = smoothstep(1.0 - uLife - fu4, 1.0 - uLife, u4); col += vec3(1.0, 0.36, 0.62)*lf*c4*(0.35 + 1.1*exp(-pow((r - 9.285)*9.0, 2.0))); } }                       // «ваша жизнь» — розовая нить в канавке
    #endif
    #if NV == 2
      { float h = (vW.y - uYb)/uSc; col *= mix(0.20, 1.0, smoothstep(-1.75, 0.0, h)); }
    #endif
    // под заголовком титула латунь в тени — буквы читаются
    col *= mix(1.0, 0.34, uTi*(1.0 - smoothstep(7.0, 17.0, abs(vW.z))));
    gl_FragColor = vec4(col*uLum*uDim, uOpacity); }`;
  const mats = [];
  function mat(o){
    const m = new THREE.ShaderMaterial({ defines:{ ENG:o.eng || 0, BRUSH:o.lin ? 1 : 0, STL:o.st ? 1 : 0, NV:o.nv ? +o.nv : 0, GL2:renderer.capabilities.isWebGL2 ? 1 : 0 },
      uniforms:{ ...U0, ...(o.u || {}), uOpacity:{ value:1 }, uDim:{ value:o.dim || 1 }, uTone:{ value:new THREE.Color(...(o.tone || [1.0, .79, .45])) } },
      vertexShader:VS, fragmentShader:FS, transparent:true, depthWrite:true, side:THREE.DoubleSide });
    m.extensions = { derivatives:true }; if (!o.nv) mats.push(m); return m;
  }
  const mesh = (g, m, o) => { const x = new THREE.Mesh(g, m); x.renderOrder = o || -8; x.frustumCulled = false; return x; };
  // тело вращения по профилю [r, y]: у каждой грани своя нормаль — фаски остаются острыми
  function ring(pf, seg){
    const P = [], N = [], I = [];
    for (let e = 0; e < pf.length - 1; e++){
      const [r1, y1] = pf[e], [r2, y2] = pf[e + 1], l = Math.hypot(r2 - r1, y2 - y1), nr = -(y2 - y1)/l, ny = (r2 - r1)/l, b = P.length/3;
      for (let k = 0; k <= seg; k++){ const a = k/seg*TAU, s = Math.sin(a), c = -Math.cos(a);
        P.push(s*r1, y1, c*r1, s*r2, y2, c*r2); N.push(s*nr, ny, c*nr, s*nr, ny, c*nr); }
      for (let k = 0; k < seg; k++){ const q = b + k*2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    }
    return geo(P, N, I);
  }
  function geo(P, N, I){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
  // зубчатый контур: r(θ) трапецией; ins — зубья внутрь
  const MOD = TAU*46.2/446;                                            // шаг зуба по делительной окружности
  const toothR = (rp, z, a, ins) => { const f = ((a*z/TAU) % 1 + 1) % 1, h = .20, t = f < .22 ? 1 : f < .34 ? 1 - (f - .22)/.12 : f < .88 ? 0 : (f - .88)/.12; return rp + (ins ? -1 : 1)*h*(t*2 - 1); };
  function gearRing(){                                                 // внешнее кольцо: зубья смотрят внутрь
    const Z = 446, n = Z*(mobile ? 4 : 8), P = [], N = [], I = [], ro = 47.5, y = .06, yb = -.34;
    for (let k = 0; k <= n; k++){ const a = k/n*TAU, s = Math.sin(a), c = -Math.cos(a), ri = toothR(46.2, Z, a, true);
      P.push(s*ri, y, c*ri, s*ro, y, c*ro, s*ri, y, c*ri, s*ri, yb, c*ri, s*ro, y, c*ro, s*ro, yb, c*ro);
      N.push(0,1,0, 0,1,0, -s,0,-c, -s,0,-c, s,0,c, s,0,c); }
    for (let k = 0; k < n; k++){ const q = k*6; for (const j of [0, 2, 4]) I.push(q + j, q + j + 1, q + j + 6, q + j + 6, q + j + 1, q + j + 7); }
    return geo(P, N, I);
  }
  const flat = (sh, h, bev, seg) => { const g = new THREE.ExtrudeGeometry(sh, { depth:h, bevelEnabled:bev > 0, bevelThickness:bev, bevelSize:bev, bevelSegments:1, curveSegments:seg || 10 }); g.rotateX(-Math.PI/2); return g; };
  function cog(z){
    const rp = MOD*z/TAU, sh = new THREE.Shape(), n = z*10; for (let k = 0; k < n; k++){ const a = k/n*TAU, r = toothR(rp, z, a) - .03; sh[k ? "lineTo" : "moveTo"](Math.cos(a)*r, Math.sin(a)*r); } sh.closePath();
    for (let k = 0; k < 5; k++){ const a = k/5*TAU, h = new THREE.Path(); h.absarc(Math.cos(a)*rp*.56, Math.sin(a)*rp*.56, rp*.21, 0, TAU, true); sh.holes.push(h); }
    return flat(sh, .16, .03, 12);
  }
  // язычок-указатель звезды: изогнутый шип
  function thorn(L, bend, w){ const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w*.4 + bend*.45, L*.55, bend, L); s.quadraticCurveTo(w*.9 + bend*.7, L*.5, w, 0); s.closePath(); return flat(s, .10, .02, 14); }

  const G = new THREE.Group(); astro.add(G);
  const LIMB = [[37.7,-.42],[37.7,.10],[37.78,.17],[38.18,.17],[38.28,.02],[42.70,.02],[42.80,.17],[43.12,.17],[43.2,.10],[43.2,-.42]];
  const seg = mobile ? 240 : 480;
  const limb = mesh(ring(LIMB, seg), mat({ eng:1, st:1 }));
  const gear = mesh(gearRing(), mat({ st:1, tone:[.98,.70,.42], dim:.92 }));
  const cogs = new THREE.Group(), cogZ = 14, cogR = MOD*cogZ/TAU, cogG = cog(cogZ), cogM = mat({ st:1, tone:[.96,.62,.40] });
  for (let k = 0; k < 12; k++){ const h = new THREE.Group(), a = (k + .5)/12*TAU; h.position.set(Math.sin(a)*(46.2 - cogR), -.16, -Math.cos(a)*(46.2 - cogR)); h.userData.a = a; { const m = mesh(cogG, cogM); m.frustumCulled = true; h.add(m); }
    const pin = mesh(ring([[.34,-.1],[.34,.30],[.26,.36],[.001,.36]], 24), limb.material.clone()); pin.material = cogM; h.add(pin); cogs.add(h); }
  // «паук»: эклиптика смещена к верхнему краю, как у настоящих приборов
  const rete = new THREE.Group(), eclG = new THREE.Group(); eclG.position.z = -14.6; rete.add(eclG);
  const reteM = mat({ eng:2, tone:[1.0,.80,.50], dim:.8 }), reteP = mat({ tone:[1.0,.80,.50], dim:.8 });
  eclG.add(mesh(ring([[20.0,-.10],[20.0,.08],[20.06,.14],[22.34,.14],[22.4,.08],[22.4,-.10]], mobile ? 160 : 300), reteM));
  const HOOKS = [[18,4.6,1.2],[52,3.6,-1.0],[83,5.4,1.6],[128,4.2,-1.3],[161,3.2,.9],[199,5.0,1.4],[236,3.8,-1.2],[272,5.6,1.7],[309,4.0,-1.0],[338,3.4,1.0]];
  HOOKS.forEach(([d, L, b], i) => { const a = d*Math.PI/180, inn = i % 2, m = mesh(thorn(L, b, .42), reteP), r0 = inn ? 20.1 : 22.3; m.position.set(Math.sin(a)*r0, .02, -Math.cos(a)*r0); m.rotation.y = -a + (inn ? Math.PI : 0); eclG.add(m); });
  { const bar = new THREE.Shape(); const w = .30; bar.moveTo(-w, 0); bar.lineTo(-w*1.0, 36.6); bar.lineTo(w, 36.6); bar.lineTo(w, 0); bar.closePath();
    for (let k = 0; k < 3; k++){ const m = mesh(flat(bar, .10, .03, 2), reteP); m.rotation.y = [Math.PI*.5, -Math.PI*.5, Math.PI][k]; m.position.y = -.10; rete.add(m); } }
  rete.position.y = .30;
  // алидада: линейка с двумя визирами и стреловидными концами
  const ald = new THREE.Group(), aldM = mat({ lin:true, tone:[1.0,.82,.50] });
  { const s = new THREE.Shape(), L = 41.2, p = [[.0,L + 1.6],[.62,L - 1.2],[.30,L - 3.4],[.30,14.6],[.95,13.2],[.95,10.8],[.34,9.4],[.44,3.4],[1.9,1.7],[2.2,0]];
    p.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y)); p.slice().reverse().forEach(([x, y]) => s.lineTo(x, -y)); p.forEach(([x, y]) => { if (y > 0) s.lineTo(-x, -y); }); p.slice().reverse().forEach(([x, y]) => s.lineTo(-x, y)); s.closePath();
    for (const y of [12, -12]){ const h = new THREE.Path(); h.absellipse(0, y, .42, .72, 0, TAU, true); s.holes.push(h); }
    const m = mesh(flat(s, .18, .06, 14), aldM); m.position.y = .62; ald.add(m);
    for (const y of [27, -27]){ const v = mesh(new THREE.BoxGeometry(1.5, 1.4, .16), aldM); v.position.set(0, 1.4, y); ald.add(v); }
    ald.add(mesh(ring([[1.55,.80],[1.55,1.05],[1.42,1.18],[.95,1.18],[.88,1.30],[.70,1.72],[.38,1.92],[.001,1.98]], 48), mat({ tone:[1.0,.84,.56] }))); }
  alid.add(ald);
  // наклонная эклиптика — тонкий светлый круг
  const wire = new THREE.Mesh(new THREE.TorusGeometry(R + 4.4, .035, 6, 360), new THREE.MeshBasicMaterial({ color:0xB79BE0, transparent:true, opacity:.26, blending:THREE.AdditiveBlending, depthWrite:false })); wire.rotation.x = Math.PI/2; wire.renderOrder = -7; ecl.add(wire);
  G.add(limb, gear, cogs, rete);
  // после прибора глубину очищаем: станции, частицы и подписи всегда перед ним
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(.001, .001), new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:true, colorWrite:false }));
  cut.frustumCulled = false; cut.renderOrder = -5; cut.onAfterRender = r => r.clearDepth(); scene.add(cut);

  // гравировка текстом: 12 полос по 30°; верх буквы — наружу
  function atlas(W, H, draw){
    const c = document.createElement("canvas"); c.width = W; c.height = H*12; const x = c.getContext("2d", { willReadFrequently:true }); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = x.strokeStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    for (let k = 0; k < 12; k++){ x.save(); x.beginPath(); x.rect(0, k*H, W, H); x.clip(); x.translate(0, k*H); draw(x, k, W, H); x.restore(); }
    const d = x.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width*c.height); for (let i = 0; i < o.length; i++) o[i] = d[i*4];
    const t = new THREE.DataTexture(o, c.width, c.height, THREE.LuminanceFormat); t.magFilter = THREE.LinearFilter; const g2 = renderer.capabilities.isWebGL2;
    t.minFilter = g2 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = g2; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }
  const ZOD = ["ARIES","TAVRVS","GEMINI","CANCER","LEO","VIRGO","LIBRA","SCORPIVS","SAGITTARIVS","CAPRICORNVS","AQVARIVS","PISCES"];
  function engrave(){                                                  // после загрузки шрифтов
    const k = mobile ? .5 : 1, F = "Forum, Georgia, serif";
    U0.uTx.value = atlas(2048*k, 176*k, (x, i, W, H) => {
      const pu = W/20.9, pv = H/2.72;                                  // пикселей на единицу вдоль дуги и по радиусу
      const at = (r, u, f) => { x.save(); x.translate(W/2 + u*pu, H - (r - 38.8)*pv); x.scale(1, pv/pu); f(); x.restore(); };
      const tx = (s, px, sp) => { x.font = `400 ${px*pu}px ${F}`; if (!sp){ x.fillText(s, 0, 0); return; } const a = [...s], w = a.map(ch => x.measureText(ch).width + sp*pu), t = w.reduce((p, q) => p + q, 0) - sp*pu; let q = -t/2; a.forEach((ch, j) => { const cw = x.measureText(ch).width; x.fillText(ch, q + cw/2, 0); q += w[j]; }); };
      // числа градусов
      [-10, 0, 10].forEach(d => { const v = (i*30 + d + 360) % 360; at(41.12, d*Math.PI/180*41, () => tx(String(v), .62)); });
      // имя станции в картуше
      const nm = ST[i].short.toUpperCase(); let px = 1.18; x.font = `400 ${px*pu}px ${F}`; let w = x.measureText(nm).width/pu + nm.length*.26; if (w > 11.5){ px *= 11.5/w; w = 11.5; }
      at(39.72, 0, () => tx(nm, px, .26));
      at(39.76, -(w/2 + 1.7), () => tx(ST[i].n, .92)); at(39.76, w/2 + 1.7, () => tx(ST[i].n, .92));
      x.lineWidth = Math.max(1.2, .035*pu);
      for (const s of [-1, 1]){ at(39.76, s*(w/2 + .72), () => { x.beginPath(); x.moveTo(0, -.24*pu); x.lineTo(.16*pu, 0); x.lineTo(0, .24*pu); x.lineTo(-.16*pu, 0); x.closePath(); x.fill(); });
        // виньетка до границы сектора
        const a = w/2 + 2.7, b = 10.45; if (b - a > .8) at(39.76, 0, () => { x.beginPath(); x.moveTo(s*a*pu, 0); x.lineTo(s*(b - .5)*pu, 0); x.stroke(); x.beginPath(); x.arc(s*a*pu, 0, .10*pu, 0, TAU); x.fill();
          for (let q = a + .9; q < b - .7; q += .9){ x.beginPath(); x.moveTo(s*q*pu, -.18*pu); x.quadraticCurveTo(s*(q + .28)*pu, 0, s*q*pu, .18*pu); x.stroke(); } }); }
      // граница станций — ромб
      for (const s of [-1, 1]) at(39.76, s*10.45, () => { x.beginPath(); x.moveTo(0, -.7*pu); x.lineTo(s*-.3*pu, 0); x.lineTo(0, .7*pu); x.closePath(); x.fill(); });
    });
    U0.uTz.value = atlas(1024*k, 116*k, (x, i, W, H) => { const pu = W/11.0; x.save(); x.translate(W/2, H/2); x.scale(1, (H/1.3)/pu); x.font = `400 ${.98*pu}px ${F}`; const s = ZOD[i], a = [...s], sp = .16*pu, w = a.map(ch => x.measureText(ch).width + sp); let q = -(w.reduce((p, c) => p + c, 0) - sp)/2; a.forEach((ch, j) => { const cw = w[j] - sp; x.fillText(ch, q + cw/2, 0); q += w[j]; }); x.restore(); });
    // свет двенадцати станций: тон фона каждой, приведённый к полной яркости
    const o = new Uint8Array(48); TINT.forEach((h, i) => { const c = new THREE.Color(h), m = Math.max(c.r, c.g, c.b); o.set([c.r/m*255, c.g/m*255, c.b/m*255, 255], i*4); });
    const t = new THREE.DataTexture(o, 12, 1, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; U0.uSC.value = t;
  }
  let w = 0;
  function update(dt, o){                                              // o: { e, hE, px, py }
    w += dt*(reduce ? 0 : 1);
    U0.uMs.value.set(o.px, o.py); U0.uTi.value = 1 - smooth(0, .5, o.e); U0.uLum.value = (1 - .45*o.hE)*(o.lum == null ? 1 : o.lum)*(.92 + .08*Math.sin(w*.23)); U0.uSL.value = (.35 + .65*o.e)*(1 - .3*o.hE);
    gear.rotation.y = -w*.012; const q = 446/cogZ;
    for (const h of cogs.children) h.rotation.y = gear.rotation.y*q + h.userData.a*(q - 1) + Math.PI/2 - .72*TAU/cogZ;   // зуб шестерни — в впадине кольца
    rete.rotation.y = -w*.0035; const rf = 1 - smooth(.35, .85, o.e); rete.visible = rf > .01;   // к станциям «паук» тает: он заслонял бы кадр снизу
    reteM.uniforms.uOpacity.value = reteP.uniforms.uOpacity.value = rf*astroF;
  }
  // v210: при открытии меню-прибора кольца расходятся по этажам (q: 0 — собрана, 1 — разобрана)
  function apart(q){ const e = q*q*(3 - 2*q), f = (a, b) => { const t = clamp((q - a)/(b - a), 0, 1); return t*t; };
    ald.position.y = 95*f(0, .5); ald.rotation.y = -1.6*e; rete.position.y = .30 + 95*f(.08, .62); rete.rotation.y -= 1.2*e; limb.position.y = 95*f(.22, .85); limb.rotation.y = .35*e; gear.position.y = 95*f(.34, 1); gear.rotation.y += .6*e;
    for (const h of cogs.children){ const a = h.userData.a, r = 46.2 - cogR + 70*f(.10, .8); h.position.set(Math.sin(a)*r, -.16 + 60*f(.10, .8), -Math.cos(a)*r); h.rotation.y += 5*e; } }
  const aldMs = []; ald.traverse(o => { if (o.material) aldMs.push(o.material); });
  const aldFade = f => { ald.visible = f > .01; for (const m of aldMs) m.uniforms.uOpacity.value = f; };
  const lamp = (o, d, t, k) => { U0.uLp.value.copy(o).addScaledVector(d, t); U0.uLp.value.y += 1.5; U0.uLk.value = k; };
  return { apart, mat, ring, geo, flat, atlas, lamp, G, limb, gear, cogs, rete, ald, wire, cut, mats, U:U0, engrave, update, aldFade };
})();
