/* ---------- v224: глава «Обсерватория» ----------
   Один холст и один «проявитель» на все сцены главы; небо (259-obs-2sky.js) печётся при входе, всё освобождается при выходе.
   Жесты одинаковы: тянуть — повернуть, колесо или два пальца — ближе, двойное нажатие — вернуть вид. */
const OBS_SC = [
  { id:"con", nm:"Созвездия в глубину", sub:"Рисунок неба — точка зрения наблюдателя", items:() => OBS_CON },
  { id:"gw", nm:"Слияние чёрных дыр", sub:"Рябь пространства-времени", items:() => OBS_GW }
];
const OBS = (() => {
  const box = $("chObs"), tabs = $("obsModes"), grid = $("obsList"), card = $("obsCard"), toy = $("obsToy"), labBox = $("obsLabs"); let cvs = $("obsCv");
  const PX = { value:1 }, nf = (n, d) => n.toLocaleString(SITE_LANG === "en" ? "en-US" : "ru-RU", { maximumFractionDigits:d || 0 });
  let open = false, built = false, raf = 0, last = 0, rend, scn, cam, FL = null, map = null, sky = null, S = null, md = "con", it = 0, W = 1, H = 1, hintT = "";
  const cfg = () => OBS_SC.find(s => s.id === md), items = () => cfg().items();

  /* подписи в пространстве: имя и расстояние; наехавшие друг на друга гаснут — остаётся более яркая */
  const LAB = (() => { let L = [], used = 0, pool = [], C = null, w = 1, h = 1; const v = new THREE.Vector3();
    return { begin(c, a, b){ C = c; w = a; h = b; L = []; C.updateMatrixWorld(); C.matrixWorldInverse.copy(C.matrixWorld).invert(); }, add(p, nm, sb, a, kind, pr){ v.copy(p).applyMatrix4(C.matrixWorldInverse); if (v.z > -.02 || a < .02) return; v.applyMatrix4(C.projectionMatrix); const x = (v.x*.5 + .5)*w, y = (.5 - v.y*.5)*h; if (x < -40 || x > w + 40 || y < 40 || y > h + 20) return; L.push({ x, y, nm, sb, a, kind, pr }); },
      end(){ L.sort((p, q) => q.pr - p.pr); const R = []; const pl = box.querySelector(".time-in").getBoundingClientRect(), side = w > 760 && BARE.k < .5 ? pl.right : 0, tt = FR.y1 + 6; let n = 0;
        for (const o of L){ const lw = Math.max(o.nm.length*7.6, o.sb.length*6.2) + 8, lh = (o.nm ? 17 : 0) + (o.sb ? 14 : 0); let x0 = o.kind === 2 ? o.x + 14 : o.x + 15, y0 = o.kind === 2 ? o.y + 4 : o.y - 9; if (x0 + lw > w - 6) x0 = o.x - 15 - lw; let k = x0 < side + 4 || y0 + lh > tt ? 0 : 1; if (k) for (const r of R) if (x0 < r[2] && x0 + lw > r[0] && y0 < r[3] && y0 + lh > r[1]){ k = 0; break; } if (k) R.push([x0, y0, x0 + lw, y0 + lh]); const key = o.nm + "|" + o.kind + "|" + (o.kind === 2 ? o.sb : "");
          let e = pool.find(q => q.key === key); if (!e){ if (!k) continue; e = { key, a:0, el:document.createElement("div") }; e.el.className = "ob-l k" + o.kind; e.el.innerHTML = (o.nm ? "<b></b>" : "") + "<span></span>"; if (o.nm) e.el.querySelector("b").textContent = o.nm; labBox.appendChild(e.el); pool.push(e); }
          e.on = 1; e.g = k*o.a; if (e.sb !== o.sb){ e.sb = o.sb; e.el.querySelector("span").textContent = o.sb; } e.el.style.transform = `translate3d(${x0.toFixed(1)}px,${y0.toFixed(1)}px,0)`; }
        for (let i = pool.length - 1; i >= 0; i--){ const e = pool[i]; e.a += ((e.on ? e.g : 0) - e.a)*.14; e.el.style.opacity = e.a.toFixed(3); if (!e.on && e.a < .02){ e.el.remove(); pool.splice(i, 1); } e.on = 0; } },
      clear(){ pool.forEach(e => e.el.remove()); pool = []; } }; })();

  /* ---------- сцена ---------- */
  function build(){
    built = true; rend = new THREE.WebGLRenderer({ canvas:cvs, antialias:false, alpha:false, powerPreference:"high-performance" }); rend.setClearColor(0x010207, 1);
    scn = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, .01, 400); scn.add(cam); FL = KADR.chapter(rend, scn, cam, { str:.42, rad:.62, thr:.62, wid:.9 }, v => { PX.value = v; });
    map = OSKY.bake(rend, mobile ? 2048 : 3072); sky = OSKY.make(rend, PX, map); scn.add(sky.g);
    cvs.addEventListener("webglcontextlost", e => { e.preventDefault(); }, false);
    // жесты: один палец или мышь — поворот, два пальца — ближе, двойное нажатие — вернуть вид
    const pt = new Map(); let pd = 0, tap = 0, mv = 0, tx = 0, ty = 0;
    cvs.addEventListener("pointerdown", e => { pt.set(e.pointerId, [e.clientX, e.clientY]); mv = 0; pd = 0; try { cvs.setPointerCapture(e.pointerId); } catch(_){} });
    cvs.addEventListener("pointermove", e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; mv += Math.abs(dx) + Math.abs(dy);
      if (pt.size === 1){ if (mv > 4) S.drag(dx, dy); } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) S.wheel(Math.log(pd/d)*1.1); pd = d; } });
    const up = e => { if (!pt.delete(e.pointerId)) return; pd = 0; if (e.type === "pointerup" && mv < 8){ const n = performance.now(); if (n - tap < 340 && Math.hypot(e.clientX - tx, e.clientY - ty) < 26){ S.home(); tap = 0; } else { tap = n; tx = e.clientX; ty = e.clientY; } } };
    cvs.addEventListener("pointerup", up); cvs.addEventListener("pointercancel", up);
    cvs.addEventListener("wheel", e => { e.preventDefault(); S.wheel(clamp(e.deltaY, -160, 160)*.0011); }, { passive:false });
  }
  function teardown(){
    if (!built) return; if (S) S.free(); S = null; LAB.clear(); map.dispose(); scn.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    FL.free(); FL = null; rend.dispose(); rend.forceContextLoss(); rend = scn = cam = map = sky = null; built = false; const nc = cvs.cloneNode(false); cvs.replaceWith(nc); cvs = nc;
  }
  // кадр сдвинут от панели; в режиме «без текста» — по центру
  const FR = { x0:0, y0:70, y1:600, w:.6, h:.6, asp:1.2, n:0 };       // свободное место между панелью, шапкой и пультом
  function room(){ if (FR.n++ % 12 === 0 || !FR.pr){ FR.pr = box.querySelector(".time-in").getBoundingClientRect().right; FR.ty = toy.getBoundingClientRect().top; } const port = W < 760, b = BARE.own, t = port ? 56 : 78, y1 = Math.max(t + 120, FR.ty - (port ? 4 : 12)), x0 = port ? 0 : FR.pr;
    FR.x0 = x0*(1 - b); FR.y0 = t*(1 - b) + 24*b; FR.y1 = y1*(1 - b) + (H - 60)*b; FR.w = (W - FR.x0)/W; FR.h = (FR.y1 - FR.y0)/H; FR.asp = FR.w*W/(FR.h*H); }
  function fit(){ cam.aspect = W/H; cam.setViewOffset(W, H, -FR.x0/2, H/2 - (FR.y0 + FR.y1)/2, W, H); cam.updateProjectionMatrix(); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  function size(){ W = cvs.clientWidth || innerWidth; H = cvs.clientHeight || innerHeight; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rend.setSize(W, H, false); FL.size(W, H); }
  const mk = { con:X => OBCON.make(X), gw:X => OBGW.make(X) };
  function scene(){ if (S) S.free(); LAB.clear(); S = mk[md]({ rend, scn, cam, PX, sky, map, labs:LAB, fit, hdr:FL.hdr !== false, free:FR, prep(){ FL.prep && FL.prep(); } }); }

  /* ---------- панель ---------- */
  function ui(){
    tabs.innerHTML = OBS_SC.map(s => `<button data-m="${s.id}" role="tab" aria-selected="${s.id === md}" data-hover>${esc(s.nm)}</button>`).join(""); tabs.hidden = OBS_SC.length < 2; tabs.querySelectorAll("[data-m]").forEach(b => b.onclick = () => show(b.dataset.m));
    grid.innerHTML = items().map((o, i) => `<button class="at-c${i === it ? " on" : ""}" data-i="${i}" data-hover><b>${esc(o.nm)}</b></button>`).join(""); grid.querySelectorAll("[data-i]").forEach(b => b.onclick = () => pick(+b.dataset.i)); page(); tool(); }
  function page(){
    const o = items()[it]; if (md === "con"){
      const D = OBS_FIG[o.id], lo = D.reduce((a, b) => a[5] < b[5] ? a : b), hi = D.reduce((a, b) => a[5] > b[5] ? a : b);
      card.innerHTML = `<div class="tm-bar"><span class="mono eyebrow tm-cat">Созвездия в глубину · ${it + 1}/${items().length}</span></div><h3>${esc(o.nm)}</h3><p class="tm-ago2">${esc(o.sub)}</p>
        <div class="at-facts"><div><span class="mono">ближе всех</span><b>${esc(lo[0])} · ${nf(lo[5])} св. лет</b></div><div><span class="mono">дальше всех</span><b>${esc(hi[0])} · ${hi[9] ? "≈ " : ""}${nf(hi[5])} св. лет</b></div></div>
        <p class="tm-pr">${esc(o.lead)}</p><h4>Наука</h4><ul class="list at-sci">${o.sci.map(x => `<li><span>${esc(x)}</span></li>`).join("")}</ul><h4>Традиции и мифы</h4><p class="tm-pr">${esc(o.tr)}</p>
        <h4>Точка зрения</h4><p class="tm-pr">Созвездие существует только для того, кто смотрит отсюда. В нескольких сотнях световых лет в стороне нет ни Охотника, ни Лебедя — те же звёзды складываются в другие рисунки.</p>
        <h4>Как это сделано</h4><p class="tm-pr">● Положения и блеск звёзд — каталог Hipparcos. Расстояния и скорости — Hipparcos и Gaia; у далёких звёзд они неточны и отмечены знаком «≈». Полёт во времени — прямая линия, без тяготения Галактики ◐. Фон неподвижен: это небо, каким оно видно с Земли. Млечный Путь — модель.</p>`; }
    if (md === "gw"){
      const M = o.m1 + o.m2, S = OBGW.solve(o.m2/o.m1), A = m => 16*Math.PI*Math.pow(m*1.476625, 2), a0 = A(o.m1) + A(o.m2), Mf = M*S.Mf, a1 = A(Mf)*(1 + Math.sqrt(1 - S.jf*S.jf))/2, big = M > 1e5, rd = v => { const e = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v/e)*e; };
      const ms = v => v > 1e6 ? nf(v/1e6) + " млн" : v > 1e3 ? nf(Math.round(v/1e4)*1e4) : nf(v, 1);
      card.innerHTML = `<div class="tm-bar"><span class="mono eyebrow tm-cat">Слияние чёрных дыр · ${it + 1}/${items().length}</span></div><h3>${esc(o.nm)}</h3><p class="tm-ago2">${esc(o.sub)}</p>
        <div class="at-facts"><div><span class="mono">массы, солнц</span><b>${ms(o.m1)} + ${ms(o.m2)}</b></div><div><span class="mono">ушло в волны</span><b>≈ ${ms(M - Mf)} солнц</b></div><div><span class="mono">расстояние</span><b>${o.ly ? "≈ " + nf(o.ly/1e9, 1) + " млрд св. лет" : esc(o.lyT)}</b></div><div><span class="mono">площадь горизонтов</span><b>${big ? "растёт в " + nf(a1/a0, 1) + " раза" : nf(rd(a0)) + " → " + nf(rd(a1)) + " км²"}</b></div></div>
        <p class="tm-pr">${esc(o.lead)}</p><h4>Наука</h4><ul class="list at-sci">${o.sci.map(x => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
        <h4>Что на экране</h4><p class="tm-pr">За дырами — центр Млечного Пути: их тяготение гнёт его свет в дуги и кольца. Золотая сетка — само пространство. Две дыры поднимают на ней две спиральные волны и бегут по кругу, пока не станут одной.</p>
        <h4>Образ</h4><p class="tm-pr">Камень давно утонул, а круги всё идут по воде. Здесь волнуется не вода, а то, в чём находится всё остальное, — и мы внутри этой волны.</p>
        <h4>Как это сделано</h4><p class="tm-pr">● Сближение считается по уравнениям теории относительности для пары тел, звук — та же частота. ◐ Сам миг слияния — упрощённая модель, искривление света от двух дыр — сумма двух отдельных. Волна усилена: у Земли она меняет длину на 10⁻²¹. Расстояние между гребнями уменьшено почти втрое, иначе волна не поместилась бы в кадр.</p>`; }
    $("obsScroll").scrollTop = 0; }
  function tool(){
    if (md === "con"){ toy.innerHTML = `<div class="at-tr"><span class="ob-v"><button class="btn at-tb" id="obE" data-hover>С Земли</button><button class="btn at-tb" id="obS" data-hover>Сбоку</button></span><button class="btn at-play" id="obP" aria-label="Пустить время" data-hover>▶</button><input type="range" id="obT" min="-100" max="100" step="1" value="0" aria-label="Время: от минус 100 до плюс 100 тысяч лет"><span class="mono at-tv" id="obV"></span></div><p class="at-hint" id="obH"></p>`;
      $("obE").onclick = () => S.earth(); $("obS").onclick = () => S.side(); $("obP").onclick = () => S.play(); $("obT").oninput = e => { S.T = +e.target.value*1000; }; }
    if (md === "gw"){ toy.innerHTML = `<div class="at-tr"><button class="btn at-play" id="obP" aria-label="Пауза или пуск" data-hover>❚❚</button><input type="range" id="obT" min="0" max="1000" step="1" value="0" aria-label="Ход события"><button class="btn at-tb" id="obM" aria-pressed="false" data-hover>♪ Звук</button><button class="btn at-tb" id="obU" aria-pressed="false" data-hover>Сверху</button></div>
      <div class="at-tr ob-r2"><button class="btn at-tb" id="obN" data-hover>Как было на самом деле</button><span class="at-tl" id="obQn">массы</span><input type="range" id="obQ" min="0" max="100" step="1" value="0" aria-label="Соотношение масс"></div><p class="at-hint" id="obH"></p>`;
      $("obP").onclick = () => S.play(); $("obT").oninput = e => { const s = S.S; S.T = s.T0 + (s.T1 - s.T0)*e.target.value/1000; }; $("obN").onclick = () => S.now(); $("obM").onclick = () => S.sound(!S.snd); $("obU").onclick = () => S.top(); $("obQ").oninput = e => S.setQ(Math.exp(-e.target.value/100*Math.log(10))); $("obN").hidden = OBS_GW[it].m1 > 1e5; } hintT = ""; }
  function live(r){       // надписи пульта — раз в несколько кадров
    if (md === "gw"){ const R = $("obT"), Q = $("obQ"); if (document.activeElement !== R || S.playing) R.value = Math.round(S.k*1000); $("obP").textContent = S.playing ? "❚❚" : "▶"; $("obM").setAttribute("aria-pressed", String(S.snd)); $("obU").setAttribute("aria-pressed", String(S.up)); $("obN").setAttribute("aria-pressed", String(!!S.real)); if (document.activeElement !== Q) Q.value = Math.round(-Math.log(S.q)/Math.log(10)*100); $("obQn").textContent = "массы " + (S.q > .97 ? "1 : 1" : nf(1/S.q, 1) + " : 1");
      const big = OBS_GW[it].m1 > 1e5, at = Math.abs(r.t), d = big ? (at > 86400 ? nf(at/86400, 1) + " сут." : at > 3600 ? nf(at/3600, 1) + " ч" : nf(at/60, 1) + " мин") : at >= .1 ? nf(at, 2) + " с" : nf(at*1000, at < .01 ? 1 : 0) + " мс", km = r.km > 1e6 ? nf(r.km/1e6) + " млн км" : nf(Math.round(r.km/10)*10) + " км", f = r.f >= 1 ? nf(r.f) + " Гц" : nf(r.f*1000, r.f < .01 ? 2 : 1) + " мГц";
      const sp = S.real ? "настоящая скорость" : r.slow >= 1 ? "замедлено в " + nf(Math.round(r.slow/10)*10) + " раз" : "ускорено в " + nf(Math.round(1/r.slow/10)*10) + " раз", h = (r.T < -1 ? "До слияния " + d + (W < 760 ? "" : " · между дырами " + km + " · скорость " + nf(r.v, 2) + " световой") : r.T < 4 ? "Слияние" : "Новая дыра звенит и затихает") + " · волна " + f + (S.snd && r.oct ? " (звук поднят на " + r.oct + " окт.)" : "") + " · " + sp;
      if (h !== hintT) $("obH").textContent = hintT = h; }
    if (md === "con"){ const T = Math.round(S.T/1000), R = $("obT"); if (document.activeElement !== R || S.playing) R.value = T; $("obP").textContent = S.playing ? "❚❚" : "▶"; $("obV").textContent = T === 0 ? "сегодня" : T > 0 ? "через " + nf(T*1000) + " лет" : nf(-T*1000) + " лет назад"; $("obE").setAttribute("aria-pressed", String(r.off < .04)); $("obS").setAttribute("aria-pressed", String(r.off > 1.1));
      const h = r.off < .04 && r.dist < 2 ? "Так это видно с Земли. Потяните вбок — уйдём от Солнца" : "Вы в " + nf(Math.max(1, r.dist)) + " св. годах от Солнца. Яркость звёзд — как отсюда"; if (h !== hintT) $("obH").textContent = hintT = h; } }
  function pick(i, quiet){ it = clamp(i, 0, items().length - 1); const o = items()[it]; grid.querySelectorAll("[data-i]").forEach(b => b.classList.toggle("on", +b.dataset.i === it)); page(); { const n = $("obN"); if (n) n.hidden = o.m1 > 1e5; } LAB.clear(); if (S) S.pick(it, quiet); jrMark("obs", md + ":" + o.id, o.nm); }
  function show(m, id){ const ch = m && m !== md || !S; if (m && OBS_SC.some(s => s.id === m)) md = m; const n = id != null ? items().findIndex(o => o.id === id) : 0; it = Math.max(0, n); if (ch) scene(); ui(); pick(it); }

  let fr = 0;
  function frame(now){
    raf = open ? requestAnimationFrame(frame) : 0; if (menuOpen){ last = performance.now(); return; } if (!open || !S) return;
    const dt = clamp((now - last)/1000 || 0, 0, .1), t = now/1000 % 4096; last = now; room(); const r = S.upd(t, dt, W, H, PX.value, W/H*(W < 760 ? 1 : 1 - .31*(1 - BARE.k))); if (fr++ % 8 === 0) live(r);
    labBox.style.opacity = BARE.on ? 0 : 1; FL.render(k => { if (S.pre) S.pre(k, W, H, FL.level || 0); });
  }
  function openO(m, id){ if (!built) build(); open = true; size(); show(m || md, id); if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); } }
  function close(){ if (!open) return; open = false; box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); setTimeout(() => { if (!open) teardown(); }, 900); }
  addEventListener("resize", () => { if (open) size(); });
  addEventListener("keydown", e => { if (open && !menuOpen && e.key === "Escape"){ e.stopPropagation(); if (!chBack("obs")) closeObs(); } }, true);
  return { open:openO, close, pick, show, get on(){ return open; }, get m(){ return md; }, get id(){ return items()[it].id; }, get S(){ return S; }, get FL(){ return FL; }, ok:(m, id) => { const c = OBS_SC.find(s => s.id === m); return !!c && (id == null || c.items().some(o => o.id === id)); } };
})();
const chObs = $("chObs");
function openObs(m, id){ chFrom("obs"); closeChapters(); toggleMenu(false); surface(); chObs.classList.add("open"); chObs.setAttribute("aria-hidden", "false"); OBS.open(m, id); $("obsClose").focus({ preventScroll:true }); }
function closeObs(){ OBS.close(); }
$("obsClose").onclick = () => { if (!chBack("obs")) closeObs(); };
