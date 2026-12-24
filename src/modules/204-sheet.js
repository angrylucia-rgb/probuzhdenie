/* ---------- v219: выдвижная карточка на телефоне ----------
   Панель главы или погружения — лист, который тянут за ручку. Три положения: сцена (виден только заголовок),
   пополам, чтение. Сцена сама встаёт в центр свободного места: BARE.k и SHEET.f() учитывают, где сейчас край листа.
   Положение живёт в переменной --sy (верх листа в пикселях) — по ней стоят пульты, колонна пластов, подсказки. */
const SHEET = (() => {
  const root = document.documentElement, mq = matchMedia("(max-width:760px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const PEEK = 76, HEAD = 60;
  let box = null, st = 1, y = innerHeight, goal = y, drag = null, next = null, raf = 0, last = 0, tKey = 0;
  const inset = k => parseFloat(getComputedStyle(root).getPropertyValue(k)) || 0;
  let sT = 0, sB = 0; const low = () => inset("--sab0") + inset("--tb");   // --tb — высота плашки условий
  const at = n => { const H = innerHeight; return n === 0 ? H - PEEK - sB : n === 2 ? HEAD + sT : Math.round(H*(box && box.id === "chHuman" ? .42 : .46)); };
  const on = () => mq.matches && !!box;
  const pane = b => b.id === "chHuman" ? b : b.querySelector(".time-in, .cp-in, .mn-in");
  function name(){ if (!box) return ""; const h = box.id === "chHuman" ? $("hdName") : box.querySelector(".tm-card h3, .cp-body h2, .mn-body h2") || box.querySelector(".tm-head .eyebrow"); return h ? (h.dataset.t || h.textContent || "").trim() : ""; }
  function put(v){ y = v; root.style.setProperty("--sy", v.toFixed(1) + "px"); }
  function mark(){
    if (!box) return; const h = box.querySelector(".sh-h");
    box.classList.toggle("sh-peek", st === 0); box.classList.toggle("sh-full", st === 2);
    if (h){ h.querySelector("b").textContent = name(); h.setAttribute("aria-label", st === 0 ? "Показать текст" : st === 1 ? "Развернуть текст" : "Вернуть сцену"); h.setAttribute("aria-expanded", String(st > 0)); }
  }
  function settle(){ mark(); dispatchEvent(new Event("sheet")); }
  function run(now){
    raf = 0; const dt = Math.min(.05, (now - last)/1000 || .016); last = now; if (drag) return;
    const d = goal - y; if (Math.abs(d) < .6 || calm.matches){ put(goal); settle(); return; }
    put(y + d*(1 - Math.exp(-dt*13))); raf = requestAnimationFrame(run);
  }
  function set(n, now){ st = n; if (!on()) return; goal = at(n); mark(); if (now){ put(goal); settle(); return; } if (!raf){ last = performance.now(); raf = requestAnimationFrame(run); } }
  // ручка — у каждой панели своя
  document.querySelectorAll(".ch-time, #chHuman, #chCompass, #chMine").forEach(b => {
    const p = pane(b); if (!p) return; const h = document.createElement("button"); h.type = "button"; h.className = "sh-h"; h.innerHTML = "<i></i><b></b>"; p.prepend(h);
    const start = e => { if (!on() || e.button > 0) return; const c = e.target.closest("button, a, input, select"); if (c && c !== h) return; drag = { id:e.pointerId, y0:e.clientY, s0:y, ly:e.clientY, lt:performance.now(), v:0, moved:false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch(_){} };   // захват сразу: быстрый взмах уходит с ручки раньше первого движения
    const mv = e => { if (!drag || e.pointerId !== drag.id) return; const dy = e.clientY - drag.y0; if (!drag.moved){ if (Math.abs(dy) < 6) return; drag.moved = true; box.classList.remove("sh-peek", "sh-full"); }
      const n = performance.now(), dt = Math.max(8, n - drag.lt); drag.v += ((e.clientY - drag.ly)/dt - drag.v)*.5; drag.ly = e.clientY; drag.lt = n; put(clamp(drag.s0 + dy, at(2), at(0))); };
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.moved) return; d.t = performance.now(); h._drag = d.t;
      const to = y + (d.t - d.lt < 90 ? d.v : 0)*170; let b0 = 0, m = 1e9; for (const n of [0, 1, 2]){ const q = Math.abs(at(n) - to); if (q < m){ m = q; b0 = n; } } set(b0); };
    for (const el of [h, p.querySelector(".tm-head"), p.querySelector(".hd-head")]) if (el){ el.classList.add("sh-g"); el.addEventListener("pointerdown", start); el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); }
    h.onclick = () => { if (h._drag && performance.now() - h._drag < 350) return; set(st === 1 ? 2 : 1); };
  });
  function sync(){
    const b = document.querySelector(".ch-time.open, #chCompass.c3.open, #chMine.c3.open") || document.querySelector("#chHuman.open");
    if (b === box) return; box = b; root.classList.toggle("sheet-on", on()); if (!b) return;
    sT = inset("--sat"); sB = low(); set(next == null ? 1 : next, true); next = null;
  }
  { const mo = new MutationObserver(sync); document.querySelectorAll(".ch-time, #chHuman, #chCompass, #chMine").forEach(c => mo.observe(c, { attributes:true, attributeFilter:["class"] })); }
  addEventListener("resize", () => { root.classList.toggle("sheet-on", on()); if (on()){ sT = inset("--sat"); sB = low(); set(st, true); } });
  setInterval(() => { if (!on()) return; if (st === 0) mark(); const b = low(); if (b !== sB && !drag){ sB = b; set(st); } }, 600);      // заголовок в полоске следует за выбором в сцене
  return {
    get on(){ return on(); }, get y(){ return on() ? y : innerHeight; }, get st(){ return st; }, set, up(){ if (next != null) next = 1; else if (st === 0) set(1); },
    first(n){ next = n; },                                          // с какого положения откроется следующая глава
    get k(){ if (!on()) return 0; const a = at(1), b = at(0); return clamp((y - a)/(b - a), 0, 1); },
    // насколько поднять центр сцены (px), чтобы она стояла посередине между шапкой и листом с пультом
    f(h, toy){ if (!on()) return 0; const t = toy && toy.offsetHeight ? toy.offsetHeight + 14 : 0; return (h/2 - (HEAD + sT + Math.max(y, at(1)) - t)/2)*(1 - BARE.own); },
    // во сколько раз уменьшить предмет, чтобы он поместился над пультом: ref — доля высоты экрана, под которую он рассчитан
    z(h, toy, ref){ if (!on()) return 1; const t = toy && toy.offsetHeight ? toy.offsetHeight + 14 : 0, q = clamp((Math.max(y, at(1)) - t - HEAD - sT)/(h*ref), .45, 1.25); return q + (1 - q)*BARE.own; },
    get key(){ return y + BARE.own*1e4 + Math.floor(performance.now()/700)*1e6; }
  };
})();
