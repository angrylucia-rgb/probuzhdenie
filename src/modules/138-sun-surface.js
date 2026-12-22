/* ---------- v195: живая поверхность Солнца и звёзд ----------
   Одна поверхность на весь сайт: станция V (обзор, слои «Солнце», «Корона», «Хромосфера», «Фотосфера»), «Масштабы», «Полёт».
   Что здесь по науке ●: потемнение к краю, зёрна-гранулы, пятна парами на «королевских широтах» (тень и полутень
   с радиальными волокнами), светлые факелы у края, петли плазмы над активными областями, протуберанцы на лимбе,
   в хромосфере — свет водорода (H-альфа): красные волокна, тёмные ленты и яркие поля вокруг пятен.
   Зёрна и петли укрупнены в несколько раз, иначе их не было бы видно ○.
   Рисунок ячеек — бесшовная плитка BMAP «sunT»; шейдер кладёт её с трёх сторон и сменяет один узор другим:
   гранула рождается и гаснет на месте, а не ползёт.                                                       */
const SUN_AR = [   // активные области: широта, долгота, размер тени (рад), разнос пары (рад)
  [ 17,  28, .052, .19], [-14, -22, .040, .15], [ 24, -78, .034, .13], [-21, 96, .046, .17], [ 12, 158, .036, .14]
];
const SUN_SPOTS = (() => {
  const D = Math.PI/180, at = (la, lo) => new THREE.Vector3(Math.cos(la)*Math.sin(lo), Math.sin(la), Math.cos(la)*Math.cos(lo)), S = [], P = [];
  for (const [la, lo, r, sep] of SUN_AR){ const s = Math.sign(la), c = Math.cos(la*D);
    // ведущее пятно ближе к экватору и крупнее, ведомое — дальше и мельче (закон Джоя)
    const a = at(la*D - s*sep*.12, lo*D + sep*.5/c), b = at(la*D + s*sep*.14, lo*D - sep*.5/c);
    S.push(new THREE.Vector4(a.x, a.y, a.z, r), new THREE.Vector4(b.x, b.y, b.z, r*.62)); P.push([a, b, r, sep]); }
  return { S, P };
})();
const SUN_VS = `uniform vec3 uCur; varying vec3 vObj; varying vec3 vNv; varying vec3 vPv; varying vec3 vCv; varying float vR;
void main(){ vObj = normalize(position); vNv = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position, 1.0); vPv = mv.xyz;
  vCv = (modelViewMatrix*vec4(uCur, 1.0)).xyz; vR = length((modelViewMatrix*vec4(1.0, 0.0, 0.0, 0.0)).xyz); gl_Position = projectionMatrix*mv; }`;
/* o: { mode: 0 — фотосфера, 1 — хромосфера; col — цвет звезды в центре диска; edge — цвет у края; gran — размер зёрен (1 — Солнце);
        spots — есть ли пятна; gain — яркость; cur — общий объект uniforms с курсором (uCur, uHov) } */
function sunMesh(o){
  o = o || {};
  const V3 = c => new THREE.Vector3(...c), sp = o.spots !== false;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
    uniforms: { uTile: { value: MAP0 }, uHas: { value: 0 }, uTime: U.time, uA: { value: 0 }, uOpacity: { value: 1 }, uMode: { value: o.mode || 0 }, uGr: { value: o.gran || 1 },
      uC: { value: V3(o.col || [1, .83, .50]) }, uE: { value: V3(o.edge || [1, .33, .06]) }, uGain: { value: o.gain || 1 }, uSp: { value: SUN_SPOTS.S },
      uCur: o.cur ? o.cur.uCur : { value: new THREE.Vector3(999, 999, 999) }, uHov: o.cur ? o.cur.uHov : { value: 0 }, uFine: { value: 1 } },
    vertexShader: SUN_VS,
    fragmentShader: `uniform sampler2D uTile; uniform float uHas, uTime, uA, uOpacity, uMode, uGr, uGain, uHov, uFine; uniform vec3 uC, uE; uniform vec4 uSp[10];
varying vec3 vObj; varying vec3 vNv; varying vec3 vPv; varying vec3 vCv; varying float vR;
${S_DECL}
// плитка с трёх сторон: веса резкие, чтобы зёрна на стыках не мылились
vec4 tri(vec3 n, vec3 w, float k, vec3 o){ return texture2D(uTile, n.zy*k + o.xy)*w.x + texture2D(uTile, n.xz*k + o.yz)*w.y + texture2D(uTile, n.xy*k + o.zx)*w.z; }
vec3 of(float s){ return fract(vec3(s*0.7549, s*0.5698, s*0.3819)); }
// узор живёт T секунд: два узора со сдвигом на полжизни сменяют друг друга
vec4 live(vec3 n, vec3 w, float k, float T){
  float a = uTime/T, b = a + 0.5, f = abs(2.0*fract(a) - 1.0);
  vec4 x = tri(n, w, k, of(floor(a)*3.0 + 1.0)), y = tri(n, w, k, of(floor(b)*3.0 + 2.0));
  return 0.5 + (mix(x, y, f) - 0.5)/sqrt(f*f + (1.0 - f)*(1.0 - f));       // контраст на середине смены не проседает
}
void main(){
  vec3 n = normalize(vObj), V = normalize(-vPv); float mu = clamp(dot(normalize(vNv), V), 0.0, 1.0);
  vec3 w = pow(abs(n), vec3(9.0)); w /= w.x + w.y + w.z;
  vec4 big = tri(n, w, 0.42/uGr, vec3(0.13, 0.37, 0.71) + uTime*0.0012);
  vec3 q = normalize(n + (big.g - 0.5)*0.05*vec3(1.0, -1.0, 0.7));
  vec4 g1 = live(q, w, 2.3/uGr, 13.0);
  // крупно видны зёрна, мелко — их рябь: на маленьком диске узор сам переходит в мягкую зернистость (мип-уровни)
  float gr = clamp(mix(g1.r, tri(q, w, 0.9/uGr, vec3(0.4, 0.1, 0.6) + uTime*0.002).r, 0.28), 0.0, 1.2);
  // --- пятна: тень и полутень ---
  float um = 0.0, pe = 0.0, ar = 0.0;
  ${sp ? `for (int i = 0; i < 10; i++){
    vec4 s = uSp[i]; float d = distance(n, s.xyz);
    ar = max(ar, 1.0 - smoothstep(s.w*1.5, s.w*6.5, d));
    if (d < s.w*3.6){
      vec3 e = normalize(cross(s.xyz, vec3(0.0, 1.0, 0.0))), f = cross(e, s.xyz), dn = n - s.xyz;
      float an = atan(dot(dn, f), dot(dn, e));
      vec2 ca = vec2(cos(an), sin(an));
      float fil = vn(vec3(ca*17.0, d/s.w*1.2 - uTime*0.05 + s.w*90.0));           // радиальные волокна полутени
      float rr = d/s.w*(1.0 + 0.55*(vn(vec3(ca*2.2, s.w*200.0)) - 0.5) + 0.20*(fil - 0.5));
      um = max(um, 1.0 - smoothstep(0.75, 1.05, rr));
      pe = max(pe, (1.0 - smoothstep(1.75, 2.10, rr))*(0.62 + 0.38*fil));
    }
  }` : ``}
  // под курсором фотосферы магнитное поле тормозит конвекцию — проступает пятно; в хромосфере разгорается вспышка
  float dd = length(vPv.xy - vCv.xy)/max(vR, 0.001), hv = smoothstep(0.04, 0.40, uHov)*step(vCv.z, vPv.z);
  if (hv > 0.0 && uMode < 0.5){
    vec2 cd = vPv.xy - vCv.xy; vec2 ca = normalize(cd + vec2(1e-5));
    float fil = vn(vec3(ca*15.0, dd*14.0 - uTime*0.05)), rr = dd/0.085*(1.0 + 0.4*(vn(vec3(ca*2.0, 3.0)) - 0.5) + 0.2*(fil - 0.5));
    um = max(um, hv*(1.0 - smoothstep(0.75, 1.05, rr))); pe = max(pe, hv*(1.0 - smoothstep(1.75, 2.10, rr))*(0.62 + 0.38*fil));
    ar = max(ar, hv*(1.0 - smoothstep(0.15, 0.46, dd)));
  }
  // --- фотосфера ---
  float sup = 0.82 + 0.36*big.g + 0.06*(big.a - 0.5);
  float I = (0.56 + 0.58*gr)*sup;
  I *= mix(1.0, 0.50, pe); I = mix(I, 0.045 + 0.03*big.g, um);
  float ld = 0.30 + 0.70*pow(mu, 0.62);                                        // потемнение к краю
  float fac = ar*(1.0 - um)*(1.0 - pe)*smoothstep(0.92, 0.35, mu)*smoothstep(0.35, 0.95, g1.b + 0.35*gr);
  vec3 col = mix(uE, uC, clamp(pow(mu, 0.8)*(0.34 + 0.66*gr) + 0.06, 0.0, 1.0));
  col = mix(col, uE*vec3(0.95, 0.75, 0.7), max(pe*0.55, um));
  col *= I*ld*1.08; col += uC*fac*0.50;
  // --- хромосфера в свете водорода ---
  if (uMode > 0.5){
    vec4 fb = live(normalize(n + (big.rgb - 0.5)*0.10), w, 0.85, 19.0), f2 = tri(normalize(n + (fb.rgb - 0.5)*0.04), w, 2.3, vec3(0.2, 0.5, 0.8) + uTime*0.0015);
    float net = 0.40 + 0.55*fb.b + 0.42*f2.b*f2.g + 0.22*(big.a - 0.5);
    // тёмные волокна — протуберанцы, видимые сверху на фоне диска
    float rd = abs(fbm(n*vec3(1.9, 3.1, 1.9) + vec3(4.0, 0.0, uTime*0.004)) - 0.5), fl = (1.0 - smoothstep(0.002, 0.013 + 0.014*fb.g, rd))*smoothstep(0.50, 0.62, fbm(n*2.6 + vec3(9.0, 2.0, 5.0)))*(1.0 - ar);
    float pl = ar*smoothstep(0.25, 0.85, fb.b*0.6 + f2.r*0.35 + 0.35*big.g);
    float heat = hv*exp(-dd*dd/0.045);
    float J = net*(1.0 - 0.72*fl) + pl*0.85 + heat*(0.7 + 1.5*fb.b);
    J = mix(J, 0.16, um*0.8*(1.0 - heat));
    vec3 h = mix(vec3(0.42, 0.025, 0.012), vec3(1.0, 0.20, 0.055), clamp(J, 0.0, 1.0)); h = mix(h, vec3(1.0, 0.66, 0.36), clamp(J - 0.85, 0.0, 1.0));
    col = h*(0.16 + 0.62*J)*(0.42 + 0.62*pow(mu, 0.5)) + vec3(1.0, 0.22, 0.10)*pow(1.0 - mu, 5.0)*0.45;
  }
  gl_FragColor = vec4(col*uGain, uA*uOpacity);
}` });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), m); b.renderOrder = -2;
  // плитку строит BMAP, когда поверхность впервые понадобилась
  b.userData.need = () => { if (m.uniforms.uHas.value) return true; const t = BMAP.get("sunT"); if (t){ m.uniforms.uTile.value = t; m.uniforms.uHas.value = 1; } return !!t; };
  b.userData.show = a => { const v = a > .003 && b.userData.need(); b.visible = v; m.uniforms.uA.value = a; m.depthWrite = a > .85; return v; };
  return b;
}
/* Край и корона: четырёхугольник, всегда повёрнутый к камере и проходящий через центр звезды. r = 1 — видимый край шара.
   uRim — розовая кайма и щетина спикул, uProm — протуберанцы на краю, uCor — корона (uPearl: 0 — тёплая, 1 — жемчужная, как в затмение) */
function sunLimb(o){
  o = o || {}; const E = o.ext || 1.8;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uA: { value: 0 }, uOpacity: { value: 1 }, uE: { value: E }, uRim: { value: o.rim != null ? o.rim : 1 }, uProm: { value: o.prom != null ? o.prom : 1 }, uCor: { value: o.cor != null ? o.cor : .5 }, uPearl: { value: o.pearl || 0 }, uDia: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, 0, 0) }, uTint: { value: new THREE.Vector3(...(o.tint || [1, .60, .28])) } },
    vertexShader: `uniform float uE; varying vec2 vP; varying float vAx;
void main(){ vec3 c = (modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0)).xyz; float R = length((modelViewMatrix*vec4(1.0, 0.0, 0.0, 0.0)).xyz), d = length(c);
  float k = d/sqrt(max(d*d - R*R, d*d*0.05));                       // видимый край шара чуть шире его радиуса — перспектива
  vec3 w = -c/d, u = normalize(cross(vec3(0.0, 1.0, 0.0), w)), v = cross(w, u);
  vec3 ax = (modelViewMatrix*vec4(0.0, 1.0, 0.0, 0.0)).xyz; vAx = atan(dot(ax, u), dot(ax, v));   // ось вращения на экране: по ней — полюса короны
  vP = position.xy*uE; gl_Position = projectionMatrix*vec4(c + (u*vP.x + v*vP.y)*R*k, 1.0); }`,
    fragmentShader: `uniform float uTime, uA, uOpacity, uE, uRim, uProm, uCor, uPearl; uniform vec3 uTint, uDia, uMoon; varying vec2 vP; varying float vAx;
${S_DECL}
void main(){
  float r = length(vP); if ((r < 0.992 && uDia.z < 0.001) || r > uE) discard;
  float h = max(r - 1.0, 0.0), c0 = cos(vAx), s0 = sin(vAx); vec2 e = vec2(vP.x*c0 - vP.y*s0, vP.x*s0 + vP.y*c0)/r;     // e.y — вдоль оси звезды
  vec3 col = vec3(0.0);
  // кайма и спикулы
  if (uRim > 0.0 && h < 0.12){
    float sp = vn(vec3(e*64.0, uTime*0.55)), s2 = vn(vec3(e*150.0, uTime*0.9 + 7.0));
    float ht = 0.010 + 0.030*sp*sp + 0.016*s2;
    col += uRim*(vec3(1.0, 0.24, 0.16)*exp(-h/0.006)*0.55 + vec3(1.0, 0.30, 0.17)*(1.0 - smoothstep(ht*0.4, ht, h))*0.5);
  }
  // протуберанцы: облака прохладной плазмы, висящие на магнитных арках; стоят лишь кое-где по краю
  if (uProm > 0.0 && h < 0.42){
    float where = smoothstep(0.54, 0.74, fbm(vec3(e*2.3, 2.0 + uTime*0.006)));
    if (where > 0.0){
      float top = 0.05 + 0.27*where*vn(vec3(e*7.0, 5.0 + uTime*0.012));
      vec3 p = vec3(e*13.0, h*20.0 - uTime*0.05); p += (fbm(p*0.7 + uTime*0.03) - 0.5)*2.4;
      float th = pow(ridge(p), 5.0)*0.9 + 0.35*pow(ridge(p*2.3 + 3.0), 4.0);
      float arch = smoothstep(top, top*0.45, h)*(0.45 + 0.55*smoothstep(0.0, top*0.7, h));
      col += uProm*where*arch*th*mix(vec3(1.0, 0.36, 0.15), vec3(1.0, 0.24, 0.24), uPearl)*1.7;
    }
  }
  // корона: у экватора — шлемовидные стримеры, вытянутые наружу, у полюсов — короткие султаны
  if (uCor > 0.0){
    float eq = 1.0 - abs(e.y), bend = h*0.55*(1.0 - eq)*eq*2.0;                  // лучи загибаются к экватору
    vec2 f = normalize(vec2(e.x, e.y*(1.0 - min(bend, 0.75))));
    float broad = fbm(vec3(f*1.9, 11.0 + uTime*0.004)), fine = fbm(vec3(f*15.0, h*0.55 - uTime*0.012)), hair = vn(vec3(f*52.0, h*0.8 - uTime*0.02));
    float st = mix(0.55 + 0.45*fine, smoothstep(0.30, 0.78, broad)*(0.45 + 0.75*fine), smoothstep(0.02, 0.55, h))*(0.82 + 0.36*hair);
    float ln = mix(0.30, 1.0, smoothstep(0.15, 0.70, eq + 0.6*(broad - 0.5)));   // длина лучей
    float k = 0.55*exp(-h/0.040) + 0.55*exp(-h/(0.36*ln)) + 0.52*exp(-h/(1.35*ln));
    vec3 tc = mix(uTint, mix(vec3(1.0, 0.95, 0.88), vec3(0.72, 0.82, 1.0), smoothstep(0.05, 0.9, h)), uPearl);
    col += uCor*tc*k*st*(1.0 - smoothstep(uE*0.62, uE*0.98, r));
  }
  if (r < 0.992) col = vec3(0.0);
  // затмение: корону закрывает диск Луны (uMoon: сдвиг и радиус), а последний луч между лунными горами —
  // «бриллиант» (uDia: точка края и сила) — слепит поверх всего; глаз при этом видит корону слабее
  if (uMoon.z > 0.0){ col *= smoothstep(uMoon.z - 0.012, uMoon.z + 0.004, length(vP - uMoon.xy))*(1.0 - 0.45*min(uDia.z, 1.0)); }
  if (uDia.z > 0.001){ vec2 q = vP - uDia.xy; float d2 = dot(q, q), l = abs(dot(q, uDia.xy)), t = abs(q.x*uDia.y - q.y*uDia.x), z2 = uDia.z*uDia.z;
    col += z2*vec3(1.0, 0.94, 0.84)*(16.0*exp(-d2/0.0035) + 1.5*exp(-d2/0.045) + 0.22*exp(-d2/0.42) + 1.1*exp(-l/0.012 - t/0.30) + 0.8*exp(-t/0.010 - l/0.38)); }
  gl_FragColor = vec4(col*uA*uOpacity, 1.0);
}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -1;
  q.userData.show = a => { q.visible = a > .003; m.uniforms.uA.value = a; };
  return q;
}
/* петли плазмы над активными областями: тонкие трубки вдоль магнитных дуг, по которым вещество стекает к ногам */
function sunLoops(o){
  o = o || {}; const per = o.per || 7, NU = 40, NV = 5, pos = [], nor = [], aU = [], aS = [], idx = [];
  const e = new THREE.Vector3(), up = new THREE.Vector3(), sd = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), tg = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
  let sN = 0; const rnd = () => { sN = (sN*16807 + 12345) % 2147483647; return sN/2147483647; }; sN = 4242;
  for (const [A, B, r, sep] of SUN_SPOTS.P) for (let k = 0; k < per; k++){
    e.copy(B).sub(A); c.copy(A).add(B).multiplyScalar(.5); up.copy(c).normalize(); sd.crossVectors(e, up).normalize();
    const f = k/(per - 1), span = .72 + .62*f + (rnd() - .5)*.16, H = sep*(.34 + .85*f)*(o.h || 1)*(.85 + .3*rnd()), tilt = (rnd() - .5)*1.1, sh = (rnd() - .5)*r*1.6, w = (.0026 + .0022*rnd())*(o.w || 1), seed = rnd(), base = pos.length/3;
    const at = (t, v) => { const a = t*Math.PI; v.copy(c).addScaledVector(e, -.5*Math.cos(a)*span).addScaledVector(up, Math.sin(a)*H - .012).addScaledVector(sd, sh + tilt*Math.sin(a)*H); return v; };
    for (let i = 0; i <= NU; i++){ const t = i/NU; at(t, p); at(t + .002, q); tg.copy(q).sub(p).normalize(); n1.crossVectors(tg, sd).normalize(); n2.crossVectors(tg, n1);
      for (let j = 0; j < NV; j++){ const a = j/NV*TAU, x = Math.cos(a), y = Math.sin(a), nx = n1.x*x + n2.x*y, ny = n1.y*x + n2.y*y, nz = n1.z*x + n2.z*y;
        pos.push(p.x + nx*w, p.y + ny*w, p.z + nz*w); nor.push(nx, ny, nz); aU.push(t); aS.push(seed);
        if (i < NU){ const a0 = base + i*NV + j, a1 = base + i*NV + (j + 1) % NV; idx.push(a0, a1, a0 + NV, a1, a1 + NV, a0 + NV); } } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(aU, 1)); g.setAttribute("aS", new THREE.Float32BufferAttribute(aS, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uA: { value: 0 }, uOpacity: { value: 1 }, uTint: { value: new THREE.Vector3(...(o.tint || [1, .52, .20])) } },
    vertexShader: `attribute float aU, aS; varying float vU, vS, vF; void main(){ vU = aU; vS = aS; vec4 mv = modelViewMatrix*vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix*normal), normalize(-mv.xyz))); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uA, uOpacity; uniform vec3 uTint; varying float vU, vS, vF;
${S_DECL}
void main(){ float s = vU < 0.5 ? vU : 1.0 - vU;                                       // стекает от вершины к обеим ногам
  float fl = vn(vec3(s*9.0 + uTime*0.35, vS*40.0, uTime*0.05)), br = 0.5 + 0.5*sin(uTime*0.13 + vS*40.0);
  float a = (0.18 + 1.25*fl*fl)*(0.35 + 0.65*br)*(0.55 + 0.45*vF)*smoothstep(0.0, 0.05, s);
  gl_FragColor = vec4(mix(uTint, vec3(1.0, 0.82, 0.55), fl*0.5)*a*uA*uOpacity, 1.0); }` });
  const b = new THREE.Mesh(g, m); b.renderOrder = -1; b.frustumCulled = false;
  b.userData.show = a => { b.visible = a > .003; m.uniforms.uA.value = a; };
  return b;
}
/* диск Луны в затмении: чёрный, с чуть неровным краем (горы и долины — отсюда чётки Бейли) и слабым пепельным светом.
   uSh — сдвиг диска в долях радиуса; рисуется поверх Солнца и короны */
function eclipseMoon(){
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uSh: { value: new THREE.Vector2() }, uA: { value: 0 }, uOpacity: { value: 1 }, uTime: U.time },
    vertexShader: `uniform vec2 uSh; varying vec2 vP;
void main(){ vec3 c = (modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0)).xyz; float R = length((modelViewMatrix*vec4(1.0, 0.0, 0.0, 0.0)).xyz), d = length(c);
  float k = d/sqrt(max(d*d - R*R, d*d*0.05)); vec3 w = -c/d, u = normalize(cross(vec3(0.0, 1.0, 0.0), w)), v = cross(w, u);
  vP = position.xy*1.03; gl_Position = projectionMatrix*vec4(c + (u*(vP.x + uSh.x) + v*(vP.y + uSh.y))*R*k, 1.0); }`,
    fragmentShader: `uniform float uA, uOpacity; varying vec2 vP;
${S_DECL}
void main(){ float r = length(vP); vec2 e = vP/max(r, 1e-4);
  float lim = 1.0 + 0.007*(vn(vec3(e*22.0, 1.0)) - 0.5) + 0.004*(vn(vec3(e*70.0, 4.0)) - 0.5), w = fwidth(r)*1.2;
  float a = 1.0 - smoothstep(lim - w, lim, r); if (a < 0.004) discard;
  float z = sqrt(max(0.0, 1.0 - r*r)), t = fbm(vec3(vP*2.6, z*2.6)), t2 = fbm(vec3(vP*9.0, z*9.0));
  vec3 c = vec3(0.0055, 0.0068, 0.0105)*(0.35 + 1.0*smoothstep(0.38, 0.62, t) + 0.35*t2)*(0.55 + 0.45*z);
  gl_FragColor = vec4(c, a*uA*uOpacity); }` });
  m.extensions.derivatives = true;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -.5;
  q.userData.show = a => { q.visible = a > .003; m.uniforms.uA.value = a; };
  return q;
}
/* звезда целиком — для «Масштабов» и «Полёта»: та же поверхность, цвет по классу звезды. gran — размер зёрен: у гигантов ячейки исполинские */
function starBody(col, gran, o){
  o = o || {}; const c = new THREE.Color(col), warm = c.r >= c.b, g = new THREE.Group();
  const C1 = [c.r, c.g, c.b], E1 = o.sun ? [1, .33, .06] : warm ? [c.r*.95, c.g*.48, c.b*.28] : [c.r*.50, c.g*.66, c.b*.95];
  const b = sunMesh({ col: o.sun ? null : C1, edge: E1, gran, spots: !!o.sun, gain: o.gain || 1.15 }), l = sunLimb({ ext: 2.2, rim: o.sun ? .8 : 0, prom: o.sun ? 1 : 0, cor: o.cor != null ? o.cor : .5, tint: warm ? [c.r, c.g*.72, c.b*.5] : C1 });
  g.add(b, l); g.userData.show = a => { b.userData.show(a); l.userData.show(a); }; g.userData.show(1); return g;
}
