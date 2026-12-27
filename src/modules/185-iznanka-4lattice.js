/* ---------- v234: решётка вселенных ----------
   Одна формула на всё: небо вокруг зрителя растягивается к выбранной точке в s раз, tan(θ′/2) = s·tan(θ/2). Круг на небе остаётся кругом,
   поэтому шар всегда остаётся шаром. s убывает — вселенная вокруг нас сжимается в шар, из темноты выходят соседние; s = 1 — решётка;
   s растёт — выбранный шар охватывает нас, остальные стягиваются в маленький круг за спиной. Так же небо искажает и чёрная дыра.
   Решётка — объёмно-центрированная, как у железа в гвозде ●. Зритель в ней только поворачивается, поэтому:
   — порядок «от ближних к дальним» считается один раз, закрытые пиксели не рисуются; — дальние шары сняты один раз в карту неба;
   — отражения в стекле берутся из второй, маленькой карты. */
const IZL = (() => {
  const NEAR = 4.2, FAR = 11, R = .19, L = [];
  for (let x = -13; x <= 13; x++) for (let y = -13; y <= 13; y++) for (let z = -13; z <= 13; z++) for (let k = 0; k < 2; k++){ const p = [x + k/2 - .5, y + k/2 - .25, z + k/2], d = Math.hypot(...p); if (d < FAR) L.push([...p, d]); }
  L.sort((a, b) => a[3] - b[3]); const nN = L.filter(p => p[3] < NEAR).length;
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], crs = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0]/l, a[1]/l, a[2]/l]; };
  // дрожь шара — та же формула, что в вершинном шейдере
  const jit = (i, t, a) => { const s = i + 1, S = Math.sin; return [L[i][0] + a*(S(t*.9 + s*7) + .5*S(t*1.7 + s*3)), L[i][1] + a*(S(t*.8 + s*5) + .5*S(t*1.5 + s*11)), L[i][2] + a*1.5*S(t*1.1 + s*13)]; };
  // первый взгляд: наш шар — крупный, никем не закрытый, вокруг него видны и соседи, и коридоры
  const home = L.findIndex(p => p[3] > 1 && p[3] < 1.5 && p[2] < -.9);
  const free = i => { const d = nrm(L[i]); for (let j = 0; j < i; j++) if (dot(L[j], d) > 0 && Math.hypot(...crs(L[j], d)) < R*1.15) return false; return true; };
  return { NEAR, FAR, R, L, nN, home, dot, crs, nrm, jit, free };
})();

const IZG = (() => {
  const F1 = x => x.toFixed(3);
  const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; precision highp samplerCube;
float h1(float n){ return fract(sin(n*91.17)*43758.5); }`;
  // глубина решётки: синяя дымка, в одном коридоре — далёкий свет
  const FOG = `uniform vec3 uL; vec3 foga(vec3 d){ float a = max(dot(d, uL), 0.0); return vec3(0.0010, 0.0024, 0.0100) + vec3(0.010, 0.045, 0.20)*(0.10*pow(a, 6.0) + 0.75*pow(a, 40.0)) + vec3(0.16, 0.36, 1.0)*0.85*pow(a, 420.0); } vec3 fogc(vec3 d){ float a = max(dot(d, uL), 0.0); return foga(d) + vec3(0.80, 0.90, 1.0)*(2.2*pow(a, 5200.0) + 5.0*pow(a, 60000.0)); }`;
  /* шар-вселенная — это небо, сжатое тяготением в круг: ровно то, что видит висящий у горизонта (снимки считает UNI, ниже).
     q — точка диска, N — нормаль к зрителю, v — луч. Своего рисунка у шара нет, только тонкое отражение соседей у края */
  const NU = 13, BALL = `precision highp sampler2DArray; uniform sampler2D tD; uniform sampler2DArray tU; uniform samplerCube tE; uniform float uT, uHm, uPl, uWm, uUr; uniform vec2 uHv;
    vec3 tint(float sd){ float a = h1(sd + 5.0), b = h1(sd + 15.0); return mix(mix(vec3(0.10, 0.30, 1.0), vec3(0.24, 0.22, 1.0), a), vec3(0.06, 0.48, 1.0), b*b*0.7); }
    vec3 hueOf(vec3 c, float sd){ float a = h1(sd + 5.0)*2.0 - 1.0; float l = dot(c, vec3(0.22, 0.38, 0.40)); vec3 k = a > 0.0 ? mix(vec3(1.0), vec3(1.18, 0.86, 1.08), a) : mix(vec3(1.0), vec3(0.84, 1.04, 1.03), -a); return mix(c*k*vec3(0.62, 0.83, 1.26), vec3(l), 0.03); }   // от сине-фиолетового до сине-бирюзового
    vec3 dec(vec3 e){ e = min(e, vec3(0.97)); e *= e; return e/(1.0 - e); }
    vec3 uni(vec2 q, float sd, float px){ float a = h1(sd)*6.2831853 + uT*0.030*(h1(sd + 3.0) > 0.5 ? 1.0 : -1.0)*(0.5 + h1(sd + 13.0)); vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a))*q; if (h1(sd + 11.0) > 0.5) p.x = -p.x; float n = uUr*0.5; return hueOf(dec(textureLod(tU, vec3(p*0.4925 + 0.5, floor(h1(sd + 21.0)*${F1(NU - 1)})), max(0.0, log2(px*n) - 0.25)).rgb), sd); }
    float isH(float sd){ return abs(sd - uHm) < 0.5 ? 1.0 : 0.0; }
    vec3 wall(vec2 q, float r, float z, vec3 N, vec3 v, float lo){ if (lo <= 0.0 || r < 0.55) return vec3(0.0); float F = pow(1.0 - z, 3.0); vec3 rf = reflect(v, N); float sp = max(dot(rf, uL), 0.0); return (textureLod(tE, rf, 1.4).rgb*0.42*F + vec3(0.55, 0.74, 1.0)*0.55*pow(sp, 420.0))*lo*smoothstep(0.55, 0.9, r); }
    vec3 ball(vec2 q, vec3 N, vec3 v, float sd, float px, float lo){ float r = length(q), z = sqrt(max(0.0, 1.0 - r*r)), hv = abs(sd - uHv.x) < 0.5 ? uHv.y : 0.0; vec3 c;
      if (isH(sd) > 0.5 && uPl > 0.0){ c = dec(textureLod(tU, vec3(q*0.4925 + 0.5, ${F1(NU - 1)}), max(0.0, log2(px*uUr*0.5) - 0.25)).rgb); float l = dot(c, vec3(0.25, 0.40, 0.35)); c = mix(c, vec3(1.30, 0.66, 0.20)*l*0.72 + c*vec3(0.10, 0.05, 0.02), uWm); } else c = uni(q, sd, px)*mix(0.70, 1.0, smoothstep(0.0015, 0.007, px));
      return c*(1.0 + 0.55*hv) + tint(sd)*hv*0.10*(1.0 - r*r) + wall(q, r, z, N, v, lo); }`;
  const VB = HEAD + `
    layout(location=0) in vec2 aP; layout(location=1) in vec4 aB; layout(location=2) in float aSd; uniform mat4 uVP; uniform float uT, uS, uNo, uRv, uJ; uniform vec2 uNr, uFw; uniform vec3 uA; out vec3 vD; flat out vec3 vC, vX, vY; flat out float vTa, vSd, vF, vR;
    void main(){ vec3 j = vec3(sin(uT*0.9 + aSd*7.0) + 0.5*sin(uT*1.7 + aSd*3.0), sin(uT*0.8 + aSd*5.0) + 0.5*sin(uT*1.5 + aSd*11.0), 1.5*sin(uT*1.1 + aSd*13.0))*uJ, c = aB.xyz + j; float D = length(c); vec3 d = c/D; { float cw = cos(uFw.y), sw = sin(uFw.y); d = d*cw + cross(uA, d)*sw + uA*dot(uA, d)*(1.0 - cw); }   // разворот пространства идёт с лёгким закручиванием вокруг нашего шара
      float R = aB.w*(D < uNr.x - 0.02 && dot(d, uA) > 0.45 ? 1.0 - uNr.y : 1.0), al = asin(min(0.999, R/D));   // шары, стоявшие перед выбранным, складываются в точку
     
      float th = acos(clamp(dot(d, uA), -1.0, 1.0)); vec3 e = d - uA*dot(d, uA); float le = length(e); e = le > 1e-5 ? e/le : vec3(0.0); float a = (th - al)*0.5, b = (th + al)*0.5, t1 = 2.0*atan(uS*sin(a), cos(a)), t2 = 2.0*atan(uS*sin(b), cos(b)), tc = (t1 + t2)*0.5, ta = (t2 - t1)*0.5; vec3 n = uA*cos(tc) + e*sin(tc);
      vC = n; vTa = tan(min(ta, 1.45)); vSd = aSd; vF = D; vR = clamp(uRv*1.7 - D/${F1(FAR0())}*0.7, 0.0, 1.0)*(uFw.x > 0.0 ? smoothstep(uFw.x*0.86, uFw.x*1.12, th)*(1.0 - smoothstep(0.60, 0.98, ta)) : 1.0); vX = normalize(cross(vec3(0.03, 1.0, 0.02), n)); vY = cross(n, vX); vec3 w = n + (vX*aP.x + vY*aP.y)*vTa*1.083; vD = w;
      gl_Position = uVP*vec4(w, 1.0); gl_Position.z = (D/${F1(FAR0() + 2)}*2.0 - 1.0)*gl_Position.w; if (ta > 1.4 || R < 0.004 || aSd == uNo || vR <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
  function FAR0(){ return IZL.FAR; }
  const FB = HEAD + FOG + BALL + `
    in vec3 vD; flat in vec3 vC, vX, vY; flat in float vTa, vSd, vF, vR; uniform float uPx, uLo; out vec4 o;
    void main(){ vec3 w = vD/dot(vD, vC); vec2 q = vec2(dot(w, vX), dot(w, vY))/vTa; float r = length(q), px = uPx/vTa*0.5*(1.0 + dot(vD, vD)); if (r > 1.0) discard; float z = sqrt(max(0.0, 1.0 - r*r)); vec3 N = vX*q.x + vY*q.y - vC*z, v = normalize(vD);
      float lod = uLo*smoothstep(0.075, 0.02, px); vec3 c = ball(q, N, v, vSd, px, lod); float fg = exp(-pow(vF/4.9, 1.7)); vec3 fc = foga(vC); c = mix(fc, c, fg); o = vec4(mix(fc*step(3.0, vF), c, smoothstep(1.0, 1.0 - px*1.5, r))*vR, 1.0); }`;
  const VQ = `#version 300 es
    uniform float uZ; out vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2)*2.0 - 1.0; vUv = p*0.5 + 0.5; gl_Position = vec4(p, uZ, 1.0); }`;
  // выбранный шар (когда он растёт вокруг нас) и фон из карты дальних шаров
  const FQ = HEAD + FOG + BALL + `
    in vec2 vUv; uniform sampler2D tW; uniform samplerCube tC; uniform mat3 uI; uniform vec2 uFv; uniform vec3 uA, uX, uY; uniform float uS, uTa, uK, uSd, uPx, uDm, uRv, uWk, uWl, uLo, uSf, uWb; uniform vec2 uFw; out vec4 o;
    void main(){ vec3 v = normalize(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0)); float ct = clamp(dot(v, uA), -1.0, 1.0); vec3 e = v - uA*ct; float l = length(e); e = l > 1e-6 ? e/l : uX; float W = l/(1.0 + ct)/uS, tt = 2.0*W/max(1e-4, 1.0 - W*W), q = tt/uTa;
      if (uDm > 0.5){ if (W >= 1.0 || q > 1.0) discard; vec2 Q = vec2(dot(e, uX), dot(e, uY))*q; float px = uPx*0.5*(1.0 + W*W*uS*uS)/uS/uTa*(1.0 + tt*tt); float z = sqrt(max(0.0, 1.0 - q*q)); vec3 N = uX*Q.x + uY*Q.y - uA*z;
        vec3 w = uWk > 0.0 ? texture(tW, vUv).rgb : vec3(0.0);
        // за спиной у мира — тихая звёздная пыль: рисунок мира туда не доходит
        if (uSf > 0.5 && uWk > 0.5){ float ps = 2.0*atan(max(uK, 1.15)*q/max(1e-3, 1.0 - q*q)), b = smoothstep(1.35, 2.5, ps); if (b > 0.0){ vec3 dw = uA*cos(ps) + e*sin(ps), k = pow(abs(dw), vec3(6.0)); k /= k.x + k.y + k.z; float st = 0.0, nb = 0.0; if (k.x > 0.02){ vec4 t = texture(tD, dw.yz*0.62 + 0.13); st += k.x*t.r; nb += k.x*texture(tD, dw.yz*0.21).g; } if (k.y > 0.02){ st += k.y*texture(tD, dw.zx*0.62 + 0.57).r; nb += k.y*texture(tD, dw.zx*0.21).g; } if (k.z > 0.02){ st += k.z*texture(tD, dw.xy*0.62 + 0.31).r; nb += k.z*texture(tD, dw.xy*0.21).g; }
          float eg = exp(-(1.0 - q)*uK*0.55); w += tint(uSd)*0.55*pow(eg, 1.0)*b + vec3(0.62, 0.80, 1.0)*0.8*exp(-(1.0 - q)*uK*3.2)*b;                 // край входа в решётку: свет собирается в нить
          w += b*(mix(tint(uSd), vec3(0.75, 0.86, 1.0), 0.55)*st*0.85 + tint(uSd)*0.16*nb*nb*nb); } }
        vec3 wl = wall(Q, q, z, N, v, uLo)*uWl, c = uWk < 1.0 ? ball(Q, N, v, uSd, px, uLo) : vec3(0.0); o = vec4(mix(c, w + wl, uWk)*mix(1.0, smoothstep(1.0, 1.0 - px*1.5, q), min(1.0, uWl)), 1.0); return; }
      float th = 2.0*atan(W); vec3 d = uA*cos(th) + e*sin(th); { float cw = cos(uFw.y), sw = -sin(uFw.y); d = d*cw + cross(uA, d)*sw + uA*dot(uA, d)*(1.0 - cw); } vec4 t = texture(tC, d); float rv = smoothstep(0.35, 1.0, uRv)*(uFw.x > 0.0 ? smoothstep(uFw.x*0.55, uFw.x*1.1, th) : 1.0); o = vec4((t.a > 0.5 ? t.rgb : fogc(d))*rv + (uWb > 0.0 ? texture(tW, vUv).rgb*uWb : vec3(0.0)), 1.0); }`;
  // небо у чёрной дыры: тот же точный расчёт, что в «Зависнуть у края» (Обсерватория); вместе с ним — карта Млечного Пути
  const G3 = s => s.replace(/varying/g, "in").replace(/texture2D\(/g, "texture(").replace(/gl_FragColor/g, "oC");
  // свет, обернувшийся вокруг дыры больше чем раз, — нить тоньше пикселя: на экране она рвётся в пунктир. Гасим её плавно
  const HL = () => { const h = G3(OBFALL.HOLE).replace("C += T*d.rgb;", "C += T*d.rgb*hw(pc);").replace("C += T*S*uSky;", "C += T*S*uSky*hw(ph);").replace("vec4 hole(", "float hw(float p){ return 1.0 - smoothstep(uWd.x, uWd.y, p); }\n    vec4 hole("); if (h.split("hw(").length !== 4) console.error("[iznanka] shader hole: patch failed, not compiled"); return "uniform vec2 uWd; " + h; };
  const HOLE = () => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; out vec4 oC; in vec2 vUv; ${OBFALL.UN} ${HL()}
    uniform mat3 uI, uB; uniform vec2 uFv; uniform vec3 uP; uniform float uR, uBt, uEx, uMin;
    void main(){ vec3 n = normalize(uB*(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0))); if (dot(n, uP) < uMin){ oC = vec4(0.0); return; } vec3 c = hole(uP, uR, uBt, n).rgb; oC = vec4(min(c*uEx, vec3(8.0)), 1.0); }`;
  // снимок одной вселенной: луч за лучом у горизонта другой дыры, под другим небом; 4 луча на точку — тонкие нити у края остаются сплошными
  const UNI = () => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; out vec4 oC; in vec2 vUv; ${OBFALL.UN} ${HL()}
    uniform vec3 uP, uE1, uE2; uniform float uR, uBt, uEx, uTn;
    void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++){ vec2 q = ((vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5)*0.5*dFdx(vUv.x))*2.0 - 1.0)*1.01523; vec3 h = hole(uP, uR, uBt, normalize(uP + (uE1*q.x + uE2*q.y)*uTn)).rgb; c += min(h*uEx, vec3(9.0)); } c *= 0.25; if (!(c.r + c.g + c.b < 1.0e3)) c = vec3(0.0); oC = vec4(sqrt(c/(1.0 + c)), 1.0); }`;
  const SKY = () => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; out vec4 oC; in vec2 vUv; ${OBFALL.UN} ${G3(OBFALL.HOLE)}
    uniform mat3 uI, uB; uniform vec2 uFv; uniform vec3 uAx, uX; uniform float uS, uTa, uK, uEx;
    void main(){ vec3 v = normalize(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0)); float ct = clamp(dot(v, uAx), -1.0, 1.0); vec3 e = v - uAx*ct; float l = length(e); e = l > 1e-6 ? e/l : uX; float W = l/(1.0 + ct)/uS, q = 2.0*W/max(1e-4, 1.0 - W*W)/uTa; float ps = 2.0*atan(max(uK, 1.15)*q/max(1e-3, 1.0 - q*q)); vec3 d = uAx*cos(ps) + e*sin(ps); vec3 c = skyAt(uB*d, 1.0); oC = W >= 1.0 || q >= 1.0 ? vec4(0.0) : vec4(c*uEx, 1.0); }`;
  const MAP = () => `#version 300 es
    precision highp float; precision highp int; out vec4 oC; ${G3(OSKY.MW)}`;
  // свечение: шесть уменьшений и сборка обратно — широкое и мягкое, цена как у одной выборки на пиксель
  const DOWN = HEAD + `in vec2 vUv; uniform sampler2D tV; uniform vec2 uP; uniform float uTh; out vec4 o; bool bad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; } vec3 g(vec2 d){ vec3 c = texture(tV, vUv + d*uP).rgb; return min(c, vec3(6.0)); }
    void main(){ vec3 c = g(vec2(0.0))*0.25 + (g(vec2(1.0, 1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, -1.0)))*0.1875; if (uTh > 0.0){ float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uTh*0.4, uTh*2.2, m); } if (bad(c.x + c.y + c.z)) c = vec3(0.0); o = vec4(c, 1.0); }`;
  const UP = HEAD + `in vec2 vUv; uniform sampler2D tV; uniform vec2 uP; uniform float uG; out vec4 o; vec3 g(vec2 d){ return texture(tV, vUv + d*uP).rgb; } void main(){ o = vec4((g(vec2(1.0, 0.0)) + g(vec2(-1.0, 0.0)) + g(vec2(0.0, 1.0)) + g(vec2(0.0, -1.0)) + 0.6*(g(vec2(0.8, 0.8)) + g(vec2(-0.8, 0.8)) + g(vec2(0.8, -0.8)) + g(vec2(-0.8, -0.8))))/6.4*uG, 1.0); }`;
  const FILM = HEAD + `in vec2 vUv; uniform sampler2D tV, tB; uniform vec2 uRs; uniform float uT, uFd, uCa, uBl, uFlash, uLn; out vec4 o; float hs(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
    void main(){ vec2 c = vUv - 0.5; float r2 = dot(c, c)*2.0; vec2 uv = 0.5 + c*(1.0 - uLn*r2*(1.6 - 0.6*r2)); vec2 d = c*(0.0007 + uCa)*dot(c, c)*4.0; vec3 a = vec3(texture(tV, uv + d).r, texture(tV, uv).g, texture(tV, uv - d).b), b = texture(tB, uv).rgb; vec3 x = a + b*uBl; x *= 1.0 + uFlash;
      x = 1.0 - exp(-x*1.30); float l = dot(x, vec3(0.30, 0.55, 0.15)); x = mix(vec3(l), x, 1.06); x = mix(x*vec3(0.95, 0.98, 1.04), x*vec3(1.0, 1.0, 1.0), smoothstep(0.25, 0.95, l)); x *= 1.0 - 0.28*smoothstep(0.35, 1.05, length(c*vec2(min(1.25, uRs.x/uRs.y), 1.0))*1.35); x += (hs(gl_FragCoord.xy + fract(uT)*91.0) - 0.5)*0.014; o = vec4(max(x, 0.0)*uFd, 1.0); }`;
  return { NU, VB, FB, VQ, FQ, HOLE, UNI, SKY, MAP, DOWN, UP, FILM };
})();
