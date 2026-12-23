/* ---------- v202: спящий с глубиной ----------
   Та же техника, что у «Тела» (119-relief.js): иллюстрация Люсии на сетке, сдвинутой по карте глубины, под новым светом.
   Карты готовит src/tools/sleep/build.py; v203: глубина — от нейросети (src/tools/relief/README.md), сдвиг идёт вдоль луча из камеры, поэтому в покое кадр совпадает с картинкой. Светом служит сам сон: цвет ключа (uKey) приходит от того, что происходит над спящим.
   uLt — насколько плоть стала светом: 0 — обычное тело, 1 — фигура из света (глубокий сон, турия).
   Под телом — его отражение: спящий лежит на краю тёмной воды. */
const SLP = (() => { const T = {}; let st = 0, left = 3, at = 0;
  const load = (k, src, lum) => { const im = new Image(); im.decoding = "async"; im.onload = () => { const t = new THREE.Texture(im); if (lum) t.format = THREE.LuminanceFormat; t.minFilter = k === "z" ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = k !== "z"; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = k === "z" ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; T[k] = t; try { renderer.initTexture(t); } catch(e){} if (!--left){ st = 2; at = performance.now(); } }; im.onerror = () => { st = -1; }; im.src = src; };
  return { T, want(){ if (st) return; st = 1; load("tex", "maps/sleep-body.webp"); load("n", "maps/sleep-n.webp", 1); load("z", "maps/sleep-z.webp", 1); }, get on(){ return st === 2; }, get k(){ return st === 2 ? smooth(0, 1, (performance.now() - at)/1100) : 0; } }; })();
function makeSleeper(SK){
  const grp = new THREE.Group(), w = SLEEPER.W*SK, h = SLEEPER.H*SK, YB = (SLEEPER.H/2 - 325)*SK, X = x => (x - SLEEPER.W/2)*SK, Y = y => (SLEEPER.H/2 - y)*SK;
  const sh = { uKey:{ value:new THREE.Color(.6, .6, 1) }, uLt:{ value:0 }, uBt:{ value:0 }, uGold:{ value:0 }, uT:U.time, uSK:{ value:SK }, uYb:{ value:YB }, uCb:{ value:new THREE.Vector3(0, 0, 9) }, uM0:{ value:new THREE.Matrix3() } };
  const gx = mobile ? 256 : 512, gy = mobile ? 76 : 152, geo = rlCut(new THREE.PlaneGeometry(w, h, gx, gy), SLEEPER.cells, gx, gy);
  const mk = mir => new THREE.ShaderMaterial({ transparent:true, depthTest:mir !== 1, depthWrite:mir !== 1, side:THREE.DoubleSide, extensions:{ derivatives:true }, defines:mir === 1 ? { MIR:1 } : mir === 2 ? { MINI:1 } : {},
    uniforms:{ uTex:{ value:null }, uN:{ value:null }, uZ:{ value:null }, uOp:{ value:0 }, uRv:{ value:1 }, uIn:{ value:1 }, uOut:{ value:0 }, uRk:{ value:1 }, uRay:U.ray, uLk:U.lampK, uLc:RLU.uLc, uAsp:RLU.uAsp, ...sh, ...(mir === 2 ? { uLt:{ value:1 }, uKey:{ value:new THREE.Color(1.15, .92, .60) }, uGold:{ value:0 } } : {}) },
    vertexShader:`uniform sampler2D uZ; uniform float uBt, uSK, uYb; uniform vec3 uCb; varying vec2 vUv; varying vec3 vVp; varying vec4 vCp; varying float vDp;
      void main(){ vUv = uv; float z = texture2D(uZ, clamp(uv, 0.003, 0.997)).r*240.0 - 95.0; vDp = z;
        vec2 a = (uv - vec2(0.40, 0.47))/vec2(0.085, 0.20), b = (uv - vec2(0.53, 0.38))/vec2(0.075, 0.18); float br = uBt*(7.0*exp(-dot(a, a)) + 6.0*exp(-dot(b, b)));      // вдох: грудь и живот
        vec3 p = position; p += (uCb - position)*((z + br)*uSK/max(uCb.z, 1.0)); p.y += br*uSK*0.45*smoothstep(0.25, 0.75, uv.y);
        #ifdef MIR
        p.y = 2.0*uYb - p.y; p.y = uYb + (p.y - uYb)*0.62;
        #endif
        vec4 v = modelViewMatrix*vec4(p, 1.0); vVp = v.xyz; vCp = projectionMatrix*v; gl_Position = vCp; }`,
    fragmentShader:RL_F + `uniform sampler2D uTex; uniform vec3 uKey; uniform float uLt, uOp, uRv, uT, uGold, uLk;
      float dust(vec2 p, float s, float th){ vec2 q = p*s, i = floor(q), f = fract(q) - 0.5 - (vec2(h21(i + 3.1), h21(i + 8.7)) - 0.5)*0.6; float h = h21(i); return step(th, h)*smoothstep(0.17, 0.02, length(f))*(0.45 + 0.55*sin(uT*(0.4 + h) + h*40.0)); }
      void main(){ vec2 u = vUv;
        #ifdef MIR
        float dp = clamp((u.y - 0.075)/0.93, 0.0, 1.0); u.x += (sin(u.y*70.0 - uT*0.9)*0.0022 + sin(u.y*31.0 + uT*0.5 + u.x*9.0)*0.0030)*smoothstep(0.0, 0.3, dp);
        #endif
        vec4 t = texture2D(uTex, u); float al = t.a;
        // проявление: свет собирается в плоть неровной волной
        float rn0 = vn2(vUv*vec2(14.0, 5.0))*0.5 + vn2(vUv*vec2(47.0, 17.0))*0.2 + abs(vUv.x - 0.42)*0.45, xo = uRv*1.25 - 0.12 - rn0; al *= smoothstep(-0.16, 0.10, xo); if (al < 0.012) discard;
        vec3 nl = nrm(u), N = normalMatrix*nl;
        #ifdef MIR
        N.y = -N.y;
        #endif
        N = normalize(N); vec3 V = normalize(-vVp); float nv = max(dot(N, V), 0.0), f = 1.0 - nv, lm = dot(t.rgb, vec3(0.3, 0.59, 0.11)), sk = clamp((t.r - t.b - 0.10)*6.0, 0.0, 1.0);
        // ночная раскраска: ткань — лунное серебро, кожа остаётся тёплой
        vec3 a = mix(lm*vec3(0.80, 0.86, 1.02), mix(t.rgb, vec3(lm), 0.38)*vec3(1.02, 0.95, 0.93), sk); a = mix(a*a, a, 0.35)*1.05; vec3 ky = mix(uKey, vec3(dot(uKey, vec3(0.333))), mix(0.66, 0.74, sk));
        float up = dot(N, normalize(vec3(-0.12, 0.84, 0.50))), d = clamp(dot(N, normalize(vec3(-0.10, 0.66, 0.74)))*0.72 + 0.28, 0.0, 1.0); d = d*d*d*(1.30 - 0.30*d) + 0.03;      // сон светит сверху и чуть спереди: лицо не уходит в тень
        vec3 c = a*(vec3(0.060, 0.068, 0.110) + vec3(0.060, 0.066, 0.100)*N.z*N.z + ky*d*1.34);
        c += a*sk*vec3(0.075, 0.066, 0.070);
        c += uKey*(pow(f, 2.8)*max(up + 0.25, 0.0)*0.55 + pow(max(dot(N, normalize(normalize(vec3(-0.12, 0.84, 0.50)) + V)), 0.0), 22.0)*0.10) + vec3(0.16, 0.24, 0.62)*pow(f, 2.2)*max(0.15 - up, 0.0)*0.55;
        // фигура из света: тонкий край, пылинки на двух глубинах
        vec2 px = vVp.xy*0.012; float asp = 3.41, st = dust(vec2(vUv.x*asp, vUv.y) - px + vec2(0.0, uT*0.003), 34.0, 0.62) + 0.7*dust(vec2(vUv.x*asp, vUv.y) - px*2.0 + vec2(0.0, uT*0.005), 52.0, 0.66), ed = 1.0 - smoothstep(0.0, 1.0, (texture2D(uTex, u, 3.0).a - 0.5)*2.0);
        vec3 g = vec3(0.028, 0.042, 0.095) + mix(vec3(0.50, 0.68, 1.0), uKey*1.1, 0.45)*(pow(f, 1.7)*0.60 + pow(max(up, 0.0), 2.0)*0.20 + ed*0.50 + lm*lm*0.12) + vec3(1.0, 0.95, 0.86)*st*(0.26 + 0.4*f);
        #ifdef MINI
        g = g*1.25 + vec3(0.55, 0.36, 0.14)*(lm*lm*0.45 + ed*0.5 + f*0.25);
        #endif
        c = mix(c, g, uLt);
        // луч осознанности ложится на голову и плечо
        vec2 hd = (vUv - vec2(0.155, 0.78))*vec2(3.41, 1.0); c += (a*1.05 + 0.015)*vec3(1.0, 0.74, 0.38)*uGold*(exp(-dot(hd, hd)*3.2)*clamp(up + 0.35, 0.0, 1.0)*0.62 + pow(f, 2.5)*max(up, 0.0)*0.25);
        c += vec3(0.80, 0.78, 1.0)*exp(-xo*xo*90.0)*step(uRv, 0.995)*0.45;
        #ifdef MIR
        al *= 0.30*pow(1.0 - dp, 2.2)*(0.75 + 0.25*sin(u.y*120.0 - uT*0.9 + sin(u.x*22.0)*1.5)); c *= vec3(0.70, 0.82, 1.10);
        #elif !defined(MINI)
        c += lamp(a, N, uLk*0.85, 26.0, 0.08);
        #endif
        gl_FragColor = vec4(c, al*uOp); }` });
  const mats = [mk(1), mk(0), mk(2)], [mir, body, mini] = mats.map((m, i) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.userData.self = true; o.renderOrder = [3, 5, 4][i]; return o; });
  grp.add(mir, body);
  const add = { transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, extensions:{ derivatives:true } };
  // ---- центры-лотосы: одна сетка из семи листов ----
  const uCh = { value:new Float32Array(7) }, CH = SLEEPER.ch.map(([x, y, z]) => new THREE.Vector3(X(x), Y(y), z*SK + .05));
  { const g = new THREE.BufferGeometry(), P = [], Q2 = [], C = [], N = [], I = []; CH.forEach((c, k) => { const R = k === 6 ? .46 : k === 5 ? .27 : .36; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { P.push(c.x + x*R, c.y + y*R, c.z); Q2.push(x, y); C.push(...LOT_C[k]); N.push(LOT_N[k], k); }); I.push(k*4, k*4 + 1, k*4 + 2, k*4, k*4 + 2, k*4 + 3); });
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(Q2, 2)); g.setAttribute("aC", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aN", new THREE.Float32BufferAttribute(N, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ ...add, uniforms:{ uCh, uCb:sh.uCb, uT:U.time, uA:{ value:0 } }, vertexShader:`attribute vec2 aQ, aN; attribute vec3 aC; uniform float uCh[7]; uniform vec3 uCb; varying vec2 q, vN; varying vec3 vC; varying float vK; void main(){ q = aQ; vN = aN; vC = aC; int i = int(aN.y + 0.5); vK = 0.0; for (int j = 0; j < 7; j++) if (j == i) vK = uCh[j]; vec3 p = vec3(position.xy, 0.0); p += (uCb - p)*(position.z/max(uCb.z, 1.0)); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0); }`,
      fragmentShader:`uniform float uT, uA; varying vec2 q, vN; varying vec3 vC; varying float vK; void main(){ float r = length(q), an = atan(q.y, q.x) + uT*0.05*(mod(vN.y, 2.0)*2.0 - 1.0), w = fwidth(r)*1.1; float R = 0.30 + 0.17*pow(abs(cos(an*vN.x*0.5)), 0.7), R2 = 0.18 + 0.10*pow(abs(sin(an*vN.x*0.5)), 0.7);
        float ln = (1.0 - smoothstep(0.012, 0.012 + w, abs(r - R))) + 0.6*(1.0 - smoothstep(0.008, 0.008 + w, abs(r - R2))), k = vK*(abs(vN.y - 5.0) < 0.5 ? 0.55 : 1.0); float core = exp(-r*r*90.0)*1.3 + exp(-r*r*16.0)*0.32*(0.6 + k), hl = exp(-r*4.2)*0.22*k*(1.0 - smoothstep(0.75, 1.0, r));
        vec3 c = vC*(ln*(0.10 + 0.55*k) + core*(0.35 + 0.75*k) + hl) + vec3(1.0, 0.96, 0.9)*exp(-r*r*240.0)*(0.3 + k)*0.7; gl_FragColor = vec4(c*uA, 1.0); }` });
    const o = new THREE.Mesh(g, m); o.userData.self = true; o.frustumCulled = false; o.renderOrder = 7; grp.add(o); grp.userData.lot = m; }
  // ---- каналы: Сушумна прямая, Ида и Пингала перекрещиваются в центрах; по лицу они едва видны ----
  const cv = new THREE.CatmullRomCurve3(CH), nad = [];
  for (let s = 0; s < 3; s++){ const pt = []; for (let i = 0; i <= 120; i++){ const t = i/120, p = cv.getPoint(t), tg = cv.getTangent(t), o = s === 0 ? 0 : (s === 1 ? 1 : -1)*.066*Math.sin(t*6*Math.PI)*smooth(.86, .62, t); pt.push(new THREE.Vector3(p.x - tg.y*o, p.y + tg.x*o, p.z + (s ? .02 : .04))); }
    const m = new THREE.ShaderMaterial({ ...add, uniforms:{ uA:{ value:0 }, uCb:sh.uCb, uT:U.time, uC:{ value:new THREE.Color(...[[1, .93, .80], [.62, .76, 1], [1, .74, .38]][s]) } }, vertexShader:`uniform vec3 uCb; varying vec2 u; varying float f; void main(){ u = uv; vec3 o = vec3(position.xy, 0.0); o += (uCb - o)*(position.z/max(uCb.z, 1.0)); vec4 p = modelViewMatrix*vec4(o, 1.0); f = abs(dot(normalize(normalMatrix*normal), normalize(-p.xyz))); gl_Position = projectionMatrix*p; }`,
      fragmentShader:`uniform float uA, uT; uniform vec3 uC; varying vec2 u; varying float f; void main(){ float w = pow(max(0.5 + 0.5*cos((u.x*2.0 - uT*0.10)*6.2831), 0.0), 9.0), e = smoothstep(0.0, 0.04, u.x)*smoothstep(1.0, 0.94, u.x)*mix(1.0, 0.16, smoothstep(0.60, 0.72, u.x)); gl_FragColor = vec4(uC*(0.16 + 0.75*w)*f*e*uA, 1.0); }` });
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 160, s ? .0085 : .014, 6), m); o.userData.self = true; o.frustumCulled = false; o.renderOrder = 6; grp.add(o); nad.push(m); }
  const eyes = SLEEPER.eyes.map(([x, y]) => { const s = glow(0xffe2a8, .20, 0); s.position.set(X(x), Y(y), SLEEPER.ch[5][2]*SK + .06); s.renderOrder = 8; s.material.depthTest = false; s.userData.self = true; s.userData.p = s.position.clone(); grp.add(s); return s; });
  const ed = new THREE.Vector3(X(SLEEPER.eyes[1][0]) - X(SLEEPER.eyes[0][0]), Y(SLEEPER.eyes[1][1]) - Y(SLEEPER.eyes[0][1]), 0).normalize();
  return { grp, mini, sh, uCh, X, Y, CH, YB,
    // a — видимость, rv — проявление, eye — сигнал глазами (−1…1), eA — его яркость, mn — отражение в кольце
    set(a, rv, ca, eye, eA, mn){ if (SLP.on && !mats[0].uniforms.uTex.value) for (const m of mats){ m.uniforms.uTex.value = SLP.T.tex; m.uniforms.uN.value = SLP.T.n; m.uniforms.uZ.value = SLP.T.z; }
      const k = SLP.on ? 1 : 0; body.material.uniforms.uOp.value = a*k; body.material.uniforms.uRv.value = rv; mir.material.uniforms.uOp.value = a*k*rv; mir.material.uniforms.uRv.value = 1; mini.material.uniforms.uOp.value = mn*k; body.visible = mir.visible = a*k > .003; mini.visible = mn*k > .003;
      grp.userData.lot.uniforms.uA.value = ca; nad.forEach(m => { m.uniforms.uA.value = ca; }); eyes.forEach(s => { s.material.opacity = eA; s.visible = eA > .01; s.position.copy(s.userData.p).addScaledVector(ed, eye*.055); const k = s.userData.p.z/Math.max(sh.uCb.value.z, 1); s.position.set(s.position.x*(1 - k) + sh.uCb.value.x*k, s.position.y*(1 - k) + sh.uCb.value.y*k, s.userData.p.z); }); } };
}
