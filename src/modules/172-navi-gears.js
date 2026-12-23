/* ---------- v210: меню-прибор — кинематика (без графики, проверяется в tests/gears.js) ----------
   Единица длины — 1/10 радиуса лимба. Углы — по часовой стрелке от верха, вид сверху: x = sin a, z = −cos a.
   Модуль зуба один на весь ход стрелки: M = 0,125. Стрелка сидит на зубчатом кольце (зубья внутрь, 96). Кольцо крутит три сателлита
   (24) и звёздочку-фиксатор (16), сателлиты — центральное колесо (48). Поворот на одну станцию (30°) — это 8 зубьев кольца:
   сателлит проходит 120°, центральное колесо 60° навстречу, звёздочка — пол-оборота, три щелчка.
   Второй механизм — часовой ход: баланс качается, вилка пропускает по ползуба ходового колеса, от него идёт цепочка колёс. */
const GEARS = (() => {
  const M = .125, PI2 = Math.PI*2, D2R = Math.PI/180, ZR = 96, ZP = 24, ZS = 48, ZX = 16;
  const PL = [30, 150, 270].map(a => a*D2R), AX = 330*D2R, rp = z => M*z/2, RPL = rp(ZR) - rp(ZP), RX = rp(ZR) - rp(ZX);
  // фаза ведомого колеса B по ведущему A: зуб A приходит во впадину B. be — направление от центра A к центру B
  const ext = (fA, zA, zB, be) => be + Math.PI - (fA - be)*zA/zB - Math.PI/zB;
  const inn = (fA, zA, zB, be) => be + (fA - be)*zA/zB + Math.PI/zB;          // A — кольцо с внутренними зубьями
  // всё положение хода стрелки — функция одного угла
  function train(t){ const p = PL.map(a => inn(t, ZR, ZP, a)); return { ring:t, pl:p, sun:ext(p[0], ZP, ZS, PL[0] + Math.PI), star:inn(t, ZR, ZX, AX) }; }
  // часовой ход: T — период баланса, 15 зубьев ходового колеса, дальше трибы 14 и колёса 22 модуля 0,1
  const ZE = 15, T = 2.6, m2 = .1, ZT = 14, ZW = 22, DW = m2*(ZT + ZW)/2, RW = 4.5, STEP = 2*Math.asin(DW/2/RW);
  const AB = 198*D2R, DEP = .70, DPL = DEP/Math.cos(30*D2R), DBE = 2.06, AE = AB + 2*Math.asin(DBE/2/RW), NW = 6;
  const at = (a, r) => [Math.sin(a)*r, -Math.cos(a)*r], dir = (p, q) => Math.atan2(q[0] - p[0], -(q[1] - p[1]));
  const ARB = [at(AE, RW)]; for (let i = 1; i <= NW; i++) ARB.push(at(AE + STEP*i, RW));
  function watch(t){
    const w = PI2*t/T, s = Math.sin(w), n = Math.floor(w/Math.PI + .5), f = (w/Math.PI + .5) - n;           // переход через середину — по полпериода
    const q = Math.min(1, Math.max(0, (f - .42)/.16)), e = q*q*(3 - 2*q), esc = (n + e)*Math.PI/ZE, W = [];
    let a = esc; for (let i = 1; i <= NW; i++){ a = ext(a, ZT, ZW, dir(ARB[i - 1], ARB[i])); W.push(a); }
    return { bal:2.5*s, fork:Math.max(-1, Math.min(1, s*6))*.13, esc, W };
  }
  // контур зуба (доли шага): вершина 0,25, делительная 0,48, впадина 0,72 шага — между зубьями остаётся зазор
  function rim(z, m, inside){ const P = [], r = m*z/2, p = PI2/z, s = inside ? -1 : 1, hA = m*.92, hD = m*1.16;
    for (let k = 0; k < z; k++) for (const [u, h] of [[-.36, -hD], [-.24, 0], [-.125, hA], [.125, hA], [.24, 0], [.36, -hD]]) P.push([(k + u)*p, r + s*h]); return P; }
  return { M, ZR, ZP, ZS, ZX, PL, AX, RPL, RX, rp, ext, inn, train, watch, rim, ZE, ZT, ZW, m2, AB, AE, ARB, RW, DEP, DPL, dir, at, NW };
})();
