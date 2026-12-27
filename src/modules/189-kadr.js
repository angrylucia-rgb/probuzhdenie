/* ---------- v193: «проявитель» кадра — общий для кольца и глав ----------
   Раньше кадр собирался в 8-битном буфере без сглаживания: всё, что ярче единицы, обрезалось ещё до свечения.
   Плотные места выгорали в белое (Ланиакея, Солнце), золото уходило в лимонный, а дуги шли ступеньками.
   Теперь:
   · кадр копится в буфере половинной точности (HDR) со сглаживанием MSAA;
   · свечение берёт только по-настоящему яркое — с мягким порогом, по самому сильному каналу (цвет не теряется);
   · последний проход «проявляет» кадр: до uK цвет не меняется, выше — плавно сжимается с сохранением оттенка,
     и лишь очень яркое белеет, как на плёнке; дизеринг убирает полосы на тёмных градиентах;
   · разрешение буфера подстраивается под видеокарту: холст и интерфейс всегда в полном размере, меняется
     только внутренний буфер. Лестница LV: доля разрешения и число выборок сглаживания.
   Проверка и отладка: localStorage "cosmo-q" = 0…6 закрепляет ступень (0 — лучшая). */
const BRE = { v:0, k:1 };        // v209: «вдох» музыки 0…1 (187-breath.js): чуть сильнее свечение и чуть светлее кадр — одинаково на кольце и в главах
const KADR = (() => {
  const LV = [{ s:1, m:4 }, { s:1, m:2 }, { s:.85, m:2 }, { s:.72, m:2 }, { s:.6, m:2 }, { s:.5, m:2 }, { s:.5, m:0 }];
  const cost = i => LV[i].s*LV[i].s*(1 + .06*LV[i].m) + .12;            // .12 — то, что от размера буфера не зависит
  const forced = (() => { try { const v = localStorage.getItem("cosmo-q"); return v ? clamp(parseInt(v, 10) || 0, 0, LV.length - 1) : -1; } catch(e){ return -1; } })();
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };

  // умеет ли видеокарта рисовать в RGBA16F (WebGL2 + расширение); проверяем настоящим буфером, а не списком
  function canHDR(R){
    try {
      if (!R.capabilities.isWebGL2 || !THREE.WebGLMultisampleRenderTarget) return false;
      const gl = R.getContext();
      if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return false;
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
      R.state.reset();
      return good;
    } catch(e){ return false; }
  }
  // отрисовка на процессоре (нет драйвера, виртуальная машина): сразу самая лёгкая ступень
  function isSoft(R){
    try { const gl = R.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info");
      return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch(e){ return false; }
  }
  // время кадра на видеокарте (Chrome, Edge); где расширения нет — судим по частоте кадров
  function timer(R){
    let x = null; const gl = R.getContext(), pool = [], wait = []; let cur = null;
    try { x = R.capabilities.isWebGL2 ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null; } catch(e){}
    return { ok: !!x,
      begin(cb){ if (!x || cur || wait.length > 4) return; cur = { q: pool.pop() || gl.createQuery(), cb }; gl.beginQuery(x.TIME_ELAPSED_EXT, cur.q); },
      end(){ if (!cur) return; gl.endQuery(x.TIME_ELAPSED_EXT); wait.push(cur); cur = null; },
      poll(){ if (!x) return;
        while (wait.length && gl.getQueryParameter(wait[0].q, gl.QUERY_RESULT_AVAILABLE)){
          const w = wait.shift(), bad = gl.getParameter(x.GPU_DISJOINT_EXT);
          if (!bad) w.cb(gl.getQueryParameter(w.q, gl.QUERY_RESULT)/1e6);
          pool.push(w.q); } } };
  }
  // лестница качества: вниз — когда кадр дольше 17 мс, вверх — когда по расчёту на ступень выше уложимся в 13,5
  function ladder(R, apply){
    const px = innerWidth*innerHeight*PR*PR, T = timer(R), LAST = LV.length - (isSoft(R) ? 1 : 2);   // без сглаживания — только на программной отрисовке
    let l = forced >= 0 ? forced : isSoft(R) ? LV.length - 1 : mobile || px > 3.4e6 ? 2 : 1, ms = [], n = 0, tCh = performance.now(), last = 0, ups = 0, pace = 16, even = 0, off = false;
    const set = j => { if (j === l) return; l = j; ms = []; tCh = performance.now(); apply(LV[l]); };
    apply(LV[l]);
    return { T, soft:isSoft(R), get level(){ return l; }, get ms(){ return ms.length ? med(ms) : 0; }, set, hold(v){ off = v; },
      // время меряем раз в пять кадров
      begin(){ T.poll(); if (T.ok && n++ % 5 === 0) T.begin(v => { ms.push(v); if (ms.length > 9) ms.shift(); }); },
      end(){ T.end();
        const now = performance.now(), d = now - last; last = now; pace += (Math.min(d, 60) - pace)*.05; even = d < 24 && pace < 18 ? even + d : 0;
        if (forced >= 0 || off) return;
        if (T.ok){
          if (ms.length < 7 || now - tCh < 1200) return;
          const g = med(ms);
          // v240: карта без нагрузки сбрасывает частоту, и её счётчик показывает 30 мс при ровных 60 кадрах/с. Мельчим, только если и сами кадры идут медленно
          if (g > 17 && pace > 19.5 && l < LAST){ let j = l + 1; while (j < LAST && g*cost(j)/cost(l) > 15) j++; set(j); }
          else if (l > 0 && now - tCh > 4000 && g*cost(l - 1)/cost(l) < 13.5) set(l - 1);
          else if (l > 0 && even > 6000 && now - tCh > 8000 && ups < 3){ ups++; set(l - 1); }           // кадры ровные, а счётчик завышен — возвращаем резкость
        } else {
          if (d > 400){ ms = []; return; }                                // вкладка была скрыта
          ms.push(d); if (ms.length > 45) ms.shift(); if (ms.length < 45 || now - tCh < 1500) return;
          const g = med(ms);
          if (g > 24 && l < LAST) set(l + 1);
          else if (g < 17.8 && l > 0 && ups < 2 && now - tCh > 20000){ ups++; set(l - 1); }
        } } };
  }

  const HP_F = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform float smoothWidth; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float m = max(c.r, max(c.g, c.b));
      if (!(m > 0.0)) { gl_FragColor = vec4(0.0); return; }                // пусто или не число: иначе размытие разнесёт сбой по всему кадру
      c = m < 1.0e4 ? max(c, 0.0)*min(1.0, 3.0/m) : vec3(3.0);
      gl_FragColor = vec4(c*smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, m), 1.0); }`;
  const DEV = { uniforms: { tDiffuse:{ value:null }, tGlow:{ value:null }, uK:{ value:.72 }, uWh:{ value:.85 }, uDof:{ value:0 }, uFc:{ value:new THREE.Vector3(.69, .5, 1.6) }, uFr:{ value:new THREE.Vector2(.30, .78) }, uEx:{ value:1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tGlow; uniform float uK; uniform float uWh; uniform float uDof; uniform vec3 uFc; uniform vec2 uFr; uniform float uEx; varying vec2 vUv;
    // v204: микромир как в макросъёмке — резко у точки внимания, к краям кадра мягче. uFc — центр и пропорции кадра, uDof — радиус в долях высоты
    vec3 soft(vec2 u){ vec2 d = (u - uFc.xy)*vec2(uFc.z, 1.0); float k = smoothstep(uFr.x, uFr.y, length(d)); vec3 s = texture2D(tDiffuse, u).rgb; if (k < 0.02) return s; float r = uDof*k, a0 = 6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), w = 1.0; s = min(s, 4.0);
      for (int i = 0; i < 14; i++){ float f = float(i), q = sqrt((f + 0.5)/14.0), a = f*2.39996 + a0; vec3 t = texture2D(tDiffuse, u + vec2(cos(a)/uFc.z, sin(a))*q*r).rgb; if (t.r < 1.0e4){ s += min(t, 4.0); w += 1.0; } } return s/w; }
    void main(){ vec3 c = (uDof > 0.0001 ? soft(vUv) : texture2D(tDiffuse, vUv).rgb) + texture2D(tGlow, vUv).rgb; c *= uEx; float m = max(c.r, max(c.g, c.b));
      if (!(m > 0.0)) c = vec3(0.0); else if (m > 1.0e4) c = vec3(1.0);
      else { c = max(c, 0.0); float n = m < uK ? m : uK + (1.0 - uK)*(1.0 - exp(-(m - uK)/(1.0 - uK)));
        c = mix(c*(n/m), vec3(n), uWh*smoothstep(1.05, 3.4, m)); }
      gl_FragColor = vec4(c + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5)/200.0, 1.0); }` };

  // R — рендерер, list — [сцена, камера] по порядку, o — { str, rad, thr, wid }
  function make(R, list, o){
    if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.UnrealBloomPass || !THREE.ShaderPass) return null;
    const hdr = canHDR(R), par = { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat };
    const rt = hdr ? new THREE.WebGLMultisampleRenderTarget(4, 4, { ...par, type:THREE.HalfFloatType, stencilBuffer:true })   // stencil здесь ради 24-битной глубины: 16 бит не хватает прибору на титуле
      : new THREE.WebGLRenderTarget(4, 4, par);
    if (hdr) rt.samples = 2;
    const C = new THREE.EffectComposer(R, rt);
    list.forEach(([s, c], i) => { const p = new THREE.RenderPass(s, c); if (i){ p.clear = false; p.clearDepth = true; } C.addPass(p); });
    const B = new THREE.UnrealBloomPass(new THREE.Vector2(8, 8), o.str, o.rad, hdr ? o.thr : .3);
    if (hdr){
      [B.renderTargetBright, ...B.renderTargetsHorizontal, ...B.renderTargetsVertical].forEach(t => { t.texture.type = THREE.HalfFloatType; });
      B.materialHighPassFilter.fragmentShader = HP_F; B.highPassUniforms.smoothWidth.value = o.wid;
    }
    // свечение считаем как UnrealBloomPass, но не подмешиваем в сглаженный буфер (лишний полный проход и сведение
    // выборок), а отдаём последнему проходу отдельной картинкой
    B.render = (r, wb, rb) => {
      const ac = r.autoClear, q = B.fsQuad; r.autoClear = false;
      const put = (m, t) => { q.material = m; r.setRenderTarget(t); q.render(r); };
      B.highPassUniforms.tDiffuse.value = rb.texture; B.highPassUniforms.luminosityThreshold.value = B.threshold; put(B.materialHighPassFilter, B.renderTargetBright);
      let src = B.renderTargetBright;
      for (let i = 0; i < B.nMips; i++){ const m = B.separableBlurMaterials[i], u = m.uniforms;
        u.colorTexture.value = src.texture; u.direction.value = THREE.UnrealBloomPass.BlurDirectionX; put(m, B.renderTargetsHorizontal[i]);
        u.colorTexture.value = B.renderTargetsHorizontal[i].texture; u.direction.value = THREE.UnrealBloomPass.BlurDirectionY; put(m, B.renderTargetsVertical[i]);
        src = B.renderTargetsVertical[i]; }
      const cu = B.compositeMaterial.uniforms; cu.bloomStrength.value = B.strength*(1 + .30*BRE.v); D.uniforms.uEx.value = 1 + .055*BRE.v; cu.bloomRadius.value = B.radius; cu.bloomTintColors.value = B.bloomTintColors; put(B.compositeMaterial, B.renderTargetsHorizontal[0]);
      r.autoClear = ac;
    };
    C.addPass(B);
    const D = new THREE.ShaderPass(DEV); if (!hdr) D.uniforms.uK.value = 2;      // без HDR сжимать нечего: кадр проходит как есть
    D.needsSwap = false;       // иначе проходы каждый кадр меняются буферами: работают два сглаженных буфера вместо одного
    C.addPass(D); D.uniforms.tGlow.value = B.renderTargetsHorizontal[0].texture;
    // проходы 0… — сцены; пустые выключаем: каждый стоит сведения сглаженного буфера
    const show = (i, on) => { C.passes[i].enabled = on; };
    // three сводит после каждого прохода не только цвет, но и глубину; она никому не нужна, а на встроенных картах
    // это миллисекунды. Поэтому буфер создаём с глубиной сами, сразу после смены размера, и снимаем пометки
    const mark = on => { if (hdr) for (const t of [C.renderTarget1, C.renderTarget2]) t.depthBuffer = t.stencilBuffer = on; };
    const setup = () => { if (!hdr) return; const p = R.getRenderTarget(); R.setRenderTarget(C.readBuffer); R.setRenderTarget(p); mark(false); };
    const size = (w, h, pr) => { mark(true); C._pixelRatio = 1; C.setSize(Math.max(2, Math.round(w*pr)), Math.max(2, Math.round(h*pr))); setup(); };
    const samples = m => { if (!hdr) return; for (const t of [C.renderTarget1, C.renderTarget2]) if (t.samples !== m){ mark(true); t.samples = m; t.dispose(); } };
    const free = () => { B.dispose(); C.renderTarget1.dispose(); C.renderTarget2.dispose(); };
    return { C, B, D, hdr, samples, free, show, size, mats:[D.material, B.materialHighPassFilter, B.compositeMaterial, ...B.separableBlurMaterials] };
  }

  // для глав со своим холстом (Полёт, Атлас, Масштабы, Опыты): та же обработка и своя лестница качества.
  // setPR(k) — сообщить сцене плотность пикселей буфера: от неё зависят размеры точек
  function chapter(R, scn, cam, o, setPR){
    const P = make(R, [[scn, cam]], { str:.34, rad:.5, thr:.55, wid:.8, ...o }); let w = 4, h = 4, pr = 1, k = 1, L = null;
    if (!P) return { size(a, b){ setPR && setPR(R.getPixelRatio()); }, render(pre){ if (pre) pre(R.getPixelRatio()); R.render(scn, cam); }, free(){}, bloom:null };
    // v223: пока шейдеры новой сцены собираются, кадр не рисуется (на холсте остаётся прежний) — глава открывается без замирания
    let J = null; const prep = () => { J = SHC.job(R, [[scn, cam]], P.mats); };
    const fit = () => { P.size(w, h, pr*k); setPR && setPR(pr*k); };
    L = ladder(R, v => { k = v.s; P.samples(v.m); fit(); });
    return { size(a, b){ w = a; h = b; pr = Math.min(1.5, R.getPixelRatio()); fit(); }, prep, render(pre){ if (!J) prep(); if (!J.step(8)) return; L.begin(); if (pre) pre(pr*k); P.C.render(); L.end(); }, free: P.free, bloom: P.B, hdr: P.hdr, get level(){ return L.level; }, get ms(){ return L.ms; }, set: j => L.set(j) };
  }
  return { LV, make, ladder, chapter, timer, forced };
})();
