/* ---------- v205: объёмные туманности ----------
   Облако — не россыпь точек, а объём: в трёхмерной текстуре лежат пыль и газ, во второй — свет, дошедший до каждой
   ячейки от звёзд сквозь пыль (поэтому края светятся, а за столпами — тень). Луч из камеры идёт сквозь объём и копит
   свечение и поглощение; камера может войти внутрь. Всё считается на видеокарте при открытии сцены.
   Поле (rgba): r — пыль, g — газ, b — волокна или синхротронное сияние, a — оттенок.
   Формы: ori — чаша ионизованного газа на краю молекулярного облака, «тёмная бухта» и «бар»; crab — сетка волокон
   вокруг сияния; m16 — столпы, освещённые сверху. Это модель по снимкам, а не измеренный объём ◐.
   NEB.make(renderer, kind, { half }) → { g, render(cam), bake(e), stars(list), set u, free() } или null, если нет WebGL2. */
const NEB = (() => {
  const VS2 = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const HEAD = `precision highp sampler3D; uniform sampler3D uNz; uniform vec3 uH; uniform float uEr;
    vec4 nz(vec3 p){ return texture(uNz, p)*2.0 - 1.0; }
    float sat(float x){ return clamp(x, 0.0, 1.0); }
    float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 d = b - a; float t = clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0); return length(p - a - d*t) - mix(ra, rb, t); }
    float smn(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0 - h); }`;
  // бесшовный шум: четыре независимых поля, по три октавы
  const NOISE = `uniform float uZ; varying vec2 vUv;
    uint h3(uvec3 v){ v = v*uvec3(1664525u, 22695477u, 1103515245u) + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v.x ^ v.y ^ v.z; }
    float gr(vec3 i, vec3 f, float per, float s){ vec3 c = mod(i, per); uint h = h3(uvec3(c + vec3(s*31.0 + 1.0, s*57.0 + 3.0, s*11.0 + 5.0)));
      vec3 g = vec3(float(h & 1023u), float((h >> 10u) & 1023u), float((h >> 20u) & 1023u))/511.5 - 1.0; return dot(normalize(g + 1.0e-4), f); }
    float pn(vec3 p, float per, float s){ vec3 i = floor(p), f = p - i, u = f*f*f*(f*(f*6.0 - 15.0) + 10.0);
      #define G(a, b, c) gr(i + vec3(a, b, c), f - vec3(a, b, c), per, s)
      return mix(mix(mix(G(0.0,0.0,0.0), G(1.0,0.0,0.0), u.x), mix(G(0.0,1.0,0.0), G(1.0,1.0,0.0), u.x), u.y), mix(mix(G(0.0,0.0,1.0), G(1.0,0.0,1.0), u.x), mix(G(0.0,1.0,1.0), G(1.0,1.0,1.0), u.x), u.y), u.z); }
    float fb(vec3 p, float s){ return pn(p*4.0, 4.0, s) + 0.5*pn(p*8.0, 8.0, s + 7.0) + 0.25*pn(p*16.0, 16.0, s + 13.0); }
    void main(){ vec3 p = vec3(vUv, uZ); gl_FragColor = clamp(vec4(fb(p, 1.0), fb(p, 2.0), fb(p, 3.0), fb(p, 4.0))*0.62 + 0.5, 0.0, 1.0); }`;
  // K: half — половина размеров ящика; field(P) — поле; sun — точка-источник или направление; sig — поглощение на пути света
  const K = {
    ori:{ half:[9.5, 7.6, 6], src:`vec3 dl = vec3(0.05, 0.05, 0.15) - P; float far = length(dl);`, sig:"1.7",
      field:`vec4 field(vec3 P){
        vec3 w = nz(P*0.045 + 0.31).xyz; vec3 Q = P + w*2.2; vec4 m = nz(Q*0.10), h = nz(Q*0.25 + 0.5), f = nz(Q*0.6 + 0.2);
        // стенка молекулярного облака: неровная чаша, раскрытая к зрителю
        float r2 = Q.x*Q.x*0.75 + Q.y*Q.y, zw = -2.5 + 0.080*r2 + m.x*2.0 + h.x*0.9 + f.x*0.3;
        float bar = dot(P.xy, vec2(0.62, -0.78)) + h.y*0.5; zw += 1.7*smoothstep(1.5, 2.1, bar)*smoothstep(4.6, 2.3, bar);
        float d = zw - P.z, rim = 1.0 - smoothstep(5.2, 9.0, length(P.xy*vec2(0.84, 1.08)) + w.x*3.2 + m.w*1.2); rim *= 1.0 - smoothstep(3.6, 5.6, abs(P.z));
        float dust = smoothstep(0.0, 1.5, d + f.z*0.7)*rim;
        // «тёмная бухта»: язык пыли перед облаком, почти до Трапеции
        float bay = cap(Q, vec3(-6.2, 5.6, 1.6), vec3(-1.0, 1.25, 1.25), 1.9, 0.30) + m.y*0.9 + h.y*0.55 + f.y*0.25; dust = max(dust, smoothstep(0.35, -0.7, bay)*0.85*rim);
        // клочья пыли на переднем плане
        dust = max(dust, smoothstep(0.34, 0.62, m.z*0.9 + h.z*0.5 + 0.12)*0.32*smoothstep(-0.5, 1.5, P.z)*rim);
        float lay = smoothstep(0.7, -0.3, d)*exp(min(d, 0.0)*0.62), rg = pow(1.0 - abs(h.w), 4.0)*0.8 + pow(1.0 - abs(f.w), 4.0)*0.4;
        float gas = (lay*(0.42 + 0.75*h.z + 0.55*rg) + 0.16*exp(-dot(P, P)*0.05)*(0.8 + m.z))*rim;
        return vec4(dust, sat(gas), sat(rg), 0.5 + 0.5*m.w); }` },
    crab:{ half:[7.0, 5.4, 5.2], src:null, sig:"0.0",
      field:`vec4 field(vec3 P){
        vec3 q = P/vec3(5.7, 4.1, 4.0); vec4 w = nz(q*0.11 + 0.2); vec3 Q = q + w.xyz*0.30; float r = length(q) + w.w*0.20;
        vec4 m = nz(Q*0.36), h = nz(Q*0.72 + 0.4), f = nz(Q*1.35 + 0.1);
        // волокно — линия, где два шума одновременно проходят через ноль: получается настоящая сеть, а не слой точек
        float t1 = exp(-(m.x*m.x + m.y*m.y)*190.0), t2 = exp(-(h.x*h.x + h.y*h.y)*150.0), t3 = exp(-(f.x*f.x + f.y*f.y)*95.0);
        float sh = smoothstep(0.30, 0.72, r)*(1.0 - smoothstep(0.90, 1.03, r));
        float fil = max(max(t1, t2*0.9), t3*0.62*smoothstep(0.50, 0.82, r))*sh*sat(0.72 + 1.1*f.z), veil = smoothstep(0.72, 0.92, r)*(1.0 - smoothstep(0.92, 1.03, r))*(0.5 + 0.5*h.z)*0.10;
        float syn = (1.0 - smoothstep(0.25, 0.98, r))*(0.62 + 0.55*pow(1.0 - abs(nz(Q*vec3(0.5, 0.9, 0.5)).z), 5.0) + 0.35*h.w);
        return vec4(sat(fil*fil*0.55), sat(fil + veil), sat(syn), sat(0.5 + 1.1*h.w + 0.4*m.z)); }` },
    m16:{ half:[12.5, 9.4, 4.6], src:`vec3 dl = normalize(vec3(0.42, 0.84, 0.30))*12.0; float far = 7.5;`, sig:"2.4",
      field:`float pil(vec3 Q){
          float a = smn(cap(Q, vec3(-4.3, -9.0, -0.4), vec3(-3.3, -2.2, 0.1), 2.0, 1.15), cap(Q, vec3(-3.3, -2.2, 0.1), vec3(-2.15, 3.9, 0.0), 1.15, 0.62), 0.7);
          a = smn(a, cap(Q, vec3(-2.35, 3.5, 0.0), vec3(-1.35, 4.35, 0.2), 0.62, 0.36), 0.5);
          float b = smn(cap(Q, vec3(0.2, -9.0, 0.7), vec3(0.15, -3.4, 0.7), 1.5, 0.75), cap(Q, vec3(0.15, -3.4, 0.7), vec3(1.0, 0.75, 0.8), 0.75, 0.40), 0.6);
          b = smn(b, cap(Q, vec3(0.95, 0.7, 0.8), vec3(1.6, 0.95, 0.9), 0.42, 0.24), 0.4);
          float c = smn(cap(Q, vec3(2.6, -9.0, -0.8), vec3(2.95, -5.0, -0.7), 1.5, 0.70), cap(Q, vec3(2.95, -5.0, -0.7), vec3(3.9, -1.9, -0.6), 0.70, 0.36), 0.6);
          return smn(min(a, min(b, c)), Q.y + 8.1, 1.4); }
        vec4 field(vec3 P){
        vec3 w = nz(P*0.05 + 0.6).xyz; vec3 Q = P + w*vec3(1.3, 0.8, 1.0); vec4 m = nz(Q*vec3(0.15, 0.09, 0.15)), h = nz(Q*vec3(0.34, 0.22, 0.34) + 0.3), f = nz(Q*vec3(0.8, 0.6, 0.8));
        float sd = pil(Q) + m.x*0.85 + h.x*0.45 + f.x*0.20;
        // испарение: сначала вершины и поверхность; плотные капли держатся дольше
        float up = smoothstep(-7.5, 4.5, P.y), gl = smoothstep(0.25, 0.6, h.y + 0.5*m.y); sd += uEr*(0.45 + 2.6*up)*(1.0 - 0.55*gl);
        float dust = smoothstep(0.08, -0.36, sd);
        float flow = smoothstep(1.9, 0.0, sd)*(1.0 - dust)*(0.35 + 0.9*pow(1.0 - abs(nz(vec3(Q.x*0.30 - Q.y*0.15, Q.y*0.05, Q.z*0.3)).x), 4.0));
        float back = smoothstep(0.3, -3.6, P.z)*(0.50 + 0.9*m.w + 0.6*h.w + 0.5*w.y)*(1.0 - smoothstep(9.0, 13.0, length(P.xy*vec2(0.8, 1.0)) + w.x*3.0));
        return vec4(dust, sat(flow), sat(back*0.8), 0.5 + 0.5*m.z); }` }
  };
  const SHADE = {
    // E — свечение ячейки, D — поглощение; L — дошедший свет, S — поле с мелкой деталью
    ori:`vec3 d0 = P - vec3(0.05, 0.05, 0.15); float fl = L*7.0/(dot(d0, d0)*0.50 + 1.0), fe = fl/(1.0 + 0.62*fl), o3 = smoothstep(0.45, 2.6, fl + (S.a - 0.5)*1.6);
      vec3 c = mix(vec3(0.46, 0.05, 0.13), vec3(1.0, 0.25, 0.33), smoothstep(0.05, 0.60, fl)); c = mix(c, vec3(0.20, 0.74, 0.74), o3*0.90); c = mix(c, vec3(0.74, 0.92, 0.86), smoothstep(3.2, 7.0, fl)*0.8);
      vec3 vis = c*S.g*(0.30 + 1.15*S.b)*fe*0.52 + mix(vec3(1.0, 0.42, 0.30), vec3(1.0, 0.74, 0.52), o3)*S.r*(1.0 - S.r)*fe*0.80 + vec3(0.26, 0.40, 1.0)*S.r*(0.045*fe + 0.05*L*smoothstep(3.0, 6.0, length(P))) + vec3(0.022, 0.009, 0.015)*S.r;
      vec3 ir = (mix(vec3(0.95, 0.42, 0.20), vec3(0.45, 0.62, 0.95), o3)*S.g*fe*0.22 + vec3(1.0, 0.36, 0.14)*S.r*(0.05 + 0.30*fe)*0.45);
      vec3 E = mix(vis*1.55, ir*1.3, uIR); float D = (S.r*2.6 + S.g*0.05)*(1.0 - 0.90*uIR);`,
    crab:`float r = length(P/vec3(5.7, 4.1, 4.0)); vec3 fc = mix(vec3(1.0, 0.24, 0.13), vec3(1.0, 0.58, 0.20), smoothstep(0.25, 0.6, S.a)); fc = mix(fc, vec3(0.34, 0.86, 0.58), smoothstep(0.66, 0.92, S.a));
      // вокруг пульсара: тор и расходящиеся волны ветра в плоскости экватора, вдоль оси — струи
      vec3 q = uAx*P*0.72; float rr = length(q.xz), eq = exp(-q.y*q.y*26.0); float wsp = eq*exp(-pow((rr - 0.95)/0.34, 2.0))*(0.75 + 0.45*sin(rr*21.0 - uT*0.9)) + eq*exp(-pow((rr - 0.42)/0.10, 2.0))*1.1;
      float jet = exp(-rr*rr/(0.006 + 0.012*q.y*q.y))*smoothstep(2.1, 0.2, abs(q.y))*(0.7 + 0.3*sin(abs(q.y)*13.0 - uT*2.2));
      vec3 sy = mix(vec3(0.34, 0.50, 1.0), vec3(0.72, 0.84, 1.0), smoothstep(0.7, 0.1, r));
      vec3 E = fc*S.g*(S.g*4.4 + 0.55)*(0.75 + 0.7*smoothstep(1.0, 0.3, r)) + sy*S.b*0.12*(0.45 + 1.1*smoothstep(0.85, 0.05, r)) + vec3(0.62, 0.80, 1.0)*(wsp*0.42 + jet*1.3);
      float D = S.r*2.4;`,
    m16:`float edge = S.r*(1.0 - S.r)*4.0, low = smoothstep(-8.5, -4.0, P.y); vec3 och = mix(vec3(0.78, 0.38, 0.17), vec3(0.98, 0.66, 0.38), S.a);
      vec3 E = och*S.r*L*1.05*(0.35 + 0.65*low) + vec3(1.0, 0.64, 0.42)*edge*L*1.05*(0.25 + 0.75*low) + vec3(0.020, 0.009, 0.010)*S.r + mix(vec3(0.16, 0.60, 0.70), vec3(0.95, 0.66, 0.36), smoothstep(0.55, 0.85, S.a))*S.g*(0.05 + L*0.24)*(0.4 + 0.6*low)
        + mix(vec3(0.04, 0.26, 0.33), vec3(0.60, 0.40, 0.16), smoothstep(0.42, 0.78, S.a + 0.02*P.y))*S.b*0.34;
      float D = S.r*3.6 + S.g*0.03 + S.b*0.05;`
  };
  // мелкая деталь: шум объедает края поля прямо на пути луча — объём кажется в несколько раз подробнее текстуры
  const DET = { ori:"vec3(0.62, 0.55, 0.45)", crab:"vec3(0.30, 0.46, 0.10)", m16:"vec3(0.46, 0.45, 0.22)" };
  const MARCH = k => `${HEAD} uniform sampler3D uF; uniform sampler3D uL; uniform mat4 uInv; uniform float uSt; uniform float uT; uniform float uIR; uniform float uG; uniform mat3 uAx; uniform float uDf; varying vec2 vUv;
    void main(){ vec4 a = uInv*vec4(vUv*2.0 - 1.0, -1.0, 1.0), b = uInv*vec4(vUv*2.0 - 1.0, 1.0, 1.0); vec3 o = a.xyz/a.w, dir = normalize(b.xyz/b.w - o);
      vec3 iv = 1.0/(abs(dir) + 1.0e-5)*(step(vec3(0.0), dir)*2.0 - 1.0), t0 = (-uH - o)*iv, t1 = (uH - o)*iv, mn = min(t0, t1), mx = max(t0, t1); float ta = max(0.0, max(mn.x, max(mn.y, mn.z))), tb = min(mx.x, min(mx.y, mx.z));
      if (tb <= ta){ gl_FragColor = vec4(0.0); return; }
      float ds = min((tb - ta)/uSt, 2.6*uH.z/uSt), t = ta + ds*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), T = 1.0; vec3 C = vec3(0.0); vec3 kd = ${DET[k]};
      for (int i = 0; i < 160; i++){ if (t >= tb || T < 0.012) break; vec3 P = o + dir*t, u = P/uH*0.5 + 0.5; vec4 S = texture(uF, u); float h = ds;
        if (S.r + S.g + S.b < 0.012){ t += ds*1.7; continue; }
        float near = smoothstep(0.0, 1.5, t); vec4 n1 = texture(uNz, P*uDf + vec3(0.0, uT*0.0022, 0.0)), n2 = S.r + S.g > 0.05 ? texture(uNz, P*uDf*2.7 - vec3(uT*0.003, 0.0, 0.0)) : vec4(0.62); vec3 n = abs(n1.xyz*2.0 - 1.0)*1.15 + abs(n2.xyz*2.0 - 1.0)*0.55;
        if (t < 7.0){ float q = 1.0 - smoothstep(2.0, 7.0, t); n += (abs(texture(uNz, P*uDf*7.3).xyz*2.0 - 1.0)*0.75 + abs(texture(uNz, P.zxy*uDf*16.0).xyz*2.0 - 1.0)*0.35*smoothstep(4.0, 1.0, t))*q; }   // у самой камеры — ещё две октавы
        vec3 cut = kd*n, e3 = min(u, 1.0 - u)*uH*2.0; S.rgb *= smoothstep(0.0, 1.4, min(e3.x, min(e3.y, e3.z))); S.rgb = clamp((S.rgb - cut*(1.0 - S.rgb*0.7))/(1.0 - cut*0.55), 0.0, 1.0);
        float L = texture(uL, u).r; ${SHADE[k]}
        E *= uG*near; float tr = exp(-D*h*near); C += T*E*h*(D*h > 1.0e-3 ? (1.0 - tr)/(D*h) : 1.0); T *= tr; t += h; }
      gl_FragColor = vec4(C, 1.0 - T); }`;
  const LIGHT = k => `${HEAD} uniform sampler3D uF; uniform float uZ; varying vec2 vUv;
    void main(){ ${K[k].src ? `vec3 P = (vec3(vUv, uZ)*2.0 - 1.0)*uH; ${K[k].src} float s = 0.0, st = far/26.0; vec3 dn = normalize(dl); for (int i = 0; i < 26; i++){ vec3 q = P + dn*st*(float(i) + 0.6), u = q/uH*0.5 + 0.5; if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) break; s += texture(uF, u).r; }
      gl_FragColor = vec4(exp(-s*st*${K[k].sig}), 0.0, 0.0, 1.0);` : "gl_FragColor = vec4(1.0);"} }`;
  // звёзды внутри облака: их гасит пыль на пути к камере (считаем в вершинном шейдере), у ярких — крест, как на снимках «Хаббла»
  const ST_V = `${HEAD} uniform sampler3D uF; uniform float uPR; uniform float uIR; uniform float uA; attribute vec3 aC; attribute vec2 aS; varying vec3 vC; varying float vB;
    void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*mv; vec3 cm = (inverse(modelViewMatrix)*vec4(0.0, 0.0, 0.0, 1.0)).xyz, d = cm - position; float len = length(d), ln = min(len, 14.0), s = 0.0; d /= len;
      for (int i = 0; i < 24; i++){ vec3 u = (position + d*ln*(float(i) + 0.5)/24.0)/uH*0.5 + 0.5; if (any(lessThan(u, vec3(0.0))) || any(greaterThan(u, vec3(1.0)))) break; s += texture(uF, u).r; }
      float T = exp(-s*ln/24.0*3.6*(1.0 - 0.90*uIR)); vC = aC*uA*T*mix(1.0, mix(0.0, 1.0, uIR), aS.y)*smoothstep(0.25, 1.2, -mv.z); vB = step(6.0, aS.x);
      gl_PointSize = max(1.0, uPR*aS.x*clamp(16.0/max(1.0, -mv.z), 0.5, 3.0)); if (max(vC.r, max(vC.g, vC.b)) < 0.004) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); }`;
  const ST_F = `varying vec3 vC; varying float vB; void main(){ vec2 p = gl_PointCoord*2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
      float a = mix(pow(1.0 - r, 2.4)*1.3, exp(-r*r*190.0)*3.2 + exp(-r*9.0)*0.42 + (exp(-abs(p.x)*90.0)*exp(-abs(p.y)*5.0) + exp(-abs(p.y)*90.0)*exp(-abs(p.x)*5.0))*0.55, vB)*smoothstep(1.0, 0.75, r); gl_FragColor = vec4(vC*a, 1.0); }`;

  const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vol = (R, nx, nz_, rep) => { const rt = new THREE.WebGLRenderTarget(nx, nx, { depthBuffer:false, stencilBuffer:false }); rt.depth = nz_;
    const t = new THREE.DataTexture3D(null, nx, nx, nz_); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = false; rt.setTexture(t); return rt; };

  function make(R, kind, o){
    o = o || {}; if (!R.capabilities.isWebGL2 || !THREE.DataTexture3D || !K[kind]) return null;
    const lite = !!o.lite, k = K[kind], H = new THREE.Vector3(...k.half), NX = lite ? 88 : kind === "ori" ? 128 : 160, NZ = lite ? 64 : 96, own = [];
    const scn = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneBufferGeometry(2, 2)); quad.frustumCulled = false; scn.add(quad); own.push(quad.geometry);
    const mat = (f, u) => { const m = new THREE.ShaderMaterial({ uniforms:u, vertexShader:VS2, fragmentShader:f, depthTest:false, depthWrite:false }); own.push(m); return m; };
    const pass = (m, rt, l) => { const p = R.getRenderTarget(), ac = R.autoClear; quad.material = m; R.autoClear = false; R.setRenderTarget(rt, l); R.render(scn, cam2); R.setRenderTarget(p); R.autoClear = ac; };
    const vN = vol(R, 64, 64, true), vF = vol(R, NX, NZ), vL = vol(R, NX, NZ); own.push(vN, vF, vL);
    const uNz = { value:vN.texture }, uH = { value:H }, uEr = { value:0 }, uF = { value:vF.texture }, uL = { value:vL.texture }, uIR = { value:0 };
    const mN = mat(NOISE, { uZ:{ value:0 } }), mF = mat(`${HEAD} uniform float uZ; varying vec2 vUv; ${k.field} void main(){ gl_FragColor = field((vec3(vUv, uZ)*2.0 - 1.0)*uH); }`, { uNz, uH, uEr, uZ:{ value:0 } }), mL = mat(LIGHT(kind), { uNz, uH, uEr, uF, uZ:{ value:0 } });
    let baked = -9;
    const bake = e => { uEr.value = e; baked = e; for (const [m, rt] of [[mF, vF], [mL, vL]]) for (let i = 0; i < NZ; i++){ m.uniforms.uZ.value = (i + .5)/NZ; pass(m, rt, i); } };
    for (let i = 0; i < 64; i++){ mN.uniforms.uZ.value = (i + .5)/64; pass(mN, vN, i); }
    bake(0);
    const ax = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.85, 0, -.72)), uAx = { value:new THREE.Matrix3().setFromMatrix4(ax).transpose() };
    const u = { uNz, uH, uEr, uF, uL, uIR, uAx, uInv:{ value:new THREE.Matrix4() }, uSt:{ value:80 }, uT:{ value:0 }, uG:{ value:1 }, uDf:{ value: kind === "crab" ? .55 : kind === "ori" ? .40 : .50 } }, mM = mat(MARCH(kind), u);
    const rt = new THREE.WebGLRenderTarget(8, 8, { depthBuffer:false, stencilBuffer:false, type: o.hdr === false ? THREE.UnsignedByteType : THREE.HalfFloatType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter }); own.push(rt);
    // показ: объём считается в уменьшенном буфере, здесь — мягкое увеличение, которое заодно убирает зерно
    const show = new THREE.ShaderMaterial({ uniforms:{ tV:{ value:rt.texture }, uP:{ value:new THREE.Vector2() }, uA:{ value:1 } }, transparent:true, premultipliedAlpha:true, depthTest:false, depthWrite:false,
      vertexShader:`varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader:`uniform sampler2D tV; uniform vec2 uP; uniform float uA; varying vec2 vUv; void main(){ vec4 c = texture2D(tV, vUv)*0.25; vec2 a = uP*1.1; c += (texture2D(tV, vUv + a) + texture2D(tV, vUv - a) + texture2D(tV, vUv + vec2(a.x, -a.y)) + texture2D(tV, vUv + vec2(-a.x, a.y)))*0.125; a = uP*1.6; c += (texture2D(tV, vUv + vec2(a.x, 0.0)) + texture2D(tV, vUv - vec2(a.x, 0.0)) + texture2D(tV, vUv + vec2(0.0, a.y)) + texture2D(tV, vUv - vec2(0.0, a.y)))*0.0625; gl_FragColor = c*uA; }` });
    const g = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneBufferGeometry(2, 2), show); pl.frustumCulled = false; pl.renderOrder = 1; g.add(pl);
    const M = new THREE.Matrix4(), CP = new THREE.Vector3();
    return { g, u, H, kind,
      // f — доля разрешения буфера кадра, st — число шагов луча
      render(cam, t, w, h, f, st){ f = Math.min(f, Math.sqrt(5.6e5/(w*h)));   // облако мягкое: больше полумегапикселя ему не нужно и на большом экране
        const a = Math.max(8, Math.round(w*f)), b = Math.max(8, Math.round(h*f)); if (rt.width !== a || rt.height !== b) rt.setSize(a, b);
        g.updateWorldMatrix(true, false); cam.updateMatrixWorld(); u.uInv.value.copy(M.copy(g.matrixWorld).invert()).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse); u.uSt.value = st; u.uT.value = t; { const d = CP.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(M).length(), q = clamp((d - 2)/10, 0, 1); u.uG.value = .80 + .20*q*q*(3 - 2*q); }   // вблизи свет заполняет кадр — прикрываем диафрагму
        show.uniforms.uP.value.set(1/a, 1/b); pass(mM, rt, 0); },
      erode(e){ if (Math.abs(e - baked) > .006 || e !== baked && (e === 0 || e === 1)){ bake(e); return true; } return false; },
      // list: [x, y, z, r, g, b, размер, только инфракрасное 0/1]
      stars(list, uPR){ const n = list.length, P = new Float32Array(n*3), C = new Float32Array(n*3), S = new Float32Array(n*2); list.forEach((s, i) => { P.set(s.slice(0, 3), i*3); C.set(s.slice(3, 6), i*3); S.set([s[6], s[7] || 0], i*2); });
        const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.BufferAttribute(P, 3)); ge.setAttribute("aC", new THREE.BufferAttribute(C, 3)); ge.setAttribute("aS", new THREE.BufferAttribute(S, 2));
        const m = new THREE.ShaderMaterial({ uniforms:{ uNz, uH, uEr, uF, uIR, uPR, uA:{ value:1 } }, vertexShader:ST_V, fragmentShader:ST_F, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending });
        const p = new THREE.Points(ge, m); p.frustumCulled = false; p.renderOrder = 2; g.add(p); return p; },
      show(a){ show.uniforms.uA.value = a; g.children.forEach(c => { if (c.isPoints) c.material.uniforms.uA.value = a; }); },
      free(){ own.forEach(x => x.dispose()); } };
  }
  /* ---------- звёзды облаков и то, что с облаком можно сделать ---------- */
  const gs = () => Math.sqrt(-2*Math.log(1 - Math.random()))*Math.cos(TAU*Math.random());
  const col3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const VOL = {
    ori(N, PX){
      const L = [], c = (h, k) => col3(h).map(v => v*k);
      [[-.20, .10, .15], [.17, .17, .1], [.06, -.16, .2], [-.07, -.03, .15]].forEach(([x, y, z], i) => L.push([x, y, z, ...c(0xdfeaff, i === 2 ? 1.5 : 1), i === 2 ? 110 : 74, 0]));
      L.push([1.9, -1.75, .9, ...c(0xe6eeff, 1), 50, 0], [2.35, -1.9, .8, ...c(0xe6eeff, .8), 34, 0], [-3.4, 3.0, .4, ...c(0xcfe0ff, .8), 30, 0]);
      for (let i = 0; i < 240; i++) L.push([gs()*4.2, gs()*3.2, .2 + gs()*1.8, ...c(Math.random() < .5 ? 0xdfe8ff : 0xffe2c4, .35 + .6*Math.pow(Math.random(), 3)), 2.4 + Math.pow(Math.random(), 4)*6, 0]);
      for (let i = 0; i < 900; i++) L.push([gs()*2.3, gs()*1.9, -.9 + gs()*1.5, ...c(Math.random() < .6 ? 0xffc48a : 0xffe8d0, .4 + .8*Math.pow(Math.random(), 2)), 2.6 + Math.pow(Math.random(), 5)*22, 1]);
      N.stars(L, PX); let k = 0;
      return (t, dt, v, b) => { k += ((b ? 1 : 0) - k)*Math.min(1, dt*1.6); N.u.uIR.value = k; };
    },
    crab(N, PX){
      const L = [[0, 0, 0, 1, 1.05, 1.2, 60, 0], [.55, .42, .3, .9, .85, .8, 12, 0]];
      for (let i = 0; i < 90; i++) L.push([gs()*4.5, gs()*3.6, gs()*3, ...col3(Math.random() < .5 ? 0xdfe8ff : 0xffdcb8).map(v => v*(.3 + .5*Math.random())), 2.2 + Math.pow(Math.random(), 4)*5, 0]);
      const st = N.stars(L, PX), C = st.geometry.attributes.aC;
      return t => { const f = Math.max(0, Math.cos(t*TAU*.5))**8; C.setXYZ(0, .8 + 1.2*f, .85 + 1.2*f, 1 + 1.2*f); C.needsUpdate = true; };
    },
    m16(N, PX){
      const L = [];
      [[5.4, 6.4, -2.4, 60], [3.1, 7.3, -2, 46], [6.6, 4.6, -3, 34], [-4.6, 6.9, -2.6, 40], [.9, 5.9, -3.2, 28]].forEach(([x, y, z, s]) => L.push([x, y, z, .85, .95, 1.15, s, 0]));
      for (let i = 0; i < 170; i++) L.push([(Math.random() - .5)*25, -8 + Math.random()*17, -3.4 + Math.random()*2.6, ...col3(Math.random() < .45 ? 0xffc89a : 0xe2ecff).map(v => v*(.35 + .6*Math.random())), 2.4 + Math.pow(Math.random(), 4)*7, 0]);
      // зародыши звёзд внутри столпов: пыль прячет их, пока не испарится
      [[-1.75, 4.0, .1], [-2.35, 3.0, 0], [-2.75, 1.3, .1], [-3.1, -.8, .2], [-3.5, -3.0, .1], [1.25, .82, .85], [.75, -.4, .8], [.3, -2.6, .7], [3.75, -2.3, -.6], [3.2, -4.1, -.7], [.1, -5.2, .7]].forEach(([x, y, z], i) => L.push([x, y, z - .3, 1.5, .52 + .1*(i % 3), .26, 30 + 9*(i % 3), 0]));
      N.stars(L, PX); let n = 0;
      return (t, dt, v) => { if (n++ % 3 === 0) N.erode(v*.98); };      // свет пересчитывается вместе с формой
    }
  };
  // готовая сцена для главы: upd — каждый кадр, draw — перед отрисовкой кадра. Чем ниже ступень «проявителя», тем меньше буфер и шагов луча
  function scene(R, id, PX, o){
    const N = VOL[id] && make(R, id, { lite: mobile || KADR.forced === 6, ...o }); if (!N) return null; const f = VOL[id](N, PX);
    return { g:N.g, vol:true, upd:f, free:N.free, show:N.show,
      draw(cam, w, h, l){ const q = l < 2 ? [.62, 88] : l < 4 ? [.6, 64] : [.62, 44]; N.render(cam, performance.now()/1000 % 4000, w, h, q[0], q[1]); } };
  }
  return { make, scene, ok: R => !!(R.capabilities.isWebGL2 && THREE.DataTexture3D) };
})();
