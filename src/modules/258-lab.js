/* ---------- v192: «Опыты · Тело как вселенная» — первая волна интерактивов станции «Человек» ----------
   Пять опытов: «Из чего вы сделаны» (атомы тела и их космическое происхождение), «Резонансное дыхание»
   (модель дыхательной синусовой аритмии), «Путешествие эритроцита» (круг кровообращения), «Разряд нейрона»
   (потенциал действия, миелин), «Ваш возраст во Вселенной» (счётчики по дате рождения — дата никуда не уходит).
   Как атлас: слева список и страница, справа — своя сцена из частиц на время главы и игрушка внизу. */
const LAB_X = [
  { id:"body", lv:"Физическое тело", nm:"Из чего вы сделаны", sub:"Разберите тело на атомы — и узнайте, где они родились",
    lead:"Ползунок разбирает тело на элементы, по массе. Кнопка «Откуда эти атомы» перекрашивает их по месту рождения во Вселенной.",
    sci:[
      "● По массе тело — это кислород (около 65 %), углерод (18 %), водород (10 %), азот (3 %), кальций (1,5 %) и фосфор (1 %). Всё остальное — меньше процента: калий, сера, натрий, хлор, магний, железо, йод…",
      "● По числу атомов всё иначе: почти две трети — водород, лёгкий и вездесущий. Всего в теле взрослого около 7·10²⁷ атомов — в тысячи раз больше, чем звёзд во всей наблюдаемой Вселенной ◐.",
      "● Водород родился в первые минуты после Большого взрыва. Углерод, азот, кислород, кальций, фосфор, железо выплавлены в звёздах и выброшены их ветрами и взрывами.",
      "◐ Часть самых тяжёлых — например, йод в щитовидной железе — вероятно, родилась при слияниях нейтронных звёзд."
    ],
    tr:"«Прах ты и в прах возвратишься», — говорит Библия; в индийской мысли тело — из пяти великих элементов, махабхут. Наука уточняет адрес: этот прах — звёздный.",
    pr:"Звёздное тело. Положите ладонь на грудь. На вдохе вспомните: кислород в этом воздухе родился в звезде. На выдохе — углерод, уходящий из вас, однажды станет частью дерева. Пять дыханий." },
  { id:"breath", lv:"Внутренние органы", nm:"Резонансное дыхание", sub:"Сердце слушает дыхание — и при шести вдохах в минуту отвечает ровной волной",
    lead:"Дышите за кругом. Выберите темп — и посмотрите, как меняется волна пульса. Это модель, а не ваш пульс: камера и датчики не используются.",
    sci:[
      "● На вдохе сердце бьётся чуть чаще, на выдохе — чуть реже. Это дыхательная синусовая аритмия: так блуждающий нерв подстраивает сердце под дыхание.",
      "● При медленном дыхании — около шести вдохов в минуту — колебания пульса становятся наибольшими и самыми ровными: дыхание, сердце и регуляция давления входят в резонанс.",
      "◐ Такое дыхание успокаивает и используется в тренировках вариабельности ритма сердца; точный «свой» темп у каждого немного разный — от 4,5 до 7 вдохов в минуту.",
      "● Сердце перекачивает около 7 000 литров крови в сутки и бьётся около 100 000 раз в день."
    ],
    tr:"Пранаяма в йоге, «дыхание пяткой» даосов, медленная молитва по чёткам — во многих традициях к покою ведёт замедленное дыхание. ◐ Исследования показали: ритм молитвы по чёткам и некоторых мантр как раз близок к шести дыханиям в минуту.",
    pr:"Пять минут резонанса. Темп — 6 в минуту: вдох 5 секунд, выдох 5 секунд, плечи мягкие, живот дышит. Если кружится голова — вернитесь к обычному дыханию." },
  { id:"rbc", lv:"Эритроциты", nm:"Путешествие эритроцита", sub:"Минута в жизни красной клетки: лёгкие, сердце, капилляр — и снова",
    lead:"Нажмите «Плыть» и проследите за одной клеткой. Полный круг кровообращения у неё занимает около минуты.",
    sci:[
      "● В вас около 25 триллионов эритроцитов — ◐ большинство всех клеток тела по числу. Каждый — диск без ядра, набитый гемоглобином.",
      "● В лёгких клетка берёт кислород и становится алой, в тканях отдаёт его и темнеет. Полный круг — около минуты.",
      "● Капилляры уже самой клетки: она шириной около 7,5 мкм протискивается в сосуд в 5 мкм, складываясь, как парашют.",
      "● Живёт около 120 дней ◐ и проходит за это время сотни километров. Каждую секунду костный мозг выпускает 2–3 миллиона новых."
    ],
    tr:"Кровь во многих традициях — носитель жизни и души: «душа тела в крови» (Левит). Наука называет это проще — кровь носит кислород, без которого клетка не проживёт и нескольких минут.",
    pr:"Почувствовать поток. Найдите пульс на запястье. С каждым ударом представьте, как миллиарды крошечных дисков уносят кислород к пальцам ног и возвращаются за новым." },
  { id:"neuron", lv:"Нейроны", nm:"Разряд нейрона", sub:"Мысль — это волна ионов, бегущая по проводу",
    lead:"Нажмите «Разряд» — по аксону побежит волна. Включите миелин: волна начнёт перепрыгивать между перехватами.",
    sci:[
      "● Нейрон в покое заряжен: внутри на 70 милливольт отрицательнее, чем снаружи. При разряде открываются натриевые каналы, ионы натрия врываются внутрь — и заряд на миг меняет знак. Следом калий выходит наружу и возвращает покой.",
      "● Эта волна бежит по аксону сама, как огонь по бикфордову шнуру. Без оболочки — около 1 м/с.",
      "● Миелин — изоляция из богатых жирами оболочек глиальных клеток. С ним волна прыгает от одного перехвата Ранвье к другому: до 100 м/с.",
      "● В мозге около 86 миллиардов нейронов и ◐ порядка 100 триллионов связей. Рефлекс — рука отдёргивается от горячего — проходит путь до спинного мозга и обратно примерно за 30–50 мс ◐: раньше, чем вы почувствуете боль."
    ],
    tr:"В йоге говорят о токах праны по каналам-нади, в китайской медицине — о меридианах ○. Это образы, а не нервы. Но один общий смысл есть: в теле всё время бегут потоки, и внимание может их замечать.",
    pr:"Скорость мысли. Хлопните в ладоши и почувствуйте, как ощущение приходит чуть позже звука. В эти доли секунды волны бегут по вашим нервам — около метра пути." },
  { id:"age", lv:"Физическое тело", nm:"Ваш возраст во Вселенной", sub:"Сколько вы пролетели вместе с Землёй, Солнцем и Галактикой",
    lead:"Введите дату рождения. Дата остаётся на этой странице и никуда не отправляется.",
    sci:[
      "● Земля облетает Солнце со скоростью около 30 км/с — за год это около 940 миллионов километров.",
      "● Солнце вместе с Землёй несётся вокруг центра Галактики со скоростью около 230 км/с. Один оборот — галактический год — около 230 миллионов лет.",
      "◐ Сердце бьётся в среднем 60–80 раз в минуту, дыхание — 12–18 раз. Счётчики ниже — оценка по средним значениям, а не ваш точный счёт.",
      "● Свет, вышедший при вашем рождении, уже прошёл столько световых лет, сколько вам лет: он долетел до звезды из «Звезды вашего рождения»."
    ],
    tr:"Во многих традициях человек — «малый мир», микрокосм. Счётчики ниже — буквальная его сторона: вы всё время летите вместе с планетой, звездой и Галактикой.",
    pr:"Полёт в покое. Сядьте неподвижно на одну минуту. За это время вы пролетите вокруг Солнца около 1 800 километров, а вокруг центра Галактики — около 14 000. Почувствуйте неподвижность внутри этого движения." }
];
// по слою станции «Человек» — какие опыты предложить
const LAB_AT = {}; LAB_X.forEach(o => (LAB_AT[o.lv] = LAB_AT[o.lv] || []).push(o.id));   // ключ — имя слоя (в английской версии оно переводится вместе с HLV)

const LAB = (() => {
  const box = $("chLab"); let cvs = $("labCv");
  const EN = SITE_LANG === "en";
  const PX = { value: 1 };                      // плотность пикселей буфера кадра — общая для всех точек главы (её ведёт KADR)
  let FL = null;                                // проявитель кадра главы (189-kadr.js)
  let open = false, built = false, raf = 0, last = 0, rend, scn, cam, world, sky, cur = null, xI = 0, toyV = 0, toyT = 0, toyB = 0;
  const FRAG = `varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.0, r); g *= g; if (g*vA < 0.003) discard; gl_FragColor = vec4(vC, g*vA); }`;
  const gs = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v); };
  const sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
  // облако точек с изменяемыми положениями и цветами
  function cloud(n, fill){
    n = Math.max(1, Math.round(n*Q)); const P = new Float32Array(n*3), C = new Float32Array(n*3), S = new Float32Array(n), o = [0, 0, 0, 1, 1, 1, 1];
    for (let i = 0; i < n; i++){ fill(i, o, n); P[i*3] = o[0]; P[i*3 + 1] = o[1]; P[i*3 + 2] = o[2]; C[i*3] = o[3]; C[i*3 + 1] = o[4]; C[i*3 + 2] = o[5]; S[i] = o[6]; }
    const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3), ca = new THREE.BufferAttribute(C, 3); pa.setUsage(THREE.DynamicDrawUsage); ca.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", pa); g.setAttribute("aC", ca); g.setAttribute("aS", new THREE.BufferAttribute(S, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uA: { value: 1 }, uPR: PX }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aC; attribute float aS; uniform float uA; uniform float uPR; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*mv; vC = aC; vA = uA*0.6; gl_PointSize = uPR*aS*clamp(60.0/max(1.0, -mv.z), 0.8, 10.0); }`, fragmentShader: FRAG });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.P = P; p.userData.C = C; p.userData.n = n; return p;
  }
  const A = (o, a) => { o.material.uniforms && o.material.uniforms.uA ? o.material.uniforms.uA.value = a : o.material.opacity = a; };
  const line = (pts, c, op) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  // точка внутри силуэта (поза медитации, как у станции «Человек»), высота ≈5,6
  function bodyPt(){ const i = HM.inside[Math.floor(Math.random()*HM.inside.length)], w = HM.toW(i % MS + Math.random(), Math.floor(i/MS) + Math.random()), th = Math.min(HM.D[i], 12)/12;
    return [w[0], w[1] + .2, gs()*.4*th]; }

  /* ---------- сцены ---------- */
  // элементы тела по массе ● и место рождения: 0 — Большой взрыв, 1 — звёзды и сверхновые, 2 — слияния нейтронных звёзд ◐
  const EL = [["O", "кислород", 65, 0xff6a6a, 1], ["C", "углерод", 18.5, 0xb0b0b0, 1], ["H", "водород", 9.5, 0xffffff, 0], ["N", "азот", 3.2, 0x6aa0ff, 1],
              ["Ca", "кальций", 1.5, 0xe8e0c0, 1], ["P", "фосфор", 1.0, 0xffb040, 1], ["…", "остальное", 1.3, 0xc890ff, 2]];
  const ORIG = [[0xbfe0ff, "Большой взрыв"], [0xffd27a, "звёзды и их взрывы"], [0xd890ff, "слияния нейтронных звёзд ◐"]];
  const SCENE = {
    body(){
      const g = new THREE.Group(), N = Math.round(12000*Q), from = new Float32Array(N*3), to = new Float32Array(N*3), ek = new Uint8Array(N);
      const cum = []; let s0 = 0; EL.forEach(e => { s0 += e[2]; cum.push(s0); });
      const pts = cloud(12000, (i, o) => { const r = Math.random()*s0; let k = cum.findIndex(c => r <= c); if (k < 0) k = EL.length - 1; ek[i] = k; const p = bodyPt(); from.set(p, i*3);
        // столбик элемента: ширина 0,9, высота ∝ доле (кислород — 5,2)
        const hh = Math.max(.22, EL[k][2]/65*4.2), x = -3 + k*1.05 + (Math.random() - .5)*.75, y = -1.7 + Math.random()*hh, z = (Math.random() - .5)*.6; to.set([x, y, z], i*3);
        const c = new THREE.Color(EL[k][3]); o.splice(0, 7, ...p, c.r, c.g, c.b, .9 + Math.random()*.9); });
      g.add(pts);
      const P = pts.userData.P, C = pts.userData.C, cE = EL.map(e => new THREE.Color(e[3])), cO = ORIG.map(o => new THREE.Color(o[0])), cB = new THREE.Color(0xffe2c8);
      // тяжёлые из «остального»: малая часть — от слияний нейтронных звёзд, остальное — звёзды
      const og = i => { const k = ek[i]; return EL[k][4] === 2 ? (i % 5 === 0 ? 2 : 1) : EL[k][4]; };
      let ko = 0;
      return { g, upd(t, dt, v, b){
        ko += ((b ? 1 : 0) - ko)*Math.min(1, dt*2);
        const e = v*v*(3 - 2*v);
        for (let i = 0; i < N; i++){ const j = i*3, d = .04*Math.sin(t*1.3 + i);
          P[j] = from[j] + (to[j] - from[j])*e; P[j + 1] = from[j + 1] + (to[j + 1] - from[j + 1])*e + d*(1 - e); P[j + 2] = from[j + 2] + (to[j + 2] - from[j + 2])*e;
          // в целом теле — мягкий телесный свет; разобранное — цвета элементов; «откуда» — цвета происхождения
          const ce = cE[ek[i]], co = cO[og(i)], w = sm(.05, .4, v);
          C[j] = (cB.r*(1 - w) + ce.r*w)*(1 - ko) + co.r*ko; C[j + 1] = (cB.g*(1 - w) + ce.g*w)*(1 - ko) + co.g*ko; C[j + 2] = (cB.b*(1 - w) + ce.b*w)*(1 - ko) + co.b*ko; }
        pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.aC.needsUpdate = true; } };
    },
    breath(){
      const g = new THREE.Group();
      // сердце: точки по кривой «сердечка», объём — шум
      const heart = cloud(4000, (i, o) => { const a = Math.random()*TAU, r = Math.sqrt(Math.random()); const x = 16*Math.sin(a)**3, y = 13*Math.cos(a) - 5*Math.cos(2*a) - 2*Math.cos(3*a) - Math.cos(4*a);
        o.splice(0, 7, x*.055*r + gs()*.04, y*.055*r + gs()*.04 + 1, gs()*.2*r, 1, .28 + .2*Math.random(), .3, 1 + Math.random()*1.4); }); g.add(heart);
      const hg = glow(0xff4060, 3.4, .5); hg.position.y = 1; g.add(hg);
      // дыхательный круг
      const ring = cloud(1500, (i, o) => { const a = i/1500*TAU; o.splice(0, 7, Math.cos(a)*2.4, Math.sin(a)*2.4 + 1, 0, .55, .85, 1, 1.3); }); g.add(ring);
      const RP = ring.userData.P, RN = ring.userData.n;
      // график пульса — бегущая линия внизу
      const NH = 240, hp = []; for (let i = 0; i < NH; i++) hp.push(new THREE.Vector3(-4.5 + i/(NH - 1)*9, -2.4, 0));
      const hl = line(hp, 0xff8aa0, .9); g.add(hl); const HP = hl.geometry.attributes.position;
      const HR = new Float32Array(NH).fill(66);
      let ph = 0, bph = 0, beat = 0, acc = 0, hr = 66, amp = 0, rate = 12, br = 0, noise = 0;
      return { g, get hr(){ return hr; }, get amp(){ return amp; }, get br(){ return br; }, get rate(){ return rate; }, upd(t, dt, v, b){
        rate = 4 + v*10;   // 4–14 вдохов в минуту
        bph += dt*rate/60; br = .5 - .5*Math.cos(bph*TAU);   // 0 — выдох, 1 — вдох
        // амплитуда колебаний пульса — модель резонанса около 6/мин ◐; вдали от него — меньше и с «дрожью»
        const res = Math.exp(-Math.pow((rate - 6)/2.2, 2)); amp = 2.5 + 11*res;
        noise += (gs()*.9 - noise)*Math.min(1, dt*1.5);
        hr = 66 + amp*Math.sin(bph*TAU - Math.PI/2) + noise*(1 - res)*3;
        ph += dt*hr/60; const ib = Math.floor(ph); if (ib !== beat){ beat = ib; }
        const f = ph - beat, pulse = Math.exp(-f*9) + .35*Math.exp(-Math.pow((f - .22)*14, 2));
        heart.scale.setScalar(1 + .07*pulse); A(hg, .35 + .35*pulse);
        const R = 1.7 + 1*br; for (let i = 0; i < RN; i++){ const a = i/RN*TAU; RP[i*3] = Math.cos(a)*R; RP[i*3 + 1] = Math.sin(a)*R + 1; }
        ring.geometry.attributes.position.needsUpdate = true;
        acc += dt; while (acc > .05){ acc -= .05; HR.copyWithin(0, 1); HR[NH - 1] = hr; }
        for (let i = 0; i < NH; i++) HP.setY(i, -2.3 + (HR[i] - 66)*.045); HP.needsUpdate = true; } };
    },
    rbc(){
      const g = new THREE.Group();
      // круг кровообращения: правое сердце → лёгкие → левое сердце → аорта → капилляры тела → вены → правое сердце
      const K = [[-.4, 0], [-1.6, 1.4], [-2.2, 3], [0, 3.6], [2.2, 3], [1.6, 1.4], [.4, 0], [1.8, -1], [3.2, -2.4], [2, -3.8], [0, -4.1], [-2, -3.8], [-3.2, -2.4], [-1.8, -1]];
      const curve = new THREE.CatmullRomCurve3(K.map(([x, y]) => new THREE.Vector3(x*1.05, y*.72 + .7, 0)), true, "catmullrom", .5);
      // сегменты по доле пути и времени: лёгкие (≈0,14–0,36), капилляры тела (≈0,55–0,8) ◐
      const vp = curve.getSpacedPoints(400);
      g.add(line(vp, 0x8a2030, .35));
      const flow = cloud(5000, (i, o) => o.splice(0, 7, 0, 0, 0, .8, .12, .16, .8 + Math.random()*.7)); g.add(flow);
      const FP = flow.userData.P, FC = flow.userData.C, FN = flow.userData.n, off = new Float32Array(FN*3); for (let i = 0; i < FN; i++){ off[i*3] = Math.random(); off[i*3 + 1] = gs()*.12; off[i*3 + 2] = gs()*.12; }
      const lungs = glow(0x9fd0ff, 4.5, .25); lungs.position.set(0, 3.2, -.5); g.add(lungs);
      const tissue = glow(0xffb070, 5, .18); tissue.position.set(0, -2.1, -.5); g.add(tissue);
      const heart = glow(0xff4060, 2.6, .5); heart.position.set(0, .7, -.3); g.add(heart);
      // сама клетка — диск с вмятиной
      const cell = new THREE.Group(); g.add(cell);
      const disc = cloud(700, (i, o) => { const a = Math.random()*TAU, r = Math.sqrt(Math.random()), z = (r < .45 ? .25 : .5)*(1 - r*r*.3); o.splice(0, 7, Math.cos(a)*r*.42, Math.sin(a)*r*.42, (Math.random() - .5)*z*.25, 1, .2, .25, 1.6); });
      cell.add(disc); const cg = glow(0xff6070, 1.2, .7); cell.add(cg);
      // время по участкам: путь по лёгочному кругу быстрее — около 5–10 с из минуты ◐
      const SEG = [[0, .4, 8], [.4, 1, 52]];   // доля пути, секунд
      let u = 0, T = 0, plays = false;
      const where = q => q < .12 ? "правое сердце" : q < .38 ? "лёгкие: берёт кислород" : q < .48 ? "левое сердце" : q < .58 ? "аорта" : q < .82 ? "капилляры тела: отдаёт кислород" : "вены — обратно к сердцу";
      return { g, get where(){ return where(u); }, get T(){ return T; }, upd(t, dt, v, b){
        plays = !!b; const speed = 1 + v*9;
        if (plays){ const seg = u < .4 ? SEG[0] : SEG[1], dur = seg[2]/(seg[1] - seg[0]); u = (u + dt*speed/dur) % 1; T += dt*speed; }
        const p = curve.getPointAt(u), tg = curve.getTangentAt(u); cell.position.copy(p).add(new THREE.Vector3(0, 0, .3)); cell.rotation.z = Math.atan2(tg.y, tg.x);
        // в капилляре (участок тела, самая нижняя часть) — клетка вытягивается и складывается
        const squeeze = sm(.6, .66, u)*(1 - sm(.76, .82, u)); cell.scale.set(1 + .9*squeeze, 1 - .55*squeeze, 1);
        const red = (u > .22 && u < .66) ? 1 : .45;   // алая после лёгких, тёмная после тканей
        const dc = disc.userData.C; for (let i = 0; i < disc.userData.n; i++){ dc[i*3] = .55 + .45*red; dc[i*3 + 1] = .08 + .14*red; dc[i*3 + 2] = .12 + .1*red; } disc.geometry.attributes.aC.needsUpdate = true;
        cg.material.color.setHex(red > .9 ? 0xff5060 : 0x9a2840);
        for (let i = 0; i < FN; i++){ const q = (off[i*3] + t*.02*speed*(plays ? 1 : .3)) % 1, pp = curve.getPointAt(q), r = (q > .22 && q < .7) ? 1 : .45;
          FP[i*3] = pp.x + off[i*3 + 1]; FP[i*3 + 1] = pp.y + off[i*3 + 2]; FP[i*3 + 2] = off[i*3 + 1]*.5; FC[i*3] = .5 + .4*r; FC[i*3 + 1] = .06 + .1*r; FC[i*3 + 2] = .1 + .06*r; }
        flow.geometry.attributes.position.needsUpdate = true; flow.geometry.attributes.aC.needsUpdate = true;
        A(heart, .4 + .3*Math.max(0, Math.sin(t*7))); } };
    },
    neuron(){
      const g = new THREE.Group(), L = 10, X0 = -4.6;
      const soma = glow(0xc8a0ff, 1.8, .9); soma.position.set(X0, 0, 0); g.add(soma);
      // дендриты — ветвящиеся линии
      const den = new THREE.Group(); g.add(den);
      const branch = (x, y, a, len, d) => { if (d > 3) return; const x2 = x + Math.cos(a)*len, y2 = y + Math.sin(a)*len; den.add(line([new THREE.Vector3(x, y, 0), new THREE.Vector3(x2, y2, 0)], 0xb090ff, .55));
        branch(x2, y2, a + .5 + Math.random()*.3, len*.65, d + 1); branch(x2, y2, a - .5 - Math.random()*.3, len*.65, d + 1); };
      for (let k = 0; k < 6; k++) branch(X0, 0, Math.PI*.55 + k*.32, 1.1, 0);
      // аксон и миелиновые муфты
      g.add(line([new THREE.Vector3(X0, 0, 0), new THREE.Vector3(X0 + L, 0, 0)], 0xd0b8ff, .8));
      const NODES = 8, nodeX = i => X0 + .6 + i*(L - .6)/NODES;
      const mye = cloud(3000, (i, o) => { const k = i % NODES, x0 = nodeX(k) + .12, x1 = nodeX(k + 1) - .12, x = x0 + Math.random()*(x1 - x0), a = Math.random()*TAU;
        o.splice(0, 7, x, Math.cos(a)*.22, Math.sin(a)*.22, .85, .85, .95, 1.1); }); g.add(mye);
      const term = new THREE.Group(); g.add(term); for (let k = 0; k < 5; k++){ const a = -.6 + k*.3; term.add(line([new THREE.Vector3(X0 + L, 0, 0), new THREE.Vector3(X0 + L + Math.cos(a)*.9, Math.sin(a)*.9, 0)], 0xd0b8ff, .6));
        const s = glow(0xffe08a, .4, .4); s.position.set(X0 + L + Math.cos(a)*.95, Math.sin(a)*.95, 0); term.add(s); }
      // волна: свечение на фронте, натрий (жёлтый) входит, калий (фиолетовый) выходит следом
      const front = glow(0xfff2b0, 1.4, 0); g.add(front);
      const ions = cloud(1800, (i, o) => o.splice(0, 7, 0, 0, 0, ...(i % 2 ? [1, .85, .3] : [.7, .45, 1]), 1.2)); g.add(ions);
      const IP = ions.userData.P, IN = ions.userData.n, io = new Float32Array(IN*3); for (let i = 0; i < IN; i++){ io[i*3] = Math.random(); io[i*3 + 1] = Math.random()*TAU; io[i*3 + 2] = Math.random(); }
      let x = -1, fire = 0, myel = 0, last = 0;
      return { g, get pos(){ return x; }, fire(){ x = 0; fire = 1; }, upd(t, dt, v, b){
        // нейрон длинный: на нешироком экране уменьшаем, чтобы тело клетки не пряталось под панелью
        const hw = 7.46*cam.aspect; g.scale.setScalar(Math.min(1, cam.aspect < 1 ? hw*.92/6.9 : hw*.5/6.9));
        myel += ((b ? 1 : 0) - myel)*Math.min(1, dt*3); A(mye, .1 + .8*myel);
        if (x >= 0 && x <= 1){
          // без миелина — ровно и медленно; с миелином — прыжками от перехвата к перехвату (на экране замедлено)
          if (myel < .5) x += dt*.11; else { const seg = 1/NODES, k = Math.floor(x/seg), inN = x - k*seg; x += inN < seg*.85 ? dt*1.6 : dt*.06; }
          if (x > 1){ x = 2; fire = 0; }
        }
        const fx = X0 + .6 + clamp(x, 0, 1)*(L - .6), on = x >= 0 && x <= 1;
        front.position.set(fx, 0, .1); A(front, on ? .95 : 0); A(soma, .7 + .3*(on && x < .05 ? 1 : 0));
        for (let i = 0; i < IN; i++){ const na = i % 2, d = io[i*3], a = io[i*3 + 1], q = io[i*3 + 2];
          const ix = fx + (na ? -.15 : -.6) + (d - .5)*.5, r = na ? .6 - .4*((t*2 + q) % 1) : .25 + .45*((t*1.6 + q) % 1);
          IP[i*3] = ix; IP[i*3 + 1] = Math.cos(a)*r; IP[i*3 + 2] = Math.sin(a)*r; }
        ions.geometry.attributes.position.needsUpdate = true; A(ions, on ? .9 : 0);
        term.children.forEach(c => { if (c.isSprite) A(c, x > 1.5 && x < 2.5 ? .4 + .6*Math.max(0, Math.sin(t*20)) : .3); });
        if (x === 2){ last += dt; if (last > .8){ last = 0; x = -1; } } } };
    },
    age(){
      const g = new THREE.Group();
      // спираль: Земля вокруг Солнца, Солнце летит вперёд — витков столько, сколько вам лет
      const sun = glow(0xffe6a8, 1.2, 1); g.add(sun);
      let spiral = null, earth = glow(0x7fb4ff, .5, 1); g.add(earth);
      function setYears(Y){
        if (spiral){ g.remove(spiral); spiral.geometry.dispose(); spiral.material.dispose(); }
        const n = Math.max(1, Math.min(120, Y)), pts = [], len = 9;
        for (let k = 0; k <= n*48; k++){ const q = k/(n*48), a = q*n*TAU; pts.push(new THREE.Vector3(-len/2 + q*len, Math.cos(a)*1.1, Math.sin(a)*1.1)); }
        spiral = line(pts, 0x7fb4ff, .55); g.add(spiral); g.userData.n = n;
      }
      setYears(30);
      return { g, setYears, upd(t, dt){ const n = g.userData.n || 30, a = t*1.2; sun.position.set(4.5, 0, 0); earth.position.set(4.5, Math.cos(a)*1.1, Math.sin(a)*1.1); } };
    }
  };

  /* ---------- интерфейс ---------- */
  const list = $("labList"), card = $("labCard"), toy = $("labToy");
  function items(){
    list.innerHTML = LAB_X.map((o, i) => `<button class="at-c" data-i="${i}" data-hover><span class="mono">${String(i + 1).padStart(2, "0")}</span><b>${esc(o.nm)}</b></button>`).join("");
    list.querySelectorAll("[data-i]").forEach(b => b.onclick = () => pick(+b.dataset.i));
  }
  function page(){
    const o = LAB_X[xI];
    card.innerHTML = `<div class="tm-bar"><span class="mono eyebrow tm-cat">${esc(EN ? "Experiments · the body as a universe" : "Опыты · тело как вселенная")} · ${xI + 1}/${LAB_X.length}</span></div>
      <h3>${esc(o.nm)}</h3><p class="tm-ago2">${esc(o.sub)}</p><p class="tm-lead">${esc(o.lead)}</p>
      ${o.id === "age" ? ageForm() : ""}<div id="labOut"></div>
      <h4>${esc(EN ? "Science" : "Наука")}</h4><ul class="list at-sci">${o.sci.map(x => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
      <h4>${esc(EN ? "Traditions" : "Традиции")}</h4><p class="tm-pr">${esc(o.tr)}</p>
      <h4>${esc(EN ? "Practice" : "Практика")}</h4><p class="tm-pr">${esc(o.pr)}</p>
      <div class="tm-gos"><button class="btn tm-go lab-lv" data-hover>${esc((EN ? "The «" : "Слой «") + o.lv + (EN ? "» layer →" : "» →"))}</button><button class="btn tm-go lab-next" data-hover>${esc(EN ? "Next experiment →" : "Следующий опыт →")}</button></div>`;
    $("labScroll").scrollTop = 0;
    card.querySelector(".lab-next").onclick = () => pick((xI + 1) % LAB_X.length);
    card.querySelector(".lab-lv").onclick = () => { const L = HLV.findIndex(v => v.name === o.lv); navMark(); RT.go({ t:"j", id:"human", d: Math.max(0, L) }); };
    if (o.id === "age") ageWire();
  }
  /* ---------- «Ваш возраст во Вселенной» ---------- */
  let birth = null;
  function ageForm(){
    const cy = new Date().getFullYear();
    return `<div class="fl-born lab-born" style="display:flex"><label class="fl-bl"><span class="mono">${esc(EN ? "Date of birth" : "Дата рождения")}</span><input id="labBD" type="date" min="1900-01-01" max="${cy}-12-31" autocomplete="off"></label>
      <button class="btn" id="labBGo" data-hover>${esc(EN ? "Count" : "Посчитать")}</button><span class="mono fl-bmsg" id="labBMsg" aria-live="polite"></span></div>`;
  }
  function ageWire(){
    const sv = jrLoad().born; if (sv && sv.y && !birth) $("labBD").value = `${sv.y}-${String(sv.m || 7).padStart(2, "0")}-${sv.m ? "15" : "01"}`;
    else if (birth) $("labBD").value = new Date(birth).toISOString().slice(0, 10);
    const go = () => { const v = $("labBD").value, d = v ? new Date(v + "T12:00:00") : null;
      if (!d || isNaN(d) || d > new Date() || d.getFullYear() < 1900){ $("labBMsg").textContent = EN ? "Enter a date from 1900 to today" : "Введите дату с 1900 года по сегодня"; birth = null; return; }
      $("labBMsg").textContent = ""; birth = d.getTime(); if (cur && cur.setYears) cur.setYears(Math.round((Date.now() - birth)/(FLY_YR*1000))); ageTick(); };
    $("labBGo").onclick = go; $("labBD").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); go(); } });
    if ($("labBD").value) go();
  }
  const nfr = (x, d) => x.toLocaleString(EN ? "en-US" : "ru-RU", { maximumFractionDigits: d || 0 });
  function ageTick(){
    const out = $("labOut"); if (!out) return;
    if (!birth){ out.innerHTML = ""; return; }
    const s = (Date.now() - birth)/1000, y = s/FLY_YR, f = FLY.fmt;
    const rows = [
      [EN ? "Trips around the Sun" : "Оборотов вокруг Солнца", nfr(y, 3)],
      [EN ? "Flown with the Earth around the Sun" : "Пролетели с Землёй вокруг Солнца", f.big(s*29.78) + (EN ? " km" : " км")],
      [EN ? "Flown with the Sun around the Galaxy" : "Пролетели с Солнцем вокруг Галактики", f.big(s*230) + (EN ? " km" : " км")],
      [EN ? "Share of a galactic year" : "Доля галактического года", "1/" + nfr(230e6/y)],
      [EN ? "Turns of the Earth (days)" : "Оборотов Земли (дней)", nfr(s/86400)],
      [EN ? "Orbits of the Moon" : "Оборотов Луны вокруг Земли", nfr(s/86400/27.32)],
      [EN ? "Heartbeats ◐" : "Ударов сердца ◐", f.big(s/60*72)],
      [EN ? "Breaths ◐" : "Вдохов ◐", f.big(s/60*15)]
    ];
    const S = FLY_BORN.reduce((a, b) => Math.abs(b.ly - y) < Math.abs(a.ly - y) ? b : a, FLY_BORN[0]);
    out.innerHTML = `<div class="at-facts lab-age">${rows.map(([a, b]) => `<div><span class="mono">${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div>
      <p class="tm-pr">${esc((EN ? "The light that left the Earth when you were born is now " : "Свет, вышедший с Земли в момент вашего рождения, сейчас в ") + nfr(y, 2) + (EN ? " light-years away — near " : " световых годах — около звезды ") + S.nm + ".")}
        <button class="tm-link lab-star" data-hover>${esc(EN ? "The star of your birth →" : "Звезда вашего рождения →")}</button></p>`;
    out.querySelector(".lab-star").onclick = () => { navMark(); RT.go({ t:"sky", d:"born" }); };
  }
  /* ---------- игрушки ---------- */
  function toyUI(){
    const o = LAB_X[xI]; let h = "";
    if (o.id === "body") h = `<div class="at-tr"><span class="mono at-tl">${esc(EN ? "Take apart" : "Разобрать")}</span><input type="range" id="labR" min="0" max="1000" value="0"><button class="btn at-tb" id="labB" aria-pressed="false" data-hover>${esc(EN ? "Where these atoms came from" : "Откуда эти атомы")}</button></div><p class="at-hint" id="labHint"></p>`;
    else if (o.id === "breath") h = `<div class="at-tr"><span class="mono at-tl">${esc(EN ? "Breathing rate" : "Темп дыхания")}</span><input type="range" id="labR" min="0" max="1000" value="800"><button class="tm-link" id="labSix" data-hover>${esc(EN ? "6 per minute" : "6 в минуту")}</button></div><p class="at-hint" id="labHint"></p>`;
    else if (o.id === "rbc") h = `<div class="at-tr"><button class="btn at-tb" id="labB" aria-pressed="false" data-hover>${esc(EN ? "Swim ▶" : "Плыть ▶")}</button><span class="mono at-tl">${esc(EN ? "Speed" : "Скорость")}</span><input type="range" id="labR" min="0" max="1000" value="0"></div><p class="at-hint" id="labHint"></p>`;
    else if (o.id === "neuron") h = `<div class="at-tr"><button class="btn" id="labFire" data-hover>${esc(EN ? "Fire ⚡" : "Разряд ⚡")}</button><button class="btn at-tb" id="labB" aria-pressed="false" data-hover>${esc(EN ? "Myelin" : "Миелин")}</button></div><p class="at-hint" id="labHint"></p>`;
    else h = `<p class="at-hint" id="labHint"></p>`;
    toy.innerHTML = h;
    const r = $("labR"); toyT = toyV = r ? +r.value/1000 : 0; toyB = 0;
    if (r) r.oninput = () => { toyT = +r.value/1000; };
    const b = $("labB"); if (b) b.onclick = () => { toyB = toyB ? 0 : 1; b.setAttribute("aria-pressed", String(!!toyB)); if (o.id === "rbc") b.textContent = toyB ? (EN ? "Pause ❚❚" : "Пауза ❚❚") : (EN ? "Swim ▶" : "Плыть ▶"); };
    const six = $("labSix"); if (six) six.onclick = () => { toyT = .2; r.value = 200; };
    const fi = $("labFire"); if (fi) fi.onclick = () => { if (cur && cur.fire) cur.fire(); };
  }
  function hint(){
    const o = LAB_X[xI], hn = $("labHint"); if (!hn || !cur) return;
    if (o.id === "body") hn.innerHTML = toyB ? ORIG.map(([c, n]) => `<span class="lab-chip"><i style="background:#${new THREE.Color(c).getHexString()}"></i>${esc(n)}</span>`).join("")
      : EL.map(e => `<span class="lab-chip"><i style="background:#${new THREE.Color(e[3]).getHexString()}"></i>${esc(e[0] + " " + e[1] + " " + nfr(e[2], 1) + " %")}</span>`).join("");
    else if (o.id === "breath"){ const r = cur.rate, ins = cur.br;
      hn.textContent = (EN ? (ins > .5 ? "Breathe in… " : "Breathe out… ") : (ins > .5 ? "Вдох… " : "Выдох… ")) + nfr(r, 1) + (EN ? " breaths a minute · pulse ≈" : " вдохов в минуту · пульс ≈") + Math.round(cur.hr) + (EN ? " · wave ±" : " · волна ±") + Math.round(cur.amp) + (EN ? " beats — a model ◐" : " уд. — модель ◐"); }
    else if (o.id === "rbc") hn.textContent = (EN ? "Now: " : "Сейчас: ") + cur.where + (EN ? " · on the way " : " · в пути ") + nfr(cur.T, 0) + (EN ? " s · new red cells born meanwhile ≈" : " с · за это время родилось ≈") + FLY.fmt.big(cur.T*2.4e6) + (EN ? "" : " новых эритроцитов");
    else if (o.id === "neuron") hn.textContent = toyB ? (EN ? "With myelin the wave jumps between the nodes of Ranvier: up to 100 m/s ● (slowed on screen)" : "С миелином волна прыгает между перехватами Ранвье: до 100 м/с ● (на экране замедлено)") : (EN ? "Without myelin: about 1 m/s ● — a metre of nerve per second (slowed on screen)" : "Без миелина — около 1 м/с ●: метр нерва за секунду (на экране замедлено)");
    else if (o.id === "age") hn.textContent = birth ? (EN ? "Each turn of the spiral is a year: the Earth goes round the Sun while the Sun flies on" : "Каждый виток спирали — год: Земля облетает Солнце, а Солнце летит дальше") : (EN ? "Enter your date of birth on the left" : "Введите дату рождения слева");
  }
  function pick(i){
    xI = i; list.querySelectorAll("[data-i]").forEach(b => b.classList.toggle("on", +b.dataset.i === xI));
    page(); toyUI();
    if (built){ if (cur){ world.remove(cur.g); cur.g.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
      cur = SCENE[LAB_X[xI].id](); world.add(cur.g); if (LAB_X[xI].id === "age" && birth) cur.setYears(Math.round((Date.now() - birth)/(FLY_YR*1000))); }
    try { if (cur) { cur.upd(performance.now()/1000, 0, toyV, toyB); hint(); } } catch(e){}
    jrMark("lab", LAB_X[xI].id, LAB_X[xI].nm);
  }
  /* ---------- сцена ---------- */
  function build(){
    built = true;
    rend = new THREE.WebGLRenderer({ canvas: cvs, antialias: false, alpha: false, powerPreference: "high-performance" }); rend.setClearColor(0x05040a, 1);
    scn = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1, .05, 400); FL = KADR.chapter(rend, scn, cam, {}, v => { pxB = v; PX.value = v*cam.zoom; }); world = new THREE.Group(); world.position.z = -13; scn.add(world);
    sky = cloud(1600, (i, o) => { const v = dir(), r = 90; o.splice(0, 7, v[0]*r, v[1]*r, v[2]*r, .8, .75, 1, .5 + Math.pow(Math.random(), 6)*2); }); scn.add(sky);
    cvs.addEventListener("webglcontextlost", e => { e.preventDefault(); }, false);
  }
  function teardown(){
    if (!built) return;
    scn.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    FL.free(); FL = null; rend.dispose(); rend.forceContextLoss(); rend = scn = cam = world = sky = cur = null; built = false;
    const nc = cvs.cloneNode(false); cvs.replaceWith(nc); cvs = nc;
  }
  // сдвиг кадра от панели; в режиме «без текста» (v208) предмет встаёт по центру
  let bkL = 0, pxB = 1; function vo(){ const w = cvs.clientWidth || innerWidth, h = cvs.clientHeight || innerHeight, port = w < 760, bk = 1 - BARE.k; bkL = SHEET.on ? SHEET.key : BARE.k; cam.setViewOffset(w, h, port ? 0 : -w*.16*bk, port ? SHEET.f(h, toy) : 0, w, h); cam.zoom = port ? SHEET.z(h, toy, LAB_X[xI].id === "body" ? .37 : .30) : 1; PX.value = pxB*cam.zoom; cam.updateProjectionMatrix(); }
  function size(){ const w = cvs.clientWidth || innerWidth, h = cvs.clientHeight || innerHeight; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rend.setSize(w, h, false); FL.size(w, h);
    cam.aspect = w/h; const port = w < 760; vo(); world.scale.setScalar(port ? .78 : 1); }
  let hT = 0, aT = 0;
  function frame(now){
    raf = open ? requestAnimationFrame(frame) : 0; if (menuOpen){ last = performance.now(); return; } if (!open) return;
    const dt = Math.min(.1, (now - last)/1000 || 0), t = now/1000; last = now;
    toyV += (toyT - toyV)*Math.min(1, dt*(LAB_X[xI].id === "breath" ? 1.2 : 4));
    world.rotation.y = LAB_X[xI].id === "age" ? .5 + Math.sin(t*.1)*.15 : Math.sin(t*.15)*.12;
    world.rotation.x = LAB_X[xI].id === "age" ? .35 : 0;
    if (cur) cur.upd(t, dt, toyV, toyB);
    hT += dt; if (hT > .2){ hT = 0; hint(); }
    aT += dt; if (aT > 1 && LAB_X[xI].id === "age"){ aT = 0; ageTick(); }
    if (bkL !== (SHEET.on ? SHEET.key : BARE.k)) vo();
    FL.render();
  }
  function openL(i){
    if (!built) build();
    if (!list.children.length) items();
    open = labOn = true; size();
    pick(i != null && i >= 0 ? i : xI);
    if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function close(){ if (!open) return; open = labOn = false; box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); setTimeout(() => { if (!open) teardown(); }, 900); }
  addEventListener("resize", () => { if (open) size(); });
  addEventListener("keydown", e => { if (open && !menuOpen && e.key === "Escape"){ e.stopPropagation(); if (!chBack("lab")) closeLab(); } }, true);
  return { open: openL, close, get on(){ return open; }, get id(){ return LAB_X[xI].id; }, idx: id => LAB_X.findIndex(o => o.id === id) };
})();
const chLab = $("chLab");
function openLab(id){ chFrom("lab"); closeChapters(); toggleMenu(false); surface(); chLab.classList.add("open"); chLab.setAttribute("aria-hidden", "false");
  LAB.open(typeof id === "string" ? LAB.idx(id) : id); $("labClose").focus({ preventScroll:true }); }
function closeLab(){ LAB.close(); }
$("labClose").onclick = () => { if (!chBack("lab")) closeLab(); };
