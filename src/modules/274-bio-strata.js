// «Пласты камня»: фотореалистичная стена породы под фонарём, спуск по 20 пластам, раскол по слоям.
// Отдельный холст поверх сцены главы: где камень ушёл — холст прозрачен, и видна живая панорама эпохи (bio.js).
// Прототип и история решений — claude/plasty-fotoreal.md.
const STRATA = (() => {
"use strict";
let API = null;
function boot(box, BASE){
const AR = 1429/2560;               // высота картинки стены / ширина
const PA = 3168/1344;               // пропорции панорамы
// ---- пласты с картинками (сверху вниз) ----
const mk = (id, nm, age, rock, txt, o) => Object.assign({ id, nm, age, rock, txt, gloss:.3, grain:[120,110,100], soft:"none", dust:1 }, o || {});
const L = [
  mk("now", "Наше время", "с середины XX века", "Насыпной грунт: бетон, кирпич, стекло, асфальт, пластик, кости кур.",
    "Так выглядит слой, который оставляем мы. Геологи спорят, считать ли его новой эпохой — антропоценом: в 2024 году подкомиссия по стратиграфии четвертичного периода отклонила это предложение <span class=mk>●</span>. Но след уже в камне: кусок «пластигломерата» — расплавленный пластик, сросшийся с песком и галькой.",
    { gloss:.35, grain:[90,70,50], soft:"all", dust:2 }),
  mk("holocene", "Голоцен", "11,7 тыс. лет назад – наши дни", "Торф с корнями, серо-голубая озёрная глина, песок.",
    "Тёплое время после последнего оледенения <span class=mk>●</span>. В болотах растения не успевают сгнить и копятся торфом — примерно по миллиметру в год <span class=mk>◐</span>. Торф хранит пыльцу, по которой восстанавливают климат прошлого <span class=mk>●</span>.",
    { gloss:.5, grain:[70,52,36], soft:"all", dust:1.2 }),
  mk("pleistocene", "Плейстоцен", "2,58 млн – 11,7 тыс. лет назад", "Жёлтый лёсс, вечная мерзлота с линзами льда, ледниковая морена.",
    "Эпоха ледниковых периодов <span class=mk>●</span>. Ледник приносил валуны всех пород и бросал их вперемешку — так получилась морена <span class=mk>●</span>. Ветер с ледников надувал жёлтый лёсс <span class=mk>●</span>, а в мерзлоте до сих пор находят туши мамонтов <span class=mk>●</span>.",
    { gloss:.35, grain:[190,170,130], soft:"all", dust:2.2 }),
  mk("neogene", "Неоген", "23 – 2,58 млн лет назад", "Косослоистый песчаник, белый диатомит, прослой гальки.",
    "Косые слои — следы подводных дюн и течений <span class=mk>●</span>. Белый лёгкий диатомит сложен створками микроскопических водорослей-диатомей <span class=mk>●</span>. В неогене жил мегалодон, самая крупная хищная акула <span class=mk>●</span>.",
    { gloss:.15, grain:[215,190,140], dust:2 }),
  mk("paleogene", "Палеоген", "66 – 23 млн лет назад", "Тонкослоистый горючий сланец.",
    "Ил на дне бескислородного озера ложился тончайшими слоями <span class=mk>●</span>. В таком сланце карьера Мессель (Германия, ≈ 47 млн лет) сохранились ранние лошади и летучие мыши с контуром тела и даже содержимым желудка <span class=mk>●</span>.",
    { gloss:.5, grain:[80,72,62], soft:"shale", dust:.8 }),
  mk("cretaceous", "Мел", "145 – 66 млн лет назад", "Белый мел с рядами чёрных кремнёвых желваков.",
    "Мел — это микроскопические известковые щитки водорослей-кокколитофорид, миллионы лет оседавшие на дно тёплого моря <span class=mk>●</span>. Чёрные желваки — кремень: кремнезём скелетов губок, собравшийся в осадке <span class=mk>●</span>. Тонкая тёмная полоса сверху — граница мела и палеогена: глина с иридием от удара астероида 66 млн лет назад <span class=mk>●</span> (в Дувре её нет — она видна, например, в Стевнс-Клинт в Дании).",
    { gloss:.12, grain:[217,212,198], dust:2.5, pin:{ v:.125, t:"66,0 млн лет · иридиевая глина" } }),
  mk("jurassic", "Юра", "201 – 145 млн лет назад", "Голубой лейас: слои известняка и глинистого сланца.",
    "Ритм светлых известняков и тёмных сланцев отложился на дне тёплого мелкого моря <span class=mk>●</span>. В таких скалах у Лайм-Риджиса Мэри Эннинг в 1811–1812 годах откопала первый целый скелет ихтиозавра <span class=mk>●</span>. Под фонарём проступает его отпечаток — в сланцах Хольцмадена сохраняется даже контур тела <span class=mk>●</span>.",
    { gloss:.45, grain:[111,118,122], soft:"dark", dust:1, fos:{ u:.63, v:.56, w:.153, ha:.4, nm:"Ихтиозавр", what:"череп с кольцом костных пластин вокруг глаза · ≈ 45 см" } }),
  mk("triassic", "Триас", "252 – 201 млн лет назад", "Красные песчаники и аргиллиты с зелёными пятнами.",
    "Красный цвет — окисленное железо: осадки сохли на воздухе жаркой Пангеи <span class=mk>●</span>. Зелёные пятна — места, где железо восстановилось <span class=mk>●</span>. В триасе появились первые динозавры и млекопитающие <span class=mk>●</span>.",
    { gloss:.2, grain:[170,80,55], soft:"dark", dust:1.6 }),
  mk("permian", "Пермь", "299 – 252 млн лет назад", "Красный дюнный песчаник, гипс и каменная соль.",
    "Огромные косые слои — застывшие дюны пустыни <span class=mk>●</span>. Ниже соль и гипс: испарившееся мелкое море, как цехштейн Европы <span class=mk>●</span>. В конце перми случилось величайшее вымирание: исчезло около 80–90 % морских видов <span class=mk>◐</span>.",
    { gloss:.3, grain:[190,95,60], dust:1.8 }),
  mk("carboniferous", "Карбон", "359 – 299 млн лет назад", "Угольный пласт между сланцем и песчаником.",
    "Уголь — спрессованные остатки болотных лесов из гигантских плаунов и папоротников <span class=mk>●</span>. Чтобы получился метровый пласт, нужны были многие метры торфа <span class=mk>◐</span>. Под фонарём уголь блестит и раскалывается на кубики по трещинам кливажа.",
    { gloss:1.0, grain:[29,27,26], soft:"cube", dust:1.2 }),
  mk("devonian", "Девон", "419 – 359 млн лет назад", "Древний красный песчаник с галечным конгломератом.",
    "Галька и косые слои — русла рек на суше <span class=mk>●</span>. В таких породах Шотландии найдены панцирные и кистепёрые рыбы <span class=mk>●</span>; в девоне первые четвероногие вышли на сушу <span class=mk>●</span>.",
    { gloss:.2, grain:[140,70,55], dust:1.4 }),
  mk("silurian", "Силур", "443 – 419 млн лет назад", "Рифовый известняк с куполами строматопороидей.",
    "Купола и бугры — постройки губок-строматопороидей и кораллов тёплого мелкого моря <span class=mk>●</span>. В силуре на сушу вышли первые растения <span class=mk>●</span>.",
    { gloss:.15, grain:[160,158,150], dust:1.3 }),
  mk("ordovician", "Ордовик", "487 – 443 млн лет назад", "Красно-зелёный тонкослоистый известняк.",
    "В таком известняке Балтики полно прямых раковин ортоцерасов — родственников наутилуса <span class=mk>●</span>. В ордовике морская жизнь стремительно разнообразилась <span class=mk>●</span>, а закончился он одним из пяти великих вымираний <span class=mk>●</span>.",
    { gloss:.25, grain:[130,90,80], dust:1 }),
  mk("cambrian", "Кембрий", "539 – 487 млн лет назад", "Чёрный сланец, как в Бёрджес.",
    "Тонкий ил хоронил животных быстро и без кислорода — сохранились даже мягкие тела <span class=mk>●</span>. Сланцу Бёрджес в Канаде около 508 млн лет <span class=mk>●</span>.",
    { gloss:.55, grain:[60,60,62], soft:"shale", dust:.8 }),
  mk("ediacaran", "Эдиакарий", "635 – 539 млн лет назад", "Розовый кварцитовый песчаник с «кожей слона».",
    "Морщинистая поверхность — след бактериального ковра на дне <span class=mk>●</span>. На таких коврах жили первые крупные животные — дикинсонии <span class=mk>●</span>.",
    { gloss:.15, grain:[220,170,150], dust:1 }),
  mk("snowball", "Земля-снежок", "720 – 635 млн лет назад", "Тиллит — ледниковая мешанина — и светлая «шапка» доломита.",
    "Камни, упавшие с тающего льда, продавили слои ила под собой <span class=mk>●</span>. Светлый доломит сверху отложился сразу после оттаивания, в тёплом море <span class=mk>●</span>.",
    { gloss:.25, grain:[90,100,95], dust:1.2 }),
  mk("boring", "«Скучный миллиард»", "≈ 1,8 – 0,8 млрд лет назад", "Красный песчаник и доломит со строматолитами.",
    "Около миллиарда лет условия на Земле почти не менялись <span class=mk>◐</span>. Волнистые слои — строматолиты, постройки цианобактерий <span class=mk>●</span>.",
    { gloss:.15, grain:[170,110,95], dust:1.2 }),
  mk("goe", "Кислородное событие", "≈ 2,4 млрд лет назад", "Полосчатая железная руда: красная яшма и серый гематит.",
    "Кислород цианобактерий окислял растворённое в море железо, и оно оседало слоями <span class=mk>●</span>. Из таких пород добывают большую часть железной руды мира <span class=mk>●</span>.",
    { gloss:.8, grain:[140,70,70], dust:.7 }),
  mk("archean", "Архей", "4,0 – 2,5 млрд лет назад", "Подушечные лавы и полосчатый гнейс с жилами кварца.",
    "Подушки — лава, застывшая под водой <span class=mk>●</span>: такие есть в Гренландии, возрастом ≈ 3,7 млрд лет, значит, океаны уже были <span class=mk>●</span>.",
    { gloss:.5, grain:[70,80,70], dust:.6 }),
  mk("hadean", "Гадей", "4,57 – 4,0 млрд лет назад", "Древний метаморфизованный конгломерат с вытянутой кварцевой галькой.",
    "Пород гадея почти не осталось <span class=mk>●</span>. Древнейшие свидетели — кристаллики циркона ≈ 4,4 млрд лет в более молодой породе Джек-Хиллс (Австралия) <span class=mk>●</span>: по ним видно, что вода была уже тогда <span class=mk>◐</span>.",
    { gloss:.6, grain:[150,120,100], dust:.6 }),
];
// u, v — центр окаменелости в долях картинки стены, w — ширина в долях ширины, ha — высота/ширина.
// Сверено по самим картинкам (15.10.2026): прежде у всех стояло u = 0,62 «на глаз», и у девона и карбона зона
// наведения оказалась под окаменелостью
const FOS = {
  now:        { u:.615, v:.55, w:.10, ha:.78, nm:"Пластигломерат", what:"пластик, сплавленный с песком и галькой · ≈ 25 см" },
  holocene:   { u:.625, v:.495, w:.26, ha:.3, nm:"Рог благородного оленя", what:"сброшенный рог в торфе · ≈ 70 см" },
  pleistocene:{ u:.635, v:.565, w:.085, ha:.6, nm:"Зуб мамонта", what:"коренной зуб с пластинами эмали · ≈ 30 см" },
  neogene:    { u:.62, v:.415, w:.085, ha:.75, nm:"Зуб мегалодона", what:"самой крупной хищной акулы · ≈ 17 см" },
  paleogene:  { u:.615, v:.565, w:.23, ha:.62, nm:"Ранняя лошадь", what:"скелет с контуром тела, как в сланце Мессель · ≈ 60 см" },
  cretaceous: { u:.605, v:.51, w:.32, ha:.4, nm:"Мозазавр", what:"череп морского ящера · ≈ 90 см" },
  triassic:   { u:.625, v:.53, w:.095, ha:.62, nm:"Листрозавр", what:"череп с двумя бивнями · ≈ 25 см" },
  permian:    { u:.62, v:.375, w:.155, ha:.55, nm:"Диметродон", what:"череп хищного синапсида с зубами разной длины · ≈ 40 см" },
  carboniferous:{ u:.575, v:.45, w:.36, ha:.42, nm:"Лепидодендрон", what:"кора древовидного плауна с ромбическими рубцами листьев · ≈ 60 см" },
  devonian:   { u:.615, v:.46, w:.17, ha:.42, nm:"Коккостей", what:"панцирная рыба · ≈ 40 см" },
  // v142: окаменелости 12–20 (правки Люсии в Nano Banana, вписаны strata_work/fos9.py)
  silurian:   { u:0.622, v:0.566, w:0.241, ha:0.52, nm:"Ракоскорпионы", what:"три эвриптеруса на рифовом известняке · ≈ 20 см каждый" },
  ordovician: { u:0.62, v:0.562, w:0.126, ha:1.2, nm:"Изотел", what:"гигантский трилобит · ≈ 50 см" },
  cambrian:   { u:0.62, v:0.607, w:0.211, ha:0.49, nm:"Аномалокарис", what:"серебристая углеродная плёнка, как в сланцах Бёрджес · ≈ 40 см" },
  ediacaran:  { u:0.621, v:0.578, w:0.13, ha:0.67, nm:"Дикинсония", what:"отпечаток мягкого тела в песчанике · ≈ 40 см" },
  snowball:   { u:0.625, v:0.505, w:0.126, ha:0.82, nm:"Камень-«капля»", what:"валун, упавший с айсберга, прогнул слои ила · ≈ 35 см" },
  boring:     { u:0.618, v:0.671, w:0.209, ha:0.69, nm:"Строматолит", what:"купол из тысяч слоёв микробного мата · ≈ 50 см" },
  goe:        { u:0.626, v:0.551, w:0.136, ha:0.59, nm:"Строматолиты в яшме", what:"столбики из слоёв микробного мата в кремне · ≈ 35 см" },
  archean:    { u:0.609, v:0.495, w:0.06, ha:0.98, nm:"Конический строматолит", what:"в кремне между подушечными лавами · ≈ 25 см" },
  hadean:     { u:0.619, v:0.551, w:0.05, ha:1.0, nm:"Кристалл циркона", what:"древнейшие минералы Земли — до 4,4 млрд лет; на снимке крупнее, настоящий — доли миллиметра" },
};
const DIR3 = ["permian"];   // переделанные окаменелости
L.forEach(E => { if (FOS[E.id]) E.fos = FOS[E.id]; E.dir = BASE + (DIR3.includes(E.id) ? "v3/" : E.fos ? "v2/" : ""); });   // стены с вписанной окаменелостью — в v2
const PANOS = "archean boring cambrian carboniferous cretaceous devonian ediacaran goe hadean holocene jurassic neogene now ordovician paleogene permian pleistocene silurian snowball triassic".split(" ");
L.forEach(E => { E.pano = PANOS.includes(E.id); });
const ERAS = L.map(E => E.nm);
const READY = Object.fromEntries(L.map((E, i) => [i, i]));
const GAPS = {};
const NSL = 2048;                                // предел плит в карте

// ---- WebGL ----
const cv = document.createElement("canvas"), fx = document.createElement("canvas");
cv.id = "bioStrata"; fx.id = "bioStrataFx"; cv.className = fx.className = "bio-strata-cv"; cv.setAttribute("aria-hidden", "true"); fx.setAttribute("aria-hidden", "true");
const before = box.querySelector("#bioFold") || null; box.insertBefore(cv, before); box.insertBefore(fx, before);
const c2 = fx.getContext("2d");
const gl = cv.getContext("webgl", { antialias:false, alpha:true, premultipliedAlpha:true });
if (!gl){ cv.remove(); fx.remove(); return null; }
const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision highp float;
uniform vec2 uRes; uniform float uS, uOffX, uScroll, uBase, uN, uHs, uDay, uDpr;
uniform vec3 uLight; uniform vec3 uGl;
uniform sampler2D uC0, uC1, uC2, uH0, uH1, uH2, uF, uP, uId, uSt;
uniform vec4 uFos; uniform float uFosHa;
uniform float uMode, uT, uBack, uOpen, uAll;             // способ: 1 плиты, 2 эрозия; время; возврат в камень; доля открытого
uniform vec2 uO; uniform vec4 uReg;                 // начало (ширины стены); область карты плит
uniform vec4 uPan; uniform vec2 uPar, uLook; uniform vec3 uGt, uWt; uniform vec4 uM0, uM1, uM2, uFz; uniform vec3 uFc; uniform float uTm, uUv;   // v215: взгляд, искры минералов, вода по камню, ультрафиолет
const float AR = ${AR.toFixed(6)};
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*18731.73); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
float wave(float u, float k){ return .016*sin(u*7.3 + k*2.9) + .009*sin(u*19.1 + k*5.3) + .005*sin(u*47. + k); }
vec3 colS(float s, vec2 uv){ return s < .5 ? texture2D(uC0, uv).rgb : s < 1.5 ? texture2D(uC1, uv).rgb : texture2D(uC2, uv).rgb; }
float hS0(float s, vec2 uv){ return s < .5 ? texture2D(uH0, uv).r : s < 1.5 ? texture2D(uH1, uv).r : texture2D(uH2, uv).r; }
vec3 v3S(float s, vec3 a){ return vec3(s < .5 ? a.x : s < 1.5 ? a.y : a.z); }
float glS(float s){ return s < .5 ? uGl.x : s < 1.5 ? uGl.y : uGl.z; }
vec2 fosUV(float li, vec2 uv){
  if (abs(li - uFos.x) > .5) return vec2(-1.);
  return vec2((uv.x - uFos.y)/uFos.w + .5, (uv.y - uFos.z)/(uFos.w*uFosHa/AR) + .5);   // uFos: слой, u, v, ширина
}
float fosM(vec2 f){ return (f.x < 0. || f.x > 1. || f.y < 0. || f.y > 1.) ? 0. : texture2D(uF, f).a; }
float hgt(float s, float li, vec2 uv){
  float h = hS0(s, uv);
  vec2 f = fosUV(li, uv); if (f.x >= 0.){ vec4 F = texture2D(uF, clamp(f, 0., 1.)); float m = fosM(f); h = mix(h, .64 + (F.r - .5)*.7, m*.9); }
  return h;
}
vec3 pano(vec2 px){
  vec2 q = (px - uPan.xy)/uPan.zw; q = clamp(q, 0., 1.);
  float d = texture2D(uP, vec2(q.x, .5 + clamp(q.y, .002, .998)*.5)).r; q -= uPar*(d - .3)*.02; q = clamp(q, .002, .998);
  return pow(texture2D(uP, vec2(q.x, q.y*.5)).rgb, vec3(2.2));
}
// карта плит: 0 — линия скола; иначе номер плиты; состояние: 1 — плита ушла со стены
float slabGone(vec2 w){
  vec2 iq = (w - uReg.xy)/uReg.zw;
  if (iq.x < 0. || iq.y < 0. || iq.x > 1. || iq.y > 1.) return 0.;
  vec4 c = texture2D(uId, iq); float id = floor(c.r*255. + .5) + floor(c.g*255. + .5)*256.;
  if (id < .5) return -1.;
  return texture2D(uSt, vec2((id + .5)/${NSL}., .5)).r;
}
// треснула ли плита (скоро упадёт): по ней видна линия скола
float slabCrk(vec2 w){
  vec2 iq = (w - uReg.xy)/uReg.zw;
  if (iq.x < 0. || iq.y < 0. || iq.x > 1. || iq.y > 1.) return 0.;
  vec4 c = texture2D(uId, iq); float id = floor(c.r*255. + .5) + floor(c.g*255. + .5)*256.;
  if (id < .5) return 0.;
  return texture2D(uSt, vec2((id + .5)/${NSL}., .5)).g;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float u = (px.x + uOffX)/uS, Y = uScroll + px.y/(uS*AR);
  float li = floor(Y);
  if (Y < li + wave(u, li)) li -= 1.;
  else if (Y >= li + 1. + wave(u, li + 1.)) li += 1.;
  li = clamp(li, 0., uN - 1.);
  float s = li - uBase;
  vec2 uv = vec2(u, Y - li);
  vec2 uvc = vec2(u, uv.y < 0. ? -uv.y : uv.y > 1. ? 2. - uv.y : uv.y); uvc.y = clamp(uvc.y, .002, .998);
  vec2 w = vec2(u, Y*AR);                         // координаты стены в её ширинах
  float pxw = 1./uS;                               // один пиксель экрана в ширинах стены
  float gone = 0., line = 0., occ = 0., lit = 0., sink = 0., dark = 0., haze = 0.;
  float dO = length(w - uO);
  if (uBack > 0.){
    // ---- назад в камень: осадок нарастает с краёв к окаменелости ----
    float h = hS0(s, uvc);
    float D = .42*fbm(w*16.) + .3*(1. - h) + .1*fbm(w*70.) + dO;
    float thr = -.1 + 1.7*pow(1. - uBack, 1.2);
    float e = (D - thr)/.06; gone = step(e, 0.);
    float ed = clamp(1. - e, 0., 1.)*(1. - gone); sink = ed*ed; dark = ed; occ = gone*clamp(1. + e*.6, 0., 1.)*.9;
  } else if (uMode > .5 && uMode < 1.5){
    // ---- раскол по слоям: плиты из карты ----
    float g0 = slabGone(w);
    float rc = .02 + .55*pow(uT, 1.3);             // фронт трещин
    if (g0 < -.5){                                 // на линии скола
      float n = 0., ck = 0.;                        // сколько рядом целых плит; треснула ли соседняя
      for (int k = 0; k < 6; k++){ float a = float(k)*1.0472; vec2 o = w + vec2(cos(a), sin(a))*5.*pxw; float g = slabGone(o); n += step(-.5, g)*(1. - step(.5, g)); ck = max(ck, slabCrk(o)); }
      gone = 1. - step(.5, n); line = (1. - gone)*ck;
    } else gone = step(.5, g0);
    float ng = 0., nr = 0.;
    for (int k = 0; k < 6; k++){ float a = float(k)*1.0472 + .4;
      vec2 o = vec2(cos(a), sin(a));
      ng += step(.5, slabGone(w + o*28.*pxw));      // рядом пролом — свет из него на камень
      float g9 = slabGone(w + o*9.*pxw); nr += step(-.5, g9)*(1. - step(.5, g9)); } // рядом целый камень — тень толщины стены на картине
    lit = ng/6.; occ = nr/6.;
    if (uAll > .5){ gone = 1.; occ = 0.; line = 0.; }
  } else if (uMode > 1.5){
    // ---- стереть временем: камень истирается по своему рельефу ----
    float h = hS0(s, uvc);
    float D = .42*fbm(w*16.) + .3*(1. - h) + .1*fbm(w*70.) + dO;
    float thr = .05 + 1.4*pow(uT/6., 1.1);
    float e = (D - thr)/.06;
    gone = step(e, 0.);
    float ed = clamp(1. - e, 0., 1.)*(1. - gone);
    sink = ed*ed; dark = ed;
    occ = gone*clamp(1. + e*.6, 0., 1.)*.9;        // у края пролома — тень от толщины
    lit = gone > .5 ? 0. : smoothstep(.35, 0., e*.06)*.5;
    haze = smoothstep(.16, 0., abs(D - thr))*fbm(w*7. + vec2(0., uT*.25))*step(.01, uT);
  }
  vec3 col;
  vec3 rockC;
  // ---- камень ----
  {
    // объём: выступы сдвигаются относительно впадин вслед за взглядом
    uvc = clamp(uvc + uLook*(hS0(s, uvc) - .5)*vec2(.0075, .0075/AR), .002, .998);
    vec3 alb = pow(colS(s, uvc), vec3(2.2));
    // вода сочится по камню узкими струйками: камень темнеет и блестит
    float wk = v3S(s, uWt).x, riv = 0., flow = 0.;
    if (wk > .01){ float wx = u*54. + 1.7*vnoise(vec2(u*11., Y*3.1)) + .5*vnoise(vec2(u*40., Y*9.)); riv = smoothstep(.70, .90, vnoise(vec2(wx, Y*.9 + li*7.)))*wk*smoothstep(.25, .6, vnoise(vec2(u*3.1 + li*5., 2.5))); flow = vnoise(vec2(u*210., Y*AR*95. - uTm*1.35 + 3.*vnoise(vec2(u*70., 1.)))); alb *= 1. - .42*riv; }
    vec2 f = fosUV(li, uvc); float fm = 0.;
    if (f.x >= 0.){ fm = fosM(f); vec4 F = texture2D(uF, clamp(f, 0., 1.)); alb = mix(alb, alb*vec3(.34, .3, .26)*(.55 + 1.1*F.r), fm*.92); }
    float tx = 1./1280., ty = 1./714.;
    float h0 = hgt(s, li, uvc);
    float hl = hgt(s, li, uvc - vec2(tx, 0.)), hr2 = hgt(s, li, uvc + vec2(tx, 0.));
    float hu = hgt(s, li, uvc - vec2(0., ty)), hd = hgt(s, li, uvc + vec2(0., ty));
    float pxT = uS/1280.;
    float yb = Y - li, bd = min(abs(yb - wave(u, li)), abs(yb - 1. - wave(u, li + 1.)))*uS*AR;
    float groove = exp(-bd*bd/(2.*pow(uS*.0035, 2.)));
    h0 -= groove*.25; alb *= 1. - groove*.55;
    // линия скола: узкая тёмная щель с рваным краем
    float rough = .6 + .8*vnoise(w*900.);
    h0 -= line*.6*rough; alb *= 1. - line*.88;
    // эрозия: край проседает, светлеет свежим сколом и сыплется песком
    h0 -= sink*.7; alb = mix(alb, alb*.45, dark*.6);
    float sand = step(.8, hash(floor(px/1.6) + floor(uT*14.)))*dark;
    alb += vec3(.18, .16, .13)*sand*.5;
    vec3 N = normalize(vec3(-(hr2 - hl + sink*.0)*uHs/(2.*pxT), -(hd - hu)*uHs/(2.*pxT), 1.));
    // мелкая фактура — по самой картинке, она вдвое подробнее карты рельефа
    { float e = 1./2560., l1 = dot(colS(s, clamp(uvc - vec2(e, 0.), .001, .999)), vec3(.34)), l2 = dot(colS(s, clamp(uvc + vec2(e, 0.), .001, .999)), vec3(.34)), l3 = dot(colS(s, clamp(uvc - vec2(0., e/AR), .001, .999)), vec3(.34)), l4 = dot(colS(s, clamp(uvc + vec2(0., e/AR), .001, .999)), vec3(.34)); N = normalize(N + vec3(l1 - l2, l3 - l4, 0.)*(1.5 - .9*riv)); }
    vec3 P = vec3(px, h0*uHs);
    vec3 Lv = uLight - P; float dist = length(Lv); vec3 Ld = Lv/dist;
    float R = .5*max(uRes.x, uRes.y);
    float dxy = length(uLight.xy - px);
    float att = pow(clamp(1. - dxy/(R*1.15), 0., 1.), 1.7)*(1./(1. + dist*dist/(R*R*.55)));
    float sh = 1.; vec2 dir = normalize(uLight.xy - px + 1e-4); float lz = Ld.z/max(length(Ld.xy), 1e-3);
    for (int k = 1; k <= 7; k++){
      float st = float(k)*float(k)*1.6*pxT; vec2 pp = px + dir*st;
      vec2 uvk = vec2((pp.x + uOffX)/uS, (uScroll + pp.y/(uS*AR)) - li);
      float hk = hgt(s, li, clamp(uvk, .002, .998))*uHs; float rz = P.z + st*lz;
      sh = min(sh, clamp(1. - (hk - rz)/(uHs*.18), 0., 1.));
    }
    float diff = max(dot(N, Ld), 0.);
    vec3 Hh = normalize(Ld + vec3(0., 0., 1.));
    float lum = dot(alb, vec3(.3, .55, .15));
    float gm = glS(s)*(.25 + .75*(1. - smoothstep(.0, .25, lum)));
    float spec = pow(max(dot(N, Hh), 0.), 48.)*gm;
    float cr = 1. - smoothstep(0., .42, dxy/R);                                       // в сердце луча свет белее, к краю — теплее
    vec3 lamp = mix(vec3(1., .80, .56), vec3(1., .95, .84), cr)*(1. + .35*cr)*(1. - .86*uUv) + vec3(.10, .035, .30)*uUv;
    // искры: у каждой чешуйки слюды и грани кварца свой наклон — вспыхивают по одной, когда луч проходит под их углом
    float gk = v3S(s, uGt).x, glint = 0.;
    if (gk > .01){ vec2 gi = floor(w*1500.); float g1 = hash(gi), g2 = hash(gi + 17.3), g3 = hash(gi + 5.7); vec3 gn = normalize(N + vec3(g1 - .5, g2 - .5, 0.)*1.5); glint = step(.78, g3)*pow(max(dot(gn, Hh), 0.), 260.)*gk*(.35 + 1.3*smoothstep(.06, .5, lum)); }
    float wsp = riv*(pow(max(dot(normalize(N + vec3(0., (flow - .5)*.9, 0.)), Hh), 0.), 60.)*1.4 + .05*flow);
    float day = uDay*.3*exp(-max(Y, 0.)*5.);
    vec3 amb = vec3(.050, .055, .068)*(.75 + .45*N.x*.4 - .35*N.y) + vec3(.62, .66, .72)*day*(.55 + .45*N.y*-1.);
    // свет живого мира из пролома: мягкий, рассеянный, растёт с размером пролома
    vec3 sky = vec3(.95, .9, .78)*(lit*.55 + uOpen*.12);
    rockC = alb*(amb*(1. - .6*uUv) + sky + lamp*diff*att*2.25*sh) + lamp*(spec*1.4 + wsp)*att*sh + lamp*glint*att*(.3 + .7*sh)*5.;
    if (uUv > .001){ // ультрафиолет: светится сам минерал, рельеф и тени почти не важны
      vec4 M = s < .5 ? uM0 : s < 1.5 ? uM1 : uM2; float mx = max(alb.r, max(alb.g, alb.b)), mn = min(alb.r, min(alb.g, alb.b)), sat = (mx - mn)/max(mx, .02), pale = smoothstep(.10, .55, lum)*(1. - smoothstep(.25, .60, sat)), at2 = pow(clamp(1. - dxy/(R*1.05), 0., 1.), 1.5);
      vec3 em = M.rgb*M.a*pale*(.55 + .75*vnoise(w*38.))*(.5 + lum);
      if (abs(li - uFz.x) < .5){ vec2 q = (uvc - uFz.yz)/vec2(uFz.w*.60, uFosHa*1.18); float zn = 1. - smoothstep(.62, 1.05, length(q)); em += uFc*zn*(.10 + 1.5*smoothstep(.03, .42, lum))*(.65 + .5*h0); }
      rockC += em*at2*uUv*1.5; }
  }
  col = rockC/(1. + rockC*.55);
  vec2 sc = px/uRes - .5; col *= 1. - .45*dot(sc*vec2(1.1, 1.), sc*vec2(1.1, 1.));
  float a = 1. - gone;
  // камень — непрозрачный; в проломе — прозрачно, у края лёгкая тень толщины стены (premultiplied)
  gl_FragColor = vec4(pow(col, vec3(1./2.2))*a, a + gone*.7*occ*occ);
}`;
// плиты, падающие со стены: каждая грань освещена в JS (aK), лицевая грань несёт отпечаток окаменелости
const VSC = `attribute vec2 aP; attribute vec2 aT; attribute float aK; attribute float aSide; uniform vec2 uRes; varying vec2 vT; varying float vK, vSide;
void main(){ vT = aT; vK = aK; vSide = aSide; gl_Position = vec4(aP.x/uRes.x*2. - 1., 1. - aP.y/uRes.y*2., 0., 1.); }`;
const FSC = `precision mediump float; uniform sampler2D uTex, uF, uHt; uniform vec4 uFos; uniform float uFosHa, uHasF; varying vec2 vT; varying float vK, vSide;
const float AR = ${AR.toFixed(6)};
void main(){
  vec3 a = pow(texture2D(uTex, vT).rgb, vec3(2.2));
  if (uHasF > .5 && vSide < .5){ vec2 f = vec2((vT.x - uFos.y)/uFos.w + .5, (vT.y - uFos.z)/(uFos.w*uFosHa/AR) + .5);
    if (f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1.){ vec4 F = texture2D(uF, f); a = mix(a, a*vec3(.34, .3, .26)*(.55 + 1.1*F.r), F.a*.92); } }
  if (vSide > .5) a = mix(a, vec3(dot(a, vec3(.33))), .35)*.8;     // свежий скол: тусклее, серее
  else { vec2 e = vec2(2./1280., 2./714.); float h = texture2D(uHt, vT).r;
    float hb = .25*(texture2D(uHt, vT + vec2(e.x, 0.)).r + texture2D(uHt, vT - vec2(e.x, 0.)).r + texture2D(uHt, vT + vec2(0., e.y)).r + texture2D(uHt, vT - vec2(0., e.y)).r);
    float gy = texture2D(uHt, vT - vec2(0., e.y)).r - texture2D(uHt, vT + vec2(0., e.y)).r;
    a *= clamp(.8 + (h - hb)*3. + gy*1.5, .35, 1.5); }               // рельеф той же породы, что на стене
  vec3 c = a*vK; c = c/(1. + c*.55); gl_FragColor = vec4(pow(c, vec3(1./2.2)), 1.); }`;
function prog(vs, fs){
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
}
const P1 = prog(VS, FS), P2 = prog(VSC, FSC);
const U1 = {}; ["uRes","uS","uOffX","uScroll","uBase","uN","uHs","uDay","uDpr","uLight","uGl","uC0","uC1","uC2","uH0","uH1","uH2","uF","uP","uId","uSt","uFos","uFosHa","uLook","uGt","uWt","uM0","uM1","uM2","uFz","uFc","uTm","uUv","uMode","uT","uBack","uOpen","uAll","uO","uReg","uPan","uPar"].forEach(k => U1[k] = gl.getUniformLocation(P1, k));
const U2 = {}; ["uRes","uTex","uF","uHt","uFos","uFosHa","uHasF"].forEach(k => U2[k] = gl.getUniformLocation(P2, k));
const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
const slabBuf = gl.createBuffer();
function tex(img, nearest){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  const f = nearest ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const black = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0])); return t; })();
// состояние плит: 512 × 1, R = 255 — плита ушла
const stData = new Uint8Array(NSL*4), stTex = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NSL, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, stData);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST));
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); return t; })();
let idTex = black;

// ---- состояние ----
let W = 0, H = 0, DPR = 1, S = 1, offX = 0;
let cur = 0, scroll = 0, sFrom = 0, sTo = 0, sT = 1, sDur = 1.7;
const ptr = { x: 0, y: 0, tx: 0, ty: 0, seen: false, lastMove: 0 };
let crk = null;                 // { mode, t, O:[u,y], slabs, back, region }
let panoOn = false, panX = 0, panY = 0;
const puffs = [], grains = [], crumbs = [], motes = [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let way = "slab", dbgPause = false, tool = "lamp", uvK = 0, thK = 0, thA = .4, panLX = 0, panLY = 0;   // v215: инструмент в руке

function size(){
  DPR = Math.min(1.5, devicePixelRatio || 1); W = box.clientWidth || innerWidth; H = box.clientHeight || innerHeight;
  cv.width = W*DPR | 0; cv.height = H*DPR | 0; fx.width = W*DPR | 0; fx.height = H*DPR | 0;
  S = Math.max(W*1.1, H*.86/AR);
  if (!ptr.seen){ ptr.x = ptr.tx = W*.62; ptr.y = ptr.ty = H*.48; }
  sTo = targetScroll(cur); if (sT >= 1) scroll = sTo;
}
const vis = () => H/(S*AR);
const port = () => W < 760;
// на телефоне низ закрывает карточка — окаменелость стоит посередине свободного места (v219: где бы ни был край листа)
const midY = () => SHEET.on ? (60 + Math.max(SHEET.y, H*.44))/2/H : .24;
const targetScroll = k => { if (k < 0) return -.02; const F = L[k].fos, c = port() ? (F ? k + F.v - vis()*midY() : k + .5 - vis()*midY()) : k + .5 - vis()/2; return Math.max(-.02, Math.min(L.length - vis() + .02, c)); };
// координаты: стена (ширины) ↔ экран (px)
const toScr = (wu, wy) => [wu*S - offX, (wy/AR - scroll)*S*AR];

const $ = id => document.getElementById(id);
const cb = { fossil: null, opened: null, closed: null };
function go(k, now){
  if (crk){ crk = null; panoOn = false; trickles.length = 0; puffs.length = grains.length = debris.length = 0; }
  const kk = Math.max(-1, Math.min(L.length - 1, k)); ensure(Math.max(0, kk));
  cur = Math.max(0, kk); sFrom = scroll; sTo = targetScroll(kk); hover(-1, -1);
  if (now){ scroll = sTo; sT = 1; } else { sT = 0; sDur = Math.min(3.4, 1.5 + .12*Math.abs(sTo - sFrom)); }
}
addEventListener("sheet", () => { if (!SHEET.on || !box.classList.contains("open") || cur < 0) return; const q = targetScroll(cur); if (Math.abs(q - sTo) < .004) return; sFrom = scroll; sTo = q; sT = 0; sDur = .7; });
// пласты грузятся по мере спуска: текущий и по одному соседу
const LOADS = {};
function load(E){ if (LOADS[E.id]) return LOADS[E.id];
  return LOADS[E.id] = Promise.all([loadImg(`${E.dir}${E.id}.webp`).then(i => { IMG[E.id] = i; TX[E.id] = tex(i); }), loadImg(`${E.dir}${E.id}_h.webp`).then(i => { IMG[E.id + "_h"] = i; TX[E.id + "_h"] = tex(i); })]); }
function ensure(k){ for (let j = k - 1; j <= k + 2; j++) if (L[j]) load(L[j]); }

// ---- окаменелость ----
function fosScreen(){
  const E = L[cur]; if (!E.fos) return null; const F = E.fos;   // область наведения
  const [x, y] = toScr(F.u, (cur + F.v)*AR);
  return { x, y, w: F.w*S, h: F.w*(F.ha || .5)*S };
}
// ---- карта плит: слои по рельефу картинки, вертикальные трещины-отдельности ----
const IMG = {}, PIX = {};
function pix(id){ if (PIX[id]) return PIX[id];
  if (!IMG[id]) return { d: new Uint8ClampedArray(256*143*4).fill(128), Lm: new Float32Array(256*143).fill(128), med: 128 };   // ещё не загружен
  const c = document.createElement("canvas"); c.width = 256; c.height = 143; const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(IMG[id], 0, 0, 256, 143); const d = x.getImageData(0, 0, 256, 143).data; const Lm = new Float32Array(256*143);
  for (let i = 0; i < Lm.length; i++) Lm[i] = d[i*4]*.3 + d[i*4 + 1]*.55 + d[i*4 + 2]*.15;
  const srt = [...Lm].sort((a, b) => a - b); return PIX[id] = { d, Lm, med: srt[srt.length >> 1] }; }
const lumMed = id => pix(id).med;
const pAt = (id, u, v) => { const P = pix(id), x = Math.max(0, Math.min(255, u*256 | 0)), y = Math.max(0, Math.min(142, v*143 | 0)); return y*256 + x; };
function lum(id, cu, cv){ const P = pix(id); let s = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++){ s += P.Lm[pAt(id, cu + i*.008, cv + j*.01)]; n++; } return s/n; }
function avgRgb(id, cu, cv){ const P = pix(id), k = pAt(id, cu, cv)*4; return [P.d[k], P.d[k + 1], P.d[k + 2]]; }
const BED = {};
function bedding(id){ if (BED[id]) return BED[id];
  // где в картинке границы слоёв: строки с самым сильным перепадом рельефа
  const im = IMG[id + "_h"], c = document.createElement("canvas"); c.width = 320; c.height = 179;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 320, 179); const d = x.getImageData(0, 0, 320, 179).data;
  const prof = new Float32Array(179);
  for (let y = 1; y < 178; y++){ let s = 0; for (let i = 0; i < 320; i++){ s += Math.abs(d[((y + 1)*320 + i)*4] - d[((y - 1)*320 + i)*4]); } prof[y] = s/320; }
  const sm = prof.map((v, i) => (prof[i - 1] || v)*.25 + v*.5 + (prof[i + 1] || v)*.25);
  const sorted = [...sm].sort((a, b) => a - b), thr = sorted[(sorted.length*.62) | 0], peaks = [];
  for (let y = 3; y < 176; y++) if (sm[y] > thr && sm[y] >= sm[y - 1] && sm[y] >= sm[y + 1] && sm[y] >= sm[y - 2] && sm[y] >= sm[y + 2]){
    if (!peaks.length || y - peaks[peaks.length - 1] > 7) peaks.push(y); }
  return BED[id] = peaks.map(y => y/179);
}
// v223: чтение картинок с видеокарты — заранее, пока стена спокойна: раньше оно приходилось на миг раскола, и кадр замирал
let prepT = 0;
function prep(now){
  if (crk || sT < 1 || now < prepT || cur < 0) return; prepT = now + 260;
  const go = () => { if (crk || !active) return; for (const j of [cur, cur + 1, cur - 1]) if (L[j] && IMG[L[j].id] && !PIX[L[j].id]){ pix(L[j].id); return; } const id = L[cur].id; if (IMG[id + "_h"] && !BED[id]){ bedding(id); return; } prepT = now + 1500; };
  window.requestIdleCallback ? requestIdleCallback(go, { timeout:500 }) : go();
}
function buildSlabs(){
  const E = L[cur], F0 = E.fos || { u:.62, v:.5 }, O = [F0.u, (cur + F0.v)*AR];
  // область: весь экран с запасом
  const x0 = offX/S - .04, x1 = (offX + W)/S + .04, y0 = scroll*AR - .04, y1 = (scroll + vis())*AR + .04;
  // границы слоёв: из рельефа картинки в своём пласте, в соседних — через 3,5–6 % ширины
  const beds = bedding(E.id).map(v => (cur + v)*AR);
  const ys = [y0]; let y = y0;
  while (y < y1){ const nb = beds.find(b => b > y + .022 && b < y + .09); y = nb != null ? nb : y + .035 + Math.random()*.03; ys.push(Math.min(y, y1 + .02)); }
  const slabs = [];
  for (let r = 0; r < ys.length - 1; r++){
    const ya = ys[r], yb = ys[r + 1], bh = yb - ya;
    // вертикальные трещины: ломаные из трёх точек, наклон и изгиб случайны
    const js = []; let x = x0 - Math.random()*.05;
    while (x < x1 + .05){ const sl = (Math.random() - .5)*bh*.6, mid = (Math.random() - .5)*bh*.35; js.push([[x + sl/2, ya], [x + mid, (ya + yb)/2 + (Math.random() - .5)*bh*.3], [x - sl/2, yb]]); x += Math.max(.035, bh*(1.3 + Math.random()*2.6)); }
    js.push([[x, ya], [x, (ya + yb)/2], [x, yb]]);                 // последняя трещина — за правым краем области, чтобы ряд был закрыт
    for (let k = 1; k < js.length; k++) for (let q = 0; q < 3; q++) js[k][q][0] = Math.max(js[k][q][0], js[k - 1][q][0] + .012);   // соседние трещины не пересекаются
    for (let k = 0; k < js.length - 1; k++){
      const a = js[k], b = js[k + 1];
      const poly = [a[0], b[0], b[1], b[2], a[2], a[1]];
      const cx = poly.reduce((s, p) => s + p[0], 0)/6, cy = poly.reduce((s, p) => s + p[1], 0)/6;
      const lay = L[Math.max(0, Math.min(L.length - 1, Math.floor(cy/AR)))];
      const soft = lay.soft === "all" || lay.soft === "shale" || ((lay.soft === "dark" || lay.soft === "cube") && lum(lay.id, cx, cy/AR - Math.floor(cy/AR), poly) < lumMed(lay.id)*.93);
      if (!soft){ slabs.push({ poly, cx, cy, d: Math.hypot(cx - O[0], cy - O[1]), th: bh*(.35 + Math.random()*.25), r: Math.random() }); continue; }
      // мягкая порода: сланец — тонкие чешуи, уголь — кубики по кливажу, грунт — комья
      const kind = lay.soft === "dark" || lay.soft === "shale" ? "flake" : lay.soft === "cube" ? "cube" : "lump";
      const wq = Math.hypot(b[0][0] - a[0][0], b[0][1] - a[0][1]);
      const rows = kind === "flake" ? 2 + (Math.random()*2 | 0) : kind === "cube" ? Math.max(1, Math.round(bh/.022)) : 2;
      const cols = kind === "flake" ? Math.max(2, Math.round(wq/(bh*.7))) : Math.max(2, Math.round(wq/(bh/rows)));
      const G = [];
      for (let i = 0; i <= rows; i++){ G.push([]); for (let j = 0; j <= cols; j++){
        const t = i/rows, u = j/cols, top = [a[0][0] + (b[0][0] - a[0][0])*u, a[0][1] + (b[0][1] - a[0][1])*u], bot = [a[2][0] + (b[2][0] - a[2][0])*u, a[2][1] + (b[2][1] - a[2][1])*u];
        let px = top[0] + (bot[0] - top[0])*t, py = top[1] + (bot[1] - top[1])*t;
        if (i > 0 && i < rows) py += (Math.random() - .5)*bh/rows*.35;
        if (j > 0 && j < cols) px += (Math.random() - .5)*wq/cols*(kind === "cube" ? .15 : .45);
        G[i].push([px, py]); } }
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++){
        const pp = [G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]];
        const qx = pp.reduce((s, p) => s + p[0], 0)/4, qy = pp.reduce((s, p) => s + p[1], 0)/4;
        slabs.push({ poly: pp, cx: qx, cy: qy, d: Math.hypot(qx - O[0], qy - O[1]), th: (bh/rows)*(kind === "cube" ? .9 : .45)*(.7 + Math.random()*.5), r: Math.random(), soft: kind });
      }
    }
  }
  const dmax = Math.max(...slabs.map(s => s.d));
  slabs.length = Math.min(slabs.length, NSL - 1);
  slabs.forEach((s, i) => { s.id = i + 1;
    // порядок: сначала плита с окаменелостью, дальше волна наружу; дальние идут чаще
    s.td = .7 + 3.1*Math.pow(s.d/dmax, .75) + s.r*.35*(.4 + s.d/dmax);
    s.alpha = 2.5 + Math.random()*4;                   // как быстро опрокидывается
    s.slide = s.cy > O[1] + .05 && Math.random() < .5; // нижние чаще сползают, чем опрокидываются
    s.vx = (s.cx - O[0])*(120 + Math.random()*160)*(1/Math.max(.05, s.d)); s.vz = 70 + Math.random()*150; s.roll = (Math.random() - .5)*2.2;
    s.layer = Math.max(0, Math.min(L.length - 1, Math.floor(s.cy/AR)));
    if (s.soft){ s.alpha = .5 + Math.random()*1.5; s.slide = Math.random() < .7; s.roll = (Math.random() - .5)*7; s.vx *= .5; s.vz *= .6; s.td += (Math.random() - .3)*.25; }
    s.rgb = avgRgb(L[s.layer].id, s.cx, s.cy/AR - s.layer);
    s.state = 0; });
  // растр номеров плит: заливка цветом-номером, края — чёрной линией скола
  const rw = x1 - x0, rh = y1 - y0, MW = 1600, MH = Math.round(MW*rh/rw);
  const c = document.createElement("canvas"); c.width = MW; c.height = MH; const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#000"; g.fillRect(0, 0, MW, MH);
  const mx = p => [(p[0] - x0)/rw*MW, (p[1] - y0)/rh*MH];
  for (const s of slabs){ g.fillStyle = `rgb(${s.id % 256},${s.id >> 8},${(s.id*37 + 11) % 256})`; g.beginPath(); s.poly.forEach((p, i) => { const [X, Y] = mx(p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); }
  g.strokeStyle = "#000"; g.lineWidth = 2.4; g.lineJoin = "round";
  for (const s of slabs){ g.beginPath(); s.poly.forEach((p, i) => { const [X, Y] = mx(p); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.stroke(); }
  // сглаженные края заливки дают «чужие» номера — по контрольному синему каналу превращаем их в линию скола
  const im = g.getImageData(0, 0, MW, MH), D = im.data;
  for (let i = 0; i < D.length; i += 4){ const id = D[i] + D[i + 1]*256; if (id === 0 || D[i + 2] !== (id*37 + 11) % 256 || id > slabs.length){ D[i] = D[i + 1] = D[i + 2] = 0; } }
  g.putImageData(im, 0, 0);
  if (idTex !== black) gl.deleteTexture(idTex);
  idTex = tex(c, true);
  stData.fill(0); gl.bindTexture(gl.TEXTURE_2D, stTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NSL, 1, gl.RGBA, gl.UNSIGNED_BYTE, stData);
  return { slabs, region: [x0, y0, rw, rh], O };
}
const CRACK_DUR = 2.5;
function breakRock(){
  const E = L[cur]; if (crk || !TX[E.id]) return false;
  const F0 = E.fos || { u:.62, v:.5 }, O = [F0.u, (cur + F0.v)*AR];
  crk = { mode: "slab", t: 0, back: 0, O, slabs: [], region: [0, 0, 1, 1] };
  Object.assign(crk, buildSlabs());
  // v147: раскол и его пыль укладываются в 2,5 с — естественная длительность (~5 с) сжимается одним множителем времени
  crk.lastT = Math.max(...crk.slabs.map(s => s.td)) + .4; crk.sp = Math.max(1, (crk.lastT + .6)/CRACK_DUR);
  const [fx_, fy_] = toScr(O[0], O[1]); ptr.tx = fx_; ptr.ty = fy_; hover(-1, -1);
  return true;
}
function closePano(){
  if (!crk){ crk = { mode: "slab", t: 99, back: .0001, O: [.62, (cur + .5)*AR], slabs: [], region: [0, 0, 1, 1] }; }
  else if (crk.back) return;
  crk.back = .0001; panoOn = false; trickles.length = 0;
}

// ---- плиты в 3D ----
// камера перед стеной; z — к зрителю. Плита: лицевой многоугольник на стене + толщина в глубину.
function project(x, y, z){ const D = Math.max(W, H)*1.25, f = D/Math.max(40, D - z); return [W/2 + (x - W/2)*f, H/2 + (y - H/2)*f]; }
function slabMesh(s, tau, out){
  const n = s.poly.length;
  // точки на экране в момент отрыва (z = 0 — лицевая грань стены)
  const P = s.poly.map(p => toScr(p[0], p[1]));
  const by = Math.max(...P.map(p => p[1])), px = P.reduce((a, p) => a + p[0], 0)/n, py = P.reduce((a, p) => a + p[1], 0)/n;
  const th = s.th*S;
  let th0 = 0, jit = 0;
  th0 = s.slide ? .25*s.alpha*tau*tau*.25 : .5*s.alpha*tau*tau;
  const free = Math.max(0, tau - (s.slide ? .05 : .32));
  const dy = .5*4200*free*free, dz = s.vz*free + (tau > 0 ? 30*tau : 0), dx = s.vx*free;
  const roll = s.roll*free;
  const cr = Math.cos(roll), sr = Math.sin(roll), ct = Math.cos(th0), st = Math.sin(th0);
  const jx = (Math.random() - .5)*jit, jy = (Math.random() - .5)*jit;
  const T = (x, y, z) => {                                   // поворот вокруг нижней кромки, затем крен и падение
    let yy = y - by, zz = z; const y2 = yy*ct + zz*st, z2 = -yy*st + zz*ct; yy = y2; zz = z2;   // верх плиты уходит к зрителю
    let xx = x - px, yy2 = yy + by - py; const x3 = xx*cr - yy2*sr, y3 = xx*sr + yy2*cr;
    return [x3 + px + dx + jx, y3 + py + dy + jy, zz + dz]; };
  const F = P.map(p => T(p[0], p[1], 0)), B = P.map(p => T(p[0], p[1], -th));
  const uvs = s.poly.map(p => [p[0], p[1]/AR - s.layer]);
  const lamp = [ptr.x, ptr.y, Math.max(W, H)*.24], R = .5*Math.max(W, H);
  const cam = [W/2, H/2, Math.max(W, H)*1.25];
  const shade = (A, Bv, C) => {                              // освещение грани фонарём + свет из пролома
    const u = [Bv[0] - A[0], Bv[1] - A[1], Bv[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let nx = u[1]*v[2] - u[2]*v[1], ny = u[2]*v[0] - u[0]*v[2], nz = u[0]*v[1] - u[1]*v[0]; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const c = [(A[0] + Bv[0] + C[0])/3, (A[1] + Bv[1] + C[1])/3, (A[2] + Bv[2] + C[2])/3];
    const vis = (cam[0] - c[0])*nx + (cam[1] - c[1])*ny + (cam[2] - c[2])*nz;
    if (vis < 0){ nx = -nx; ny = -ny; nz = -nz; }
    let lx = lamp[0] - c[0], ly = lamp[1] - c[1], lz = lamp[2] - c[2]; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
    const dxy = Math.hypot(lamp[0] - c[0], lamp[1] - c[1]);
    const att = Math.pow(Math.max(0, 1 - dxy/(R*1.15)), 1.7)/(1 + ll*ll/(R*R*.55));
    const diff = Math.max(0, nx*lx + ny*ly + nz*lz);
    return { k: .05 + diff*att*1.7 + (crk ? crk.open : 0)*.16*(.5 + .5*Math.max(0, -ny)), vis };
  };
  const tri = (a, b, c, ta, tb, tc, k, side) => { const A = project(...a), Bp = project(...b), C = project(...c);
    out.push(A[0], A[1], ta[0], ta[1], k, side, Bp[0], Bp[1], tb[0], tb[1], k, side, C[0], C[1], tc[0], tc[1], k, side); };
  const fc = F.reduce((a, p) => [a[0] + p[0]/n, a[1] + p[1]/n, a[2] + p[2]/n], [0, 0, 0]);
  const bc = B.reduce((a, p) => [a[0] + p[0]/n, a[1] + p[1]/n, a[2] + p[2]/n], [0, 0, 0]);
  const tcen = uvs.reduce((a, p) => [a[0] + p[0]/n, a[1] + p[1]/n], [0, 0]);
  const faces = [];
  // боковые грани — свежий скол, текстура сдвинута вглубь слоя
  const dv = s.th/AR;
  for (let i = 0; i < n; i++){ const j = (i + 1) % n, sh = shade(F[i], F[j], B[j]);
    const zc = (F[i][2] + F[j][2] + B[i][2] + B[j][2])/4;
    faces.push({ z: zc, draw: o => { tri(F[i], F[j], B[j], uvs[i], uvs[j], [uvs[j][0], uvs[j][1] + dv], sh.k*.8, 1); tri(F[i], B[j], B[i], uvs[i], [uvs[j][0], uvs[j][1] + dv], [uvs[i][0], uvs[i][1] + dv], sh.k*.8, 1); } }); }
  const shF = shade(F[0], F[1], F[2]), shB = shade(B[0], B[2], B[1]);
  faces.push({ z: bc[2], draw: () => { for (let i = 0; i < n; i++){ const j = (i + 1) % n; tri(bc, B[i], B[j], tcen, uvs[i], uvs[j], shB.k*.7, 1); } } });
  faces.push({ z: fc[2], draw: () => { for (let i = 0; i < n; i++){ const j = (i + 1) % n; tri(fc, F[i], F[j], tcen, uvs[i], uvs[j], shF.k, 0); } } });
  faces.sort((a, b) => a.z - b.z).forEach(f => f.draw());
  return { y: Math.min(...F.map(p => project(...p)[1])), z: fc[2], sx: px + dx, sy: by + dy };
}
function drawSlabs(list){
  // дальние — первыми
  list.sort((a, b) => (a.zs || 0) - (b.zs || 0));
  gl.useProgram(P2); gl.uniform2f(U2.uRes, W, H);
  const aP = gl.getAttribLocation(P2, "aP"), aT = gl.getAttribLocation(P2, "aT"), aK = gl.getAttribLocation(P2, "aK"), aS = gl.getAttribLocation(P2, "aSide");
  gl.bindBuffer(gl.ARRAY_BUFFER, slabBuf);
  [aP, aT, aK, aS].forEach(a => gl.enableVertexAttribArray(a));
  gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 24, 8);
  gl.vertexAttribPointer(aK, 1, gl.FLOAT, false, 24, 16); gl.vertexAttribPointer(aS, 1, gl.FLOAT, false, 24, 20);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, black); gl.uniform1i(U2.uF, 1);
  gl.uniform4f(U2.uFos, -10, 0, 0, 1); gl.uniform1f(U2.uFosHa, .5);
  for (const s of list){
    const d = []; const r = slabMesh(s, crk.t - s.td, d); s.zs = r.z; s.out = r.y > H + 40 || r.z > Math.max(W, H)*1.25*.8;
    if (s.out) continue;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX[L[s.layer].id]); gl.uniform1i(U2.uTex, 0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX[L[s.layer].id + "_h"]); gl.uniform1i(U2.uHt, 2);
    gl.uniform1f(U2.uHasF, 0);
    gl.drawArrays(gl.TRIANGLES, 0, d.length/6);
  }
  [aP, aT, aK, aS].forEach(a => gl.disableVertexAttribArray(a));
}

// ---- ввод: координаты в главе; колесо и стрелки обрабатывает сама глава ----
const rel = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const onUI = e => e.target && e.target.closest && e.target.closest(".time-in,.bio-col,.bio-det,button,a,input,.bio-fold");
box.addEventListener("pointermove", e => { if (!active || (e.target.closest && e.target.closest(".bio-det"))) return; const [x, y] = rel(e); ptr.tx = x; ptr.ty = y; ptr.seen = true; ptr.lastMove = performance.now(); hover(onUI(e) ? -1 : x, y); });
box.addEventListener("pointerdown", e => { if (!active || onUI(e)) return; const [x, y] = rel(e); ptr.tx = x; ptr.ty = y; ptr.seen = true; ptr.lastMove = performance.now();
  if (tool === "acid" && !crk){ e.stopPropagation(); acidDrop(x, y); return; }
  if (onFossil(x, y) && cb.fossil){ e.stopPropagation(); cb.fossil(); } }, true);
addEventListener("resize", () => { if (active) size(); });
function onFossil(x, y){
  if (crk) return false; const r = fosScreen(); if (!r) return false;
  const dx = (x - r.x)/(r.w*.5), dy = (y - r.y)/(r.h*.5); return dx*dx + dy*dy < .8;
}
const hov = document.createElement("div"); hov.className = "bio-strata-hov"; box.insertBefore(hov, before);
function hover(x, y){
  const on = x >= 0 && tool !== "acid" && tool !== "loupe" && onFossil(x, y);
  box.classList.toggle("bio-strata-pt", on);
  if (on){ const E = L[cur]; hov.innerHTML = `<b>${E.fos.nm}</b> · ${E.fos.what}<br>нажмите, чтобы оживить`; hov.style.left = x + "px"; hov.style.top = y + "px"; }
  hov.style.opacity = on ? 1 : 0;
}

// ---- метки на стене ----
const pins = document.createElement("div"); pins.className = "bio-strata-pins"; box.insertBefore(pins, before);
function drawPins(){
  let html = "";
  if (!crk && active) L.forEach((E, k) => {
    if (E.pin){ const y = (k + E.pin.v - scroll)*S*AR; if (y > 20 && y < H - 20) html += `<div class="pin" style="top:${y - 7}px">${E.pin.t}</div>`; }
    if (GAPS[k]){ const y = (k - scroll)*S*AR; if (y > 30 && y < (W < 720 ? H*.55 : H - 30)) html += `<div class="gap" style="top:${y + 8}px">↓ ${GAPS[k]}</div>`; }
  });
  if (html !== pins._h){ pins.innerHTML = html; pins._h = html; }
}

// ---- v215 · лупа: шлиф породы в поляризованном свете ----
// Не фотография: рисунок построен по правилам оптики. Цвет зерна — интерференция: разность хода Γ (нм) → sin²(πΓ/λ) для красного, зелёного
// и синего; при повороте столика каждое зерно четырежды гаснет — sin²2θ.
const FST = `precision highp float; uniform vec2 uRes, uC, uW; uniform float uRr, uK, uAn, uTy, uSd; 
float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 19.19)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
float fb(vec2 p){ return .5*vn(p) + .28*vn(p*2.1 + 3.) + .15*vn(p*4.3 + 7.) + .07*vn(p*8.9); }
vec3 ml(float G){ vec3 s = sin(3.14159*G/vec3(650., 548., 455.)); return s*s; }
float ex(float a){ float s = sin(2.*(a + uAn)); return .04 + .96*s*s; }
// ячейки Вороного: xy — номер зерна, z — расстояние до границы, w — до центра
vec4 vor(vec2 p, float j){ vec2 n = floor(p), f = fract(p), mg, mr; float md = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), r = g + .5 + (h2(n + g) - .5)*j - f; float d = dot(r, r); if (d < md){ md = d; mr = r; mg = g; } }
  float e = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 g = mg + vec2(float(x), float(y)), r = g + .5 + (h2(n + g) - .5)*j - f; if (dot(mr - r, mr - r) > .0001) e = min(e, dot(.5*(mr + r), normalize(r - mr))); } return vec4(n + mg, e, sqrt(md)); }
vec3 quartz(vec2 id, vec2 p, float g){ float a = h1(id + uSd)*3.14 + .35*vn(p*1.5 + id); return ml(60. + 230.*h1(id + 3.1)*g)*vec3(1.02, 1., .92)*ex(a); }
vec3 calcite(vec2 id, vec2 p){ float a = h1(id + uSd)*3.14, tw = step(.5, fract(dot(p, vec2(cos(a*3.), sin(a*3.)))*7.)); vec3 c = mix(vec3(.93, .84, .78), ml(2300. + 900.*h1(id + 7.)), .34); return c*(.22 + .78*ex(a + tw*.35*step(.6, h1(id + 9.)))); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d*clamp(dot(q, d)/dot(d, d), 0., 1.)); }
vec3 sand(vec2 p, vec3 cem, float sz, float srt){ vec2 q = p*sz + .35*vec2(vn(p*sz*1.4), vn(p*sz*1.4 + 9.)); vec4 v = vor(q, .72); float r = .045 + srt*h1(v.xy + 5.); vec3 c = quartz(v.xy, q, 1.); if (h1(v.xy + 21.) > .84){ float a = h1(v.xy)*3.1, t = step(.5, fract(dot(q, vec2(cos(a), sin(a)))*6.)); c = vec3(.62, .64, .68)*ex(a + t*.6); } c *= .86 + .2*vn(q*9.); return mix(cem*(.55 + .7*fb(p*sz*7.)), c, smoothstep(r, r + .035, v.z)); }
vec3 lime(vec2 p){ vec3 c = vec3(.46, .38, .30)*(.55 + .8*fb(p*22.)); vec4 v = vor(p*1.7 + 2., .55); vec2 r = p*1.7 + 2. - (v.xy + .5); float k = h1(v.xy + uSd);
  if (k < .5){ float R = .30 + .10*h1(v.xy + 4.); vec2 o = (h2(v.xy) - .5)*.55, q = r - o; float d = length(q), a = atan(q.y, q.x); if (d < R){ float sh = .5 + .5*sin(d*95.), cr = ex(a - uAn*0.); vec3 oo = mix(vec3(.62, .50, .36), vec3(.98, .90, .74), sh*.6)*(.25 + .85*cr); if (d < R*.32) oo = quartz(v.xy + 2., p*3., 1.); c = mix(c, oo, smoothstep(R, R - .02, d)); } }
  else if (k < .78){ vec2 o = (h2(v.xy) - .5)*.5; float a0 = h1(v.xy + 1.)*6.28, R = .34 + .2*h1(v.xy + 6.); vec2 q = r - o + vec2(cos(a0), sin(a0))*R*.7; float d = abs(length(q) - R), an = atan(q.y, q.x), th = .045*(1. + .5*cos(an - a0)); float in1 = smoothstep(1.2, .9, abs(mod(an - a0 + 3.14, 6.283) - 3.14)); if (d < th) c = mix(c, calcite(floor(vec2(an*14., 3.)) + v.xy, p*6.)*1.1, smoothstep(th, th - .012, d)*in1); }
  else { vec2 o = (h2(v.xy) - .5)*.5, q = r - o; float d = length(q), R = .20 + .08*h1(v.xy + 3.); if (d < R){ float a = atan(q.y, q.x); vec3 s = calcite(v.xy + 40., p*4.); s *= .75 + .35*step(.0, sin(a*5.))*step(.045, d); if (d < .045) s = vec3(.08); c = mix(c, s, smoothstep(R, R - .015, d)); } }
  vec4 w = vor(p*11., .9); return mix(c, calcite(w.xy, p*9.), .22*step(.62, vn(p*2.3 + 5.))*smoothstep(.0, .06, w.z)); }
vec3 chalk(vec2 p){ vec3 c = vec3(.10); for (int k = 0; k < 4; k++){ float fk = float(k); vec2 q = p*(1.5 + .22*fk) + fk*7.3, i = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = i + vec2(float(x), float(y)); if (h1(g + fk) < .30) continue; vec2 o = g + .5 + (h2(g) - .5)*.8, r = q - o; float a = h1(g + 2.)*3.14, el = .55 + .4*h1(g + 8.); r = vec2(r.x*cos(a) + r.y*sin(a), (-r.x*sin(a) + r.y*cos(a))/el); float d = length(r), R = .34 + .16*h1(g + 4.), an = atan(r.y, r.x), n = floor(16. + 14.*h1(g + 6.)); if (d < R){ float pet = .5 + .5*cos(an*n + d*9.), s = .42 + .30*pet*smoothstep(R*.32, R*.55, d) + .28*(r.y*.8 - r.x*.5)/R; s *= smoothstep(R*.18, R*.40, d)*.75 + .25; if (d < R*.36) s = .22 + .5*step(.7, abs(cos(an*2.)))*.6; float ed = smoothstep(R, R - .035, d); c = mix(c, vec3(s)*(.62 + .13*fk)*vec3(1., .99, .96)*1.35, ed); } else c *= 1. - .35*smoothstep(R + .09, R, d); } } return c; }
vec3 shale(vec2 p){ vec2 q = vec2(p.x, p.y + .05*vn(vec2(p.x*2., p.y*1.))); vec3 c = vec3(.17, .125, .085)*(.5 + 1.0*fb(q*vec2(5., 26.))); c *= .7 + .5*smoothstep(.35, .7, vn(vec2(q.x*.8, q.y*9.))); vec4 v = vor(q*vec2(5., 34.), .9); if (h1(v.xy + uSd) > .70) c = mix(c, ml(380. + 620.*h1(v.xy + 2.))*(.35 + .75*ex(.12*h1(v.xy) + .78)), .85*smoothstep(.06, .16, v.z)); vec4 w = vor(q*vec2(9., 14.) + 4., .9); if (h1(w.xy + 7.) > .86) c = mix(c, quartz(w.xy, q*9., 1.), smoothstep(.08, .16, w.z)); return c; }
vec3 coal(vec2 p){ float b = fb(vec2(p.x*1.1, p.y*7.)), b2 = vn(vec2(p.x*.7, p.y*17.)); vec3 c = mix(vec3(.030, .022, .020), vec3(.42, .11, .035), smoothstep(.50, .74, b)); c = mix(c, vec3(.60, .20, .05), .6*smoothstep(.66, .82, b2)); vec2 q = p*vec2(1.5, 6.5), i = floor(q); for (int x = -1; x <= 1; x++){ vec2 g = i + vec2(float(x), 0.); if (h1(g + uSd) < .55) continue; vec2 r = q - g - .5 - (h2(g) - .5)*vec2(.5, .4); float R = .30 + .15*h1(g + 3.), d = length(r*vec2(1., 1.15)); c = mix(c, vec3(1., .74, .16)*(.8 + .3*vn(q*8.)), smoothstep(R*.75, R*.55, d)*(1. - .85*smoothstep(.05, .015, abs(r.y))*step(abs(r.x), R*.55))); } return c; }
vec3 basalt(vec2 p){ vec4 v = vor(p*2.6, .9); float hh = h1(v.xy + uSd); vec3 c = hh > .42 ? ml(430. + 420.*h1(v.xy + 3.))*ex(h1(v.xy)*3.14)*1.05 : vec3(.05, .055, .05)*(1. + fb(p*30.)); c *= .8 + .35*vn(p*24.); c *= smoothstep(.0, .05, v.z)*.5 + .5;
  for (int k = 0; k < 3; k++){ float fk = float(k); vec2 q = p*(1.35 + .3*fk) + fk*5.1, i = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = i + vec2(float(x), float(y)); if (h1(g + fk*3.) < .42) continue; vec2 o = g + h2(g + fk), r = q - o; float a = h1(g + 9.)*3.14; r = vec2(r.x*cos(a) + r.y*sin(a), -r.x*sin(a) + r.y*cos(a)); float ln = .30 + .30*h1(g + 5.), wd = .045 + .05*h1(g + 6.); vec2 e = abs(r) - vec2(ln, wd); float d = max(e.x, e.y); if (d < 0.){ float tw = step(.5, fract(r.y/wd*1.6 + .2)); vec3 pl = vec3(.80, .83, .88)*ex(a + tw*.55); c = mix(c, pl, smoothstep(0., -.012, d)); } } } return c; }
vec3 meta(vec2 p, vec2 lp){ vec2 q = vec2(p.x*1.1, p.y*3.1 + .25*vn(vec2(p.x*2.2, p.y*3.))); q += .10*vec2(vn(q*7.), vn(q*7. + 4.)); vec4 v = vor(q, .85); vec3 c = quartz(v.xy, q*1.4, 1.); vec4 w = vor(q*4.2, .9); c = mix(c, quartz(w.xy, q*4., 1.), step(.62, h1(v.xy + 13.))); float ed = smoothstep(.07, .02, v.z); c = mix(c, ml(700. + 420.*vn(q*9.))*(.4 + .7*ex(.2)), ed*.85*step(.35, vn(vec2(q.x*2., q.y*1.3))));
  vec2 z = (lp - vec2(.18, .10))*vec2(1., 1.55); float d = max(abs(z.x)*.86 + abs(z.y)*.5, abs(z.y)) - .17; if (d < 0.) c = mix(ml(1500. + 260.*sin(d*170.))*vec3(1.05, .95, .85)*(.35 + .75*ex(.5)) + .10, c, smoothstep(-.012, 0., d)); c *= 1. - .75*smoothstep(.018, .004, abs(d)); return c; }
vec3 dolo(vec2 p){ vec2 q = p*2.9; q = vec2(q.x + q.y*.36, q.y); vec2 i = floor(q); vec3 c = vec3(.38, .31, .25)*(.6 + .7*fb(p*24.)); float best = -1.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = i + vec2(float(x), float(y)), o = g + .5 + (h2(g) - .5)*.55, r = q - o; float a = (h1(g + 2.) - .5)*.9; r = vec2(r.x*cos(a) + r.y*sin(a), -r.x*sin(a) + r.y*cos(a)); float R = .36 + .22*h1(g + 4.), d = R - max(abs(r.x), abs(r.y)), pr = h1(g + 11.); if (d > 0. && pr > best){ best = pr; vec3 s = calcite(g, p*5.)*vec3(1., .96, .90); s *= .62 + .38*smoothstep(.0, .22, d) - .28*smoothstep(R*.55, R*.95, d) + .12*sin(d*60.); c = mix(c*.5, s, smoothstep(0., .025, d)); } } return c; }
vec3 bif(vec2 p){ float y = p.y + .10*sin(p.x*1.3) + .05*vn(p*vec2(2., 3.)), b = vn(vec2(p.x*.35, y*4.2)) + .25*vn(vec2(p.x*3., y*15.)); vec4 v = vor(p*15., .9); vec3 j = quartz(v.xy, p*15., .85)*vec3(1., .80, .74); j = mix(j, vec3(.55, .07, .03), .42*smoothstep(.35, .75, fb(p*13.))); vec3 h = vec3(.018, .018, .022) + vec3(.30, .03, .015)*smoothstep(.70, .90, vn(p*34.)); vec3 c = mix(h, j, smoothstep(.50, .60, b)); vec4 w = vor(p*21., .95); return mix(c, h, smoothstep(.50, .60, b)*step(.88, h1(w.xy))*smoothstep(.10, .16, w.z)); }
vec3 peat(vec2 p){ vec3 c = vec3(.84, .70, .46)*(.72 + .42*fb(p*4.)); for (int k = 0; k < 7; k++){ float fk = float(k), a = -.7 + 1.4*h1(vec2(fk, uSd)); vec2 q = vec2(p.x*cos(a) + p.y*sin(a), -p.x*sin(a) + p.y*cos(a)); float d = abs(mod(q.y + 2.6*h1(vec2(fk, 2.)) + .10*sin(q.x*3. + fk), 2.6) - 1.3), w = .035 + .06*h1(vec2(fk, 5.)); if (d < w) c = mix(c, vec3(.50, .29, .11)*(.65 + .5*step(.12, fract(q.x*7.))*step(.012, abs(d - w*.55))), .75*smoothstep(w, w - .012, d)); }
  vec2 g = floor(p*1.35), f = fract(p*1.35) - .5; float k = h1(g + uSd); if (k > .30){ vec2 r = f - (h2(g) - .5)*.4; float a = h1(g + 3.)*6.28; r = vec2(r.x*cos(a) + r.y*sin(a), -r.x*sin(a) + r.y*cos(a)); float d; if (k > .66){ d = min(length(r*vec2(1., 1.25)) - .115, min(length((r - vec2(.13, .07))*vec2(1., 1.1)) - .085, length((r + vec2(.13, -.07))*vec2(1., 1.1)) - .085)); } else { float an = atan(r.y, r.x); d = length(r) - .125*(1. + .07*cos(an*3.)); if (abs(cos(an*1.5)) > .985 && length(r) > .085) d = .01; } vec3 pc = vec3(.93, .66, .22)*(.78 + .3*vn(r*60.)); c = mix(c, pc, .9*smoothstep(.0, -.012, d)); c *= 1. - .55*smoothstep(.012, .002, abs(d)); } return c; }
vec3 evap(vec2 p){ vec2 q = p*1.25, i = floor(q), f = fract(q); vec3 c = vec3(.012, .013, .018); float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); c += vec3(.20, .24, .32)*smoothstep(.030, .0, e); vec2 s = fract(p*13.) - .5; c += vec3(.30, .36, .46)*step(.80, h1(floor(p*13.)))*smoothstep(.02, .0, abs(max(abs(s.x), abs(s.y)) - .16 - .12*h1(floor(p*13.) + 2.)));
  float m = smoothstep(.02, .20, p.y*.8 + .55*(vn(p*1.3) - .5) - .10); vec4 v = vor(vec2(p.x*3.6 + p.y*2., p.y*1.5), .9), w = vor(p*6.5 + 3., .9); vec3 gy = vec3(.88, .89, .86)*ex(h1(v.xy)*3.1)*(.75 + .25*step(.5, fract(p.x*9. + p.y*6.))); vec3 an = ml(520. + 640.*h1(w.xy))*ex(h1(w.xy + 2.)*3.1)*1.1; return mix(c, mix(gy, an, step(.60, vn(p*1.7 + 8.)))*(.55 + .45*smoothstep(0., .05, v.z)), m); }
vec3 till(vec2 p){ vec3 c = vec3(.27, .20, .13)*(.45 + .95*fb(p*19.)); vec4 a = vor(p*8.5, .9); if (h1(a.xy + uSd) > .45) c = mix(c, quartz(a.xy, p*8., 1.), smoothstep(.10, .15, a.z)); vec4 b = vor(p*3.4 + 5., .9); if (h1(b.xy + 3.) > .60) c = mix(c, h1(b.xy + 8.) > .5 ? quartz(b.xy + 60., p*4., 1.) : calcite(b.xy, p*4.), smoothstep(.12, .16, b.z)); vec4 d = vor(p*1.1 + 9., .8); if (h1(d.xy + uSd + 2.) > .55){ vec3 r = basalt(p*2.4 + 20.); if (h1(d.xy + 1.) > .5) r = sand(p*1.6 + 4., vec3(.30, .16, .10), 5., .02); c = mix(c, r, smoothstep(.13, .17, d.z)); } return c; }
vec3 diat(vec2 p){ vec3 c = vec3(.13, .20, .27)*(.8 + .4*fb(p*5.)); for (int k = 0; k < 2; k++){ float fk = float(k); vec2 q = p*(1.15 + .55*fk) + fk*4.7, i = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = i + vec2(float(x), float(y)); float t = h1(g + uSd + fk); if (t < .34) continue; vec2 r = q - g - .5 - (h2(g) - .5)*.7; float a = h1(g + 2.)*3.14; r = vec2(r.x*cos(a) + r.y*sin(a), -r.x*sin(a) + r.y*cos(a)); if (t < .72){ float R = .24 + .16*h1(g + 5.), d = length(r), an = atan(r.y, r.x); if (d < R){ float ring = .5 + .5*cos(d*115.), rad = .5 + .5*cos(an*42.), s = .28 + .62*ring*mix(1., rad, smoothstep(.2, .8, d/R)); s += .7*smoothstep(R - .035, R - .012, d); c = mix(c, vec3(.76, .92, 1.)*s, .86); } } else { float ln = .42, wd = .085*sqrt(max(0., 1. - pow(r.x/ln, 2.))); if (abs(r.y) < wd){ float s = .35 + .5*step(.5, fract(r.x*34.)) + .7*smoothstep(.016, .004, abs(r.y)) + .5*smoothstep(wd - .022, wd, abs(r.y)); c = mix(c, vec3(.82, .94, 1.)*s, .88); } } } } return c; }
void main(){ vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), d = (px - uC)/uRr; float r = length(d); if (r > 1.) discard; vec2 e = d*(1. - .12*(1. - r*r)), p = vec2(e.x*cos(uAn*.5) - e.y*sin(uAn*.5), e.x*sin(uAn*.5) + e.y*cos(uAn*.5))*1.25 + uW; vec3 c;
  if (uTy < .5) c = sand(p, vec3(.30, .11, .06), 2.3, .03); else if (uTy < 1.5) c = lime(p); else if (uTy < 2.5) c = chalk(p); else if (uTy < 3.5) c = shale(p); else if (uTy < 4.5) c = coal(p); else if (uTy < 5.5) c = basalt(p); else if (uTy < 6.5) c = meta(p, p - uW); else if (uTy < 7.5) c = dolo(p); else if (uTy < 8.5) c = bif(p); else if (uTy < 9.5) c = peat(p); else if (uTy < 10.5) c = evap(p); else if (uTy < 11.5) c = till(p); else if (uTy < 12.5) c = diat(p); else c = sand(p, vec3(.44, .40, .34), 2.0, .012);
  c = pow(clamp(c, 0., 1.2), vec3(.88)); c *= 1. - .55*pow(r, 5.); c = mix(c, vec3(.02), .55*(smoothstep(.0035, .0, abs(d.x)) + smoothstep(.0035, .0, abs(d.y)))*step(r, .96));
  float rim = smoothstep(.955, .97, r); c = mix(c, mix(vec3(.72, .56, .30), vec3(.16, .11, .05), smoothstep(-.7, .8, d.y + d.x*.4)), rim); c += vec3(1., .96, .85)*.10*smoothstep(.5, .0, length(d - vec2(-.42, -.52))); gl_FragColor = vec4(c, 1.)*smoothstep(1., .99, r)*uK; }`;
let P3 = null, U3 = {};
function loupe(){
  if (P3 === null){ try { P3 = prog(VS, FST); ["uRes", "uC", "uW", "uRr", "uK", "uAn", "uTy", "uSd"].forEach(k => U3[k] = gl.getUniformLocation(P3, k)); } catch (e){ P3 = false; console.warn("шлиф", e); } }
  if (!P3 || cur < 0) return; const q = GEO[L[cur].id]; if (!q) return; const R = (port() ? 92 : 148)*(.86 + .14*thK);
  gl.useProgram(P3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform2f(U3.uRes, cv.width, cv.height); gl.uniform2f(U3.uC, ptr.x*DPR, ptr.y*DPR); gl.uniform1f(U3.uRr, R*DPR); gl.uniform1f(U3.uK, thK); gl.uniform1f(U3.uAn, thA); gl.uniform1f(U3.uTy, q.th[0]); gl.uniform1f(U3.uSd, cur*3.7);
  gl.uniform2f(U3.uW, (ptr.x + offX)/S*17, (scroll*S*AR + ptr.y)/S*17); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const ap = gl.getAttribLocation(P3, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(ap); gl.disable(gl.BLEND);
}
// ---- v215 · кислота: капля 10 % соляной кислоты; карбонат шипит — выделяется углекислый газ ----
const acid = []; 
function acidDrop(x, y){ const E = L[cur], q = E && GEO[E.id]; if (!q) return; const lv = q.ac[0]; if (acid.length > 5) acid.shift(); acid.push({ u:(x + offX)/S, y:scroll + y/(S*AR), t:0, lv, b:[], sh:Array.from({ length:14 }, () => .8 + Math.random()*.4) }); if (cb.acid) cb.acid(E.id, lv); }
function acidDraw(dt, now){ if (!acid.length) return; const R = .5*Math.max(W, H);
  for (let i = acid.length - 1; i >= 0; i--){ const a = acid[i]; a.t += dt; if (a.t > 9 || crk){ acid.splice(i, 1); continue; } const [x, y] = toScr(a.u, a.y*AR); if (y < -80 || y > H + 80) continue;
    const k = Math.min(1, a.t*5), out = Math.min(1, (9 - a.t)/2), r = 15*k, lit = .25 + .85*Math.max(0, 1 - Math.hypot(x - ptr.x, y - ptr.y)/(R*.75)), run = Math.min(46, a.t*9);
    c2.save(); c2.globalAlpha = .55*out; c2.fillStyle = "rgba(18,14,10,1)"; c2.beginPath(); a.sh.forEach((q, j) => { const g = j/14*6.283, X = x + Math.cos(g)*r*q, Y = y + Math.sin(g)*r*q*(Math.sin(g) > .7 ? 1 + run/16 : 1); j ? c2.lineTo(X, Y) : c2.moveTo(X, Y); }); c2.closePath(); c2.filter = "blur(2px)"; c2.fill(); c2.filter = "none";
    c2.globalAlpha = .5*out*lit; c2.strokeStyle = "#fff"; c2.lineWidth = 1.4; c2.beginPath(); c2.arc(x - 2, y - 2, r*.62, 3.5, 4.9); c2.stroke();
    const rate = a.lv === 2 ? 190*Math.exp(-a.t*.42) : a.lv === 1 ? 26*Math.exp(-a.t*.3) : 0; let n = rate*dt; while (n > Math.random()){ n--; const g = Math.random()*6.283, d = Math.sqrt(Math.random())*r*1.05; a.b.push({ x:Math.cos(g)*d, y:Math.sin(g)*d + Math.random()*run*.5, r:.6, m:1.2 + Math.random()*Math.random()*(a.lv === 2 ? 6 : 2.6), l:1, v:.9 + Math.random()*1.6 }); }
    for (let j = a.b.length - 1; j >= 0; j--){ const b = a.b[j]; b.l -= dt*b.v; if (b.l <= 0){ a.b.splice(j, 1); continue; } b.r += (b.m - b.r)*dt*5; b.y -= dt*3; c2.globalAlpha = Math.min(1, b.l*2)*(.35 + .6*lit)*out; c2.fillStyle = "rgba(236,238,234,.42)"; c2.beginPath(); c2.arc(x + b.x, y + b.y, b.r, 0, 6.3); c2.fill(); c2.strokeStyle = "rgba(255,255,255,.75)"; c2.lineWidth = .7; c2.stroke(); }
    if (a.lv === 2 && a.t < 4 && Math.random() < dt*5) puffs.push({ x:x + (Math.random() - .5)*14, y:y - 6, vx:(Math.random() - .5)*8, vy:-26, r:5, gr:12, a:.22, life:.8, rgb:[225, 228, 226], rot:Math.random()*6 });
    c2.restore(); } c2.globalAlpha = 1; }

// ---- пыль и крошка: мягкие клубы (готовые спрайты), песчинки ----
const puffSpr = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  // клуб из нескольких смещённых пятен — не ровный круг
  for (let i = 0; i < 9; i++){ const x = 64 + (Math.random() - .5)*46, y = 64 + (Math.random() - .5)*46, r = 22 + Math.random()*26;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.22)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  return c; })();
function tinted(rgb){ const k = rgb.join(","); if (tinted[k]) return tinted[k]; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.drawImage(puffSpr, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${k})`; g.fillRect(0, 0, 128, 128); return tinted[k] = c; }
const debris = [], trickles = [];
function emitDust(x, y, w, rgb, n, chips){
  if (puffs.length > 160) n = Math.min(n, 1); if (grains.length > 900) return;
  for (let i = 0; i < n; i++) puffs.push({ x: x + (Math.random() - .5)*w, y: y + (Math.random() - .5)*w*.3, vx: (Math.random() - .5)*50, vy: 6 + Math.random()*30, r: 12 + Math.random()*22, gr: 16 + Math.random()*34, a: .55 + Math.random()*.45, life: 1, rgb, rot: Math.random()*6 });
  for (let i = 0; i < n*6; i++) grains.push({ x: x + (Math.random() - .5)*w, y: y + (Math.random() - .5)*8, vx: (Math.random() - .5)*110, vy: -Math.random()*80, r: .7 + Math.random()*1.8, rgb, life: 1 });
  for (let i = 0; i < (chips || 0); i++){ const sz = 2 + Math.random()*6, nv = 4 + (Math.random()*2 | 0), sh = [];
    for (let k = 0; k < nv; k++){ const a = k/nv*6.283 + Math.random()*.8, r = sz*(.5 + Math.random()*.6); sh.push([Math.cos(a)*r, Math.sin(a)*r*(.5 + Math.random()*.6)]); }
    if (debris.length < 320) debris.push({ x: x + (Math.random() - .5)*w, y: y - Math.random()*12, vx: (Math.random() - .5)*160, vy: -40 - Math.random()*140, rot: Math.random()*6, vr: (Math.random() - .5)*14, sh, rgb, k: .7 + Math.random()*.5, life: 1 }); }
}
for (let i = 0; i < 46; i++) motes.push({ x: Math.random(), y: Math.random(), r: .5 + Math.random()*1.2, ph: Math.random()*7 });
let crumbAt = 0;
function effects(dt, now){
  c2.setTransform(DPR, 0, 0, DPR, 0, 0); c2.clearRect(0, 0, W, H);
  const R = .5*Math.max(W, H), open = crk ? crk.open : 0;
  // после падения последней плиты пыль и осыпь затухают быстрее и через 2 с исчезают
  const after = crk && crk.lastT != null ? crk.t - crk.lastT : -1;
  const fade = after > 0 ? 1 + after*2 : 1;
  if (after > 2){ puffs.length = 0; grains.length = 0; debris.length = 0; trickles.length = 0; }
  // клубы пыли: медленно растут и оседают; освещены фонарём и светом из пролома
  for (let i = puffs.length - 1; i >= 0; i--){ const p = puffs[i]; p.life -= dt*.62*fade; if (p.life <= 0){ puffs.splice(i, 1); continue; }
    p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= .98; p.vy *= .985; p.r += p.gr*dt;
    const lit = Math.min(1, .2 + Math.max(0, 1 - Math.hypot(p.x - ptr.x, p.y - ptr.y)/(R*.9)) + open*.35);
    c2.globalAlpha = Math.min(1, p.a*Math.pow(p.life, .8)*lit*.8); const s = p.r*2.4;
    c2.save(); c2.translate(p.x, p.y); c2.rotate(p.rot); c2.drawImage(tinted(p.rgb), -s/2, -s/2, s, s); c2.restore(); }
  c2.globalAlpha = 1;
  // песчинки
  for (let i = grains.length - 1; i >= 0; i--){ const g = grains[i]; g.vy += 1600*dt; g.x += g.vx*dt; g.y += g.vy*dt; g.life -= dt*1.1*fade;
    if (g.y > H + 10 || g.life <= 0){ grains.splice(i, 1); continue; }
    const lit = Math.min(1, .3 + Math.max(0, 1 - Math.hypot(g.x - ptr.x, g.y - ptr.y)/(R*.7)) + open*.6);
    c2.fillStyle = `rgba(${g.rgb.map(v => Math.min(255, v*(.5 + lit*.9)) | 0).join(",")},${g.life})`; c2.fillRect(g.x, g.y, g.r, g.r*1.6); }
  // обломки: мелкие острые кусочки той же породы, кувыркаются
  for (let i = debris.length - 1; i >= 0; i--){ const d = debris[i]; d.vy += 2600*dt; d.x += d.vx*dt; d.y += d.vy*dt; d.rot += d.vr*dt;
    if (d.y > H + 20){ debris.splice(i, 1); continue; }
    const lit = Math.min(1.3, .25 + Math.max(0, 1 - Math.hypot(d.x - ptr.x, d.y - ptr.y)/(R*.8))*1.1 + open*.55)*d.k*(.75 + .25*Math.cos(d.rot*1.7));
    c2.fillStyle = `rgb(${d.rgb.map(v => Math.min(255, v*lit) | 0).join(",")})`;
    c2.beginPath(); const cr = Math.cos(d.rot), sr = Math.sin(d.rot); d.sh.forEach(([x, y], k) => { const X = d.x + x*cr - y*sr, Y = d.y + x*sr + y*cr; k ? c2.lineTo(X, Y) : c2.moveTo(X, Y); }); c2.closePath(); c2.fill(); }
  // ручейки песка с обломанных кромок
  for (let i = trickles.length - 1; i >= 0; i--){ const t = trickles[i]; t.t += dt*fade; if (t.t > t.dur){ trickles.splice(i, 1); continue; }
    const rate = 70*(1 - t.t/t.dur)*dt, n = (rate | 0) + (Math.random() < rate % 1 ? 1 : 0);
    for (let k = 0; k < n; k++) grains.push({ x: t.x0 + Math.random()*(t.x1 - t.x0), y: t.y + Math.random()*3, vx: (Math.random() - .5)*14, vy: Math.random()*30, r: .6 + Math.random()*1.3, rgb: t.rgb, life: 1 });
    if (Math.random() < dt*2.5) puffs.push({ x: t.x0 + Math.random()*(t.x1 - t.x0), y: t.y + 10, vx: (Math.random() - .5)*20, vy: 15, r: 8, gr: 22, a: .4, life: 1, rgb: t.rgb, rot: Math.random()*6 }); }
  // пыль в луче фонаря (только в темноте камня)
  if (!panoOn) for (const d of motes){
    d.x += (Math.sin(now*.0002 + d.ph)*.00006 + .00002)*dt*60; d.y += (Math.cos(now*.00017 + d.ph*1.3)*.00005 + .00003)*dt*60;
    if (d.x > 1) d.x -= 1; if (d.y > 1) d.y -= 1; if (d.x < 0) d.x += 1;
    const X = d.x*W, Y = d.y*H, a = Math.max(0, 1 - Math.hypot(X - ptr.x, Y - ptr.y)/(R*.55))**2*.45*(1 - open);
    if (a > .01){ c2.fillStyle = `rgba(255,236,200,${a})`; c2.beginPath(); c2.arc(X, Y, d.r, 0, 7); c2.fill(); } }
  // крошка из-под фонаря, если он задержался
  const still = ptr.seen && now - ptr.lastMove > 1400 && now - ptr.lastMove < 4000 && !crk;
  if (still && now - crumbAt > 140){ crumbAt = now; crumbs.push({ x: ptr.x + (Math.random() - .5)*60, y: ptr.y - 10 + (Math.random() - .5)*30, vy: 0, vx: (Math.random() - .5)*12, r: .8 + Math.random()*1.8, rgb: L[cur].grain, life: 1 }); }
  for (let i = crumbs.length - 1; i >= 0; i--){ const g = crumbs[i]; g.vy += 900*dt; g.x += g.vx*dt; g.y += g.vy*dt; g.life -= dt*.6;
    if (g.y > H + 10 || g.life <= 0){ crumbs.splice(i, 1); continue; }
    const lit = Math.max(.15, 1 - Math.hypot(g.x - ptr.x, g.y - ptr.y)/(R*.6));
    c2.fillStyle = `rgba(${g.rgb.join(",")},${g.life*lit})`; c2.fillRect(g.x, g.y, g.r, g.r); }
}

// ---- кадр ----
let TX = {}, TXT = {}, fosHa = .5, last = performance.now(), t0 = performance.now();
const ease = x => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2;
function frame(now){
  const dt = Math.min(.05, (now - last)/1000); last = now; const T = (now - t0)/1000;
  if (sT < 1){ sT = Math.min(1, sT + dt/(reduce ? .2 : sDur)); scroll = sFrom + (sTo - sFrom)*ease(sT); } else scroll = sTo;
  const idle = !ptr.seen || now - ptr.lastMove > 6000;
  if (idle && !crk){ ptr.tx = W*(.58 + .2*Math.sin(T*.23)); ptr.ty = H*(.48 + .22*Math.sin(T*.31 + 1)); }
  const k = 1 - Math.exp(-dt*(idle ? 1.2 : 9)); ptr.x += (ptr.tx - ptr.x)*k; ptr.y += (ptr.ty - ptr.y)*k;
  if (!crk){ const ox = (S - W)*(.5 + .5*((ptr.x/W)*2 - 1)*.8); offX += (ox - offX)*(1 - Math.exp(-dt*1.5)); }   // во время раскола стена неподвижна
  if (crk && !dbgPause) step(dt);
  { const q = 1 - Math.exp(-dt*3); panLX += ((ptr.x/W)*2 - 1 - panLX)*q; panLY += ((ptr.y/H)*2 - 1 - panLY)*q; uvK += ((tool === "uv" && !crk ? 1 : 0) - uvK)*(1 - Math.exp(-dt*5)); thK += ((tool === "loupe" && !crk ? 1 : 0) - thK)*(1 - Math.exp(-dt*7)); thA += dt*.16 + Math.abs(ptr.tx - ptr.x)*dt*.0016; }
  if (!active){ raf = 0; return; }
  const pk = 1 - Math.exp(-dt*2); panX += ((ptr.x/W)*2 - 1 - panX)*pk; panY += ((ptr.y/H)*2 - 1 - panY)*pk;
  render();
  if (thK > .01) loupe();
  effects(dt*(crk && !crk.back ? Math.max(crk.sp || 1, 1) : 1), now); acidDraw(dt, now);
  drawPins(); prep(now);
  raf = requestAnimationFrame(frame);
}
function step(dt){
  const c = crk, sp = Math.max(c.sp || 1, reduce ? 2.5 : 1);
  if (c.back){                                       // назад в камень: камень проступает поверх картины
    c.back = Math.min(1, c.back + dt/2.4);
    if (c.back >= 1){ crk = null; if (cb.closed) cb.closed(); }
    return;
  }
  c.t += dt*sp;
  if (c.mode === "slab"){
    let changed = false, gone = 0;
    for (const s of c.slabs){
      if (!s.crk && c.t > s.td - (s.soft ? .35 : .6)){ s.crk = 1; changed = true; }
      if (s.crk && s.crk < 255){ s.crk = Math.min(255, s.crk + dt*sp*600); stData[s.id*4 + 1] = s.crk | 0; changed = true; }   // трещина проступает
      if (!s.state && c.t > s.td){ s.state = 1; stData[s.id*4] = 255; changed = true; }      // плита отделилась
      if (s.state === 1 && c.t > s.td + .12){ s.state = 2; const [x, y] = toScr(s.cx, s.cy); const P = s.poly.map(p => toScr(p[0], p[1]));
        const xs = P.map(p => p[0]), ys = P.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), dk = L[s.layer].dust || 1;
        const area = w*(Math.max(...ys) - Math.min(...ys))/(W*H), n = Math.min(4, Math.round((s.soft ? .4 : 1.6)*dk*(.5 + Math.random()) + area*120));
        emitDust(x, Math.max(...ys), w, L[s.layer].grain, n, s.soft ? 1 + (Math.random()*3 | 0) : 3 + (Math.random()*5 | 0));
        emitDust(x, Math.min(...ys), w, L[s.layer].grain, Math.round(n*.5), 0);
        // из обнажившейся кромки над плитой ещё сыплется песок
        trickles.push({ x0: Math.min(...xs), x1: Math.max(...xs), y: Math.min(...ys), t: 0, dur: .5 + Math.random()*.6, rgb: s.rgb || L[s.layer].grain }); }
      if (s.state) gone++;
    }
    if (changed){ gl.bindTexture(gl.TEXTURE_2D, stTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NSL, 1, gl.RGBA, gl.UNSIGNED_BYTE, stData); }
    c.open = gone/Math.max(1, c.slabs.length);
    const lastT = c.lastT != null ? c.lastT : (c.lastT = Math.max(...c.slabs.map(s => s.td)) + .4);   // +0,4 с — плита долетает до края экрана
    if (!panoOn && c.t > lastT + .6){ panoOn = true; if (cb.opened) cb.opened(); }
  } else {
    c.open = Math.min(1, Math.max(0, (c.t - .6)/5.2));
    // песок с кромки: точки на примерной окружности фронта
    const thr = .05 + 1.4*Math.pow(c.t/6, 1.1), rf = thr - .4;
    if (rf > 0 && c.t < 6.2){ const n = 6; for (let i = 0; i < n; i++){ const a = Math.random()*6.283, r = rf + (Math.random() - .5)*.05;
      const [x, y] = toScr(c.O[0] + Math.cos(a)*r, c.O[1] + Math.sin(a)*r);
      if (x > -20 && x < W + 20 && y > -20 && y < H + 20){ grains.push({ x, y, vx: (Math.random() - .5)*30, vy: Math.random()*20, r: .7 + Math.random()*1.6, rgb: L[cur].grain, life: 1 });
        if (Math.random() < .08) emitDust(x, y, 10, L[cur].grain, 1); } } }
    if (!panoOn && c.t > 6.3){ panoOn = true; if (cb.opened) cb.opened(); }
  }
}
function render(){
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(P1);
  const base = Math.max(0, Math.min(L.length - 1, Math.floor(scroll - .05)));
  for (let j = 0; j < 3; j++){
    const E = L[base + j];
    gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, E ? (TX[E.id] || TXT[E.id] || black) : black); gl.uniform1i(U1["uC" + j], j);   // пока не загружен — миниатюра
    gl.activeTexture(gl.TEXTURE3 + j); gl.bindTexture(gl.TEXTURE_2D, E && TX[E.id + "_h"] ? TX[E.id + "_h"] : black); gl.uniform1i(U1["uH" + j], 3 + j);
  }
  gl.uniform3f(U1.uGl, ...[0, 1, 2].map(j => L[base + j] ? L[base + j].gloss : 0));
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, black); gl.uniform1i(U1.uF, 6);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, black); gl.uniform1i(U1.uP, 7);
  gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, idTex); gl.uniform1i(U1.uId, 8);
  gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, stTex); gl.uniform1i(U1.uSt, 9);
  gl.uniform2f(U1.uRes, cv.width, cv.height);
  gl.uniform1f(U1.uS, S*DPR); gl.uniform1f(U1.uOffX, offX*DPR); gl.uniform1f(U1.uScroll, scroll); gl.uniform1f(U1.uBase, base); gl.uniform1f(U1.uN, L.length);
  gl.uniform1f(U1.uHs, S*DPR*.016); gl.uniform1f(U1.uDay, 1); gl.uniform1f(U1.uDpr, DPR);
  gl.uniform3f(U1.uLight, ptr.x*DPR, ptr.y*DPR, Math.max(W, H)*.24*DPR);
  gl.uniform4f(U1.uFos, -10, 0, 0, 1);
  { const k = cur >= 0 ? cur : 0, E = L[k], F = E.fos, q = GEO[E.id] || {}, uf = q.uv || [[0, 0, 0], [0, 0, 0, 0]]; gl.uniform1f(U1.uFosHa, F ? Math.max(.02, F.w*F.ha/AR*.5) : .5);
    gl.uniform4f(U1.uFz, F ? k : -10, F ? F.u : 0, F ? F.v : 0, F ? F.w : 1); gl.uniform3f(U1.uFc, ...uf[0]); [0, 1, 2].forEach(j => { const e = L[base + j], m = e && GEO[e.id] && GEO[e.id].uv ? GEO[e.id].uv[1] : [0, 0, 0, 0]; gl.uniform4f(U1["uM" + j], ...m); });
    gl.uniform3f(U1.uGt, ...[0, 1, 2].map(j => L[base + j] ? (GEO[L[base + j].id] || {}).gt || 0 : 0)); gl.uniform3f(U1.uWt, ...[0, 1, 2].map(j => L[base + j] ? (GEO[L[base + j].id] || {}).wt || 0 : 0));
    gl.uniform2f(U1.uLook, reduce ? 0 : panLX, reduce ? 0 : panLY); gl.uniform1f(U1.uTm, performance.now()/1000 % 4000); gl.uniform1f(U1.uUv, uvK); }
  const c = crk;
  gl.uniform1f(U1.uMode, c ? (c.mode === "slab" ? 1 : 2) : 0); gl.uniform1f(U1.uT, c ? c.t : 0);
  gl.uniform1f(U1.uBack, c ? c.back : 0); gl.uniform1f(U1.uAll, c && panoOn && !c.back ? 1 : 0); gl.uniform1f(U1.uOpen, c ? (c.open || 0)*(1 - c.back) : 0);
  gl.uniform2f(U1.uO, c ? c.O[0] : 0, c ? c.O[1] : 0); gl.uniform4f(U1.uReg, ...(c ? c.region : [0, 0, 1, 1]));
  // панорама: по высоте экрана с запасом, сдвиг за курсором; пока проём мал — чуть крупнее (как будто дальше)
  const zoom = 1 + .1*(1 - (c ? (c.open || 0) : 0));
  const ph = H*1.12*zoom, pw = Math.max(ph*PA, W*1.1), ph2 = pw/PA;
  const px0 = (W - pw)/2 - panX*(pw - W)/2, py0 = (H - ph2)/2 - panY*(ph2 - H)/2;
  gl.uniform4f(U1.uPan, px0*DPR, py0*DPR, pw*DPR, ph2*DPR); gl.uniform2f(U1.uPar, panX, panY);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); const ap = gl.getAttribLocation(P1, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(ap);
  if (c && c.mode === "slab" && !c.back){ const act = c.slabs.filter(s => s.state && !s.out); if (act.length) drawSlabs(act); }
}

// ---- загрузка и связь с главой ----
let active = false, raf = 0;
size();
L.forEach(E => loadImg(`${BASE}th/${E.id}.webp`).then(i => { TXT[E.id] = tex(i); }));
function show(v){
  if (v === active) return;
  active = v; cv.style.display = fx.style.display = v ? "" : "none"; if (!v){ hov.style.opacity = 0; pins.innerHTML = pins._h = ""; box.classList.remove("bio-strata-pt"); }
  if (v){ size(); ensure(Math.max(0, cur)); last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }   // v143: при входе сразу грузим текущий пласт (раньше — только после прокрутки, и стена оставалась мутной миниатюрой)
}
cv.style.display = fx.style.display = "none";
return {
  cb, show, go,                                       // go(k): k — номер пласта сверху (0 — наше время), −1 — поверхность
  revive: () => breakRock(), back: () => closePano(),
  // фонарь или лупа — на окаменелость (палеодетектив: курсор в это время на панели)
  aim(drop){ const r = fosScreen(); if (!r) return; ptr.tx = r.x; ptr.ty = r.y; ptr.seen = true; ptr.lastMove = performance.now(); if (drop && !crk) acidDrop(r.x + r.w*.2, r.y + r.h*.62); },
  tool(k){ if (k !== undefined){ tool = k || "lamp"; box.classList.toggle("bio-t-loupe", tool === "loupe"); if (tool !== "lamp") hov.style.opacity = 0; } return tool; }, layer: () => cur >= 0 ? L[cur].id : null,
  get active(){ return active; },
  // v222: текущий пласт загружен целиком (до того стена — мутная миниатюра, и расколоть её нельзя); want — загрузить пласт заранее
  get ready(){ return cur >= 0 && !!TX[L[cur].id] && !!TX[L[cur].id + "_h"]; }, want(id){ const E = L.find(q => q.id === id); if (E) load(E); },
  get busy(){ return !!crk && (!panoOn || crk.back > 0); },
  get left(){ if (!crk || crk.back || panoOn || crk.lastT == null) return 0; return Math.max(0, (crk.lastT + .6 - crk.t)/Math.max(crk.sp || 1, reduce ? 2.5 : 1)); },   // v147: сколько секунд осталось до конца раскола   // раскол идёт или камень возвращается
  get open(){ return panoOn; },
  covers: () => active && !crk,                       // стена закрывает всю сцену — её можно не рисовать
  hasFossil: k => !!(L[k] && L[k].fos),
  dbg: { st: () => ({ cur, scroll, t: crk && crk.t, panoOn, active }), pause: v => { dbgPause = v; }, light: (x, y) => { ptr.tx = ptr.x = x; ptr.ty = ptr.y = y; ptr.seen = true; ptr.lastMove = performance.now(); },
    adv: sec => { let k = 0; for (let t = 0; t < sec; t += .033){ if (crk) step(.033); if (++k % 4 === 0) effects(.132, performance.now()); } } }
};
}
return { init(box, base){ if (API === null) API = boot(box, base || "strata/") || false; return API || null; } };
})();

