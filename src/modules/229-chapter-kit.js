/* ---------- v208: материалы для глав со своим холстом ----------
   KIT.rods — светящиеся стеклянные стержни: один прямоугольник на стержень, цилиндр «дорисовывает» шейдер (нормаль, блик,
   кромка, свет внутри, бегущий вдоль). KIT.balls — такие же шары. KIT.panes — тонкие стеклянные грани.
   KIT.sky — фон главы: мягкое свечение и редкие звёзды. Все буферы динамические: сцена заново набирает их каждый кадр
   (begin → add → end), поэтому любая фигура, хоть шестимерная, рисуется одним и тем же кодом. */
const KIT = (() => {
  const LGT = `vec3 L1 = normalize(vec3(-0.45, 0.75, 0.50)), L2 = normalize(vec3(0.70, -0.15, 0.40));`;
  const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n*k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const mat = (vs, fs, u) => new THREE.ShaderMaterial({ uniforms: Object.assign({ uT:{ value:0 }, uK:{ value:1 } }, u || {}), vertexShader:vs, fragmentShader:fs, transparent:true, premultipliedAlpha:true, depthWrite:false, depthTest:true });
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const V = new THREE.Vector3();
  function rods(cap){
    const g = quad(), A = dyn(cap, 3), B = dyn(cap, 3), C = dyn(cap, 4), R = dyn(cap, 4); g.setAttribute("iA", A); g.setAttribute("iB", B); g.setAttribute("iC", C); g.setAttribute("iR", R); g.instanceCount = 0;
    const m = mat(`attribute vec3 iA, iB; attribute vec4 iC, iR; varying vec4 vC; varying vec2 vQ; varying vec3 vS, vW, vD; varying float vF, vL, v0, vH;
      void main(){ v0 = max(iR.w, 0.0); vH = step(0.0, iR.w); vec3 a = (modelViewMatrix*vec4(iA, 1.0)).xyz, b = (modelViewMatrix*vec4(iB, 1.0)).xyz, d = b - a; float l = length(d); d /= max(l, 1.0e-4);
        vec3 c = mix(a, b, position.y), w = normalize(-c), s = normalize(cross(d, w)); float r = mix(iR.x, iR.y, position.y), sc = length(modelViewMatrix[0].xyz);
        c += s*position.x*r*sc + d*(position.y*2.0 - 1.0)*r*sc*(iR.w < 0.0 ? 0.55 : 0.10); vS = s; vW = normalize(cross(s, d)); vD = d; vQ = vec2(position.x, position.y); vC = iC; vF = iR.z; vL = l; gl_Position = projectionMatrix*vec4(c, 1.0); }`,
      `uniform float uT, uK; varying vec4 vC; varying vec2 vQ; varying vec3 vS, vW, vD; varying float vF, vL, v0, vH;
      void main(){ float x = vQ.x, z = sqrt(max(0.0, 1.0 - x*x)); vec3 n = normalize(vS*x + vW*z); ${LGT}
        float rim = pow(1.0 - z, 1.6), sp = pow(max(0.0, dot(n, normalize(L1 + vec3(0.0, 0.0, 1.0)))), 60.0) + 0.35*pow(max(0.0, dot(n, normalize(L2 + vec3(0.0, 0.0, 1.0)))), 24.0);
        // свет внутри стекла: тонкая нить и импульсы, бегущие вдоль
        float s = v0 + vQ.y*vL, run = abs(vF) < 0.01 ? 0.25 : pow(0.5 + 0.5*sin(s*5.0 - uT*vF*3.2), 6.0), core = exp(-x*x*9.0);
        vec3 c = vC.rgb*(0.10 + 0.55*rim + core*(0.42 + 0.95*run)) + mix(vC.rgb, vec3(1.0), 0.65)*sp*0.55 + vC.rgb*max(0.0, dot(n, L1))*0.12;
        float al = mix(clamp(0.20 + 0.45*rim + 0.45*core, 0.0, 1.0)*vC.a*0.8, clamp(vC.a*3.0, 0.0, 1.0), vH)*smoothstep(1.0, 0.90, abs(x)); float k = vC.a*uK*smoothstep(1.0, 0.90, abs(x)); gl_FragColor = vec4(c*k, al*uK); }`);
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; let n = 0; const L = [];
    return { mesh:o, begin(){ n = 0; L.length = 0; }, get n(){ return n; },
      // s0 — для звеньев цепочки: сколько уже пройдено; без него стержень отдельный, с выступающими концами
      add(a, b, c, al, r, flow, r2, s0){ if (n >= cap) return; n++; L.push([a, b, c, al, r, r2 == null ? r : r2, flow == null ? 1 : flow, 0, s0 == null ? -1 : s0]); },
      // дальние — первыми: стекло просвечивает правильно
      end(cam, t){ for (const q of L) q[7] = V.set((q[0][0] + q[1][0])/2, (q[0][1] + q[1][1])/2, (q[0][2] + q[1][2])/2).distanceToSquared(cam.position); L.sort((x, y) => y[7] - x[7]);
        L.forEach((q, i) => { A.setXYZ(i, q[0][0], q[0][1], q[0][2]); B.setXYZ(i, q[1][0], q[1][1], q[1][2]); C.setXYZW(i, q[2][0], q[2][1], q[2][2], q[3]); R.setXYZW(i, q[4], q[5], q[6], q[8]); }); A.needsUpdate = B.needsUpdate = C.needsUpdate = R.needsUpdate = true; g.instanceCount = n; o.visible = n > 0; m.uniforms.uT.value = t; } };
  }
  /* v212: KIT.hoses — гнутая трубка одной поверхностью. Кривая — точки с толщиной; рамка сечения переносится без скручивания,
     соседние звенья берут одно и то же кольцо вершин, поэтому стыков нет. Концы — полукруглые. Каждый кадр кривые набираются заново. */
  function hoses(cap, S){
    const F = 20, D = new Float32Array((cap + 1)*F), B = new THREE.InstancedInterleavedBuffer(D, F, 1); B.setUsage(THREE.DynamicDrawUsage); S = S || 18;
    const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let e = 0; e < 2; e++) for (let k = 0; k <= S; k++) p.push(Math.cos(k/S*TAU), Math.sin(k/S*TAU), e); for (let k = 0; k < S; k++) ix.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); const B2 = new THREE.InstancedInterleavedBuffer(new Float32Array(cap*F), F, 1); B2.setUsage(THREE.DynamicDrawUsage); const at = (b, n, o) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, o, false));
    [["P", 0], ["T", 4], ["N", 8], ["C", 12], ["X", 16]].forEach(([n, o]) => { at(B, "a" + n, o); at(B2, "b" + n, o); });
    const m = mat(`attribute vec4 aP, aT, aN, aC, aX, bP, bT, bN, bC, bX; varying vec4 vC, vX; varying vec3 vN, vP; varying float vS;
      void main(){ float e = position.z; vec4 P = mix(aP, bP, e), T = mix(aT, bT, e), N = mix(aN, bN, e); vC = mix(aC, bC, e); vX = mix(aX, bX, e); vS = T.w; vec3 b = cross(T.xyz, N.xyz), r = N.xyz*position.x + b*position.y;
        vN = normalMatrix*normalize(r*sqrt(max(0.0, 1.0 - N.w*N.w)) + T.xyz*N.w); vec4 q = modelViewMatrix*vec4(P.xyz + r*P.w, 1.0); vP = q.xyz; gl_Position = projectionMatrix*q; }`,
      `uniform float uT, uK; varying vec4 vC, vX; varying vec3 vN, vP; varying float vS;
      void main(){ vec3 n = normalize(vN), v = normalize(-vP); float z = clamp(dot(n, v), 0.0, 1.0), x2 = 1.0 - z*z; ${LGT}
        float rim = pow(1.0 - z, 1.6), sp = pow(max(0.0, dot(n, normalize(L1 + v))), 60.0) + 0.35*pow(max(0.0, dot(n, normalize(L2 + v))), 24.0), vF = vX.x;
        float run = abs(vF) < 0.01 ? 0.25 : pow(0.5 + 0.5*sin(vS*5.0 - uT*vF*3.2), 6.0), core = exp(-x2*5.5), df = max(0.0, dot(n, L1)), fr = pow(1.0 - z, 4.0);
        // матовое стекло: тело светится изнутри, свет сверху лепит объём, кромка чуть холоднее
        vec3 c = vC.rgb*(0.09 + 0.42*df + 0.46*rim + core*(0.30 + 0.95*run)) + mix(vC.rgb, vec3(1.0), 0.7)*sp*0.50 + mix(vC.rgb, vec3(0.75, 0.85, 1.0), 0.5)*fr*0.25; float al = clamp(vC.a*3.0, 0.0, 1.0)*uK; gl_FragColor = vec4(c*vC.a*uK, al); }`);
    m.depthWrite = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; let n = 0;
    const row = (P, r, T, s, N, sl, c, al, fl) => { if (n > cap) return; const j = n*F; D[j] = P[0]; D[j + 1] = P[1]; D[j + 2] = P[2]; D[j + 3] = r; D[j + 4] = T[0]; D[j + 5] = T[1]; D[j + 6] = T[2]; D[j + 7] = s; D[j + 8] = N[0]; D[j + 9] = N[1]; D[j + 10] = N[2]; D[j + 11] = sl; D[j + 12] = c[0]; D[j + 13] = c[1]; D[j + 14] = c[2]; D[j + 15] = al; D[j + 16] = fl; n++; };
    return { mesh:o, begin(){ n = 0; },
      // L — [[x, y, z, r, цвет?]…]; closed — замкнутая (узел): рамка доворачивается, шва не видно
      add(L, c, al, flow, closed){ const m = L.length; if (m < 2 || n + m + 14 > cap) return; const T = [], q = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; return [x/l, y/l, z/l]; };
        for (let i = 0; i < m; i++) T.push(closed ? q(L[(i + m - 2) % (m - 1)], L[(i + 1) % (m - 1)]) : q(L[Math.max(0, i - 1)], L[Math.min(m - 1, i + 1)]));
        let u = Math.abs(T[0][1]) < .9 ? [0, 1, 0] : [1, 0, 0]; const ort = (u, t) => { const d = u[0]*t[0] + u[1]*t[1] + u[2]*t[2], a = [u[0] - t[0]*d, u[1] - t[1]*d, u[2] - t[2]*d], l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }; u = ort(u, T[0]); const U = [u]; for (let i = 1; i < m; i++){ u = ort(u, T[i]); U.push(u); }
        if (closed){ const t = T[0], a = U[m - 1], b = U[0], w = [t[1]*b[2] - t[2]*b[1], t[2]*b[0] - t[0]*b[2], t[0]*b[1] - t[1]*b[0]], an = Math.atan2(a[0]*w[0] + a[1]*w[1] + a[2]*w[2], a[0]*b[0] + a[1]*b[1] + a[2]*b[2]); for (let i = 0; i < m; i++){ const f = -an*i/(m - 1), t = T[i], v = U[i], z = [t[1]*v[2] - t[2]*v[1], t[2]*v[0] - t[0]*v[2], t[0]*v[1] - t[1]*v[0]], cs = Math.cos(f), sn = Math.sin(f); U[i] = [v[0]*cs + z[0]*sn, v[1]*cs + z[1]*sn, v[2]*cs + z[2]*sn]; } }
        const K = 6; let s = 0, sk = 1; if (closed){ let q = 0; for (let i = 1; i < m; i++) q += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]); sk = Math.max(1, Math.round(q*5/TAU))*TAU/5/q; }   // бег света замыкается без скачка
        const cap1 = (P, r, t, uu, k, sg, s, cc) => { const a = Math.PI/2*k/K; row([P[0] + t[0]*sg*r*Math.sin(a), P[1] + t[1]*sg*r*Math.sin(a), P[2] + t[2]*sg*r*Math.sin(a)], Math.max(1e-5, r*Math.cos(a)), t, s + sg*r*Math.sin(a), uu, sg*Math.sin(a), cc, al, flow); };
        if (!closed) for (let k = K; k > 0; k--) cap1(L[0], L[0][3], T[0], U[0], k, -1, 0, L[0][4] || c);
        for (let i = 0; i < m; i++){ if (i) s += sk*Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]); const a = L[Math.max(0, i - 1)], b = L[Math.min(m - 1, i + 1)], dl = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, dr = (b[3] - a[3])/dl; row(L[i], L[i][3], T[i], s, U[i], -dr/Math.hypot(1, dr), L[i][4] || c, al, flow); }
        if (!closed) for (let k = 1; k <= K; k++) cap1(L[m - 1], L[m - 1][3], T[m - 1], U[m - 1], k, 1, s, L[m - 1][4] || c);
        D[(n - 1)*F + 17] = 1; },                                              // последняя строка кривой: от неё звена нет
      end(t){ const E = B2.array; let k = 0; for (let i = 0; i + 1 < n; i++){ if (D[i*F + 17]) { D[i*F + 17] = 0; continue; } if (k !== i) D.copyWithin(k*F, i*F, i*F + F); E.set(D.subarray((i + 1)*F, (i + 2)*F), k*F); k++; } if (n) D[(n - 1)*F + 17] = 0; B.needsUpdate = B2.needsUpdate = true; g.instanceCount = k; o.visible = k > 0; m.uniforms.uT.value = t; } };
  }
  function balls(cap){
    const g = quad(), P = dyn(cap, 4), C = dyn(cap, 4); g.setAttribute("iP", P); g.setAttribute("iC", C); g.instanceCount = 0;
    const m = mat(`attribute vec4 iP, iC; varying vec4 vC; varying vec2 vQ; void main(){ vec4 c = modelViewMatrix*vec4(iP.xyz, 1.0); float d = length(c.xyz), r = iP.w*length(modelViewMatrix[0].xyz), k = d/sqrt(max(d*d - r*r, d*d*0.05)); vec3 w = normalize(-c.xyz), s = normalize(cross(vec3(0.0, 1.0, 0.0), w)), u = cross(w, s); vQ = vec2(position.x, position.y*2.0 - 1.0); c.xyz += (s*vQ.x + u*vQ.y)*r*k; vC = iC; gl_Position = projectionMatrix*c; }`,
      `uniform float uT, uK; varying vec4 vC; varying vec2 vQ; void main(){ float r2 = dot(vQ, vQ); if (r2 > 1.0) discard; float z = sqrt(1.0 - r2); vec3 n = vec3(vQ, z); ${LGT}
        float rim = pow(1.0 - z, 1.8), sp = pow(max(0.0, dot(n, normalize(L1 + vec3(0.0, 0.0, 1.0)))), 70.0), core = exp(-r2*5.0), e = smoothstep(1.0, 0.92, r2);
        vec3 c = vC.rgb*(0.10 + 0.60*rim + 0.9*core + 0.18*max(0.0, dot(n, L1))) + vec3(1.0)*sp*0.9 + vC.rgb*0.35*pow(max(0.0, dot(n, -L1)), 3.0); float k = vC.a*uK*e; gl_FragColor = vec4(c*k, clamp(0.30 + 0.5*rim + 0.6*core, 0.0, 1.0)*k*0.85); }`);
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; let n = 0;
    return { mesh:o, begin(){ n = 0; }, add(p, r, c, al){ if (n >= cap) return; P.setXYZW(n, p[0], p[1], p[2], r); C.setXYZW(n, c[0], c[1], c[2], al); n++; }, end(){ P.needsUpdate = C.needsUpdate = true; g.instanceCount = n; o.visible = n > 0; } };
  }
  // грани: четырёхугольники a, b, c, d по кругу; у кромки стекло светится, в середине почти прозрачно
  function panes(cap){
    const g = new THREE.BufferGeometry(), mk = k => { const a = new THREE.BufferAttribute(new Float32Array(cap*6*k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, P = mk(3), U = mk(2), C = mk(4); g.setAttribute("position", P); g.setAttribute("uv", U); g.setAttribute("aC", C);
    const m = mat(`attribute vec4 aC; varying vec4 vC; varying vec2 vQ; varying vec3 vP; void main(){ vC = aC; vQ = uv; vec4 p = modelViewMatrix*vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }`,
      `uniform float uT, uK; varying vec4 vC; varying vec2 vQ; varying vec3 vP; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float nv = abs(dot(n, normalize(-vP))), f = pow(1.0 - nv, 3.0); vec2 q = min(vQ, 1.0 - vQ); float e = exp(-min(q.x, q.y)*16.0);
        float sh = pow(max(0.0, dot(reflect(normalize(vP), n)*sign(dot(n, -vP) + 1.0e-4), normalize(vec3(-0.45, 0.75, 0.50)))), 14.0); vec3 c = vC.rgb*(0.035 + 0.20*e + 0.32*f) + vec3(1.0, 0.96, 0.88)*sh*0.10; gl_FragColor = vec4(c*vC.a*uK, (0.03 + 0.10*e + 0.18*f)*vC.a*uK); }`);
    m.side = THREE.DoubleSide; m.extensions.derivatives = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; let n = 0; const QU = [[0, 0], [1, 0], [1, 1], [0, 1]];
    return { mesh:o, begin(){ n = 0; }, add(a, b, c, d, col, al){ if (n >= cap) return; const V4 = [a, b, c, d]; [0, 1, 2, 0, 2, 3].forEach((k, j) => { const i = n*6 + j; P.setXYZ(i, ...V4[k]); U.setXY(i, ...QU[k]); C.setXYZW(i, col[0], col[1], col[2], al); }); n++; }, end(){ P.needsUpdate = U.needsUpdate = C.needsUpdate = true; g.setDrawRange(0, n*6); o.visible = n > 0; } };
  }
  // фон: свечение с центром в точке uC (доли кадра) и звёзды
  function sky(scn, PX, tint){
    const m = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, uniforms:{ uTi:{ value:new THREE.Color(tint) }, uC:{ value:new THREE.Vector2(.66, .5) }, uAs:{ value:1.8 } }, vertexShader:`varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragmentShader:`uniform vec3 uTi; uniform vec2 uC; uniform float uAs; varying vec2 vUv; void main(){ float d = length((vUv - uC)*vec2(uAs, 1.0)); gl_FragColor = vec4(vec3(0.0065, 0.0072, 0.0145) + uTi*(exp(-d*d*2.6)*0.16 + exp(-d*d*11.0)*0.07), 1.0); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -20; scn.add(q);
    const st = own(pts(900*Q, (i, o) => { const d = dir(); o.p = d.map(v => v*70); o.c = Math.random() < .3 ? [1, .86, .7] : [.8, .88, 1]; o.s = .5 + Math.pow(Math.random(), 5)*2.2; }, `a = 0.42 + 0.25*sin(uTime*0.7 + aSeed*50.0);`, 1), PX); st.renderOrder = -10; scn.add(st);
    return { u:m.uniforms, stars:st };
  }
  // точки общего шейдера в чужом контексте: своя плотность пикселей, без следа курсора с главной сцены
  function own(p, PX){ p.material.uniforms.uPR = PX; p.material.uniforms.uWake = { value:WAKE0 }; p.material.uniforms.uWk.value = 0; return p; }
  return { rods, hoses, balls, panes, sky, own, LGT };
})();
