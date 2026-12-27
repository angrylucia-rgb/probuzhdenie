/* ---------- v224: «Обсерватория» — общее небо и кисти света ----------
   Настоящее небо: 3 189 звёзд каталога Hipparcos на своих местах, Млечный Путь — модель в галактических координатах (диск, балдж,
   пылевая «Великая трещина», Угольный Мешок, Магеллановы Облака). Млечный Путь считается один раз в карту 3072 × 1536, дальше это
   одна выборка на пиксель. Мелкая звёздная пыль досчитывается на лету и всегда резкая.
   OSKY.lines — светящиеся нити постоянной толщины в пикселях; OSKY.stars — звёзды, чей блеск зависит от расстояния до камеры. */
const OSKY = (() => {
  // экваториальные J2000 → галактические
  const GAL = `const mat3 GAL = mat3(-0.0548755604, 0.4941094279, -0.8676661490, -0.8734370902, -0.4448296300, -0.1980763734, -0.4838350155, 0.7469822445, 0.4559837762);`;
  const HN = `uint h3(uvec3 v){ v = v*uvec3(1664525u, 22695477u, 1103515245u) + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v >> 16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v.x ^ v.y ^ v.z; }
    float hs(vec3 i){ return float(h3(uvec3(ivec3(i) + 4096)) & 0xffffffu)/16777215.0; }`;
  const MW = `varying vec2 vUv; ${GAL} ${HN}
    float vn(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.0 - 15.0) + 10.0);
      return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z)*2.0 - 1.0; }
    float fb(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ s += a*vn(p); p = p*2.03 + 7.1; a *= 0.52; } return s; }
    float rg(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ float n = 1.0 - abs(vn(p)); s += a*n*n; p = p*2.07 + 3.7; a *= 0.5; } return s; }
    vec3 at(float l, float b){ l = radians(l); b = radians(b); return vec3(cos(b)*cos(l), cos(b)*sin(l), sin(b)); }
    float bl(vec3 g, float l, float b, float r){ return exp(-pow(acos(clamp(dot(g, at(l, b)), -1.0, 1.0))/radians(r), 2.0)); }
    void main(){ float ra = vUv.x*6.2831853, de = (vUv.y - 0.5)*3.14159265; vec3 e = vec3(cos(de)*cos(ra), cos(de)*sin(ra), sin(de)), g = GAL*e; float l = atan(g.y, g.x), b = asin(clamp(g.z, -1.0, 1.0)), cl = 0.5 + 0.5*cos(l);
      vec3 w = vec3(fb(g*2.6), fb(g*2.6 + 11.0), fb(g*2.6 + 23.0)); vec3 q = g + w*0.10; float b1 = b + w.x*0.030 + 0.012*sin(l*2.0 + 0.6);
      // диск и балдж
      float h = mix(0.060, 0.125, pow(cl, 3.0)), disk = (0.20 + 0.95*pow(cl, 2.2))*(0.62*exp(-abs(b1)/h) + 0.38*exp(-b1*b1/(h*h*0.35))), bul = exp(-pow(l/0.30, 2.0) - pow(b/0.165, 2.0))*1.25 + exp(-pow(l/0.62, 2.0) - pow(b/0.30, 2.0))*0.35;
      float cloud = 1.0 + 0.95*fb(q*7.0) + 0.45*fb(q*19.0); cloud += 0.9*(bl(g, 27.0, -2.5, 4.0) + bl(g, 2.0, -3.5, 5.0) + 0.8*bl(g, 75.0, 1.0, 9.0) + 0.7*bl(g, 287.0, -0.8, 6.0) + 0.45*bl(g, 135.0, -2.0, 9.0)); float I = max(0.0, disk*max(cloud, 0.10) + bul*(0.82 + 0.35*fb(q*11.0)));
      // пыль: узкий слой с прожилками, Великая трещина от Лебедя к Змееносцу, рукав Тельца
      float gr = smoothstep(-0.70, 0.15, l)*smoothstep(1.45, 0.75, l), bc = 0.018 + 0.050*gr*sin(max(0.0, l)*2.2) + w.y*0.035, th = 0.030 + 0.030*gr + 0.018*cl, r1 = rg(q*vec3(5.0) + w*0.5), r2 = rg(q*17.0 + 5.0), r3 = rg(q*43.0);
      float tau = exp(-pow((b - bc)/th, 2.0))*(0.35 + 3.8*pow(max(0.0, r1 - 0.25), 1.5))*(0.45 + 0.9*r2)*(0.7 + 0.5*r3)*(0.35 + 0.85*pow(cl, 0.7));
      tau += exp(-pow((b - 0.13)/0.12, 2.0))*smoothstep(-0.25, 0.05, l)*smoothstep(0.75, 0.35, l)*4.2*pow(max(0.0, r1 - 0.30), 1.6)*(0.4 + r2) + 2.6*bl(g, 303.0, -0.5, 2.4)*(0.7 + 0.5*r2) + 1.2*bl(g, 170.0, -15.0, 9.0)*pow(r1, 3.0)*2.0;
      vec3 c = mix(vec3(0.66, 0.77, 1.0), vec3(1.0, 0.86, 0.68), clamp(0.18 + 0.75*pow(cl, 3.0) + 0.5*bul, 0.0, 1.0))*I*exp(-tau*vec3(1.40, 1.72, 2.10)) + vec3(0.050, 0.026, 0.016)*min(tau, 2.0)*(disk + bul)*0.5;
      // области ионизованного водорода и соседние галактики
      float hz = 0.35 + 0.9*r2; vec3 ha = vec3(1.0, 0.26, 0.34); c += ha*hz*(0.55*bl(g, 287.5, -0.7, 1.4) + 0.30*bl(g, 85.0, -0.8, 1.7) + 0.34*bl(g, 6.0, -1.2, 0.8) + 0.26*bl(g, 15.1, -0.7, 0.6) + 0.18*bl(g, 160.0, -12.5, 1.6) + 0.20*bl(g, 206.5, -16.5, 1.1) + 0.10*bl(g, 353.0, 0.7, 2.2) + 0.14*bl(g, 78.5, 1.8, 3.2));
      float lm = acos(clamp(dot(g, at(280.5, -32.9)), -1.0, 1.0)); c += vec3(0.86, 0.90, 1.0)*(0.30*exp(-pow(lm/0.045, 2.0)) + 0.14*exp(-lm/0.035))*(0.8 + 0.8*fb(g*26.0)) + ha*0.25*bl(g, 279.5, -31.7, 0.35) + vec3(0.84, 0.90, 1.0)*0.20*bl(g, 302.8, -44.3, 1.5)*(0.8 + 0.8*fb(g*30.0));
      vec3 m = at(121.2, -21.6), d = g - m, ax = normalize(cross(m, vec3(0.35, 0.6, 0.72))), ay = cross(m, ax); vec2 y = vec2(dot(d, ax)/0.0055, dot(d, ay)/0.0190); c += dot(g, m) > 0.9 ? vec3(1.0, 0.90, 0.78)*(0.30*exp(-dot(y, y)) + 0.5*exp(-dot(y, y)*9.0)) : vec3(0.0);
      gl_FragColor = vec4(max(c, 0.0), clamp(I*exp(-tau*1.1), 0.0, 4.0)); }`;
  // звёздная пыль: по клеткам на сфере, плотнее в Млечном Пути; w — «плотность» из карты
  const GRAIN = `${HN}
    vec3 grain(vec3 d, float w, float px){ vec3 c = vec3(0.0); float k = clamp(0.10 + w*0.85, 0.0, 1.0);
      for (int j = 0; j < 3; j++){ if (j == 2 && px > 0.00055) break; float s = j == 0 ? 95.0 : j == 1 ? 210.0 : 520.0; vec3 p = d*s, i = floor(p), f = p - i; uint h = h3(uvec3(ivec3(i) + 4096)); float a = float(h & 1023u)/1023.0; if (a > k*(j == 0 ? 0.55 : 0.70)) continue; vec3 o = vec3(float((h >> 10u) & 127u), float((h >> 17u) & 127u), float((h >> 24u) & 127u))/127.0*0.6 + 0.2; vec3 q = normalize(i + o); float r = length(d - q)/px, m = fract(a*917.3); c += mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.80, 0.58), fract(a*331.7))*exp(-r*r*2.2)*(0.016 + 0.34*m*m*m*m); }
      return c; }`;
  const MAPV = `vec2 eq(vec3 d){ return vec2(fract(atan(d.y, d.x)/6.2831853), asin(clamp(d.z, -1.0, 1.0))/3.14159265 + 0.5); }`;

  // карта Млечного Пути: печётся один раз на рендерер главы
  function bake(R, W){
    const hf = !!R.getContext().getExtension("EXT_color_buffer_float") || !!R.getContext().getExtension("EXT_color_buffer_half_float"), rt = new THREE.WebGLRenderTarget(W, W/2, { depthBuffer:false, stencilBuffer:false, type:hf ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, wrapS:THREE.RepeatWrapping });
    const m = V3D.mat(MW, {}); V3D.pass(R, m, rt); m.dispose(); return rt;
  }
  // поворот «экваториальные → сцена»: взгляд с Земли на точка (ra, de), север вверх
  function frame(ra, de, roll){
    const a = ra*Math.PI/180, d = de*Math.PI/180, c = new THREE.Vector3(Math.cos(d)*Math.cos(a), Math.cos(d)*Math.sin(a), Math.sin(d)), n = new THREE.Vector3(0, 0, 1), u = n.addScaledVector(c, -n.dot(c)).normalize(), r = new THREE.Vector3().crossVectors(c, u);
    if (roll){ const q = new THREE.Quaternion().setFromAxisAngle(c, roll*Math.PI/180); u.applyQuaternion(q); r.applyQuaternion(q); }
    return new THREE.Matrix4().set(r.x, r.y, r.z, 0, u.x, u.y, u.z, 0, -c.x, -c.y, -c.z, 0, 0, 0, 0, 1);
  }
  const dirOf = (ra, de) => { const a = ra*Math.PI/180, d = de*Math.PI/180; return new THREE.Vector3(Math.cos(d)*Math.cos(a), Math.cos(d)*Math.sin(a), Math.sin(d)); };
  // цвет по B−V: температура (Баллестерос) → приближение планковского спектра
  function bv(v){ const T = 4600*(1/(.92*v + 1.7) + 1/(.92*v + .62)), t = Math.min(T, 26000)/100, r = t <= 66 ? 255 : 329.7*Math.pow(t - 60, -.1332), g = t <= 66 ? 99.47*Math.log(t) - 161.12 : 288.12*Math.pow(t - 60, -.0755), b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52*Math.log(t - 10) - 305.04; const q = x => Math.pow(clamp(x, 0, 255)/255, 1.7); return [q(r), q(g), q(b)]; }

  /* небо целиком: сфера с картой и пылью + звёзды каталога */
  function make(R, PX, map){
    const g = new THREE.Group(), u = { tM:{ value:map.texture }, uM:{ value:new THREE.Matrix3() }, uB:{ value:1 }, uPx:{ value:.001 }, uS:{ value:1 } };
    const sph = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:{ ...u, uIP:{ value:new THREE.Matrix4() }, uCW:{ value:new THREE.Matrix4() } }, depthTest:false, depthWrite:false,
      vertexShader:`uniform mat4 uIP, uCW; varying vec3 vD; void main(){ vec4 p = uIP*vec4(position.xy, 1.0, 1.0); vD = mat3(uCW)*(p.xyz/p.w); gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
      fragmentShader:`uniform sampler2D tM; uniform mat3 uM; uniform float uB, uPx, uS; varying vec3 vD; ${MAPV} ${GRAIN} void main(){ vec3 d = normalize(uM*vD); vec4 t = texture2D(tM, eq(d)); gl_FragColor = vec4((t.rgb*0.42 + vec3(0.0016, 0.0020, 0.0042))*uB + grain(d, t.a, uPx)*uS, 1.0); }` }));
    sph.frustumCulled = false; sph.renderOrder = -20; g.add(sph);
    const s = atob(OBS_SKY), n = s.length/6, P = new Float32Array(n*3), C = new Float32Array(n*3), S = new Float32Array(n);
    for (let i = 0; i < n; i++){ const b = k => s.charCodeAt(i*6 + k), v = dirOf((b(0) | b(1) << 8)/65535*360, (b(2) | b(3) << 8)/65535*180 - 90), m = b(4)/32 - 1.5; P.set([v.x, v.y, v.z], i*3); C.set(bv(b(5)/100 - .4), i*3); S[i] = m; }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.BufferAttribute(P, 3)); ge.setAttribute("aC", new THREE.BufferAttribute(C, 3)); ge.setAttribute("aM", new THREE.BufferAttribute(S, 1));
    const pts = new THREE.Points(ge, new THREE.ShaderMaterial({ uniforms:{ uM:{ value:new THREE.Matrix4() }, uPR:PX, uS:u.uS, uT:{ value:0 }, uTw:{ value:0 }, tK:{ value:null }, uKm:{ value:0 } }, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader:`uniform mat4 uM; uniform float uPR, uS, uT, uTw; attribute vec3 aC; attribute float aM; varying vec3 vC; varying vec2 vS; void main(){ vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*(mat3(uM)*position), 1.0); vS = p.xy/p.w*0.5 + 0.5; gl_Position = vec4(p.xy, p.w*0.9999, p.w); float f = pow(10.0, -0.4*(aM - 2.0)), z = 3.0 + 4.2*pow(f, 0.32); gl_PointSize = uPR*z;
        float tw = 1.0 + uTw*0.22*sin(uT*(5.0 + 4.0*fract(aM*37.7)) + aM*91.0 + position.x*70.0); vC = aC*uS*tw*clamp(0.42 + 1.25*pow(f, 0.42), 0.0, 6.0); }`,
      fragmentShader:`varying vec3 vC; varying vec2 vS; uniform sampler2D tK; uniform float uKm; void main(){ float r = length(gl_PointCoord - 0.5)*2.0; if (r > 1.0) discard; float k = uKm > 0.5 ? texture2D(tK, vS).a : 1.0; if (k < 0.01) discard; float a = exp(-r*r*7.0) + 0.10*(1.0 - r); gl_FragColor = vec4(vC*a*k, 1.0); }` })); pts.frustumCulled = false; pts.renderOrder = -19; g.add(pts);
    return { g, mats:[sph.material, pts.material], dome(v){ sph.visible = v; }, mask(t){ pts.material.uniforms.tK.value = t; pts.material.uniforms.uKm.value = t ? 1 : 0; },
      // M — поворот из frame(); h — высота буфера в пикселях
      upd(cam, M, t, h, o){ const q = sph.material.uniforms; q.uIP.value.copy(cam.projectionMatrixInverse); q.uCW.value.copy(cam.matrixWorld); const I = new THREE.Matrix4().copy(M).transpose(); q.uM.value.setFromMatrix4(I); q.uB.value = o.b; q.uS.value = o.s; pts.material.uniforms.uS.value = o.s; q.uPx.value = 1.25*2*Math.tan(cam.fov*Math.PI/360)/h; pts.material.uniforms.uM.value.copy(M); pts.material.uniforms.uT.value = t; pts.material.uniforms.uTw.value = o.tw || 0; } };
  }

  const inst = (g, n, k, L) => L.forEach(nm => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n*4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, a); k[nm] = a; });
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  /* нити: отрезок в пространстве, толщина — в пикселях; у концов нить отступает от звезды и гаснет */
  function lines(cap){
    const g = quad(), k = {}; inst(g, cap, k, ["iA", "iB", "iC", "iD"]); g.instanceCount = 0; let n = 0;
    const m = new THREE.ShaderMaterial({ uniforms:{ uR:{ value:new THREE.Vector2(1, 1) }, uK:{ value:1 } }, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader:`attribute vec4 iA, iB, iC, iD; uniform vec2 uR; varying vec4 vC; varying vec3 vQ; varying vec2 vE; void main(){ vec4 a = viewMatrix*vec4(iA.xyz, 1.0), b = viewMatrix*vec4(iB.xyz, 1.0); float zn = -0.02; vE = vec2(iD.y, iD.z);
        if (a.z > zn && b.z > zn){ gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; } float ta = 0.0, tb = 1.0; if (a.z > zn) ta = (zn - a.z)/(b.z - a.z); if (b.z > zn) tb = (zn - a.z)/(b.z - a.z);
        vec4 p = projectionMatrix*mix(a, b, ta), q = projectionMatrix*mix(a, b, tb); vec2 s = p.xy/p.w*uR, e = q.xy/q.w*uR, d = e - s; float L = length(d); d = L > 0.001 ? d/L : vec2(1.0, 0.0);
        float w = iD.x*3.2 + 1.5, t = position.x; vec2 c = mix(s, e, t) + d*(t*2.0 - 1.0)*w*0.5 + vec2(-d.y, d.x)*position.y*w; vQ = vec3(position.y*w/max(iD.x, 0.35), mix(ta, tb, t), L); vC = vec4(iC.rgb, 1.0)*mix(iA.w, iB.w, mix(ta, tb, t)); vC.a = iD.w; vC.rgb *= iC.a; gl_Position = vec4(c/uR, 0.0, 1.0); }`,
      fragmentShader:`uniform float uK; varying vec4 vC; varying vec3 vQ; varying vec2 vE; void main(){ float t = vQ.y, x = vQ.x, a = exp(-x*x*1.7) + 0.16*exp(-abs(x)*1.1); vec2 pd = min(vE, vec2(vQ.z*0.22)), sf = vec2(min(16.0, 1.0 + vQ.z*0.16)); a *= smoothstep(0.0, sf.x, t*vQ.z - pd.x)*smoothstep(0.0, sf.y, (1.0 - t)*vQ.z - pd.y); if (vC.a < 1.0) a *= smoothstep(vC.a + 0.001, vC.a - 0.02, t); gl_FragColor = vec4(vC.rgb*a*uK, 1.0); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2;
    return { mesh:o, begin(){ n = 0; },
      // a, b — концы; c — цвет, al — яркость; w — толщина; pa, pb — отступы у концов, пикс.; fa, fb — яркость у концов; grow — докуда дорисована
      add(a, b, c, al, w, pa, pb, fa, fb, grow){ if (n >= cap || al < .004) return; k.iA.setXYZW(n, a.x, a.y, a.z, fa == null ? 1 : fa); k.iB.setXYZW(n, b.x, b.y, b.z, fb == null ? 1 : fb); k.iC.setXYZW(n, c[0], c[1], c[2], al); k.iD.setXYZW(n, w, pa || 0, pb || 0, grow == null ? 1 : grow); n++; },
      end(w, h, pr){ m.uniforms.uR.value.set(w*pr/2, h*pr/2); for (const q in k) k[q].needsUpdate = true; g.instanceCount = n; o.visible = n > 0; } };
  }
  /* звёзды фигур: блеск пересчитывается по расстоянию от камеры — сбоку ярче те, что ярче на самом деле */
  function stars(cap){
    const g = quad(), k = {}; inst(g, cap, k, ["iP", "iC"]); g.instanceCount = 0; let n = 0;
    const m = new THREE.ShaderMaterial({ uniforms:{ uR:{ value:new THREE.Vector2(1, 1) }, uH:{ value:1 }, uT:{ value:0 }, uTw:{ value:0 }, uK:{ value:1 } }, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader:`attribute vec4 iP, iC; uniform vec2 uR; uniform float uH, uT, uTw; varying vec3 vC; varying vec2 vQ; varying float vS, vF; void main(){ vec4 v = viewMatrix*vec4(iP.xyz, 1.0); if (v.z > -0.004){ gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; } vec4 p = projectionMatrix*v; float d = max(length(v.xyz), 0.03), f = iP.w/(d*d), b = clamp(pow(f, 0.33), 0.12, 2.6); vS = uH*(0.034 + 0.120*b);
        vF = b; vC = iC.rgb*iC.a*(1.0 + uTw*0.10*sin(uT*(6.0 + 3.0*fract(iP.x*9.7)) + iP.y*40.0)); vQ = vec2(position.x*2.0 - 1.0, position.y); gl_Position = vec4(p.xy/p.w + vQ*vS/uR, 0.0, 1.0); }`,
      fragmentShader:`uniform float uK; varying vec3 vC; varying vec2 vQ; varying float vS, vF; void main(){ float r = length(vQ), px = r*vS; if (r > 1.0) discard; float cr = 1.1 + 2.2*vF, core = exp(-px*px/(cr*cr)), hal = 0.075*vF/(0.10 + pow(r*7.0, 1.7)); vec2 q = abs(vQ), e = abs(vec2(vQ.x + vQ.y, vQ.x - vQ.y))*0.7071; float w = 1.1/vS;
        float sp = exp(-q.y/w*0.9)*exp(-q.x*4.6) + exp(-q.x/w*0.9)*exp(-q.y*4.6) + 0.30*(exp(-e.y/w*0.9)*exp(-e.x*11.0) + exp(-e.x/w*0.9)*exp(-e.y*11.0)); float fd = smoothstep(1.0, 0.55, r); gl_FragColor = vec4((mix(vC, vec3(1.0), 0.34)*core*(1.5 + 2.4*vF) + vC*(hal*1.25 + sp*0.62*min(vF, 1.7))*fd)*uK, 1.0); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4;
    return { mesh:o, begin(){ n = 0; }, add(p, L, c, a){ if (n >= cap) return; k.iP.setXYZW(n, p.x, p.y, p.z, L); k.iC.setXYZW(n, c[0], c[1], c[2], a == null ? 1 : a); n++; },
      end(w, h, pr, t, tw){ const u = m.uniforms; u.uR.value.set(w*pr/2, h*pr/2); u.uH.value = h*pr/2; u.uT.value = t; u.uTw.value = tw; for (const q in k) k[q].needsUpdate = true; g.instanceCount = n; o.visible = n > 0; } };
  }
  return { bake, make, frame, dirOf, bv, lines, stars, GRAIN, MAPV, HN, MW };
})();
