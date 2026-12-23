/* ---------- Древо жизни (итерация 8) ----------
   v208: настоящее дерево — крона-чаша. LUCA у корней, время идёт вверх и наружу (нелинейная шкала по эрам,
   кайнозой — логарифмически), внешний край кроны — сегодня. Ветви — объёмные, с корой и бегущим внутри светом. Пять массовых вымираний — концентрические срезы.
   Своя глава #chTree со своим WebGL-рендерером: рисуется только пока глава открыта.
   Узлы: [id, родитель, имя, начало (млн лет назад), конец (0 — живут сейчас), группа]. Даты — оценки
   молекулярных часов и окаменелостей; спорные помечаются в карточках (8б). */
const TREE_ROWS = [
  ["luca", null, "LUCA — общий предок", 4200, 0, "root"],
  ["bac", "luca", "Бактерии", 4000, 0, "bac"],
  ["cyano", "bac", "Цианобактерии", 3000, 0, "bac"],
  ["firm", "bac", "Фирмикуты", 3000, 0, "bac"],
  ["proteo", "bac", "Протеобактерии", 2700, 0, "bac"],
  ["actino", "bac", "Актинобактерии", 2700, 0, "bac"],
  ["arc", "luca", "Археи", 4000, 0, "arc"],
  ["meth", "arc", "Метаногены", 3500, 0, "arc"],
  ["halo", "arc", "Галоархеи", 2500, 0, "arc"],
  ["asg", "arc", "Асгардархеи", 2700, 0, "arc"],
  ["euk", "asg", "Эукариоты", 1800, 0, "pro"],
  ["amoe", "euk", "Амёбозои", 1500, 0, "pro"],
  ["sar", "euk", "SAR-группа", 1500, 0, "pro"],
  ["cil", "sar", "Инфузории", 1100, 0, "pro"],
  ["foram", "sar", "Фораминиферы", 600, 0, "pro"],
  ["diat", "sar", "Диатомовые водоросли", 240, 0, "pro"],
  ["apl", "euk", "Архепластиды", 1500, 0, "pla"],
  ["red", "apl", "Красные водоросли", 1200, 0, "pla"],
  ["green", "apl", "Зелёные водоросли", 1000, 0, "pla"],
  ["land", "green", "Наземные растения", 470, 0, "pla"],
  ["moss", "land", "Мхи и печёночники", 450, 0, "pla"],
  ["vasc", "land", "Сосудистые растения", 430, 0, "pla"],
  ["lyco", "vasc", "Плауны", 410, 0, "pla"],
  ["fern", "vasc", "Папоротники и хвощи", 390, 0, "pla"],
  ["seed", "vasc", "Семенные растения", 365, 0, "pla"],
  ["gymn", "seed", "Голосеменные", 320, 0, "pla"],
  ["angio", "seed", "Цветковые", 140, 0, "pla"],
  ["monoc", "angio", "Однодольные", 120, 0, "pla"],
  ["grass", "monoc", "Злаки", 70, 0, "pla"],
  ["eudi", "angio", "Двудольные", 125, 0, "pla"],
  ["opis", "euk", "Заднежгутиковые", 1300, 0, "pro"],
  ["fungi", "opis", "Грибы", 1000, 0, "fun"],
  ["chytr", "fungi", "Хитридиевые", 800, 0, "fun"],
  ["glom", "fungi", "Гломеромицеты", 500, 0, "fun"],
  ["asco", "fungi", "Аскомицеты", 500, 0, "fun"],
  ["basid", "fungi", "Базидиомицеты", 500, 0, "fun"],
  ["choano", "opis", "Хоанофлагелляты", 900, 0, "pro"],
  ["ani", "opis", "Животные", 800, 0, "ani"],
  ["spong", "ani", "Губки", 750, 0, "ani"],
  ["cten", "ani", "Гребневики", 750, 0, "ani"],
  ["edia", "ani", "Эдиакарская биота", 580, 539, "ani"],
  ["cnid", "ani", "Стрекающие", 650, 0, "ani"],
  ["bil", "ani", "Двусторонне-симметричные", 600, 0, "ani"],
  ["prot", "bil", "Первичноротые", 580, 0, "ani"],
  ["ecdy", "prot", "Линяющие", 560, 0, "ani"],
  ["nema", "ecdy", "Нематоды", 550, 0, "ani"],
  ["arth", "ecdy", "Членистоногие", 540, 0, "ani"],
  ["trilo", "arth", "Трилобиты", 521, 252, "ani"],
  ["chel", "arth", "Хелицеровые", 510, 0, "ani"],
  ["crust", "arth", "Ракообразные", 510, 0, "ani"],
  ["insect", "crust", "Насекомые", 440, 0, "ani"],
  ["beetle", "insect", "Жуки", 300, 0, "ani"],
  ["hymen", "insect", "Пчёлы, осы, муравьи", 280, 0, "ani"],
  ["lepid", "insect", "Бабочки", 210, 0, "ani"],
  ["loph", "prot", "Спиральные", 560, 0, "ani"],
  ["annel", "loph", "Кольчатые черви", 530, 0, "ani"],
  ["moll", "loph", "Моллюски", 540, 0, "ani"],
  ["ceph", "moll", "Головоногие", 500, 0, "ani"],
  ["ammon", "ceph", "Аммониты", 400, 66, "ani"],
  ["deut", "bil", "Вторичноротые", 580, 0, "ver"],
  ["echin", "deut", "Иглокожие", 530, 0, "ani"],
  ["chord", "deut", "Хордовые", 540, 0, "ver"],
  ["lanc", "chord", "Ланцетники", 520, 0, "ver"],
  ["tuni", "chord", "Оболочники", 520, 0, "ver"],
  ["vert", "chord", "Позвоночные", 520, 0, "ver"],
  ["agna", "vert", "Миноги и миксины", 500, 0, "ver"],
  ["gnath", "vert", "Челюстноротые", 450, 0, "ver"],
  ["placo", "gnath", "Панцирные рыбы", 430, 359, "ver"],
  ["chond", "gnath", "Хрящевые рыбы", 420, 0, "ver"],
  ["oste", "gnath", "Костные рыбы", 425, 0, "ver"],
  ["actin", "oste", "Лучепёрые рыбы", 420, 0, "ver"],
  ["sarc", "oste", "Лопастепёрые", 415, 0, "ver"],
  ["coel", "sarc", "Целаканты", 410, 0, "ver"],
  ["lung", "sarc", "Двоякодышащие", 400, 0, "ver"],
  ["tetra", "sarc", "Четвероногие", 380, 0, "ver"],
  ["amph", "tetra", "Земноводные", 350, 0, "ver"],
  ["amn", "tetra", "Амниоты", 315, 0, "ver"],
  ["saur", "amn", "Завропсиды", 312, 0, "ver"],
  ["turt", "saur", "Черепахи", 250, 0, "ver"],
  ["squam", "saur", "Ящерицы и змеи", 240, 0, "ver"],
  ["snake", "squam", "Змеи", 150, 0, "ver"],
  ["archo", "saur", "Архозавры", 250, 0, "ver"],
  ["croc", "archo", "Крокодилы", 235, 0, "ver"],
  ["ptero", "archo", "Птерозавры", 228, 66, "ver"],
  ["dino", "archo", "Динозавры", 233, 0, "ver"],
  ["ornith", "dino", "Птицетазовые", 205, 66, "ver"],
  ["sauro", "dino", "Завроподы", 215, 66, "ver"],
  ["thero", "dino", "Тероподы", 231, 0, "ver"],
  ["tyran", "thero", "Тираннозавриды", 170, 66, "ver"],
  ["birds", "thero", "Птицы", 150, 0, "ver"],
  ["syn", "amn", "Синапсиды", 312, 0, "ver"],
  ["pelyc", "syn", "Пеликозавры", 305, 255, "ver"],
  ["mam", "syn", "Млекопитающие", 210, 0, "ver"],
  ["monot", "mam", "Однопроходные", 180, 0, "ver"],
  ["mars", "mam", "Сумчатые", 160, 0, "ver"],
  ["plac", "mam", "Плацентарные", 100, 0, "ver"],
  ["afro", "plac", "Слоны и ламантины", 95, 0, "ver"],
  ["mammo", "afro", "Мамонты", 5, .004, "ver"],
  ["rod", "plac", "Грызуны и зайцеобразные", 85, 0, "ver"],
  ["bat", "plac", "Рукокрылые", 60, 0, "ver"],
  ["carn", "plac", "Хищные", 60, 0, "ver"],
  ["ungul", "plac", "Копытные", 65, 0, "ver"],
  ["whale", "ungul", "Китообразные", 50, 0, "ver"],
  ["prim", "plac", "Приматы", 66, 0, "ver"],
  ["lemur", "prim", "Лемуры и лори", 60, 0, "ver"],
  ["nwm", "prim", "Широконосые обезьяны", 40, 0, "ver"],
  ["cat", "prim", "Узконосые обезьяны", 40, 0, "ver"],
  ["owm", "cat", "Мартышковые", 25, 0, "ver"],
  ["hom", "cat", "Человекообразные", 25, 0, "ver"],
  ["gibbon", "hom", "Гиббоны", 18, 0, "ver"],
  ["orang", "hom", "Орангутаны", 14, 0, "ver"],
  ["goril", "hom", "Гориллы", 9, 0, "ver"],
  ["pan", "hom", "Шимпанзе и бонобо", 7, 0, "ver"],
  ["hominin", "hom", "Гоминины", 7, 0, "ver"],
  ["austr", "hominin", "Австралопитеки", 4.2, 1.9, "ver"],
  ["homo", "hominin", "Род Homo", 2.8, 0, "ver"],
  ["erect", "homo", "Человек прямоходящий", 2.0, .11, "ver"],
  ["neand", "homo", "Неандертальцы", .43, .04, "ver"],
  ["deni", "homo", "Денисовцы", .4, .03, "ver"],
  ["sap", "homo", "Человек разумный", .3, 0, "ver"]
];
// наша линия — от LUCA к человеку
const TREE_ERAS = [{ t:2500, nm:"протерозой · 2,5 млрд" }, { t:541, nm:"палеозой · 541 млн" }, { t:252, nm:"мезозой · 252 млн" }, { t:66, nm:"кайнозой · 66 млн" }];
const TREE_EXT = [{ t:445, nm:"† ордовикское вымирание", ext:true }, { t:372, nm:"† девонское", ext:true }, { t:252, nm:"† пермское", ext:true }, { t:201, nm:"† триасовое", ext:true }, { t:66, nm:"† мел-палеогеновое", ext:true }];
const TREE_PATH = ["luca","arc","asg","euk","opis","ani","bil","deut","chord","vert","gnath","oste","sarc","tetra","amn","syn","mam","plac","prim","cat","hom","hominin","homo","sap"];
const TREE_GRP = { root:["Общий предок","255,226,160"], bac:["Бактерии","92,214,190"], arc:["Археи","176,146,255"], pro:["Протисты","120,200,240"],
  pla:["Растения","130,222,120"], fun:["Грибы","236,172,112"], ani:["Беспозвоночные","255,150,200"], ver:["Позвоночные","255,206,130"] };

const CHT = (() => {
  // ---- данные: дерево, веса, раскладка ----
  const NODES = TREE_ROWS.map(([id, p, nm, t0, t1, g]) => ({ id, p, nm, t0, t1, g, ch: [] }));
  const BY = {}; NODES.forEach(n => BY[n.id] = n);
  NODES.forEach(n => { if (n.p) BY[n.p].ch.push(n); });
  const PATH = new Set(TREE_PATH);
  // нелинейная шкала: архей → протерозой → палеозой → мезозой участками линейно, кайнозой — логарифмически
  const RAD = t => t >= 2500 ? .04 + (4200 - t)/1700*.16
                : t >= 541 ? .2 + (2500 - t)/1959*.2
                : t >= 252 ? .4 + (541 - t)/289*.2
                : t >= 66 ? .6 + (252 - t)/186*.18
                : .78 + .22*(1 - Math.log(1 + t)/Math.log(67));
  // угловые доли: каждый лист получает вес (бактериям и археям — больше, чтобы детальность наших ветвей
  // не выдавала себя за важность), узел — среднее по детям
  const LW = { bac:3.2, arc:3.2, pro:1.8, pla:1.4, fun:1.6, ani:1.1, ver:1, root:1 };
  const root = BY.luca;
  (function weigh(n){ n.w = n.ch.length ? n.ch.reduce((s, c) => s + weigh(c), 0) : LW[n.g]; return n.w; })(root);
  (function place(n, a0, a1){ n.a0 = a0; n.a1 = a1; let a = a0;
    for (const c of n.ch){ const span = (a1 - a0)*c.w/n.w; place(c, a, a + span); a += span; }
    n.a = n.ch.length ? (n.ch[0].a + n.ch[n.ch.length - 1].a)/2 : (a0 + a1)/2;
    n.r = RAD(n.t0); n.re = n.ch.length ? null : RAD(n.t1); })(root, 0, Math.PI*2);
  root.r = 0;
  const RS = 6;                                            // радиус древа в единицах сцены
  // точка кроны: угол и доля времени → место в пространстве (z — вверх). Внизу ствол собран, к сегодняшнему дню раскрыт
  const HZ = r => 6.4*Math.pow(Math.max(0, r), .62) - 3.0, RX = r => RS*(.10*r + .90*Math.pow(r, 1.75));
  // up — подъём ветви над чашей (у каждой свой, родственные — рядом): крона получается объёмной
  const P = (a, r, up) => { const q = RX(r); return [Math.cos(a)*q, Math.sin(a)*q, HZ(r) + (up || 0)*smooth(.30, 1, r)]; };

  // ---- сцена ----
  const cvs = $("treeCv"), lab = $("treeLab"), lc = lab.getContext("2d");
  let rend = null, scn, cam, grp, ptsN, ptsL, wood, FT = null, FL = null, BG = null, built = false;
  const PX = { value: 1 };                                 // плотность пикселей буфера кадра (её ведёт KADR)
  let open = false, raf = 0, last = 0, W3 = 0, H3 = 0, DPR3 = 1;
  let rotY = 0, tilt = .34, dist = 20, distT = 18, tgt = new THREE.Vector3(0, .45, 0), tgtT = new THREE.Vector3(0, .45, 0), auto = true, sel = root, hov = null;
  const tmp = new THREE.Vector3();
  const rings = [], foc = new Float32Array(NODES.length*2);
  function build(){
    rend = new THREE.WebGLRenderer({ canvas: cvs, antialias: false, alpha: false, powerPreference: "high-performance" });
    rend.setClearColor(0x04050b, 1);
    scn = new THREE.Scene(); cam = new THREE.PerspectiveCamera(42, 1, .05, 200); BG = KIT.sky(scn, PX, 0xd9a45a);
    grp = new THREE.Group(); grp.rotation.x = -Math.PI/2; scn.add(grp);
    NODES.forEach((n, i) => { n.i = i; let c = 0; (function f(q){ if (!q.ch.length) c++; q.ch.forEach(f); })(n); n.lv = c; });
    NODES.forEach(n => { const v = Math.sin(n.i*91.7 + 1.3)*9631.7, h = (v - Math.floor(v))*2 - 1, p = n.p ? BY[n.p] : null; n.up = n === root ? 0 : clamp((p.up || 0)*.72 + h*(1.05 - .35*n.r) + .25, -1.1, 2.1); n.pos = new THREE.Vector3(...P(n.a, n.r, n.up)); });
    // ветви: от родителя к ребёнку — плавная дуга, толщина падает с числом потомков; лист тянется до сегодня или до вымирания
    const wd = n => .010 + .165*Math.pow(n.lv/root.lv, .55), hs = i => { const v = Math.sin(i*127.1 + 3.7)*43758.5453; return v - Math.floor(v); };
    const pos = [], nor = [], aA = [], aB = [], aC = [], aD = [], idx = [];
    const tube = (pt, rad, m, ni, col, path, L0, end) => {                        // pt(t), rad(t) — t 0…1; L0 — путь света от корня
      let u = null, L = L0, pp = null; const S = path ? 12 : rad(0) > .03 ? 10 : 6, base = pos.length/3;
      for (let k = 0; k <= m; k++){ const t = k/m, p = pt(t), q = pt(Math.min(1, t + .01)), o = pt(Math.max(0, t - .01)); let d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; const l = Math.hypot(...d) || 1; d = d.map(v => v/l);
        if (!u){ const h = Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0]; u = [d[1]*h[2] - d[2]*h[1], d[2]*h[0] - d[0]*h[2], d[0]*h[1] - d[1]*h[0]]; }
        const dt = u[0]*d[0] + u[1]*d[1] + u[2]*d[2]; u = u.map((v, i) => v - d[i]*dt); const ul = Math.hypot(...u) || 1; u = u.map(v => v/ul); const v = [d[1]*u[2] - d[2]*u[1], d[2]*u[0] - d[0]*u[2], d[0]*u[1] - d[1]*u[0]], r = rad(t);
        if (pp) L += Math.hypot(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]); pp = p;
        for (let s = 0; s <= S; s++){ const a = s/S*TAU, ca = Math.cos(a), sa = Math.sin(a), n = [u[0]*ca + v[0]*sa, u[1]*ca + v[1]*sa, u[2]*ca + v[2]*sa]; pos.push(p[0] + n[0]*r, p[1] + n[1]*r, p[2] + n[2]*r); nor.push(...n); aA.push(L, s/S, ni, path ? 1 : 0); aB.push(r, end ? t : 0); aC.push(...col); aD.push(rad(0)); }
        if (k < m) for (let s = 0; s < S; s++){ const a = base + k*(S + 1) + s, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
      return L; };
    const G3 = g => TREE_GRP[g][1].split(",").map(v => +v/255), LEN = {}; LEN.luca = 0;
    // корни под общим предком
    for (let k = 0; k < 9; k++){ const a = k/9*TAU + hs(k)*.5, l = 1.1 + hs(k + 9)*1.1, [bx, by, bz] = P(0, 0); tube(t => { const q = l*Math.pow(t, 1.15); return [bx + Math.cos(a + t*.5*(hs(k + 20) - .5))*q, by + Math.sin(a + t*.5*(hs(k + 20) - .5))*q, bz + .05 - .55*Math.pow(t, .8) - .12*Math.sin(t*7 + k)*t]; }, t => .13*Math.pow(1 - t, 1.3) + .004, 22, 0, [.80, .62, .40], false, 0, false); }
    NODES.forEach(n => { const p = n.p ? BY[n.p] : null, w = wd(n);
      if (p){ const on = PATH.has(n.id) && PATH.has(p.id), da = n.a - p.a, w0 = Math.min(wd(p)*.92, w*1.5 + .012), sd = hs(n.i)*20, dr = n.r - p.r, c0 = on ? [1, .80, .46] : G3(n.g);
        const pt = t => { const e = p === root ? 1 : 1 - Math.pow(1 - t, 2.6), wob = Math.sin(t*Math.PI)*.012, a = p.a*(p === root ? 0 : 1) + (p === root ? n.a : da*e), r = p.r + dr*t; const q = P(a + wob*Math.sin(sd + t*5)*2.2, r, p.up + (n.up - p.up)*t); q[2] += wob*2.4*Math.cos(sd + t*4) + (p === root ? 0 : -.10*Math.sin(t*Math.PI)*Math.min(1, Math.abs(da))); return q; };
        LEN[n.id] = tube(pt, t => w0 + (w - w0)*Math.pow(t, .7), Math.max(10, Math.min(46, Math.round(12 + Math.abs(da)*p.r*40 + dr*70))), n.i, c0, on, LEN[p.id] || 0, false); }
      if (!n.ch.length){ const on = n.id === "sap", sd = hs(n.i + 50)*20; tube(t => P(n.a + .012*Math.sin(sd + t*9)*t, n.r + (n.re - n.r)*t, n.up + .22*Math.sin(t*1.57)*(n.t1 > 0 ? -.6 : 1)), t => w*(1 - .75*t) + .003, Math.max(8, Math.round((n.re - n.r)*60)), n.i, on ? [1, .80, .46] : G3(n.g), on, LEN[n.id] || 0, n.t1 > 0); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aA", new THREE.Float32BufferAttribute(aA, 4)); g.setAttribute("aB", new THREE.Float32BufferAttribute(aB, 2)); g.setAttribute("aC", new THREE.Float32BufferAttribute(aC, 3)); g.setAttribute("aD", new THREE.Float32BufferAttribute(aD, 1)); g.setIndex(idx);
    FT = new THREE.DataTexture(new Float32Array(NODES.length*4), NODES.length, 1, THREE.RGBAFormat, THREE.FloatType); FT.minFilter = FT.magFilter = THREE.NearestFilter; FT.needsUpdate = true;   // r — «в луче внимания», g — выбран
    wood = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms:{ uT:{ value:0 }, uF:{ value:FT }, uN:{ value:NODES.length } },
      vertexShader:`attribute vec4 aA; attribute vec2 aB; attribute vec3 aC; attribute float aD; uniform sampler2D uF; uniform float uN; varying vec4 vA; varying vec2 vB; varying vec3 vC, vN, vP, vO; varying vec2 vF; varying float vD;
        void main(){ vA = aA; vD = aD; vB = aB; vC = aC; vO = position; vF = texture2D(uF, vec2((aA.z + 0.5)/uN, 0.5)).rg; vN = normalMatrix*normal; vec4 p = modelViewMatrix*vec4(position + normal*vF.y*0.012, 1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }`,
      fragmentShader:`uniform float uT; varying vec4 vA; varying vec2 vB; varying vec3 vC, vN, vP, vO; varying vec2 vF; varying float vD;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
        // борозды коры: шум на цилиндре, вытянутый вдоль ветви; размер борозд — в долях её толщины, поэтому вблизи кора подробна и у тонких
        float ridge(float a, float l, float s){ vec2 q = vec2(cos(a), sin(a))*2.1; float w = n2(q*1.3 + l*0.5 + s)*1.4; return abs(n2(vec2(q.x*1.6 + w, l + q.y*1.6 + s)) - 0.5)*2.0; }
        void main(){ vec3 n = normalize(vN), v = normalize(-vP), L = normalize(vec3(-0.45, 0.80, 0.42)); float lit = mix(0.16, 1.0, vF.x), l = vA.x*0.16/max(vD, 0.012), px = clamp(vB.x*900.0/max(-vP.z, 0.5)*0.16 - 0.25, 0.0, 1.0);
          float a6 = vA.y*6.2832, g = ridge(a6, l, vA.z), g2 = ridge(a6*1.0 + 2.0, l*2.6, vA.z + 7.0), cv = 1.0 - smoothstep(0.02, 0.34, min(g, g2*1.3 + 0.10)), bark = mix(1.0, 1.0 - 0.72*cv, px);
          n = normalize(n + (vec3(dFdx(g), dFdy(g), 0.0)*vec3(-3.0, -3.0, 0.0) + vec3(g2 - 0.5, g - 0.5, 0.0)*0.30)*px); float df = max(0.0, dot(n, L)), rim = pow(1.0 - max(0.0, dot(n, v)), 3.0), up = 0.5 + 0.5*n.y;
          vec3 wood = mix(mix(vec3(0.185, 0.110, 0.066), vec3(0.30, 0.205, 0.125), g2), vC*0.34, 0.30 + 0.45*(1.0 - px)); vec3 c = wood*bark*(0.13 + 1.35*df + 0.18*up) + vC*rim*0.26;
          // сок-свет: волны бегут от корня к кончикам — внутри, поэтому видны в трещинах коры; по нашей линии — золотом
          float w = vA.x*0.30 - uT*0.085, pl = pow(0.5 + 0.5*cos(6.2832*w), 22.0), cr = mix(1.0, cv*cv, px); c += vC*(0.03 + 0.26*(1.0 - px)) + vC*pl*(0.12 + 1.25*cr)*(0.55 + 0.75*vA.w) + vC*vA.w*(0.95*cr*mix(0.45, 1.0, px) + 0.03);
          c += vC*vF.y*0.45; c = mix(c, vec3(1.0, 0.36, 0.26)*(0.10 + 0.8*df), vB.y*vB.y*0.65);   // ветвь, которая оборвалась, к концу остывает
          gl_FragColor = vec4(c*lit, 1.0); }` })); wood.material.extensions.derivatives = true; wood.renderOrder = 1; grp.add(wood);
    // крона: у живых ветвей — облачко светящихся листьев, у вымерших — один тлеющий уголёк
    const lf = []; NODES.forEach(n => { if (n.ch.length) return; const m = n.t1 > 0 ? 3 : Math.round(120*Math.sqrt(n.w)), c = n.id === "sap" ? [1, .86, .55] : G3(n.g);
      for (let k = 0; k < m; k++){ const t = n.t1 > 0 ? 1 : 1 - .34*Math.pow(Math.random(), 1.6), [x, y, z] = P(n.a, n.r + (n.re - n.r)*t, n.up + .22*Math.sin(t*1.57)*(n.t1 > 0 ? -.6 : 1)), q = Math.pow(Math.random(), .6)*(n.t1 > 0 ? .03 : .16 + .34*Math.max(0, (t - .6)/.4)), d = dir(); lf.push([x + d[0]*q + Math.cos(n.a)*q*.4, y + d[1]*q + Math.sin(n.a)*q*.4, z + d[2]*q*.7 + q*.3, n.i, n.t1 > 0 ? [1, .4, .28] : mixc(c, [1, 1, .94], Math.random()*.35), n.t1 > 0 ? 1.8 : .8 + Math.pow(Math.random(), 2)*1.9]); } });
    ptsL = KIT.own(pts(lf.length/(Q || 1)*Q, (i, o) => { const q = lf[i % lf.length]; o.p = q.slice(0, 3); o.c = q[4]; o.s = q[5]; o.rnd = [0, 1, q[3]]; },
      `p += vec3(sin(uTime*0.6 + aSeed*40.0), cos(uTime*0.5 + aSeed*31.0), sin(uTime*0.7 + aSeed*17.0))*0.022; a = (0.45 + 0.35*sin(uTime*(0.6 + aSeed) + aSeed*40.0))*(0.10 + 0.90*aRnd.y)*uSharp;`, 1), PX);
    ptsL.geometry.attributes.aRnd.setUsage(THREE.DynamicDrawUsage); ptsL.renderOrder = 3; grp.add(ptsL);
    ptsN = KIT.own(pts(NODES.length, (i, o) => { const n = NODES[i]; o.p = [n.pos.x, n.pos.y, n.pos.z];
        o.c = (PATH.has(n.id) ? "255,236,190" : TREE_GRP[n.g][1]).split(",").map(v => +v/255); o.s = n === root ? 6 : PATH.has(n.id) ? 3.0 : 2.0; o.rnd = [0, 1, i]; },
      `a = (0.55 + 0.30*sin(uTime*1.3 + aSeed*20.0))*(0.15 + 0.85*aRnd.y)*uSharp; s *= 1.0 + 1.0*aRnd.x;`, 1), PX); ptsN.material.depthTest = false; ptsN.renderOrder = 4;
    ptsN.geometry.attributes.aRnd.setUsage(THREE.DynamicDrawUsage); grp.add(ptsN);
    const base = glow(0xffd99a, 3.4, .42); base.position.set(...P(0, 0)); grp.add(base);
    // кольца эр и срезы пяти вымираний
    const ring = (t, rgb, al, dash) => { const r = RX(RAD(t)), z = HZ(RAD(t)), w = dash ? .05 : .012;
      const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r + w, 180, 1), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ uC:{ value:new THREE.Color(...rgb) }, uT:{ value:0 } },
        vertexShader:`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
        fragmentShader:`uniform vec3 uC; uniform float uT; varying vec2 vP; void main(){ float a = atan(vP.y, vP.x), e = 1.0 - abs(length(vP) - ${r.toFixed(3)})/${w.toFixed(3)}; ${dash ? "float d = smoothstep(0.15, 0.5, abs(fract(a*12.0) - 0.5))*(0.75 + 0.25*sin(a*3.0 + uT*0.6)); gl_FragColor = vec4(uC*e*e*d, " + al.toFixed(2) + ");" : "float d = 0.55 + 0.45*step(0.93, fract(a*180.0/6.2832*0.5)); gl_FragColor = vec4(uC*d*smoothstep(0.0, 0.6, e), " + al.toFixed(2) + ");"} }` }));
      m.position.z = z; m.renderOrder = 2; grp.add(m); rings.push(m); };
    TREE_ERAS.forEach(e => ring(e.t, [.84, .67, .37], .34, false));
    TREE_EXT.forEach(e => ring(e.t, [1, .34, .28], .62, true));
    built = true;
  }
  // ---- выделение: узел и его потомки яркие, остальное приглушено ----
  function isDesc(n, a){ while (n){ if (n === a) return true; n = n.p ? BY[n.p] : null; } return false; }
  function applyFocus(){
    const ra = ptsL.geometry.attributes.aRnd, na = ptsN.geometry.attributes.aRnd;
    const lit = NODES.map(n => sel === root || isDesc(n, sel) || isDesc(sel, n));
    for (let i = 0; i < ra.count; i++) ra.array[i*3 + 1] = lit[ra.array[i*3 + 2]] ? 1 : 0;
    for (let i = 0; i < na.count; i++){ na.array[i*3 + 1] = lit[i] ? 1 : 0; na.array[i*3] = NODES[i] === sel ? 1 : 0; foc[i*2] = lit[i] ? 1 : 0; foc[i*2 + 1] = NODES[i] === sel && sel !== root ? 1 : 0; }
    ra.needsUpdate = na.needsUpdate = true;
  }
  // свет на ветвях перетекает от прежнего выбора к новому, а не щёлкает
  function focusStep(dt){ const d = FT.image.data, k = 1 - Math.exp(-dt*4); let ch = false; for (let i = 0; i < NODES.length; i++) for (let q = 0; q < 2; q++){ const w = foc[i*2 + q], j = i*4 + q; if (Math.abs(d[j] - w) > .002){ d[j] += (w - d[j])*k; ch = true; } } if (ch) FT.needsUpdate = true; }
  function select(n){
    sel = n; applyFocus(); auto = false;
    if (n === root) tgtT.set(0, .45, 0); else tgtT.copy(n.pos).applyEuler(grp.rotation);
    // чем глубже узел (ближе к краю) и мельче его ветвь — тем ближе камера
    const span = (n.a1 - n.a0);
    distT = n === root ? 18 : clamp(2.6 + span*6 + (1 - n.r)*3, 2.4, 12);
    card(n); jrMark("tr", n.id, n.nm.replace(" — общий предок", ""));
  }
  // переходы: в календарь — на дату появления; клеточные группы — на станцию «Клетка», люди — на «Человек»
  const TREE_ST = {};
  ["luca","bac","arc","cyano","firm","proteo","actino","meth","halo","asg","euk","amoe","sar","cil","foram","diat","choano"].forEach(id => TREE_ST[id] = ["g7", "Клетка"]);
  ["hominin","austr","homo","erect","neand","deni","sap"].forEach(id => TREE_ST[id] = ["human", "Человек"]);
  // дата в «Космическом календаре» для события t млн лет назад (13,8 млрд лет = год)
  const MONG = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"], MD = [31,28,31,30,31,30,31,31,30,31,30,31];
  function calDate(tMy){ const sec = 365*86400*(1 - tMy*1e6/13.8e9); let day = Math.floor(sec/86400), m = 0; while (m < 11 && day >= MD[m]){ day -= MD[m]; m++; }
    const r = sec - Math.floor(sec/86400)*86400, hh = Math.floor(r/3600), mm = Math.floor(r % 3600/60);
    return `${day + 1} ${MONG[m]}` + (m === 11 && day === 30 ? `, ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}` : ""); }
  // ---- карточка (8а: родословная, даты, ветви) ----
  const ago = t => t >= 1000 ? `${String((t/1000).toFixed(t >= 10000 ? 0 : 1)).replace(".", ",")} млрд лет назад` : t >= 1 ? `${String(Math.round(t))} млн лет назад` : t > 0 ? `${Math.round(t*1000)} тыс. лет назад` : "сейчас";
  function card(n){
    const g = TREE_GRP[n.g], I = TREE_INFO[n.id] || {}, chain = []; for (let q = n; q; q = q.p ? BY[q.p] : null) chain.unshift(q);
    const si = TREE_STEPS.indexOf(n.id);
    const box = $("trCard");
    box.innerHTML = `<div class="tm-bar"><span class="mono tm-cat" style="color:rgb(${g[1]})">${esc(g[0])}${PATH.has(n.id) ? " · наша линия" : ""}</span>`
      + (si >= 0 ? `<span class="tm-nav"><button data-st="${si - 1}" ${si <= 0 ? "disabled" : ""} aria-label="Предыдущий шаг пути" data-hover>←</button><span class="mono" style="color:var(--faint);align-self:center;padding:0 4px">шаг ${si + 1}/${TREE_STEPS.length}</span><button data-st="${si + 1}" ${si >= TREE_STEPS.length - 1 ? "disabled" : ""} aria-label="Следующий шаг пути" data-hover>→</button></span>` : "") + `</div>
      <h3>${esc(n.nm)}${n.t1 > 0 ? " †" : ""}</h3>
      <p class="tm-ago2">${n === root ? "≈ 4,2 млрд лет назад (оценка по геномам)" : "Появились ≈ " + ago(n.t0) + (n.t1 > 0 ? " · вымерли ≈ " + ago(n.t1) : "")}</p>`
      + (I.lead ? `<p class="tm-lead">${esc(I.lead)}</p>` : "")
      + (I.inh ? `<div class="tr-inh"><h4>Что досталось нам</h4><p>${esc(I.inh)}</p></div>` : "")
      + (I.art ? `<div class="tm-art">${I.art.split("\n\n").map(x => `<p>${esc(x)}</p>`).join("")}</div>` : "")
      + (I.sci && I.sci.length ? `<h4>Наука</h4><ul class="list">${I.sci.map(x => `<li>${mk(x[0])}<span>${esc(x[1])}</span></li>`).join("")}</ul>` : "")
      + (I.tr ? `<h4>Традиции</h4><ul class="list">${I.tr.map(x => `<li>${mk("t")}<span>${esc(x)}</span></li>`).join("")}</ul>` : "")
      + (I.pr ? `<h4>Практика</h4><p class="tm-pr">${esc(I.pr)}</p>` : "")
      + `<div class="tm-gos"><button class="btn tm-go" data-cal="${n.t0}" data-hover>В календаре: ${esc(calDate(n.t0))} →</button>`
      + (TREE_ST[n.id] ? `<button class="btn tm-go" data-js="${TREE_ST[n.id][0]}" data-hover>Станция «${TREE_ST[n.id][1]}» →</button>` : "")
      + (() => { const b = typeof bioOfTree === "function" ? bioOfTree(n.id) : null; return b ? `<button class="btn tm-go" data-bio="${b[0]}" data-hover>В Биосфере: ${esc(b[1])} →</button>` : ""; })() + `</div>`
      + `<h4>Родословная</h4><nav class="tr-chain" aria-label="Родословная">${chain.map(q => `<button data-n="${q.id}" ${q === n ? 'aria-current="true"' : ""} data-hover>${esc(q.nm.replace(" — общий предок", ""))}</button>`).join("<i>›</i>")}</nav>`
      + (n.ch.length ? `<h4>Ветви</h4><ul class="tr-kids">${n.ch.map(c => `<li><button data-n="${c.id}" data-hover><span class="dotc" style="background:rgb(${TREE_GRP[c.g][1]})"></span>${esc(c.nm)}${c.t1 > 0 ? " †" : ""}<span class="mono">${esc(ago(c.t0))}</span></button></li>`).join("")}</ul>` : "")
      + `<p class="note">${mk("t")}<span>Даты расхождений — оценки по окаменелостям и молекулярным часам. Подробность ветвей на древе — не мера важности: основное разнообразие жизни — у бактерий и архей.</span></p>`;
    box.classList.remove("swap"); void box.offsetWidth; box.classList.add("swap");
    box.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { stopWalk(); select(BY[b.dataset.n]); });
    box.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { stopWalk(); step(+b.dataset.st); });
    box.querySelectorAll("[data-cal]").forEach(b => b.onclick = () => { const y = +b.dataset.cal*1e6; navMark(); close(); openTime(); CHR.goAgo(y); });
    box.querySelectorAll("[data-bio]").forEach(b => b.onclick = () => { const id = b.dataset.bio; navMark(); close(); openBio(id); });
    box.querySelectorAll("[data-js]").forEach(b => b.onclick = () => { const id = b.dataset.js; close(); openJourney(id); });
    $("trScroll").scrollTop = 0;
    const sb = $("trStep"); if (sb) sb.textContent = si >= 0 ? `${si + 1}/${TREE_STEPS.length}` : "—";
  }
  // ---- путь к нам: 11 шагов по золотой линии; «Пройти путь» листает сам, по шагу в 8 с ----
  let walk = 0, walkT = 0;
  function step(i){ i = clamp(i, 0, TREE_STEPS.length - 1); select(BY[TREE_STEPS[i]]); }
  const curStep = () => { const i = TREE_STEPS.indexOf(sel.id); if (i >= 0) return i;
    for (let q = sel; q; q = q.p ? BY[q.p] : null){ const k = TREE_STEPS.indexOf(q.id); if (k >= 0) return k; } return 0; };
  function stopWalk(){ if (!walk) return; walk = 0; const b = $("trWalk"); b.textContent = "▶ Пройти путь"; b.setAttribute("aria-pressed", "false"); }
  $("trWalk").onclick = () => { if (walk){ stopWalk(); return; } walk = 1; walkT = 0; const b = $("trWalk"); b.textContent = "❚❚ Пауза"; b.setAttribute("aria-pressed", "true");
    if (TREE_STEPS.indexOf(sel.id) === TREE_STEPS.length - 1 || TREE_STEPS.indexOf(sel.id) < 0) step(0); };
  $("trPrev").onclick = () => { stopWalk(); const i = TREE_STEPS.indexOf(sel.id); step(i >= 0 ? i - 1 : curStep()); };
  $("trNext").onclick = () => { stopWalk(); const i = TREE_STEPS.indexOf(sel.id); step(i >= 0 ? i + 1 : curStep() + 1); };
  // ---- ввод ----
  let drag = null, moved = 0;
  cvs.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; moved = 0; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener("pointermove", e => {
    const r = cvs.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (drag){ const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy);
      rotY -= dx*.005; tilt = clamp(tilt + dy*.004, -.15, 1.45); drag = [e.clientX, e.clientY]; auto = false; }
    hov = pick(x, y); cvs.style.cursor = hov ? "pointer" : drag ? "grabbing" : "grab";
  });
  cvs.addEventListener("pointerup", e => { const r = cvs.getBoundingClientRect(); if (moved < 6){ const n = pick(e.clientX - r.left, e.clientY - r.top); if (n){ stopWalk(); select(n); } } drag = null; });
  cvs.addEventListener("wheel", e => { e.preventDefault(); const k = e.deltaMode === 1 ? .06 : .0016; distT = clamp(distT*Math.exp(e.deltaY*k), 2.2, 22); }, {passive:false});
  addEventListener("keydown", e => { if (!open) return; if (e.key === "Escape") close();
    if (e.key === "Backspace" && sel.p){ e.preventDefault(); stopWalk(); select(BY[sel.p]); }
    if (["ArrowRight","ArrowDown","PageDown"].includes(e.key)){ e.preventDefault(); $("trNext").onclick(); }
    if (["ArrowLeft","ArrowUp","PageUp"].includes(e.key)){ e.preventDefault(); $("trPrev").onclick(); } });
  let scr = [];                                               // экранные координаты узлов этого кадра
  function pick(x, y){ let best = null, bd = W3 < 760 ? 22 : 14; for (const [sx, sy, n] of scr){ const d = Math.hypot(sx - x, sy - y); if (d < bd){ bd = d; best = n; } } return best; }
  function size(){ DPR3 = Math.min(2, devicePixelRatio || 1); W3 = cvs.clientWidth; H3 = cvs.clientHeight;
    rend.setPixelRatio(DPR3); rend.setSize(W3, H3, false); FL.size(W3, H3); lab.width = W3*DPR3; lab.height = H3*DPR3;
    cam.aspect = W3/H3; cam.updateProjectionMatrix(); }
  // ---- кадр ----
  const tin = document.querySelector("#chTree .time-in");
  function frame(now){
    raf = open ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(.1, (now - last)/1000 || 0); last = now;
    if (auto) rotY += dt*.03;
    if (walk){ walkT += dt; if (walkT > 8){ walkT = 0; const i = TREE_STEPS.indexOf(sel.id); if (i >= TREE_STEPS.length - 1) stopWalk(); else step(i + 1); } }
    dist += (distT - dist)*Math.min(1, dt*3); tgt.lerp(tgtT, Math.min(1, dt*3));
    const port = W3 < 760, mxOn = chTree.classList.contains("tm-max");
    // центр кадра правее панели (на телефоне — выше неё): сдвигаем окно камеры
    const bk = 1 - BARE.k; cam.setViewOffset(W3, H3, port ? 0 : -W3*(mxOn ? .25 : .16)*bk, port ? H3*.24*bk : 0, W3, H3);
    BG.u.uC.value.set(port ? .5 : .5 + .16*bk, port ? .5 + .24*bk : .46); BG.u.uAs.value = W3/H3;
    const dE = dist*(port ? 1.75 : 1);                         // в портрете кадр уже — отходим дальше
    cam.position.set(tgt.x + Math.sin(rotY)*Math.cos(tilt)*dE, tgt.y + Math.sin(tilt)*dE, tgt.z + Math.cos(rotY)*Math.cos(tilt)*dE);
    cam.lookAt(tgt);
    focusStep(dt); wood.material.uniforms.uT.value = now/1000 % 3600; for (const q of rings) q.material.uniforms.uT.value = now/1000 % 3600;
    FL.render();
    labels(port);
  }
  // подписи: узлы на экране, без наложений; важные — первыми (выбранный, наведённый, наша линия, крупные ветви)
  function labels(port){
    const c = lc; c.setTransform(DPR3, 0, 0, DPR3, 0, 0); c.clearRect(0, 0, W3, H3);
    if (!BARE.on)                                              // без текста: остаётся только имя под курсором
    // затемнение под панелью — чтобы ветви не спорили с текстом
    { const pb = tin.getBoundingClientRect(), cb = cvs.getBoundingClientRect();
      if (!port){ const pr = pb.right - cb.left, gw = pr + W3*.08, g = c.createLinearGradient(0, 0, gw, 0);
        g.addColorStop(0, "rgba(5,6,12,.94)"); g.addColorStop(clamp(pr/gw, 0, 1), "rgba(5,6,12,.86)"); g.addColorStop(1, "rgba(5,6,12,0)"); c.fillStyle = g; c.fillRect(0, 0, gw, H3); }
      else { const y0 = pb.top - cb.top - 40, g = c.createLinearGradient(0, y0, 0, y0 + 40); g.addColorStop(0, "rgba(5,6,12,0)"); g.addColorStop(1, "rgba(5,6,12,.93)"); c.fillStyle = g; c.fillRect(0, y0, W3, H3 - y0); } }
    scr = []; const L = [];
    grp.updateMatrixWorld();
    for (const n of NODES){
      tmp.copy(n.pos).applyMatrix4(grp.matrixWorld).project(cam);
      if (tmp.z > 1) continue;
      const x = (tmp.x + 1)/2*W3, y = (1 - tmp.y)/2*H3;
      if (x < -20 || x > W3 + 20 || y < -20 || y > H3 + 20) continue;
      scr.push([x, y, n]);
      const lit = sel === root || isDesc(n, sel) || isDesc(sel, n);
      const pri = n === hov ? 5 : BARE.on ? -1 : n === sel ? 4 : !lit ? -1 : (sel !== root && BY[n.p] === sel) ? 3 : PATH.has(n.id) ? 2 : (n.a1 - n.a0) > .35 ? 1 : 0;
      if (pri < 0 || (port && pri < 3)) continue;
      L.push({ n, x, y, pri });
    }
    // ещё и эры со срезами: подписи у верхнего края кольца
    L.sort((a, b) => b.pri - a.pri);
    const placed = [], pb = tin.getBoundingClientRect(), cb = cvs.getBoundingClientRect();
    placed.push({ x0: pb.left - cb.left - 8, x1: pb.right - cb.left + 12, y0: pb.top - cb.top - 8, y1: pb.bottom - cb.top + 8 });
    const hit = b => b.x0 < 4 || b.x1 > W3 - 4 || b.y0 < 4 || b.y1 > H3 - 4 || placed.some(q => b.x0 < q.x1 + 3 && b.x1 > q.x0 - 3 && b.y0 < q.y1 + 3 && b.y1 > q.y0 - 3);
    for (const l of L){
      const fs = l.pri >= 4 ? (port ? 14 : 16) : port ? 12 : 13.5; c.font = `400 ${fs}px Forum, Georgia, serif`;
      const t = l.n.nm.replace(" — общий предок", "") + (l.n.t1 > 0 ? " †" : ""), w = c.measureText(t).width, h = fs + 2;
      let best = null;
      for (const [dx, dy] of [[10, 0], [-10 - w, 0], [-w/2, -14], [-w/2, 14], [10, -14], [10, 14], [-10 - w, -14], [-10 - w, 14]]){
        const b = { x0: l.x + dx, x1: l.x + dx + w, y0: l.y + dy - h/2, y1: l.y + dy + h/2 }; if (!hit(b)){ best = b; break; } }
      if (!best && l.pri >= 4){ const x0 = clamp(l.x + 10, 6, W3 - 6 - w); best = { x0, x1: x0 + w, y0: l.y - h/2, y1: l.y + h/2 }; }
      if (!best) continue;
      placed.push(best);
      const rgb = l.pri >= 4 ? "255,240,210" : PATH.has(l.n.id) ? "255,226,160" : TREE_GRP[l.n.g][1];
      c.textAlign = "left"; c.textBaseline = "middle"; c.shadowColor = "rgba(3,4,9,.95)"; c.shadowBlur = 7*DPR3; c.lineWidth = 3; c.lineJoin = "round"; c.strokeStyle = "rgba(4,5,10,.62)"; c.strokeText(t, best.x0, (best.y0 + best.y1)/2); c.shadowBlur = 0;
      c.fillStyle = `rgba(${rgb},${l.pri >= 1 ? .97 : .82})`;
      c.fillText(t, best.x0, (best.y0 + best.y1)/2);
    }
    // подписи колец: эры и вымирания — на дальней стороне кольца, если там свободно
    c.font = `500 ${port ? 9 : 10}px "JetBrains Mono", monospace`;
    if (!BARE.on) for (const e of [...TREE_ERAS, ...TREE_EXT]){
      tmp.set(...P(Math.PI/2, RAD(e.t))).applyMatrix4(grp.matrixWorld).project(cam);   // точка кольца на «12 часов» в плоскости древа
      const x = (tmp.x + 1)/2*W3, y = (1 - tmp.y)/2*H3, w = c.measureText(e.nm).width;
      const b = { x0: x - w/2, x1: x + w/2, y0: y - 7, y1: y + 7 }; if (tmp.z > 1 || hit(b)) continue; placed.push(b);
      c.textAlign = "center"; c.fillStyle = e.ext ? "rgba(255,140,130,.85)" : "rgba(214,172,94,.75)"; c.fillText(e.nm.toUpperCase(), x, y);
    }
  }
  function openT(){ if (open) return; if (!built) build(); if (!FL) FL = KADR.chapter(rend, scn, cam, { str:.42 }, v => { PX.value = v; }); open = treeOn = true; size(); applyFocus(); card(sel); if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); } }
  function close(){ if (!open) return; open = treeOn = false; chTree.classList.remove("open"); chTree.setAttribute("aria-hidden", "true"); $("btnTree").setAttribute("aria-pressed", "false"); setTimeout(() => { if (!open && FL){ FL.free(); FL = null; } }, 900); }
  addEventListener("resize", () => { if (open) size(); });
  const mxb = $("trMax");
  mxb.onclick = () => { const on = !chTree.classList.contains("tm-max"); chTree.classList.toggle("tm-max", on); mxb.setAttribute("aria-pressed", String(on)); mxb.textContent = on ? "⤡ Древо" : "⤢ Читать"; };
  $("trHome").onclick = () => { stopWalk(); select(root); distT = 18; tilt = .34; auto = true; };
  return { open: openT, close, get on(){ return open; }, select: id => BY[id] && select(BY[id]), nodes: NODES, dbg: { sel: () => sel.id, n: NODES.length } };
})();
const chTree = $("chTree");
function openTree(id){ chFrom("tree"); closeHuman(); closePath(); closeRef(); closeTime(); closeThought(); closeCompass(); closeMine(); closeDims(); closeBio(); closeFly(); closeAtl(); closeScl(); closeLab(); toggleMenu(false); surface(); chTree.classList.add("open"); chTree.setAttribute("aria-hidden", "false"); $("btnTree").setAttribute("aria-pressed", "true"); CHT.open(); if (id) CHT.select(id); $("treeClose").focus({preventScroll:true}); }
function closeTree(){ CHT.close(); }
$("btnTree").onclick = () => CHT.on ? closeTree() : openTree();
$("treeClose").onclick = () => { if (!chBack("tree")) closeTree(); };
$("mTree").onclick = () => openTree();

