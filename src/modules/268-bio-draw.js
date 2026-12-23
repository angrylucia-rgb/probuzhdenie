/* ---------- v209: кисти для 14 опытов Биосферы (2D-холст) ----------
   Раньше это были тонкие контуры поверх фотографии. Теперь у всего есть объём и свет: тела — со светлой кромкой и бликом,
   точки — маленькие шары, под схемой мягкая тень, а яркие места светятся (уменьшенная копия холста, сложенная с собой). */
const BDR = (() => {
  const rg = (c, a) => `rgba(${c},${a})`, SPR = {};
  const up = (c, k) => c.split(",").map(v => Math.round(+v + (255 - v)*k)).join(","), dn = (c, k) => c.split(",").map(v => Math.round(v*k)).join(",");
  // шарик: картинка на цвет, поэтому сотни штук не стоят почти ничего
  function spr(c){ if (SPR[c]) return SPR[c]; const s = document.createElement("canvas"); s.width = s.height = 64; const g = s.getContext("2d"), q = g.createRadialGradient(24, 21, 1, 32, 32, 30);
    q.addColorStop(0, rg(up(c, .75), 1)); q.addColorStop(.28, rg(c, 1)); q.addColorStop(.78, rg(dn(c, .42), 1)); q.addColorStop(.95, rg(dn(c, .75), .95)); q.addColorStop(1, rg(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); return SPR[c] = s; }
  function ball(g, x, y, r, c, a){ if (!(r > 0)) return; if (r < 1.7){ g.fillStyle = rg(c, a == null ? 1 : a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return; } const o = g.globalAlpha; g.globalAlpha = o*(a == null ? 1 : a); g.drawImage(spr(c), x - r*1.07, y - r*1.07, r*2.14, r*2.14); g.globalAlpha = o; }
  // полупрозрачное тело с кромкой: path — Path2D, x, y, r — центр и размер
  function body(g, path, x, y, r, c, o = {}){ if (!(r > .5)) return;
    const f = o.f == null ? 1 : o.f, q = g.createRadialGradient(x - r*.25, y - r*.3, r*.05, x, y, r*1.06); q.addColorStop(0, rg(up(c, .25), .20*f)); q.addColorStop(.55, rg(c, .13*f)); q.addColorStop(.86, rg(c, .26*f)); q.addColorStop(1, rg(up(c, .15), .40*f));
    g.save(); if (o.base){ g.fillStyle = rg(dn(c, .16), o.base); g.fill(path); } g.fillStyle = q; g.fill(path); g.clip(path);
    g.lineWidth = r*.16; g.strokeStyle = rg(c, .13*f); g.stroke(path); g.lineWidth = r*.07; g.strokeStyle = rg(up(c, .4), .12*f); g.stroke(path);
    const h = g.createRadialGradient(x - r*.42, y - r*.52, 0, x - r*.42, y - r*.52, r*.62); h.addColorStop(0, "rgba(255,255,255," + .20*f + ")"); h.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = h; g.fillRect(x - r*1.6, y - r*1.6, r*3.2, r*3.2); g.restore();
    g.lineWidth = o.w || 1.6; g.strokeStyle = rg(up(c, .1), (o.e == null ? .80 : o.e)); g.stroke(path);
  }
  const ell = (x, y, a, b, t) => { const p = new Path2D(); p.ellipse(x, y, a, b, t || 0, 0, TAU); return p; };
  // кривая через точки
  function curve(P, g){ const p = g || new Path2D(); p.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) p.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0])/2, (P[i][1] + P[i + 1][1])/2); const l = P[P.length - 1]; p.lineTo(l[0], l[1]); return p; }
  // светлая лента: тёмный край, цвет, блик
  function cord(g, path, w, c, a = 1){ g.save(); g.globalAlpha *= a; g.lineCap = g.lineJoin = "round"; g.lineWidth = w; g.strokeStyle = rg(dn(c, .38), 1); g.stroke(path); g.lineWidth = w*.66; g.strokeStyle = rg(c, 1); g.stroke(path); g.lineWidth = Math.max(.6, w*.22); g.strokeStyle = rg(up(c, .7), .9); g.stroke(path); g.restore(); }
  function mito(g, x, y, a, b, t, c, al = 1){ g.save(); g.translate(x, y); g.rotate(t); g.globalAlpha *= al; const o = ell(0, 0, a, b); body(g, o, 0, 0, a, c, { base:.55, w:Math.max(1.2, b*.06) }); g.save(); g.clip(ell(0, 0, a*.90, b*.84));
    const n = Math.max(3, Math.round(a/b*3.4)), P = []; for (let i = 0; i <= n; i++){ const u = -a*.86 + i/n*a*1.72, h = b*.80*Math.sqrt(Math.max(0, 1 - (u/a)*(u/a))), s = i % 2 ? 1 : -1; P.push([u - a*.03, s*h*1.05], [u + a*.03, -s*h*.42], [u + a*.07, s*h*1.05]); } cord(g, curve(P), Math.max(1.5, b*.13), c, .95); g.restore(); g.restore(); }
  function chloro(g, x, y, a, b, t, c, al = 1, lit = 1){ g.save(); g.translate(x, y); g.rotate(t); g.globalAlpha *= al; body(g, ell(0, 0, a, b), 0, 0, a, c, { base:.55, f:.5 + .5*lit, w:Math.max(1.2, b*.05) }); g.save(); g.clip(ell(0, 0, a*.92, b*.88));
    const n = Math.max(2, Math.round(a/b*2.1)), dk = lit > .5 ? "74,170,84" : "50,96,64"; g.strokeStyle = rg(c, .30 + .3*lit); g.lineWidth = Math.max(1, b*.05); for (const k of [-.28, .05, .36]){ g.beginPath(); g.moveTo(-a*.8, k*b); g.bezierCurveTo(-a*.3, k*b - b*.12, a*.3, k*b + b*.12, a*.8, k*b); g.stroke(); }
    for (let i = 0; i < n; i++){ const u = -a*.66 + (i + .5)/n*a*1.32, m = 4 + i % 2, w = a*.52/n, h = b*.115; for (let j = m - 1; j >= 0; j--){ const v = (j - (m - 1)/2)*h*1.55 + (i % 2 ? .10 : -.06)*b; g.fillStyle = rg(dn(dk, .55), 1); g.beginPath(); g.ellipse(u, v + h*.45, w, h*.72, 0, 0, TAU); g.fill(); g.fillStyle = rg(up(dk, lit*.22), 1); g.beginPath(); g.ellipse(u, v, w, h*.72, 0, 0, TAU); g.fill(); g.strokeStyle = rg(up(c, .4), .30 + .35*lit); g.lineWidth = .8; g.stroke(); } } g.restore(); g.restore(); }
  function nucleus(g, x, y, r, c, T, al = 1){ g.save(); g.globalAlpha *= al; body(g, ell(x, y, r, r), x, y, r, c, { base:.62, w:Math.max(1.4, r*.05) }); g.strokeStyle = rg(up(c, .35), .42); g.lineWidth = Math.max(1, r*.035); g.lineCap = "round";
    for (let k = 0; k < 7; k++){ g.beginPath(); for (let i = 0; i <= 14; i++){ const u = i/14, a = k*2.4 + u*2.6 + Math.sin(T*.15 + k)*.2, q = r*(.22 + .56*Math.abs(Math.sin(k*1.7 + u*3.1))); const px = x + Math.cos(a)*q, py = y + Math.sin(a)*q; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    ball(g, x + r*.24, y - r*.10, r*.27, dn(c, .85), .95); for (let i = 0; i < 22; i++){ const a = i/22*TAU; ball(g, x + Math.cos(a)*r, y + Math.sin(a)*r, Math.max(1.1, r*.032), up(c, .55), .85); } g.restore(); }
  // мягкая тень под схемой — чтобы линии не тонули в фотографии
  function plate(g, R, W, H, k = 1){ g.save(); const cx = R.x + R.w/2, cy = R.y + R.h/2; g.translate(cx, cy); g.scale(R.w*.72, R.h*.80); const q = g.createRadialGradient(0, 0, .05, 0, 0, 1); q.addColorStop(0, `rgba(4,6,11,${.62*k})`); q.addColorStop(.62, `rgba(4,6,11,${.48*k})`); q.addColorStop(1, "rgba(4,6,11,0)"); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  // свечение: холст уменьшается в шесть раз (заодно размывается) и складывается сам с собой
  let s1 = null, s2 = null, Q = null;
  // подписи откладываются и рисуются после свечения — остаются чёткими
  const late = f => { if (Q) Q.push(f); else f(); }, hold = () => { Q = []; }, flush = () => { const q = Q || []; Q = null; for (const f of q) f(); };
  function bloom(g, cv, k){ const w = Math.max(2, cv.width/6 | 0), h = Math.max(2, cv.height/6 | 0); if (!s1){ s1 = document.createElement("canvas"); s2 = document.createElement("canvas"); } if (s1.width !== w || s1.height !== h){ s1.width = w; s1.height = h; s2.width = w >> 1; s2.height = h >> 1; }
    const a = s1.getContext("2d"), b = s2.getContext("2d"); a.globalCompositeOperation = b.globalCompositeOperation = "copy"; a.drawImage(cv, 0, 0, w, h); a.globalCompositeOperation = "multiply"; a.drawImage(s1, 0, 0); b.drawImage(s1, 0, 0, s2.width, s2.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; g.imageSmoothingQuality = "high"; g.globalAlpha = .55*k; g.drawImage(s1, 0, 0, cv.width, cv.height); g.globalAlpha = .50*k; g.drawImage(s2, 0, 0, cv.width, cv.height); g.restore(); }
  return { late, hold, flush, rg, up, dn, ball, body, ell, curve, cord, mito, chloro, nucleus, plate, bloom };
})();
