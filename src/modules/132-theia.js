/* ---------- v213: рождение Луны — запись настоящего расчёта ----------
   Столкновение посчитано заранее (tools/moon-sph): гидродинамика сглаженных частиц с собственной гравитацией, уравнение
   состояния Тиллотсона, 102 тысячи частиц. Здесь — только показ: положения и температура ~15 тысяч частиц у поверхности лежат
   в таблице кадров, вершинный шейдер сам ведёт их между кадрами. Из частиц собирается сплошная поверхность: сперва глубина,
   затем в тонком слое у неё — средняя температура и высота; нормаль и цвет считает один проход по экрану. Физики в кадре нет,
   поэтому видеокарта почти не занята. */
const THEIA = (() => {
  const META = THEIA_META;
  const W = 512;
  // фильм: секунда показа → час после касания (между точками — плавно, без рывков скорости)
  const KEY = [[0, -.3], [4.5, -.1], [7, .02], [14, .34], [21, .85], [28, 1.9], [35, 3.4], [42, 5.6], [49, 9.5], [57, 16.5], [66, 27]], EPI = 11;
  const MO = META && META.moon || [6, 0, 0];
  // камера: секунда → масштаб (единиц сцены на радиус Земли), наклон плоскости удара, поворот, сдвиг центра
  const CAM = [[0, .62, .60, -.35, 2.3, 1.2], [5, 1.05, .62, -.25, .9, .5], [8, 1.42, .66, -.10, .45, .30], [14, 1.25, .74, .10, .1, .25], [21, 1.0, .84, .35, -.9, -.1], [28, .72, .92, .60, -1.8, -.9], [35, .62, .98, .85, -2.2, -2.3], [42, .58, 1.02, 1.05, -1.7, -3.0], [49, .50, 1.05, 1.25, .2, -2.2], [57, .42, 1.08, 1.45, .6, 0], [66, .42, 1.10, 1.6, 0, 0], [71, .62, 1.10, 1.7, MO[0]*.72, MO[1]*.72], [77, 4.2, 1.16, 1.8, MO[0], MO[1]]];
  const STG = [[0, "Подлёт", "Тейя, тело размером с Марс, падает на молодую Землю под углом 48° со скоростью 9,2 км/с"], [6.6, "Касание", "Ударная волна сжимает и плавит породы обеих планет: в точке удара — около 10 000 К"], [12, "Срез", "Тейю срезает по касательной: её мантия летит дальше, железо ядра тянется следом и вскоре падает на Землю"], [20, "Рукав", "Вещество вытягивается в рукав. Земля сплющена и гудит, как колокол"], [29.5, "Два сгустка", "Тяжесть рвёт рукав: в нём сами собой собираются два сгустка"], [37, "Передача толчка", "Внутренний сгусток падает обратно, но успевает подтолкнуть внешний"], [44, "Орбита", "Внешний сгусток остаётся на орбите — это зародыш Луны. Железа в нём почти нет, четверть вещества — земная"], [53, "Луна на орбите", "Вокруг Земли — раскалённый диск, новые сутки длятся около шести часов"], [66.5, "Недели и годы", "Луна подбирает остатки диска, остывает и покрывается корой. Этот отрывок — схема, а не расчёт"]];
  const pch = (K, x, c) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const n = K.length, d = j => (K[j + 1][c] - K[j][c])/(K[j + 1][0] - K[j][0]), m = j => { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a*b <= 0 ? 0 : 2*a*b/(a + b); }; const h = K[i + 1][0] - K[i][0], u = clamp((x - K[i][0])/h, 0, 1), u2 = u*u, u3 = u2*u; return (2*u3 - 3*u2 + 1)*K[i][c] + (u3 - 2*u2 + u)*h*m(i) + (-2*u3 + 3*u2)*K[i + 1][c] + (u3 - u2)*h*m(i + 1); };
  const SF = KEY[KEY.length - 1][0], SE = SF + EPI, S0 = 6.4;

  // ---- распаковка: картинка → таблица кадров ----
  async function unpack(url, M){
    const im = new Image(); im.decoding = "async"; im.src = url; await im.decode(); const K = M.k, nF = M.t.length, rows = im.naturalHeight, c = document.createElement("canvas"); c.width = K; c.height = rows; const x = c.getContext("2d", { willReadFrequently:true, colorSpace:"srgb" }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, K, rows).data; c.width = c.height = 0;
    const R = Math.ceil(K/W), H = R*nF, out = new Float32Array(W*H*4), un = META.un, a = new Int32Array(K*3), b = new Int32Array(K*3), T = M.t, hr = nF*2;
    for (let f = 0; f < nF; f++){ const o = f*2*K*4, o2 = o + K*4, h = (hr + (f/3 | 0))*K*4 + f % 3, k = f > 1 ? (T[f] - T[f - 1])/(T[f - 1] - T[f - 2]) : 0, base = f*R*W*4;
      for (let i = 0; i < K; i++){ for (let q = 0; q < 3; q++){ const z = d[o + i*4 + q] | d[o2 + i*4 + q] << 8, r = (z >> 1) ^ -(z & 1), j = i*3 + q, p1 = b[j], p2 = a[j]; let pd = 0; if (f === 1) pd = p1; else if (f > 1){ const v = p1 + (p1 - p2)*k, fl = Math.floor(v), e = v - fl; pd = e > .5 ? fl + 1 : e < .5 ? fl : (fl % 2 ? fl + 1 : fl); }   // округление к чётному — как в упаковщике
          a[j] = p1; b[j] = pd + r; out[base + i*4 + q] = b[j]*un; } { const w = d[h + i*4]; out[base + i*4 + 3] = (w >> 1)/127 + (w & 1)*2; }   /* +2 — расплав, без прибавки — пар */ } }
    const st = (rows - 1)*K*4, id = new Float32Array(K), s = new Float32Array(K*4); for (let i = 0; i < K; i++){ id[i] = i; s[i*4] = d[st + i*4]/255; s[i*4 + 1] = d[st + i*4 + 1]/255; s[i*4 + 2] = d[st + i*4 + 2]/255*.12; s[i*4 + 3] = (i*.61803398875) % 1; }
    const tx = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.FloatType); tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.needsUpdate = true;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(K*3), 3)); g.setAttribute("aId", new THREE.BufferAttribute(id, 1)); g.setAttribute("aS", new THREE.BufferAttribute(s, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return { tx, g, R, H, nF, t:T };
  }

  function make(){
    const grp = new THREE.Group(), tilt = new THREE.Group(), C = { value:0 }; grp.add(tilt);
    const u = { uD:{ value:null }, uDim:{ value:new THREE.Vector2(W, 1) }, uRow:{ value:1 }, uFr:{ value:new THREE.Vector4() }, uWt:{ value:new THREE.Vector4() }, uU:{ value:0 }, uCyl:{ value:0 }, uPx:{ value:1 }, uK:{ value:0 }, uMode:{ value:0 }, uCut:{ value:0 }, uCool:{ value:0 }, uGone:{ value:0 }, uMoon:{ value:new THREE.Vector4(MO[0], MO[1], MO[2], .46) }, uNz:{ value:null }, tA:{ value:null }, uB1:{ value:new THREE.Vector2() }, uGrow:{ value:1 }, uPull:{ value:0 }, uSharp:{ value:1 }, uPush:{ value:0 }, uRad:{ value:1 }, uDive:{ value:0 }, uHush:{ value:0 }, uHov:{ value:0 }, uCur:{ value:new THREE.Vector3() }, uSize:{ value:1 }, uOpacity:{ value:1 } };   // последние — чтобы общие обходы точек станции не споткнулись
    // шум для корки: маленькая повторяющаяся картинка
    { const n = 128, d = new Uint8Array(n*n*4), g = [4, 8, 16, 32].map(f => ({ f, v:Float32Array.from({ length:f*f }, Math.random) })); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ let s = 0, a = .5; for (const { f, v } of g){ const X = x/n*f, Y = y/n*f, i = X | 0, j = Y | 0, p = X - i, q = Y - j, e = p*p*(3 - 2*p), h = q*q*(3 - 2*q), at = (i, j) => v[(j % f)*f + i % f]; s += a*((at(i, j)*(1 - e) + at(i + 1, j)*e)*(1 - h) + (at(i, j + 1)*(1 - e) + at(i + 1, j + 1)*e)*h); a *= .55; } const k = (y*n + x)*4; d[k] = d[k + 1] = d[k + 2] = clamp(s/1.03, 0, 1)*255; d[k + 3] = 255; } const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; u.uNz.value = t; }
    const VS = `attribute float aId; attribute vec4 aS; uniform sampler2D uD; uniform vec2 uDim; uniform float uRow, uU, uCyl, uPx, uGone, uMode, uGrow, uPull; uniform vec4 uFr, uWt, uMoon; varying vec4 vH; varying float vZ, vR;
      float gLiq;   // 1 — расплав, 0 — разрежённый пар
      vec4 smp(float f){ return texture2D(uD, (vec2(mod(aId, uDim.x), floor(aId/uDim.x) + f*uRow) + 0.5)/uDim); }
      float rel(vec2 a, vec2 b){ return atan(a.x*b.y - a.y*b.x, dot(a, b)); }
      // между кадрами: рядом с ударом — кривая по четырём точкам, на орбите — то же в углах и радиусах, чтобы путь не срезал дугу
      vec4 at(){ vec4 a = smp(uFr.x), b = smp(uFr.y), c = smp(uFr.z), d = smp(uFr.w); vec3 p = a.xyz*uWt.x + b.xyz*uWt.y + c.xyz*uWt.z + d.xyz*uWt.w;
        if (uCyl > 0.0){ vec4 r = vec4(length(a.xy), length(b.xy), length(c.xy), length(d.xy)); float fb = atan(b.y, b.x), bc = rel(b.xy, c.xy), f = fb + bc*uWt.z + rel(b.xy, a.xy)*uWt.x + (bc + rel(c.xy, d.xy))*uWt.w, q = max(dot(r, uWt), 0.0); p = mix(p, vec3(cos(f)*q, sin(f)*q, p.z), uCyl*step(0.02, min(r.y, r.z))); }
        p -= (p - uMoon.xyz)*uPull*step(distance(p, uMoon.xyz), uMoon.w); float fb = step(1.5, b.w), fc = step(1.5, c.w); gLiq = mix(fb, fc, uU); return vec4(p, mix(b.w - 2.0*fb, c.w - 2.0*fc, uU)); }`;
    const pt = (extra, fs, o) => new THREE.ShaderMaterial(Object.assign({ uniforms:u, vertexShader:`${VS}
      void main(){ vec4 q = at(); float rr = aS.z*uGrow; ${extra}
        vec4 mv = modelViewMatrix*vec4(q.xyz, 1.0); float s = length(modelViewMatrix[0].xyz); vR = rr*s; mv.z += vPush*vR; vZ = mv.z; gl_Position = projectionMatrix*mv; gl_PointSize = max(1.5, uPx*vR/max(0.1, -mv.z)); }`, fragmentShader:fs }, o)); const NO = "if (rr <= 0.0){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }";
    // 1 — глубина; 2 — сложение в слое у поверхности. Вещество, подобранное Луной и Землёй в эпилоге, исчезает по очереди
    const GONE = `float R0 = length(q.xyz), out1 = step(1.42, R0)*step(uMoon.w, distance(q.xyz, uMoon.xyz)); rr *= 1.0 - out1*smoothstep(aS.w - 0.02, aS.w + 0.02, uGone*1.04); ${NO}`;
    const LIQ = `rr *= smoothstep(0.05, 0.85, gLiq); if (rr <= 0.0){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }`;
    const mZ = pt(`${GONE} ${LIQ} float vPush = -0.95;`, `varying float vZ, vR; varying vec4 vH; void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; if (dot(p, p) > 0.62) discard; gl_FragColor = vec4(0.0); }`, { colorWrite:false });
    const mA = pt(`${GONE} ${LIQ} float vPush = 0.0; vH = vec4(q.w, aS.x, aS.y, aS.w);`, `uniform sampler2D uNz; uniform float uMode; varying float vZ, vR; varying vec4 vH;
      void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; float r2 = dot(p, p); if (r2 > 1.0) discard; float k = (1.0 - r2); k *= k; float n = texture2D(uNz, gl_PointCoord*0.24 + vec2(vH.w*7.13, vH.w*3.71)).r; float m = uMode < 0.5 ? n : uMode < 1.5 ? vH.y : vH.y*0.5 + vH.z*0.25; gl_FragColor = vec4(k*vH.x, k*(vZ + vR*0.55*sqrt(1.0 - r2)), k*m, k); }`, { blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.OneFactor, blendDstAlpha:THREE.OneFactor, transparent:true, depthWrite:false });
    const sc = new THREE.Scene(), pZ = new THREE.Points(new THREE.BufferGeometry(), mZ), pA = new THREE.Points(new THREE.BufferGeometry(), mA); pZ.frustumCulled = pA.frustumCulled = false; pZ.renderOrder = 0; pA.renderOrder = 1; pZ.matrixAutoUpdate = pA.matrixAutoUpdate = false; sc.add(pZ, pA);
    const rt = new THREE.WebGLRenderTarget(8, 8, { type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:true });
    u.tA.value = rt.texture;
    // 3 — поверхность: нормаль из высоты, свечение по температуре, остывшая корка
    const uS = { tA:{ value:rt.texture }, uPx1:{ value:new THREE.Vector2() }, uPr:{ value:new THREE.Vector4() }, uK:u.uK, uMode:u.uMode, uCut:u.uCut, uCool:u.uCool, uL:{ value:new THREE.Vector3(.8, .25, .6).normalize() }, uC0:{ value:0 }, uT:U.time };
    const show = new THREE.ShaderMaterial({ uniforms:uS, transparent:true, depthWrite:false, depthTest:false, premultipliedAlpha:true, vertexShader:`varying vec2 vU; void main(){ vU = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader:`uniform sampler2D tA; uniform vec2 uPx1; uniform vec4 uPr; uniform vec3 uL; uniform float uK, uMode, uCut, uCool, uT; varying vec2 vU;
        vec3 vp(vec2 u, float z){ vec2 n = u*2.0 - 1.0; return vec3(-z*(n.x + uPr.z)/uPr.x, -z*(n.y + uPr.w)/uPr.y, z); }
        float zz(vec2 u, float z0){ vec4 a = texture2D(tA, u); return a.a > 0.05 ? a.g/a.a : z0; }
        // цвет накалённого тела, 0…12000 К (корень): тёмно-красный → оранжевый → жёлтый → белый → голубоватый
        vec3 hot(float k){ float t = k*k*12.0; vec3 c = mix(vec3(0.0), vec3(0.34, 0.028, 0.006), smoothstep(0.9, 1.9, t)); c = mix(c, vec3(0.74, 0.135, 0.022), smoothstep(1.7, 2.7, t)); c = mix(c, vec3(0.98, 0.36, 0.085), smoothstep(2.6, 4.0, t)); c = mix(c, vec3(1.12, 0.66, 0.27), smoothstep(3.8, 5.6, t)); return mix(c, vec3(1.35, 1.18, 1.0), smoothstep(5.6, 10.5, t)); }
        void main(){ vec4 a = texture2D(tA, vU); if (a.a < 0.03) discard; float cov = smoothstep(0.16, 0.72, a.a), z = a.g/a.a, k = a.r/a.a, m = a.b/a.a; vec2 e = uPx1*1.25;
          float l = zz(vU - vec2(e.x, 0.0), z), r = zz(vU + vec2(e.x, 0.0), z), d = zz(vU - vec2(0.0, e.y), z), t = zz(vU + vec2(0.0, e.y), z); vec3 P = vp(vU, z), dx = abs(l - z) < abs(r - z) ? P - vp(vU - vec2(e.x, 0.0), l) : vp(vU + vec2(e.x, 0.0), r) - P, dy = abs(d - z) < abs(t - z) ? P - vp(vU - vec2(0.0, e.y), d) : vp(vU + vec2(0.0, e.y), t) - P;
          vec3 n = normalize(cross(dx, dy) + vec3(0.0, 0.0, 1.0e-6)), v = normalize(-P); n = normalize(mix(n, v, 0.10)); float nv = max(0.0, dot(n, v)), df = max(0.0, dot(n, uL)), ed = pow(1.0 - nv, 2.5); vec3 c;
          if (uMode < 0.5){ float cool = uCool, h = k*mix(1.0, 0.36, cool), cr = smoothstep(0.34, 0.62, m), lava = clamp((h - 0.355)*7.0, 0.0, 1.0);                                                  // 0,40 ↔ 2000 К
            vec3 rock = mix(vec3(0.045, 0.036, 0.034), vec3(0.15, 0.125, 0.115), m); rock = mix(rock, vec3(0.34, 0.335, 0.33)*(0.62 + 0.75*m), cool); float skin = clamp(cr*(1.0 - smoothstep(0.42, 0.56, h)), 0.0, 1.0); vec3 g = hot(h*(0.93 + 0.16*(1.0 - m)));
            c = rock*(0.10 + 1.25*df) + g*(1.0 - 0.88*skin)*(0.45 + 0.65*nv) + hot(h)*ed*0.30; }
          else { vec3 er = vec3(0.20, 0.42, 0.72), th = vec3(1.0, 0.47, 0.13), b;
            if (uMode < 1.5) b = mix(er, th, m); else { float q = m*4.0; vec3 fe = vec3(0.40, 0.42, 0.47), ft = vec3(0.95, 0.74, 0.20); b = q < 1.0 ? mix(er*0.75, fe, q) : q < 2.0 ? mix(fe, th*0.85, q - 1.0) : mix(th*0.85, ft, clamp(q - 2.0, 0.0, 1.0)); }
            c = b*(0.20 + 0.95*df + 0.12*nv) + hot(k)*0.10 + b*ed*0.25; if (uCut > 0.5) c = b*(0.55 + 0.35*nv) + hot(k)*0.16; }
          gl_FragColor = vec4(c*cov*uK, cov*uK); }` });
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ uK:u.uK }, transparent:true, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader:`uniform float uK; varying vec2 vU; void main(){ gl_FragColor = vec4(vec3(0.010, 0.009, 0.016), 0.93*uK); }` })); dark.frustumCulled = false; dark.renderOrder = 1.4; grp.add(dark);   // ночь за сценой: кольцо станции не спорит с ударом
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), show); quad.frustumCulled = false; quad.renderOrder = 2; quad.userData.self = true; grp.add(quad);
    // раскалённый туман и искры вокруг: те же частицы, мягко
    const mG = pt(`${GONE} float R1 = length(q.xyz), vPush = 0.0; vH = vec4(q.w, max(smoothstep(1.02, 1.5, R1), 1.0 - gLiq)*(1.0 + 1.6*(1.0 - gLiq)), 0.0, aS.w); rr *= (2.6 + 1.6*(1.0 - gLiq))/uGrow;`, `uniform float uK, uCool, uMode, uCut; uniform sampler2D tA; uniform vec2 uB1; varying float vZ, vR; varying vec4 vH; void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; float r2 = dot(p, p); if (r2 > 1.0) discard; vec4 a = texture2D(tA, gl_FragCoord.xy*uB1); if (a.a > 0.5 && vZ < a.g/a.a - vR*0.35) discard;   // то, что скрыто под поверхностью, не светит
        float h = vH.x*vH.x*12.0; vec3 c = mix(vec3(0.9, 0.16, 0.03), vec3(1.0, 0.62, 0.30), smoothstep(2.0, 5.0, h)); gl_FragColor = vec4(c*pow(1.0 - r2, 2.0)*uK*vH.y*(0.006 + 0.020*smoothstep(1.6, 5.0, h))*(1.0 - 0.85*uCool)*(1.0 - 0.7*step(0.5, uMode))*(1.0 - uCut), 1.0); }`, { transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending });
    const vsz = new THREE.Vector2(), fog = new THREE.Points(new THREE.BufferGeometry(), mG); fog.frustumCulled = false; fog.renderOrder = 3; fog.userData.self = true; fog.visible = false; tilt.add(fog);
    fog.onBeforeRender = (r, sc, cam) => { const T = r.getRenderTarget(), v = T ? T : r.getDrawingBufferSize(vsz), W = T ? T.width : v.x, H = T ? T.height : v.y; u.uB1.value.set(1/W, 1/H); u.uPx.value = H*cam.projectionMatrix.elements[5]; mG.uniformsNeedUpdate = true; };   // кадр кино бывает крупнее экрана (высокое качество)
    const fl = glow(0xffe2b0, 3, 0); fl.userData.self = true; tilt.add(fl);

    const S = { s:0, play:true, mode:0, ready:false, grp, W:0, hr:-.3, stage:0 }; let F = null, X = null, cur = null, busy = false, cutBusy = false, wh = 0, ww = 0;
    const setD = D => { if (cur === D) return; cur = D; u.uD.value = D.tx; u.uDim.value.set(W, D.H); u.uRow.value = D.R; pZ.geometry = pA.geometry = fog.geometry = D.g; };
    S.load = () => { if (busy || !META) return; busy = true; unpack("maps/theia-film.webp", META.film).then(D => { F = D; setD(D); S.ready = true; fog.visible = true; S.s = Math.min(S.s, 1); }).catch(e => { busy = false; console.warn("theia", e); }); };
    S.setMode = m => { S.mode = m; if (m === 2 && !X && !cutBusy){ cutBusy = true; unpack("maps/theia-cut.webp", META.cut).then(D => { X = D; }).catch(() => { cutBusy = false; }); } };
    S.end = SE; let real = null; S.mkMoon = null; S.seek = s => { S.s = clamp(s, 0, SE); };
    const e1 = new THREE.Euler(), sz = new THREE.Vector2();
    S.update = (dt, w) => { S.W = w; const k = u.uK; k.value = w; grp.visible = w > .004 && S.ready; if (!grp.visible) return; if (S.play && !document.hidden){ S.s += dt; if (S.s > SE + 3) S.s = 0; } const s = Math.min(S.s, SE), ep = clamp((s - SF)/EPI, 0, 1);
      const cutOn = S.mode === 2 && X; let hr = pch(KEY, Math.min(s, SF), 1); S.hr = hr; if (cutOn && hr > X.t[X.nF - 1] - .01) hr = X.t[X.nF - 1] - .01; setD(cutOn ? X : F);
      const t = cur.t, n = cur.nF; let i = 0; while (i < n - 2 && hr >= t[i + 1]) i++; const i0 = Math.max(0, i - 1), i3 = Math.min(n - 1, i + 2), h = t[i + 1] - t[i], x = clamp((hr - t[i])/h, 0, 1), x2 = x*x, x3 = x2*x, h00 = 2*x3 - 3*x2 + 1, h10 = x3 - 2*x2 + x, h01 = -2*x3 + 3*x2, h11 = x3 - x2, m1 = i > 0 ? h/(t[i + 1] - t[i0]) : 0, m2 = i3 > i + 1 ? h/(t[i3] - t[i]) : 0;
      // эрмитова кривая: наклоны — по соседним кадрам, шаг неравномерный
      const wt = [0, h00, h01, 0]; if (i > 0){ wt[0] -= h10*m1; wt[2] += h10*m1; } else { wt[1] -= h10; wt[2] += h10; } if (i3 > i + 1){ wt[1] -= h11*m2; wt[3] += h11*m2; } else { wt[1] -= h11; wt[2] += h11; }
      u.uFr.value.set(i0, i, i + 1, i3); u.uWt.value.set(...wt); u.uU.value = x; u.uCyl.value = cutOn ? 0 : smooth(3.2, 4.4, hr); u.uMode.value = S.mode; u.uCut.value = cutOn ? 1 : 0; u.uGrow.value = cutOn ? 1 : 1 + .5*smooth(1.4, 4.2, hr);   /* издали расплав сливается в сплошную каплю */ u.uCool.value = smooth(.18, .92, ep); u.uGone.value = smooth(.05, .72, ep); u.uPull.value = S.mode ? 0 : .42*smooth(.72, .98, ep);
      const cz = c => pch(CAM, s, c), z = cz(1), yaw = cutOn ? 0 : cz(3), cy = Math.cos(yaw), sy = Math.sin(yaw), X0 = cz(4), Y0 = cz(5), at = (x, y) => [(x - X0)*cy - (y - Y0)*sy, (x - X0)*sy + (y - Y0)*cy];
      grp.scale.setScalar(z); tilt.rotation.set(-(cutOn ? .10 : cz(2)), 0, 0); fog.rotation.z = yaw; { const p = at(0, 0); fog.position.set(p[0], p[1], 0); const c = at(.656, .755); fl.position.set(c[0], c[1], 0); }
      const f0 = Math.exp(-Math.pow((hr - .05)*16, 2)); fl.material.opacity = 1.15*f0*w*(S.mode ? .3 : 1); fl.scale.setScalar(1.4 + 1.6*f0);
      // в самом конце сгусток становится настоящей Луной — по картам
      if (ep > .2 && !real && S.mkMoon){ real = S.mkMoon(); if (real){ real.userData.self = true; real.position.set(MO[0], MO[1], MO[2]); real.scale.setScalar(.292); real.renderOrder = 4; fog.add(real); } } if (real){ const a = S.mode ? 0 : smooth(.62, .96, ep)*w; real.visible = a > .003; if (real.visible){ bodyA(real, a); real.quaternion.copy(tilt.quaternion).multiply(fog.quaternion).invert();   /* лицом к зрителю, свет — как на станции «Луна» */ real.material.uniforms.uSolid.value = .7; } }
      // разрез посчитан до шестого часа — дальше запись начинается с удара
      if (cutOn && S.play && pch(KEY, s, 1) > X.t[X.nF - 1]) S.s = S0;
      let q = 0; for (let j = 0; j < STG.length; j++) if (s >= STG[j][0]) q = j; S.stage = q; theiaUi(); };
    // до основного кадра: частицы — в свой буфер
    S.pre = (cam, w, h) => { if (!S.ready || S.W <= .004) return; for (let p = grp; p; p = p.parent) if (!p.visible) return; const f = Math.min(.75, Math.sqrt((Q >= 1 ? 6.2e5 : 3.0e5)/(w*h))), a = Math.max(8, Math.round(w*f)), b = Math.max(8, Math.round(h*f)); if (ww !== a || wh !== b){ ww = a; wh = b; rt.setSize(a, b); }
      grp.updateWorldMatrix(true, true); cam.updateMatrixWorld(); pZ.matrix.copy(fog.matrixWorld); pA.matrix.copy(fog.matrixWorld); const P = cam.projectionMatrix.elements; u.uPx.value = b*P[5]; uS.uPx1.value.set(1/a, 1/b); uS.uPr.value.set(P[0], P[5], P[8], P[9]);
      const old = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(); renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(old); renderer.autoClear = ac; renderer.setClearColor(cc, ca); u.uPx.value = h*P[5]; u.uB1.value.set(1/w, 1/h); };
    return S;
  }
  return { make, STG, SF, SE, S0, ok:!!META, N:"102 тысячи", RES:"Итог этого расчёта: через сутки на орбите — спутник массой в одну нынешнюю Луну. Железа в нём почти нет, четверть вещества — земная. Орбита вытянута, примерно от 4 до 8 радиусов Земли, и вся лежит за пределом Роша — там, где приливы уже не рвут тела." };
})();
