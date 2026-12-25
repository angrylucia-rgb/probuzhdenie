/* ---------- v228: глубиномер и жесты «Погружения к ядру» ----------
   Циферблат — разрез Земли в настоящем масштабе: океан и кора на нём толщиной с линию. Давление и тяжесть — модель PREM ●,
   температура мантии — адиабата Кацуры (2022) ◐, ядра — оценки ◐. */
const NEDUI = (() => {
  const KM = [[6.5, 0], [7, .025], [7.5, 1], [8, 3.7], [8.5, 6], [9, 12.26], [9.5, 35], [10, 200], [10.5, 410], [11, 530], [11.5, 660], [12, 1800], [12.5, 2888], [13, 2900], [13.5, 5150], [14, 5900], [14.45, 6371]];
  const PR = [[0, .0001], [.2, .002], [3.7, .038], [6, .1], [12.26, .27], [35, .96], [200, 6.45], [410, 13.7], [530, 18.3], [660, 23.5], [1800, 76.9], [2890, 135.8], [3400, 188.7], [4000, 246], [4600, 294.5], [5150, 329], [5900, 358], [6371, 364]];
  const TC = [[0, 17], [.2, 10], [1, 4], [3.7, 2], [6, 60], [12.26, 200], [35, 600], [90, 1330], [200, 1445], [410, 1530], [530, 1650], [660, 1700], [1800, 2070], [2700, 2310], [2890, 3900], [4000, 4700], [5150, 5500], [6371, 5700]];
  const GR = [[0, 100], [35, 100], [200, 101], [660, 102], [1800, 101], [2500, 104], [2890, 109], [3400, 97], [4000, 80], [4600, 62], [5150, 45], [5800, 21], [6371, 0]];
  const LIT = [[6.5, "Солнце"], [7.3, "живые огни"], [7.75, "ваш фонарь"], [9.55, "жар камня"], [12.45, "жидкое железо"], [13.55, "белое железо"]];
  // время вертикального пути волн с поверхности, с: P и S по модели PREM ● (S в жидком внешнем ядре нет)
  const TP = [[0, 0], [12, 2.1], [35, 5.3], [200, 25.8], [410, 50], [660, 75.5], [1200, 123.3], [1800, 172.5], [2400, 218.9], [2890, 255.2], [3400, 315.3], [4000, 380.6], [5150, 496], [5760, 551], [6371, 605]], TS = [[0, 0], [12, 3.8], [35, 9.5], [200, 46.5], [410, 91.3], [660, 138.4], [1200, 224], [1800, 313.8], [2400, 399.8], [2890, 467.9]], inv = A => A.map(q => [q[1], q[0]]), KP = inv(TP), KS = inv(TS), FAST = 110;
  const at = (A, x) => { let i = 0; while (i < A.length - 2 && x > A[i + 1][0]) i++; return A[i][1] + (A[i + 1][1] - A[i][1])*clamp((x - A[i][0])/(A[i + 1][0] - A[i][0]), 0, 1); };
  const r2 = v => v < 10 ? Math.round(v*10)/10 : v < 100 ? Math.round(v) : v < 1000 ? Math.round(v/5)*5 : Math.round(v/10)*10, nf = v => { const s = String(v).split("."); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, "\u202f"); return s.join(SITE_LANG === "en" ? "." : ","); };
  const R = 58, rr = d => (1 - d/6371)*R, tk = Array.from({ length:48 }, (_, i) => { const a = i/48*TAU, b = i % 4 ? 67.5 : 65; return `M${(Math.sin(a)*b).toFixed(2)} ${(-Math.cos(a)*b).toFixed(2)}L${(Math.sin(a)*70).toFixed(2)} ${(-Math.cos(a)*70).toFixed(2)}`; }).join("");
  const el = document.createElement("aside"); el.className = "ndg"; el.id = "ndg"; el.setAttribute("aria-label", "Глубиномер");
  el.innerHTML = `<button class="nd-hit" id="ndHit" data-hover aria-label="Удар: пустить сейсмическую волну"><svg class="nd-dial" viewBox="-80 -80 160 160" aria-hidden="true"><defs>
    <clipPath id="ndCe"><circle r="${R}"/></clipPath><clipPath id="ndCm"><path clip-rule="evenodd" d="M${-R} 0A${R} ${R} 0 1 0 ${R} 0A${R} ${R} 0 1 0 ${-R} 0ZM${-rr(2890)} 0A${rr(2890)} ${rr(2890)} 0 1 0 ${rr(2890)} 0A${rr(2890)} ${rr(2890)} 0 1 0 ${-rr(2890)} 0Z"/></clipPath>
    <linearGradient id="ndB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dca0"/><stop offset=".28" stop-color="#8d6830"/><stop offset=".5" stop-color="#e6c078"/><stop offset=".76" stop-color="#5a3f1a"/><stop offset="1" stop-color="#c79a50"/></linearGradient>
    <radialGradient id="ndE"><stop offset="0" stop-color="#fffbe9"/><stop offset=".185" stop-color="#ffeebc"/><stop offset=".195" stop-color="#ffc95e"/><stop offset=".53" stop-color="#f08a28"/><stop offset=".55" stop-color="#8e2f16"/><stop offset=".88" stop-color="#552013"/><stop offset=".90" stop-color="#2f3a5e"/><stop offset=".935" stop-color="#2b3454"/><stop offset=".94" stop-color="#3f4d22"/><stop offset="1" stop-color="#2b3518"/></radialGradient>
    <radialGradient id="ndG" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle r="77" fill="#0b0a0c"/><circle r="74.5" fill="none" stroke="url(#ndB)" stroke-width="5"/><circle r="71" fill="#0c0b10"/><path d="${tk}" stroke="#d6ac5e" stroke-opacity=".7" stroke-width=".9"/>
    <circle r="${R}" fill="url(#ndE)"/><circle r="${R}" fill="none" stroke="#6fb7e6" stroke-width=".9"/><circle r="${rr(2890)}" fill="none" stroke="#ffd890" stroke-opacity=".55" stroke-width=".5"/><circle r="${rr(5150)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/>
    <g clip-path="url(#ndCm)"><circle id="ndWs" cy="${-R}" r="0" fill="none" stroke="#8fc4ff" stroke-width="2.2" opacity="0"/></g><g clip-path="url(#ndCe)"><circle id="ndWp" cy="${-R}" r="0" fill="none" stroke="#fff3cf" stroke-width="2.2" opacity="0"/></g><line id="ndLn" x1="0" x2="0" y1="${-R - 6}" y2="${-R}" stroke="#fff6dc" stroke-width="1.1"/><g id="ndPt"><circle r="6" fill="#fff3c8" fill-opacity=".28"/><circle r="2.7" fill="#fffdf4"/></g><circle r="71" fill="url(#ndG)"/></svg><span aria-hidden="true">Удар</span></button>
    <dl class="nd-rd"><div class="nd-k"><dt>Глубина</dt><dd id="ndKm"></dd></div><div><dt>Давление</dt><dd id="ndPr"></dd></div><div><dt>Температура</dt><dd id="ndT"></dd></div><div><dt>Ваш вес</dt><dd id="ndW"></dd></div><div><dt>Светит</dt><dd id="ndL"></dd></div></dl>`;
  // жесты слоёв: [имя, пока выключено, пока включено, показывать?]
  const N0 = NEDRA.S, ACT = { 7:[["dive", "Нырнуть в сумерки", "Подняться к свету"], ["lamp", "Зажечь фонарь", "Погасить фонарь", () => N0.dv > .55]], 8:[["lamp", "Зажечь фонарь", "Погасить фонарь"]], 9:[["uv", "Ультрафиолет", "Обычный свет"]], 10:[["lamp", "Зажечь фонарь", "Погасить фонарь", () => !N0.film], ["film", "Ускорить время", "Вернуть"]], 11:[["uv", "Показать воду", "Скрыть воду", () => !N0.film], ["film", "Ослабить давление", "Вернуть давление"]], 12:[["film", "Ускорить время", "Вернуть"]], 13:[["stop", "Остановить вращение", "Вернуть вращение"]], 14:[["dive", "Дойти до центра", "Вернуться"]] };
  const NOTE = { 9:"○ Залы таких кристаллов находили на глубине 300 м. Глубже камень сплошной", 10:"○ Пустот здесь нет: камень раздвинут, чтобы вы увидели", 11:"○ Камень раздвинут, кристаллы увеличены. Синий цвет рингвудита — настоящий", 12:"○ Вы видите тепло: сам камень непрозрачен. Потоки рассчитаны по законам физики", 13:"○ Просвета здесь нет: камень лежит прямо на железе", 14:"○ Просвета между кристаллами нет: они сомкнуты в сплошной шар" };
  const SAY = { 7:() => N0.dv < .6 ? 0 : N0.lamp ? ["≈ 600 м", "Сюда доходит меньше сотой доли дневного света. Кашалот ныряет в эту тьму за кальмарами — иногда на два часа."] : ["живой свет", "Вспышками здесь пугают, зовут и охотятся. Проведите рукой: потревоженная вода отвечает светом."],
    8:() => N0.lamp ? 0 : ["тепловое свечение", "Жерла с водой в 370 °C чуть светятся сами, но глазу этого не увидеть. Есть бактерия, которой такого света хватает для фотосинтеза."],
    9:() => N0.uv ? ["свет, которого не видно", "Под ультрафиолетом минералы светятся сами: кальцит — красным, виллемит — зелёным, флюорит — синим."] : 0,
    11:() => N0.uv ? ["вода без капель", "Водород и кислород вплетены прямо в решётку. Если так увлажнён весь слой, в камне заперт целый океан."] : 0,
    14:() => N0.dv > .5 && N0.dive ? ["центр Земли", "Планета тянет вас поровну во все стороны. Вес исчез — и железный снег повис."] : 0,
    13:() => N0.stop ? ["поле гаснет", "Без вращения вихри распадаются, динамо останавливается. Магнитный щит Земли угас бы за десятки тысяч лет."] : 0 };
  const bx = document.createElement("div"); bx.className = "nd-act"; bx.id = "ndAct"; bx.innerHTML = `<button class="btn" id="ndLamp" aria-pressed="false" data-hover></button><button class="btn" id="ndTime" aria-pressed="false" data-hover></button><p></p>`;
  const cap = document.createElement("div"); cap.className = "nd-cap"; cap.innerHTML = `<b class="mono"></b><p></p>`; document.body.append(el, bx, cap);
  const Q = id => document.getElementById(id), D_ = { ln:Q("ndLn"), pt:Q("ndPt"), km:Q("ndKm"), pr:Q("ndPr"), t:Q("ndT"), w:Q("ndW"), l:Q("ndL"), lamp:Q("ndLamp"), time:Q("ndTime"), ws:Q("ndWs"), wp:Q("ndWp") };
  let hit = -1; Q("ndHit").onclick = () => { hit = 0; };
  const tm = s => s < 60 ? nf(s < 9.5 ? Math.round(s*10)/10 : Math.round(s)) + " с" : Math.floor(Math.round(s)/60) + " мин " + Math.round(s) % 60 + " с";
  const put = (e, s) => { if (e.dataset.v !== s){ e.dataset.v = s; e.textContent = s; } };
  const act = k => { if (k === "lamp") NEDRA.lamp(!N0.lamp); else if (k === "film") NEDRA.film(!N0.film); else N0[k] = N0[k] ? 0 : 1; };
  const B2 = [D_.lamp, D_.time], nt = bx.querySelector("p"); B2.forEach(b => { b.onclick = () => { if (b.dataset.k) act(b.dataset.k); }; });
  let last = -1, key = "";
  const kmAt = D => Math.abs(D - 14) < .5 ? Math.max(at(KM, D), 5900 + 471*smooth(0, .95, N0.dv)*(D < 14 ? clamp((D - 13.5)*2, 0, 1) : 1)) : Math.abs(D - 7) < .5 ? Math.max(at(KM, D), .025*Math.pow(24, N0.dv)*(D < 7 ? clamp((D - 6.5)*2, 0, 1) : 1)) : at(KM, D);
  // «Удар»: волны бегут по разрезу Земли в 110 раз быстрее настоящих и высвечивают камень, когда доходят до слоя
  function wave(k, on, dt){ if (hit < 0){ N0.qp = N0.qs = -1; return 0; } hit += dt; const t = hit*FAST, kp = at(KP, t), ks = at(KS, t), ap = at(TP, k)/FAST, solid = k > 3.6 && k < 2895, as = at(TS, Math.min(k, 2890))/FAST; const o = 1 - smooth(5.6, 7, hit);
    D_.wp.setAttribute("r", (kp/6371*R).toFixed(1)); D_.wp.setAttribute("opacity", (o*(1 - smooth(5.4, 6, hit))).toFixed(2)); D_.ws.setAttribute("r", (ks/6371*R).toFixed(1)); D_.ws.setAttribute("opacity", (o*(1 - .8*smooth(4.25, 5, hit))).toFixed(2)); N0.qp = hit - ap; N0.qs = solid ? hit - as : -1;
    if (hit > 13 || !on){ hit = -1; D_.wp.setAttribute("opacity", 0); D_.ws.setAttribute("opacity", 0); N0.qp = N0.qs = -1; return 0; }
    if (hit < ap) return ["волна в пути", "Удар на поверхности — и дрожь бежит сквозь всю планету. Здесь её ход ускорен в 110 раз."];
    if (k < 3.6) return ["волна P — это звук", "В воде она бежит быстрее, чем в воздухе, в четыре раза. Поперечную волну S вода не пропускает вовсе."];
    if (!solid) return ["P: " + tm(at(TP, k)), k < 5150 ? "Быстрая волна P дошла. Поперечная S погасла у берега: жидкость её не пропускает. Так и узнали, что внешнее ядро жидкое." : "Волна P прошла сквозь жидкое железо и ускорилась в твёрдом. По таким волнам Инге Леманн и нашла внутреннее ядро."];
    return hit < as ? ["P: " + tm(at(TP, k)), "Первой приходит волна P: она сжимает камень, как звук."] : ["P: " + tm(at(TP, k)) + " · S: " + tm(at(TS, k)), "Следом — поперечная S: она качает камень из стороны в сторону. По разнице времён видят недра насквозь."]; }
  let lastT = 0;
  return { at:kmAt, hit(){ hit = 0; }, update(D, on){
    const N = NEDRA.S, g = on && D > 6.72; if (on) NEDRA.near(D); el.classList.toggle("on", g); const a = on && N.on; bx.classList.toggle("on", a);
    if (g && Math.abs(D + N0.dv*.5 + N0.lamp*9 + N0.uv*9 - last) > .002){ last = D + N0.dv*.5 + N0.lamp*9 + N0.uv*9; const k = kmAt(D), y = -rr(k); D_.ln.setAttribute("y2", y.toFixed(2)); D_.pt.setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
      put(D_.km, k < 1 ? nf(Math.round(k*100)*10) + " м" : nf(k > 12.2 && k < 12.4 ? 12.26 : r2(k)) + " км"); const p = at(PR, k); put(D_.pr, p < .05 ? nf(p < .01 ? Math.max(1, Math.round(p*9869)) : Math.round(p*986.9)*10) + " атм" : "≈ " + nf(r2(p)) + " ГПа"); put(D_.t, "≈ " + nf(r2(at(TC, k))) + " °C"); put(D_.w, Math.round(k > 6360 ? 0 : at(GR, k)) + " %"); let s = LIT[0][1]; for (const [d, t] of LIT) if (D >= d) s = t; if (D > 6.9 && D < 7.75) s = N0.dv < .5 ? "Солнце" : N0.lamp ? "ваш фонарь" : "живые огни"; if (!N0.lamp && D > 7.75 && D < 8.5) s = "сами источники"; if (N0.uv && D > 8.5 && D < 9.5) s = "минералы"; if (D > 11.5 && D < 12.45) s = "жар глубин"; put(D_.l, s); }
    const nw = performance.now(), qw = wave(kmAt(D), g, Math.min(.1, (nw - lastT)/1000)); lastT = nw;
    if (!a && !qw){ if (cap.classList.contains("on")) cap.classList.remove("on"); return; }
    const L = N.L, A = ACT[L] || [], ks = L + "|" + A.map(q => q[0] + (N[q[0]] ? 1 : 0) + (q[3] ? q[3]() ? 1 : 0 : 1)).join();
    if (ks !== key){ key = ks; B2.forEach((b, i) => { const q = A.length > 1 ? A[i] : i ? A[0] : null, vis = q && (!q[3] || q[3]()); b.hidden = !vis; if (!q){ b.dataset.k = ""; return; } b.dataset.k = q[0]; const on = !!N[q[0]]; b.textContent = q[on ? 2 : 1]; b.setAttribute("aria-pressed", String(q[0] === "lamp" ? !on : on)); }); nt.textContent = NOTE[L] || ""; }
    let c = 0; const ft = N.film && NEDRA.el.k > .2 ? N.filmT : -1;
    if (ft >= 0) c = L === 10 ? ["+ " + nf(Math.round(ft*20)/2) + " млн лет", ft < .5 ? "Камень твёрдый — и течёт: несколько сантиметров в год." : "Кристаллы легли вдоль потока. По ним сейсмические волны бегут быстрее — так узнают, куда течёт мантия."]
      : L === 11 ? ["≈ " + nf(Math.round(18.3 - 6.3*smooth(.05, .8, ft))) + " ГПа", ft < .5 ? "Давление ослабевает, и атомы теряют тесный порядок." : "Те же атомы — другой узор: синий рингвудит стал зелёным оливином, камнем верхней мантии."]
      : ["+ " + nf(Math.round(ft*30)*10) + " млн лет", ft < .5 ? "Горячее всплывает столбами. Холодная плита тонет на сантиметр-полтора в год." : "Плита легла на дно и сгребает плотное вещество в подземные материки."];
    else if (SAY[L]) c = SAY[L]();
    if (qw) c = qw; cap.classList.toggle("on", !!c); bx.classList.toggle("say", !!c); if (c){ put(cap.children[0], c[0]); put(cap.children[1], c[1]); }
  } };
})();
