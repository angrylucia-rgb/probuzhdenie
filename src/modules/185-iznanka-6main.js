/* ---------- v234: «Изнанка» — ход событий ----------
   Вход: спуск к горизонту чёрной дыры, без единой склейки. Небо сжимается в круг, круг становится стеклянным шаром, вокруг проступает решётка вселенных.
   Решётка: взгляд поворачивается, нажатие на шар — войти. В мире висит кротовая нора — через неё обратно. Тёплый шар — наша вселенная, дорога домой.
   v237: движение одно на все переходы — path(k): k = 0 — мы снаружи (у дыры или в мире, перед устьем норы), k = 1 — в решётке. Вход и выход — один путь в разные стороны.
   Своё полотно WebGL2 поверх страницы и свой цикл кадров; создаётся при первом входе, между входами спит. */
let canvas = null, exitBtn = null, dimsBtn = null, vis = null, running = false, raf = 0, onExit = null, unbind = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const ws = createWorldState(), audio = createAudioEngine();
const { L: LAT, nN: NB, R: RB, dot: dot3, crs: crs3, nrm: nrm3 } = IZL, LH = IZL.home;
let entered = false, primed = false, fade = 0, fadeTo = 1, closing = 0, tBase = 0, lostAt = 0, pulse = 0, flashes = [], flareReq = false, dives = 0;
let mode = 'dive', k = 0, s = 1, tg = LH, spd = 1, blink = 0, worldT = 0, arrived = 0, still = 0, riftAt = -9, side = 0, rv = 0, holeT = 0;
let toneAt = -9, next = '', aimT = 0, out = false, woke = false, restC = null, restT = -1, over = false, lift = 0, swayT = 0, wm = 0, yaw = 0, pit = 0, yT = 0, pT = 0, hov = -1, hv = 0, hvI = -9;
const ptr = { x: -1, y: -1, down: false, t0: 0, mv: 0, lx: 0, ly: 0, type: 'mouse', id: 0, at: 0, has: false, ui: false };
let izcur = null, izring = null, izlab = null, cx = -100, cy = -100, holdArc = 0, labA = 0, labW = 0, seenHub = 0;
audio.onFlare(() => { flareReq = true; });
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); }, ez = x => x*x*x*(x*(6*x - 15) + 10), clamp1 = (x, a, b) => Math.max(a, Math.min(b, x));

/* у каждой вселенной постоянный адрес — место в решётке: вернулись к тому же шару — нашли тот же мир.
   Авторские миры достались ближним шарам, которых ничто не закрывает, остальные рождаются из номера места */
const ORDER = ['mandala', 'slow', 'frost', 'nebula', 'flame', 'waterlights', 'corona', 'field', 'prism', 'light', 'iznanka'], ADDR = {};
{ const hd = nrm3(LAT[LH]), Q = []; for (let i = 0; i < 90; i++) if (i !== LH && IZL.free(i)) Q.push([i, dot3(nrm3(LAT[i]), hd)]); Q.sort((a, b) => b[1] - a[1]); ORDER.forEach((id, j) => { if (Q[j]) ADDR[Q[j][0]] = id; }); ADDR[LH] = 'home'; }
// цвет оболочки у шаров с авторскими мирами; порядок = порядок портретов в maps/iz-worlds.webp (tools/nedra/glimpse.py)
const TINT = { mandala: [1, .62, .92], slow: [.98, .80, .62], frost: [.80, .95, 1], nebula: [.72, .42, 1], flame: [1, .42, .14], waterlights: [1, .30, .26], corona: [.96, .96, 1], field: [.35, 1, .72], prism: [.78, 1, .95], light: [1, .95, .82], iznanka: [1, .55, .62] }, NM = new Float32Array(44);
Object.entries(ADDR).forEach(([i, id]) => { const n = ORDER.indexOf(id); if (n >= 0) NM.set([...TINT[id], +i + 1], n*4); });
const snOf = i => { const n = ORDER.indexOf(ADDR[i]); return n < 0 ? [0, 0, 0, -1] : [...TINT[ADDR[i]], n]; };
function worldAt(i){ if (ADDR[i]) return ADDR[i]; const id = 'u' + i; WORLDS[id] = generateWorld((i*2654435761) >>> 0); return ADDR[i] = id; }
const keyOf = id => { const w = WORLDS[id]; return id === 'home' ? 'hole' : w.vol ? (volBad() ? 'w8' : w.vol) : w.gen ? 'g' + w.family : w.idx ? 'w' + w.idx : 'h'; };

// далёкий свет стоит точно в конце коридора решётки, выше и левее нашего шара
const LDIR = nrm3([-1, 0, -1]);
const faceOf = (y, p) => { const c = Math.cos(p); return [Math.sin(y)*c, Math.sin(p), -Math.cos(y)*c]; };
function lookTo(d, now){ const y = Math.atan2(d[0], -d[2]), p = Math.asin(clamp1(d[1], -1, 1)); yT = yaw + Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)); pT = p; if (now){ yaw = yT; pit = pT; } }
const FOV = () => innerWidth/innerHeight < .8 ? 1.22 : 1.0;
const holeF = a => { // высота над горизонтом, с которой небо видно под углом a (полуугол): обращение sin a = 3√3·√f·(1 − f)/2
  if (a >= Math.PI/2){ let lo = 1/3, hi = .999; for (let i = 0; i < 40; i++){ const m = (lo + hi)/2; if (Math.PI - Math.asin(Math.min(1, 2.598076*Math.sqrt(m)*(1 - m))) < a) lo = m; else hi = m; } return lo; }
  let lo = 1e-7, hi = 1/3; for (let i = 0; i < 40; i++){ const m = (lo + hi)/2; if (2.598076*Math.sqrt(m)*(1 - m) < Math.sin(a)) lo = m; else hi = m; } return lo; };

function mount(){
  if (canvas) return !!vis;
  canvas = document.createElement('canvas'); canvas.className = 'izc'; canvas.tabIndex = -1; canvas.setAttribute('aria-label', 'Изнанка: решётка вселенных');
  exitBtn = document.createElement('button'); exitBtn.type = 'button'; exitBtn.className = 'izexit'; exitBtn.setAttribute('aria-label', 'Выйти из Изнанки');
  exitBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  exitBtn.addEventListener('click', e => { e.stopPropagation(); leave(); });
  // ступени выше нашего мира — отсюда вход в «Лестницу измерений» (4D–6D)
  dimsBtn = document.createElement('button'); dimsBtn.type = 'button'; dimsBtn.className = 'izdims'; dimsBtn.textContent = '4D · 5D · 6D →'; dimsBtn.setAttribute('aria-label', 'Высшие измерения: Лестница измерений');
  dimsBtn.addEventListener('click', e => { e.stopPropagation(); close(); setTimeout(() => { try { openDims(4); } catch (er) {} }, 1300); });
  izcur = document.createElement('div'); izcur.className = 'izcur'; izcur.setAttribute('aria-hidden', 'true');
  izcur.innerHTML = '<svg viewBox="0 0 40 40" width="40" height="40"><circle class="r0" cx="20" cy="20" r="14"/><circle class="r1" cx="20" cy="20" r="14" pathLength="100" stroke-dasharray="0 100"/><circle class="c" cx="20" cy="20" r="1.6"/></svg>';
  izlab = document.createElement('div'); izlab.className = 'izlab' + (coarse ? ' tc' : ''); izlab.setAttribute('aria-live', 'polite'); izring = izcur.querySelector('.r1');
  document.body.append(canvas, exitBtn, dimsBtn, izcur, izlab);
  try { vis = createVisualEngine(canvas); } catch (e) { vis = null; }
  return !!vis;
}
// контекст WebGL потерян, и браузер его не вернул — новое полотно вместо ожидания
function rebuild(){ const old = canvas, nc = document.createElement('canvas'); nc.className = old.className; nc.setAttribute('aria-label', old.getAttribute('aria-label')); nc.style.cssText = old.style.cssText; nc.style.transition = 'none'; old.replaceWith(nc); canvas = nc; if (vis) vis.dispose(); try { vis = createVisualEngine(canvas); } catch (e) { vis = null; } if (unbind){ unbind(); unbind = bind(); } lostAt = 0; }
async function enter(){ if (entered) return; entered = true; try { await audio.start(); audio.fadeIn(); } catch (e) { /* без звука */ } }
// звук можно завести только внутри жеста — поэтому сайт зовёт prime() прямо в клике, до показа Изнанки
function prime(){ if (primed) return; primed = true; audio.start().catch(() => { primed = false; }); }
function allowFlash(t){ flashes = flashes.filter(x => t - x < 1); if (flashes.length >= 2) return false; flashes.push(t); return true; }

// ---- жесты ----
let cam = { f: [0, 0, -1], up: [0, 1, 0], fov: 1 };
function rayAt(x, y){ const f = cam.f, r = nrm3(crs3(f, cam.up)), u = crs3(r, f), h = Math.tan(cam.fov/2), a = (x/innerWidth*2 - 1)*h*innerWidth/innerHeight, b = (1 - y/innerHeight*2)*h; return nrm3([0, 1, 2].map(i => f[i] + r[i]*a + u[i]*b)); }
function pickBall(x, y){ const r = rayAt(x, y); for (let i = 0; i < NB; i++) if (dot3(LAT[i], r) > 0 && Math.hypot(...crs3(LAT[i], r)) < RB*1.03) return i; return -1; }
const onMouth = (x, y) => dot3(rayAt(x, y), nrm3(LAT[tg])) < -Math.cos(MOUTH*1.25);
const path = () => mode === 'dive' || mode === 'exit' || mode === 'going' || mode === 'back';
// шар выбран: сперва взгляд доворачивается к нему, потом начинается путь
function go(i){ if (mode !== 'hub' || i < 0) return; tg = i; lookTo(nrm3(LAT[i])); const id = worldAt(i); next = id === 'home' ? 'exit' : 'going'; aimT = 0; mode = 'aim'; vis && vis.prefetch(keyOf(id)); if (vis) vis.reset(); if (!reduced) audio.micro(); }
function back(){ if (mode !== 'in') return; mode = 'back'; k = 0; spd = 1; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yT = pT = 0; ws.setTarget(WORLDS.lattice.state); }
// выход на сайт — тем же путём, каким вошли, до того же кадра. Повторная просьба выйти — сразу
function leave(){ if (!running || closing) return; if (out || mode === 'exit'){ close(); return; } if (mode === 'dive'){ mode = 'exit'; spd = 1.6; return; } out = true; if (mode === 'hub') go(LH); else if (mode === 'in') back(); else if (mode === 'going') mode = 'back'; else if (mode === 'aim'){ mode = 'hub'; go(LH); } if (mode === 'back') spd = 1.5; }
function esc(){ if (mode === 'in' && !out) back(); else leave(); }
function bind(){
  const el = canvas, now = () => performance.now()/1000;
  const mv = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = now(); ptr.type = e.pointerType; if (!ptr.has){ cx = ptr.x; cy = ptr.y; } ptr.has = e.pointerType !== 'touch'; ptr.ui = !!(e.target && e.target.closest && e.target.closest('.izexit,.izdims')); still = 0; if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = ptr.x - ptr.lx, dy = ptr.y - ptr.ly; ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.mv += Math.abs(dx) + Math.abs(dy); if (ptr.mv > 6 && (mode === 'hub' || mode === 'in')){ const c = FOV()/innerHeight*1.15; yT -= dx*c; pT = clamp1(pT + dy*c, -1.42, 1.42); } };
  const dn = e => { if (ptr.down) return; enter(); ptr.down = true; ptr.id = e.pointerId; ptr.t0 = now(); ptr.mv = 0; ptr.lx = e.clientX; ptr.ly = e.clientY; mv(e); try { el.setPointerCapture(e.pointerId); } catch (er) {} };
  const up = e => { if (!ptr.down || e.pointerId !== ptr.id) return; ptr.down = false; const tap = ptr.mv <= 8 && now() - ptr.t0 < (volIn() ? 9 : .6) && e.type === 'pointerup'; if (!tap) return; if (path()) spd = Math.max(spd, 3.2); else if (mode === 'hub') go(pickBall(e.clientX, e.clientY)); else if (mode === 'in' && onMouth(e.clientX, e.clientY)) back(); else if (mode === 'in') touch(rayAt(e.clientX, e.clientY)); };
  const key = e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; still = 0; if (e.key === 'Escape'){ e.preventDefault(); esc(); } else if (d && (mode === 'hub' || mode === 'in')){ e.preventDefault(); yT += d[0]*.22; pT = clamp1(pT + d[1]*.18, -1.42, 1.42); } else if ((e.key === 'Enter' || e.key === ' ') && !(e.target && e.target.closest && e.target.closest('button'))){ e.preventDefault(); if (path()) spd = Math.max(spd, 3.2); else if (mode === 'hub') go(pickBall(innerWidth/2, innerHeight/2)); else if (mode === 'in'){ if (volIn()) touch(cam.f); else back(); } } };
  const wh = e => { e.preventDefault(); still = 0; };
  el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wh, { passive: false }); addEventListener('pointermove', mv, true); addEventListener('keydown', key); el.style.touchAction = 'none';
  return () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wh); removeEventListener('pointermove', mv, true); removeEventListener('keydown', key); };
}

function open(opts = {}){
  if (running) return; if (!mount()){ if (opts.onExit) opts.onExit(); return; }
  onExit = opts.onExit || null; running = true; closing = 0; fade = 0; fadeTo = 1; tBase = performance.now()/1000 - 3; lostAt = 0; if (vis && vis.lost) rebuild(); vis && vis.reset();
  canvas.style.opacity = '0'; mode = 'dive'; tg = LH; k = 0; cam0 = opts.cam || CAM0; over = !!opts.cam; lift = 0; if (over) fade = 1; spd = 1; out = false; woke = false; still = 0; hov = -1; hv = 0; rv = 0; blink = 0; side = 1; riftAt = -9; ptr.down = false; yaw = pit = yT = pT = 0; camP = null; jump = 0; s = 1; ws.set(WORLDS.lattice.state); dives++;
  vis && ['map', 'hole', 'uni'].forEach(vis.prefetch); vis && vis.warm(['w9', 'h', ...VARIANTS.filter(v => v !== 'w9')]);
  izcur.style.display = coarse ? 'none' : 'block'; izlab.style.display = 'block'; izlab.style.opacity = '0'; labA = 0; holdArc = 0; canvas.style.transition = over ? 'opacity 2.6s ease-in-out' : 'opacity 1.1s ease'; canvas.style.display = 'block'; exitBtn.style.display = 'flex'; dimsBtn.style.display = 'block';
  unbind = bind(); entered = false; if (primed) enter(); let last = performance.now()/1000;
  // не чаще 60 кадров/с на быстрых экранах; когда решётка просто плывёт перед неподвижным человеком — 30, чтобы компьютер остывал
  const frame = () => { if (!running) return; raf = requestAnimationFrame(frame); const t = performance.now()/1000, g = t - last; if (g < (mode === 'hub' && still > 14 && hv < .02 ? .030 : .0125)) return; last = t; step(t, Math.min(.1, g)); }; raf = requestAnimationFrame(frame);
}
// страница под полотном просыпается: дальше оно тает, а на его месте — тот же кадр
function wake(){ if (woke) return; woke = true; if (onExit) onExit(); }
function dissolve(){ if (closing) return; closing = 2; audio.fadeOut(); wake(); canvas.style.transition = 'opacity 2.2s ease-in-out'; canvas.style.opacity = '0'; [exitBtn, dimsBtn, izlab].forEach(e => { e.style.display = 'none'; }); setTimeout(stop, 2250); }
function stop(){ running = false; if (vis && !vis.lost) vis.free(); cancelAnimationFrame(raf); [canvas, exitBtn, dimsBtn, izcur, izlab].forEach(e => { e.style.display = 'none'; }); audio.suspend(); if (unbind) unbind(); unbind = null; }
function close(){
  if (!running || closing) return; closing = 1; fadeTo = 0; audio.fadeOut();
  setTimeout(() => { wake(); canvas.style.transition = 'opacity 1.1s ease'; canvas.style.opacity = '0';
    setTimeout(stop, 1150); }, 1200);
}
document.addEventListener('visibilitychange', () => { if (!running) return; document.hidden ? audio.suspend() : audio.resume(); });

// ---- кадр ----
/* погружение — одна непрерывная съёмка у настоящей дыры (точное решение Шварцшильда, как в «Зависнуть у края»). Наблюдатель висит на двигателе и
   опускается от слоя «Горизонт» почти до самого края; взгляд сначала на дыре, потом скользит вдоль её края вверх, вслед за остатком неба.
   Рамка решётки: A — «наверх», от дыры; ось U — верх кадра в начале, в конце он сам становится верхом решётки */
const HA = nrm3(LAT[LH]), HX = nrm3(crs3([.03, 1, .02], HA)), HY = crs3(HA, HX);
// небо: tilt — наклон пояса галактики к плоскости горизонта, az — куда наклонён, gc — где на поясе её центр (0 — самая низкая точка). Возвращает экваториальные образы осей (наверх, X, Y)
function skyM(tilt, az, gc){ const D = Math.PI/180, q = (ra, de) => [Math.cos(de*D)*Math.cos(ra*D), Math.cos(de*D)*Math.sin(ra*D), Math.sin(de*D)], G = q(266.4, -28.94), n = q(192.86, 27.13), N = nrm3([0, 1, 2].map(i => n[i] - G[i]*dot3(n, G))), W = crs3(N, G);
  const sd = Math.sin(tilt), pole = [Math.cos(tilt), sd*Math.cos(az), sd*Math.sin(az)], low = [-sd, Math.cos(tilt)*Math.cos(az), Math.cos(tilt)*Math.sin(az)], sid = crs3(pole, low), g = low.map((x, i) => x*Math.cos(gc) + sid[i]*Math.sin(gc)), w = crs3(pole, g);   // в осях (наверх, X, Y)
  return [0, 1, 2].map(k => [0, 1, 2].map(i => G[i]*g[k] + N[i]*pole[k] + W[i]*w[k])); }
const SKYM = (() => { const S = skyM(1.30, 2.5, .22); return { g: S[0], w2: S[1], u2: S[2] }; })();
function holeB(el, az){ // поворот «решётка → рамка дыры» (m) и «рамка дыры → небо» (M) при высоте el над плоскостью диска
  const P = [Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)], sd = nrm3(crs3([0, 1, 0], P)), up = crs3(P, sd), m = new Float32Array(9), M = new Float32Array(9), { g, u2, w2 } = SKYM;
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++){ m[c*3 + r] = P[r]*HA[c] - sd[r]*HX[c] - up[r]*HY[c]; M[c*3 + r] = g[r]*P[c] - u2[r]*up[c] - w2[r]*sd[c]; }
  return { P, sd, up, m, M }; }
const EL1 = .24, HB = holeB(EL1, .5), CAM0 = { R: 8.6, el: .10, roll: -.17, tan: .42, off: [0, 0] }; let cam0 = CAM0;
const holeU = (f, B, e) => { const r = 2/(1 - f), dil = 1/Math.sqrt(f); return { uB: B.m, uP: B.P, uM: B.M, uR: r, uBt: Math.sqrt(2/r), uT: 40 + holeT, uOr: 1, uSky: .42 + .53*e, uDk: [5.4 + .6*e, 27 - 6*e, 1.45 - .83*e, 1], uEx: (1.15 + .05*e)/(1 + .10*Math.log2(dil)), uMin: -2 }; };
const HOLEW = () => { const R3 = Math.pow(cam0.R, 3), h = Math.sqrt(6.75/(1 + 6.75/R3)); return Math.asin(Math.min(1, h/cam0.R)); };   // насколько велика тень дыры в кадре, с которого уходим
const HK = .46, MOUTH = .17;                                            // MOUTH — угловой радиус устья кротовой норы
// полуугол неба: сначала устье (или тень) w растёт до половины неба, потом остаток неба сжимается до размера шара
function pathA(k, al, w){ return k < HK ? Math.PI - w*Math.pow(Math.PI/2/w, Math.pow(k/HK, 1.86)) : Math.PI/2*Math.pow(al/(Math.PI/2), 1 - Math.pow(1 - (k - HK)/(1 - HK), 1.72)); }
function pathCam(i, k, a, c0){ // взгляд, верх и поле зрения на пути к шару i: от устья — вдоль его края — к сжавшемуся небу
  const A = nrm3(LAT[i]), X = nrm3(crs3([.03, 1, .02], A)), U = crs3(A, X).map(x => -x), q = 1 - sm(0, .44, k), th0 = (Math.PI - a) - .16*sm(1.2, 2.3, a) + .30*(1 - sm(1.2, 2.3, a))*sm(.25, 1.1, a) + a*(1 - sm(.25, 1.1, a)), th = th0*(1 - q), c = Math.cos(th), s0 = Math.sin(th), F = FOV(), fov = 2*Math.atan(c0.tan)*(1 - sm(0, .46, k)) + (F + (Math.max(F, 1.32) - F)*sm(.25, 1.0, a))*sm(0, .46, k);
  let f = [0, 1, 2].map(i => -A[i]*c + U[i]*s0), u = [0, 1, 2].map(i => A[i]*s0 + U[i]*c), r = crs3(f, u); const rl = c0.roll*q + (reduced ? 0 : .05*Math.sin(Math.PI*k)), cr = Math.cos(rl), sr = Math.sin(rl); const r2 = r.map((x, i) => x*cr + u[i]*sr); u = u.map((x, i) => x*cr - r[i]*sr);
  const ox = c0.off[0]*c0.tan*innerWidth/innerHeight*q, oy = c0.off[1]*c0.tan*q; f = nrm3(f.map((x, i) => x - r2[i]*ox - u[i]*oy)); r = nrm3(crs3(f, u)); return { f, r, u: crs3(r, f), fov }; }
// поворот головы относительно пути
function turn(c, y, p){ const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), h = c.f.map((x, i) => x*cy + c.r[i]*sy); return { f: h.map((x, i) => x*cp + c.u[i]*sp), up: c.u.map((x, i) => x*cp - h[i]*sp), fov: c.fov }; }
const camW = () => WORLDS[worldAt(tg)].vol ? { tan: Math.tan(FOV()/2), roll: 0, off: innerWidth/innerHeight > .8 ? [-.46, .47] : [-.10, .58] } : ({ tan: Math.tan(FOV()/2), roll: 0, off: innerWidth/innerHeight > .8 ? [-.46, .30] : [-.10, .44] });   // где в кадре висит нора, когда вошли в мир
// двенадцать вселенных: у каждой своё небо (где центр её галактики), свой наклон диска. Центр галактики чаще у края круга — там он и горит кольцом
function IZUNI(l){ const h = n => { const x = Math.sin((l + 1)*12.9898 + n*78.233)*43758.5453; return x - Math.floor(x); }, own = l === IZG.NU - 1, a = own ? .40 : .30, f = holeF(a), B = own ? HB : holeB(.10 + 1.15*Math.pow(h(1), 1.4), h(2)*6.283), neg = v => v.map(x => -x), u = { ...holeU(f, B, 1), uTn: Math.tan(a), uWd: [4.9, 6.4], uSt: 120, uE1: own ? neg(B.sd) : B.sd, uE2: own ? neg(B.up) : B.up }; if (own) return u;
  // центр галактики — почти за дырой: её тяжесть растягивает его свет в яркое кольцо вдоль края (кольцо Эйнштейна), а сам пояс дугой пересекает круг
  const S = skyM([1.32, 1.46, 1.18, 1.50, 1.02, 1.38, .80, 1.26, 1.43, 1.12, 1.48, .62][l], h(3)*6.283, (h(4) - .5)*.8), M = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M[c*3 + r] = S[0][r]*B.P[c] + S[1][r]*B.sd[c] + S[2][r]*B.up[c];
  u.uM = M; u.uT = 40 + l*37; u.uDk = [6, 21, .50 + .35*h(5), 1]; return u; }
function arrive(t){ mode = 'hub'; s = 1; k = 1; arrived = t; swayT = t; still = 0; lookTo(nrm3(LAT[tg]), true); }
function step(t, dt){
  const T = (t - tBase) % 2400, cur = worldAt(tg); if (vis && vis.lost){ if (!lostAt) lostAt = t; else if (t - lostAt > 2) rebuild(); }
  still = ptr.down ? 0 : still + dt; const al = Math.asin(RB/LAT[tg][3]), ta = Math.tan(al/2); let ct = null, wk = 0, wl = 1, fold = 0, pc = null, sL = 0, fw = null, ln = 0, wbk = 1, a = 0;
  const hold = ptr.down && ptr.mv <= 8 ? t - ptr.t0 : 0, home = mode === 'dive' || mode === 'exit', inW = mode === 'going' || mode === 'back' || mode === 'in', slow = reduced ? .25 : 1;
  if (home){
    // время стоит, пока шейдер дыры и карта неба готовятся и пока полотно не начало проступать
    if (mode === 'dive'){ const ok = !vis || vis.shown === 'hole' || t - tBase > 18; if (ok && !lift){ lift = t; canvas.style.opacity = '1'; } if (ok && (fade > .02 || over)) k = Math.min(vis && !vis.full && k <= .66 ? .66 : 1, k + dt*spd/((dives > 1 ? 13 : 21)*slow)*(over ? .35 + .65*sm(0, 2.6, t - lift) : 1)); }
    else { k = Math.max(0, k - dt*spd/(14*slow)); if (k < .16) wake(); if (k <= 0) dissolve(); }
    a = pathA(k, al, HOLEW()); const e = sm(.05, .56, k), B = holeB(cam0.el + (EL1 - cam0.el)*e, .5), f = holeF(a); s = Math.tan(a/2)/ta;
    holeT += dt*Math.min(16, .8/Math.sqrt(f)); ct = { k: 'hole', u: holeU(f, B, e) }; if (a < 1.1) ct.u.uMin = Math.cos(a) - .02; wk = sm(.391, .409, a); wl = sm(1.05, .28, a);   // в маленьком круге живой расчёт уступает снимку того же неба: звёзды остаются видны
    /* решётка сначала вся сжата в точку за спиной: её небо растянуто сильнее нашего (sL > s). sL убывает — шары выходят из-за спины, огибают нас со всех
       сторон, вытягиваясь у края кадра, как в линзе. Передний край этого потока (угол F от нашего шара) смыкается вокруг него последним. На выходе — наоборот */
    const p = clamp1((k - .47)/.53, 0, 1); rv = sm(.20, .29, p); wbk = 1 - sm(.1, .3, p); if (p > 0 && p < 1){ sL = Math.max(s, Math.exp(4.1*Math.pow(1 - p, 1.7))); const F = 2.3*Math.pow(1 - sm(-.12, .86, p), 1.25); fw = [2*Math.atan(Math.tan(F/2)/sL), reduced ? 0 : .9*Math.pow(1 - p, 1.8)]; ln = reduced ? 0 : .30*Math.sin(Math.PI*p)*sm(.62, .25, a); }
    pc = pathCam(tg, k, a, cam0); if (k >= 1 && mode === 'dive') arrive(t);
  } else if (mode === 'hub' || mode === 'aim'){ s = 1; rv = Math.min(1, rv + dt); const w = mode === 'hub' && !ptr.down && !ptr.ui && ptr.has && ptr.x >= 0 ? pickBall(ptr.x, ptr.y) : -1; if (w !== hov){ hov = w; if (w >= 0 && vis) vis.prefetch(keyOf(worldAt(w))); if (w >= 0 && entered && t - toneAt > .5 && ORDER.includes(ADDR[w])){ toneAt = t; let q = WORLDS[ADDR[w]].audio.root; while (q < 190) q *= 2; audio.ring([{ t: 0, f: q, g: .030, p: clamp1((ptr.x/innerWidth - .5)*1.6, -.8, .8) }, { t: .05, f: q*1.5, g: .014, p: 0 }]); } }
    if (mode === 'aim'){ aimT += dt; if (Math.hypot(yT - yaw, pT - pit) < .006 || aimT > 2.6){ mode = next; k = 1; spd = out ? 1.5 : 1; worldT = 0; side = 0; yaw = pit = yT = pT = 0; pc = pathCam(tg, 1, al, next === 'exit' ? cam0 : camW()); if (mode === 'going'){ restC = pathCam(tg, 0, Math.PI - MOUTH, camW()); ws.setTarget(WORLDS[cur].state); waves.length = 0; if (WORLDS[cur].vol) pT = .085; } } }
    else if (out) go(LH);
    else if (ptr.down && hold > .9){ const i = pickBall(ptr.x, ptr.y); ptr.down = false; go(i); } else if (still > 240){ const i = pickBall(innerWidth/2, innerHeight/2); still = 0; if (i >= 0 && i !== LH) go(i); }
  } else { rv = 1; worldT += dt; const D = 10.5*slow;
    if (mode === 'going'){ k = Math.max(!vis || vis.ready(keyOf(cur)) || k > .74 ? 0 : Math.min(k, .74), k - dt*spd/D); if (k <= 0){ mode = 'in'; arrived = t; still = 0; } }
    else if (mode === 'back') k = Math.min(1, k + dt*spd/D);
    else { k = 0; if (hold > 1.7 && !volIn()){ ptr.down = false; back(); } else if (still > 240){ still = 0; back(); } }
    a = pathA(k, al, MOUTH); s = Math.tan(a/2)/ta; const K = s*ta; wk = sm(.10, .60, K); wl = 1 - sm(1.4, 5, K); fold = .30*Math.sin(Math.PI*clamp1(k*1.15, 0, 1)); fw = [0, reduced ? 0 : 1.1*(1 - sm(0, 1, k))]; ln = reduced ? 0 : .26*Math.sin(Math.PI*k);
    pc = pathCam(tg, k, a, camW()); volStep(t, dt); if (k >= 1 && mode === 'back') arrive(t); }
  if (home || inW){ const sd = a > Math.PI/2 ? 1 : 0; if (sd !== side){ side = sd; if (k > .02){ riftAt = t; audio.rift(); } } }
  // взгляд: тяжёлая плавная камера; в покое решётка чуть плывёт. На пути yaw и pit — поворот головы относительно пути
  const ek = 1 - Math.exp(-dt*(mode === 'aim' ? 3.4 : path() ? 2.3 : 4.2)); if (still > 5 && mode === 'hub' && !reduced) yT += dt*.010*Math.min(1, (still - 5)/6); yaw += (yT - yaw)*ek; pit += (pT - pit)*ek;
  const jt = reduced ? .003 : .0105, A = nrm3(IZL.jit(tg, T, jt));
  // v240: кадр смены хода считается тем же способом, что и соседний: в «решётке» взгляд — от yaw и pit, в пути — от самого пути
  if (pc && mode !== 'hub'){ const w = mode === 'in' && !reduced ? sm(0, 6, t - arrived) : 0; cam = turn(pc, yaw + w*.010*Math.sin(T*.21), pit + w*.008*Math.sin(T*.17 + 1)); }
  else { const sw = reduced ? 0 : sm(0, 5, t - swayT)*(mode === 'aim' ? Math.max(0, 1 - aimT*1.6) : 1), f = faceOf(yaw + sw*(.010*Math.sin(T*.21) + .004*Math.sin(T*.53)), pit + sw*(.008*Math.sin(T*.17 + 1) + .003*Math.sin(T*.47))), rl = sw*.012*Math.sin(T*.13 + .6), rx = nrm3(crs3(f, [.03, 1, .02])), ru = crs3(rx, f); cam = { f, up: [0, 1, 2].map(i => ru[i]*Math.cos(rl) + rx[i]*Math.sin(rl)), fov: FOV() }; }
  wm += ((home ? 0 : 1) - wm)*Math.min(1, dt*(mode === 'exit' ? 1.5 : .5));
  // подсветка шара под рукой
  if (hov >= 0 && mode === 'hub' && hov !== hvI && hv < .05) hvI = hov; const hw = mode === 'hub' && hov === hvI && hov >= 0 ? 1 : mode === 'aim' ? 1 : mode === 'going' ? k : 0; if (mode === 'going' || mode === 'aim') hvI = tg; hv += (hw - hv)*Math.min(1, dt*(hw > hv ? 5 : 6));
  // звук: переход между голосами решётки и мира; в миг, когда стенка проходит сквозь нас, закладывает уши
  const rp = (t - riftAt)/.35, ap = (t - riftAt - .35)/1.6, to = inW ? cur : null, g = { from: 'lattice', to, mix: inW ? 1 - sm(.12, .85, k) : 0, tear: path() ? .75*Math.sin(Math.PI*k) : 0, phase: rp < 1 && rp >= 0 ? 'rift' : ap >= 0 && ap < 1 ? 'reassembly' : mode === 'going' && k > .45 || mode === 'back' && k < .45 && k > .02 ? 'call' : 'idle', p: rp < 1 && rp >= 0 ? rp : ap >= 0 && ap < 1 ? ap : clamp1(mode === 'going' ? (1 - k)/.55 : k/.45, 0, 1) };
  ws.update(dt, t); const au = audio.update(ws.current, g, t, dt); if (flareReq && allowFlash(t)) pulse = 1; flareReq = false; pulse *= Math.exp(-dt/.45); fade += (fadeTo - fade)*Math.min(1, dt*(fadeTo > fade ? .9 : 1.8));
  if (inW){ const id = cur, w = WORLDS[id], q = ws.current; ct = { k: keyOf(id), u: { uC: restC.f, uCx: restC.r, uCy: restC.u, uTimeA: worldT, uTimeB: worldT, uSeed: (tg*.618) % 1, uFold: fold*(reduced ? .3 : 1), uBreath: q.breath, uEnergy: q.energy, uDensity: q.density, uDisp: q.dispersion, uLow: au.low, uMid: au.mid, uHigh: au.high, uPulse: pulse, uHold: 0, uStill: Math.min(1, still/25), uTrail: w.trail*(mode === 'in' ? 1 : .8), uP: w.params || ZERO8, uColA: w.colA || ZERO3, uColB: w.colB || ZERO3, ...(w.vol ? volU() : null) } }; }
  // для теста: самый резкий поворот взгляда за вход, °/с (плавный путь — до 130; больше — склейка)
  if (camP){ const v = Math.acos(Math.min(1, Math.max(-1, Math.min(dot3(camP.f, cam.f), dot3(camP.up, cam.up)))))*57.3/Math.max(.0125, dt); if (v > jump){ jump = v; canvas.dataset.jump = v.toFixed(0); } } camP = cam;
  cursorFx(t, dt, hold); canvas.dataset.mode = mode;
  vis && vis.render({ f: cam.f, up: cam.up, fov: cam.fov, s, tg, A, D: LAT[tg][3], L: LDIR, rv, jit: jt, t: T, hv: [hvI + 1, hv], home: LH, lazy: mode === 'hub' && still > 13, nm: NM, sn: snOf(tg), sL, fw, ln, wb: wbk, go: k > .02 || mode !== 'dive', wm, nr: inW ? sm(.13, .60, s*ta) : 0, ct, wk, wl, fade: fade*(1 - .97*blink), ca: path() ? .002*Math.sin(Math.PI*k) : 0, bl: .30, flash: .05*pulse }, dt);
}
/* ---- «Медленный свет» ----
   Рамка снимка: x — вправо, y — вперёд, z — вверх, глаз в начале. Волн не больше трёх; каждая начинается медленно и разгоняется, чтобы дойти до дальних рощ */
let camP = null, jump = 0;
const waves = []; let frozen = false, touched = 0, autoAt = 0, eyeX = 0, eyeZ = 0, hdS = 0, hdP = [0, 9, 0], volR = 0;
function volBad(){ const p = vis && vis.pano && vis.pano('v1'); return !!(p && p.bad); }
function volIn(){ return mode === 'in' && !!WORLDS[worldAt(tg)].vol; }
const volYaw = () => { const c = camW(); return -.4276 - Math.atan(c.off[0]*c.tan*innerWidth/innerHeight); };   // просвет в лесу стоит под кротовой норой на любом экране
function volDir(v){ const y = volYaw(), x = dot3(v, restC.r), f = dot3(v, restC.f), z = dot3(v, restC.u), c = Math.cos(y), s = Math.sin(y); return nrm3([x*c + f*s, f*c - x*s, z]); }
const ctOf = a => 2.1*a + .16*a*a, tOf = c => (Math.sqrt(4.41 + .64*c) - 2.1)/.32;
function hit(d){ const p = vis && vis.pano && vis.pano('v1'), T = p ? p.far(d) : 14; return T > 280 ? { T: 26, sky: true } : { T, sky: false, wet: 1.7 + d[2]*T < .06 }; }
function light(d, g){ const h = hit(d), T = Math.min(h.T, 90), H = d.map(x => x*Math.max(.5, T - .15)); if (waves.length > 2) waves.sort((a, b) => b.age - a.age).shift(); waves.push({ H, age: 0, g }); autoAt = 0;
  // звон: до каких кристаллов и когда дойдёт волна
  const L0 = Math.hypot(...H), az = Math.atan2(d[0], d[1]), N = [1, 1.125, 1.25, 1.5, 1.6667], list = [{ t: 0, f: 41.2*8*N[Math.floor(Math.random()*5)], g: .055*g, p: 0 }]; for (let i = 0; i < 60 && list.length < 13; i++){ const a = az + (Math.random() - .5)*2.2, e = .02 + Math.random()*.22, q = [Math.sin(a)*Math.cos(e), Math.cos(a)*Math.cos(e), Math.sin(e)], r = hit(q); if (r.sky || r.wet) continue; const P = q.map(x => x*r.T), c = Math.hypot(P[0] - H[0], P[1] - H[1], P[2] - H[2]) + r.T - L0; if (c < 1.2 || c > 190) continue;
    list.push({ t: tOf(c), f: 41.2*N[Math.floor(Math.random()*5)]*(e > .12 ? 4 : Math.random() < .5 ? 8 : 16), g: .034*g/(1 + r.T/26), p: clamp1(Math.sin(a - az)*1.2, -.9, .9) }); } audio.ring(list); }
function touch(v){ if (!volIn()) return; touched++; light(volDir(v), 1); }
function volStep(t, dt){ if (!WORLDS[worldAt(tg)].vol) return; for (let i = waves.length - 1; i >= 0; i--){ if (!frozen) waves[i].age += dt; if (waves[i].age > 46) waves.splice(i, 1); }
  // в шаре лес виден освещённым — таким он и раскрывается вокруг, и только потом ложится ночь
  if (mode === 'going' && k > .3 && !waves.length && vis && vis.ready('v1')) waves.push({ H: [3.2, 9, -1], age: 9, g: 1.1, pre: true });
  // первая волна идёт сама — мир не должен показаться чёрным экраном; потом, если человек просто смотрит, — раз в полминуты
  if (!frozen) autoAt += dt; if (!frozen && (mode === 'going' && k < .10 && !waves.some(w => !w.pre) || mode === 'in' && autoAt > (touched ? 34 : 24))){ const y = mode === 'going' ? .52 : yaw + volYaw() + (Math.random() - .5)*.8; let b = null; for (let i = 0; i < 24; i++){ const a = y + (i - 12)*.018, d = nrm3([Math.sin(a), Math.cos(a), .03]), h = hit(d); if (!h.sky && !h.wet && (!b || h.T < b.T)) b = { d, T: h.T }; } if (b) light(b.d, mode === 'going' ? .9 : .75); autoAt = 0; }
  const w = reduced ? 0 : 1, px = ptr.has && mode === 'in' ? (ptr.x/innerWidth - .5) : 0, py = ptr.has && mode === 'in' ? (ptr.y/innerHeight - .5) : 0; eyeX += (w*(px*.34 + .05*Math.sin(t*.23)) - eyeX)*Math.min(1, dt*1.4); eyeZ += (w*(-py*.14 + .025*Math.sin(t*.31 + 1)) - eyeZ)*Math.min(1, dt*1.4);
  let on = 0; if (mode === 'in' && ptr.has && !ptr.ui && !onMouth(ptr.x, ptr.y)){ const d = volDir(rayAt(ptr.x, ptr.y)), h = hit(d); if (!h.sky && !h.wet && h.T < 120){ on = 1; const P = d.map(x => x*h.T), m = hdS < .05 ? 1 : Math.min(1, dt*7); hdP = hdP.map((x, i) => x + (P[i] - x)*m); } } hdS += (on - hdS)*Math.min(1, dt*3); }
const WV = new Float32Array(12), WG = new Float32Array(12);
function volU(){ for (let i = 0; i < 3; i++){ const w = waves[i]; if (!w){ WV[i*4 + 3] = -1; continue; } const c = ctOf(w.age); WV.set([...w.H, c], i*4); WG.set([w.g*(w.pre ? sm(.06, .40, k) : 1)*sm(0, .25, w.age)*(1 - sm(34, 46, w.age)), 1.8 + .7*c, 0, 0], i*4); }
  const y = volYaw() + yaw, dl = reduced ? 0 : -1.1*sm(0, .5, k); return { uWv: WV, uWg: WG, uYw: volYaw(), uHd: [...hdP, hdS], uEy: [eyeX*Math.cos(y) + dl*Math.sin(y), dl*Math.cos(y) - eyeX*Math.sin(y), eyeZ], uTime: worldT }; }
const ZERO8 = new Float32Array(8), ZERO3 = new Float32Array(3);
function cursorFx(t, dt, hold){
  const c = Math.min(1, dt*18), busy = path() || mode === 'aim', om = mode === 'in' && ptr.has && onMouth(ptr.x, ptr.y), want = mode === 'in' ? (volIn() ? 0 : Math.min(1, hold/1.7)) : mode === 'hub' ? Math.min(1, hold/.9) : 0; cx += (ptr.x - cx)*c; cy += (ptr.y - cy)*c; holdArc += (want - holdArc)*Math.min(1, dt*(want > holdArc ? 12 : 4));
  if (!coarse && izcur){ izcur.style.transform = `translate(${cx}px, ${cy}px) scale(${ptr.ui ? .55 : (hov >= 0 && mode === 'hub' || om ? 1.28 : 1) + .15*holdArc})`; izcur.style.opacity = ptr.has ? String(busy ? .18 : ptr.ui ? .5 : .55 + .35*holdArc) : '0'; izring.setAttribute('stroke-dasharray', `${(holdArc*100).toFixed(1)} 100`); }
  // подсказка — только когда рука отдыхает; после трёх входов тише
  const hm = mode === 'hub' && hov === LH, txt = !entered ? 'нажмите — включить звук' : mode === 'in' ? (volIn() && !om ? 'коснитесь кристалла — от него пойдёт свет' : 'кротовая нора — обратно к решётке') : hm ? 'наша вселенная — дорога домой' : hov >= 0 && worldAt(hov) === 'slow' ? 'лес, где свет идёт медленно — войти' : 'нажмите на шар — войти', on = !busy && !(volIn() && !om && touched > 0) && !ptr.down && !ptr.ui && t - arrived > (mode === 'in' && !om ? 4 : 1.5) && (t - ptr.at > (hm || om || mode === 'hub' && hov >= 0 && WORLDS[worldAt(hov)].vol ? .25 : 1.2) || coarse) && (ptr.has || coarse); if (mode === 'hub' && t - arrived < .1) seenHub++;
  if (izlab.textContent !== txt && labA < .02){ izlab.textContent = txt; labW = 0; } const aim = on && izlab.textContent === txt ? (seenHub > 60*3 ? .34 : .6) : 0; labA += (aim - labA)*Math.min(1, dt*(aim > labA ? 1.4 : 6)); izlab.style.opacity = labA.toFixed(3); if (!labW && labA > .01) labW = izlab.offsetWidth;
  if (!coarse){ const lw = labW || 220, lx = cx + 28 + lw > innerWidth - 12 ? cx - 28 - lw : cx + 28; izlab.style.transform = `translate(${lx}px, ${cy - 7}px)`; }
}
const IZAPI = {
  open, close, leave, prime,
  get active(){ return running; },
  // полотно полностью закрыло страницу — её можно не рисовать
  get opaque(){ return running && !closing && canvas && canvas.style.opacity === '1' && getComputedStyle(canvas).opacity === '1'; },
  // для проверок: поставить сцену в нужное место
  see(m, kk, i, dy){ if (i != null) tg = i; mode = m; k = kk; fade = fadeTo; worldT = 20; waves.length = 0; if (m === 'hub') lookTo(nrm3(LAT[tg]), true); else { yaw = yT = dy || 0; pit = pT = 0; } if (m === 'going' || m === 'back' || m === 'in') { restC = pathCam(tg, 0, Math.PI - MOUTH, camW()); if (WORLDS[worldAt(tg)].vol){ pit = pT = .085; } } }, light(x, y, age){ light(volDir(rayAt(x*innerWidth, y*innerHeight)), 1); waves[waves.length - 1].age = age; }, freeze(v){ frozen = v; }, get state(){ return { waves: waves.length, mode, k, s, tg, world: worldAt(tg), addr: ADDR, lv: vis && vis.lv, ms: vis && vis.ms }; }, get vis(){ return vis; }
};

return IZAPI;
})();


