/* ---------- Чёрная дыра в центре Галактики (ветка станции IV) ----------
   Полноэкранный трассировщик лучей. Каждый пиксель — фотон, который мы пускаем из камеры назад во времени
   по световой геодезической Шварцшильда. Единицы: радиус Шварцшильда rs = 1, фотонная сфера 1,5,
   последняя устойчивая орбита (ISCO) 3. Уравнение фотона в декартовой форме: x'' = −1,5·h²·x / r⁵,
   h = |x × x'| сохраняется — это точная замена геодезической, а не «ньютонова» подделка.
   Что видно благодаря этому само собой, без рисования: тень, фотонное кольцо, верхняя и нижняя
   половины диска, загнутые над и под тенью, и вторичное изображение изнанки диска.
   Доплер: газ слева летит на нас и ярче, справа — от нас и краснее; плюс гравитационное покраснение.
   Рендерится в уменьшенную текстуру (дорого), на экран выводится квадом в mscene поверх сцены. */
const BH = (() => {
  const RIN = 2.6, ROUT = 15.0, RB = 24.0;
  const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FS = `
precision highp float;
uniform vec2 uOff; uniform float uTime, uGasT, uTan, uAsp, uHotA, uDark, uExp;
uniform vec3 uCam, uFwd, uRight, uUp, uHot; uniform vec2 uJit; uniform float uSk, uTq;
varying vec2 vUv;
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f);
  return mix(mix(mix(h31(i), h31(i + vec3(1.0,0.0,0.0)), f.x), mix(h31(i + vec3(0.0,1.0,0.0)), h31(i + vec3(1.0,1.0,0.0)), f.x), f.y),
             mix(mix(h31(i + vec3(0.0,0.0,1.0)), h31(i + vec3(1.0,0.0,1.0)), f.x), mix(h31(i + vec3(0.0,1.0,1.0)), h31(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z); }
float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a*n3(p); p = p*2.07 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
float fbm2(vec3 p){ return 0.62*n3(p) + 0.38*n3(p*2.3 + vec3(4.1, 1.3, 7.7)); }
// цвет чёрного тела по трём длинам волн (формула Планка), нормированный по зелёному
vec3 planck(float T){ vec3 l = vec3(0.61, 0.55, 0.465); vec3 I = 1.0/(l*l*l*l*l*(exp(14388.0/(l*T)) - 1.0)); return I/max(I.g, 1e-9); }
// небо вокруг Стрельца A*: ядерное звёздное скопление — самое плотное звёздное поле Галактики — и пыль
vec3 sky(vec3 d){
  vec3 nG = normalize(vec3(0.28, 1.0, -0.2));
  float b = dot(d, nG);
  float band = exp(-b*b*9.0);
  float dust = fbm(d*5.0 + 3.0);
  band *= uSk;                              // у далёкого квазара нет нашей галактической полосы
  vec3 col = vec3(0.10, 0.055, 0.035)*band*(0.25 + 0.75*smoothstep(0.42, 0.72, dust)) + vec3(0.012, 0.010, 0.014)*(0.35 + 0.65*uSk);
  for (int k = 0; k < 2; k++){
    float sc = k == 0 ? 60.0 : 150.0;
    vec3 q = d*sc, id = floor(q), f = fract(q) - 0.5;
    float h = h31(id + float(k)*17.0);
    float thr = k == 0 ? 0.90 - 0.10*band : 0.80 - 0.25*band;
    if (h > thr){
      vec3 o = vec3(h31(id + 1.3), h31(id + 2.7), h31(id + 5.1)) - 0.5;
      float dd = length(f - o*0.55);
      float br = exp(-dd*dd*(k == 0 ? 160.0 : 380.0))*(0.35 + 0.65*h31(id + 7.0))*(k == 0 ? 1.5 : 0.7);
      col += mix(vec3(1.0, 0.72, 0.52), vec3(0.78, 0.86, 1.0), h31(id + 9.0))*br;
    }
  }
  return col;
}
// узор газа: вытянутые вдоль орбиты волокна и сгустки. Угол подаётся через cos/sin — шва на φ = π нет
float gas(float r, float a, float s){
  vec3 q = vec3(cos(a)*2.6, sin(a)*2.6, log(r)*6.5 + s);
  q += (vec3(n3(q*0.8 + 7.0), n3(q*0.8 + 3.0), n3(q*0.8 + 11.0)) - 0.5)*1.5;   // завихрения
  float n = fbm(q);
  float fine = n3(vec3(cos(a)*11.0, sin(a)*11.0, log(r)*30.0 + s*1.7));
  return smoothstep(0.32, 0.80, n)*(0.5 + 0.5*fine);
}
float omega(float r){ return 1.35*sqrt(0.5/(r*r*r)); }   // кеплерова угловая скорость, ускоренная для глаза
// Дифференциальное вращение за минуту скрутило бы любой узор в тонкие кольца. Поэтому узор несут два
// слоя со сдвигом фазы на полпериода: каждый живёт один период и уступает место другому (flow map)
float gasFlow(float r, float phi, float s){
  const float P = 30.0;
  float f1 = fract(uGasT/P), f2 = fract(uGasT/P + 0.5), w1 = 1.0 - abs(2.0*f1 - 1.0);
  float om = omega(r);
  return gas(r, phi - om*f1*P, s)*w1 + gas(r, phi - om*f2*P, s + 5.3)*(1.0 - w1);
}
float prof(float r){ return pow(3.0/r, 0.75)*pow(max(1.0 - sqrt(RIN_/r), 0.0), 0.25)*2.1; }
vec4 disk(vec3 p, vec3 dir){
  float r = length(p.xz);
  if (r < RIN_ || r > ROUT_) return vec4(0.0);
  float phi = atan(p.z, p.x);
  float dens = gasFlow(r, phi, 0.0);
  float hot = uHotA*exp(-dot(p - uHot, p - uHot)/3.2);            // газ под курсором разогревается
  dens = min(1.0, dens*(1.0 + 0.5*hot) + 0.10*hot);
  float edge = smoothstep(RIN_, RIN_ + 0.7, r)*(1.0 - smoothstep(8.0, ROUT_, r));
  float v = min(sqrt(0.5/(r - 1.0)), 0.75);
  vec3 tang = normalize(vec3(-p.z, 0.0, p.x));
  float cosT = dot(tang, -normalize(dir));
  float g = sqrt(1.0 - 1.0/r)*sqrt(1.0 - v*v)/(1.0 - v*cosT);    // доплер + гравитационное покраснение
  float pr = prof(r);
  float Tk = clamp((2100.0 + 4000.0*pr)*uTq*g*(1.0 + 0.3*hot), 1500.0, 6900.0*uTq);
  float br = (0.45 + 1.9*pr*pr)*pow(g, 2.6)*(1.0 + 4.2*hot);
  float al = clamp(dens*1.35, 0.0, 0.96)*edge;
  // пыль: плотные холодные сгустки не светятся, а темнеют бурым — как прожилки в настоящем газе
  float dust = smoothstep(0.55, 0.82, n3(vec3(cos(phi - omega(r)*uGasT*0.5)*5.0, sin(phi - omega(r)*uGasT*0.5)*5.0, log(r)*14.0)))*(1.0 - 0.8*hot);
  vec3 c = mix(planck(Tk)*br, vec3(0.30, 0.15, 0.08)*br*0.35, dust*0.85);
  return vec4(c*al, al);
}
void main(){
  vec2 q = (vUv + uJit)*2.0 - 1.0 - uOff;
  vec3 dir = normalize(uFwd + q.x*uTan*uAsp*uRight + q.y*uTan*uUp);
  vec3 pos = uCam;
  vec3 acc = vec3(0.0); float trans = 1.0, hole = 0.0;
  // вне сферы RB лучи почти прямые: доводим их до неё сразу; те, что проходят мимо, лишь чуть отклоняем
  if (dot(pos, pos) > RB_*RB_){
    float tc = -dot(pos, dir); vec3 cp = pos + dir*tc; float b = length(cp);
    if (tc < 0.0 || b > RB_){
      dir = normalize(dir - cp/b*(2.0/max(b, 1.5)));
      gl_FragColor = vec4(sky(dir)*(1.0 - uDark), 1.0); return;
    }
    pos += dir*(tc - sqrt(RB_*RB_ - b*b));
  }
  vec3 hv = cross(pos, dir); float h2 = dot(hv, hv);
  for (int i = 0; i < 220; i++){
    float r2 = dot(pos, pos), r = sqrt(r2);
    if (r < 1.0){ hole = 1.0; break; }
    float dt = clamp(0.05*r, 0.02, 1.4);
    vec3 nd = dir - 1.5*h2*pos/(r2*r2*r)*dt;
    vec3 np = pos + nd*dt;
    if (pos.y*np.y < 0.0){
      vec3 hp = mix(pos, np, pos.y/(pos.y - np.y));
      vec4 dc = disk(hp, nd);
      acc += trans*dc.rgb; trans *= 1.0 - dc.a;
    }
    // объём: пушистые облака над и под диском — светятся слабо и заслоняют то, что за ними
    float rr = length(pos.xz);
    if (rr > 2.4 && rr < 16.0){
      float H = 0.05 + 0.055*rr, vy = pos.y/H, env = exp(-vy*vy);
      if (env > 0.03){
        float ph = atan(pos.z, pos.x) - omega(rr)*uGasT*0.35;
        float c = fbm2(vec3(cos(ph)*3.4, sin(ph)*3.4, log(rr)*5.0) + vec3(0.0, pos.y*2.2, 0.0));
        float hot = uHotA*exp(-dot(pos - uHot, pos - uHot)/4.0);
        float dens = env*smoothstep(0.42, 0.85, c)*(1.0 - smoothstep(9.0, 16.0, rr))*smoothstep(2.4, 3.4, rr);
        float pr = prof(max(rr, RIN_ + 0.01));
        float step_ = dt*length(nd);
        acc += trans*vec3(1.0, 0.58, 0.32)*dens*(0.10 + 0.55*pr*pr)*(1.0 + 5.0*hot)*step_;
        trans *= exp(-dens*0.9*step_);
      }
    }
    pos = np; dir = nd;
    if (trans < 0.01) break;
    if (r > RB_ + 1.0 && dot(pos, dir) > 0.0) break;
  }
  if (hole < 0.5) acc += trans*sky(normalize(dir));
  acc *= uExp;
  vec3 col = acc/(1.0 + 0.28*acc);
  // v235: не-число (на некоторых видеокартах) помечаем прозрачностью: при накоплении такую точку возьмём у соседей, иначе она расползается чёрным квадратом
  float ok = 1.0;
#if __VERSION__ >= 300
  uvec3 bt = floatBitsToUint(col) & 0x7f800000u; if (bt.x == 0x7f800000u || bt.y == 0x7f800000u || bt.z == 0x7f800000u) ok = 0.0;
#endif
  gl_FragColor = ok > 0.5 ? vec4(col*(1.0 - uDark), 1.0) : vec4(0.0);
}`.replace(/RIN_/g, RIN.toFixed(2)).replace(/ROUT_/g, ROUT.toFixed(2)).replace(/RB_/g, RB.toFixed(2));

  const U = { uOff:{value:new THREE.Vector2()}, uJit:{value:new THREE.Vector2()}, uSk:{value:1}, uTq:{value:1}, uTime:{value:0}, uGasT:{value:0}, uTan:{value:.36}, uAsp:{value:1},
              uHotA:{value:0}, uDark:{value:0}, uExp:{value:1}, uCam:{value:new THREE.Vector3()}, uFwd:{value:new THREE.Vector3()},
              uRight:{value:new THREE.Vector3()}, uUp:{value:new THREE.Vector3()}, uHot:{value:new THREE.Vector3(9, 0, 0)} };
  const mat = new THREE.ShaderMaterial({ uniforms:U, vertexShader:VS, fragmentShader:FS, depthTest:false, depthWrite:false });
  const bscene = new THREE.Scene(), bcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); bq.frustumCulled = false; bscene.add(bq);
  // вывод: премультиплицированная альфа — яркое ложится поверх ядра галактики, тёмное гасит её не сразу
  const OU = { uTex:{value:null}, uVis:{value:0}, uCov:{value:0}, uGn:{value:1} };   // uGn — выдержка: в буфере HDR свет диска не упирается в потолок
  const out = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:OU, vertexShader:VS,
    fragmentShader:`uniform sampler2D uTex; uniform float uVis, uCov, uGn; varying vec2 vUv;
      void main(){ vec3 c = texture2D(uTex, vUv).rgb*uGn; gl_FragColor = vec4(c*uVis, uCov); }`,
    transparent:true, depthTest:false, depthWrite:false, blending:THREE.CustomBlending,
    blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor }));
  out.frustumCulled = false; out.renderOrder = 999; out.visible = false; mscene.add(out);

  // Трассировка дорогая, поэтому считается в уменьшенном буфере (v193: размер подбирается по времени видеокарты),
  // а чёткость набирается за несколько кадров: луч каждый раз чуть сдвигается внутри пикселя, и кадры
  // складываются в буфер покрупнее. Пока камера летит, складываем меньше — иначе картинка «поплывёт».
  const SMAX = mobile ? .42 : .88, SMIN = .2; let pace = .016, ups = 0;      // v240: на сильной карте дыра считается почти в полный размер экрана (было .6)
  let rt = null, rw = 0, rh = 0, scale = 0, gasT = 0, hA = null, hB = null, fresh = true, fr = 0, BT = null, ms = [], tCh = 0, forcedScale = 0;
  const dbs = new THREE.Vector2(), pCam = new THREE.Vector3(), pUp = new THREE.Vector3(); let pTan = 0, pOx = 0, pOy = 0, still = 0;
  const AU = { uNew:{value:null}, uOld:{value:null}, uJ:{value:new THREE.Vector2()}, uSz:{value:new THREE.Vector2()}, uK:{value:1}, uMv:{value:1} };
  const ascene = new THREE.Scene(), aq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:AU, vertexShader:VS, depthTest:false, depthWrite:false,
    fragmentShader:`uniform sampler2D uNew, uOld; uniform vec2 uJ, uSz; uniform float uK, uMv; varying vec2 vUv;
      void main(){ vec2 p = vUv*uSz - uJ, i = floor(p) + 0.5, d = p - i;
        vec4 a = texture2D(uNew, i/uSz), b = texture2D(uNew, p/uSz); if (min(a.a, b.a) < 0.999){ vec4 s = vec4(0.0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec4 t = texture2D(uNew, (i + vec2(float(x), float(y)))/uSz); if (t.a > 0.999) s += t; } a = b = s.a > 0.0 ? s/s.a : vec4(0.0); }
        vec3 near = a.rgb, soft = b.rgb;
        float k = mix(uK*exp(-dot(d, d)*8.0), uK, uMv);
        gl_FragColor = vec4(mix(texture2D(uOld, vUv).rgb, mix(near, soft, uMv), k), 1.0); }` }));
  aq.frustumCulled = false; ascene.add(aq);
  const ACC_F = aq.material.fragmentShader;
  const halt = (i, b) => { let f = 1, r = 0; while (i > 0){ f /= b; r += f*(i % b); i = Math.floor(i/b); } return r; };
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false, type: film && film.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
  function ensureRT(){
    renderer.getDrawingBufferSize(dbs);
    const full = dbs.x*dbs.y;
    if (!scale) scale = Math.min(SMAX, Math.max(SMIN, Math.sqrt(6.4e5/full)));
    const sc = forcedScale || scale, w = Math.max(64, Math.round(dbs.x*sc)), h = Math.max(64, Math.round(dbs.y*sc));
    if (rt && w === rw && h === rh) return;
    for (const t of [rt, hA, hB]) if (t) t.dispose();
    const k2 = Math.min(1, 1.7*sc)/sc;
    rw = w; rh = h; rt = target(w, h); hA = target(Math.round(w*k2), Math.round(h*k2)); hB = target(Math.round(w*k2), Math.round(h*k2)); fresh = true;
    AU.uSz.value.set(w, h); OU.uGn.value = film && film.hdr ? 1.45 : 1;
  }
  // на встроенных видеокартах держим около 20 мс на кадр, на мощных — полный размер
  function tune(v){
    ms.push(v); if (ms.length > 7) ms.shift(); const now = performance.now();
    const g = ms.slice().sort((a, b) => a - b)[ms.length >> 1]; bhMs = g;
    if (ms.length < 5 || now - tCh < 900 || forcedScale) return;
    if (g > 24 && pace > .0195 && scale > SMIN){ scale = Math.max(SMIN, scale*Math.sqrt(19/g)); ms = []; tCh = now; }
    else if (g < 7 && scale < SMAX){ scale = Math.min(SMAX, scale*Math.min(1.3, Math.sqrt(12/Math.max(1, g)))); ms = []; tCh = now; }
    else if (pace < .0178 && now - tCh > 3500 && ups < 4 && scale < SMAX){ ups++; scale = Math.min(SMAX, scale*1.16); ms = []; tCh = now; }      // кадры ровные, а счётчик завышен: карта спит на низкой частоте
  }
  let slow = 0;
  // камера: сферические координаты вокруг дыры, небольшой крен — диск ложится по диагонали кадра
  const cam = { pos:new THREE.Vector3(), fwd:new THREE.Vector3(), right:new THREE.Vector3(), up:new THREE.Vector3() };
  const Y = new THREE.Vector3(0, 1, 0), tq = new THREE.Vector3();
  function setCam(R, el, az, roll, aimDown){
    cam.pos.set(R*Math.cos(el)*Math.sin(az), R*Math.sin(el), R*Math.cos(el)*Math.cos(az));
    tq.set(0, -aimDown*R, 0);
    cam.fwd.copy(tq).sub(cam.pos).normalize();
    cam.right.crossVectors(cam.fwd, Y).normalize();
    cam.up.crossVectors(cam.right, cam.fwd).normalize();
    if (roll){ const c = Math.cos(roll), s = Math.sin(roll);
      tq.copy(cam.right).multiplyScalar(c).addScaledVector(cam.up, s);
      cam.up.multiplyScalar(c).addScaledVector(cam.right, -s); cam.right.copy(tq); }
  }
  // Тот же фотон на процессоре — для курсора: куда он упадёт на диске или уйдёт ли под горизонт.
  // Шаг и уравнение совпадают с шейдером, поэтому разогрев встаёт ровно под курсор — и на основном
  // изображении газа, и на его линзовых копиях над и под тенью
  const tp = new THREE.Vector3(), td = new THREE.Vector3(), tn = new THREE.Vector3(), th = new THREE.Vector3();
  function pick(qx, qy){
    td.copy(cam.fwd).addScaledVector(cam.right, qx*U.uTan.value*U.uAsp.value).addScaledVector(cam.up, qy*U.uTan.value).normalize();
    tp.copy(cam.pos);
    if (tp.lengthSq() > RB*RB){
      const tc = -tp.dot(td); th.copy(tp).addScaledVector(td, tc); const b = th.length();
      if (tc < 0 || b > RB) return { hole:false, hit:null };
      tp.addScaledVector(td, tc - Math.sqrt(RB*RB - b*b));
    }
    th.crossVectors(tp, td); const h2 = th.lengthSq();
    for (let i = 0; i < 400; i++){
      const r2 = tp.lengthSq(), r = Math.sqrt(r2);
      if (r < 1) return { hole:true, hit:null };
      const dt = clamp(.05*r, .02, 1.4), k = -1.5*h2/(r2*r2*r)*dt;
      td.addScaledVector(tp, k);
      tn.copy(tp).addScaledVector(td, dt);
      if (tp.y*tn.y < 0){
        const hp = tp.clone().lerp(tn, tp.y/(tp.y - tn.y)), rr = Math.hypot(hp.x, hp.z);
        if (rr > RIN && rr < ROUT) return { hole:false, hit:hp };
      }
      tp.copy(tn);
      if (r > RB + 1 && tp.dot(td) > 0) break;
    }
    return { hole:false, hit:null };
  }
  const hotT = new THREE.Vector3(9, 0, 0);
  let hoverHole = false;
  // o: { vis, cov, R, el, az, roll, aim, tan, dark, off:[x,y], ndc:[x,y], pointer, dt, T }
  function update(o){
    const on = o.vis > .003;
    out.visible = on;
    hoverHole = false;
    if (!on){ U.uHotA.value = 0; fresh = true; return { hole:false, disk:false, on:false }; }
    if (!BT) BT = KADR.timer(renderer);
    // где время видеокарты узнать нельзя — судим по долгим кадрам подряд
    pace += (Math.min(.06, o.dt) - pace)*.05; if (!BT.ok){ slow = o.dt > .034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50 && scale > .3){ scale *= .82; slow = 0; } }
    ensureRT();
    gasT += o.dt;
    setCam(o.R, o.el, o.az, o.roll, o.aim || 0);
    U.uCam.value.copy(cam.pos); U.uFwd.value.copy(cam.fwd); U.uRight.value.copy(cam.right); U.uUp.value.copy(cam.up);
    U.uTan.value = o.tan; U.uAsp.value = W/H; U.uOff.value.set(o.off[0], o.off[1]);
    U.uTime.value = o.T; U.uGasT.value = gasT; U.uDark.value = o.dark || 0;
    // вблизи диск заполняет весь кадр: как глаз и камера, прикрываем диафрагму, иначе кадр выгорает в белое
    U.uExp.value = .5 + .5*smooth(2.5, 16, o.R);
    let disk = false;
    if (o.pointer){
      const pk = pick(o.ndc[0] - o.off[0], o.ndc[1] - o.off[1]);
      hoverHole = pk.hole;
      if (pk.hit){ disk = true; hotT.copy(pk.hit); }
    }
    U.uHot.value.lerp(hotT, Math.min(1, o.dt*6));
    U.uHotA.value += ((disk ? 1 : 0) - U.uHotA.value)*Math.min(1, o.dt*(disk ? 1.6 : .9));
    OU.uVis.value = o.vis; OU.uCov.value = o.cov;
    const prevRT = renderer.getRenderTarget();
    // сдвиг внутри пикселя и доля нового кадра: камера стоит — копим, летит — почти сразу показываем новый
    const mv = pCam.distanceTo(cam.pos)/Math.max(1, o.R)*60 + pUp.distanceTo(cam.up)*60 + Math.abs(pTan - o.tan)*60 + (Math.abs(pOx - o.off[0]) + Math.abs(pOy - o.off[1]))*30;
    pCam.copy(cam.pos); pUp.copy(cam.up); pTan = o.tan; pOx = o.off[0]; pOy = o.off[1];
    still += ((mv < .05 ? 1 : 0) - still)*.2; const mvK = 1 - still;
    fr = (fr + 1) % 16; const jx = halt(fr + 1, 2) - .5, jy = halt(fr + 1, 3) - .5;
    U.uJit.value.set(jx/rw*(1 - mvK), jy/rh*(1 - mvK)); AU.uJ.value.set(jx*(1 - mvK), jy*(1 - mvK));
    BT.poll(); if (fr % 3 === 0) BT.begin(tune);
    renderer.setRenderTarget(rt); renderer.render(bscene, bcam); BT.end();
    AU.uNew.value = rt.texture; AU.uOld.value = hA.texture; AU.uMv.value = fresh ? 1 : mvK; AU.uK.value = fresh ? 1 : .16 + .6*mvK; fresh = false;
    renderer.setRenderTarget(hB); renderer.render(ascene, bcam); { const t = hA; hA = hB; hB = t; }
    OU.uTex.value = hA.texture;
    renderer.setRenderTarget(prevRT);
    return { hole:hoverHole, disk, on:true };
  }
  /* v206: та же дыра для чужого холста (TON 618 в «Атласе чудес»): свой буфер, то же накопление кадров.
     draw(o): R — расстояние в радиусах горизонта, el, az, half — половина высоты кадра в тех же радиусах, off — сдвиг центра, w, h — буфер кадра, cap — предел пикселей */
  function view(R3, hdr){
    const u = {}; for (const k in U){ const v = U[k].value; u[k] = { value: v && v.clone ? v.clone() : v }; } u.uSk.value = 0; u.uTq.value = 1.35; u.uHotA.value = 0;
    const au = { uNew:{value:null}, uOld:{value:null}, uJ:{value:new THREE.Vector2()}, uSz:{value:new THREE.Vector2()}, uK:{value:1}, uMv:{value:1} };
    const mk = (f, uu) => new THREE.ShaderMaterial({ uniforms:uu, vertexShader:VS, fragmentShader:f, depthTest:false, depthWrite:false }), m = mk(FS, u), am = mk(ACC_F, au);
    const T = () => new THREE.WebGLRenderTarget(8, 8, { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
    const r0 = T(); let a = T(), b = T(), n = 0, gt = 0, pk = null, st = 0;
    const show = new THREE.ShaderMaterial({ uniforms:{ uTex:{ value:null }, uGn:{ value: hdr ? 1.45 : 1 }, uD:{ value:new THREE.Vector2() } }, depthTest:false, depthWrite:false, transparent:true,
      vertexShader:`varying vec2 vUv; void main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader:`uniform sampler2D uTex; uniform float uGn; uniform vec2 uD; varying vec2 vUv; void main(){ float k = (1.0 - uD.x*(1.0 - smoothstep(0.20, 0.46, vUv.x)))*(1.0 - uD.y*(1.0 - smoothstep(0.40, 0.62, vUv.y)))*mix(1.0, (0.30 + 0.70*smoothstep(0.02, 0.24, vUv.y))*(0.30 + 0.70*smoothstep(1.0, 0.86, vUv.y)), max(uD.x, uD.y)); gl_FragColor = vec4(texture2D(uTex, vUv).rgb*uGn*k, 1.0); }` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), show); mesh.frustumCulled = false; mesh.renderOrder = 1;
    return { mesh, draw(o){
        const f = Math.min(.75, Math.sqrt(o.cap/(o.w*o.h))), w = Math.max(16, Math.round(o.w*f)), h = Math.max(16, Math.round(o.h*f)); let nw = false;
        if (r0.width !== w || r0.height !== h){ const k = Math.min(1, 1.7*f)/f; r0.setSize(w, h); a.setSize(Math.round(w*k), Math.round(h*k)); b.setSize(Math.round(w*k), Math.round(h*k)); au.uSz.value.set(w, h); nw = true; }
        const ce = Math.cos(o.el), P = u.uCam.value.set(o.R*ce*Math.sin(o.az), o.R*Math.sin(o.el), o.R*ce*Math.cos(o.az)); u.uFwd.value.copy(P).multiplyScalar(-1).normalize(); u.uRight.value.crossVectors(u.uFwd.value, Y).normalize(); u.uUp.value.crossVectors(u.uRight.value, u.uFwd.value).normalize();
        if (o.dim) show.uniforms.uD.value.set(o.dim[0], o.dim[1]);   // под панелью текста газ тусклее
        gt += o.dt; u.uGasT.value = gt; u.uTan.value = o.half/o.R; u.uAsp.value = o.w/o.h; u.uOff.value.set(o.off[0], o.off[1]); u.uExp.value = o.exp || 1;
        const key = [o.el, o.az, Math.log(o.half), o.off[0], o.off[1]], mv = pk ? key.reduce((s, v, i) => s + Math.abs(v - pk[i]), 0)*60 : 9; pk = key; st += ((mv < .09 ? 1 : 0) - st)*.2; const mk_ = 1 - st;
        n = (n + 1) % 16; const jx = (halt(n + 1, 2) - .5)*st, jy = (halt(n + 1, 3) - .5)*st; u.uJit.value.set(jx/w, jy/h); au.uJ.value.set(jx, jy);
        V3D.pass(R3, m, r0); au.uNew.value = r0.texture; au.uOld.value = a.texture; au.uMv.value = nw ? 1 : mk_; au.uK.value = nw ? 1 : .16 + .6*mk_; V3D.pass(R3, am, b); const t = a; a = b; b = t; show.uniforms.uTex.value = a.texture; },
      free(){ [r0, a, b, m, am].forEach(x => x.dispose()); } };
  }
  // касание на тач-экране: курсора нет, поэтому проверяем точку в момент касания
  const holeAt = (x, y) => pick(x - U.uOff.value.x, y - U.uOff.value.y).hole;
  const setScale = v => { forcedScale = v; };
  return { update, view, holeAt, setScale, get hole(){ return hoverHole; }, get dbg(){ return { scale:+(forcedScale || scale).toFixed(3), w:rw, h:rh, ms:+bhMs.toFixed(1), still:+still.toFixed(2) }; } };
})();

