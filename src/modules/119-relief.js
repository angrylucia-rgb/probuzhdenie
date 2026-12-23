/* ---------- v199: тело обретает глубину ----------
   Слои «Тело», «Мышцы», «Органы» и «Скелет» — те же иллюстрации, но на сетке, сдвинутой по карте глубины, и под настоящим светом.
   Карты готовит src/tools/human/build.py: глубина (атлас 2×2), нормали каждого слоя, направление мышечных волокон.
   v203: глубина — от нейросети, увидевшей объём в самих иллюстрациях (src/tools/relief/README.md); раньше её лепили из капсул, и фигуру вело при повороте.
   Свет только меняет нарисованное (keep): в покое кадр равен иллюстрации. Рука перед телом закрывает его честно — через буфер глубины (rlPre).
   В покое кадр совпадает с плоским: вершина сдвигается вдоль луча из камеры. Объём виден, когда фигура чуть поворачивается:
   сама, за курсором или рукой (GRAB, до 10°). Дальше 15° поворачивать нельзя — спины и боков у рельефа нет.
   Пока карты не загрузились (или не загрузятся), uRk = 0 и всё выглядит как раньше. */
const HMAP = (() => {
  const T = {}; let st = 0, left = 6, at = 0, Z = null, s1 = 0, l1 = 2, at1 = 0;      // s1, l1 — первая очередь: глубина и нормали тела (для световой фигуры)
  const load = (k, src, mip) => { const im = new Image(); im.decoding = "async";
    im.onload = () => { const t = new THREE.Texture(im); t.format = THREE.LuminanceFormat; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mip; t.anisotropy = mip ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; T[k] = t;
      if (k === "z") try { const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 1024, 1024); const d = x.getImageData(0, 0, 1024, 1024).data; Z = new Uint8Array(1024*1024); for (let i = 0; i < Z.length; i++) Z[i] = d[i*4]; } catch(e){}
      try { renderer.initTexture(t); } catch(e){}
      if ((k === "z" || k === "body") && !--l1){ s1 = 2; at1 = performance.now(); } if (!--left){ st = 2; at = performance.now(); } };
    im.onerror = () => { st = -1; }; im.src = src; };
  const VT = () => renderer.capabilities.maxVertexTextures > 0, want1 = () => { if (s1 || !VT()) return; s1 = 1; load("z", "maps/human-z.webp"); load("body", "maps/human-n-body.webp", 1); };
  return { T, want1, want(){ if (st) return; st = 1; if (!VT()){ st = -1; return; } want1(); load("fib", "maps/human-fib.webp"); load("mus", "maps/human-n-mus.webp", 1); load("org", "maps/human-n-org.webp", 1); load("bone", "maps/human-n-bone.webp", 1); },
    get on1(){ return s1 === 2; }, get k1(){ return s1 === 2 ? smooth(0, 1, (performance.now() - at1)/900) : 0; },
    get on(){ return st === 2; }, get busy(){ return st === 1; }, get k(){ return st === 2 ? smooth(0, 1, (performance.now() - at)/900) : 0; },
    // глубина точки (u, v снизу вверх) слоя s в пикселях шкалы 512
    depth(s, u, v){ if (!Z) return 0; const x = clamp(Math.floor(((s % 2) + clamp(u, .004, .996))*512), 0, 1023), y = clamp(Math.floor(((s >> 1) + 1 - clamp(v, .004, .996))*512), 0, 1023); return Z[y*1024 + x]/255*250 - 90; } };
})();
// общие для четырёх слоёв величины: камера в осях неповёрнутой фигуры, вдох, линза
const RLU = { uRk:{ value:0 }, uCm:{ value:new THREE.Vector3(0, 0, 8) }, uBr:{ value:0 }, uRay:U.ray, uLk:U.lampK, uPx:{ value:.0131 }, uLc:{ value:new THREE.Vector4(0, 0, .3, 0) }, uAsp:{ value:1.6 }, uM0:{ value:new THREE.Matrix3() } };
const RL_V = `uniform sampler2D uZ; uniform float uSl, uRk, uBr, uPx; uniform vec3 uCm; varying vec2 vUv; varying vec3 vVp; varying vec4 vCp; varying float vDp;
  void main(){ vUv = uv; vec2 q = clamp(uv, 0.004, 0.996); float sx = mod(uSl, 2.0), sy = floor(uSl*0.5);
    float z = 0.0; vec3 p = position;
    #ifdef RELIEF
    z = texture2D(uZ, vec2((q.x + sx)*0.5, (q.y + 1.0 - sy)*0.5)).r*250.0 - 90.0; vDp = z;
    // вдох: грудь и живот поднимаются
    vec2 b = (uv - vec2(0.507, 0.555))/vec2(0.115, 0.105), a = (uv - vec2(0.507, 0.39))/vec2(0.09, 0.075); z += uBr*(5.0*exp(-dot(b, b)) + 3.0*exp(-dot(a, a)));
    z *= uPx*uRk; p += (uCm - position)*(z/max(uCm.z, 0.5));
    #else
    vDp = 0.0;
    #endif
    vec4 v = modelViewMatrix*vec4(p, 1.0); vVp = v.xyz; vCp = projectionMatrix*v; gl_Position = vCp; }`;
/* свет: тёплый ключ слева сверху, золотой контур справа, холодный слева сзади, лампа-курсор.
   На иллюстрации свет уже нарисован, поэтому она чуть сглаживается (uFl) и освещается заново. */
const RL_F = `uniform sampler2D uN; uniform mat3 normalMatrix; uniform float uRk, uAsp, uIn, uOut; uniform vec3 uRay; uniform vec4 uLc; varying vec2 vUv; varying vec3 vVp; varying vec4 vCp; varying float vDp;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
  float vn2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0 - 2.0*f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
  vec3 nrm(vec2 u){ u = clamp(u, 0.002, 0.998); vec2 n = vec2(texture2D(uN, vec2(u.x*0.5, u.y)).r, texture2D(uN, vec2(0.5 + u.x*0.5, u.y)).r)*2.0 - 1.0; return vec3(n, sqrt(max(0.06, 1.0 - dot(n, n)))); }
  // смена слоёв — волна сверху вниз, обтекающая форму: раньше раскрывается то, что ближе к зрителю
  float front(){ return (1.0 - smoothstep(0.06, 0.94, vUv.y))*0.70 + (1.0 - clamp((vDp + 60.0)/190.0, 0.0, 1.0))*0.16 + vn2(vUv*13.0)*0.10 + vn2(vUv*61.0)*0.04; }
  float wave(float p, float s){ return p*1.12 - 0.06 - s; }
  vec3 light(vec3 a, vec3 n, float wr, float gl, float sp){
    vec3 V = normalize(-vVp), L1 = normalize(vec3(-0.50, 0.62, 0.62)); float d = max((dot(n, L1) + wr)/(1.0 + wr), 0.0), f = pow(1.0 - max(dot(n, V), 0.0), 2.4);
    vec3 c = a*(vec3(0.17, 0.175, 0.225) + vec3(1.42, 1.24, 1.04)*d*d*(1.6 - 0.6*d));
    c += (a*0.6 + 0.4)*(vec3(1.0, 0.66, 0.30)*f*max(dot(n, normalize(vec3(0.95, 0.30, -0.15))) + 0.25, 0.0)*0.62 + vec3(0.30, 0.42, 0.85)*f*max(dot(n, normalize(vec3(-0.92, 0.05, -0.30))) + 0.25, 0.0)*0.34);
    c += vec3(1.0, 0.94, 0.85)*pow(max(dot(n, normalize(L1 + V)), 0.0), gl)*sp; return c; }
  // v203: яркость меняется лишь настолько, насколько поворот меняет освещённость; uM0 — нормали неповёрнутой фигуры
  uniform mat3 uM0;
  float shd(vec3 n){ return 0.34 + 0.66*max(dot(n, normalize(vec3(-0.50, 0.62, 0.62)))*0.80 + 0.20, 0.0); }
  vec3 keep(vec3 a, vec3 nl, float g){ vec3 n = normalize(normalMatrix*nl), r = normalize(uM0*nl), V = normalize(-vVp); float k = clamp(shd(n)/shd(r), 0.62, 1.55), s = shd(r); vec3 c = a*k*mix(1.0, 0.62 + 0.52*s, g);      // g — чуть подчеркнуть форму
    float f = pow(1.0 - max(dot(n, V), 0.0), 3.0); c *= mix(vec3(0.88, 0.91, 1.00), vec3(1.01, 1.00, 0.97), smoothstep(0.08, 0.95, vUv.y));
    return c + (a*0.7 + 0.12)*(vec3(1.0, 0.70, 0.36)*f*max(dot(n, normalize(vec3(0.95, 0.35, -0.10))), 0.0)*0.55 + vec3(0.32, 0.44, 0.90)*f*max(dot(n, normalize(vec3(-0.92, 0.10, -0.25))), 0.0)*0.40); }
  vec3 lamp(vec3 a, vec3 n, float k, float gl, float sp){ if (k < 0.003) return vec3(0.0); vec3 V = normalize(-vVp), q = uRay*(dot(uRay, vVp) - 0.75) - vVp; float d2 = dot(q, q); q *= inversesqrt(d2); float at = 1.0/(1.0 + d2*1.1);
    return k*at*(a*vec3(1.0, 0.78, 0.50)*max(dot(n, q)*0.85 + 0.15, 0.0)*1.35 + vec3(1.0, 0.84, 0.62)*pow(max(dot(n, normalize(q + V)), 0.0), gl)*sp); }`;
const RL_U = (kind, slot) => ({ uZ:{ value:null }, uN:{ value:null }, uSl:{ value:slot }, uIn:{ value:1 }, uOut:{ value:0 }, ...RLU });
// сетка только там, где есть фигура (118-data-cells.js, 64×64): те же треугольники, но втрое мельче
function rlCut(geo, cells, sx, sy){ const b = atob(cells), on = (x, y) => b.charCodeAt((y*64 + x) >> 3) >> (7 - (x & 7)) & 1, ix = geo.index.array, out = []; for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) if (on(Math.min(63, Math.floor((i + .5)/sx*64)), Math.min(63, Math.floor((j + .5)/sy*64)))){ const k = (j*sx + i)*6; for (let e = 0; e < 6; e++) out.push(ix[k + e]); } geo.setIndex(out); return geo; }
let rlG = null; const RL_GEO = sz => { if (rlG && rlG.userData.sz === sz) return rlG; const n = mobile ? 192 : 341; rlG = rlCut(new THREE.PlaneGeometry(sz, sz, n, n), RL_CELLS, n, n); rlG.userData.sz = sz; return rlG; };
// невидимый проход: только глубина. Передние части закрывают дальние, где бы те ни оказались при повороте
function rlPre(pl, mat, body){ const m = new THREE.ShaderMaterial({ uniforms:mat.uniforms, vertexShader:mat.vertexShader, fragmentShader:body, defines:mat.defines, extensions:{ derivatives:true }, transparent:true, depthWrite:true, depthTest:true, colorWrite:false, polygonOffset:true, polygonOffsetFactor:1.5, polygonOffsetUnits:4 });
  const o = new THREE.Mesh(pl.geometry, m); o.frustumCulled = false; o.userData.self = true; o.renderOrder = pl.renderOrder - .01; pl.add(o); mat.userData.pre = m; return m; }
const RL_PRE = RL_F + `uniform sampler2D uTex; void main(){ if (texture2D(uTex, vUv).a < 0.55) discard; float s0 = front(); if (uIn < 0.999 && wave(uIn, s0) < 0.0 || uOut > 0.001 && wave(uOut, s0) > 0.0) discard; gl_FragColor = vec4(1.0); }`;
// карты слоя подключаются, как только загружены все; до этого — прежний плоский вид
function rlBind(mat, name){ if (mat.userData.rl || !HMAP.T.z || !HMAP.T[name] || mat.uniforms.uFib && !HMAP.T.fib) return; mat.userData.rl = true; mat.uniforms.uZ.value = HMAP.T.z; mat.uniforms.uN.value = HMAP.T[name]; if (mat.uniforms.uFib) mat.uniforms.uFib.value = HMAP.T.fib; mat.defines = Object.assign(mat.defines || {}, { RELIEF:1 }); mat.needsUpdate = true; if (mat.userData.pre){ mat.userData.pre.defines = mat.defines; mat.userData.pre.needsUpdate = true; } }

/* Латунная линза: кольцо с делениями и внешней дугой. Рисуется прямо в экранных координатах, поэтому стоит ровно, как прибор в руке */
function makeLens(scn){
  const m = new THREE.ShaderMaterial({ uniforms:{ uLc:RLU.uLc, uAsp:RLU.uAsp, uT:U.time }, transparent:true, depthTest:false, depthWrite:false, extensions:{ derivatives:true },
    vertexShader:`uniform vec4 uLc; uniform float uAsp; varying vec2 q; void main(){ q = position.xy*1.34; gl_Position = vec4(uLc.xy + q*uLc.z/vec2(uAsp, 1.0), 0.0, 1.0); }`,
    fragmentShader:`uniform vec4 uLc; uniform float uT; varying vec2 q;
      float ar(float a, float b){ return abs(mod(a - b + 3.14159265, 6.2831853) - 3.14159265); }
      void main(){ float r = length(q), w = fwidth(r)*1.1, an = atan(q.y, q.x); vec2 d = q/max(r, 1e-4); vec3 c = vec3(0.0); float a = 0.0;
        // тор: латунь с верхним тёплым окном и холодным отсветом снизу
        float t = (r - 1.035)/0.047, k = 1.0 - smoothstep(1.0 - w/0.047, 1.0, abs(t)); if (k > 0.0){ vec3 n = vec3(d*t, sqrt(max(0.0, 1.0 - t*t))); vec3 h = normalize(vec3(-0.40, 0.72, 0.85));
          float df = max(dot(n, normalize(vec3(-0.5, 0.8, 0.35))), 0.0), s = pow(max(dot(n, h), 0.0), 34.0), br = 0.5 + 0.5*sin(an*2.0 + 0.9); c = vec3(0.86, 0.60, 0.28)*(0.16 + 0.95*df + 0.16*br) + vec3(1.0, 0.88, 0.62)*s*1.5 + vec3(0.24, 0.30, 0.52)*pow(max(dot(n, normalize(vec3(0.6, -0.6, 0.3))), 0.0), 3.0)*0.35; a = k; }
        // деления: 72 черты, каждая шестая длиннее; медленно поворачиваются
        float g = (an + uT*0.035)/6.2831853*72.0, f = abs(fract(g + 0.5) - 0.5)*r*6.2831853/72.0, big = step(abs(mod(floor(g + 0.5), 6.0)), 0.5), tk = (1.0 - smoothstep(0.003, 0.003 + w, f))*smoothstep(1.115, 1.115 + w, r)*(1.0 - smoothstep(mix(1.145, 1.175, big), mix(1.145, 1.175, big) + w, r));
        c = mix(c, vec3(1.0, 0.78, 0.44), tk*(1.0 - a)); a = max(a, tk*mix(0.45, 0.85, big));
        // дуга-подвес с двумя шариками
        float a0 = 0.35 - uT*0.05, arc = (1.0 - smoothstep(0.004, 0.004 + w, abs(r - 1.235)))*(1.0 - smoothstep(1.35, 1.36, ar(an, a0))); c = mix(c, vec3(1.0, 0.80, 0.46), arc*(1.0 - a)); a = max(a, arc*0.75);
        for (int i = 0; i < 2; i++){ float b = a0 + (i == 0 ? 1.355 : -1.355); vec2 p = q - vec2(cos(b), sin(b))*1.235; float e = length(p); float s = 1.0 - smoothstep(0.018, 0.018 + w, e); c = mix(c, vec3(1.0, 0.86, 0.56), s); a = max(a, s); }
        a *= uLc.w; if (a < 0.004) discard; gl_FragColor = vec4(c, a); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = 60; q.visible = false; q.userData.self = true; scn.add(q); return q;
}
/* Тонкие золотые круги под фигурой — вместо лимба астролябии, который раньше шёл сквозь ноги */
function makeFloor(g, x, y){
  const m = new THREE.ShaderMaterial({ uniforms:{ uA:{ value:0 }, uT:U.time }, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, extensions:{ derivatives:true },
    vertexShader:`varying vec2 q; void main(){ q = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader:`uniform float uA, uT; varying vec2 q; float ln(float r, float R, float w){ return 1.0 - smoothstep(0.0, w*1.4, abs(r - R)); }
      void main(){ float r = length(q), w = fwidth(r), an = atan(q.y, q.x), f = 1.0 - smoothstep(0.55, 1.0, r); float d1 = smoothstep(0.30, 0.42, abs(fract((an + uT*0.02)*28.0) - 0.5));
        float s = ln(r, 0.50, w)*0.95 + ln(r, 0.515, w)*0.25 + ln(r, 0.60, w)*0.45*d1 + ln(r, 0.74, w)*0.55*(0.45 + 0.55*smoothstep(-0.3, 0.8, cos(an + uT*0.05))) + ln(r, 0.93, w)*0.9;
        float g = abs(fract(an/6.2831853*24.0) - 0.5)*r*6.2831853/24.0, tk = (1.0 - smoothstep(0.0, fwidth(an)*r*1.3, g))*step(0.60, r)*step(r, 0.635); float sh = exp(-r*r*9.0);
        vec3 c = vec3(1.0, 0.74, 0.38)*(s + tk*0.5)*(0.30 + 0.70*f) + vec3(0.30, 0.22, 0.14)*sh*0.35; gl_FragColor = vec4(c*uA, 1.0); }` });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), m); p.rotation.x = -Math.PI/2 + .02; p.position.set(x, y, 0); p.renderOrder = 1; p.visible = false; p.userData.self = true; g.add(p); return p;
}
const RLQ0 = new THREE.Quaternion(), RLT = new THREE.Matrix4();
