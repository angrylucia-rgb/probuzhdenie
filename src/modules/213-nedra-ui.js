/* ---------- v228: глубиномер и жесты «Погружения к ядру» ----------
   Циферблат — разрез Земли в настоящем масштабе: океан и кора на нём толщиной с линию. Давление и тяжесть — модель PREM ●,
   температура мантии — адиабата Кацуры (2022) ◐, ядра — оценки ◐. */
const NEDUI = (() => {
  const KM = [[6.5, 0], [7, .2], [7.5, 1], [8, 3.7], [8.5, 6], [9, 12.26], [9.5, 35], [10, 200], [10.5, 410], [11, 530], [11.5, 660], [12, 1800], [12.5, 2890], [13, 4000], [13.5, 5150], [14, 5900], [14.45, 6371]];
  const PR = [[0, .0001], [.2, .002], [3.7, .038], [6, .1], [12.26, .27], [35, .96], [200, 6.45], [410, 13.7], [530, 18.3], [660, 23.5], [1800, 76.9], [2890, 135.8], [3400, 188.7], [4000, 246], [4600, 294.5], [5150, 329], [5900, 358], [6371, 364]];
  const TC = [[0, 17], [.2, 10], [1, 4], [3.7, 2], [6, 60], [12.26, 200], [35, 600], [90, 1330], [200, 1445], [410, 1530], [530, 1650], [660, 1700], [1800, 2070], [2700, 2310], [2890, 3900], [4000, 4700], [5150, 5500], [6371, 5700]];
  const GR = [[0, 100], [35, 100], [200, 101], [660, 102], [1800, 101], [2500, 104], [2890, 109], [3400, 97], [4000, 80], [4600, 62], [5150, 45], [5800, 21], [6371, 0]];
  const LIT = [[6.5, "Солнце"], [7.3, "живые огни"], [7.75, "ваш фонарь"], [9.55, "жар камня"], [12.55, "жидкое железо"], [13.55, "белое железо"]];
  const at = (A, x) => { let i = 0; while (i < A.length - 2 && x > A[i + 1][0]) i++; return A[i][1] + (A[i + 1][1] - A[i][1])*clamp((x - A[i][0])/(A[i + 1][0] - A[i][0]), 0, 1); };
  const r2 = v => v < 10 ? Math.round(v*10)/10 : v < 100 ? Math.round(v) : v < 1000 ? Math.round(v/5)*5 : Math.round(v/10)*10, nf = v => { const s = String(v).split("."); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, "\u202f"); return s.join(SITE_LANG === "en" ? "." : ","); };
  const R = 58, rr = d => (1 - d/6371)*R, tk = Array.from({ length:48 }, (_, i) => { const a = i/48*TAU, b = i % 4 ? 67.5 : 65; return `M${(Math.sin(a)*b).toFixed(2)} ${(-Math.cos(a)*b).toFixed(2)}L${(Math.sin(a)*70).toFixed(2)} ${(-Math.cos(a)*70).toFixed(2)}`; }).join("");
  const el = document.createElement("aside"); el.className = "ndg"; el.id = "ndg"; el.setAttribute("aria-label", "Глубиномер");
  el.innerHTML = `<svg class="nd-dial" viewBox="-80 -80 160 160" aria-hidden="true"><defs>
    <linearGradient id="ndB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dca0"/><stop offset=".28" stop-color="#8d6830"/><stop offset=".5" stop-color="#e6c078"/><stop offset=".76" stop-color="#5a3f1a"/><stop offset="1" stop-color="#c79a50"/></linearGradient>
    <radialGradient id="ndE"><stop offset="0" stop-color="#fffbe9"/><stop offset=".185" stop-color="#ffeebc"/><stop offset=".195" stop-color="#ffc95e"/><stop offset=".53" stop-color="#f08a28"/><stop offset=".55" stop-color="#8e2f16"/><stop offset=".88" stop-color="#552013"/><stop offset=".90" stop-color="#2f3a5e"/><stop offset=".935" stop-color="#2b3454"/><stop offset=".94" stop-color="#3f4d22"/><stop offset="1" stop-color="#2b3518"/></radialGradient>
    <radialGradient id="ndG" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle r="77" fill="#0b0a0c"/><circle r="74.5" fill="none" stroke="url(#ndB)" stroke-width="5"/><circle r="71" fill="#0c0b10"/><path d="${tk}" stroke="#d6ac5e" stroke-opacity=".7" stroke-width=".9"/>
    <circle r="${R}" fill="url(#ndE)"/><circle r="${R}" fill="none" stroke="#6fb7e6" stroke-width=".9"/><circle r="${rr(2890)}" fill="none" stroke="#ffd890" stroke-opacity=".55" stroke-width=".5"/><circle r="${rr(5150)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/>
    <line id="ndLn" x1="0" x2="0" y1="${-R - 6}" y2="${-R}" stroke="#fff6dc" stroke-width="1.1"/><g id="ndPt"><circle r="6" fill="#fff3c8" fill-opacity=".28"/><circle r="2.7" fill="#fffdf4"/></g><circle r="71" fill="url(#ndG)"/></svg>
    <dl class="nd-rd"><div class="nd-k"><dt>Глубина</dt><dd id="ndKm"></dd></div><div><dt>Давление</dt><dd id="ndPr"></dd></div><div><dt>Температура</dt><dd id="ndT"></dd></div><div><dt>Ваш вес</dt><dd id="ndW"></dd></div><div><dt>Светит</dt><dd id="ndL"></dd></div></dl>`;
  const bx = document.createElement("div"); bx.className = "nd-act"; bx.id = "ndAct"; bx.innerHTML = `<button class="btn" id="ndLamp" aria-pressed="false" data-hover>Погасить фонарь</button><button class="btn" id="ndTime" aria-pressed="false" data-hover>Ускорить время</button><p>○ Пустот здесь нет: камень раздвинут, чтобы вы увидели</p>`;
  const cap = document.createElement("div"); cap.className = "nd-cap"; cap.innerHTML = `<b class="mono"></b><p></p>`; document.body.append(el, bx, cap);
  const Q = id => document.getElementById(id), D_ = { ln:Q("ndLn"), pt:Q("ndPt"), km:Q("ndKm"), pr:Q("ndPr"), t:Q("ndT"), w:Q("ndW"), l:Q("ndL"), lamp:Q("ndLamp"), time:Q("ndTime") };
  const put = (e, s) => { if (e.dataset.v !== s){ e.dataset.v = s; e.textContent = s; } };
  D_.lamp.onclick = () => { NEDRA.lamp(!NEDRA.S.lamp); D_.lamp.setAttribute("aria-pressed", String(!NEDRA.S.lamp)); D_.lamp.textContent = NEDRA.S.lamp ? "Погасить фонарь" : "Зажечь фонарь"; };
  D_.time.onclick = () => NEDRA.film(!NEDRA.S.film);
  let last = -1, wasF = null, stage = "";
  return { at:D => at(KM, D), update(D, on){
    const N = NEDRA.S, g = on && D > 6.72; if (on) NEDRA.near(D); el.classList.toggle("on", g); const a = on && N.on; bx.classList.toggle("on", a);
    if (g && Math.abs(D - last) > .002){ last = D; const k = at(KM, D), y = -rr(k); D_.ln.setAttribute("y2", y.toFixed(2)); D_.pt.setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
      put(D_.km, k < 1 ? nf(Math.round(k*100)*10) + " м" : nf(k > 12.2 && k < 12.4 ? 12.26 : r2(k)) + " км"); const p = at(PR, k); put(D_.pr, p < .05 ? nf(Math.max(1, Math.round(p*10000/10)*10)) + " атм" : "≈ " + nf(r2(p)) + " ГПа"); put(D_.t, "≈ " + nf(r2(at(TC, k))) + " °C"); put(D_.w, Math.round(at(GR, k)) + " %"); let s = LIT[0][1]; for (const [d, t] of LIT) if (D >= d) s = t; put(D_.l, s); }
    if (wasF !== N.film){ wasF = N.film; D_.lamp.disabled = !!N.film; D_.time.textContent = N.film ? "Вернуть" : "Ускорить время"; D_.time.setAttribute("aria-pressed", String(!!N.film)); }
    const f = N.film && a && NEDRA.el.k > .2; cap.classList.toggle("on", !!f); if (f){ const m = Math.round(N.filmT*20)/2; put(cap.children[0], "+ " + nf(m) + " млн лет"); const q = N.filmT < .5 ? "Камень твёрдый — и течёт: несколько сантиметров в год." : "Кристаллы легли вдоль потока. По ним сейсмические волны бегут быстрее — так узнают, куда течёт мантия."; if (stage !== q){ stage = q; cap.children[1].textContent = q; } } } };
})();
