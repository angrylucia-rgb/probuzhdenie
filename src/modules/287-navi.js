/* ---------- v210: меню-прибор — панель и управление ----------
   Слева прибор (173), справа панель из пяти вкладок; первая — полное оглавление. Сверху панели — поиск по всему сайту.
   Оглавление и поиск берут страницы из одного указателя (SRCH.all, 251-search.js): новая страница, добавленная туда, сама появится в меню.
   Прибор и панель связаны в обе стороны: стрелка выбирает станцию — панель показывает её слои; строка панели под курсором
   зажигает своё место на приборе и показывается в оке. Всё, что умеет прибор, доступно и с клавиатуры — через панель. */
const NAVI = (() => {
  const TY = SRCH.TY, stage = $("nvStage"), tip = $("nvTip"), body = $("nvBody"), inp = $("nvQ"), qx = $("nvQx"), hint = $("nvHint"), glab = $("nvGl"), tabs = [...$("nvTabs").children];
  let tab = null, shownSt = -1, here = -1, seen = {}, inited = false, hovT = null, last = null, open = new Set(), groups = [], thEl = -1, over = false;
  // темы: цвет дорожки, станции, пунктир между несоседними
  const THEMES = [
    { id:"time", nm:"Космический календарь", k:"время", sub:"13,8 млрд лет в одном году", span:[1, 2, 3, 4, 5, 6], c:[1, .72, .30], th:12, go:() => openTime() },
    { id:"tree", nm:"Древо жизни", k:"родство", sub:"От общего предка — к растениям, грибам, животным и человеку", span:[5, 6, 7], c:[.42, .95, .48], th:13, go:() => openTree() },
    { id:"bio", nm:"Биосфера", k:"жизнь в камне", sub:"Пласты 4,5 млрд лет, существа всех эпох, биомы Земли", span:[5], c:[.20, .86, .78], th:14, go:() => openBio() },
    { id:"th", nm:"Нить мысли", k:"идеи", sub:"Традиции и наука — от Ригведы до LIGO", span:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], c:[.66, .50, 1], th:15, go:() => openThought() },
    { id:"dm", nm:"Лестница измерений", k:"пространство", sub:"Точка, линия, плоскость, наш мир — и что за ним", span:[2, 10], dash:[10, 11, 0, 1], c:[1, .48, .66], th:16, go:() => openDims() }
  ];
  const X = {
    fly:{ nm:"Сколько лететь", k:"расстояние", sub:"До Луны, звёзд и галактик — пешком, на «Вояджере», со скоростью света", th:17, go:() => openFly(null, null, "fly") },
    sky:{ nm:"Свет из прошлого", k:"время", sub:"Когда вышел свет, который мы видим, и что было тогда на Земле", th:18, go:() => openFly(null, null, "sky") },
    atl:{ nm:"Атлас чудес", k:"объекты", sub:"Квазар, туманность Ориона, пульсар Краба, Бетельгейзе, TON 618", th:19, go:() => openAtl() },
    obs:{ nm:"Обсерватория", k:"новое", sub:"Падение в чёрную дыру, рождение золота, небо чужих планет, линза и гравитация в руках", th:52, go:() => openObs() },
    size:{ nm:"Размеры", k:"масштаб", sub:"Один ползунок: от Луны до горизонта TON 618", th:20, go:() => openScl("size") },
    radio:{ nm:"Наш радиопузырь", k:"тишина", sub:"Куда успели долететь наши радиосигналы", th:21, go:() => openScl("radio") },
    born:{ nm:"Звезда вашего рождения", k:"личное", sub:"Звезда, свет которой вышел в год вашего рождения", th:22, go:() => openFly(null, null, "born") },
    lab:{ nm:"Тело как вселенная", k:"пять опытов", sub:"Атомы тела, дыхание, эритроцит, нейрон, ваш возраст", th:23, go:() => openLab() },
    bas:{ nm:"Основы биологии", k:"восемь тем", sub:"Клетка, ДНК, пищевые сети, окаменелости, возраст камня", th:28, go:() => openBio(undefined, () => BIO.basics(-1)) },
    det:{ nm:"Палеодетектив", k:"шесть дел", sub:"Угадайте эпоху по камню, окаменелости и инструментам", th:51, go:() => openBio(undefined, () => BIO.detective()) },
    mech:{ nm:"Механизмы эволюции", k:"девять опытов", sub:"Отбор, дрейф, симбиоз, гонка вооружений", th:33, go:() => openBio(undefined, () => BIO.journal()) }
  };
  const REL = { 0:["dm"], 2:["sky", "atl", "dm"], 3:["obs", "fly", "atl", "radio"], 4:["size", "fly", "born"], 5:["bas", "mech"], 6:["lab"], 7:["bas", "lab"], 9:["dm"], 10:["dm"] };
  // куда смотрит око: снимки в maps/nav-atlas.webp, 8 × 7
  const BR = { moon:43, jup:44, bh:45, dream:46 };
  const cell = n => [n % 8, n/8 | 0, 7], tint = i => new THREE.Color(TINT[mod(i, 12)]);
  const eye = (n, i) => NAVM.eye(n == null || !eye.ok ? null : cell(n), tint(i == null ? NAVM.sel : i));
  const thumbCss = n => `background-position:${(n % 8)/7*100}% ${(n/8 | 0)/6*100}%`;
  const has = k => !k ? false : k.startsWith("fly:") ? Object.keys(seen).some(q => q.startsWith(k + ":") || q === k) : !!seen[k];
  const sup = s => esc(s);

  function init(){
    inited = true; NAVM.prebuild();
    NAVM.themes(THEMES.map(t => { const on = new Set(t.span), link = Array(12).fill(0); t.span.forEach(i => { if (on.has((i + 1) % 12) && t.span.length > 1) link[i] = 1; }); (t.dash || []).forEach(i => link[i] = .5); return { on, link, c:t.c }; }));
    new THREE.TextureLoader().load("maps/nav-atlas.webp", t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; NAVM.sheet(t); eye.ok = true; menu.classList.add("nv-pics"); if (menuOpen) shown(true); });
  }
  // ---- вкладки ----
  const dotOf = (k, hr) => `<i class="nv-d${hr ? " here" : has(k) ? " seen" : ""}" ${hr ? 'title="вы здесь"' : has(k) ? 'title="вы уже были"' : ""}></i>`;
  const card = (o, id, cls) => `<button class="nv-c ${cls || ""}" data-x="${id}" data-hover><span class="nv-pic" style="${thumbCss(o.th)}"></span><span class="nv-ct"><span class="mono">${esc(o.k)}</span><b>${esc(o.nm)}</b><span>${esc(o.sub)}</span></span></button>`;
  const head = (t, n) => `<h3 class="nv-h mono">${esc(t)}${n ? `<i>${n}</i>` : ""}</h3>`;
  const cur = () => typeof humanOpen !== "undefined" && humanOpen ? { id:jId, d:Math.round(depth), br:earthBranch } : null;
  function stTab(){
    const i = NAVM.sel, s = ST[i], G = mpLvGroups(i), c = cur(), n = G.reduce((a, g) => a + g.items.length, 0), rel = [...THEMES.filter(t => t.span.includes(i)).map(t => [t, "t:" + t.id]), ...(REL[i] || []).filter(k => X[k]).map(k => [X[k], "x:" + k])];
    shownSt = i;
    body.innerHTML = `<div class="nv-sth"><span class="nv-n">${s.n}</span><div><h2>${esc(s.name)}</h2><p>${esc(s.sub || "")}</p></div><span class="nv-pn"><button data-nudge="-1" aria-label="Предыдущая станция" data-hover>←</button><button data-nudge="1" aria-label="Следующая станция" data-hover>→</button></span></div>
      <p class="nv-meta mono"><span>${sup(s.scale || s.sc || "")}</span>${i === here ? '<span class="nv-hr">вы здесь</span>' : has("st:" + i) ? "<span>вы уже были</span>" : "<span>ещё не были</span>"}</p>
      ${LEDE[i] ? `<p class="nv-lede">${esc(LEDE[i])}</p>` : ""}<div class="nv-go"><button class="nv-main" data-dive="${i}" data-hover>Погрузиться в станцию <span aria-hidden="true">→</span></button><button class="nv-sec" data-ring="${i}" data-hover>Встать у станции на кольце</button></div>
      ${G.map((g, j) => head(g.nm || (n > 1 ? "Слои по порядку" : "Слой"), g.items.length) + `<ol class="nv-lv${g.items.length > 5 ? " two" : ""}">${g.items.map((it, q) => { const hr = c && c.id === it.id && c.d === it.d && (!it.br || it.br === c.br); return `<li><button data-g="${j}" data-l="${q}"${hr ? ' aria-current="location"' : ""} title="${esc(it.full)}" data-hover><span class="mono">${q + 1}</span>${esc(it.nm)}${dotOf(it.br === "bio" ? "" : "lv:" + it.id + ":" + it.d, hr)}</button></li>`; }).join("")}</ol>`).join("")}
      ${i === 3 ? `<div class="nv-ex1"><button class="nv-row" data-do="iz" data-hover><b>Изнанка</b><span>за горизонтом чёрной дыры — опыт без слов: звук, цвет, движение</span></button></div>` : ""}
      ${rel.length ? head("Связано с этой станцией") + `<div class="nv-chips">${rel.map(([o, id]) => `<button data-x="${id}" data-hover>${esc(o.nm)}</button>`).join("")}</div>` : ""}
      <nav class="nv-dial" aria-label="Все станции">${ST.map((q, k) => `<button data-pick="${k}" class="${k === i ? "on" : ""}${k === here ? " here" : has("st:" + k) ? " seen" : ""}" aria-label="${esc(q.n + ". " + q.name)}"${k === i ? ' aria-current="true"' : ""} data-hover>${q.n}</button>`).join("")}</nav>`;
  }
  const spanTx = t => t.span.length === 12 ? "I–XII" : t.span.length === 1 ? ST[t.span[0]].n : t.dash ? t.span.map(i => ST[i].n).join(", ") : ST[t.span[0]].n + "–" + ST[t.span[t.span.length - 1]].n;
  const themeTab = () => `<p class="nv-note">${coarse ? "Пять тем проходят сквозь станции. На приборе у каждой своя дорожка." : "Пять тем проходят сквозь станции. На приборе у каждой своя дорожка: наведите на тему — она загорится."}</p><div class="nv-cs">${THEMES.map(t => `<div class="nv-tw" style="--tc:rgb(${t.c.map(v => Math.round(v*255)).join(",")})">${card({ ...t, k:t.k + " · станции " + spanTx(t) }, "t:" + t.id, "nv-t")}<button class="nv-in mono" data-open="${t.id}" data-hover>что внутри <span aria-hidden="true">→</span></button></div>`).join("")}</div>`;
  const list = (type, f) => SRCH.all.filter(d => d.type === type && (!f || f(d)));
  const hereKey = () => { const c = cur(); return c ? "lv:" + c.id + ":" + c.d : ""; };
  const row = (d, sub) => `<button class="nv-row" data-i="${SRCH.all.indexOf(d)}" data-hover><b>${esc(d.nm)}</b>${sub === "" ? "" : `<span>${esc(sub || d.ctx)}</span>`}${dotOf(d.key, d.key && d.key === hereKey())}</button>`;
  const exTab = () => head("Глубокий космос", 7) + `<div class="nv-cs g2">${["obs", "fly", "sky", "atl", "size", "radio", "born"].map(k => card(X[k], "x:" + k)).join("")}</div>`
    + head("Тело как вселенная", LAB_X.length) + `<div class="nv-cs g2">${list(TY.lab).map((d, i) => `<button class="nv-c" data-i="${SRCH.all.indexOf(d)}" data-hover><span class="nv-pic" style="${thumbCss(23 + i)}"></span><span class="nv-ct"><b>${esc(d.nm)}</b><span>${esc(d.ctx)}</span></span></button>`).join("")}</div>`
    + head("Основы биологии", BIO_BASICS.length) + `<div class="nv-cs g2">${BIO_BASICS.map((M, i) => bioCard(M, i < 5 ? 28 + i : 43 + i)).join("")}${card(X.det, "x:det")}</div>`
    + head("Механизмы эволюции", BIO_MECH.length) + `<div class="nv-cs g2">${BIO_MECH.map((M, i) => bioCard(M, 33 + i)).join("")}</div>`;
  const bioCard = (M, n) => { const d = SRCH.all.find(q => q.type === TY.bio && q.nm === M.nm); return `<button class="nv-c" data-i="${SRCH.all.indexOf(d)}" data-th="${n}" data-hover><span class="nv-pic" style="${thumbCss(n)}"></span><span class="nv-ct"><b>${esc(M.nm)}</b><span>${esc(M.sub)}</span></span></button>`; };
  function goTab(){   // вкладка «Маршруты»
    const rec = Object.entries(seen).filter(([k, v]) => v.l && !k.startsWith("br:") && !k.startsWith("rtd:")).sort((a, b) => b[1].l - a[1].l).map(([k]) => SRCH.all.find(d => d.key === k)).filter(Boolean).slice(0, 5);
    return `<button class="nv-first" data-do="compass" data-hover><span class="mono">впервые здесь?</span><b>Компас пути</b><span>Минута вопросов — и маршрут под ваш интерес, время и состояние</span></button>
      ${rec.length ? head("Недавно") + `<div class="nv-rows">${rec.map(d => row(d)).join("")}</div>` : ""}
      ${head("Пройти подряд")}<div class="nv-rows"><button class="nv-row" data-do="abs" data-hover><b>Сквозной путь</b><span>все 12 станций вглубь, с развилками</span></button>${list(TY.rt).map(d => row(d)).join("")}</div>
      ${head("Практика и личное")}<div class="nv-rows"><button class="nv-row" data-do="path" data-hover><b>Дыхание, 5 минут</b><span>практика внутри «Пути из восьми этапов»</span></button><button class="nv-row" data-do="mine" data-hover><b>Моя астролябия</b><span>что вы уже прошли; хранится только в этом браузере</span></button></div>
      ${head("Как здесь всё устроено")}<div class="nv-rows">${list(TY.ref, d => d.ctx === TY.ref).map(d => row(d, "")).join("")}</div>`;
  }
  // ---- полное оглавление ----
  function toc(){
    if (toc.c) return toc.c; const A = SRCH.all, T = t => A.filter(d => d.type === t), G = (nm, L, by) => { if (!by) return { nm, kids:L }; const m = new Map(); L.forEach(d => { const k = by(d); if (!m.has(k)) m.set(k, []); m.get(k).push(d); }); return { nm, kids:[...m].map(([k, v]) => ({ nm:k, kids:v })) }; };
    const B = T(TY.bio), sec = [
      { id:"ring", nm:"Двенадцать станций", sub:"кольцо и все слои вглубь", th:0, kids:ST.map((s, i) => { const L = A.filter(d => d.type === TY.lv && d.st === i), m = new Map(); L.forEach(d => { if (!m.has(d.g)) m.set(d.g, []); m.get(d.g).push(d); }); const st = A.find(d => d.type === TY.st && d.st === i); return { nm:s.n + " · " + s.name, st:i, self:st, kids:m.size > 1 ? [...m].map(([k, v]) => ({ nm:k, kids:v })) : L }; }) },
      { id:"dive", nm:"Погружения", sub:"вглубь одного мира, слой за слоем", th:43, kids:A.filter(d => d.g === "dive") },
      { id:"time", nm:"Космический календарь", sub:"события 13,8 млрд лет", th:12, go:THEMES[0].go, ...G("", T(TY.ev), d => d.g), nm:"Космический календарь" },
      { id:"tree", nm:"Древо жизни", sub:"родство всего живого", th:13, go:THEMES[1].go, kids:G("", T(TY.tr), d => d.g).kids },
      { id:"bio", nm:"Биосфера", sub:"пласты, существа, биомы, опыты", th:14, go:THEMES[2].go, kids:[...["Пласты", "Биомы Земли", "Основы биологии", "Механизмы эволюции"].map(g => ({ nm:g, kids:B.filter(d => d.g === g) })), { nm:"Существа по эпохам", kids:G("", T(TY.sp), d => d.g).kids }] },
      { id:"th", nm:"Нить мысли", sub:"мыслители, тексты, открытия", th:15, go:THEMES[3].go, kids:G("", T(TY.fg), d => d.g).kids },
      { id:"dm", nm:"Лестница измерений", sub:"от точки до 6D", th:16, go:THEMES[4].go, kids:T(TY.dm) },
      { id:"cos", nm:"Глубокий космос", sub:"полёт, свет, объекты, размеры", th:19, kids:[A.find(d => d.type === TY.ch && d.nm === "Сердце бури"), { nm:"Сколько лететь", kids:T(TY.fly), go:X.fly.go }, { nm:"Свет из прошлого", kids:T(TY.sky), go:X.sky.go }, { nm:"Обсерватория", kids:T(TY.obs), go:X.obs.go }, { nm:"Атлас чудес", kids:T(TY.atl), go:X.atl.go }, ...["Размеры", "Наш радиопузырь", "Звезда вашего рождения"].map(n => A.find(d => d.type === TY.ch && d.nm === n))] },
      { id:"lab", nm:"Опыты: тело как вселенная", sub:"пять интерактивов", th:23, go:X.lab.go, kids:T(TY.lab) },
      { id:"iz", nm:"Изнанка", sub:"вторая часть сайта, без слов", th:42, go:() => RT.go({ t:"iz" }), kids:[] },
      { id:"rt", nm:"Маршруты", sub:"готовые экскурсии", th:9, go:() => openRouteList(), kids:T(TY.rt) },
      { id:"calm", nm:"Созерцание", sub:"сайт ведёт сам, без текста", th:0, go:() => CALM.open(), kids:[] },
      { id:"me", nm:"Начало, практика, личное", sub:"титул, компас, дыхание, дневник", th:47, kids:["Титул · начало сайта", "Компас пути", "Путь из восьми этапов", "Моя астролябия"].map(n => A.find(d => d.type === TY.ch && d.nm === n)) },
      { id:"ref", nm:"Справочник и документы", sub:"как пользоваться, источники, права", th:47, kids:T(TY.ref) } ];
    const cnt = g => g.act ? 1 : (g.kids || []).reduce((s, q) => s + cnt(q), 0); (function walk(L, p){ L.forEach((g, i) => { if (g.act) return; g.key = p + "/" + (g.id || i); g.n = cnt(g); walk(g.kids || [], g.key); }); })(sec, ""); toc.all = A.length; return toc.c = sec;
  }
  // раздел открытой главы — в оглавлении он отмечен «вы здесь»
  const CH = { chTime:"time", chTree:"tree", chBio:"bio", chThought:"th", chDims:"dm", chFly:"cos", chAtl:"cos", chScl:"cos", chLab:"lab", chObs:"cos", chRoutes:"rt", chCalm:"calm", chCompass:"me", chMine:"me", chPath:"me", chRef:"ref" };
  const chHere = () => { const c = document.querySelector(".chapter.open"); return c ? CH[c.id] || "" : ""; };
  function node(g, lv){
    if (g.act){ const c = g.ctx || "", hide = [TY.lv, TY.fly, TY.sky, TY.dm, TY.tr, TY.ev, TY.ref].includes(g.type) || ["биом Земли", "механизм эволюции", "основы биологии"].includes(c); return row(g, hide ? "" : g.type === TY.bio && c.includes(" · ") ? c.split(" · ").slice(1).join(" · ") : c); }
    const on = open.has(g.key), k = groups.push(g) - 1, ow = !!(g.go || g.self), kd = (g.kids || []).length, cx = (g.n && kd ? `<i class="mono">${g.n}</i>` : "") + (kd ? '<em aria-hidden="true"></em>' : "");
    return `<div class="nv-g l${lv}${on ? " on" : ""}"><div class="nv-gh"><button class="nv-gt" ${ow ? `data-go="${k}"` : `data-k="${k}" aria-expanded="${on}"`} data-hover>${lv === 0 ? `<span class="nv-pic s" style="${thumbCss(g.th)}"></span>` : ""}<span class="nv-gn"><b>${esc(g.nm)}</b>${g.sub ? `<span>${esc(g.sub)}</span>` : ""}</span>${lv === 0 && g.id === hereCh || g.st != null && g.st === here && !hereCh ? '<span class="nv-hr mono">вы здесь</span>' : ""}${!ow ? cx : ""}</button>${ow && kd ? `<button class="nv-gx" data-k="${k}" aria-expanded="${on}" aria-label="${esc("Содержание: " + g.nm)}" title="Содержание" data-hover>${cx}</button>` : ""}</div>${on ? `<div class="nv-gk">${g.kids.map(q => node(q, lv + 1)).join("")}</div>` : ""}</div>`;
  }
  function allTab(){ groups = []; const S = toc(); return `<p class="nv-note">Весь сайт: ${toc.all} страниц и мест. Раскройте раздел или начните печатать — поиск ищет сразу по всему.</p><div class="nv-toc">${S.map(g => node(g, 0)).join("")}</div>`; }
  function found(q){ const L = SRCH.query(q); qres = L; if (!L.length) return `<p class="nv-note">Ничего не нашлось. Попробуйте начало слова или другое слово.</p>`; const m = new Map(); L.forEach(d => { if (!m.has(d.type)) m.set(d.type, []); m.get(d.type).push(d); });
    return `<p class="nv-note">${SRCH.near ? "Точного совпадения нет — похожее:" : `Найдено: ${L.length}${L.length === 60 ? "+" : ""}`}</p>` + [...m].map(([t, v]) => head(t, v.length) + `<div class="nv-rows">${v.map(d => row(d)).join("")}</div>`).join(""); }
  let qres = [], hereCh = "";
  function render(keep){
    const q = inp.value.trim(), top = keep ? body.scrollTop : 0; qx.hidden = !q; tabs.forEach(b => { const on = !q && b.dataset.tab === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on || q && b === tabs[0] ? 0 : -1; }); body.setAttribute("aria-labelledby", "nvT-" + tab); body.dataset.tab = q ? "find" : tab;
    if (q.length > 1) body.innerHTML = found(q); else if (tab === "st") stTab(); else body.innerHTML = tab === "th" ? themeTab() : tab === "ex" ? exTab() : tab === "go" ? goTab() : allTab();
    body.scrollTop = top; NAVM.lit(tab === "th" && !q ? [.55, .55, .55, .55, .55] : [0, 0, 0, 0, 0]); thEl = -1;
  }
  function setTab(t, keep){ tab = t; if (inp.value){ inp.value = ""; } render(keep); }
  // ---- связь прибора и панели ----
  function shown(force){ const i = NAVM.sel; if (tab === "st" && !inp.value && (force || shownSt !== i)) render(); if (force || shown.i !== i){ shown.i = i; eye(i, i); const c = cur(); const G = mpLvGroups(i); NAVM.fan(i, G.length > 1 || G[0] && G[0].items.length > 1 ? G.map(g => { const cu = c ? g.items.findIndex(it => it.id === c.id && it.d === c.d && (!it.br || it.br === c.br)) : -1; return { n:g.items.length, seen:g.items.map(it => has("lv:" + it.id + ":" + it.d)), cur:cu }; }) : []); fanLab(G, i); } }
  let FL = [];
  function fanLab(G, i){ glab.innerHTML = G.slice(1).map(g => `<span class="mono">${esc(g.nm)}</span>`).join(""); FL = [...glab.children]; }
  function lvAt(h){ const G = mpLvGroups(NAVM.sel), g = G[h.g]; return g && g.items[h.i]; }
  const goLv = it => { const o = { t:"j", id:it.id, d:it.d, now:true }; if (it.br) o.br = it.br; leave(() => RT.go(o)); };
  function leave(f){ toggleMenu(false); f(); }
  function setTip(x, y, a, b){ if (!a){ tip.classList.remove("on"); return; } if (tip.dataset.k !== a + b){ tip.dataset.k = a + b; tip.firstChild.textContent = a; tip.lastChild.textContent = b || ""; } tip.classList.add("on"); const w = tip.offsetWidth, W = innerWidth; tip.style.transform = `translate(${Math.round(clamp(x + 18, 8, W - w - 8))}px,${Math.round(Math.max(8, y - 14 - tip.offsetHeight))}px)`; }
  const same = (a, b) => a && b && a.t === b.t && a.i === b.i && a.g === b.g;
  function point(e){
    const h = NAVM.hit(e.clientX, e.clientY, e.pointerType === "touch"); over = true; NAVM.lamp(h, true); if (NAVM.dragging) return h;
    if (!same(h, hovT)){ hovT = h; NAVM.hover(h); stage.toggleAttribute("data-hover", !!(h.t && h.t !== "in")); NAVM.lit(h.t === "th" ? [0, 1, 2, 3, 4].map(i => i === h.i ? 1 : tab === "th" ? .25 : 0) : tab === "th" && !inp.value ? [.55, .55, .55, .55, .55] : [0, 0, 0, 0, 0]);
      if (h.t === "st") eye(h.i, h.i); else if (h.t === "th") eye(THEMES[h.i].th); else if (h.t === "lv"){ const it = lvAt(h); eye(it && BR[it.id] || NAVM.sel); } else eye(NAVM.sel); }
    if (h.t === "st") setTip(e.clientX, e.clientY, ST[h.i].n + " · " + ST[h.i].name, ST[h.i].sub); else if (h.t === "th") setTip(e.clientX, e.clientY, THEMES[h.i].nm, "станции " + spanTx(THEMES[h.i])); else if (h.t === "lv"){ const it = lvAt(h); setTip(e.clientX, e.clientY, it ? it.full : "", "слой " + (h.i + 1)); } else if (h.t === "eye") setTip(e.clientX, e.clientY, "Погрузиться: " + ST[NAVM.sel].short, "первый слой станции"); else if (h.t === "prog"){ const n = ST.filter((s, i) => has("st:" + i)).length; setTip(e.clientX, e.clientY, "Пройдено станций: " + n + " из 12", "подробнее — «Моя астролябия»"); } else setTip();
    return h; }
  let dn = null;
  stage.addEventListener("pointermove", e => { const h = point(e); if (dn && dn.id === e.pointerId){ const mv = Math.hypot(e.clientX - dn.x, e.clientY - dn.y); if (!NAVM.dragging && mv > 6 && dn.h.r < 11){ NAVM.grab(); dn.a = h.a; setTip(); } if (NAVM.dragging){ let d = h.a - dn.a; d = Math.atan2(Math.sin(d), Math.cos(d)); dn.a = h.a; if (h.r > .8){ const s = NAVM.sel; NAVM.turn(d); if (NAVM.sel !== s) shown(); } } } });
  stage.addEventListener("pointerdown", e => { const h = NAVM.hit(e.clientX, e.clientY, e.pointerType === "touch"); dn = { id:e.pointerId, x:e.clientX, y:e.clientY, h, a:h.a }; try { stage.setPointerCapture(e.pointerId); } catch(q){} });
  const up = e => { if (!dn || dn.id !== e.pointerId) return; const h = dn.h; dn = null; if (NAVM.dragging){ NAVM.drop(); if (tab !== "st") setTab("st"); shown(true); return; } if (e.type === "pointercancel") return; act(h, e.pointerType === "touch"); };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up); stage.addEventListener("pointerleave", () => { hovT = null; over = false; NAVM.hover(null); setTip(); eye(NAVM.sel); });
  function pick(i){ NAVM.select(i); if (tab !== "st" || inp.value) setTab("st"); shown(true); hint.classList.add("off"); }
  function act(h){
    if (h.t === "st"){ if (h.i === NAVM.sel && tab === "st") leave(() => RT.go({ t:"s", i:h.i })); else pick(h.i); }
    else if (h.t === "lv"){ const it = lvAt(h); if (it) goLv(it); }
    else if (h.t === "eye") leave(() => dive(NAVM.sel));
    else if (h.t === "th"){ setTab("th"); const b = body.querySelector(`[data-x="t:${THEMES[h.i].id}"]`); if (b){ b.scrollIntoView({ block:"nearest" }); b.focus({ preventScroll:true }); } }
    else if (h.t === "prog") leave(() => openMine()); }
  let wh = 0; stage.addEventListener("wheel", e => { e.preventDefault(); const n = performance.now(); if (n - wh < 160 || Math.abs(e.deltaY) < 4) return; wh = n; NAVM.nudge(e.deltaY > 0 ? 1 : -1); if (tab !== "st" || inp.value) setTab("st"); shown(true); hint.classList.add("off"); }, { passive:false });
  menu.addEventListener("pointermove", e => NAVM.lean(e.clientX/innerWidth*2 - 1, e.clientY/innerHeight*2 - 1));
  // строка панели под курсором или в фокусе → прибор
  function reflect(b){
    if (!b){ if (reflect.b){ reflect.b = null; NAVM.hover(null); eye(NAVM.sel); NAVM.lit(tab === "th" && !inp.value ? [.55, .55, .55, .55, .55] : [0, 0, 0, 0, 0]); } return; }
    if (reflect.b === b) return; reflect.b = b; const D = b.dataset;
    if (D.x && D.x[0] === "t"){ const i = THEMES.findIndex(t => t.id === D.x.slice(2)); NAVM.lit([0, 1, 2, 3, 4].map(k => k === i ? 1 : .08)); eye(THEMES[i].th); }
    else if (D.x) eye(X[D.x.slice(2)].th);
    else if (D.th) eye(+D.th);
    else if (D.l){ NAVM.hover({ t:"lv", g:+D.g, i:+D.l }); const it = lvAt({ g:+D.g, i:+D.l }); eye(it && BR[it.id] || NAVM.sel); }
    else if (D.pick){ NAVM.hover({ t:"st", i:+D.pick }); eye(+D.pick, +D.pick); }
    else if (D.k || D.go){ const g = groups[+(D.k || D.go)]; if (g.st != null){ NAVM.hover({ t:"st", i:g.st }); eye(g.st, g.st); } else if (g.th != null) eye(g.th); const i = THEMES.findIndex(t => t.id === g.id); NAVM.lit([0, 1, 2, 3, 4].map(k => k === i ? 1 : 0)); }
    else if (D.i){ const d = SRCH.all[+D.i], i = d.st; if (i != null){ NAVM.hover({ t:"st", i }); const br = d.type === TY.lv && BR[(d.key || "").split(":")[1]]; eye(br || (d.type === TY.lab ? 23 + Math.max(0, LAB_X.findIndex(o => o.nm === d.nm)) : i), i); } else { const m = { [TY.ev]:12, [TY.tr]:13, [TY.bio]:14, [TY.sp]:14, [TY.fg]:15, [TY.dm]:16, [TY.fly]:17, [TY.sky]:18, [TY.atl]:19 }[d.type]; eye(m == null ? NAVM.sel : m); const k = m >= 12 && m < 17 ? m - 12 : -1; NAVM.lit([0, 1, 2, 3, 4].map(q => q === k ? 1 : 0)); } } }
  body.addEventListener("pointerover", e => reflect(e.target.closest("button"))); body.addEventListener("pointerleave", () => reflect(null)); body.addEventListener("focusin", e => { if (e.target.tagName === "BUTTON") reflect(e.target); });
  const DO = { compass:() => openCompass(), abs:() => openJourney("abs"), path:() => openPath(), mine:() => openMine(), iz:() => RT.go({ t:"iz" }) };
  body.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const D = b.dataset;
    if (D.k){ const g = groups[+D.k]; if (!(g.kids || []).length){ if (g.go) leave(g.go); return; } if (open.has(g.key)) open.delete(g.key); else { const up = g.key.slice(0, g.key.lastIndexOf("/") + 1); [...open].forEach(q => { if (q.startsWith(up) && !g.key.startsWith(q + "/")) open.delete(q); }); open.add(g.key); } const key = g.key; render(true); const q = [...body.querySelectorAll("[data-k]")].find(x => groups[+x.dataset.k].key === key); if (q){ q.focus({ preventScroll:true }); const G = q.closest(".nv-g"), r = G.getBoundingClientRect(), B = body.getBoundingClientRect(); if (r.top < B.top || r.bottom > B.bottom) G.scrollIntoView({ block:r.height > B.height || r.top < B.top ? "start" : "nearest" }); } }
    else if (D.go){ const g = groups[+D.go]; leave(g.go || g.self.act); }
    else if (D.i) leave(SRCH.all[+D.i].act);
    else if (D.open){ open = new Set(["/" + D.open]); setTab("all"); const q = [...body.querySelectorAll("[data-k]")].find(x => groups[+x.dataset.k].id === D.open); if (q){ q.scrollIntoView({ block:"start" }); q.focus({ preventScroll:true }); } }
    else if (D.x) leave(D.x[0] === "t" ? THEMES.find(t => t.id === D.x.slice(2)).go : X[D.x.slice(2)].go);
    else if (D.l) goLv(lvAt({ g:+D.g, i:+D.l }));
    else if (D.pick){ pick(+D.pick); const q = body.querySelector(`[data-pick="${D.pick}"]`); if (q) q.focus({ preventScroll:true }); }
    else if (D.nudge){ NAVM.nudge(+D.nudge); shown(true); const q = body.querySelector(`[data-nudge="${D.nudge}"]`); if (q) q.focus({ preventScroll:true }); }
    else if (D.dive) leave(() => dive(+D.dive)); else if (D.ring) leave(() => RT.go({ t:"s", i:+D.ring })); else if (D.do) leave(DO[D.do]); });
  tabs.forEach(b => b.onclick = () => { setTab(b.dataset.tab); if (tab === "st") shown(true); });
  $("mHow").onclick = () => leave(() => openRef("guide"));
  const upP = v => menu.classList.toggle("nv-up", v); for (const ev of ["touchmove", "wheel"]) body.addEventListener(ev, () => { if (body.scrollTop > 16) upP(true); }, { passive:true }); inp.addEventListener("focus", () => { if (coarse) upP(true); }); stage.addEventListener("pointerdown", () => upP(false));
  let tq = 0; inp.addEventListener("input", () => { clearTimeout(tq); tq = setTimeout(() => render(), 80); }); qx.onclick = () => { inp.value = ""; render(); inp.focus(); };
  // клавиатура: печать — сразу в поиск; ← → — станции (на вкладках — вкладки); ↑ ↓ — по строкам; Esc — очистить поиск или закрыть
  const onKey = e => {
    if (e.ctrlKey && /^[kл]$/i.test(e.key)){ e.preventDefault(); e.stopPropagation(); inp.focus(); inp.select(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    const A = document.activeElement, inQ = A === inp;
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); if (inp.value){ inp.value = ""; render(); inp.focus(); } else { toggleMenu(false); $("menuBtn").focus({ preventScroll:true }); } return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){ const L = [...body.querySelectorAll("button")], k = L.indexOf(A), n = e.key === "ArrowDown" ? k + 1 : k - 1; e.preventDefault(); e.stopPropagation(); if (n < 0){ inp.focus(); return; } const q = L[Math.min(L.length - 1, n)]; if (q){ q.focus({ preventScroll:true }); q.scrollIntoView({ block:"nearest" }); } return; }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !inQ){ const d = e.key === "ArrowRight" ? 1 : -1; e.preventDefault(); e.stopPropagation(); if (A && A.getAttribute("role") === "tab"){ const q = tabs[(tabs.indexOf(A) + d + tabs.length) % tabs.length]; q.click(); q.focus(); } else { NAVM.nudge(d); if (tab !== "st" || inp.value) setTab("st"); shown(true); } return; }
    if (e.key === "Enter" && inQ){ e.preventDefault(); const b = body.querySelector(".nv-row"); if (inp.value && b) b.click(); e.stopPropagation(); return; }
    if (!inQ && e.key.length === 1 && e.key !== " " && !(A && A.tagName === "INPUT")){ inp.focus(); }
    e.stopPropagation(); };
  menu.addEventListener("keydown", onKey); document.addEventListener("keydown", e => { if (menuOpen && e.target === document.body) onKey(e); }, true);   // после щелчка по прибору фокус — на странице: клавиши всё равно у меню
  $("menuClose").onclick = () => toggleMenu(false);
  // ловушка фокуса: открытое меню — отдельный слой, за ним ничего не нажать
  menu.addEventListener("focusout", e => { if (menuOpen && e.relatedTarget && !menu.contains(e.relatedTarget)) setTimeout(() => { if (menuOpen) tabs.find(b => b.tabIndex === 0).focus({ preventScroll:true }); }, 0); });

  // ---- размеры и кадр ----
  function layout(){ const W = innerWidth, H = innerHeight, p = $("nvPanel").getBoundingClientRect(), port = W < 860 && W < H*1.15; menu.classList.toggle("nv-port", port); const q = port ? $("nvPanel").getBoundingClientRect() : p; NAVM.size(W, H, port ? { port, x:0, y:10, w:W, h:Math.max(120, q.top - 16) } : { port, x:0, y:18, w:q.left, h:H - 36 }); last = { W, H, port, x:port ? W : q.left }; }
  addEventListener("resize", () => { if (inited && NAVM.on) layout(); });
  // откуда вырастает прибор: с титула — из большой астролябии, со станции — из малого циферблата в углу
  function origin(){ if (pos < -.6 && !document.querySelector(".chapter.open")){ const v = new THREE.Vector3(), P = (x, z) => { v.set(x, 0, z).project(camera); return [(v.x + 1)/2*innerWidth, (1 - v.y)/2*innerHeight]; }, a = P(-43, 0), b = P(43, 0), c = P(0, 0); return [c[0], c[1], Math.max(4, Math.hypot(a[0] - b[0], a[1] - b[1])/2/10.42), 8]; }
    const r = $("mini").getBoundingClientRect(); return r.width && !document.querySelector(".chapter.open") ? [r.left + r.width/2, r.top + r.height/2, r.width/2/11.4, 0] : null; }
  let dark = false, was = 0, lastPl = "";
  // «вы здесь» словами: станция и слой, глава и место в ней
  function place(){ const o = navHere(); if (o && o.t === "j"){ const S = ST[jSt]; return (S ? S.name + " → " : "") + o.nm; } if (o){ let q = ""; try { q = o.t === "bio" && o.e ? BIO_ERAS.find(e => e.id === o.e).nm : o.t === "bio" && o.bm != null ? BIO_BIOMES[o.bm].nm : o.t === "dm" ? (DIM_STEPS.find(s => s.n === o.n) || {}).nm || "" : ""; } catch(e){} return o.nm + (q ? " → " + q : ""); }
    if (hereCh === "ref") return "Справочник"; if (hereCh === "me") return document.querySelector(".chapter.open").getAttribute("aria-label"); if (hereCh === "rt") return "Маршруты"; const i = mpHere(); return i >= 0 ? ST[i].n + " · " + ST[i].name : pos < -.5 ? "титул" : "между станциями"; }
  const CHST = { time:2, tree:5, bio:5, th:6, dm:2, cos:3, lab:6 };   // станция, на которую смотрит стрелка, когда меню открыто из главы
  function toggle(on){
    if (on){ menu.classList.toggle("nv-first-open", !toggle.n && !reduce); toggle.n = 1; if (!inited) init(); hereCh = chHere(); const plc = place(); $("nvPlace").innerHTML = `<span>Вы здесь:</span> ${esc(plc)}`; if (plc !== lastPl){ lastPl = plc; tab = "all"; open.clear(); } seen = jrLoad().seen; here = mpHere(); if (typeof humanOpen !== "undefined" && humanOpen) here = jSt; dark = coverT > .9; layout(); NAVM.from(origin()); if (!NAVM.on) NAVM.select(hereCh in CHST ? CHST[hereCh] : here >= 0 ? here : Math.max(0, NAVM.sel), true); NAVM.marks(ST.map((s, i) => has("st:" + i)), here); NAVM.open(true);
      if (typeof humanOpen !== "undefined" && humanOpen){ open.add("/ring"); open.add("/ring/" + jSt); } setTab(tab || "all", true); if (tab === "all"){ const q = body.querySelector(".nv-gt .nv-hr"); if (q) q.scrollIntoView({ block:"center" }); else body.scrollTop = 0; } shown.i = -1; shown(true); hint.classList.remove("off"); const f = tabs.find(b => b.tabIndex === 0); setTimeout(() => { if (menuOpen) f.focus({ preventScroll:true }); }, 60); }
    else { menu.classList.remove("nv-up"); NAVM.open(false); setTip(); hovT = null; reflect(null); dn = null; }
    if (document.querySelector(".chapter.open") && on) dark = dark || coverT > .3; }
  // вызывается из общего цикла кадров; true — кадр меню нарисован
  function frame(dt, T){
    if (!NAVM.on){ if (was){ was = 0; BRASS.apart(0); if (film) film.show(3, false); } return false; }
    was = 1; if (!over) NAVM.lamp(null, false); NAVM.update(dt, T); const k = NAVM.k; if (pos < -.5) BRASS.apart(clamp(k/.55, 0, 1));
    if (FL.length){ const on = NAVM.fans[1] && NAVM.fans[1].k > .85 && !last.port; FL.forEach((el, j) => { const f = NAVM.fans[j + 1]; if (!f || !f.g){ el.style.opacity = 0; return; } const P = f.u.uPm.value, sx = Math.sin(P.x), side = Math.abs(sx) > .55; let dA = P.x - NAVM.fanA; if (Math.abs(dA) < .02) dA = -sx;   // сбоку подпись встаёт у свободного конца пластины, сверху и снизу — над её серединой
      const sg = Math.sign(dA), own = sg*(P.x - NAVM.fanA) + P.y/2, far = Math.max(...NAVM.fans.map(q => q && q.g && q.u.uPm ? sg*(q.u.uPm.value.x - NAVM.fanA) + q.u.uPm.value.y/2 : -9)), la = NAVM.fanA + sg*(Math.max(own, far) + .035);   // не заезжать на соседнюю пластину
      const [x, y] = side ? NAVM.proj(la, P.z + P.w*.5, f.o.position.y) : NAVM.proj(P.x, P.z + P.w + .35, f.o.position.y), w = el.offsetWidth, h = el.offsetHeight, up = side ? (y < NAVM.proj(P.x, P.z, 0)[1]) : Math.cos(P.x) > 0; el.style.opacity = on ? 1 : 0; el.style.transform = `translate(${clamp(x - w/2, 8, last.x - w - 10).toFixed(1)}px,${(up ? y - h - 2 : y + 2).toFixed(1)}px)`; }); }
    return true; }
  // сцена под прибором нужна, только пока ночь ещё не сгустилась
  const under = () => !NAVM.full && !(dark && menuOpen);
  // прогрев в простое: модель и шейдеры готовы до первого нажатия «Меню»
  const warm = () => { if (!inited && !menuOpen) init(); };
  return { warm, toggle, frame, under, THEMES, pick, setTab, toc, get tab(){ return tab; } };
})();
