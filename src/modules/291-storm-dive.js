/* ---------- v243: «Сердце бури» — спуск со страницы Юпитера ----------
   Страница замирает на своём кадре, поверх проступает полотно Изнанки с тем же шаром в том же месте, и дальше всё идёт там (185-iznanka-6main.js, «второй вход»).
   Здесь — кнопка, съёмка пролёта, высотомер и короткая научная подпись. Выход — подъём обратно, к тому же кадру. */
const STORM = (() => {
  let hold = false, vid = null, ui = null, on = false, card = null, shown = "";
  const video = () => { const e = document.createElement("video"); e.muted = true; e.defaultMuted = true; e.playsInline = true; e.setAttribute("playsinline", ""); e.preload = "auto"; e.crossOrigin = "anonymous";
    for (const [x, t] of [["film/storm-av1.mp4", 'video/mp4; codecs="av01.0.05M.08"'], ["film/storm.mp4", 'video/mp4; codecs="avc1.64001f"']]){ const s = document.createElement("source"); s.src = x; s.type = t; e.appendChild(s); } e.load(); return e; };
  const FACTS = [["s", "Молнии Юпитера бьют почти только в циклонах — таких, как этот. В центре Большого Красного Пятна, наоборот, почти штиль"],
    ["s", "Грозовые башни растут из водяных облаков, что на десятки километров ниже вас. «Юнона» снимала такие — около 50 км высотой"],
    ["s", "Вспышки розовато-белые: их цвет согласуется со свечением водорода и гелия"],
    ["h", "Небо синее, как на Земле: свет рассеивает водород. Вдали облака краснеют — синий теряется в пути первым"],
    ["t", "Облака посчитаны, а не сняты. Время идёт в 20 раз быстрее: иначе гром ближней башни летел бы больше минуты"]];
  function build(){ if (ui) return; ui = document.createElement("div"); ui.className = "stm"; ui.innerHTML = `<p class="stm-alt mono" aria-hidden="true"></p><button class="stm-i" type="button" aria-expanded="false" aria-controls="stmCard" data-hover>Что я вижу</button><section class="stm-card" id="stmCard" aria-label="Сердце бури"><h2>Сердце бури</h2><p class="mono">Юпитер · около 50° с. ш. · 1 бар · −107 °C</p><ul>${FACTS.map(([m, x]) => `<li>${mk(m)}<span>${esc(x)}</span></li>`).join("")}</ul></section>`; document.body.appendChild(ui); card = ui.querySelector(".stm-card");
    const b = ui.querySelector(".stm-i"); b.onclick = () => { const o = !card.classList.contains("on"); card.classList.toggle("on", o); b.setAttribute("aria-expanded", String(o)); document.body.classList.toggle("stm-open", o); b.textContent = o ? "Скрыть" : "Что я вижу"; }; }
  // высотомер: давление падает в e раз за 26 км, температура — на ~2° за километр до тропопаузы ◐
  function alt(z, mode){ const e = ui.querySelector(".stm-alt"), near = z < 90, q = Math.exp(-z/26), T = Math.max(114, 166 - 1.95*z) - 273, r = z >= 10000 ? Math.round(z/1000)*1000 : z >= 1000 ? Math.round(z/100)*100 : z >= 100 ? Math.round(z/10)*10 : Math.round(z);
    const s = mode === "in" ? "" : `${r.toLocaleString("ru-RU")} км` + (near ? ` · ${q.toFixed(q < .1 ? 2 : 1).replace(".", ",")} бар · −${Math.abs(Math.round(T))} °C` : ""); if (s !== shown){ shown = s; if (s) e.textContent = s; } ui.classList.toggle("fall", mode === "fall" || mode === "rise"); ui.classList.toggle("in", mode === "in"); }
  function done(){ document.body.classList.remove("stm-open"); hold = false; on = false; if (ui) ui.classList.remove("on", "fall", "in"); if (card) card.classList.remove("on"); vid = null; izMusicBack(); if (SOLAR) Music.planet(PLN_SND.jup); }
  return {
    get hold(){ return hold; }, get on(){ return on; },
    // страница Юпитера открыта — съёмку можно начать подгружать
    near(){ if (vid || on || navigator.connection && navigator.connection.saveData) return; setTimeout(() => { if (!vid && !on && humanOpen && jId === "jup" && Math.round(depth) === 0) vid = video(); }, 2500); },
    go(){ if (on || IZ.active || !(humanOpen && jId === "jup") || tr || zm) return; IZ.prime(); on = true; build(); if (!vid) vid = video(); depthT = 0; lastDepthInput = performance.now(); izMusicOff(); ui.classList.add("on"); const b = ui.querySelector(".stm-i"); b.textContent = "Что я вижу"; b.setAttribute("aria-expanded", "false");
      IZ.open({ cam: null, storm: { vid, cam(){ const v = Math.abs(depth) < .02 && SOLAR && SOLAR.jupView && SOLAR.jupView(); if (v) hold = true; return v || null; }, onAlt: alt }, onExit: done }); }
  };
})();
