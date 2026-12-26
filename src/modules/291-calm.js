/* ---------- v222: «Созерцание» ----------
   Сайт сам медленно ведёт по выбранному пути: без текста, с тихой музыкой. Любое касание останавливает — и человек остаётся там, на что смотрел.
   Свои сцены не рисует: только переводит камеру теми же рычагами, что и рука, — target на кольце, depthT в погружении, — но плавно и медленно.
   Соседние сцены одного погружения и соседние станции соединены полётом; остальные — через темноту (#calmVeil).
   Сцена: { t, i | id, d | e, s — секунды покоя, sel — планета, trip — пролёт сквозь туманность }. */
const CALM = (() => {
  const J = (id, d, s, o) => ({ t:"j", id, d, s, ...(o || {}) }), A = (id, s, o) => ({ t:"atl", id, s, ...(o || {}) }), E = e => ({ t:"bio", e, s:42 }), B = (m, id, s) => ({ t:"obs", m, id, s });
  const SETS = [
    { id:"ring", nm:"Кольцо станций", sub:"Двенадцать станций по кругу: от Единого — в глубину атома и обратно", L:Array.from({ length:12 }, (_, i) => ({ t:"s", i, s:20 })) },
    { id:"in", nm:"Вглубь себя", sub:"Одно непрерывное погружение: тело, нейроны, клетка, ДНК, атом, пустота", L:[J("human", 4, 16), ...[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(d => J("human", d, 14)), J("g7", 0, 16), J("g7", 1, 14), J("g8", 0, 16), J("g8", 1, 13), J("g8", 2, 13), J("g9", 0, 16), J("g10", 0, 18), J("g11", 0, 24)] },
    { id:"out", nm:"К звёздам", sub:"От Земли наружу: Луна, планеты, Солнце, Галактика, сеть Вселенной", L:[J("earth", 0, 22), J("moon", 0, 22), J("jup", 0, 22), J("g4", 0, 14), J("g4", 0, 20, { sel:"sat" }), J("g4", 1, 24), J("g3", 1, 24), J("bh", 0, 18), J("bh", 2, 20), A("and", 26), J("g3", 0, 24), J("g2", 0, 28)] },
    { id:"life", nm:"Живая Земля", sub:"Камень раскрывается — и за ним оживает эпоха: от первых морей до наших дней", L:["archean", "ediacaran", "cambrian", "devonian", "carboniferous", "jurassic", "cretaceous", "paleogene", "pleistocene", "now"].map(E) },
    { id:"core", nm:"К центру Земли", sub:"Сквозь океан и камень — к железному снегу, а потом внутрь кристалла", L:[["dive", 34], [0, 16], ["uv", 24], ["film", 22], ["film", 24], ["film", 26], [0, 24], ["dive", 42], ["free", 40]].map(([g, s], k) => J("earth", 7 + k, s, { br:"litho", g })) },
    { id:"wood", nm:"В глубь леса", sub:"С вершины сейбы вниз, к корням: чем глубже, тем меньше вы сами", L:[[0, 24], [0, 22], ["film", 28], ["sig", 32], ["quo", 34]].map(([g, s], k) => J("earth", 7 + k, s, { br:"bio", g })) },
    { id:"deep", nm:"Туманности и тени", sub:"Полёты сквозь облака газа, чёрные дыры и далёкие галактики", L:[A("ori", 42, { trip:1 }), A("bet", 24), B("con", "ori", 30), A("crab", 42, { trip:1 }), B("gw", "gw250114", 36), A("eht", 26), A("m16", 42, { trip:1 }), A("q3c", 24), B("con", "cyg", 30), A("ome", 26), B("gw", "smbh", 36), A("and", 30)] },
    { id:"sky", nm:"Чужое небо", sub:"Постоять на других планетах и посмотреть вверх", L:[B("sky", "ocean", 44), B("sky", "mars", 46), B("sky", "trap", 40), B("sky", "enc", 44), B("sky", "omega", 34), B("sky", "iap", 40), B("sky", "titan", 32), B("sky", "moon", 48)] },
    { id:"edge", nm:"У края", sub:"Чёрные дыры, падающие звёзды и свет, который их огибает", L:[B("fall", "out", 40), B("lens", "ring", 34), B("tde", "full", 52), B("fall", "in", 50), B("kn", "gold", 40), B("lens", "clus", 34), B("fall", "hov", 48), B("grav", "eight", 30), B("hor", "const", 48)] },
    { id:"sleep", nm:"Перед сном", sub:"Засыпание, сновидения, глубокий сон — самая тихая прогулка", L:[J("dream", 0, 44), J("dream", 1, 44), J("dream", 2, 44), J("dream", 3, 60)] }
  ];
  const TIN = 2.6, TOUT = 1.7, GL = 6.5, KEY = "cosmo-calm", O = { p:0, snd:1, br:0, loop:0, fs:0 };
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) for (const k in O) if (v[k] === 0 || v[k] === 1) O[k] = v[k]; } catch(e){}
  const box = $("calm"), veil = $("calmVeil"), bar = $("calmDots"), ring = $("calmBr"), pill = $("calmPill"), ch = $("chCalm");
  let on = false, S = null, i = 0, ph = "", t = 0, T = 0, hold = 0, gl = null, raf = 0, last = 0, vT = 0, v = 0, act = 0, sndWe = false, fsWe = false, lock = null, tP = 0, tA = 0, tryT = 0;
  const pace = () => O.p ? 1.8 : 1, e5 = x => x*x*x*(x*(6*x - 15) + 10);
  const len = s => { let a = 0; s.L.forEach((q, k) => { a += q.s*pace(); if (k) a += link(s.L[k - 1], q) ? GL : TIN + TOUT + 1.5; }); return a; };
  // между сценами можно пролететь: 1 — по кольцу, 2 — внутри погружения, 3 — в следующее погружение сквозь последний слой
  function link(a, b){
    if (reduce || !a || !b || a.t !== b.t) return 0; if (a.t === "s") return b.i > a.i ? 1 : 0;
    if (a.t !== "j" || a.sel || b.sel) return 0; if (a.id === b.id) return 2;
    const N = JOURNEYS[a.id]; return b.d === 0 && a.d === N.levels().length - 1 && N.next() === b.id ? 3 : 0;
  }
  // мы на месте b и сцена успокоилась
  const there = b => b.t === "s" ? !locked() && Math.abs(pos - target) < .01 && stopOf(mod(Math.round(pos), 14)).st === b.i
    : b.t === "j" ? humanOpen && jId === b.id && !tr && !zm && hm > .96 && Math.abs(depth - b.d) < .03
    : b.t === "obs" ? OBS.on && OBS.m === b.m && OBS.id === b.id && t > 2.2 : b.t === "atl" ? ATL.on && ATL.id === b.id && t > 1.4 : b.t === "bio" ? BIO.on && t > 1.6 && (chBio.classList.contains("bio-strata") && (st => !st || st.ready)(BIO.dbg.strata()) || t > 12) : true;
  function put(b){
    NAV_SKIP = true;
    try { if (typeof solarOn === "function" && solarOn() && SOLAR.sel >= 0) solarSelect(-1);
      if (b.t === "s"){ closeChapters(); surface(); goTo(b.i); if (reduce || v > .9){ pos = target; } } else RT.go({ ...b, now:true }); } catch(e){ console.warn("[calm]", e); }
    finally { NAV_SKIP = false; }
  }
  function to(p){ ph = p; t = 0; }
  function show(k){ i = k; act = 0; bar.querySelectorAll("i").forEach((d, q) => { d.className = q < i ? "p" : q === i ? "c" : ""; }); }
  // к сцене k: полётом, если она соседняя, иначе через темноту
  function next(k){
    const a = S.L[i], b = S.L[k], m = k === i + 1 && ph === "hold" ? link(a, b) : 0; show(k);
    if (m){ gl = m === 1 ? { m, a:Math.round(target), b:Math.round(target) + uOfStation(b.i) - uOfStation(a.i) } : { m, a:a.d, b:m === 2 ? b.d : DMAX }; gl.T = m === 1 ? GL*(.4 + .75*(gl.b - gl.a)) : m === 3 ? GL*.8 : GL*Math.max(1, Math.abs(gl.b - gl.a)*.8); to("glide"); }
    else { gl = null; to("out"); }
  }
  function tick(now){
    raf = on ? requestAnimationFrame(tick) : 0; if (!on) return; const dt = Math.min(.1, (now - last)/1000 || 0); last = now; t += dt; T += dt;
    const b = S.L[i]; vT = ph === "out" || ph === "load" ? 1 : 0; v = clamp(v + (vT ? dt/TOUT : -dt/TIN), 0, 1); veil.style.opacity = (v*v*(3 - 2*v)).toFixed(3);
    // камера чуть дышит, будто её держит спокойная рука
    if (!reduce){ nx = Math.sin(T*.11)*1.05 + Math.sin(T*.067 + 1)*.45; ny = Math.sin(T*.083 + 2)*.8; }
    if (ph === "out"){ if (v >= 1){ put(b); to("load"); } }
    else if (ph === "load"){ if (t > 1.2 && there(b) || t > 14) hold0(b); }
    else if (ph === "glide"){
      const f = e5(Math.min(1, t/gl.T)), x = gl.a + (gl.b - gl.a)*f;
      if (gl.m === 1){ target = x; travel = false; lastInput = now; }
      else if (gl.m === 2 || !(tr || zm) && jId !== b.id){ depthT = Math.min(x, DMAX); lastDepthInput = now; }
      if (t >= gl.T){ if (gl.m === 1) target = Math.round(gl.b); else if (gl.m === 2) depthT = gl.b; if (there(b)) hold0(b); else if (t > gl.T + 16){ to("out"); } }
    }
    else if (ph === "hold"){
      // камень раскрывается, когда загружены и он сам, и панорама за ним; отсчёт покоя идёт от раскрытия
      if (b.t === "bio" && !act && t > 7*Math.sqrt(pace()) && t - tryT > .7){ tryT = t; if (BIO.dbg.panoOk() || t > 20) BIO.dbg.revive(); if (BIO.dbg.life() > .5){ act = 1; hold = t + (b.s - 7)*pace(); const n = S.L[i + 1]; if (n && n.t === "bio"){ const st = BIO.dbg.strata(); if (st) st.want(n.e); new Image().src = "pano/" + n.e + ".webp"; } } else if (t < 40) hold = t + 10; }
      if (b.g && !act && t > 7 && NEDRA.S.on && !reduce){ act = 1; if (b.g === "film") NEDRA.film(true); else NEDRA.S[b.g] = 1; }      // недра: на полпути сцена сама делает свой жест
      if (b.trip && !act){ act = 1; if (!reduce) ATL.trip(); }
      if (b.sel && !act && t > .1){ act = 1; const k = PLN.findIndex(p => p.k === b.sel); if (k >= 0) solarSelect(k); }
      if (t >= hold){ if (i < S.L.length - 1) next(i + 1); else if (O.loop) next(0); else stop(true); }
    }
  }
  function hold0(b){ hold = b.trip ? b.s : b.s*pace(); act = 0; tryT = 0; to("hold"); if (b.t === "atl" || b.t === "bio" || b.t === "obs") say(b); }
  function say(b){ const n = b.t === "obs" ? (OBS_SC.find(q => q.id === b.m).items().find(q => q.id === b.id) || {}).nm : b.t === "bio" ? (BIO_ERAS.find(q => q.id === b.e) || {}).nm : (ATL_OBJ.find(q => q.id === b.id) || {}).nm; if (n) BARE.say(n); }
  async function awake(){ try { if (on && !document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch(e){ lock = null; } }
  function wake(ms){ box.classList.add("aw"); clearTimeout(tA); tA = setTimeout(() => box.classList.remove("aw"), ms || 2600); }
  function start(id, k){
    const s = SETS.find(q => q.id === id); if (!s || on) return; S = s; on = true; T = 0; clearTimeout(tP); pill.classList.remove("on"); pill.hidden = true; RT.stop();
    if (O.fs && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().then(() => { if (on) fsWe = true; else document.exitFullscreen().catch(() => {}); }).catch(() => {});
    const sb = $("sound"); sndWe = false; if (O.snd && sb.getAttribute("aria-pressed") !== "true"){ sb.click(); sndWe = true; }
    toggleMenu(false); box.hidden = false; document.body.classList.add("calm-on"); box.classList.toggle("br", !!O.br); bar.innerHTML = S.L.map(() => "<i></i>").join("");
    veil.style.opacity = "0"; v = 0; show(k || 0); ph = ""; to("out"); BARE.set(true); wake(5200); awake(); $("calmStop").focus({ preventScroll:true });
    last = performance.now(); if (!raf) raf = requestAnimationFrame(tick);
  }
  // конец или касание: темнота уходит, возвращаются надписи — человек остаётся на том, что видел
  function stop(done){
    if (!on) return; on = false; const k = i, s = S; document.body.classList.remove("calm-on"); box.classList.remove("aw"); clearTimeout(tA);
    if (ph === "out" || ph === "load"){ if (ph === "out" && v < 1 && k) show(k - 1); }
    veil.style.transition = "opacity .9s"; veil.style.opacity = "0"; setTimeout(() => { veil.style.transition = ""; if (!on) box.hidden = true; }, 950);
    if (gl && ph === "glide" && gl.m === 1){ target = Math.round(target); lastInput = performance.now(); }
    if (sndWe && $("sound").getAttribute("aria-pressed") === "true") $("sound").click(); sndWe = false; nx = ny = 0;
    if (lock){ lock.release().catch(() => {}); lock = null; } if (fsWe && document.fullscreenElement) document.exitFullscreen().catch(() => {}); fsWe = false;
    BARE.set(false); if (ATL.on) ATL.trip(true);
    pill.innerHTML = `<span>${esc(done ? "Созерцание закончено" : "Созерцание остановлено")}</span><b>${esc(done ? "Ещё раз" : "Продолжить")}</b>`; pill.onclick = () => { pill.classList.remove("on"); start(s.id, done ? 0 : k); };
    pill.hidden = false; requestAnimationFrame(() => pill.classList.add("on")); clearTimeout(tP); tP = setTimeout(() => { pill.classList.remove("on"); setTimeout(() => { if (!on) pill.hidden = true; }, 600); }, 14000);
  }
  // касание, колесо и клавиши принимает прозрачный лист поверх сайта: до сцены они не доходят
  let down = 0; const eat = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
  box.addEventListener("pointerdown", e => { eat(e); down = 1; }); box.addEventListener("click", e => { eat(e); down = 0; stop(); });
  box.addEventListener("wheel", e => { eat(e); if (Math.abs(e.deltaY) + Math.abs(e.deltaX) > 3) stop(); }, { passive:false }); box.addEventListener("touchmove", eat, { passive:false }); box.addEventListener("touchend", e => { if (down){ eat(e); down = 0; stop(); } }, { passive:false });
  let mv = null; box.addEventListener("pointermove", e => { if (mv && Math.hypot(e.clientX - mv[0], e.clientY - mv[1]) > 4) wake(); mv = [e.clientX, e.clientY]; });
  KEYS.calm = e => { if (!on || e.ctrlKey || e.metaKey || e.altKey || /^(Shift|Control|Alt|Meta|CapsLock|F\d+)$/.test(e.key)) return; e.stopImmediatePropagation(); e.preventDefault();
    if (e.key === "ArrowRight" && i < S.L.length - 1){ if (ph === "hold" || ph === "glide"){ ph = ""; next(i + 1); } wake(); return; } if (e.key === "ArrowLeft" && i > 0){ if (ph === "hold" || ph === "glide"){ ph = ""; next(i - 1); } wake(); return; } stop(); };
  document.addEventListener("fullscreenchange", () => { if (on && fsWe && !document.fullscreenElement){ fsWe = false; stop(); } }); document.addEventListener("visibilitychange", () => { last = performance.now(); if (on && !document.hidden) awake(); });
  // ---- выбор прогулки ----
  const OPT = [["p", "Медленнее"], ["snd", "Музыка"], ["br", "Круг дыхания"], ["loop", "По кругу"], ["fs", "На весь экран"]].filter(o => o[0] !== "fs" || document.fullscreenEnabled);
  function cards(){
    $("calmOpt").innerHTML = OPT.map(([k, n]) => `<button class="tm-tog" data-k="${k}" aria-pressed="${!!O[k]}" data-hover>${esc(n)}</button>`).join("");
    $("calmOpt").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k; O[k] = O[k] ? 0 : 1; b.setAttribute("aria-pressed", String(!!O[k])); try { localStorage.setItem(KEY, JSON.stringify(O)); } catch(e){} if (k === "p") mins(); });
    $("calmList").innerHTML = SETS.map(s => `<button class="rt-card cm-card" data-r="${s.id}" data-hover><img src="calm/${s.id}.webp" alt="" width="640" height="360" loading="lazy" decoding="async"><b>${esc(s.nm)}</b><span>${esc(s.sub)}</span><i class="mono"></i></button>`).join("");
    $("calmList").querySelectorAll("[data-r]").forEach(b => b.onclick = () => start(b.dataset.r)); mins();
  }
  function mins(){ $("calmList").querySelectorAll("[data-r]").forEach((b, k) => { const m = Math.max(1, Math.round(len(SETS[k])/60)); b.lastChild.textContent = `≈ ${m} мин`; }); }
  function open(){ closeChapters(); toggleMenu(false); surface(); cards(); ch.classList.add("open"); ch.setAttribute("aria-hidden", "false"); $("calmClose").focus({ preventScroll:true }); }
  function close(){ ch.classList.remove("open"); ch.setAttribute("aria-hidden", "true"); }
  $("calmClose").onclick = close; $("toCalm").onclick = open; $("mCalm").onclick = open; $("rtCalm").onclick = open;
  return { open, close, start, stop, sets:SETS, get on(){ return on; }, get list(){ return ch.classList.contains("open"); }, dbg:{ get st(){ return { id:S && S.id, i, ph, t:+t.toFixed(1), hold, v:+v.toFixed(2), n:S ? S.L.length : 0 }; }, len, link, cut(){ if (ph === "hold") t = hold; } } };
})();
function closeCalm(){ CALM.close(); }
