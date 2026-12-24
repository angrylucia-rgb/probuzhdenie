/* ---------- v207: режим «без текста» ----------
   Одна кнопка (или клавиша T) — и остаётся сцена: панели, шкала, подписи гаснут, предмет встаёт по центру кадра.
   Листать, поворачивать, погружаться можно как обычно; на новой станции или слое внизу ненадолго проступает имя.
   Без движения мыши гаснут и кнопка возврата, и курсор. Работает на кольце, во всех погружениях и (v208) в главах со
   своим холстом: сдвиг кадра каждая глава снимает сама по BARE.k. */
const BARE = (() => {
  const b = document.body, btn = $("btnBare"), out = $("bareOut"), cap = $("bareCap");
  let known = false; try { known = localStorage.getItem("cosmo-bare") === "1"; } catch(e){}
  let on = false, k = 0, key = "", tCap = 0, tIdle = 0, pend = 0;
  const chap = () => document.querySelector(".ch-time.open");
  const wake = () => { if (!on) return; b.classList.remove("bare-idle"); clearTimeout(tIdle); tIdle = setTimeout(() => { if (on && known) b.classList.add("bare-idle"); }, 2600); };
  function set(v){
    if (v === on) return; on = v; b.classList.toggle("bare", on); b.classList.remove("bare-idle"); btn.setAttribute("aria-pressed", String(on)); out.hidden = !on; key = "";
    if (on){ toggleMenu(false); wake(); out.focus({ preventScroll:true }); } else { clearTimeout(tIdle); cap.classList.remove("on"); btn.focus({ preventScroll:true }); }
  }
  btn.onclick = () => set(true);
  out.onclick = () => { known = true; try { localStorage.setItem("cosmo-bare", "1"); } catch(e){} set(false); }; $("mBare").onclick = () => set(true);
  addEventListener("pointermove", wake, { passive:true }); addEventListener("pointerdown", wake, { passive:true });
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey;
  addEventListener("keydown", e => { wake();
    if (on && e.key === "Escape"){ e.stopImmediatePropagation(); e.preventDefault(); set(false); return; }
    if (e.code === "KeyT" && !typing(e) && !document.querySelector(".chapter.open:not(#chHuman):not(.ch-time):not(.c3)")){ e.preventDefault(); set(!on); } }, true);
  // имя станции или слоя: берём готовое из панели, когда буквы уже сложились
  function name(id){ if (id === key) return; key = id; clearTimeout(pend); cap.classList.remove("on"); if (!on || !id) return;
    pend = setTimeout(() => { const el = $("hdName"), s = (humanOpen ? el.dataset.t || el.textContent || "" : (DATA.ring[SHOT.i] || {}).name || "").trim(); if (!on || !s) return; cap.textContent = s; cap.classList.add("on"); clearTimeout(tCap); tCap = setTimeout(() => cap.classList.remove("on"), 3400); }, 1100); }
  // v222: имя сцены из «Созерцания» (для глав со своим холстом)
  const say = s => { clearTimeout(pend); cap.classList.remove("on"); pend = setTimeout(() => { if (!on) return; cap.textContent = s; cap.classList.add("on"); clearTimeout(tCap); tCap = setTimeout(() => cap.classList.remove("on"), 4200); }, 500); };
  return { say, get on(){ return on; }, get own(){ return k; }, get k(){ return Math.max(k, SHEET.k); }, set,
    step(dt, id){ const w = on ? 1 : 0; k += (w - k)*(1 - Math.exp(-dt*2.4)); if (Math.abs(w - k) < .001) k = w; if (on) name(chap() ? "" : id); } };
})();
