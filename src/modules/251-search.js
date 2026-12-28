/* ---------- Поиск (новый блок, этап 1) ----------
   Ctrl+K, «/» или кнопка-лупа. Индекс собирается в браузере при первом открытии: станции кольца, слои всех
   погружений, события Космического календаря, группы Древа жизни, маршруты и главы. Без сервера. */
const SRCH = (() => {
  // типы мест: код → название; код от языка не зависит, на него опираются меню-прибор (287) и веса поиска
  const TY = { st:"Станция", lv:"Слой", ev:"Календарь", tr:"Древо", ch:"Глава", bio:"Биосфера", sp:"Существо", fg:"Нить мысли", rt:"Маршрут", lab:"Опыт", atl:"Атлас чудес", obs:"Обсерватория", fly:"Полёт", sky:"Свет из прошлого", dm:"Измерение", ref:"Справочник" };
  const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е");
  const flat = x => Array.isArray(x) ? x.map(y => Array.isArray(y) ? y[1] : y).join(" ") : (x || "");
  let IDX = null;
  function build(){
    IDX = [];
    // key — ключ «Моей астролябии» (было / не было), g — подгруппа в оглавлении, st — станция, к которой относится место
    const add = (type, nm, ctx, text, act, key, g, st) => IDX.push({ type, nm, ctx, text, n: norm(nm), t: norm(nm + " " + ctx + " " + text), act, key, g, st });
    // станции кольца
    ST.forEach((r, i) => add(TY.st, r.name, `${r.n} · ${r.scale || ""}`, [r.sub, r.short, flat(r.trad), flat(r.sci), r.prac, r.q].join(" "), () => RT.go({ t:"s", i }), "st:" + i, null, i));
    // слои погружений
    const JT = { abs:"Абсолют", g1:"Первоимпульс", g3:"Галактика", bh:"Чёрная дыра", g4:"Солнечная система", moon:"Луна", jup:"Юпитер и Европа", earth:"Земля", human:"Человек", dream:"Сон и сознание", g7:"Клетка", g8:"Атом", g9:"Кванты" };
    for (const id of Object.keys(JT)){
      let L; try { L = JOURNEYS[id].levels(); } catch(e){ continue; }
      if (!L || L.length < 2) continue;
      L.forEach((v, d) => {
        if (!v) return;
        let nm = v.name || v.short, more = "";
        if (v.kind === "kosha" && DATA.koshas[v.k]){ const k = DATA.koshas[v.k]; nm = k.name; more = [k.ru, k.what, k.tao, k.west, k.prac].join(" "); }
        if (v.kind === "chakras") more = DATA.centers.map(c => c.name + " " + c.i).join(" ");
        add(TY.lv, nm, JT[id], [v.short, v.sub, v.cat, v.lead, v.par, flat(v.sci), flat(v.trad), flat(v.prac), flat(v.ex), more].join(" "), () => RT.go({ t:"j", id, d, now:true }), "lv:" + id + ":" + d, JT[id], JOURNEYS[id].st);
      });
    }
    try { BIO_LVS.forEach((v, k) => add(TY.lv, v.name || v.short, "Земля · Биосфера", [v.lead, flat(v.sci), flat(v.trad), v.par].join(" "), () => RT.go({ t:"j", id:"earth", d:7 + k, br:"bio", now:true }), "", "Земля · Биосфера", 5)); } catch(e){}
    [2, 10, 11].forEach(i => add(TY.lv, ST[i].name, ST[i].short, "", () => RT.go({ t:"j", id:"g" + i, d:0, now:true }), "lv:g" + i + ":0", ST[i].short, i));
    // календарь
    CHR_EV.forEach(e => add(TY.ev, e.nm, "Космический календарь", [e.lead, e.art, flat(e.sci), flat(e.tr), e.pr].join(" "), () => RT.go({ t:"cal", ago: e.ago }), "ev:" + e.id, { cos:"Космос", ear:"Земля и жизнь", hum:"Становление человека", civ:"История", spi:"Мысль, дух и наука" }[e.c]));
    // древо
    TREE_ROWS.forEach(([id, , nm, , , gr]) => { const I = TREE_INFO[id] || {}; add(TY.tr, nm.replace(" — общий предок", ""), "Древо жизни", [I.lead, I.art, flat(I.sci), flat(I.tr), I.inh].join(" "), () => RT.go({ t:"tree", id }), "tr:" + id, TREE_GRP[gr][0]); });
    // биосфера
    try {
      add(TY.ch, "Биосфера", "учебник жизни · пласты камня", "эволюция палеонтология окаменелости эпохи существа динозавры биология", () => openBio());
      BIO_ERAS.forEach(E => add(TY.bio, E.nm, "пласт · " + E.t, [E.sub, E.lead, E.what, E.inv, E.legacy, flat(E.sci)].join(" "), () => RT.go({ t:"bio", e: E.id }), "bio:" + E.id, "Пласты"));
      const eraOf = k => { const E = BIO_ERAS.find(E => E.sp && E.sp.includes(k)); return E ? E.nm : "Другие эпохи и наше время"; };
      Object.keys(BIO_SP).forEach(k => { const S = BIO_SP[k]; add(TY.sp, S.ru, S.lat + " · " + S.grp, [S.inv, S.wow, S.legacy, flat(S.sci)].join(" "), () => RT.go({ t:"bio", sp: k }), "bio:sp:" + k, eraOf(k)); });
      BIO_MECH.forEach((M, i) => add(TY.bio, M.nm, "механизм эволюции", [M.sub, M.lead, M.how, M.nature].join(" "), () => RT.go({ t:"bio", m: i }), "bio:mech:" + M.id, "Механизмы эволюции"));
      BIO_BASICS.forEach((M, i) => add(TY.bio, M.nm, "основы биологии", [M.sub, M.lead, M.how, M.nature].join(" "), () => RT.go({ t:"bio", b: i }), "bio:basics:" + M.id, "Основы биологии"));
      add(TY.bio, "Палеодетектив", "угадайте эпоху по камню", "окаменелость порода ультрафиолет шлиф кислота возраст загадка викторина игра геолог", () => openBio(undefined, () => BIO.detective()), "bio:detective", "Основы биологии");
      BIO_BIOMES.forEach((B, i) => add(TY.bio, B.nm, "биом Земли", [B.where, B.lead, B.who, B.wow, B.threat].join(" "), () => RT.go({ t:"bio", bm: i }), "bio:biome:" + B.id, "Биомы Земли"));
    } catch(e){}
    // нить мысли
    TH_FIG.forEach(f => add(TY.fg, f.nm, f.yr, [f.tg, f.pl, f.key, f.art.join(" ")].join(" "), () => openThought(f.id), "fg:" + f.id, f.b === "o" ? "Опыт: традиции" : "Измерение: наука"));
    // маршруты и главы
    ROUTES.forEach(r => add(TY.rt, r.nm, `${r.steps.length} шагов`, r.sub + " " + r.steps.map(s => s.h + " " + s.tx).join(" "), () => RT.start(r.id), "rt:" + r.id));
    add(TY.ch, "Путь из восьми этапов", "дыхание сердца", "узнать почувствовать прожить осмыслить практика дыхание дыхание дыхательная практика медитация упражнение йога цигун таймер", () => RT.go({ t:"path" }));
    add(TY.ch, "Созерцание", "сайт ведёт сам · без текста", "медитация покой тишина музыка прогулка заставка экран фон автоматически сон перед сном дыхание", () => CALM.open());
    add(TY.ch, "Сердце бури", "Юпитер · спуск в грозу", "юпитер гроза молния ураган облака закат циклон юнона атмосфера шторм гром погружение", () => RT.go({ t:"j", id:"jup", d:0, now:true }));
    add(TY.ch, "Изнанка", "вторая часть сайта", "опыт без слов звук цвет движение миры", () => RT.go({ t:"iz" }));
    add(TY.ch, "Сколько лететь", "глубокий космос · полёт к звёздам", "расстояние скорость свет световой год вояджер корабль ракета луна марс солнце проксима андромеда галактика относительность парадокс близнецов", () => openFly(null, null, "fly"));
    add(TY.ch, "Опыты · тело как вселенная", "станция «Человек» · интерактивы", "тело атомы элементы звёзды дыхание сердце пульс эритроцит кровь нейрон импульс миелин возраст", () => RT.go({ t:"lab" }));
    LAB_X.forEach(o => add(TY.lab, o.nm, o.sub, o.sci.join(" "), () => RT.go({ t:"lab", id: o.id }), "lab:" + o.id, null, 6));
    add(TY.ch, "Обсерватория", "глубокий космос · события, чужое небо, законы", "созвездие созвездия звёзды небо ночь глубина расстояние орион медведица ковш обсерватория наблюдение", () => RT.go({ t:"obs" }));
    OBS_CON.forEach(o => add(TY.obs, "Созвездие в глубину: " + o.nm, o.sub, o.sci.join(" ") + " " + OBS_FIG[o.id].map(s => s[0]).join(" "), () => RT.go({ t:"obs", m:"con", id:o.id }), "obs:con:" + o.id));
    OBS_W.forEach(o => add(TY.obs, "Чужое небо: " + o.nm, o.sub, o.lead + " " + o.sci.join(" "), () => RT.go({ t:"obs", m:"sky", id:o.id }), "obs:sky:" + o.id));
    [[OBS_FALL, "fall", "Падение в чёрную дыру: "], [OBS_TDE, "tde", "Разорванная звезда: "], [OBS_KN, "kn", "Рождение золота: "], [OBS_LENS, "lens", "Гравитационная линза: "], [OBS_GR, "grav", "Гравитация в руках: "], [OBS_HOR, "hor", "Горизонт расширения: "]].forEach(([L, m, t]) => L.forEach(o => add(TY.obs, t + o.nm, o.sub, o.lead + " " + o.sci.join(" "), () => RT.go({ t:"obs", m, id:o.id }), "obs:" + m + ":" + o.id)));
    OBS_GW.forEach(o => add(TY.obs, "Слияние чёрных дыр: " + o.nm, o.sub, "гравитационные волны рябь пространство чирп ligo " + o.lead + " " + o.sci.join(" "), () => RT.go({ t:"obs", m:"gw", id:o.id }), "obs:gw:" + o.id));
    add(TY.ch, "Размеры", "глубокий космос · от Луны до TON 618", "размер радиус звезда солнце юпитер бетельгейзе стивенсон сверхгигант сравнение масштаб", () => RT.go({ t:"scl", m:"size" }));
    add(TY.ch, "Наш радиопузырь", "глубокий космос · куда долетели наши сигналы", "радио сигнал послание аресибо пузырь тишина ферми инопланетяне seti", () => RT.go({ t:"scl", m:"radio" }));
    add(TY.ch, "Атлас чудес", "глубокий космос · страницы объектов", "квазар туманность орион краб пульсар бетельгейзе сверхновая андромеда столкновение пуля тёмная материя", () => RT.go({ t:"atl" }));
    ATL_OBJ.forEach(o => add(TY.atl, o.nm, o.sub, o.sci.join(" "), () => RT.go({ t:"atl", id: o.id }), "atl:" + o.id));
    add(TY.ch, "Свет из прошлого", "глубокий космос · телескоп — машина времени", "свет прошлое время телескоп звезда туманность галактика реликтовое излучение световой год календарь", () => RT.go({ t:"sky" }));
    add(TY.ch, "Звезда вашего рождения", "глубокий космос · личное", "звезда рождения год возраст свет вега арктур альтаир капелла альдебаран", () => RT.go({ t:"sky", d:"born" }));
    FLY_DEST.forEach(d => add(TY.fly, "Сколько лететь: " + d.nm, d.ly ? "световых лет: " + d.ly : "", d.note, () => RT.go({ t:"fly", d: d.id }), "fly:" + d.id));
    FLY_DEST.forEach(d => add(TY.sky, "Когда вышел свет: " + d.nm, "", FLY_THEN[d.id] || d.note, () => RT.go({ t:"sky", d: d.id }), "sky:" + d.id));
    // погружения в отдельные миры — чтобы находились по простому слову
    [["Погружение в Землю", "earth", 5, "земля глубина слои атмосфера океан ядро"], ["Погружение в человека", "human", 6, "человек тело чакры центры органы скелет"], ["Сон и сознание", "dream", 6, "сон сновидения мозг медитация"], ["Луна", "moon", 4, "спутник тейя приливы фазы рождение луны"], ["Юпитер и Европа", "jup", 4, "газовый гигант спутник океан"], ["Чёрная дыра", "bh", 3, "центр галактики стрелец горизонт событий изнанка"]].forEach(([nm, id, i, kw]) => add(TY.ch, nm, "погружение · станция " + ST[i].n, kw, () => RT.go({ t:"j", id, d:0 }), null, "dive", i));
    add(TY.ch, "Титул · начало сайта", "", "главная домой начало старт первая страница", () => goTitle());
    add(TY.ch, "Космический календарь", "13,8 млрд лет в одном году", "календарь Саган время история", () => openTime());
    add(TY.ch, "Древо жизни", "4 млрд лет родства", "эволюция родство филогения виды", () => openTree());
    add(TY.ch, "Моя астролябия", "личная карта", "пройдено посещено дневник практики мой путь история", () => openMine());
    add(TY.ch, "Компас пути", "минута вопросов", "с чего начать маршрут на сегодня интерес состояние время практика", () => openCompass());
    add(TY.ch, "Лестница измерений", "0D → 6D", "измерения размерность точка линия плоскость пространство куб тессеракт четвертое измерение флатландия линляндия абботт хинтон тетрактида", () => openDims());
    add(TY.dm, "Пространство-время", "Лестница измерений · 4D", [DIM_TIME.lead, DIM_TIME.see, flat(DIM_TIME.sci), DIM_TIME.trad.join(" "), DIM_TIME.views.map(v => v[1] + " " + v[2]).join(" "), "мировая линия блочная вселенная время четвёртое измерение вечность"].join(" "), () => { openDims(4); DIMS.lens("time"); }, "dm:4t");
    DIM_STEPS.forEach(st => add(TY.dm, st.n < 7 ? st.n + "D · " + st.nm : "Эпилог лестницы измерений", "Лестница измерений", [st.sub, st.lead, st.see, flat(st.sci), st.trad.join(" "), st.prac.tx].join(" "), () => openDims(st.n), "dm:" + st.n));
    add(TY.ch, "Нить мысли", "история идей", "опыт измерение философы мистики учёные история науки река", () => openThought());
    [["guide","Как пользоваться"],["rosetta","Розеттский камень"],["principles","Десять принципов"],["sounds","Звуки кольца"],["sources","Источники"]].forEach(([tab, nm]) => add(TY.ref, nm, "Справочник", nm, () => openRef(tab)));
    [["lg-terms", "Пользовательское соглашение"], ["lg-priv", "Конфиденциальность"], [null, "Правовая информация"]].forEach(([id, nm]) => add(TY.ref, nm, "документы", "права лицензии данные", () => openLegal(id || undefined)));
  }
  // ---- поиск: все слова запроса должны встретиться (по основе слова: «дыхательная» найдёт «дыхание»); имя весит больше текста ----
  const EN = SITE_LANG === "en", END = EN ? /(ings?|ies|es|ed|s|y|e)$/ : /(ательн..?.?|ительн..?.?|ениями?|аниями?|ения|ания|ение|ание|ыми|ими|ого|его|ому|ему|ами|ями|ая|яя|ое|ее|ые|ие|ый|ий|ой|ую|юю|ых|их|ам|ям|ах|ях|ов|ев|ей|ом|ем|а|я|о|е|и|ы|у|ю|ь|й)$/;
  const stem = w => { if (w.length < 5) return w; const s = w.replace(END, ""); return s.length >= 4 ? s : w.slice(0, 4); };
  function find(q){
    const ws = norm(q).split(/[\s,.;:!?«»"()—–-]+/).filter(w => w.length > 1);
    if (!ws.length) return [];
    const st = ws.map(stem), nq = norm(q), out = []; find.near = false;
    const pass = min => { for (const d of IDX){
      let hit = 0, sc = 0;
      for (let k = 0; k < ws.length; k++){ const w = ws[k], s = st[k]; if (d.n.startsWith(w)) sc += 100; else if (d.n.includes(w)) sc += 60; else if (d.n.includes(s)) sc += 45; else if (d.t.includes(w)) sc += 10; else if (d.t.includes(s)) sc += 6; else continue; hit++; }
      if (hit < min) continue; if (min < ws.length) sc += hit*200;
      if (d.n === nq) sc += 500; else if (d.n.startsWith(nq)) sc += 120*nq.length/d.n.length + 40;   // точное название — первым
      sc += ({ [TY.st]:8, [TY.rt]:7, [TY.ch]:6, [TY.lv]:5, [TY.lab]:6, [TY.tr]:4, [TY.ev]:4, [TY.fg]:4, [TY.dm]:5, [TY.bio]:4, [TY.sp]:3, [TY.atl]:5, [TY.ref]:2 })[d.type] || 0;
      out.push([sc, d]);
    } };
    pass(ws.length); if (!out.length && ws.length > 1){ pass(1); find.near = out.length > 0; }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 60).map(x => x[1]);
  }
  function snippet(d, q){
    const ws = norm(q).split(/\s+/).filter(w => w.length > 1), t = norm(d.text);
    let i = -1; for (const w of ws){ i = t.indexOf(w); if (i >= 0) break; }
    if (i < 0) return esc(d.text.slice(0, 120)) + (d.text.length > 120 ? "…" : "");
    const a = Math.max(0, i - 50), raw = d.text.slice(a, a + 150);
    let h = esc(raw);
    for (const w of ws){ const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/е/g, "[её]"), "gi"); h = h.replace(re, m => `<mark>${m}</mark>`); }
    return (a ? "…" : "") + h + (a + 150 < d.text.length ? "…" : "");
  }
  // ---- интерфейс ----
  const box = $("srch"), inp = $("srchIn"), res = $("srchRes");
  let items = [], hi = 0, open = false;
  function show(){
    const q = inp.value.trim();
    if (!q){
      items = ROUTES.map(r => IDX.find(d => d.type === TY.rt && d.nm === r.nm));
      res.innerHTML = `<p class="mono sr-hint">Маршруты — или начните вводить: «митохондрии», «Будда», «чёрная дыра», «сон»…</p>` + list(items, "");
    } else {
      items = find(q);
      res.innerHTML = items.length ? (find.near ? `<p class="mono sr-hint">Точного совпадения нет — похожее:</p>` : "") + list(items, q) : `<p class="sr-none">Ничего не нашлось. Попробуйте другое слово или его начало.</p>`;
    }
    hi = 0; mark();
    res.querySelectorAll("[data-i]").forEach(b => { b.onclick = () => pick(+b.dataset.i); b.onmouseenter = () => { hi = +b.dataset.i; mark(); }; });
  }
  const list = (arr, q) => arr.map((d, i) => `<button class="sr-it" data-i="${i}" data-hover><span class="mono sr-ty">${esc(d.type)}</span><b>${esc(d.nm)}</b><span class="sr-ctx">${esc(d.ctx)}</span>${q ? `<span class="sr-sn">${snippet(d, q)}</span>` : ""}</button>`).join("");
  function mark(){ res.querySelectorAll("[data-i]").forEach(b => b.classList.toggle("on", +b.dataset.i === hi)); const el = res.querySelector(`[data-i="${hi}"]`); if (el) el.scrollIntoView({ block:"nearest" }); }
  function pick(i){ const d = items[i]; if (!d) return; close(); d.act(); }
  function openS(){ if (!IDX) build(); open = true; toggleMenu(false); box.classList.add("open"); box.setAttribute("aria-hidden", "false"); inp.value = ""; show(); setTimeout(() => inp.focus(), 30); }
  function close(){ open = false; box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); inp.blur(); }
  let tmo = 0;
  inp.addEventListener("input", () => { clearTimeout(tmo); tmo = setTimeout(show, 90); });
  inp.addEventListener("keydown", e => {
    if (e.key === "ArrowDown"){ e.preventDefault(); hi = Math.min(items.length - 1, hi + 1); mark(); }
    else if (e.key === "ArrowUp"){ e.preventDefault(); hi = Math.max(0, hi - 1); mark(); }
    else if (e.key === "Enter"){ e.preventDefault(); pick(hi); }
    else if (e.key === "Escape"){ e.preventDefault(); close(); }
    e.stopPropagation();
  });
  box.addEventListener("click", e => { if (e.target === box) close(); });
  addEventListener("keydown", e => {
    if (open){ if (e.key === "Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } return; }
    const typing = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA");
    if ((e.key === "k" || e.key === "K" || e.key === "л" || e.key === "Л") && (e.ctrlKey || e.metaKey)){ e.preventDefault(); openS(); }
    else if (e.key === "/" && !typing && !IZ.active){ e.preventDefault(); openS(); }
  }, true);
  $("btnSearch").onclick = openS;
  return { TY, get near(){ return find.near; }, open: openS, close, list: snippet, query: q => { if (!IDX) build(); return find(q); }, get all(){ if (!IDX) build(); return IDX; }, find: q => { if (!IDX) build(); return find(q).map(d => d.type + ": " + d.nm); } };
})();

