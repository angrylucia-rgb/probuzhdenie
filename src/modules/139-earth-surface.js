/* ---------- v195: настоящая Земля ----------
   Дневная поверхность — NASA Blue Marble (январь 2004), огни городов — NASA Black Marble (2016) ●: сжатые копии в maps/.
   Облака — свои: шум, который перенёс условный ветер (западный перенос, пассаты, циклоны закручены по полушариям) ○.
   Свет один: день, сумеречная кромка, ночь с огнями; блик Солнца — только на воде и только там, где нет облаков;
   атмосфера — тонкая голубая кромка, у терминатора рыжая.
   Карты грузятся, когда Земля впервые нужна; до того (или если не загрузились) остаётся точечный глобус.          */
// большие карты — только там, где их видно и где хватает памяти
const MAPS_BIG = () => renderer.capabilities.maxTextureSize >= 4096 && Math.min(innerWidth, innerHeight)*Math.min(devicePixelRatio || 1, 2) > 700 && !(navigator.deviceMemory && navigator.deviceMemory < 4);
const EMAP = (() => {
  const T = {}; let st = 0, left = 3, at = 0;
  function load(k, src, fmt){
    const im = new Image(); im.decoding = "async";
    im.onload = () => { const go = () => { const t = new THREE.Texture(im, undefined, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping); t.format = fmt; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; T[k] = t;
      try { renderer.initTexture(t); } catch (e){ /* загрузится при первом кадре */ }
      if (!--left){ st = 2; at = performance.now(); } }; im.decode ? im.decode().then(go, go) : go(); };
    im.onerror = () => { st = -1; }; im.src = src;
  }
  return { want(){ if (st) return; st = 1; load("day", MAPS_BIG() ? "maps/earth-day-4096.webp" : "maps/earth-day-2048.webp", THREE.RGBFormat); load("night", "maps/earth-lights.webp", THREE.LuminanceFormat); load("cloud", "maps/earth-clouds.webp", THREE.LuminanceFormat); },
    // 0…1: карты готовы и плавно проявились
    get k(){ return st === 2 ? Math.min(1, (performance.now() - at)/900) : 0; }, get on(){ return st === 2; }, T };
})();
/* o: { sun: Vector3 — направление на Солнце, view — оно задано в осях экрана (иначе — в мире), atm — сила атмосферы } */
function earthBody(o){
  o = o || {}; const g = new THREE.Group(), sun = o.sun || new THREE.Vector3(-.72, .34, .60), sv = new THREE.Vector3();
  const U0 = { uSun: { value: sv }, uA: { value: 0 }, uOpacity: { value: 1 }, uTime: U.time };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
    uniforms: Object.assign({ uRay: U.ray, uDay: { value: MAP0 }, uNight: { value: MAP0 }, uCloud: { value: MAP0 }, uDr: { value: 0 }, uCl: { value: 1 }, uLt: { value: o.lights || 1 } }, U0),
    vertexShader: BODY_VS,
    fragmentShader: `uniform sampler2D uDay, uNight, uCloud; uniform vec3 uSun; uniform float uA, uOpacity, uTime, uDr, uCl, uLt; varying vec3 vObj; varying vec3 vNv; varying vec3 vPv;
${S_DECL}
// широта и долгота; у линии перемены дат берём ту запись долготы, что не рвётся, — иначе шов на карте
vec2 uvOf(vec3 n){ float a = atan(n.x, n.z)/6.2831853 + 0.5, b = fract(a + 0.5) - 0.5; return vec2(fwidth(a) < fwidth(b) + 0.0005 ? a : b, asin(clamp(n.y, -1.0, 1.0))/3.1415927 + 0.5); }
vec3 turn(vec3 n, float a){ float c = cos(a), s = sin(a); return vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z); }
void main(){
  vec3 n = normalize(vObj), N = normalize(vNv), V = normalize(-vPv), L = uSun; float ndl = dot(N, L);
  vec3 lo = normalize(n + 0.0*V);
  vec3 c = texture2D(uDay, uvOf(n)).rgb;
  float water = smoothstep(0.18, 0.46, (c.b - c.r)/(c.b + 0.02))*(1.0 - smoothstep(0.50, 0.75, c.r));
  vec3 land = pow(c, vec3(1.12))*1.10, sea = vec3(0.012, 0.044, 0.110) + c*vec3(0.12, 0.30, 0.36);
  vec3 s = mix(land, sea, water);
  // облака и их тень: вторая выборка сдвинута к Солнцу
  vec3 cn = turn(n, uDr), Lo = turn(normalize(L*mat3(normalMatrixF)), uDr);
  float cl = texture2D(uCloud, uvOf(cn)).r, cs = texture2D(uCloud, uvOf(normalize(cn + (Lo - cn*dot(Lo, cn))*0.010))).r;
  cl = clamp(cl*(0.80 + 0.40*vn(cn*95.0)), 0.0, 1.0)*uCl; cs *= uCl;
  float d = smoothstep(-0.12, 0.16, ndl)*(0.10 + 0.95*pow(max(ndl, 0.0), 0.75));
  vec3 warm = mix(vec3(1.0, 0.58, 0.34), vec3(1.0, 0.97, 0.92), smoothstep(-0.04, 0.26, ndl));      // у терминатора свет рыжеет
  vec3 col = s*warm*d*1.25*(1.0 - 0.50*cs*(1.0 - cl));
  // блик на воде: узкое ядро и широкая дорожка
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), rip = 0.85 + 0.30*vn(n*180.0);
  col += water*(1.0 - cl)*(1.0 - 0.6*cs)*smoothstep(0.0, 0.25, ndl)*vec3(1.0, 0.86, 0.64)*(0.85*pow(nh, 220.0*rip) + 0.16*pow(nh, 34.0) + 0.05*pow(nh, 7.0));
  col = mix(col, warm*d*1.12*(0.86 + 0.5*clamp(cl - cs, -0.35, 0.35)), cl*0.94);
  // ночь: огни городов сквозь облака приглушены
  float nt = 1.0 - smoothstep(-0.16, 0.06, ndl), ci = texture2D(uNight, uvOf(n)).r;
  col += nt*uLt*(1.0 - 0.78*cl)*(vec3(1.0, 0.66, 0.30)*ci*1.5 + vec3(1.0, 0.90, 0.72)*ci*ci*2.2) + nt*uLt*(s*vec3(0.050, 0.064, 0.105) + vec3(0.012, 0.016, 0.028)*cl + vec3(0.0012, 0.0018, 0.0036));
  // воздух: голубая дымка к краю диска, тонкая рыжая полоса сумерек
  float mu = max(dot(N, V), 0.0), fr = pow(1.0 - mu, 2.6), dy = smoothstep(-0.18, 0.42, ndl);
  col = mix(col, vec3(0.20, 0.44, 0.95)*(0.12 + dy), clamp(0.10*dy + 0.72*fr*dy, 0.0, 0.85));
  col += vec3(1.0, 0.36, 0.12)*exp(-pow((ndl - 0.02)/0.10, 2.0))*(0.018 + 0.30*fr);
  gl_FragColor = vec4(col, uA*uOpacity);
}` });
  m.extensions.derivatives = true;
  // матрица нормалей нужна и во фрагментном шейдере (свет — в осях карты)
  m.vertexShader = m.vertexShader.replace("void main(){", "varying vec3 vM0, vM1, vM2; void main(){ vM0 = normalMatrix[0]; vM1 = normalMatrix[1]; vM2 = normalMatrix[2];");
  m.fragmentShader = m.fragmentShader.replace("varying vec3 vPv;", "varying vec3 vPv; varying vec3 vM0, vM1, vM2;").replace("mat3(normalMatrixF)", "mat3(vM0, vM1, vM2)").replace("  vec3 lo = normalize(n + 0.0*V);\n", "");
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80), m); b.renderOrder = -2;
  // кромка атмосферы — четырёхугольник, повёрнутый к камере (как край Солнца)
  const am = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ uK: { value: o.atm || 1 } }, U0),
    vertexShader: `varying vec2 vP; varying vec3 vU, vV;
void main(){ vec3 c = (modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0)).xyz; float R = length((modelViewMatrix*vec4(1.0, 0.0, 0.0, 0.0)).xyz), d = length(c), k = d/sqrt(max(d*d - R*R, d*d*0.02));
  vec3 w = -c/d; vU = normalize(cross(vec3(0.0, 1.0, 0.0), w)); vV = cross(w, vU); vP = position.xy*1.32; gl_Position = projectionMatrix*vec4(c + (vU*vP.x + vV*vP.y)*R*k, 1.0); }`,
    fragmentShader: `uniform vec3 uSun; uniform float uA, uOpacity, uK; varying vec2 vP; varying vec3 vU, vV;
void main(){ float r = length(vP); if (r < 0.985 || r > 1.32) discard; float h = max(r - 1.0, 0.0), x = dot((vU*vP.x + vV*vP.y)/r, uSun), dy = smoothstep(-0.30, 0.45, x);
  vec3 col = (vec3(0.34, 0.62, 1.0)*exp(-h/0.0085)*0.85 + vec3(0.14, 0.38, 1.0)*(0.24*exp(-h/0.026) + 0.05*exp(-h/0.09)))*dy;
  col += vec3(1.0, 0.42, 0.16)*exp(-pow((x + 0.06)/0.16, 2.0))*exp(-h/0.012)*0.42;               // закатная дуга
  col += vec3(0.20, 0.62, 0.34)*exp(-pow((h - 0.016)/0.006, 2.0))*0.05*(1.0 - dy);                  // ночное свечение воздуха
  gl_FragColor = vec4(col*uK*uA*uOpacity*(1.0 - smoothstep(1.18, 1.31, r)), 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), am); q.frustumCulled = false; q.renderOrder = -1;
  g.add(b, q);
  b.onBeforeRender = (r, sc, cam) => { sv.copy(sun); if (!o.view) sv.transformDirection(cam.matrixWorldInverse); else sv.normalize(); m.uniforms.uDr.value = (U.time.value*.006) % TAU; };
  g.userData.u = m.uniforms; g.userData.dir = sun;
  // show(a): возвращает, насколько настоящая Земля уже видна (0 — карты ещё не загрузились)
  g.userData.show = a => { if (a > .003) EMAP.want(); const x = a*EMAP.k; g.visible = x > .003; if (!g.visible) return 0;
    if (m.uniforms.uDay.value === MAP0){ m.uniforms.uDay.value = EMAP.T.day; m.uniforms.uNight.value = EMAP.T.night; m.uniforms.uCloud.value = EMAP.T.cloud; }
    U0.uA.value = x; m.depthWrite = x > .85; return EMAP.k; };
  g.visible = false; g.userData.tit = true; return g;
}
