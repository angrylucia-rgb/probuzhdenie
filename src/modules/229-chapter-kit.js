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
  return { rods, balls, panes, sky, own, LGT };
})();
