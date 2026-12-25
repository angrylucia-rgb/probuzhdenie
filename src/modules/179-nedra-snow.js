/* ---------- v230: железный снег — слой «Внутреннее ядро» ----------
   Кристаллы железа оседают из жидкого ядра ◐. «Дойти до центра» — тяжесть слабеет до нуля, и снег повисает в воздухе. */
const NDSNOW = (st, low) => {
  const n = low ? 520 : 1500, g = new THREE.BufferGeometry(), a = new Float32Array(n*4); for (let i = 0; i < n*4; i++) a[i] = Math.random(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute("aS", new THREE.BufferAttribute(a, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { uT:U.time, uEye:st.pu.uEye, uPx:st.pu.uPx, uF:{ value:0 }, uW:{ value:0 }, uK:{ value:1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms:u, transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor,
    vertexShader:`attribute vec4 aS; uniform float uT, uPx, uF, uW; uniform vec3 uEye; varying float vA, vR, vK; const vec3 B = vec3(22.0, 26.0, 12.0);
      void main(){ vec3 p = aS.xyz*B; float s = aS.w*6.2832; p.z -= uF*(0.7 + 0.6*aS.w); p.xy += vec2(sin(uT*0.31 + s*3.0), cos(uT*0.27 + s*5.0))*(0.35 + 0.5*uW); p.z += uW*0.55*sin(uT*0.23 + s*7.0);
        vec3 c = uEye + vec3(0.0, 11.5, 1.6); p = mod(p - c + B*0.5, B) - B*0.5 + c; vec4 q = viewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*q; float d = max(0.2, -q.z); gl_PointSize = clamp(uPx*(0.034 + 0.062*aS.w*aS.w)/d, 1.5, uPx*0.060);
        vec3 e = abs(p - c)/(B*0.5); vA = smoothstep(0.7, 2.4, d)*smoothstep(1.0, 0.72, max(e.x, max(e.y, e.z)))*min(1.0, uPx*0.03/d); vK = smoothstep(1.0, 16.0, d); vR = s + uT*(0.25 + 0.5*fract(aS.w*7.0))*(fract(aS.w*13.0) > 0.5 ? 1.0 : -1.0)*(1.0 - 0.6*uW); }`,
    // снежинка из шести лучей с боковыми веточками; издали — мягкая искра
    fragmentShader:`uniform float uK; varying float vA, vR, vK; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float a = atan(q.y, q.x) + vR, k = 1.0471976; a = abs(mod(a + k*0.5, k) - k*0.5); vec2 e = r*vec2(cos(a), sin(a)); float w = 0.055;
      float f = smoothstep(w, 0.0, e.y)*step(e.x, 0.94); for (int i = 0; i < 3; i++){ float x0 = 0.30 + 0.20*float(i); vec2 z = e - vec2(x0, 0.0); float t = dot(z, vec2(0.5, 0.866)), l = 0.30 - 0.07*float(i); f = max(f, smoothstep(w, 0.0, length(z - vec2(0.5, 0.866)*clamp(t, 0.0, l)))); }
      f = max(f, smoothstep(0.17, 0.10, r)); float s = mix(f, exp(-r*r*5.0), smoothstep(0.25, 0.8, vK)); vec3 c = mix(vec3(0.62, 0.74, 0.98), vec3(1.5, 1.25, 0.90), vK); gl_FragColor = vec4(c*s*vA*uK*1.5, 1.0); }` }));
  m.frustumCulled = false; const scene = new THREE.Scene(); scene.add(m);
  return { scene, step(dt, S){ const w = S.dv; u.uW.value = w; u.uF.value += dt*(reduce ? .15 : .42)*(1 - w); } };
};
