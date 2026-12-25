/* ---------- v231: внутри железа — слой «Железо» ----------
   Полёт по сквозному каналу кристалла. Решётка настоящая: гексагональная плотная (hcp, c/a = 1,602 — Татено и др., 2010 ●), как у железа
   при давлении внутреннего ядра. «Отпустить давление» — атомы расходятся, и решётка по пути Бюргерса переходит в кубическую (bcc), как в гвозде.
   Каждый атом — шар, лучом посчитанный в пикселе: отражает соседей и свет канала. Атомы уменьшены ○: на деле их облака соприкасаются. */
const NDIRON = (st, DEC) => {
  const LOW = st.LOW, FAR = LOW ? 12 : 16, T = U.time, scene = new THREE.Scene(), R0 = .235;
  const HC = [1, 1.7320508, 1.602], BC = [1.318, 1.8638, 1.8638];                    // ячейка из четырёх атомов: hcp и bcc в одних осях, в единицах a сжатого железа
  const u = { uT:T, uCell:{ value:new THREE.Vector3(...HC) }, uCh:{ value:new THREE.Vector2(0, 2/3) }, uFr:{ value:0 }, uDr:{ value:0 }, uIz:{ value:0 }, uHt:{ value:1 }, uVb:{ value:1 }, uR:{ value:R0 }, uM:{ value:new THREE.Matrix3() }, uSh:{ value:new THREE.Vector3() }, uSc:{ value:1 }, uPw:{ value:new THREE.Vector2(-99, 0) }, uSo:{ value:0 },
    uNb:{ value:Array.from({ length:28 }, () => new THREE.Vector4()) }, uAx:{ value:new THREE.Vector3(0, 0, -1) }, uUp:{ value:new THREE.Vector3(0, 1, 0) }, uPtr:st.u.uPtr, uRes:st.u.uRes, uFar:{ value:FAR }, uPx:st.pu.uPx };
  // свет канала: белое сердце впереди, сизые сумерки позади и сверху
  const ENV = `uniform vec3 uAx, uUp; uniform float uHt; vec3 env(vec3 d){ float a = dot(d, uAx), y = dot(d, uUp); float f = max(a, 0.0); vec3 hot = mix(vec3(0.62, 0.80, 1.10), vec3(1.30, 0.98, 0.62), uHt);
      vec3 c = hot*(0.030*f*f + 0.20*pow(f, 9.0) + 0.55*pow(f, 40.0) + 4.2*pow(f, 160.0))*(0.40 + 0.60*uHt); c += vec3(0.040, 0.075, 0.17)*smoothstep(-0.1, 1.0, y)*(1.0 - 0.5*f); c += vec3(0.30, 0.46, 0.85)*0.42*exp(-pow((y - 0.55)*7.0, 2.0))*(1.0 - f); c += vec3(0.055, 0.022, 0.010)*uHt*smoothstep(0.2, -0.9, y); return c + 0.006; }`;
  const POS = `uniform vec3 uCell, uSh; uniform vec2 uCh, uPw; uniform mat3 uM; uniform float uT, uFr, uDr, uIz, uVb, uSc; float hh(vec4 p){ return fract(sin(dot(p, vec4(127.1, 311.7, 74.7, 53.3)))*43758.5453); }
      vec3 atom(vec4 L, out float se){ vec3 f = L.w < 0.5 ? vec3(0.0) : L.w < 1.5 ? vec3(0.5, 0.5, 0.0) : L.w < 2.5 ? vec3(0.0, 0.33333 + 0.16667*uFr, 0.5) : vec3(0.5, 0.83333 + 0.16667*uFr, 0.5);
        vec3 q = vec3((L.x + f.x - uCh.x)*uCell.x, (L.y + f.y - uCh.y)*uCell.y, -(L.z + f.z)*uCell.z + uDr); vec4 g = vec4(L.xy, L.z + uIz, L.w); se = hh(g); float s2 = hh(g + 7.0), s3 = hh(g + 19.0);
        q += uVb*vec3(sin(uT*(2.1 + se*1.7) + se*40.0) + 0.5*sin(uT*(3.7 + s2) + s2*50.0), sin(uT*(1.9 + s2*1.9) + s3*40.0) + 0.5*sin(uT*(4.1 + se) + se*33.0), sin(uT*(2.3 + s3*1.5) + s2*37.0))*0.052;
        float d = -q.z - uPw.x; q.z -= uPw.y*exp(-d*d/5.0); return uM*(q*uSc) + uSh; }`;
  // ---- дальний свет ----
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:u, depthTest:false, depthWrite:false, vertexShader:`varying vec3 vD; void main(){ vec4 a = inverse(projectionMatrix)*vec4(position.xy, 1.0, 1.0); vD = transpose(mat3(viewMatrix))*(a.xyz/a.w); gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader:`varying vec3 vD; ${ENV} void main(){ gl_FragColor = vec4(env(normalize(vD))*0.80, 1.0); }` })); bg.frustumCulled = false; bg.renderOrder = 0; scene.add(bg);
  // ---- атомы ----
  const I = []; for (let z = -1; z*HC[2] < FAR + 1; z++) for (let s = 0; s < 4; s++) for (let y = -34; y <= 34; y++) for (let x = -34; x <= 34; x++){ const f = [[0, 0, 0], [.5, .5, 0], [0, 1/3, .5], [.5, 5/6, .5]][s], X = x + f[0], Y = (y + f[1] - 2/3)*HC[1], Z = (z + f[2])*HC[2], r = Math.hypot(X, Y); if (r > 1.28*Math.max(0, Z) + 2.1 || Math.hypot(r, Z) > FAR + 1) continue; I.push([x, y, z, s, Math.hypot(r, Z)]); }
  I.sort((a, b) => a[4] - b[4]); const n = I.length, aL = new Float32Array(n*4); I.forEach((q, i) => { for (let k = 0; k < 4; k++) aL[i*4 + k] = q[k]; });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const LA = new THREE.InstancedBufferAttribute(aL, 4); g.setAttribute("aL", LA); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const at = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms:u, side:THREE.DoubleSide, vertexShader:`attribute vec4 aL; uniform float uR, uFar; varying vec3 vP; varying vec4 vC; varying float vE; flat varying int vS; ${POS}
      void main(){ float se; vec3 c = atom(aL, se), e = c - cameraPosition; float d = length(e), r = uR*uSc; vC = vec4(c, r); vE = se; vS = aL.w > 1.5 ? 1 : 0; vec3 f = e/d, x = normalize(cross(f, vec3(0.03, 1.0, 0.0))), y = cross(x, f); float s = r*d/sqrt(max(1.0e-4, d*d - r*r))*1.01; vP = c + (x*position.x + y*position.y)*s; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); if (d < r*1.25 || d > uFar*1.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader:`varying vec3 vP; varying vec4 vC; varying float vE; flat varying int vS; uniform vec4 uNb[28]; uniform vec2 uPtr, uRes, uPw; uniform float uFar, uFr, uSo; ${ENV}
      void main(){ vec3 ro = cameraPosition, rd = normalize(vP - ro), oc = vC.xyz - ro; float r = vC.w, d2 = dot(oc, oc), b = dot(rd, oc), h = r*r - (d2 - b*b); if (h < 0.0) discard; float t = b - sqrt(h), d = sqrt(d2); vec3 p = ro + rd*t - vC.xyz, n = p/r, v = -rd; float nv = max(0.0, dot(n, v)); vec3 rf = reflect(rd, n);
        // соседи: закрывают свет и отражаются в полированном железе
        float ao = 1.0, hit = 1.0e9; vec3 hn = vec3(0.0); if (d < 10.0*r/0.235){ int o = vS*14; for (int i = 0; i < 14; i++){ vec4 q = uNb[o + i]; if (q.w < 0.5) continue; vec3 w = q.xyz; float l2 = dot(w, w), cs = dot(n, w)/sqrt(l2); ao -= 1.35*r*r/l2*max(0.0, 0.25 + cs)*0.8; vec3 k = w - p; float bb = dot(rf, k), dd = r*r - (dot(k, k) - bb*bb); if (dd > 0.0 && bb > 0.0){ float th = bb - sqrt(dd); if (th < hit){ hit = th; hn = normalize(p + rf*th - w); } } } }
        ao = clamp(ao, 0.12, 1.0); float q = 1.0 - nv*nv, F = 0.07 + 0.93*pow(1.0 - nv, 4.0); vec3 hot = mix(vec3(0.42, 0.66, 1.15), vec3(1.35, 0.92, 0.50), uHt), shell = mix(vec3(0.10, 0.22, 0.52), vec3(0.40, 0.115, 0.030), uHt);
        vec3 s = hit < 1.0e8 ? env(reflect(rf, hn))*0.30 + hot*0.22*pow(max(0.0, dot(hn, -rf)), 6.0) : env(rf);
        // облако электронов: плотное у ядра, прозрачное к краю; сквозь него виден преломлённый свет канала
        vec3 bend = normalize(rd - n*0.45*nv), thr = env(bend)*(0.30 + 0.35*(1.0 - q)); float bt = 0.88 + 0.24*vE;
        vec3 c = thr*mix(vec3(0.55, 0.66, 0.92), vec3(0.95, 0.74, 0.55), uHt) + shell*(0.16 + 0.55*exp(-q*2.2))*bt*(0.45 + 0.55*ao)*(0.35 + 0.65*uHt) + hot*(2.6*exp(-q*26.0) + 0.40*exp(-q*6.0))*bt*(0.30 + 0.70*uHt);
        c = mix(c*(0.55 + 0.45*ao), s*1.25 + env(n)*0.15, F); vec3 df = env(n)*0.18*ao + shell*0.25;
        vec2 q2 = (gl_FragCoord.xy/uRes - uPtr)*vec2(uRes.x/uRes.y, 1.0); c += (df*1.6 + s*F*0.8)*exp(-dot(q2, q2)*7.0);                       // свет за рукой
        float pw = -dot(vC.xyz - ro, -uAx) - uPw.x; pw = d - uPw.x; c *= 1.0 + 2.2*uPw.y*exp(-pw*pw/4.0);
        float fg = 1.0 - exp(-pow(d/(uFar*${LOW ? "0.66" : "0.54"}), 2.0)); fg = max(fg, smoothstep(0.86, 1.0, d/uFar)); c = mix(c, env(rd)*0.80, fg); gl_FragColor = vec4(c, 1.0); }` })); at.frustumCulled = false; at.renderOrder = 1; scene.add(at);
  // ---- море электронов: общие для всего кристалла, текут между атомами ----
  const ne = LOW ? 900 : 3000, eA = new Float32Array(ne*4), eV = new Float32Array(ne*3); for (let i = 0; i < ne*4; i++) eA[i] = Math.random(); for (let i = 0; i < ne; i++){ const z = Math.random()*2 - 1, a = Math.random()*TAU, q = Math.sqrt(1 - z*z); eV.set([Math.cos(a)*q, Math.sin(a)*q, z], i*3); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(eV, 3)); eg.setAttribute("aS", new THREE.BufferAttribute(eA, 4)); eg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const el = new THREE.Points(eg, new THREE.ShaderMaterial({ uniforms:u, transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor,
    vertexShader:`attribute vec4 aS; uniform float uT, uPx, uHt, uSo; uniform vec3 uSh; uniform vec2 uPw; varying float vA; const vec3 B = vec3(11.0, 8.0, 13.0); void main(){ float w = aS.w; vec3 p = aS.xyz*B + position*uT*(0.30 + 0.45*w) + 0.10*vec3(sin(uT*1.7 + w*60.0), cos(uT*1.4 + w*47.0), sin(uT*1.1 + w*31.0)); p = mod(p, B) - B*vec3(0.5, 0.5, 1.0) + vec3(0.0, 0.0, 0.4); vec4 m = viewMatrix*vec4(p + uSh*0.6, 1.0); gl_Position = projectionMatrix*m; float d = max(0.15, -m.z);
        gl_PointSize = clamp(uPx*(0.016 + 0.034*w*w)/d, 1.6, uPx*0.030); vA = smoothstep(0.25, 1.1, d)*smoothstep(12.5, 6.0, d)*(0.30 + 0.70*pow(0.5 + 0.5*sin(uT*(1.2 + 2.0*w) + w*80.0), 3.0)); }`,
    fragmentShader:`uniform float uHt; varying float vA; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float g = pow(1.0 - r, 2.5); gl_FragColor = vec4((vec3(0.18, 0.48, 1.25)*g + vec3(0.8, 0.95, 1.2)*pow(1.0 - r, 12.0))*vA*1.9, 1.0); }` })); el.frustumCulled = false; el.renderOrder = 2; scene.add(el);

  let dr = .35, ht = 1, fr = 0, vb = 1, sp = 0; const m3 = u.uM.value, m4 = new THREE.Matrix4(), ea = new THREE.Euler(), v = new THREE.Vector3(), tg = new THREE.Vector3(), M0 = new THREE.Vector3(); let aim = false;
  const FR = k => [[0, 0, 0], [.5, .5, 0], [0, 1/3 + k/6, .5], [.5, 5/6 + k/6, .5]];
  // двенадцать соседей в hcp, восемь и ещё шесть в bcc — для каждого из двух видов слоёв
  function nbs(C, k, sc){ const f = FR(k); for (let s = 0; s < 2; s++){ const o = f[s*2], L = []; for (let z = -1; z <= 1; z++) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) for (const q of f){ const a = (x + q[0] - o[0])*C[0], b = (y + q[1] - o[1])*C[1], c = -(z + q[2] - o[2])*C[2], d = Math.hypot(a, b, c); if (d > .1) L.push([a, b, c, d]); } L.sort((a, b) => a[3] - b[3]);
      for (let i = 0; i < 14; i++){ const q = L[i]; v.set(q[0], q[1], q[2]).multiplyScalar(sc).applyMatrix3(m3); u.uNb.value[s*14 + i].set(v.x, v.y, v.z, q[3] < 1.55 ? 1 : 0); } } }
  return { scene, step(dt, o){ const S = o.s, k = 1 - Math.exp(-dt*1.1), t = T.value; fr += ((S.free ? 1 : 0) - fr)*(1 - Math.exp(-dt*.9)); ht += ((S.cold ? 0 : S.free ? .22 : 1) - ht)*k; vb += ((S.cold ? .10 : S.free ? .45 : 1) - vb)*k; const e = fr*fr*(3 - 2*fr);
      const C = HC.map((q, i) => q + (BC[i] - q)*e); u.uCell.value.set(...C); u.uFr.value = e; u.uCh.value.set(.25*e, 2/3 + e/12); u.uHt.value = ht; u.uVb.value = vb*(reduce ? .3 : 1); u.uR.value = R0*(1 + .06*e);
      const so = o.so || 0; if (so < .01) dr += dt*(reduce ? .02 : .085); const z = dr + Math.min(0, o.e)*26, iz = Math.floor(z/C[2]); u.uDr.value = z - iz*C[2]; u.uIz.value = -(((iz % 997) + 997) % 997);
      const sc = 1 - .5*smooth(-.02, -.45, o.e)*(o.e < 0 ? 1 : 0); u.uSc.value = sc; ea.set(.10 + .03*Math.sin(t*.07), -.13 + .03*Math.sin(t*.053 + 1), t*.012); m4.makeRotationFromEuler(ea); m3.setFromMatrix4(m4); nbs(C, e, sc); u.uAx.value.set(0, 0, -1).applyMatrix3(m3);
      // «Железо → Атом»: ближайший атом впереди растёт и раскрывается
      if (so > .001){ if (!aim){ aim = true; const f = FR(e); let bd = 9; for (let q = 0; q < 4; q++) for (let a = 1; a < 5; a++){ tg.set((0 + f[q][0] - u.uCh.value.x)*C[0], (0 + f[q][1] - u.uCh.value.y)*C[1], -(a + f[q][2])*C[2] + u.uDr.value).applyMatrix3(m3); const d = Math.abs(tg.z + 3.6) + Math.hypot(tg.x, tg.y)*.5; if (d < bd){ bd = d; M0.copy(tg); } } } const w = so*so*(3 - 2*so); u.uSh.value.set(-M0.x*w, -M0.y*w, -(M0.z + .62)*w); } else { aim = false; u.uSh.value.set(0, 0, 0); }
      u.uSo.value = so; const q = S.qp; u.uPw.value.set(q < 0 || q > 2.4 ? -99 : q*9 - 1, q < 0 || q > 2.4 ? 0 : .30*(1 - smooth(1.7, 2.4, q))*(reduce ? .3 : 1)); },
    draw(cam){ renderer.render(scene, cam); }, dbg:() => ({ n, fr, ht }) };
};
