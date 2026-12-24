/* ---------- v224: «Созвездия в глубину» ----------
   С Земли — настоящий рисунок неба. Потянули вбок — камера уходит от Солнца, и фигура раскрывается на сотни световых лет:
   лучи от Солнца, отвесы к шкале расстояний, блеск каждой звезды заново по расстоянию до камеры. Время ±100 000 лет — прямолинейный
   полёт звёзд по измеренным скоростям. Единица сцены своя у каждой фигуры: самая дальняя звезда — на 14 единицах. */
const OBS_CON = [
  { id:"ori", nm:"Орион", ra:83.2, de:.6, ang:25, L:[[0,1],[0,4],[1,6],[6,5],[5,4],[4,3],[6,2],[2,3],[7,0],[7,1]], fold:0, neb:[83.822, -5.391, 1344],
    sub:"Охотник: от 250 до 1 300 световых лет",
    lead:"Пояс, плечи, колени — рисунок, который узнают на всех континентах. Но ближайшая его звезда впятеро ближе Пояса: Беллатрикс висит перед ним, как лампа перед далёким городом.",
    sci:["● Ближе всех Беллатрикс — 250 световых лет. До звёзд Пояса около 1 250.", "◐ Пояс — не случайность: три его звезды родились в одном облаке. Соседи по-настоящему, хотя между ними десятки световых лет.", "◐ Расстояние до Бетельгейзе до сих пор спорят: от 410 до 550 световых лет.", "● Туманность Ориона — 1 344 световых года. Она за Поясом, а не рядом с ним."],
    tr:"Египтяне видели здесь Саха — небесный образ Осириса. В Индии голова Ориона — Мригаширша, «голова оленя». У маори Пояс — Тауторо. На Руси его звали Кичигами и Граблями: он показывал время ночью." },
  { id:"uma", nm:"Большой Ковш", ra:186, de:56.2, ang:27, L:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]], fold:1,
    sub:"Пять сестёр и двое чужих",
    lead:"Пять звёзд Ковша родились вместе и летят вместе, на расстоянии 80–83 световых года. Дубхе и Алькаид — случайные прохожие: дальше и летят почти навстречу. Подвиньте время: пятеро идут строем, а Ковш ломается.",
    sci:["● Мерак, Фекда, Мегрец, Алиот и Мицар — ядро движущейся группы звёзд, остаток рассеянного скопления.", "◐ Возраст группы — 400–500 миллионов лет: сёстры моложе первых рыб.", "● До Алькаида 104 световых года, до Дубхе — 123.", "◐ Через 100 000 лет ручка согнётся, а чаша раскроется: рисунок будет другим."],
    tr:"В Индии это Саптариши — семь мудрецов. В Китае — Бэйдоу, Северный Ковш: в даосских практиках адепт «шагает» по его звёздам ○. На Руси — Воз и Лось. Ни одна традиция не знала, что пятеро и правда родня." },
  { id:"cas", nm:"Кассиопея", ra:14, de:59.6, ang:16, L:[[0,1],[1,2],[2,3],[3,4]], fold:0,
    sub:"Буква W длиной в 500 световых лет",
    lead:"Пять звёзд почти одинаковой яркости. Каф совсем рядом, 55 световых лет. Гамма, в середине буквы, вдесятеро дальше — и светит нам так же ярко только потому, что она настоящий гигант света.",
    sci:["● Каф — 55 световых лет, Рукбах — 99, Шедар — 228, Гамма — около 550.", "● Гамма Кассиопеи вращается так быстро, что сбрасывает вокруг себя диск газа; её блеск меняется.", "● Если смотреть с альфы Центавра, в Кассиопее появилась бы ещё одна яркая звезда — наше Солнце."],
    tr:"Греки посадили на это место хвастливую царицу эфиопов. У саамов это рога небесного лося, у кельтов — дворец богини Дон." },
  { id:"cyg", nm:"Лебедь", ra:305, de:39.5, ang:31, roll:38, L:[[0,1],[1,4],[2,1],[1,3]], fold:0,
    sub:"Самая глубокая фигура: от 73 до 2 000 световых лет",
    lead:"Кончик крыла — звезда Альджанах — в 73 световых годах от нас. Хвост, Денеб, — почти в тридцать раз дальше, и всё равно он ярче. Уйдите вбок: Лебедь растянется в копьё.",
    sci:["● Альджанах — 73 световых года, Фаварис — 165, Альбирео — около 390.", "◐ Денеб — около 2 000 световых лет, с ошибкой в сотни. Он светит примерно как двести тысяч солнц.", "● В шее Лебедя — Лебедь X-1, первый объект, который признали чёрной дырой. До него около 7 000 световых лет."],
    tr:"Лебедь летит вдоль Млечного Пути, который финны, эстонцы и литовцы звали Птичьей дорогой: по ней, верили они, летят и птицы, и души. В Китае Денеб — мост из сорок между Ткачихой и Пастухом." },
  { id:"cru", nm:"Южный Крест", ra:187.6, de:-60, ang:10, L:[[0,2],[1,3]], fold:0,
    sub:"Самое маленькое созвездие и компас южного неба",
    lead:"Верхушка Креста — красный гигант Гакрукс — в три-четыре раза ближе голубых соседок. Три голубые звезды за ним принадлежат одной огромной семье молодых звёзд, раскинувшейся до Скорпиона.",
    sci:["● Гакрукс — 89 световых лет, ближайший к нам красный гигант такого рода. Акрукс, Мимоза и Имаи — 280–350.", "◐ Голубые звёзды Креста — часть объединения Скорпиона — Центавра: им всего 10–20 миллионов лет.", "● Длинная сторона Креста указывает на южный полюс неба: яркой полярной звезды на юге нет."],
    tr:"Для многих народов Австралии тёмное пятно рядом с Крестом — Угольный Мешок — голова небесного Эму: созвездие, нарисованное не звёздами, а тьмой. В Андах крест связывают со ступенчатой чаканой ○." },
  { id:"sco", nm:"Скорпион", ra:252.5, de:-32.5, ang:33, L:[[1,2],[2,3],[2,4],[4,0],[0,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12]], fold:0,
    sub:"Настоящая семья — и двое, что стоят ближе",
    lead:"Редкий случай: созвездие почти настоящее. Большинство звёзд Скорпиона — молодая семья в 400–600 световых годах. А Лараваг и Эта Скорпиона просто оказались на пути взгляда — до них около 70.",
    sci:["● Антарес, Джубба, Акраб, Шаула и их соседи — ближайшее к нам объединение массивных молодых звёзд.", "● Лараваг — 64 световых года, Эта Скорпиона — 73: случайные участники.", "◐ Антарес — красный сверхгигант: на месте Солнца он поглотил бы орбиту Марса. До него около 550 световых лет."],
    tr:"У полинезийцев это рыболовный крюк Мауи, которым он вытянул из моря острова. В Китае Антарес — Сердце Лазурного Дракона. Греки запретили Скорпиону и Ориону встречаться: когда один восходит, другой уходит." }
];
const OBCON = (() => {
  const GOLD = [1, .66, .28], PALE = [.95, .74, .44], MAS = Math.PI/180/3.6e6, LC = 299792.458, nf = (n, d) => n.toLocaleString(SITE_LANG === "en" ? "en-US" : "ru-RU", { maximumFractionDigits:d || 0 });
  const sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
  function make(X){          // X — оснастка главы: rend, scn, cam, PX, sky, labs(…), hdr
    let ext = [.2, .2], F = null, M = null, st = [], U = 1, fi = 0, t0 = 0, fy = -2, step = 100, neb = null, nebOn = 0;
    let az = 0, el = 0, zo = 1, azT = 0, elT = 0, zoT = 1, T = 0, TT = 0, Tk = 0, play = 0, auto = 0, off = 0, u = 0, fly = null;
    const LN = OSKY.lines(220), SR = OSKY.stars(24); X.scn.add(LN.mesh, SR.mesh);
    const V = () => new THREE.Vector3(), P = new THREE.Vector3(0, 0, -7), O = V(), a = V(), b = V(), LK = V();
    // где звезда через t лет: прямая линия с измеренной скоростью
    const at = (s, t, o) => o.copy(s.p).addScaledVector(s.v, t);
    function pick(i, quiet){
      fi = i; F = OBS_CON[i]; M = OSKY.frame(F.ra, F.de, F.roll); const D = OBS_FIG[F.id]; U = 14/Math.max(...D.map(s => s[5]), F.neb ? F.neb[2] : 0);
      st = D.map(([nm, ra, de, m, bv, d, pa, pd, rv, q]) => { const c = OSKY.dirOf(ra, de), n = new THREE.Vector3(0, 0, 1), e = V().crossVectors(n, c).normalize(), no = V().crossVectors(c, e), v = c.clone().multiplyScalar(rv/LC).addScaledVector(e, pa*MAS*d).addScaledVector(no, pd*MAS*d);
        const col = OSKY.bv(bv), mx = Math.max(...col); return { nm, d, q, m, c:col.map(x => x/mx), p:c.clone().multiplyScalar(d*U).applyMatrix4(M), v:v.multiplyScalar(U).applyMatrix4(M), F:Math.pow(10, -.4*(m - 1)), P:V() }; });
      fy = Math.min(...st.map(s => s.p.y), F.neb ? -.6 : 0) - .9; const mx = 14/U; step = [10, 20, 25, 50, 100, 250, 500].find(q => mx/q <= 6) || 500;
      if (neb){ X.scn.remove(neb.g); neb.free(); neb = null; } nebOn = 0; ext = [Math.max(...st.map(s => Math.abs(s.p.x/s.p.z))), Math.max(...st.map(s => Math.abs(s.p.y/s.p.z)))];
      if (F.neb && NEB.ok(X.rend)){ neb = NEB.scene(X.rend, "ori", X.PX, { hdr:X.hdr, lite:true }); if (neb){ const c = OSKY.dirOf(F.neb[0], F.neb[1]).multiplyScalar(F.neb[2]*U).applyMatrix4(M); neb.g.position.copy(c); neb.g.lookAt(0, 0, 0); X.scn.add(neb.g); neb.g.children.forEach(o => { o.renderOrder = -5; }); } }
      az = azT = el = elT = 0; zo = zoT = 1; T = TT = 0; play = 0; t0 = performance.now(); fly = null; auto = quiet ? 0 : 1; if (X.prep) X.prep(); }
    const touch = () => { auto = 0; fly = null; };
    // плавный переход камеры: с Земли, сбоку
    function go(A, E, Z, s){ fly = { a0:azT, e0:elT, z0:zoT, a:A, e:E, z:Z, t:0, s:s || 4.5 }; auto = 0; }
    const dist = () => X.cam.position.length()/U;
    return {
      pick, mats:[LN.mesh.material, SR.mesh.material], get i(){ return fi; }, get u(){ return u; }, get T(){ return TT; }, set T(v){ TT = v; play = 0; auto = 0; }, get playing(){ return !!play; }, get neb(){ return neb; }, get dbg(){ return { az, el, zo, T, st, U }; },
      play(){ if (play){ play = 0; return; } play = 1; auto = 0; if (TT > 99000) TT = -100000; if (off > .5) go(0, 0, 1, 3); },
      earth(){ go(0, 0, 1); }, side(){ go(1.42, .13, 1); },
      drag(dx, dy){ touch(); azT += dx*.0052; elT = clamp(elT + dy*.004, -1.2, 1.2); }, wheel(d){ touch(); zoT = clamp(zoT*Math.exp(d), .22, 2.4); }, home(){ go(0, 0, 1, 2.6); },
      upd(t, dt, w, h, pr, asp){
        const age = (performance.now() - t0)/1000;
        if (auto === 1 && age > 5.2){ go(1.18, .15, 1, 9); auto = 0; }
        if (fly){ fly.t = Math.min(1, fly.t + dt/fly.s); const q = fly.t*fly.t*fly.t*(fly.t*(fly.t*6 - 15) + 10); let A = fly.a0; A = ((A + Math.PI) % TAU + TAU) % TAU - Math.PI; azT = A + (fly.a - A)*q; if (q === 0) az = A; elT = fly.e0 + (fly.e - fly.e0)*q; zoT = fly.z0 + (fly.z - fly.z0)*q; if (fly.t >= 1) fly = null; if (Math.abs(az - azT) > Math.PI) az = azT; }
        const e = 1 - Math.exp(-dt*(fly ? 9 : 5)); az += (azT - az)*e; el += (elT - el)*e; zo += (zoT - zo)*e;
        if (play){ TT += dt*15000; if (TT >= 100000){ TT = 100000; play = 0; } } T += (TT - T)*(1 - Math.exp(-dt*6)); Tk += ((Math.abs(TT) > 400 || play ? 1 : 0) - Tk)*(1 - Math.exp(-dt*2.5));
        off = Math.acos(clamp(Math.cos(az)*Math.cos(el), -1, 1)); u = Math.max(sm(.02, .62, off), sm(.06, .5, Math.abs(Math.log(zo)))); const uf = sm(0, 1.0, off), cam = X.cam;
        // с Земли камера стоит ровно в Солнце; сбоку отходит так, чтобы вся глубина вошла в кадр
        const Q = X.free, tE = Math.max(ext[1]*1.16, ext[0]*1.2/Q.asp, .1), tS = Math.tan(20*Math.PI/180); cam.fov = 2*Math.atan((tE + (tS - tE)*uf)/Q.h)*180/Math.PI; const R = 7 + (7.9/(tS*clamp(Q.asp, .42, 1.75)) - 7)*uf, r = R*zo;
        LK.set(P.x, P.y + (fy*.34)*uf, P.z); cam.position.set(LK.x + r*Math.sin(az)*Math.cos(el), P.y + (fy*.34)*uf + r*Math.sin(el), LK.z + r*Math.cos(az)*Math.cos(el)); if (uf < 1e-4 && Math.abs(zo - 1) < 1e-3) cam.position.set(0, 0, 0); cam.up.set(0, 1, 0); cam.lookAt(LK); cam.near = .01; cam.far = 400; X.fit();
        // линии рисунка: на открытии прорастают от звезды к звезде
        const gr = clamp((age - .8)/2.6, 0, 1)*F.L.length; LN.begin(); SR.begin(); st.forEach(s => at(s, T, s.P));
        F.L.forEach(([i, j], n) => { const g = clamp(gr - n, 0, 1); if (g > 0) LN.add(st[i].P, st[j].P, GOLD, .80 + .30*u, 1.0 + .2*u, 13, 13, 1, 1, g >= 1 ? null : g); });
        if (u > .01){
          const k = u*(1 - .55*Tk); O.set(0, 0, 0);
          st.forEach(s => { LN.add(O, s.P, PALE, .26*k, .7, 26, 12, .25, 1); a.set(s.P.x, fy, s.P.z); LN.add(s.P, a, PALE, .30*k, .7, 14, 0, 1, .55); b.set(0, fy, s.P.z); LN.add(a, b, PALE, .15*k, .6, 0, 0, .8, 1); });
          // шкала расстояний на «полу»: от Солнца вдаль
          a.set(0, fy, 0); b.set(0, fy, -14.6); LN.add(a, b, GOLD, .52*k, 1, 0, 0, .8, 1); a.set(0, 0, 0); b.set(0, fy, 0); LN.add(a, b, GOLD, .34*k, .8, 12, 0, 1, .6);
          const s5 = step*U/5; for (let i = 0; i*s5 <= 14.6; i++){ const z = -i*s5, big = i % 5 === 0, q = big ? .34 : .13; a.set(-q, fy, z); b.set(q, fy, z); LN.add(a, b, GOLD, (big ? .60 : .26)*k, big ? 1 : .7, 0, 0); }
          // дуги равных расстояний
          for (let i = 1; i*step*U <= 14.6; i++){ const r = i*step*U, n = 12, w = .46; for (let j = 0; j < n; j++){ const A = -w + 2*w*j/n, B = -w + 2*w*(j + 1)/n; a.set(Math.sin(A)*r, fy, -Math.cos(A)*r); b.set(Math.sin(B)*r, fy, -Math.cos(B)*r); const f = q => Math.pow(Math.cos(q/w*Math.PI/2), 1.5); LN.add(a, b, PALE, .13*k, .6, 0, 0, f(A), f(B)); } }
        }
        // пути звёзд за двести тысяч лет
        if (Tk > .01) st.forEach(s => { at(s, -100000, a); at(s, 100000, b); const c = F.fold ? (s === st[0] || s === st[6] ? [1, .42, .24] : [.45, .72, 1]) : [.62, .74, 1]; LN.add(a, s.P, c, .42*Tk, .8, 0, 10, .02, 1); LN.add(s.P, b, c, .24*Tk, .8, 10, 0, 1, .02); });
        st.forEach(s => SR.add(s.P, s.F*Math.pow(s.d*U, 2)*(1 + 3*uf), s.c, sm(0, .6, age - .1))); if (u > .02) SR.add(O, .10*Math.pow(U*32.6, 2)*.62 + .012, [1, .88, .62], u);
        LN.end(w, h, pr); SR.end(w, h, pr, t, 1 - u);
        if (neb){ nebOn += ((age > .4 ? 1 : 0) - nebOn)*(1 - Math.exp(-dt*2)); const s = 24*U/17*(1 + 7*uf); neb.g.scale.setScalar(s); neb.upd(t, dt, 0, 0); neb.show(nebOn*(.8 + .15*uf)); neb.g.children.forEach(o => { if (o.isPoints) o.visible = false; }); }
        X.sky.upd(cam, M, t, h*pr, { b:(1.25 - .45*u)*(1 - .4*Tk), s:(1 - .55*u)*(1 - .55*Tk), tw:1 - u });
        // подписи
        const L = X.labs; L.begin(cam, w, h); const la = sm(1.6, 3.2, age); st.forEach(s => L.add(s.P, s.nm, u > .35 ? (s.q ? "≈ " : "") + nf(s.d) + " св. лет" : "", la, 0, s.F)); if (neb) L.add(neb.g.position, "Туманность Ориона", u > .35 ? "1 344 св. года" + (uf > .3 ? " · увеличена" : "") : "", la, 0, .3);
        if (u > .05){ L.add(O, "Солнце и Земля", "", u, 1, 9); for (let i = 1; i*step*U <= 14.6; i++){ a.set(.0, fy, -i*step*U); L.add(a, "", nf(i*step) + " св. лет", u*.85, 2, 0); } } L.end();
        return { off, dist:dist(), T };
      },
      pre(k, w, h, l){ if (neb && nebOn > .01) neb.draw(X.cam, w*k, h*k, l); },
      free(){ if (neb){ X.scn.remove(neb.g); neb.free(); } [LN, SR].forEach(o => { X.scn.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); }); }
    };
  }
  return { make };
})();
