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
  const FOG = `uniform vec3 uL; vec3 fogc(vec3 d){ float a = max(dot(d, uL), 0.0); return vec3(0.0010, 0.0024, 0.0100) + vec3(0.010, 0.045, 0.20)*(0.10*pow(a, 6.0) + 0.75*pow(a, 40.0)) + vec3(0.16, 0.36, 1.0)*0.85*pow(a, 420.0) + vec3(0.80, 0.90, 1.0)*(2.2*pow(a, 5200.0) + 5.0*pow(a, 60000.0)); }`;
  /* стеклянный шар со вселенной внутри. q — точка диска, N — нормаль к зрителю, v — луч */
  const BALL = `uniform sampler2D tD, tP; uniform samplerCube tE; uniform float uT, uHm, uPl, uWm; uniform vec2 uHv;
    vec3 tint(float sd){ float a = h1(sd + 5.0), b = h1(sd + 15.0); return mix(mix(vec3(0.10, 0.30, 1.0), vec3(0.24, 0.22, 1.0), a), vec3(0.06, 0.48, 1.0), b*b*0.7); }
    mat3 tilt(float sd){ float a = h1(sd)*6.2831853 + uT*0.045*(h1(sd + 3.0) - 0.5), b = 0.35 + 1.05*h1(sd + 1.0); vec3 n = vec3(sin(a)*sin(b), cos(a)*sin(b), cos(b)); vec3 x = normalize(cross(n, vec3(0.31, 0.77, 0.55))); return mat3(x, cross(n, x), n); }
    // кольцо частиц на внутренней сфере: луч встречает плоскость кольца один раз — видны и ближняя, и дальняя дуги
    float ringA(vec3 n, vec2 q, float R0, float w, float px, out float az, mat3 M, out float zz){ float c = abs(n.z) < 0.09 ? (n.z < 0.0 ? -0.09 : 0.09) : n.z; float z = -(n.x*q.x + n.y*q.y)/c; vec3 P = vec3(q, z); float r = length(P); zz = z; az = atan(dot(P, M[1]), dot(P, M[0])); float g = length(vec2(q.x - z*n.x/c, q.y - z*n.y/c))/max(r, 1e-3); w = max(w*g, px)/max(g, 1e-3); float d = (r - R0)/w; return exp(-d*d)*min(1.0, w*g/px); }
    // содержимое вселенной
    vec3 inside(vec2 q, float r, float z, float sd, float px, float fx, vec3 T){
      mat3 M = tilt(sd); vec3 c = T*(0.012 + 0.040*(1.0 - z)); float f = smoothstep(0.84, 0.20, r)*fx; vec2 o = vec2(h1(sd + 7.0), h1(sd + 9.0));
      float d1 = texture(tD, q*(0.40 + 0.10*z) + o + uT*0.0010).r, d2 = texture(tD, q*(0.25 - 0.05*z) + o.yx - uT*0.0008).r, d3 = texture(tD, q*(0.74 + 0.2*z) + o*3.1).r;
      c += (mix(T, vec3(0.55, 0.78, 1.0), 0.55)*(d1*1.5 + d2*1.9) + vec3(0.6, 0.8, 1.0)*d3*0.55)*f*(0.55 + 0.75*exp(-r*r*4.0)); c += T*fx*(0.34*exp(-r*r*7.0) + 0.55*exp(-r*r*60.0));
      float az, zz, k = ringA(M[2], q, 0.80, 0.020, px*0.9, az, M, zz), gr = mix(0.80, 0.55 + 1.1*texture(tD, vec2(az*1.7, 0.37 + o.x)).g*texture(tD, vec2(az*0.42 - uT*0.003, 0.11 + o.y)).g*3.0, smoothstep(0.35, 0.95, fx));
      float az2, zz2, k2 = ringA(M[2], q, 0.765, 0.055, px, az2, M, zz2); vec3 rc = mix(vec3(0.48, 0.70, 1.0), vec3(0.86, 0.93, 1.0), 0.45); float pr = length(vec3(q, zz)) - 0.80, bg = smoothstep(0.014, 0.004, px); if (bg > 0.0){ float p1 = texture(tD, vec2(az*2.4 + uT*0.004, pr*4.0 + o.x)).r + 0.7*texture(tD, vec2(az*1.1 - uT*0.003, pr*2.6 + o.y)).r; float k3 = ringA(M[2], q, 0.80, 0.036, px, az2, M, zz2); gr = mix(gr, 0.34*gr + 2.3*p1*min(1.0, k3*1.6/max(k, 0.08)), bg); } c += rc*(k*1.45*gr*(0.42 + 0.58*fx) + k2*0.13)*(0.60 + 0.40*zz/0.8)*smoothstep(0.0, 0.25, fx);
      // млечная нить: дуга в другой плоскости, у стенки расплывается
      if (fx > 0.35){ vec3 n = normalize(M[0]*0.92 + M[2]*0.25 + M[1]*0.2*(o.x - 0.5)); float a3, z3, m = ringA(n, q, 0.86, 0.030, px, a3, mat3(M[1], M[2], n), z3), w = ringA(n, q, 0.86, 0.16, px, a3, mat3(M[1], M[2], n), z3), side = smoothstep(-0.25, 0.55, z3*(o.y > 0.5 ? 1.0 : -1.0)); float n1 = texture(tD, vec2(a3*0.55 + o.x, r*0.9)).g; c += (vec3(0.22, 0.30, 1.0)*(m*1.7 + w*0.40)*(0.35 + 1.5*n1*n1) + vec3(0.72, 0.84, 1.0)*w*smoothstep(0.60, 0.92, r)*n1*n1*1.9)*side*(fx - 0.35)/0.65; }
      return c; }
    // стенка: толстое стекло, яркая нить, внутреннее сияние; отражает и преломляет соседей
    vec3 wall(vec2 q, float r, float z, vec3 N, vec3 v, float sd, float px, vec3 T, float lo){
      float ls = 0.42 + 0.95*pow(0.5 + 0.5*dot(normalize(N + v*z), uL), 1.6), a = atan(q.y, q.x), F = 0.035 + 0.965*pow(1.0 - z, 5.0); vec3 c = vec3(0.0);
      float ed = 0.925, in0 = max(0.0, ed - r); c += T*(1.25*exp(-in0*26.0) + 0.52*exp(-in0*7.5))*step(r, ed)*ls + mix(T, vec3(0.7, 0.85, 1.0), 0.35)*0.75*exp(-in0*70.0)*step(r, ed)*ls;
      float w = max(0.0085, px*0.8), ln = (r - ed)/w, bead = px < 0.006 ? 0.72 + 0.42*sin(a*190.0 + sd) : 0.9; c += vec3(0.74, 0.87, 1.0)*exp(-ln*ln)*bead*(0.75 + 0.85*ls)*min(1.0, 0.0085/w + 0.35);
      if (lo > 0.0){ vec3 rf = reflect(v, N); vec3 e1 = textureLod(tE, rf, 1.2).rgb, e2 = textureLod(tE, normalize(mix(v, -N, 0.62)), 1.6).rgb, e3 = textureLod(tE, normalize(reflect(v, -N*vec3(0.9, 1.0, 0.95)) + N*0.35), 2.2).rgb;
        c += e1*F*1.9*lo + e2*(0.05 + 1.15*smoothstep(ed - 0.02, 0.985, r))*lo + e3*0.10*lo*(1.0 - F);
        float sp = max(dot(rf, uL), 0.0); c += vec3(0.62, 0.78, 1.0)*(0.20*pow(sp, 26.0) + 1.6*pow(sp, 520.0))*lo; }                      // мягкий и острый блик далёкого света
      float ou = smoothstep(ed, 1.0, r); c += T*0.30*ou*(1.0 - ou)*4.0*ls*0.45 + vec3(0.40, 0.62, 1.0)*0.55*exp(-pow((r - 0.988)/max(0.008, px), 2.0))*ls*min(1.0, 0.008/px + 0.2);
      return c; }
    float isH(float sd){ return abs(sd - uHm) < 0.5 ? 1.0 : 0.0; }
    vec3 ball(vec2 q, vec3 N, vec3 v, float sd, float px, float fx, float lo){ float r = length(q), z = sqrt(max(0.0, 1.0 - r*r)), hv = abs(sd - uHv.x) < 0.5 ? uHv.y : 0.0; vec3 T = tint(sd); vec3 c = inside(q, r, z, sd, px, fx, T);
      if (isH(sd) > 0.5 && uPl > 0.0){ vec3 p = texture(tP, q/0.96*0.5 + 0.5).rgb*smoothstep(0.96, 0.90, r); float pl = dot(p, vec3(0.25, 0.45, 0.30)); p = mix(p, vec3(1.45, 0.80, 0.34)*pl + p*vec3(0.20, 0.10, 0.03), uWm); c = mix(c, p*mix(0.95, 0.62, uWm) + T*0.012, uPl); T = mix(T, vec3(0.30, 0.52, 1.0), 0.5); }
      c = c*(1.0 + 0.9*hv) + T*hv*0.22*exp(-r*r*3.0) + wall(q, r, z, N, v, sd, px, T, lo)*(1.0 + 0.45*hv + 0.12*uPl*isH(sd)); return c; }`;
  const VB = HEAD + `
    layout(location=0) in vec2 aP; layout(location=1) in vec4 aB; layout(location=2) in float aSd; uniform mat4 uVP; uniform float uT, uS, uNo, uRv, uJ; uniform vec2 uNr; uniform vec3 uA; out vec3 vD; flat out vec3 vC, vX, vY; flat out float vTa, vSd, vF, vR;
    void main(){ vec3 j = vec3(sin(uT*0.9 + aSd*7.0) + 0.5*sin(uT*1.7 + aSd*3.0), sin(uT*0.8 + aSd*5.0) + 0.5*sin(uT*1.5 + aSd*11.0), 1.5*sin(uT*1.1 + aSd*13.0))*uJ, c = aB.xyz + j; float D = length(c); vec3 d = c/D; float R = aB.w*(D < uNr.x - 0.02 && dot(d, uA) > 0.45 ? 1.0 - uNr.y : 1.0), al = asin(min(0.999, R/D));   // шары, стоявшие перед выбранным, складываются в точку
     
      float th = acos(clamp(dot(d, uA), -1.0, 1.0)); vec3 e = d - uA*dot(d, uA); float le = length(e); e = le > 1e-5 ? e/le : vec3(0.0); float a = (th - al)*0.5, b = (th + al)*0.5, t1 = 2.0*atan(uS*sin(a), cos(a)), t2 = 2.0*atan(uS*sin(b), cos(b)), tc = (t1 + t2)*0.5, ta = (t2 - t1)*0.5; vec3 n = uA*cos(tc) + e*sin(tc);
      vC = n; vTa = tan(min(ta, 1.45)); vSd = aSd; vF = D; vR = clamp(uRv*1.7 - D/${F1(FAR0())}*0.7, 0.0, 1.0); vX = normalize(cross(vec3(0.03, 1.0, 0.02), n)); vY = cross(n, vX); vec3 w = n + (vX*aP.x + vY*aP.y)*vTa*1.083; vD = w;
      gl_Position = uVP*vec4(w, 1.0); gl_Position.z = (D/${F1(FAR0() + 2)}*2.0 - 1.0)*gl_Position.w; if (ta > 1.4 || R < 0.004 || aSd == uNo || vR <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
  function FAR0(){ return IZL.FAR; }
  const FB = HEAD + FOG + BALL + `
    in vec3 vD; flat in vec3 vC, vX, vY; flat in float vTa, vSd, vF, vR; uniform float uPx, uLo; out vec4 o;
    void main(){ vec3 w = vD/dot(vD, vC); vec2 q = vec2(dot(w, vX), dot(w, vY))/vTa; float r = length(q), px = uPx/vTa*0.5*(1.0 + dot(vD, vD)); if (r > 1.0) discard; float z = sqrt(max(0.0, 1.0 - r*r)); vec3 N = vX*q.x + vY*q.y - vC*z, v = normalize(vD);
      float lod = uLo*smoothstep(0.075, 0.02, px); vec3 c = ball(q, N, v, vSd, px, smoothstep(0.11, 0.022, px), lod); float fg = exp(-pow(vF/5.4, 1.7)); vec3 fc = fogc(vC); c = mix(fc, c, fg); o = vec4(mix(fc*step(3.0, vF), c, smoothstep(1.0, 1.0 - px*1.5, r))*vR, 1.0); }`;
  const VQ = `#version 300 es
    uniform float uZ; out vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2)*2.0 - 1.0; vUv = p*0.5 + 0.5; gl_Position = vec4(p, uZ, 1.0); }`;
  // выбранный шар (когда он растёт вокруг нас) и фон из карты дальних шаров
  const FQ = HEAD + FOG + BALL + `
    in vec2 vUv; uniform sampler2D tW; uniform samplerCube tC; uniform mat3 uI; uniform vec2 uFv; uniform vec3 uA, uX, uY; uniform float uS, uTa, uK, uSd, uPx, uDm, uRv, uWk, uWl, uLo, uSf; out vec4 o;
    void main(){ vec3 v = normalize(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0)); float ct = clamp(dot(v, uA), -1.0, 1.0); vec3 e = v - uA*ct; float l = length(e); e = l > 1e-6 ? e/l : uX; float W = l/(1.0 + ct)/uS, tt = 2.0*W/max(1e-4, 1.0 - W*W), q = tt/uTa;
      if (uDm > 0.5){ if (W >= 1.0 || q > 1.0) discard; vec2 Q = vec2(dot(e, uX), dot(e, uY))*q; float px = uPx*0.5*(1.0 + W*W*uS*uS)/uS/uTa*(1.0 + tt*tt); float z = sqrt(max(0.0, 1.0 - q*q)); vec3 N = uX*Q.x + uY*Q.y - uA*z;
        vec3 w = uWk > 0.0 ? texture(tW, vUv).rgb : vec3(0.0);
        // за спиной у мира — тихая звёздная пыль: рисунок мира туда не доходит
        if (uSf > 0.5 && uWk > 0.5){ float ps = 2.0*atan(max(uK, 1.15)*q/max(1e-3, 1.0 - q*q)), b = smoothstep(1.35, 2.5, ps); if (b > 0.0){ vec3 dw = uA*cos(ps) + e*sin(ps), k = pow(abs(dw), vec3(6.0)); k /= k.x + k.y + k.z; float st = 0.0, nb = 0.0; if (k.x > 0.02){ vec4 t = texture(tD, dw.yz*0.62 + 0.13); st += k.x*t.r; nb += k.x*texture(tD, dw.yz*0.21).g; } if (k.y > 0.02){ st += k.y*texture(tD, dw.zx*0.62 + 0.57).r; nb += k.y*texture(tD, dw.zx*0.21).g; } if (k.z > 0.02){ st += k.z*texture(tD, dw.xy*0.62 + 0.31).r; nb += k.z*texture(tD, dw.xy*0.21).g; }
          float eg = exp(-(1.0 - q)*uK*0.55); w += tint(uSd)*0.55*pow(eg, 1.0)*b + vec3(0.62, 0.80, 1.0)*0.8*exp(-(1.0 - q)*uK*3.2)*b;                 // край входа в решётку: свет собирается в нить
          w += b*(mix(tint(uSd), vec3(0.75, 0.86, 1.0), 0.55)*st*0.85 + tint(uSd)*0.16*nb*nb*nb); } }
        vec3 c = uWk < 1.0 ? ball(Q, N, v, uSd, px, smoothstep(0.11, 0.022, px), uLo) : wall(Q, q, z, N, v, uSd, px, tint(uSd), uLo)*uWl; o = vec4(mix(c, w + (uWk < 1.0 ? wall(Q, q, z, N, v, uSd, px, tint(uSd), uLo)*uWl : c), uWk)*mix(1.0, smoothstep(1.0, 1.0 - px*1.5, q), min(1.0, uWl)), 1.0); return; }
      float th = 2.0*atan(W); vec3 d = uA*cos(th) + e*sin(th); vec4 t = texture(tC, d); float rv = smoothstep(0.35, 1.0, uRv); o = vec4((t.a > 0.5 ? t.rgb : fogc(d))*rv, 1.0); }`;
  // небо у чёрной дыры: тот же точный расчёт, что в «Зависнуть у края» (Обсерватория); вместе с ним — карта Млечного Пути
  const G3 = s => s.replace(/varying/g, "in").replace(/texture2D\(/g, "texture(").replace(/gl_FragColor/g, "oC");
  const HOLE = () => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; out vec4 oC; in vec2 vUv; ${OBFALL.UN} ${G3(OBFALL.HOLE)}
    uniform mat3 uI, uB; uniform vec2 uFv; uniform vec3 uP; uniform float uR, uBt, uEx, uMin;
    void main(){ vec3 n = normalize(uB*(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0))); if (dot(n, uP) < uMin){ oC = vec4(0.0); return; } vec3 c = hole(uP, uR, uBt, n).rgb; oC = vec4(min(c*uEx, vec3(8.0)), 1.0); }`;
  const SKY = () => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; out vec4 oC; in vec2 vUv; ${OBFALL.UN} ${G3(OBFALL.HOLE)}
    uniform mat3 uI, uB; uniform vec2 uFv; uniform vec3 uAx, uX; uniform float uS, uTa, uK, uEx;
    void main(){ vec3 v = normalize(uI*vec3((vUv*2.0 - 1.0)*uFv, -1.0)); float ct = clamp(dot(v, uAx), -1.0, 1.0); vec3 e = v - uAx*ct; float l = length(e); e = l > 1e-6 ? e/l : uX; float W = l/(1.0 + ct)/uS, q = 2.0*W/max(1e-4, 1.0 - W*W)/uTa; float ps = 2.0*atan(max(uK, 1.15)*q/max(1e-3, 1.0 - q*q)); vec3 d = uAx*cos(ps) + e*sin(ps); vec3 c = skyAt(uB*d, 1.0); oC = W >= 1.0 || q >= 1.0 ? vec4(0.0) : vec4(c*uEx, 1.0); }`;
  const MAP = () => `#version 300 es
    precision highp float; precision highp int; out vec4 oC; ${G3(OSKY.MW)}`;
  const PORT = HEAD + `in vec2 vUv; uniform sampler2D tW; uniform mat3 uI; uniform vec2 uFv; uniform vec3 uA, uX, uY; uniform float uTa; out vec4 o; void main(){ vec2 q = vUv*2.0 - 1.0; vec3 b = (uA + (uX*q.x + uY*q.y)*uTa)*uI; o = vec4(texture(tW, b.xy/(-b.z*uFv)*0.5 + 0.5).rgb, 1.0); }`;
  // свечение: шесть уменьшений и сборка обратно — широкое и мягкое, цена как у одной выборки на пиксель
  const DOWN = HEAD + `in vec2 vUv; uniform sampler2D tV; uniform vec2 uP; uniform float uTh; out vec4 o; bool bad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; } vec3 g(vec2 d){ vec3 c = texture(tV, vUv + d*uP).rgb; return min(c, vec3(6.0)); }
    void main(){ vec3 c = g(vec2(0.0))*0.25 + (g(vec2(1.0, 1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, -1.0)))*0.1875; if (uTh > 0.0){ float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uTh*0.4, uTh*2.2, m); } if (bad(c.x + c.y + c.z)) c = vec3(0.0); o = vec4(c, 1.0); }`;
  const UP = HEAD + `in vec2 vUv; uniform sampler2D tV; uniform vec2 uP; uniform float uG; out vec4 o; vec3 g(vec2 d){ return texture(tV, vUv + d*uP).rgb; } void main(){ o = vec4((g(vec2(1.0, 0.0)) + g(vec2(-1.0, 0.0)) + g(vec2(0.0, 1.0)) + g(vec2(0.0, -1.0)) + 0.6*(g(vec2(0.8, 0.8)) + g(vec2(-0.8, 0.8)) + g(vec2(0.8, -0.8)) + g(vec2(-0.8, -0.8))))/6.4*uG, 1.0); }`;
  const FILM = HEAD + `in vec2 vUv; uniform sampler2D tV, tB; uniform vec2 uRs; uniform float uT, uFd, uCa, uBl, uFlash; out vec4 o; float hs(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
    void main(){ vec2 c = vUv - 0.5, d = c*(0.0007 + uCa)*dot(c, c)*4.0; vec3 a = vec3(texture(tV, vUv + d).r, texture(tV, vUv).g, texture(tV, vUv - d).b), b = texture(tB, vUv).rgb; vec3 x = a + b*uBl; x *= 1.0 + uFlash;
      x = 1.0 - exp(-x*1.30); float l = dot(x, vec3(0.30, 0.55, 0.15)); x = mix(vec3(l), x, 1.06); x = mix(x*vec3(0.95, 0.98, 1.04), x*vec3(1.03, 1.0, 0.97), smoothstep(0.25, 0.95, l)); x *= 1.0 - 0.42*smoothstep(0.35, 1.05, length(c*vec2(min(1.25, uRs.x/uRs.y), 1.0))*1.35); x += (hs(gl_FragCoord.xy + fract(uT)*91.0) - 0.5)*0.014; o = vec4(max(x, 0.0)*uFd, 1.0); }`;
  return { VB, FB, VQ, FQ, HOLE, SKY, MAP, PORT, DOWN, UP, FILM };
})();
