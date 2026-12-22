/* ---------- v196: перетекание станций ----------
   Между соседними станциями на кольце летит материя: частицы одной снимаются с неё, текут по дуге над лимбом
   и собираются в следующую. Ход f — доля пути между станциями, поэтому поток слушается колеса в обе стороны и
   останавливается вместе с рукой. Точек 12000, путь каждой считает вершинный шейдер. */
const FLOW = (() => {
  if (reduce) return { step(){} };
  const u = { uF:{ value:0 }, uTh:{ value:new THREE.Vector2() }, uC1:{ value:new THREE.Vector3() }, uC2:{ value:new THREE.Vector3() }, uK:{ value:0 } };
  const o = pts((mobile ? 5000 : 12000)*Q, (i, p, n) => { const v = fib(i, n), r = 1.2 + 1.5*Math.pow(Math.random(), .6); p.p = [v[0]*r, v[1]*r, v[2]*r]; p.rnd = [Math.random(), rn(), rn()]; p.s = .45 + Math.random()*.75; },
    `// у каждой точки свой старт: облако вытягивается в поток, а не едет целиком
     float t = clamp((uF - aRnd.x*0.42)/0.58, 0.0, 1.0); t = t*t*(3.0 - 2.0*t); float b = sin(t*3.14159);
     vec3 q = p; float w = uTime*0.35 + aSeed*6.28;
     // в пути облако сплетается в косу из пяти прядей, а у станции снова расходится в шар
     float k = floor((aRnd.y*0.5 + 0.5)*4.999), ph = k*1.25664 + t*8.5 + uTime*0.22, rs = 0.62 + 0.22*sin(k*2.1 + t*5.0);
     vec3 br = vec3(q.x*0.45, sin(ph)*rs, cos(ph)*rs) + q*0.085 + 0.10*vec3(0.0, sin(w + t*14.0), cos(w*1.3 + t*11.0));
     float bb = smoothstep(0.0, 0.62, b); q = mix(q, br, bb);
     float th = mix(uTh.x, uTh.y, t), r = ${R.toFixed(1)} - 1.4*b + q.z;
     float cs = cos(th), sn = sin(th);
     p = vec3(sn*r + cs*q.x, 3.4 + 1.5*b + q.y, -cs*r + sn*q.x);
     col = mix(uC1, uC2, smoothstep(0.25, 0.75, t)); col = mix(col, vec3(1.0, 0.95, 0.86), 0.55*b*aSeed*aSeed);
     a = uK*smoothstep(0.0, 0.35, b)*(0.45 + 0.85*aSeed); s *= 1.0 + 0.5*bb*aSeed;`, 1, "uniform float uF, uK; uniform vec2 uTh; uniform vec3 uC1, uC2;\n");
  Object.assign(o.material.uniforms, u); o.material.uniforms.uPush.value = 0; o.visible = false; scene.add(o);
  const col = (i, v) => { const c = new THREE.Color(TINT[mod(i, 12)]), m = Math.max(c.r, c.g, c.b, .01); v.set(.28 + .72*c.r/m, .28 + .72*c.g/m, .28 + .72*c.b/m); };
  let last = -1;
  return { step(s, e, k){                             // s — место на кольце в станциях, e — «мы на кольце», k — портал
    const i = Math.floor(s), f = s - i, v = e*(1 - k)*Math.min(1, Math.sin(f*Math.PI)*3); o.visible = v > .01; if (!o.visible) return;
    if (i !== last){ last = i; col(i, u.uC1.value); col(i + 1, u.uC2.value); }
    u.uF.value = f; u.uTh.value.set(i/N*TAU, (i + 1)/N*TAU); u.uK.value = v*.9; } };
})();
