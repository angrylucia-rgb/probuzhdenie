/* ---------- анатомия по референсам: мышцы, органы, скелет с откликом на курсор ---------- */
const REF_FRAG = RL_F + `
uniform sampler2D uTex; uniform sampler2D uDat; uniform sampler2D uSoft; uniform float uOp; uniform float uT; uniform float uKind;
uniform float uId0; uniform float uH0; uniform float uFx0; uniform vec3 uP0;
uniform float uId1; uniform float uH1; uniform float uFx1; uniform vec3 uP1;
uniform vec2 uCur; uniform vec2 uTx; uniform float uLk; uniform sampler2D uFib;
vec2 G;            // точка картинки: внутри линзы — увеличенная
const vec2 HEART = vec2(0.522, 0.585);
float idAt(vec2 p){ return floor(texture2D(uDat, p).r*25.5 + 0.5); }
bool eqf(float a, float b){ return abs(a - b) < 0.5; }
vec2 hash2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p)*43758.5453); }
float wedge(vec2 q){
  vec2 i = floor(q), f = fract(q); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)); vec2 r = g + hash2(i + g) - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; } else if (d < d2){ d2 = d; }
  }
  return sqrt(d2) - sqrt(d1);
}
// мягкая маска области: плитка 4x4 в атласе, края размыты
float sm(float id, vec2 p){
  float k = id - 1.0; float col = mod(k, 4.0); float row = floor(k/4.0);
  p = clamp(p, vec2(0.004), vec2(0.996));
  return texture2D(uSoft, vec2((col + p.x)/4.0, (3.0 - row + p.y)/4.0)).r;
}
vec2 fibre(vec2 p){ vec2 c = vec2(texture2D(uFib, vec2(p.x*0.5, p.y)).r, texture2D(uFib, vec2(0.5 + p.x*0.5, p.y)).r)*2.0 - 1.0; float t = 0.5*atan(c.y, c.x + 1e-5); return vec2(cos(t), sin(t)); }
void apply(float id, float h, float fx, vec3 P, inout vec3 col, inout float al, inout float hit){
  if (h < 0.002 || id < 0.5) return;
  vec2 c = P.xy; float r = P.z; vec2 d = G - c; float L = length(d);
  float fall = 1.0 - smoothstep(r*1.2, r*2.6, L);
  float w0 = sm(id, G);
  vec2 dc = G - uCur;
  float near = exp(-dot(dc, dc)/(r*r*1.6 + 1e-5));
  if (uKind < 0.5){
    // мышцы: тёплый свет изнутри и волна сокращения, бегущая вдоль волокон (направление — uFib)
    if (w0 < 0.004) return;
    vec4 s = texture2D(uTex, G);
    vec3 bl = (texture2D(uTex, G + vec2(uTx.x*2.0, 0.0)).rgb + texture2D(uTex, G - vec2(uTx.x*2.0, 0.0)).rgb
             + texture2D(uTex, G + vec2(0.0, uTx.y*2.0)).rgb + texture2D(uTex, G - vec2(0.0, uTx.y*2.0)).rgb)*0.25;
    float det = max(dot(s.rgb - bl, vec3(0.333)), 0.0);
    vec2 fd = fibre(G); float pw = pow(0.5 + 0.5*sin(dot(G - uCur, fd)*95.0 - uT*2.4 + vn2(G*24.0)*1.6), 3.0);
    vec3 g = col*(1.0 + 0.16*h) + vec3(1.0, 0.42, 0.24)*h*(0.05 + 0.09*pw + det*(1.6 + 3.4*pw))*(0.45 + 0.55*near);
    float a = smoothstep(0.0, 1.0, w0)*h;
    col = mix(col, g, a);
    col += vec3(1.0, 0.52, 0.34)*h*w0*(1.0 - w0)*0.30;
    hit = max(hit, w0*h);
    return;
  }
  if (uKind < 1.5){
    // органы: у каждого своё внутреннее движение, края мягкие
    vec2 uvs = G; float br = 0.5 - 0.5*cos(uT*0.785); float beat = 0.0;
    if (eqf(fx, 1.0)) uvs = c + vec2(d.x/(1.0 + 0.04*h*br*fall), d.y/(1.0 + 0.08*h*br*fall));
    else if (eqf(fx, 2.0)){ float ph = fract(uT*1.05); float b1 = (ph - 0.08)*16.0, b2 = (ph - 0.3)*16.0; beat = exp(-b1*b1) + 0.6*exp(-b2*b2); uvs = c + d/(1.0 + 0.07*h*beat*fall); }
    else if (eqf(fx, 3.0)) uvs = G + h*fall*0.0022*vec2(sin(G.x*180.0 - uT*1.9), cos(G.y*200.0 - uT*1.9));
    else if (eqf(fx, 8.0)) uvs = G - (d/(L + 1e-4))*h*fall*0.0024*sin(L*380.0 - uT*2.0) + h*fall*0.001*vec2(sin(G.y*300.0 + uT*1.3), cos(G.x*300.0 - uT));
    else if (eqf(fx, 5.0)) uvs = c + d/(1.0 + 0.03*h*(0.5 + 0.5*sin(uT*1.4))*fall) + h*fall*0.001*vec2(sin(G.y*220.0 + uT), cos(G.x*220.0 + uT*0.8));
    float ws = sm(id, uvs);
    float wm = max(w0, ws);
    if (wm < 0.004) return;
    vec4 s = texture2D(uTex, uvs);
    if (eqf(fx, 6.0)){
      float red = smoothstep(0.1, 0.28, s.r - max(s.g, s.b)); float blue = smoothstep(0.05, 0.18, s.b - s.r);
      float hd = length(G - HEART);
      float pa = pow(0.5 + 0.5*sin(hd*160.0 - uT*4.0), 10.0); float pv = pow(0.5 + 0.5*sin(hd*160.0 + uT*2.6), 10.0);
      col += h*w0*(red*(0.2 + pa*1.1)*vec3(1.0, 0.3, 0.3) + blue*(0.2 + pv*1.0)*vec3(0.35, 0.62, 1.0));
      hit = max(hit, h*w0*0.6);
      return;
    }
    vec3 g = s.rgb*(1.0 + 0.1*h);
    if (eqf(fx, 1.0)) g = s.rgb*(1.0 + 0.04*h*br);
    if (eqf(fx, 2.0)) g += vec3(1.0, 0.3, 0.28)*h*beat*0.28;
    if (eqf(fx, 4.0)){
      vec2 q = G*170.0; vec2 cl = floor(q);
      float rr = fract(sin(dot(cl + floor(uT*5.0), vec2(12.9898, 78.233)))*43758.5453);
      float sp = step(0.9, rr)*smoothstep(0.5, 0.0, length(fract(q) - 0.5));
      float wv = pow(0.5 + 0.5*sin(L*320.0 - uT*2.6), 6.0);
      g += vec3(0.55, 0.85, 1.0)*h*(sp*1.1 + wv*0.18);
    }
    if (eqf(fx, 7.0)) g += vec3(0.8, 0.95, 1.0)*h*pow(0.5 + 0.5*sin(G.y*260.0 + uT*2.4), 8.0)*0.6;
    g += vec3(0.8, 0.9, 1.0)*h*0.05*(0.5 + 0.5*near);
    float a = smoothstep(0.0, 1.0, ws)*h;
    col = mix(col, g, a);
    al = mix(al, max(al, s.a), a);
    col += vec3(0.7, 0.88, 1.0)*h*w0*(1.0 - w0)*0.4;
    hit = max(hit, wm*h);
    return;
  }
  // кости: сам разрез рисует линза в main(), здесь — лёгкая подсветка выбранной
  if (w0 < 0.004) return;
  col *= 1.0 + 0.16*h*w0; hit = max(hit, w0*h);
}
// внутреннее строение кости ●: плотная стенка по краю; у плоских и губчатых костей — перекладины (трабекулы) и красный мозг,
// у трубчатых — канал с жёлтым мозгом. Рисунок ячеек упрощён ○
void section(vec3 n, inout vec3 col, inout float al, float in1, vec2 lq){
  vec4 D = texture2D(uDat, G); float dep = D.g, sp = D.b, w = al; vec3 b = col;
  // перекладины в три глубины: дальние мельче и темнее, со сдвигом от взгляда; вблизи проступает ещё один, тонкий ярус
  vec2 sh = lq*0.010, gw = G + (vec2(vn2(G*70.0), vn2(G*70.0 + 9.0)) - 0.5)*0.006; float fw = max(fwidth(G.x), fwidth(G.y)), nr = 1.0 - smoothstep(0.00022, 0.0009, fw);
  float w1 = wedge(gw*118.0), w2 = wedge(gw*150.0 + 7.3 + sh*190.0), w3 = wedge(gw*205.0 + 3.1 + sh*420.0);
  float t1 = 1.0 - smoothstep(0.03, 0.13, w1), t2 = 1.0 - smoothstep(0.03, 0.15, w2), t3 = 1.0 - smoothstep(0.03, 0.17, w3), e1 = smoothstep(0.0, 0.09, w1)*t1;
  if (nr > 0.01){ float w4 = wedge(gw*430.0 + 1.7); t2 = max(t2, (1.0 - smoothstep(0.03, 0.12, w4))*nr*0.55); }
  vec3 red = mix(vec3(0.20, 0.030, 0.030), vec3(0.80, 0.30, 0.10), exp(-dot(lq, lq)*2.6)*(0.75 + 0.25*sin(uT*1.1)));
  vec3 spc = red*(0.30 + 0.30*vn2(G*260.0)); spc = mix(spc, vec3(0.44, 0.25, 0.14), t3*0.60); spc = mix(spc, vec3(0.70, 0.50, 0.31), t2*0.85); spc = mix(spc, vec3(0.98, 0.86, 0.66)*(1.0 - 0.55*e1), t1);
  float cS = 1.0 - smoothstep(0.10, 0.24, dep); spc = mix(spc, b*0.98, cS);
  float cT = 1.0 - smoothstep(0.30, 0.44, dep); vec3 tub = mix(vec3(0.98, 0.70, 0.26)*(0.50 + 0.30*vn2(G*vec2(150.0, 60.0)) + 0.22*dep), b*0.98 + 0.04*sin(dep*120.0), cT); tub *= 1.0 - 0.45*exp(-(dep - 0.44)*(dep - 0.44)*400.0);
  vec3 ic = mix(tub, spc, sp); ic *= 0.42 + 1.05*smoothstep(0.02, 0.75, dot(b, vec3(0.333)));      // форма кости читается и в разрезе
  col = mix(col, ic, in1); al = w;
}
void main(){
  vec2 lq = (vCp.xy/vCp.w - uLc.xy)*vec2(uAsp, 1.0)/max(uLc.z, 1e-3); float lr = length(lq), in1 = uKind > 1.5 ? (1.0 - smoothstep(0.985, 1.0, lr))*uLc.w : 0.0;
  G = in1 > 0.5 ? uCur + (vUv - uCur)*(0.70 + 0.10*lr*lr) : vUv;      // стекло увеличивает, к краю чуть сильнее сжимает
  float s0 = front(), xi = wave(uIn, s0), xo = wave(uOut, s0), vis = smoothstep(-0.012, 0.012, xi)*(1.0 - smoothstep(-0.012, 0.012, xo));
  if (uIn > 0.999) vis = uOut > 0.001 ? 1.0 - smoothstep(-0.012, 0.012, xo) : 1.0;
  if (vis < 0.003) discard;
  vec4 base = texture2D(uTex, G);
  vec3 col = base.rgb; float al = base.a; float hit = 0.0;
  #ifdef RELIEF
  vec3 nl = nrm(G); vec3 N = normalize(normalMatrix*nl); vec3 A0 = pow(max(col, 0.0), vec3(uKind < 0.5 ? 1.14 : uKind < 1.5 ? 1.12 : 1.16)); vec3 lit;
  if (uKind < 1.5) N = normalize(normalMatrix*normalize(vec3(nl.xy*0.66, nl.z + 0.10)));      // мелкий рельеф уже нарисован тенями — усиливать его не нужно
  if (uKind < 0.5){ lit = light(A0*vec3(0.86, 0.80, 0.80), N, 0.46, 34.0, 0.055); vec2 fd = fibre(G); vec3 Tn = normalize(normalMatrix*vec3(fd, -dot(fd, nl.xy)/nl.z)), H = normalize(normalize(vec3(-0.50, 0.62, 0.62)) + normalize(-vVp)); float th = dot(Tn, H); lit += vec3(1.0, 0.80, 0.66)*pow(max(1.0 - th*th, 0.0), 30.0)*max(dot(N, normalize(vec3(-0.5, 0.62, 0.62))), 0.0)*0.12; }
  else if (uKind < 1.5) lit = light(A0*0.90, N, 0.56, 48.0, 0.15);
  else { N = normalize(normalMatrix*normalize(vec3(nl.xy*0.78, nl.z + 0.10))); lit = light(A0*vec3(0.80, 0.85, 0.95), N, 0.68, 10.0, 0.012); }      // кость матовая: мягкий полутон, почти без блика
  col = mix(col, lit, uRk);
  #endif
  apply(uId0, uH0, uFx0, uP0, col, al, hit);
  apply(uId1, uH1, uFx1, uP1, col, al, hit);
  if (in1 > 0.003) section(vec3(0.0), col, al, in1*smoothstep(0.3, 0.7, al), lq);
  #ifdef RELIEF
  col += lamp(A0, N, uLk*uRk*(1.0 - in1), uKind < 1.5 ? 34.0 : 18.0, uKind < 1.5 ? 0.30 : 0.10); col *= 1.0 - 0.16*uLk*uRk*(1.0 - in1);
  #endif
  float hm = max(uH0, uH1);
  col *= 1.0 - 0.30*hm*(1.0 - clamp(hit*1.3, 0.0, 1.0))*(1.0 - in1)*(uKind > 1.5 ? 0.35 : 1.0);
  if (uKind < 0.5) col *= mix(0.8, 0.95, uRk);
  else if (uKind < 1.5){
    float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
    float sat = (mx - mn)/max(mx, 1e-3);
    float shell = 1.0 - smoothstep(0.1, 0.28, sat);
    col *= mix(vec3(0.92), vec3(0.5, 0.56, 0.64), shell);
    col = col*1.25/(1.0 + 0.45*col);
  }
  else col *= mix(0.72, 0.92, uRk);
  vec2 o = uTx*9.0;
  float ha = texture2D(uTex, G + vec2(o.x, 0.0)).a + texture2D(uTex, G - vec2(o.x, 0.0)).a
           + texture2D(uTex, G + vec2(0.0, o.y)).a + texture2D(uTex, G - vec2(0.0, o.y)).a
           + texture2D(uTex, G + o*0.7).a + texture2D(uTex, G - o*0.7).a
           + texture2D(uTex, G + vec2(o.x, -o.y)*0.7).a + texture2D(uTex, G + vec2(-o.x, o.y)*0.7).a;
  ha /= 8.0;
  vec3 hc = uKind < 0.5 ? vec3(1.0, 0.5, 0.4) : (uKind < 1.5 ? vec3(0.6, 0.85, 1.0) : vec3(1.0, 0.9, 0.7));
  float hA = (1.0 - al)*ha*0.16*(1.0 - in1);
  float A = al + hA;
  vec3 C = (col*al + hc*hA)/max(A, 1e-4);
  // стекло линзы: тёмная подложка, блик и виньетка у кромки
  if (in1 > 0.003){ vec3 gc = vec3(0.020, 0.026, 0.050) + vec3(0.55, 0.70, 1.0)*(pow(lr, 9.0)*0.10 + pow(max(0.0, 1.0 - length(lq - vec2(-0.42, 0.52))*1.7), 3.0)*0.10); float ga = in1*0.78; C = mix(gc, C, A*in1 + (1.0 - in1)); C *= 1.0 - 0.45*in1*smoothstep(0.72, 1.0, lr); A = max(A*(1.0 - in1), max(ga, A*in1)); }
  // кромка волны: слой на миг светится
  { float ed = 0.0; if (uIn < 0.999) ed += exp(-xi*xi*5200.0); if (uOut > 0.001) ed += exp(-xo*xo*5200.0)*0.55; C += vec3(1.0, 0.80, 0.50)*ed*al*0.95; }
  A *= vis;
  A *= uOp;
  if (A < 0.003) discard;
  gl_FragColor = vec4(C, A);
}`;
function makeRefs(g, plx, SZ){
  const RSZ = SZ*1.2, TL = new THREE.TextureLoader();
  return ["mus", "org", "bone"].map((kind, ki) => {
    const mat = new THREE.ShaderMaterial({
      uniforms:{ uTex:{value:null}, uDat:{value:null}, uSoft:{value:null}, uOp:{value:0}, uT:U.time, uKind:{value:ki}, uFib:{value:null}, ...RL_U(kind, ki + 1), uLk:{value:0},
        uId0:{value:0}, uH0:{value:0}, uFx0:{value:0}, uP0:{value:new THREE.Vector3(.5, .5, .1)},
        uId1:{value:0}, uH1:{value:0}, uFx1:{value:0}, uP1:{value:new THREE.Vector3(.5, .5, .1)},
        uCur:{value:new THREE.Vector2(-1, -1)}, uTx:{value:new THREE.Vector2(1/1024, 1/1024)} },
      vertexShader:RL_V,
      fragmentShader:REF_FRAG, transparent:true, depthWrite:false, extensions:{ derivatives:true } });
    const pl = new THREE.Mesh(RL_GEO(RSZ), mat); pl.frustumCulled = false;
    pl.position.set(0, 0, .02*(ki + 2)); pl.renderOrder = ki + 2; pl.userData.self = true; pl.visible = false; g.add(pl);
    const byId = {}; REGIONS[kind].forEach(m => byId[m.id] = m);
    const R = { kind, slot:ki + 1, pl, mat, byId, ids:null, W:0, ready:false, fail:false, n:0,
      s0:{key:-1, id:0, h:0, fx:0}, s1:{key:-1, id:0, h:0, fx:0}, cur:new THREE.Vector2(.5, .5), curT:new THREE.Vector2(.5, .5) };
    const done = () => { if (++R.n === 4) R.ready = true; };
    const fail = () => { R.fail = true; };
    TL.load(REFIMG[kind], t => { t.minFilter = THREE.LinearMipmapLinearFilter; mat.uniforms.uTex.value = t; done(); }, undefined, fail);
    TL.load(REFIMG[kind + "_s"], t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; mat.uniforms.uSoft.value = t; done(); }, undefined, fail);
    TL.load(REFIMG[kind + "_d"], t => { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; mat.uniforms.uDat.value = t; done(); }, undefined, fail);
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, im.width, im.height).data;
        R.W = im.width; R.ids = new Uint8Array(im.width*im.height);
        for (let i = 0; i < R.ids.length; i++) R.ids[i] = Math.round(d[i*4]/10);
        done();
      } catch(e){ fail(); }
    };
    im.onerror = fail; im.src = REFIMG[kind + "_d"];
    return R;
  });
}
// наведение: какая часть под курсором; два слота — уходящая и новая подсветка
const SPINE_UV = [0.508, 0.6105];
// луч курсора → точка картинки с учётом рельефа: идём к поверхности за четыре шага
const RLM = new THREE.Matrix4(), RLO = new THREE.Vector3(), RLD = new THREE.Vector3();
function refUV(R, rc){
  RLM.copy(R.pl.matrixWorld).invert(); RLO.copy(rc.ray.origin).applyMatrix4(RLM); RLD.copy(rc.ray.origin).add(rc.ray.direction).applyMatrix4(RLM).sub(RLO);
  if (Math.abs(RLD.z) < 1e-6) return null; const w = R.pl.geometry.parameters.width, c = RLU.uCm.value; let z = 0, u = 0, v = 0;
  for (let i = 0; i < 4; i++){ const t = (z - RLO.z)/RLD.z, k = z/Math.max(c.z, .5), x = (RLO.x + RLD.x*t - c.x*k)/(1 - k), y = (RLO.y + RLD.y*t - c.y*k)/(1 - k); u = x/w + .5; v = y/w + .5; z = RLU.uRk.value ? HMAP.depth(R.slot, u, v)*RLU.uPx.value*RLU.uRk.value : 0; }
  return { x:u, y:v };
}
function refsTick(refs, dt, rc, act, probe, dive){
  let out = null;
  dive = dive || 0;
  refs.forEach((R, ki) => {
    let key = -1, id = 0, part = null, lit = 0;
    const diving = ki === 2 && dive > .003 && R.ready;
    if (diving){
      // погружение в позвонок: «линза» сама раскрывается на поясничном позвонке и растёт
      if (!R.spine) R.spine = REGIONS.bone.find(m => m.key === "spine");
      id = R.spine.id; key = -99; part = [SPINE_UV[0], SPINE_UV[1], .05];
      R.curT.set(SPINE_UV[0], 1 - SPINE_UV[1]); R.cur.copy(R.curT);
    }
    else if (ki === act && probe && R.ready && R.pl.visible){
      const hit = { uv:refUV(R, rc) };
      if (hit.uv){
        const x = Math.floor(hit.uv.x*R.W), y = Math.floor((1 - hit.uv.y)*R.W);
        if (x >= 0 && y >= 0 && x < R.W && y < R.W) id = R.ids[y*R.W + x];
        R.curT.set(hit.uv.x, hit.uv.y); lit = 1; if (R.lk < .02) R.cur.copy(R.curT);
        const m = id ? R.byId[id] : null;
        if (m){
          let bi = 0, bd = 9;
          m.parts.forEach((p, k) => { const d = Math.hypot(p[0] - hit.uv.x, p[1] - (1 - hit.uv.y)); if (d < bd){ bd = d; bi = k; } });
          part = m.parts[bi]; key = id*16 + bi;
        } else id = 0;
      }
    }
    if (key !== R.s1.key){
      // Ключ — это область И её часть (key = id*16 + номер части), а частей у одной кости несколько.
      // Раньше любая смена ключа сбрасывала h в нуль, поэтому при движении курсора внутри одной
      // кости «рентген» гас прямо под рукой и казалось, что просвечивание перестало работать.
      // Теперь при переезде между частями одной области подсветка просто переезжает за курсором,
      // а гаснет только при уходе на другую область.
      if (id && id === R.s1.id){ R.s1.key = key; R.s1.part = part; }
      else {
        if (R.s1.h >= R.s0.h) R.s0 = R.s1;
        R.s1 = { key, id, h:0, fx: id ? R.byId[id].fx : 0, part };
        if (R.s1.id && R.s0.h < .01) R.cur.copy(R.curT);
      }
    }
    if (diving) R.s1.h = Math.min(1, dive*1.4);
    else R.s1.h += ((R.s1.id ? 1 : 0) - R.s1.h)*Math.min(1, dt*2.6);
    if (ki === 2){   // линза: стоит под курсором, у позвонка раскрывается во весь кадр
      let near = R.s1.id > 0; if (!near && lit && R.ids) for (let a = 0; a < 8 && !near; a++){ const x = Math.floor((R.curT.x + Math.cos(a*.785)*.03)*R.W), y = Math.floor((1 - R.curT.y + Math.sin(a*.785)*.03)*R.W); near = x >= 0 && y >= 0 && x < R.W && y < R.W && R.ids[y*R.W + x] > 0; }
      R.lz = (R.lz || 0) + ((diving ? Math.min(1, dive*3) : near && lit ? 1 : 0) - (R.lz || 0))*Math.min(1, dt*(near || diving ? 6 : 3)); R.near = near;
      if (!R.scr) R.scr = new THREE.Vector3(); if (lit){ if (R.lz < .03) R.scr.set(ndc.x, ndc.y, 0); else { const k = Math.min(1, dt*9); R.scr.x += (ndc.x - R.scr.x)*k; R.scr.y += (ndc.y - R.scr.y)*k; } }
    }
    R.s0.h += (0 - R.s0.h)*Math.min(1, dt*2.2);
    if (R.s0.h < .002) R.s0 = { key:-1, id:0, h:0, fx:0 };
    if (!diving) R.cur.lerp(R.curT, Math.min(1, dt*9));
    const u = R.mat.uniforms;
    [[R.s0, u.uId0, u.uH0, u.uFx0, u.uP0], [R.s1, u.uId1, u.uH1, u.uFx1, u.uP1]].forEach(([s, I, Hh, F, P]) => {
      I.value = s.id; Hh.value = s.h; F.value = s.fx || 0;
      if (s.part) P.value.set(s.part[0], 1 - s.part[1], s.part[2]);
    });
    u.uCur.value.copy(R.cur); R.lk = (R.lk || 0) + (lit - (R.lk || 0))*Math.min(1, dt*2.2); u.uLk.value = R.lk;
    if (ki === act && R.s1.id && !diving) out = { kind:R.kind, m:R.byId[R.s1.id], h:R.s1.h };
  });
  return out;
}

// уровень «Тело»: фотография медитирующего, энергия уплотнилась в материю
function makeBody(g, plx, SZ){
  const mat = new THREE.ShaderMaterial({
    uniforms:{ ...RL_U('body', 0), uTex:{value:null}, uOp:{value:0}, uRev:{value:1}, uT:U.time, uTx:{value:new THREE.Vector2(1/1024, 1/1024)} },
    vertexShader:RL_V,
    fragmentShader:RL_F + `uniform sampler2D uTex; uniform float uOp; uniform float uRev; uniform float uT; uniform vec2 uTx; uniform float uLk;
      void main(){
        vec4 b = texture2D(uTex, vUv);
        float s0 = front(), xi = wave(uIn, s0), xo = wave(uOut, s0), vis = (uOut > 0.001 ? 1.0 - smoothstep(-0.012, 0.012, xo) : 1.0)*(uIn < 0.999 ? smoothstep(-0.012, 0.012, xi) : 1.0); if (vis < 0.003) discard;
        vec3 col = b.rgb*0.8;
        col = col*1.2/(1.0 + 0.35*col);
        #ifdef RELIEF
        { vec3 N = normalize(normalMatrix*nrm(vUv)); float mx = max(b.r, max(b.g, b.b)), mn = min(b.r, min(b.g, b.b)), skin = smoothstep(0.12, 0.34, (mx - mn)/max(mx, 1e-3));
          vec3 a = pow(b.rgb, vec3(mix(1.5, 1.12, skin)))*mix(vec3(0.52, 0.52, 0.54), vec3(0.68, 0.74, 0.82), skin);          // белая ткань приглушена, кожа — нет
          vec3 l = light(a, N, mix(0.75, 0.80, skin), 22.0, 0.040); l += a*vec3(1.0, 0.40, 0.24)*skin*pow(1.0 - abs(dot(N, normalize(-vVp))), 1.6)*0.22;      // свет, прошедший сквозь кожу у края
          col = mix(col, l*0.98, uRk*0.80); col += lamp(a, N, uLk*uRk, 20.0, 0.08); }
        #endif
        float sweep = pow(0.5 + 0.5*sin(vUv.y*34.0 - uT*0.9), 8.0);
        col += vec3(1.0, 0.86, 0.62)*sweep*0.05;
        vec2 o = uTx*10.0;
        float ha = (texture2D(uTex, vUv + vec2(o.x, 0.0)).a + texture2D(uTex, vUv - vec2(o.x, 0.0)).a
                  + texture2D(uTex, vUv + vec2(0.0, o.y)).a + texture2D(uTex, vUv - vec2(0.0, o.y)).a
                  + texture2D(uTex, vUv + o*0.7).a + texture2D(uTex, vUv - o*0.7).a
                  + texture2D(uTex, vUv + vec2(o.x, -o.y)*0.7).a + texture2D(uTex, vUv + vec2(-o.x, o.y)*0.7).a)/8.0;
        // проявление из света: зёрна материи появляются одно за другим (и распадаются обратно)
        vec2 q = vUv*46.0; vec2 qi = floor(q), qf = fract(q); qf = qf*qf*(3.0 - 2.0*qf);
        float h00 = fract(sin(dot(qi, vec2(12.9898, 78.233)))*43758.5453), h10 = fract(sin(dot(qi + vec2(1.0, 0.0), vec2(12.9898, 78.233)))*43758.5453);
        float h01 = fract(sin(dot(qi + vec2(0.0, 1.0), vec2(12.9898, 78.233)))*43758.5453), h11 = fract(sin(dot(qi + vec2(1.0, 1.0), vec2(12.9898, 78.233)))*43758.5453);
        float vn = mix(mix(h00, h10, qf.x), mix(h01, h11, qf.x), qf.y);
        float gr = fract(sin(dot(floor(vUv*700.0), vec2(39.3468, 11.1353)))*24634.6345);
        float n = mix(vn*0.7 + gr*0.3, 1.0 - vUv.y, 0.22);
        float x = uRev*1.2 - 0.1 - n;
        float rv = smoothstep(-0.06, 0.06, x);
        float eg = exp(-x*x*260.0);
        col += vec3(1.0, 0.9, 0.72)*((1.0 - uRev)*0.35 + eg*0.8);
        float al = b.a*max(rv, eg*0.7);
        float hA = (1.0 - al)*ha*(0.2 + 0.05*sin(uT*0.5))*uRev;
        float A = al + hA;
        vec3 C = (col*al + vec3(1.0, 0.8, 0.58)*hA)/max(A, 1e-4);
        C += vec3(1.0, 0.80, 0.50)*((uOut > 0.001 ? exp(-xo*xo*5200.0)*0.55 : 0.0) + (uIn < 0.999 ? exp(-xi*xi*2600.0)*1.1 : 0.0))*al; A *= vis;
        A *= uOp;
        if (A < 0.003) discard;
        gl_FragColor = vec4(C, A);
      }`,
    transparent:true, depthWrite:false });
  const pl = new THREE.Mesh(RL_GEO(SZ*1.2), mat); pl.frustumCulled = false;
  pl.position.set(0, 0, .03); pl.renderOrder = 1.5; pl.userData.self = true; pl.visible = false; g.add(pl);
  const B = { pl, mat, ready:false };
  new THREE.TextureLoader().load(REFIMG.body, tx => { tx.minFilter = THREE.LinearMipmapLinearFilter; mat.uniforms.uTex.value = tx; B.ready = true; });
  return B;
}

