/* ---------- v200: тонкие тела — свет и стекло ----------
   Слои «Анандамайя» … «Семь центров» и вид станции VII на кольце. Раньше — облако точек, пять плоских ореолов и одинаковые пятна.
   · Фигура из света — тот же рельеф, что у слоя «Тело» (119-relief.js): на переходе она превращается в плоть точь-в-точь.
   · Четыре оболочки — вложенные стеклянные эллипсоиды; светится тонкий край, у каждой своя поверхность. Пятая оболочка — само тело.
     На каждом шаге вглубь пройденная оболочка расходится за кадр.
   · Семь центров — лотосы с традиционным числом лепестков (4, 6, 10, 12, 16, 2, «тысяча») ○.
   · Сушумна, Ида и Пингала: каналы скрещиваются в центрах ○. Серебро и золото — художественный выбор.
   Всё дышит в одном ритме: вдох 5 с, выдох 5 с (RLU.uBr). Пока карты рельефа не пришли, видны прежние точки. */
const LOT_N = [4, 6, 10, 12, 16, 2, 20], LOT_C = [[1, .17, .13], [1, .47, .12], [1, .78, .20], [.24, .90, .42], [.26, .66, 1], [.42, .40, 1], [.78, .54, 1]];
function makeSubtle(rel, SZ, Y){
  const X0 = .007*SZ*1.2, add = { transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, extensions:{ derivatives:true } };
  const self = (o, ro) => { o.userData.self = o.userData.tit = true; o.frustumCulled = false; o.renderOrder = ro; o.visible = false; rel.add(o); return o; };
  // ---- фигура из света ----
  const figM = new THREE.ShaderMaterial({ uniforms:{ ...RL_U("body", 0), uTex:{ value:null }, uOp:{ value:0 }, uK:{ value:1 }, uT:U.time, uCh:{ value:Y.map(y => new THREE.Vector2(.507, y/(SZ*1.2) + .5)) }, uCc:{ value:LOT_C.map(c => new THREE.Vector3(...c)) }, uCh1:{ value:new Float32Array(7) } },
    transparent:true, depthTest:false, depthWrite:false, extensions:{ derivatives:true }, vertexShader:RL_V,
    fragmentShader:RL_F + `uniform sampler2D uTex; uniform float uOp, uK, uT, uLk, uBr; uniform vec2 uCh[7]; uniform vec3 uCc[7]; uniform float uCh1[7];
      // пылинки внутри: два слоя на разной глубине, при повороте сдвигаются
      float dust(vec2 p, float s, float th){ vec2 q = p*s, i = floor(q), f = fract(q) - 0.5 - (vec2(h21(i + 3.1), h21(i + 8.7)) - 0.5)*0.6; float h = h21(i); return step(th, h)*smoothstep(0.17, 0.02, length(f))*(0.45 + 0.55*sin(uT*(0.5 + h*1.4) + h*40.0)); }
      void main(){
        float al = texture2D(uTex, vUv, (1.0 - uK)*3.0).a, xo = wave(uOut, front()), vis = uOut > 0.001 ? 1.0 - smoothstep(-0.012, 0.012, xo) : 1.0; al *= vis; if (al < 0.01) discard;
        vec3 N = normalize(normalMatrix*nrm(vUv)), V = normalize(-vVp); float nv = max(dot(N, V), 0.0), f = 1.0 - nv;
        vec2 px = vVp.xy*0.035; vec2 up = vec2(0.0, uT*0.0022);
        float st = dust(vUv - px*0.6 - up, 118.0, 0.60) + 0.7*dust(vUv - px*1.4 - up*1.7, 171.0, 0.64);
        // край силуэта: по самой маске — он тонкий и ровный
        float ed = 1.0 - smoothstep(0.0, 1.0, (texture2D(uTex, vUv, 3.2).a - 0.5)*2.0);
        vec3 c = vec3(0.030, 0.045, 0.095) + vec3(0.50, 0.68, 1.0)*(pow(f, 1.8)*0.56 + pow(max(dot(N, normalize(vec3(-0.45, 0.70, 0.55))), 0.0), 2.0)*0.17) + vec3(0.70, 0.85, 1.0)*ed*0.55;
        c += vec3(1.0, 0.95, 0.86)*st*(0.30 + 0.5*f);
        // центры светят сквозь тело
        for (int i = 0; i < 7; i++){ vec2 d = (vUv - uCh[i])*vec2(1.0, 0.92); c += uCc[i]*uCh1[i]*(exp(-dot(d, d)*620.0)*0.34 + exp(-dot(d, d)*95.0)*0.085); }
        c *= 0.90 + 0.14*uBr; c += lamp(vec3(0.45, 0.60, 0.95), N, uLk*uRk*0.8, 26.0, 0.12);
        c += vec3(1.0, 0.82, 0.55)*(uOut > 0.001 ? exp(-xo*xo*5200.0) : 0.0)*0.8;
        gl_FragColor = vec4(c, al*uOp*mix(0.62, 0.90, uK)); }` });
  const fig = self(new THREE.Mesh(RL_GEO(SZ*1.2), figM), 1.45); fig.position.z = .03;
  // ---- оболочки: от Пранамайи (0) к Анандамайе (3) ----
  const SP = new THREE.SphereGeometry(1, mobile ? 64 : 96, mobile ? 40 : 64), KC = [[.42, .74, 1], [.76, .62, 1], [1, .82, .52], [.80, 1, .92]];
  const facet = (() => { const q = new THREE.IcosahedronGeometry(1, 3), n = q.attributes.position.count, b = new Float32Array(n*3); for (let i = 0; i < n; i++) b[i*3 + i % 3] = 1; q.setAttribute("aB", new THREE.BufferAttribute(b, 3)); return q; })();
  const shells = KC.map((c, k) => {
    const m = new THREE.ShaderMaterial({ ...add, side:THREE.DoubleSide, defines:{ KIND:k }, uniforms:{ uA:{ value:0 }, uE:{ value:0 }, uC:{ value:new THREE.Color(...c) }, uT:U.time, uBr:RLU.uBr, uRay:U.ray, uLk:U.lampK },
      vertexShader:`varying vec3 n, v, o; varying vec3 vB;
        #if KIND == 2
        attribute vec3 aB;
        #endif
        void main(){ o = normalize(position); vB = vec3(1.0);
        #if KIND == 2
        vB = aB;
        #endif
        n = normalMatrix*o; vec4 p = modelViewMatrix*vec4(o, 1.0); v = p.xyz; gl_Position = projectionMatrix*p; }`,
      fragmentShader:`uniform float uA, uE, uT, uBr, uLk; uniform vec3 uC, uRay; varying vec3 n, v, o, vB;
        float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719)))*43758.5453); }
        float vn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float gc(vec3 q, vec3 a){ float e = dot(q, a), w = fwidth(e), d = abs(e); return 1.0 - smoothstep(w*0.3, w*1.5, d); }      // большой круг
        void main(){
          vec3 N = normalize(n), V = normalize(-v), q = normalize(o); float s = dot(N, V), d = abs(s), f = 1.0 - d; if (s < 0.0) N = -N;
          float fr = s > 0.0 ? 1.0 : 0.45, pat = 0.0; vec3 pc = uC, rgb = vec3(1.0);
          float rim = pow(f, 4.0)*0.13 + pow(f, 14.0)*0.62;                                          // стекло: почти пусто внутри, тонкая яркая кромка
          #if KIND == 0
          // Пранамайя: струи поднимаются, по вдоху проходит мягкая волна
          float a = atan(q.z, q.x), y = q.y; float s1 = vn3(vec3(cos(a)*5.0, y*1.6 - uT*0.16, sin(a)*5.0)); s1 = pow(1.0 - abs(s1*2.0 - 1.0), 7.0);
          float w = (y - (uBr*2.0 - 1.0)*1.05)/0.20; pat = s1*(0.10 + 0.35*f) + exp(-w*w)*(0.03 + 0.30*f*f);
          #elif KIND == 1
          // Маномайя: текучая рябь, как свет на дне воды
          vec3 p = q*2.3 + vec3(0.0, uT*0.045, uT*0.03); p += 0.55*vec3(vn3(p*1.3 + 4.0), vn3(p*1.3 + 9.0), vn3(p*1.3 + 1.0)); float r1 = 1.0 - abs(vn3(p*1.7) * 2.0 - 1.0), r2 = 1.0 - abs(vn3(p*2.9 + 7.0)*2.0 - 1.0);
          pat = pow(r1, 9.0)*(0.13 + 0.42*f) + pow(r2, 12.0)*(0.05 + 0.20*f); pc = mix(uC, vec3(0.55, 0.75, 1.0), r2*0.5);
          #elif KIND == 2
          // Виджнянамайя: кристалл — грани чуть по-разному ловят свет, край раскладывает его на цвета
          vec3 g = normalize(cross(dFdx(v), dFdy(v))); if (dot(g, V) < 0.0) g = -g; float e = min(vB.x, min(vB.y, vB.z)), ln = 1.0 - smoothstep(0.0, fwidth(e)*1.3, e);
          float gl = pow(max(dot(g, normalize(vec3(sin(uT*0.13)*0.7, 0.55, 0.75))), 0.0), 26.0) + 0.5*pow(max(dot(g, normalize(vec3(-0.75, 0.10, 0.60))), 0.0), 34.0); pat = ln*(0.050 + 0.42*pow(f, 2.0)) + gl*0.15;
          rgb = vec3(pow(f, 3.2), pow(f, 4.2), pow(f, 5.6)); pc = mix(uC, 0.5 + 0.5*cos(6.2831*(dot(g, vec3(0.7, 1.1, 0.4))*1.3 + vec3(0.0, 0.33, 0.67))), 0.45); rgb = mix(vec3(1.0), rgb*1.7, 0.55)*0.72;
          #else
          // Анандамайя: перламутр и тонкая золотая сеть больших кругов
          float t = uT*0.018; float L = 0.0; for (int i = 0; i < 6; i++){ float k = float(i), a = k*1.0472 + t, b = 0.62 + 0.30*sin(k*2.4); L += gc(q, normalize(vec3(cos(a)*b, 0.42*cos(k*1.7), sin(a)*b))); } L += gc(vec3(q.x, q.y - 0.38, q.z), vec3(0.0, 1.0, 0.0))*0.6 + gc(vec3(q.x, q.y + 0.38, q.z), vec3(0.0, 1.0, 0.0))*0.6;
          pat = L*(0.11 + 0.55*f); pc = vec3(1.0, 0.74, 0.34); rgb = mix(vec3(1.0), 0.62 + 0.55*cos(6.2831*(f*1.7 + q.y*0.22 + vec3(0.0, 0.30, 0.62))), 0.65);
          #endif
          // отражения «окон»: длинные мягкие дуги у края слева сверху и справа снизу
          float an = atan(N.y, N.x), a1 = cos(an - 2.45), a2 = cos(an + 0.62); float w1 = (f - 0.66)/0.085, w2 = (f - 0.76)/0.05;
          float hl = (exp(-w1*w1)*smoothstep(0.60, 1.0, a1)*0.34 + exp(-w2*w2)*smoothstep(0.72, 1.0, a2)*0.22)*step(0.0, s);
          vec3 q2 = uRay*dot(uRay, v) - v; float lk = uLk*exp(-dot(q2, q2)*1.1)*step(0.0, s);
          vec3 c = uC*rgb*rim*(0.80 + 0.5*uE) + pc*pat*(0.22 + 0.78*uE) + vec3(0.88, 0.95, 1.0)*hl*(0.55 + 0.45*uE) + uC*0.0045 + (uC*0.05 + pc*pat*0.8)*lk;
          gl_FragColor = vec4(c*fr*uA*(0.92 + 0.12*uBr), 1.0); }` });
    return self(new THREE.Mesh(k === 2 ? facet : SP, m), 1.30 + (k ? .3 + k*.02 : .2));
  });
  // ---- каналы ----
  const CX = [], NY = Y.slice(0, 6), tube = (pts, r, fsC, ro) => { const m = new THREE.ShaderMaterial({ ...add, uniforms:{ uA:{ value:0 }, uT:U.time, uBr:RLU.uBr }, vertexShader:`varying vec3 n, v; varying float y; void main(){ y = position.y; n = normalMatrix*normal; vec4 p = modelViewMatrix*vec4(position, 1.0); v = p.xyz; gl_Position = projectionMatrix*p; }`,
      fragmentShader:`uniform float uA, uT, uBr; varying vec3 n, v; varying float y; vec3 hsv(float h){ return 0.5 + 0.5*cos(6.2831*(h + vec3(0.0, -0.333, 0.333))); } void main(){ float k = 0.45 + 0.55*max(dot(normalize(n), normalize(-v)), 0.0); ${fsC} gl_FragColor = vec4(c*k*uA, 1.0); }` });
    return self(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), mobile ? 220 : 420, r, 7), m), ro); };
  const snake = s => { const o = []; for (let i = 0; i < NY.length - 1; i++) for (let j = 0; j < 14; j++){ const t = j/14, q = s*(i % 2 ? -1 : 1), amp = Math.min(.21, .10 + .11*(NY[i + 1] - NY[i])); o.push(new THREE.Vector3(X0 + q*Math.sin(t*Math.PI)*amp, NY[i] + (NY[i + 1] - NY[i])*t, .16 + q*Math.sin(t*Math.PI)*.10)); } o.push(new THREE.Vector3(X0, NY[5], .16)); return o; };
  const PU = v => `float pu = pow(0.5 + 0.5*sin(y*3.4 - uT*${v} ), 10.0);`;
  const nad = [tube(snake(-1), .013, PU("1.25") + ` vec3 c = vec3(0.62, 0.78, 1.0)*(0.34 + 1.05*pu);`, 1.62), tube(snake(1), .013, PU("1.25 + 1.6") + ` vec3 c = vec3(1.0, 0.68, 0.28)*(0.36 + 1.05*pu);`, 1.62),
    tube([new THREE.Vector3(X0, Y[0] - .12, .16), new THREE.Vector3(X0, .5, .16), new THREE.Vector3(X0, Y[6] + .25, .16)], .0075, `float h = clamp((y + 1.88)/4.6, 0.0, 1.0)*0.76, w = (y + 2.1 - uBr*5.2)/0.5; vec3 c = mix(vec3(1.0), hsv(h), 0.72)*(0.42 + 1.1*exp(-w*w));`, 1.61)];
  // ---- лотосы ----
  const LG = new THREE.PlaneGeometry(2, 2), lots = Y.map((y, i) => {
    const m = new THREE.ShaderMaterial({ ...add, uniforms:{ uA:{ value:0 }, uH:{ value:0 }, uC:{ value:new THREE.Color(...LOT_C[i]) }, uT:U.time, uBr:RLU.uBr }, defines:{ NP:LOT_N[i] + ".0", KIND:i === 5 ? 1 : i === 6 ? 2 : 0 },
      vertexShader:`varying vec2 u; void main(){ u = uv*2.0 - 1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
      fragmentShader:`uniform float uA, uH, uT, uBr; uniform vec3 uC; varying vec2 u; float fwR;
        // ярус лепестков: контур, жилка и мягкая заливка; e — острота
        vec2 tier(float r, float a, float n, float r0, float r1, float e){ float q = fract(a/6.2831853*n + 0.5) - 0.5, s = abs(q)*2.0, ed = mix(r0, r1, pow(max(1.0 - s, 0.0), e)); float ln = 1.0 - smoothstep(0.0, fwR*1.5, abs(r - ed) - 0.0035); float in1 = 1.0 - smoothstep(ed - fwR, ed + fwR, r);
          float ve = (1.0 - smoothstep(0.0, fwR*1.2, abs(q)*r*6.2831853/n))*smoothstep(r0*0.75, r0, r)*in1*0.35; return vec2(ln + ve, in1*smoothstep(r0*0.25, r1, r)); }
        void main(){ float r = length(u), a = atan(u.x, u.y); fwR = fwidth(r); if (r > 1.0) discard; float op = 0.94 + 0.05*uBr + 0.05*uH, rr = r/op; vec2 t = vec2(0.0); float sp = uT*0.035;
          #if KIND == 1
          // Аджна: два больших лепестка в стороны
          vec2 p = vec2(abs(u.x), u.y)/op; float w = 0.30*sin(clamp((p.x - 0.18)/0.72, 0.0, 1.0)*3.14159)*(1.0 - 0.25*p.x), d = abs(p.y) - w; float b = step(0.18, p.x)*step(p.x, 0.90); t = vec2((1.0 - smoothstep(0.0, fwR*1.5, abs(d) - 0.0035))*b + (1.0 - smoothstep(0.0, fwR, abs(p.y)))*b*0.35, (1.0 - smoothstep(-fwR, fwR, d))*b*smoothstep(0.1, 0.9, p.x));
          #elif KIND == 2
          // Сахасрара: «тысяча» — четыре яруса по двадцать
          t = tier(rr, a + sp, NP, 0.34, 0.56, 0.7) + tier(rr, a - sp + 0.157, NP, 0.48, 0.72, 0.7)*0.85 + tier(rr, a + sp*0.6, NP*2.0, 0.64, 0.84, 0.7)*0.60 + tier(rr, a - sp*0.6 + 0.0785, NP*2.0, 0.76, 0.95, 0.7)*0.40;
          #else
          t = tier(rr, a + sp, NP, 0.44, 0.90, 0.62) + tier(rr, a + sp + 3.14159/NP, NP, 0.40, 0.70, 0.62)*0.55;
          #endif
          float ring = 1.0 - smoothstep(0.0, fwR*1.4, abs(rr - 0.30) - 0.003), core = exp(-r*r*(120.0 - 45.0*uH))*1.05 + exp(-r*r*14.0)*(0.15 + 0.16*uBr + 0.30*uH);
          vec3 c = uC*(t.x*(0.40 + 0.45*uH) + t.y*(0.075 + 0.16*uH) + ring*0.32) + mix(uC, vec3(1.0, 0.97, 0.92), exp(-r*r*150.0)*0.85)*core; gl_FragColor = vec4(c*uA*(1.0 - smoothstep(0.90, 1.0, r)), 1.0); }` });
    const o = self(new THREE.Mesh(LG, m), 1.64); o.position.set(X0, y + (i === 6 ? .16 : 0), .18); o.userData.s0 = [.34, .35, .36, .42, .35, .34, .46][i]; o.userData.k = 0; return o; });
  const R = [[2.42, 3.12], [2.84, 3.50], [3.26, 3.88], [3.68, 4.26]];
  // в главе центр можно выбрать прямо на фигуре: наведение раскрывает лотос, щелчок открывает карточку
  let pick = -1; const rc = new THREE.Raycaster();
  addEventListener("click", e => { if (pick < 0 || GRAB.moved || e.target !== glc) return; const b = hdBody.querySelectorAll(".hlist button")[pick]; if (b) b.click(); });
  const probe = (D, h) => { pick = -1; if (h < .9 || Math.abs(D - 4) > .3 || !pointerIn && !touchOn || menuOpen || GRAB.on) return -1; rc.setFromCamera(ndc, camera); const q = refUV({ slot:0, pl:fig }, rc); if (!q) return -1;
    const x = (q.x - .5)*SZ*1.2 - X0, y = (q.y - .5)*SZ*1.2; let bd = .34; lots.forEach((o, i) => { const e = Math.hypot(x, y - o.position.y); if (e < bd){ bd = e; pick = i; } }); return pick; };
  return { figM, get pick(){ return pick; }, get ready(){ return !!figM.userData.rl && !!figM.uniforms.uTex.value; },
    // a — общая видимость, D — глубина, h — открыта ли глава, out — волна к плоти, ch — сила центров, near/fc — центр под курсором / выбранный
    upd(t, dt, a, D, h, out, ch, near, hov, fc){
      const on = a > .004 && this.ready, K = 1 - h + h*smooth(-.3, 3.6, D);
      fig.visible = on && out < .999; if (fig.visible){ figM.uniforms.uOp.value = a*(1 - h + h*(.50 + .50*smooth(0, 3.4, D))); figM.uniforms.uK.value = K; figM.uniforms.uOut.value = out; }
      shells.forEach((o, k) => { const L = 3 - k, x = D - L, act = h*Math.max(0, 1 - Math.abs(x)*1.25), past = Math.max(0, x);                     // L — слой этой оболочки
        const w = (1 - h)*.42 + h*(x < 0 ? .62 + .38*act : Math.max(.0, 1 - .93*smooth(0, .9, x))*(1 - smooth(1.2, 1.9, x)));
        o.visible = on && w*a > .006; if (!o.visible) return; const u = o.material.uniforms; u.uA.value = w*a; u.uE.value = Math.max(act, (1 - h)*.35);
        const b = 1 + .018*(RLU.uBr.value - .5)*(k === 0 ? 2.4 : 1) + h*(.10*past + .16*past*past), [rx, ry] = R[k]; o.scale.set(rx*b, ry*b, rx*.94*b); o.position.set(X0, .08, 0); o.rotation.y = t*[.03, .02, .012, 0][k]; });
      const pk = on ? probe(D, h) : -1; if (pk >= 0){ near = pk; hov = 1; }
      const c = a*ch; for (const o of nad){ o.visible = on && c > .01; o.material.uniforms.uA.value = c*.85; }
      lots.forEach((o, i) => { const tg = near === i && hov > 0 ? 1 : fc >= 0 ? (fc === i ? 1 : -.35) : 0, q = o.userData; q.k += (tg - q.k)*Math.min(1, dt*5); o.visible = on && c > .01; const u = o.material.uniforms; u.uA.value = c*(1 + .35*Math.min(0, q.k)*1.6); u.uH.value = Math.max(0, q.k); o.scale.setScalar(q.s0*(1 + .55*Math.max(0, q.k)) * (.86 + .14*ch));
        figM.uniforms.uCh1.value[i] = ch*(.75 + .9*Math.max(0, q.k)); });
    } };
}
