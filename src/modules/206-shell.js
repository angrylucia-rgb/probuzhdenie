/* ---------- v219: общая оболочка — размер текста, подсказки жестов, «Продолжить» ---------- */
// размер текста: три ступени; --tz применяется к тексту панелей и карточек (015-css-shell.css), сцена не меняется
const TZ = (() => {
  const root = document.documentElement, say = $("tzSay"), NM = ["Обычный текст", "Текст крупнее", "Самый крупный текст"], bs = [...document.querySelectorAll("[data-tz]")];
  let n = 0, tm = 0; try { n = clamp(+localStorage.getItem("cosmo-text") || 0, 0, 2) | 0; } catch(e){}
  function put(){ if (n) root.dataset.tz = n; else delete root.dataset.tz; bs.forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.tz === n))); $("btnText").classList.toggle("big", n > 0); }
  function set(v, quiet){ n = v; put(); try { localStorage.setItem("cosmo-text", String(n)); } catch(e){} if (!quiet){ say.textContent = NM[n]; say.classList.add("on"); clearTimeout(tm); tm = setTimeout(() => say.classList.remove("on"), 1500); } dispatchEvent(new Event("textsize")); }
  put(); $("btnText").onclick = () => set((n + 1) % 3); bs.forEach(b => b.onclick = () => set(+b.dataset.tz, true));
  return { get n(){ return n; }, set };
})();

/* подсказки жестов: появляются у предмета один раз, гаснут сами или от первого движения; вернуть — кнопка «?».
   Главы с живой подсказкой (#dmHint, #bioHint, #hdHint) отдают свой текст: сама строка в панели больше не висит. */
const GUIDE = (() => {
  const el = $("guide"), btn = $("btnHelp"), KEY = "cosmo-hints", touch = matchMedia("(pointer:coarse)").matches;
  let seen = new Set(), key = "", ready = 0, on = false, t0 = 0, tm = 0, ts = 0; try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch(e){}
  const IC = {
    drag:`<path d="M9 11V5.5a1.5 1.5 0 013 0V10m0-1.5a1.5 1.5 0 013 0V11m0-1a1.5 1.5 0 013 0v4.500a5 5 0 01-5 5h-1.500a5 5 0 01-4-2L5 14a1.5 1.5 0 012.5-1.700L9 14z"/><path d="M4 4H1.500m0 0L3.5 2M1.5 4l2 2M20 4h2.500m0 0l-2-2m2 2l-2 2"/>`,
    wheel:`<rect x="7" y="3" width="10" height="17" rx="5"/><path class="gd-w" d="M12 7v3.5"/>`,
    swipe:`<path d="M9 13V7.500a1.5 1.5 0 013 0V12m0-1.500a1.5 1.5 0 013 0V13m0-1a1.5 1.5 0 013 0v3a5 5 0 01-5 5h-1.500a5 5 0 01-4-2L5 15.500a1.5 1.5 0 012.5-1.700L9 15.500z"/><path class="gd-w" d="M3 9V2.500m0 0L1.200 4.500M3 2.500l1.800 2"/>`,
    tap:`<path d="M9 13V7.500a1.5 1.5 0 013 0V12m0-1.500a1.5 1.5 0 013 0V13m0-1a1.5 1.5 0 013 0v3a5 5 0 01-5 5h-1.500a5 5 0 01-4-2L5 15.500a1.5 1.5 0 012.5-1.700L9 15.500z"/><path d="M6 7.500a4.5 4.5 0 019 0"/>`,
    pinch:`<path d="M4 20l5-5m0 0H5.500M9 15v3.500M20 4l-5 5m0 0h3.500M15 9V5.5"/>`,
    eye:`<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>`
  };
  const kind = s => /колес|листа|scroll|wheel|swipe/i.test(s) ? (touch ? "swipe" : "wheel") : /тян|поверн|ползун|двигайте|drag|pull|turn|rotat|slider|move the/i.test(s) ? "drag" : /наж|косни|клик|click|press|tap|hover|point|навед/i.test(s) ? "tap" : "eye";
  const split = id => { const e = $(id); return e ? e.textContent.split(" · ").map(s => s.trim()).filter(Boolean).slice(0, 3).map(s => [kind(s), s[0].toUpperCase() + s.slice(1)]) : []; };
  const S = {
    ring: () => touch ? [["tap", "Коснитесь предмета — внутрь"], ["swipe", "Проведите вверх — следующая станция"]] : [["tap", "Нажмите на предмет — внутрь"], ["wheel", "Листайте — следующая станция"]],
    chTime: () => [touch ? ["swipe", "Проведите вверх — глубже"] : ["wheel", "Листайте — глубже, кольцо за кольцом"], ["drag", "Тяните стрелку по кругу"], ["tap", "Нажмите на камень — событие"]],
    chTree: () => [["tap", "Нажмите на узел — ветвь"], ["drag", "Тяните — древо повернётся"]].concat(touch ? [] : [["wheel", "Колесо — ближе"]]),
    chThought: () => [["tap", "Нажмите на имя — карточка"], ["drag", "Тяните — вдоль времени"], touch ? ["pinch", "Два пальца — ближе"] : ["wheel", "Колесо — ближе"]],
    chDims: () => split("dmHint"), chBio: () => split("bioHint"), chHuman: () => split("hdHint"),
    chFly: () => FLY.m === "fly" ? [["tap", "Выберите цель и на чём лететь"], ["eye", "Затем нажмите «Лететь»"], ["drag", "Поверните стрелку скорости — небо изменится"]] : [],
    chAtl: () => [["drag", "Потяните — повернётся"]].concat(touch ? [] : [["wheel", "Колесо — ближе"]]),
    chCompass: () => CPI.on && document.querySelector(".cp-ans") ? [["tap", "Ответить можно и на компасе"]] : [],
    chMine: () => MNI.on ? [["tap", "Нажмите на камень — попадёте туда"]] : [],
    chObs: () => [["drag", "Потяните вбок — уйдёте от Земли"], touch ? ["pinch", "Два пальца — ближе"] : ["wheel", "Колесо — ближе"], ["tap", "Двойное нажатие — вернуть вид"]],
    chScl: () => [["drag", "Двигайте ползунок — камера отъедет"]]
  };
  function where(){
    if (menuOpen || INTRO.on || BARE.on || IZ.active || $("film").classList.contains("open") || document.querySelector(".srch.open, .bio-jr-on, .bio-deting, .bio-exting, .at-fly-on, .hg")) return "";
    const c = document.querySelector(".chapter.open"); if (c) return S[c.id] ? c.id : "";
    return insideOpen || pos < -.5 || locked() || Math.abs(target - pos) > .05 || stopOf(mod(Math.round(pos), 14)).st == null ? "" : "ring";
  }
  function place(id){
    const c = id === "ring" ? null : $(id), ph = innerWidth <= 760, toy = c && c.querySelector(".at-toy"), p = c && !ph ? (id === "chHuman" ? c : c.querySelector(".time-in, .cp-in, .mn-in")).getBoundingClientRect().right : 0;
    const R = innerWidth - (id === "chBio" && !ph ? 120 : 0), th = toy ? toy.offsetHeight + 16 : 0;
    el.style.left = (p + R)/2 + "px"; el.style.maxWidth = R - p - 24 + "px";
    el.style.bottom = (ph ? (SHEET.on ? innerHeight - SHEET.y + 12 + th : 250) : id === "chFly" ? 170 : id === "chBio" ? 118 : id === "ring" ? 44 : 34 + th) + "px";
  }
  function hide(){ if (!on) return; on = false; clearTimeout(ts); el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); clearTimeout(tm); }
  function show(id, L, k){
    el.innerHTML = L.map(([i, t]) => `<span><svg viewBox="0 0 24 24" class="gd-${i}" aria-hidden="true">${IC[i]}</svg>${esc(t)}</span>`).join("");
    // на телефоне подсказки идут по одной — сцена остаётся открытой
    clearTimeout(ts); if (innerWidth <= 760 && L.length > 1){ const sp = [...el.children]; let n = 0; (function one(){ sp.forEach((x, i) => { x.hidden = i !== n; }); place(id); if (++n < sp.length) ts = setTimeout(one, 3000); })(); } else place(id);
    on = true; t0 = performance.now(); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); clearTimeout(tm); tm = setTimeout(hide, innerWidth <= 760 ? 3000*L.length + 600 : 5200 + 1500*L.length);
    if (!seen.has(k)){ seen.add(k); try { localStorage.setItem(KEY, JSON.stringify([...seen].slice(-80))); } catch(e){} }
  }
  const hash = s => { let h = 7; for (const c of s) h = (h*31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  function cur(){ const id = where(); if (!id) return null; const L = S[id](); if (!L.length) return null; return { id, L, k: /Dims|Bio|Human/.test(id) ? id + hash(L.map(x => x[1]).join()) : id }; }
  setInterval(() => {
    const c = cur(), no = !c; if (btn.hidden !== no) btn.hidden = no;
    if (no){ hide(); key = ""; return; }
    if (c.k !== key){ if (on) hide(); key = c.k; ready = performance.now(); return; }
    if (!on && !seen.has(c.k) && TERMS.ok && !document.hidden && performance.now() - ready > 1900) show(c.id, c.L, c.k);
  }, 450);
  // первое настоящее движение по сцене гасит подсказку
  const act = e => { if (on && performance.now() - t0 > 900 && !(e.target.closest && e.target.closest("#btnHelp"))) hide(); };
  addEventListener("pointerdown", act, { capture:true, passive:true }); addEventListener("wheel", act, { capture:true, passive:true });
  btn.onclick = () => { if (on){ hide(); return; } const c = cur(); if (c) show(c.id, c.L, c.k); };
  return { get on(){ return on; }, hide };
})();

// «Продолжить»: последнее место хранится только в этом браузере (адрес места и его имя на языке страницы)
const AGAIN = (() => {
  const KEY = "astro-last", b = $("again"), nm = $("againNm"), SKIP = new Set(["iz", "storm", "compass", "mine", "routes", "ref", "calm"]);
  let v = null; try { v = JSON.parse(localStorage.getItem(KEY)); if (!v || typeof v.h !== "string" || v.h.length > 160) v = null; } catch(e){}
  const label = o => {
    if (o.t === "s" || o.t === "in") return ST[o.i].name; if (o.t === "po") return PORTALS[o.i].title;
    const w = navHere(), a = w && w.nm || "", h = document.querySelector(".ch-time.open .tm-card h3"), t = h ? h.textContent.trim() : "";
    return t && t !== a ? a + " · " + t : a;
  };
  function show(){ b.hidden = !v || !NAVH.ok(v.h); if (!b.hidden){ nm.textContent = v.l === SITE_LANG ? String(v.nm).slice(0, 60) : ""; } }
  b.onclick = () => { if (v) NAVH.go(v.h); };
  return {
    get has(){ return !!v; }, show, wipe(){ v = null; show(); },
    keep(o, h){ if (!o || !h || SKIP.has(o.t) || o.t === "s" && !o.i) return; setTimeout(() => { let n = ""; try { n = label(o); } catch(e){} v = { h, nm:n, l:SITE_LANG }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch(e){} show(); }, 60); }
  };
})();
