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
let ahead = false, toneAt = -9, next = '', aimT = 0, out = false, woke = false, restC = null, restT = -1, over = false, lift = 0, swayT = 0, wm = 0, yaw = 0, pit = 0, yT = 0, pT = 0, hov = -1, hv = 0, hvI = -9;
const ptr = { x: -1, y: -1, down: false, t0: 0, mv: 0, lx: 0, ly: 0, type: 'mouse', id: 0, at: 0, has: false, ui: false };
let izcur = null, izring = null, izlab = null, cx = -100, cy = -100, holdArc = 0, labA = 0, labW = 0, seenHub = 0;
audio.onFlare(() => { flareReq = true; });
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); }, ez = x => x*x*x*(x*(6*x - 15) + 10), clamp1 = (x, a, b) => Math.max(a, Math.min(b, x));

/* у каждой вселенной постоянный адрес — место в решётке: вернулись к тому же шару — нашли тот же мир.
   Авторские миры достались ближним шарам, которых ничто не закрывает, остальные рождаются из номера места */
const ORDER = ['drops', 'slow', 'storm', 'twilight', 'flame', 'waterlights', 'corona', 'field', 'prism', 'light', 'iznanka', 'mandala', 'frost', 'nebula'], ADDR = {};
{ const hd = nrm3(LAT[LH]), Q = []; for (let i = 0; i < 90; i++) if (i !== LH && IZL.free(i)) Q.push([i, dot3(nrm3(LAT[i]), hd)]); Q.sort((a, b) => b[1] - a[1]); ORDER.forEach((id, j) => { if (Q[j]) ADDR[Q[j][0]] = id; }); ADDR[LH] = 'home'; }
// цвет оболочки у шаров с авторскими мирами; порядок = порядок портретов в maps/iz-worlds.webp (tools/nedra/glimpse.py)
const TINT = { drops: [.62, .86, 1], mandala: [1, .62, .92], slow: [.98, .80, .62], storm: [1, .66, .48], twilight: [1, .40, .30], frost: [.80, .95, 1], nebula: [.72, .42, 1], flame: [1, .42, .14], waterlights: [1, .30, .26], corona: [.96, .96, 1], field: [.35, 1, .72], prism: [.78, 1, .95], light: [1, .95, .82], iznanka: [1, .55, .62] }, NM = new Float32Array(64);
Object.entries(ADDR).forEach(([i, id]) => { const n = ORDER.indexOf(id); if (n >= 0) NM.set([...TINT[id], +i + 1], n*4); });
const snOf = i => { const n = ORDER.indexOf(ADDR[i]); return n < 0 ? [0, 0, 0, -1] : [...TINT[ADDR[i]], n]; };
function worldAt(i){ if (ADDR[i]) return ADDR[i]; const id = 'u' + i; WORLDS[id] = generateWorld((i*2654435761) >>> 0); return ADDR[i] = id; }
const keyOf = id => { const w = WORLDS[id]; return id === 'home' ? 'hole' : w.vol ? (volBad(w.vol) ? 'w8' : w.vol) : w.gen ? 'g' + w.family : w.idx ? 'w' + w.idx : 'h'; };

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
const onMouth = (x, y) => !nat && dot3(rayAt(x, y), nrm3(LAT[tg])) < -Math.cos(MOUTH*1.25);
const path = () => mode === 'fall' || mode === 'rise' || mode === 'dive' || mode === 'exit' || mode === 'going' || mode === 'back';
// шар выбран: сперва взгляд доворачивается к нему, потом начинается путь
function go(i){ if (mode !== 'hub' || i < 0) return; tg = i; lookTo(nrm3(LAT[i])); const id = worldAt(i); next = id === 'home' ? 'exit' : 'going'; aimT = 0; mode = 'aim'; vis && vis.prefetch(keyOf(id)); if (vis) vis.reset(); if (!reduced) audio.micro(); }
function back(){ if (mode !== 'in') return; mode = 'back'; k = 0; spd = 1; yaw0 = Math.atan2(Math.sin(yaw), Math.cos(yaw)); pit0 = pit; ws.setTarget(WORLDS.lattice.state); }
// выход на сайт — тем же путём, каким вошли, до того же кадра. Повторная просьба выйти — сразу
function leave(){ if (!running || closing) return; if (nat){ natLeave(); return; } if (out || mode === 'exit'){ close(); return; } if (mode === 'dive'){ mode = 'exit'; spd = 1.6; return; } out = true; if (mode === 'hub') go(LH); else if (mode === 'in') back(); else if (mode === 'going'){ mode = 'back'; const q = Math.max(.05, 1 - sm(0, .80, k)); yaw0 = yaw/q; pit0 = pit/q; } else if (mode === 'aim'){ mode = 'hub'; go(LH); } if (mode === 'back') spd = 1.5; }
function esc(){ if (nat){ leave(); return; } if (mode === 'in' && !out) back(); else leave(); }
function bind(){
  const el = canvas, now = () => performance.now()/1000;
  const mv = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = now(); ptr.type = e.pointerType; if (!ptr.has){ cx = ptr.x; cy = ptr.y; } ptr.has = e.pointerType !== 'touch'; ptr.ui = !!(e.target && e.target.closest && e.target.closest('.izexit,.izdims')); still = 0; if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = ptr.x - ptr.lx, dy = ptr.y - ptr.ly; ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.mv += Math.abs(dx) + Math.abs(dy); if (ptr.mv > 6 && !ptr.lock && (mode === 'hub' || mode === 'in')){ const c = FOV()/innerHeight*1.15; yT -= dx*c; pT = clamp1(pT + dy*c, -1.42, 1.42); } };
  const dn = e => { if (ptr.down) return; enter(); ptr.down = true; ptr.lock = false; ptr.id = e.pointerId; ptr.t0 = now(); ptr.mv = 0; ptr.lx = e.clientX; ptr.ly = e.clientY; mv(e); if (volIn() && volKey() === 'v2' && !onMouth(e.clientX, e.clientY)) ptr.lock = dropDown(rayAt(e.clientX, e.clientY));      // море в руке — взгляд стоит, даже если оно уже слилось с другим
      try { el.setPointerCapture(e.pointerId); } catch (er) {} };
  const up = e => { if (!ptr.down || e.pointerId !== ptr.id) return; ptr.down = false; const tap = ptr.mv <= 8 && now() - ptr.t0 < (volIn() ? 9 : .6) && e.type === 'pointerup'; if (!tap) return; if (path()) spd = Math.max(spd, 3.2); else if (mode === 'hub') go(pickBall(e.clientX, e.clientY)); else if (mode === 'in' && onMouth(e.clientX, e.clientY)) back(); else if (mode === 'in') touch(rayAt(e.clientX, e.clientY), false, now() - ptr.t0); };
  const key = e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; still = 0; if (e.key === 'Escape'){ e.preventDefault(); esc(); } else if (d && (mode === 'hub' || mode === 'in')){ e.preventDefault(); yT += d[0]*.22; pT = clamp1(pT + d[1]*.18, -1.42, 1.42); } else if ((e.key === 'Enter' || e.key === ' ') && !(e.target && e.target.closest && e.target.closest('button'))){ e.preventDefault(); if (path()) spd = Math.max(spd, 3.2); else if (mode === 'hub') go(pickBall(innerWidth/2, innerHeight/2)); else if (mode === 'in'){ if (volIn()) touch(cam.f, true); else back(); } } };
  const wh = e => { e.preventDefault(); still = 0; };
  el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wh, { passive: false }); addEventListener('pointermove', mv, true); addEventListener('keydown', key); el.style.touchAction = 'none';
  return () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wh); removeEventListener('pointermove', mv, true); removeEventListener('keydown', key); };
}

function open(opts = {}){
  if (running) return; if (!mount()){ if (opts.onExit) opts.onExit(); return; }
  onExit = opts.onExit || null; running = true; closing = 0; fade = 0; fadeTo = 1; tBase = performance.now()/1000 - 3; lostAt = 0; if (vis && vis.lost) rebuild(); vis && vis.reset();
  canvas.style.opacity = '0'; mode = 'dive'; tg = LH; k = 0; cam0 = opts.cam || CAM0; over = !!opts.cam; lift = 0; if (over) fade = 1; spd = 1; out = false; woke = false; still = 0; hov = -1; hv = 0; rv = 0; blink = 0; side = 1; riftAt = -9; ptr.down = false; yaw = pit = yT = pT = 0; camP = null; jump = 0; s = 1; ws.set(WORLDS.lattice.state); dives++;
  nat = opts.storm || null; if (nat){ natInit(); }
  if (!nat) vis && ['map', 'hole', 'uni'].forEach(vis.prefetch); ahead = false; if (nat) vis && vis.prefetch('jf'); else vis && vis.warm(['v4', 'v3', 'v2', 'v1', 'w9', 'h', ...VARIANTS.filter(v => v !== 'w9')]);
  izcur.style.display = coarse ? 'none' : 'block'; izlab.style.display = 'block'; izlab.style.opacity = '0'; labA = 0; holdArc = 0; canvas.style.transition = over ? 'opacity 2.6s ease-in-out' : 'opacity 1.1s ease'; canvas.style.display = 'block'; exitBtn.style.display = 'flex'; dimsBtn.style.display = nat ? 'none' : 'block'; exitBtn.setAttribute('aria-label', nat ? 'Подняться к Юпитеру' : 'Выйти из Изнанки');
  unbind = bind(); entered = false; if (primed) enter(); let last = performance.now()/1000;
  // не чаще 60 кадров/с на быстрых экранах; когда решётка просто плывёт перед неподвижным человеком — 30, чтобы компьютер остывал
  const frame = () => { if (!running) return; raf = requestAnimationFrame(frame); const t = performance.now()/1000, g = t - last; if (g < (mode === 'hub' && still > 14 && hv < .02 ? .030 : .0125)) return; last = t; step(t, Math.min(.1, g)); }; raf = requestAnimationFrame(frame);
}
// страница под полотном просыпается: дальше оно тает, а на его месте — тот же кадр
function wake(){ if (woke) return; woke = true; if (onExit) onExit(); }
function dissolve(){ if (closing) return; closing = 2; audio.fadeOut(); wake(); canvas.style.transition = 'opacity 2.2s ease-in-out'; canvas.style.opacity = '0'; [exitBtn, dimsBtn, izlab].forEach(e => { e.style.display = 'none'; }); setTimeout(stop, 2250); }
function stop(){ running = false; if (vis && !vis.lost) vis.free(); cancelAnimationFrame(raf); [canvas, exitBtn, dimsBtn, izcur, izlab].forEach(e => { e.style.display = 'none'; }); audio.suspend(); if (unbind) unbind(); unbind = null; if (nat){ if (nat.vid){ try { nat.vid.pause(); nat.vid.removeAttribute('src'); nat.vid.load(); } catch (e) {} } nat = null; } }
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
/* v242, правило Люсии: кротовая нора — напротив главного вида. В мир влетаем прямо, лицом к самой красивой композиции; шар смыкается позади и остаётся там норой.
   Взгляд пути один — вперёд, сквозь шар; верх тот же, что в решётке, поэтому нигде не кренит. Уходим из мира двояко: смотрим вперёд — отплываем спиной, мир сжимается в шар; смотрим на нору — входим в неё, а взгляд скользит вдоль её края к уходящему миру */
function worldCam(i, k, a){ const A = nrm3(LAT[i]), r = nrm3(crs3(A, [.03, 1, .02])), u = crs3(r, A), F = FOV(), rl = reduced ? 0 : .05*Math.sin(Math.PI*k), c = Math.cos(rl), q = Math.sin(rl), r2 = r.map((x, i) => x*c + u[i]*q); return { f: A, r: r2, u: u.map((x, i) => x*c - r[i]*q), fov: F + (Math.max(F, 1.32) - F)*sm(.25, 1.0, a)*sm(0, .46, k) }; }
let yaw0 = 0, pit0 = 0, sawMouth = false;
// двенадцать вселенных: у каждой своё небо (где центр её галактики), свой наклон диска. Центр галактики чаще у края круга — там он и горит кольцом
function IZUNI(l){ const h = n => { const x = Math.sin((l + 1)*12.9898 + n*78.233)*43758.5453; return x - Math.floor(x); }, own = l === IZG.NU - 1, a = own ? .40 : .30, f = holeF(a), B = own ? HB : holeB(.10 + 1.15*Math.pow(h(1), 1.4), h(2)*6.283), neg = v => v.map(x => -x), u = { ...holeU(f, B, 1), uTn: Math.tan(a), uWd: [4.9, 6.4], uSt: 120, uE1: own ? neg(B.sd) : B.sd, uE2: own ? neg(B.up) : B.up }; if (own) return u;
  // центр галактики — почти за дырой: её тяжесть растягивает его свет в яркое кольцо вдоль края (кольцо Эйнштейна), а сам пояс дугой пересекает круг
  const S = skyM([1.32, 1.46, 1.18, 1.50, 1.02, 1.38, .80, 1.26, 1.43, 1.12, 1.48, .62][l], h(3)*6.283, (h(4) - .5)*.8), M = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) M[c*3 + r] = S[0][r]*B.P[c] + S[1][r]*B.sd[c] + S[2][r]*B.up[c];
  u.uM = M; u.uT = 40 + l*37; u.uDk = [6, 21, .50 + .35*h(5), 1]; return u; }
function arrive(t){ mode = 'hub'; s = 1; k = 1; arrived = t; swayT = t; still = 0; lookTo(nrm3(LAT[tg]), true); }
function step(t, dt){
  const T = (t - tBase) % 2400, cur = worldAt(tg); if (vis && vis.lost){ if (!lostAt) lostAt = t; else if (t - lostAt > 2) rebuild(); }
  still = ptr.down ? 0 : still + dt; const al = Math.asin(RB/LAT[tg][3]), ta = Math.tan(al/2); let ct = null, wk = 0, wl = 1, fold = 0, pc = null, sL = 0, fw = null, ln = 0, wbk = 1, a = 0;
  const hold = ptr.down && ptr.mv <= 8 ? t - ptr.t0 : 0, home = mode === 'dive' || mode === 'exit', inW = mode === 'going' || mode === 'back' || mode === 'in' || mode === 'fall' || mode === 'rise', slow = reduced ? .25 : 1;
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
  } else if (mode === 'hub' || mode === 'aim'){ s = 1;
    // объёмные миры стоят рядом с нашим шаром, в них заходят первыми: их снимки приходят заранее, пока человек осматривается
    if (!ahead && t - arrived > 1.5){ ahead = true; const c = navigator.connection; if (window.fetch && !(c && c.saveData)){ const p = coarse ? 'p' : '', L = []; for (const k in VOL) for (const j in VOL[k].t) L.push(VOL[k].t[j][1]); (async () => { for (const n of L.reverse()) try { await (await fetch('maps/' + n + p + '.webp', { priority: 'low' })).blob(); } catch (e) {} })(); } }
    rv = Math.min(1, rv + dt); const w = mode === 'hub' && !ptr.down && !ptr.ui && ptr.has && ptr.x >= 0 ? pickBall(ptr.x, ptr.y) : -1; if (w !== hov){ hov = w; if (w >= 0 && vis) vis.prefetch(keyOf(worldAt(w))); if (w >= 0 && entered && t - toneAt > .5 && ORDER.includes(ADDR[w])){ toneAt = t; let q = WORLDS[ADDR[w]].audio.root; while (q < 190) q *= 2; audio.ring([{ t: 0, f: q, g: .030, p: clamp1((ptr.x/innerWidth - .5)*1.6, -.8, .8) }, { t: .05, f: q*1.5, g: .014, p: 0 }]); } }
    if (mode === 'aim'){ aimT += dt; if (Math.hypot(yT - yaw, pT - pit) < .006 || aimT > 2.6){ mode = next; k = 1; spd = out ? 1.5 : 1; worldT = 0; side = 0; yaw = pit = yT = pT = 0; pc = next === 'exit' ? pathCam(tg, 1, al, cam0) : worldCam(tg, 1, al); if (mode === 'going'){ restC = worldCam(tg, 0, Math.PI - MOUTH); ws.setTarget(WORLDS[cur].state); waves.length = 0; if (WORLDS[cur].vol) pT = .085; } } }
    else if (out) go(LH);
    else if (ptr.down && hold > .9){ const i = pickBall(ptr.x, ptr.y); ptr.down = false; go(i); } else if (still > 240){ const i = pickBall(innerWidth/2, innerHeight/2); still = 0; if (i >= 0 && i !== LH) go(i); }
  } else { rv = nat ? 0 : 1; worldT += dt; const D = 10.5*slow; if (nat) natStep(t, dt);
    if (mode === 'going'){ k = Math.max(!vis || vis.ready(keyOf(cur)) || k > .74 ? 0 : Math.min(k, .74), k - dt*spd/D); if (k <= 0){ mode = 'in'; arrived = t; still = 0; } }
    else if (mode === 'back') k = Math.min(1, k + dt*spd/D);
    else { k = 0; if (nat) still = Math.min(still, 100); if (hold > 1.7 && !volIn()){ ptr.down = false; back(); } else if (still > 240){ still = 0; back(); } }
    a = pathA(k, al, nat ? 2e-5 : MOUTH); s = Math.tan(a/2)/ta; const K = s*ta; wk = sm(.10, .60, K); wl = 1 - sm(1.4, 5, K); fold = .30*Math.sin(Math.PI*clamp1(k*1.15, 0, 1)); fw = [0, reduced ? 0 : 1.1*(1 - sm(0, 1, k))]; ln = reduced ? 0 : .26*Math.sin(Math.PI*k);
    pc = worldCam(tg, k, a); if (nat) pc.fov = nat.fov; if (mode === 'back'){ const q = 1 - sm(0, .80, k); yaw = yT = yaw0*q; pit = pT = pit0*q; } volStep(t, dt); if (k >= 1 && mode === 'back') arrive(t); }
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
  if (inW){ const id = cur, w = WORLDS[id], q = ws.current; ct = { k: keyOf(id), u: { uC: restC.f, uCx: restC.r, uCy: restC.u, uTimeA: worldT, uTimeB: worldT, uSeed: (tg*.618) % 1, uFold: fold*(reduced ? .3 : 1), uBreath: q.breath, uEnergy: q.energy, uDensity: q.density, uDisp: q.dispersion, uLow: au.low, uMid: au.mid, uHigh: au.high, uPulse: pulse, uHold: 0, uStill: Math.min(1, still/25), uTrail: w.trail*(mode === 'in' ? 1 : .8), uP: w.params || ZERO8, uColA: w.colA || ZERO3, uColB: w.colB || ZERO3, ...(w.vol === 'v1' ? volU() : w.vol === 'v2' ? dropU() : w.vol === 'v3' ? stormU() : w.vol === 'v4' ? twU() : null) } }; if (nat){ if (nat.J) ct = { k: 'jf', u: nat.J, map: nat.S.map, vid: nat.vq > -.05 ? nat.vid : null }; else ct.vid = nat.vm > 0 ? nat.vid : null; } }
  // для теста: самый резкий поворот взгляда за вход, °/с (плавный путь — до 130; больше — склейка)
  const cN = nat && nat.J ? nat.jc : cam; if (camP && !!camP.jc === !!cN.jc){ const v = Math.acos(Math.min(1, Math.max(-1, Math.min(dot3(camP.f, cN.f), dot3(camP.up, cN.up)))))*57.3/Math.max(.0125, dt); if (v > jump){ jump = v; canvas.dataset.jump = v.toFixed(0); canvas.dataset.jq = mode + (nat ? ' ' + nat.q.toFixed(3) + ' ' + nat.vq.toFixed(3) + ' dt ' + dt.toFixed(3) : ''); } } camP = cN;
  if (mode === 'in' && dot3(cam.f, A) < -.86) sawMouth = true; cursorFx(t, dt, hold); canvas.dataset.mode = mode;
  vis && vis.render({ f: cam.f, up: cam.up, fov: cam.fov, s, tg, A, D: LAT[tg][3], L: LDIR, rv, jit: jt, t: T, hv: [hvI + 1, hv], home: LH, lazy: mode === 'hub' && still > 13, nm: NM, sn: snOf(tg), sL, fw, ln, wb: wbk, go: k > .02 || mode !== 'dive', wm, nr: inW ? sm(.13, .60, s*ta) : 0, ct, wk, wl, fade: fade*(1 - .97*blink), ca: path() ? .002*Math.sin(Math.PI*k) : 0, bl: .30, flash: .05*pulse }, dt);
}
/* ---- «Медленный свет» ----
   Рамка снимка: x — вправо, y — вперёд, z — вверх, глаз в начале. Волн не больше трёх; каждая начинается медленно и разгоняется, чтобы дойти до дальних рощ */
let camP = null, jump = 0;
const waves = []; let frozen = false, touched = 0, autoAt = 0, eyeX = 0, eyeZ = 0, hdS = 0, hdP = [0, 9, 0], volR = 0;
function volBad(k){ const p = vis && vis.pano && vis.pano(k); return !!(p && p.bad); }
function volIn(){ return mode === 'in' && !!WORLDS[worldAt(tg)].vol; }
const volKey = () => WORLDS[worldAt(tg)].vol, MAINAZ = { v1: 0, v2: .09, v3: -.82, v4: .10 }, volYaw = () => MAINAZ[volKey()] + (volKey() === 'v3' ? stormR : 0);   // главный вид каждого мира: азимут снимка, куда смотрим, влетев
function volDir(v){ const y = volYaw(), x = dot3(v, restC.r), f = dot3(v, restC.f), z = dot3(v, restC.u), c = Math.cos(y), s = Math.sin(y); return nrm3([x*c + f*s, f*c - x*s, z]); }
const ctOf = a => 2.1*a + .16*a*a, tOf = c => (Math.sqrt(4.41 + .64*c) - 2.1)/.32;
function hit(d){ const p = vis && vis.pano && vis.pano('v1'), T = p ? p.far(d) : 14; return T > 280 ? { T: 26, sky: true } : { T, sky: false, wet: 1.7 + d[2]*T < .06 }; }
function light(d, g){ const h = hit(d), T = Math.min(h.T, 90), H = d.map(x => x*Math.max(.5, T - .15)); if (waves.length > 2) waves.sort((a, b) => b.age - a.age).shift(); waves.push({ H, age: 0, g }); autoAt = 0;
  // звон: до каких кристаллов и когда дойдёт волна
  const L0 = Math.hypot(...H), az = Math.atan2(d[0], d[1]), N = [1, 1.125, 1.25, 1.5, 1.6667], list = [{ t: 0, f: 41.2*8*N[Math.floor(Math.random()*5)], g: .055*g, p: 0 }]; for (let i = 0; i < 60 && list.length < 13; i++){ const a = az + (Math.random() - .5)*2.2, e = .02 + Math.random()*.22, q = [Math.sin(a)*Math.cos(e), Math.cos(a)*Math.cos(e), Math.sin(e)], r = hit(q); if (r.sky || r.wet) continue; const P = q.map(x => x*r.T), c = Math.hypot(P[0] - H[0], P[1] - H[1], P[2] - H[2]) + r.T - L0; if (c < 1.2 || c > 190) continue;
    list.push({ t: tOf(c), f: 41.2*N[Math.floor(Math.random()*5)]*(e > .12 ? 4 : Math.random() < .5 ? 8 : 16), g: .034*g/(1 + r.T/26), p: clamp1(Math.sin(a - az)*1.2, -.9, .9) }); } audio.ring(list); }
function touch(v, enterKey, held){ if (!volIn()) return; if (volKey() === 'v4'){ twTap(volDir(v)); return; } if (volKey() === 'v3'){ stormTap(volDir(v), held || 0); return; } if (volKey() === 'v2'){ enterKey ? dropPull() : dropTap(v); return; } touched++; light(volDir(v), 1); }
function volStep(t, dt){ const V = WORLDS[worldAt(tg)].vol; if (!V) return; if (V === 'v2'){ dropStep(t, dt); return; } if (V === 'v3'){ stormStep(t, dt); return; } if (V === 'v4'){ twStep(t, dt); return; } for (let i = waves.length - 1; i >= 0; i--){ if (!frozen) waves[i].age += dt; if (waves[i].age > 46) waves.splice(i, 1); }
  // в шаре лес виден освещённым — таким он и раскрывается вокруг, и только потом ложится ночь
  if (mode === 'going' && k > .3 && !waves.length && vis && vis.ready('v1')) waves.push({ H: [3.2, 9, -1], age: 9, g: 1.1, pre: true });
  // первая волна идёт сама — мир не должен показаться чёрным экраном; потом, если человек просто смотрит, — раз в полминуты
  if (!frozen) autoAt += dt; if (!frozen && (mode === 'going' && k < .10 && !waves.some(w => !w.pre) || mode === 'in' && autoAt > (touched ? 34 : 24))){ const y = mode === 'going' ? .52 : yaw + volYaw() + (Math.random() - .5)*.8; let b = null; for (let i = 0; i < 24; i++){ const a = y + (i - 12)*.018, d = nrm3([Math.sin(a), Math.cos(a), .03]), h = hit(d); if (!h.sky && !h.wet && (!b || h.T < b.T)) b = { d, T: h.T }; } if (b) light(b.d, mode === 'going' ? .9 : .75); autoAt = 0; }
  const w = reduced ? 0 : 1, px = ptr.has && mode === 'in' ? (ptr.x/innerWidth - .5) : 0, py = ptr.has && mode === 'in' ? (ptr.y/innerHeight - .5) : 0; eyeX += (w*(px*.34 + .05*Math.sin(t*.23)) - eyeX)*Math.min(1, dt*1.4); eyeZ += (w*(-py*.14 + .025*Math.sin(t*.31 + 1)) - eyeZ)*Math.min(1, dt*1.4);
  let on = 0; if (mode === 'in' && ptr.has && !ptr.ui && !onMouth(ptr.x, ptr.y)){ const d = volDir(rayAt(ptr.x, ptr.y)), h = hit(d); if (!h.sky && !h.wet && h.T < 120){ on = 1; const P = d.map(x => x*h.T), m = hdS < .05 ? 1 : Math.min(1, dt*7); hdP = hdP.map((x, i) => x + (P[i] - x)*m); } } hdS += (on - hdS)*Math.min(1, dt*3); }
/* ---- «Мир капель» ----
   Рамка та же: x — вправо, y — вперёд, z — вверх. Тело — сфера радиуса R с главным колебанием y («вытянуто — сплюснуто»), как у настоящей капли ●:
   период растёт как R^1,5 ●, сам он ускорен в угоду глазу ○. Слияние — четверть того же колебания: две сферы на расстоянии D·y, объём сохраняется ●, мостик растёт с первого касания */
const DMX = 12, DA = new Float32Array(DMX*4), DB = new Float32Array(DMX*4), DK = new Float32Array(DMX*4), SUN = nrm3([Math.sin(.4538)*Math.cos(.1396), Math.cos(.4538)*Math.cos(.1396), Math.sin(.1396)]);
let drops = [], grab = null, demo = 0, dropT = 0, merged = 0, frz = false; const len3 = v => Math.hypot(v[0], v[1], v[2]), add3 = (a, b, k) => [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k], cb = x => x*x*x;
const pol = (az, el, d) => { az *= Math.PI/180; el *= Math.PI/180; return [Math.sin(az)*Math.cos(el)*d, Math.cos(az)*Math.cos(el)*d, Math.sin(el)*d]; };
const newDrop = (p, R, o) => ({ p, v: [0, 0, 0], R, n: [1, 0, 0], y: 0, yv: 0, c: .30, rip: .012, ph: Math.random()*6, home: p.slice(), grow: 1, pair: null, ...o });
function dropInit(){ grab = null; demo = 1; dropT = 0; drops = [newDrop(pol(4, -3, 16), 3.0, { y: .15 }), newDrop(pol(30, 3, 16.5), 2.5, { y: -.12 }), newDrop(pol(-40, -10, 30), 3.4, { y: .2 }), newDrop(pol(38, -10, 17.5), 1.75, { y: -.2 }), newDrop(pol(10, 19, 38), 2.4, { y: .2 }), newDrop(pol(104, 4, 17), 2.7, { y: .2 }), newDrop(pol(150, -8, 21), 2.2), newDrop(pol(178, 6, 24), 3.6, { y: -.2 }), newDrop(pol(-112, 0, 18), 2.9, { y: .1 }), newDrop(pol(13, -13, 11.5), .34), newDrop(pol(16.5, -15, 12), .16), newDrop(pol(-86, 9, 14), .5)]; }
const vol2 = (L, a, b) => L >= a + b ? cb(a) + cb(b) : L <= Math.abs(a - b) ? cb(Math.max(a, b)) : cb(a) + cb(b) - .0625/L*Math.pow(a + b - L, 2)*(L*L + 2*L*(a + b) - 3*(a - b)*(a - b));      // объём двух сфер в единицах 4π/3
const omg = R => 2*Math.PI/Math.max(.55, 7.6*Math.pow(R/3.5, 1.5));
function fuse(A, B){ const a = A.R >= B.R ? A : B, b = a === A ? B : A, ma = cb(a.R), mb = cb(b.R), M = ma + mb, d = add3(b.p, a.p, -1), L = len3(d), n = d.map(x => x/L), R = Math.cbrt(M), w = Math.min(1, 2*Math.pow(b.R/a.R, 1.5)), vr = dot3(add3(b.v, a.v, -1), n);
  a.pair = { a: a.R, b: b.R, D: L, t: 0 }; a.p = a.p.map((x, i) => (x*ma + b.p[i]*mb)/M); a.v = a.v.map((x, i) => (x*ma + b.v[i]*mb)/M); a.home = a.home.map((x, i) => (x*ma + b.home[i]*mb)/M); a.n = n; a.R = R; a.y = 1; a.yv = Math.min(0, vr/L)*.6; a.c = Math.min(.40, L*w/(3*R)); a.rip = Math.max(a.rip, .010 + .030*w); a.grow = 1;
  drops.splice(drops.indexOf(b), 1); if (grab && (grab.b === b || grab.b === a)) grab = null; if (mode === 'in' && b.R > .8) merged += demo ? 0 : 1; if (b.R > .8) demo = 0; const h = nrm3(a.p); audio.glug(b.R, Math.min(1, .35 + b.R*.25)*Math.min(1, 18/len3(a.p)), clamp1(Math.sin(Math.atan2(h[0], h[1]) - yaw - volYaw()), -.8, .8)); }
function dropAt(d){ let g = null, bt = 1e9; const e = [eyeX*2, 0, eyeZ*2]; for (const b of drops){ const q = add3(b.p, e, -1), t = dot3(q, d); if (t < 0) continue; const r = Math.hypot(...add3(q, d, -t)), R = b.pair ? (b.pair.a + b.pair.b + b.pair.D*Math.max(0, b.y))*.5 : b.R; if (r < R*1.04 + t*.006 && t < bt){ bt = t; g = b; } } return g && { b: g, t: bt }; }
function dropDown(v){ const h = dropAt(volDir(v)); if (!h) return false; grab = { b: h.b, t: h.t, off: add3(h.b.p, volDir(v), -h.t), d: volDir(v) }; return true; }
function dropTap(v){ const d = volDir(v), h = dropAt(d); if (!h) return; const b = h.b; touched++; b.v = add3(b.v, d, 1.6/(1 + b.R*.25)); if (!b.pair && Math.abs(b.y) < .5){ b.n = d.slice(); b.yv -= omg(b.R)*.55; } b.rip = Math.min(.05, b.rip + .025); audio.glug(b.R, .22, 0); }
function dropPull(){ let A = null, B = null, best = 1e9; const f = volDir(cam.f); for (const a of drops) for (const b of drops) if (a !== b && a.R >= b.R && b.R > .8 && dot3(nrm3(a.p), f) > .75 && dot3(nrm3(b.p), f) > .75){ const d = len3(add3(a.p, b.p, -1)); if (d < best){ best = d; A = a; B = b; } } if (A){ A.pull = B; B.pull = A; } }
function dropStep(t, dt){ if (mode === 'going' && k > .9 && dropT > 0 || !drops.length) dropInit(); if (frz) return; dt = Math.min(dt, .05); const live = mode === 'in' || k < .34; if (live) dropT += dt;
  const px = ptr.has && mode === 'in' ? ptr.x/innerWidth - .5 : 0, py = ptr.has && mode === 'in' ? ptr.y/innerHeight - .5 : 0, w = reduced ? 0 : 1; eyeX += (w*(px*.40 + .06*Math.sin(t*.21)) - eyeX)*Math.min(1, dt*1.2); eyeZ += (w*(-py*.20 + .04*Math.sin(t*.29 + 1)) - eyeZ)*Math.min(1, dt*1.2);
  // рука: море тяжёлое, идёт за ней с опозданием; по глубине само подтягивается к соседнему — иначе их не сблизить
  if (grab){ if (!ptr.down || mode !== 'in') grab = null; else { const b = grab.b, d = volDir(rayAt(ptr.x, ptr.y)); let nb = null, na = .42; for (const o of drops) if (o !== b && o.R > .25){ const a = Math.acos(clamp1(dot3(nrm3(o.p), d), -1, 1)) - (o.R + b.R)/len3(o.p); if (a < na){ na = a; nb = o; } } if (nb) grab.t += (len3(nb.p) - grab.t)*Math.min(1, dt*1.3*(1 - na/.42));
      const tp = add3(add3([0, 0, 0], d, grab.t), grab.off, 1), s = 5.2/(1 + b.R*.22), f = add3(tp, b.p, -1), fl = len3(f); b.v = b.v.map((x, i) => x + (f[i]*s - x*2.6)*dt); const sp = len3(b.v), mx = 9; if (sp > mx) b.v = b.v.map(x => x*mx/sp); b.home = b.p.slice(); if (!b.pair && fl > .3){ const m = Math.min(1, dt*2.2); b.n = nrm3(add3(b.n.map(x => x*(1 - m)), f.map(x => x/fl*(dot3(b.n, f) < 0 ? -1 : 1)), m)); b.yt = Math.min(.55, fl*.10); } } }
  if (demo && live){ const [A, B] = drops; if (A && B && !A.pair && !B.pair && (!grab || grab.b !== A && grab.b !== B)){ const d = add3(B.p, A.p, -1), L = len3(d), s = .62*sm(0, 2.5, dropT); A.v = A.v.map((x, i) => x + (d[i]/L*s*.8 - x)*Math.min(1, dt*1.5)); B.v = B.v.map((x, i) => x - (d[i]/L*s + x)*Math.min(1, dt*1.5)); A.home = A.p.slice(); B.home = B.p.slice(); } }
  for (const b of drops){ const om = omg(b.R), g = .15*om, held = grab && grab.b === b; if (!held) b.yt = 0;
    if (b.pull){ if (drops.includes(b.pull) && !b.pair && !b.pull.pair && !held){ const d = add3(b.pull.p, b.p, -1), L = len3(d); b.v = b.v.map((x, i) => x + (d[i]/L*1.1 - x)*Math.min(1, dt*1.4)); b.home = b.p.slice(); } else b.pull = null; }
    if (!held) b.v = b.v.map((x, i) => (x + ((b.home[i] - b.p[i])*.06 + (demo ? 0 : .02*Math.sin(t*.17 + b.ph*3 + i*2)))*dt)*Math.exp(-.42*dt)); b.p = add3(b.p, b.v, dt);
    // не подпускать вплотную к глазу; большое море держится дальше
    const L = len3(b.p), mn = 6 + b.R*2.1; if (L < mn && !held){ const u = b.p.map(x => x/L); b.p = add3(b.p, u, (mn - L)*Math.min(1, dt*.8)); if (len3(b.home) < mn) b.home = u.map(x => x*mn); }
    const n = Math.max(1, Math.ceil(dt*om/.12)), h = dt/n; for (let i = 0; i < n; i++){ b.yv += (-om*om*(b.y - (b.pair ? 0 : (b.yt || 0))) - 2*g*b.yv)*h; b.y += b.yv*h; } if (b.pair){ b.pair.t += dt; if (b.y <= .02) b.pair = null; } else b.y = clamp1(b.y, -1.1, 1.1);
    b.rip += (.012 - b.rip)*Math.min(1, dt*.28); b.ph += dt*Math.min(6, om*1.5); if (b.grow < 1) b.grow = Math.min(1, b.grow + dt/14); }
  // касание
  for (let i = 0; i < drops.length; i++) for (let j = i + 1; j < drops.length; j++){ const a = drops[i], b = drops[j]; if (a.grow < 1 || b.grow < 1) continue; const d = add3(b.p, a.p, -1), L = len3(d); if (a.pair || b.pair){ const s = a.R + b.R + .4; if (L < s){ const f = (s - L)/L*dt*1.5; a.v = add3(a.v, d, -f); b.v = add3(b.v, d, f); } } else if (L < (a.R + b.R)*.997){ fuse(a, b); i = 99; break; } }
  // морей стало мало — новое сгущается из облаков там, куда не смотрят
  if (mode === 'in' && drops.filter(b => b.R > .8).length < 7 && drops.length < DMX){ const f = Math.atan2(...volDir(cam.f)), a = (f + (Math.random() < .5 ? -1 : 1)*(1.3 + Math.random()*1.4))*57.3, p = pol(a, -10 + Math.random()*24, 16 + Math.random()*10), R = 1.8 + Math.random()*1.5; if (drops.every(b => len3(add3(b.p, p, -1)) > b.R + R + 2.5)) drops.push(newDrop(p, R, { grow: .01, y: .1 })); } }
function dropU(){ const L = drops.slice(0, DMX); L.forEach((b, i) => { const P = b.pair; if (P){ const D = P.D*Math.max(.001, b.y); let lo = 1, hi = b.R/P.a; const V = cb(b.R); for (let j = 0; j < 14; j++){ const m = (lo + hi)/2; if (vol2(D, P.a*m, P.b*m) < V) lo = m; else hi = m; } const ma = cb(P.a), mb = cb(P.b), M = ma + mb, a = add3(b.p, b.n, -D*mb/M), c = add3(b.p, b.n, D*ma/M);
      DA.set([...a, P.a*lo], i*4); DB.set([...c, P.b*lo], i*4); DK.set([P.b*1.15*(1 - Math.exp(-P.t*2.2))*sm(0, .8, b.y) + 1e-3, 0, b.rip, b.ph], i*4); }
    else { const g = b.grow < 1 ? Math.cbrt(sm(0, 1, b.grow)) : 1; DA.set([...b.p, b.R*g], i*4); DB.set([...b.n, 0], i*4); DK.set([0, clamp1(b.c*b.y, -.32, .45), b.rip, b.ph], i*4); } });
  const y = volYaw() + yaw, dl = reduced ? 0 : -3.2*sm(0, .5, k), ex = eyeX*2; return { uDa: DA, uDb: DB, uDk: DK, uDn: L.length, uSun: SUN, uYw: volYaw(), uEy: [ex*Math.cos(y) + dl*Math.sin(volYaw()), dl*Math.cos(volYaw()) - ex*Math.sin(y), eyeZ*2], uTime: worldT }; }
/* ---- «Сердце бури» ----
   Восемь бурь вокруг: [азимут, даль в км] — те же, что в tools/nedra/jupgrid.py, но зеркально: снимок отражён (juppack.py), чтобы спираль закручивалась как у северного циклона ●. Время идёт в 20 раз быстрее настоящего ○: иначе гром пришлось бы ждать больше минуты
   (звук в водороде — ~0,9 км/с ◐), а круг циклона — часами. Вспышек не больше двух в секунду, какой бы долгой ни была цепь: так безопасно для глаз */
const ST = [[-24, 66], [66, 118], [-70, 122], [-126, 100], [174, 84], [118, 142], [-2, 196], [-46, 205]], STD = new Float32Array(ST.flatMap(([a]) => [Math.sin(a*Math.PI/180), Math.cos(a*Math.PI/180)])), FL = new Float32Array(8), SG = [.80, 1, 1, .85, .50, 1, 1.2, 1.2], bolts = [], EL = new Float32Array(4);
let stormR = 0, stormN = 3, charge = 0, chI = 0, elve = null, stormT = 0;
const stormAt = d => { const n = Math.hypot(d[0], d[1]) || 1; let b = 0, m = -9; ST.forEach((s, i) => { const v = (d[0]*STD[i*2] + d[1]*STD[i*2 + 1])/n - s[1]*.00012; if (v > m){ m = v; b = i; } }); return b; };
// n — через сколько секунд, g — сила; главный удар и чаще всего один повторный
function strike(i, g, wait, one){ bolts.push({ i, g, t: -wait, on: false }); if (!one && !reduced && Math.random() < .65) bolts.push({ i, g: g*(.45 + .3*Math.random()), t: -wait - .20 - Math.random()*.16, on: false, re: true }); }
function stormTap(d, held){ touched++; const i = stormAt(d); stormN = Math.max(stormN, 4); if (held > 1.1){ const o = ST.map((s, j) => j).sort((a, b) => ((ST[a][0] - ST[i][0] + 720) % 360) - ((ST[b][0] - ST[i][0] + 720) % 360)); o.forEach((j, n) => strike(j, n ? .9 : 1.25, n*.55, true)); stormN = 9; } else strike(i, 1, 0); }
function stormStep(t, dt){ if (frozen) return; dt = Math.min(dt, .05); if (mode === 'going' && k > .9){ bolts.length = 0; stormR = 0; stormN = 0; elve = null; charge = 0; } const live = mode === 'in' || k < .34; if (live && !reduced) stormR += dt*.0016; stormT += dt;
  if (live && (stormN -= dt) < 0){ const f = mode === 'in' ? Math.atan2(...volDir(cam.f)) : -.6, near = ST.map((s, i) => i).sort((a, b) => Math.cos(ST[b][0]*Math.PI/180 - f) - Math.cos(ST[a][0]*Math.PI/180 - f)), i = mode === 'going' ? 0 : near[Math.floor(Math.pow(Math.random(), 1.5)*8)]; strike(i, .55 + .4*Math.random(), 0); stormN = 3.5 + Math.random()*6.5; }
  FL.fill(0); for (let n = bolts.length - 1; n >= 0; n--){ const b = bolts[n]; b.t += dt; if (!b.on && b.t >= 0){ if (!allowFlash(t)){ if (b.re) bolts.splice(n, 1); else b.t = -.12; continue; } b.on = true; b.t = 0;
      if (!b.re){ const s = ST[b.i], a = s[0]*Math.PI/180 - Math.atan2(...volDir(cam.f)); if (mode === 'in' || k < .2) audio.thunder(s[1]/.9/20, Math.min(1, 66/s[1])*Math.min(1, b.g), clamp1(Math.sin(a), -.85, .85)); if (s[1] > 100 && !elve && Math.random() < .22) elve = { i: b.i, t: 0 }; } }
    if (!b.on) continue; const v = reduced ? sm(0, .7, b.t)*Math.exp(-Math.max(0, b.t - .7)/.8)*.6 : sm(-.01, .035, b.t)*(.72*Math.exp(-b.t/.11) + .28*Math.exp(-b.t/.52)); FL[b.i] += b.g*v*SG[b.i]; if (b.t > 4) bolts.splice(n, 1); }
  // рука держит облако — в буре копится заряд, она светится изнутри
  const h = mode === 'in' && ptr.down && ptr.mv <= 8 ? t - ptr.t0 : 0; if (h > .25 && charge < .02) chI = stormAt(volDir(rayAt(ptr.x, ptr.y))); charge += ((h > .25 ? sm(.25, 1.7, h) : 0) - charge)*Math.min(1, dt*(h > .25 ? 4 : 9)); FL[chI] += SG[chI]*charge*.10*(.75 + .25*Math.sin(t*5.3)*Math.sin(t*3.1));
  if (elve){ elve.t += dt; const s = ST[elve.i], x = elve.t/1.5; EL.set([STD[elve.i*2]*s[1], STD[elve.i*2 + 1]*s[1], 30 + 330*x, .20*sm(0, .10, x)*Math.pow(Math.max(0, 1 - x), 1.6)]); if (x > 1) elve = null; } else EL[3] = 0;
  const w = reduced ? 0 : 1, px = ptr.has && mode === 'in' ? ptr.x/innerWidth - .5 : 0, py = ptr.has && mode === 'in' ? ptr.y/innerHeight - .5 : 0; eyeX += (w*(px*1.5 + .25*Math.sin(t*.19)) - eyeX)*Math.min(1, dt*1.1); eyeZ += (w*(-py*.7 + .18*Math.sin(t*.27 + 1)) - eyeZ)*Math.min(1, dt*1.1); }
function stormU(){ const y = volYaw() + yaw, dl = reduced ? 0 : -3.4*sm(0, .5, k); return { uFl: FL, uSt: STD, uEl: EL, uYw: volYaw(), uEy: [eyeX*Math.cos(y) + dl*Math.sin(volYaw()), dl*Math.cos(volYaw()) - eyeX*Math.sin(y), eyeZ], uTime: worldT, uVm: nat ? nat.vm : 0, uFg: nat ? nat.fg : 0, uVb: VB1 }; }
/* ---- v243: второй вход — из ветки «Юпитер», без решётки ----
   Спуск одним движением. q — ход полёта: q < 0 — от шара Юпитера на странице до высоты 800 км (рисует VOLJF), 0…1 — съёмка пролёта (film/storm, tools/nedra/jupfly.py), после 1 — сама буря.
   camQ(q) — та же камера, что в jupfly.py, продолженная вверх; всё зеркально по x: в северном полушарии циклон крутится против часовой стрелки ● */
let nat = null; const RJ = 71492, SAZ = -58*Math.PI/180, SLOC = [Math.sin(SAZ)*Math.cos(.05236), Math.cos(SAZ)*Math.cos(.05236), Math.sin(.05236)], QS = -4.2, VDUR = 250/30;
const mix3 = (a, b, w) => a.map((x, i) => x + (b[i] - x)*w), M9 = (a, b, c) => new Float32Array([...a, ...b, ...c]);
function camQ(q){ const u = 1 - q, s = u <= 1 ? Math.pow(Math.max(0, u), 2.9) : 1 + .6*(1 - Math.exp(-2.9*(u - 1)/.6)), Z = 800*Math.pow(Math.max(0, u), 3.6), B = 1080*Math.pow(Math.max(0, u), 3.45), a = .82 - .62*s, h = [Math.sin(a), -Math.cos(a)];
  let P = [h[0]*B, h[1]*B, Z]; if (u > 1){ const an = B/RJ/(1 + .5*B/RJ), Q = [h[0]*(RJ + Z)*Math.sin(an), h[1]*(RJ + Z)*Math.sin(an), (RJ + Z)*Math.cos(an) - RJ]; P = mix3(P, Q, sm(1, 1.6, u)); }
  const az = .82 - .40*s, p = .085 - 1.085*sm(0, 1, Math.pow(Z/800, .40)), kr = .07*Math.sin(Math.PI*Math.max(0, Math.min(1, q*1.15))), f0 = [Math.sin(az)*Math.cos(p), Math.cos(az)*Math.cos(p), Math.sin(p)], r0 = [Math.cos(az), -Math.sin(az), 0], u0 = crs3(r0, f0), r1 = r0.map((x, i) => x*Math.cos(kr) + u0[i]*Math.sin(kr)), u1 = u0.map((x, i) => x*Math.cos(kr) - r0[i]*Math.sin(kr));
  let f = [-f0[0], f0[1], f0[2]], r = [r1[0], -r1[1], -r1[2]], up = [-u1[0], u1[1], u1[2]]; if (u > 1.1){ f = nrm3(mix3(f, nrm3(P.map(x => -x)), sm(1.1, 2.4, u))); r = nrm3(crs3(f, up)); up = crs3(r, f); }
  return { P, f, r, u: up, Z }; }
const VB1 = (() => { const c = camQ(1); return M9(c.r, c.u, c.f); })();
// кадр страницы: где камера относительно шара. S: { m — вид → карта (по столбцам), c — центр шара в виде, r — его радиус, L — Солнце на карте, tan, of — сдвиг кадра, map }
function natSite(S){ const R = v => [0, 1, 2].map(i => S.m[i]*v[0] + S.m[3 + i]*v[1] + S.m[6 + i]*v[2]), k = RJ/S.r, P0 = R(S.c).map(x => -x*k), d0 = nrm3(P0), L = S.L, ph = 50*Math.PI/180, A = Math.hypot(L[0], L[2]), l0 = Math.atan2(L[0], L[2]), w = Math.acos(clamp1((Math.sin(.05236) - Math.sin(ph)*L[1])/Math.cos(ph)/A, -1, 1));
  // место прибытия: 50-я широта, линия, где Солнце стоит на 3° над горизонтом; из двух таких — та, что видна
  const n = [l0 + w, l0 - w].map(l => [Math.cos(ph)*Math.sin(l), Math.sin(ph), Math.cos(ph)*Math.cos(l)]).sort((a, b) => dot3(b, d0) - dot3(a, d0))[0], h = nrm3(L.map((x, i) => x - n[i]*dot3(n, L))), lf = crs3(n, h), Y = nrm3(h.map((x, i) => x*Math.cos(SAZ) + lf[i]*Math.sin(SAZ))), X = crs3(Y, n), T = v => [dot3(v, X), dot3(v, Y), dot3(v, n)];
  const P = T(P0); P[2] -= RJ; S.uM = M9(X, Y, n); S.cam = { P, f: T(R([0, 0, -1])), r: T(R([1, 0, 0])), u: T(R([0, 1, 0])), Z: Math.hypot(...P0) - RJ }; }
// поворот: базис [вправо, вверх, вперёд] ↔ кватернион; смешиваем повороты относительно взгляда «на бурю», чтобы шар не уходил из кадра и ничто не кувыркалось
const qOf = b => { const [r, u, f] = b, m = [r[0], u[0], -f[0], r[1], u[1], -f[1], r[2], u[2], -f[2]], t = m[0] + m[4] + m[8]; let q; if (t > 0){ const S = Math.sqrt(t + 1)*2; q = [S/4, (m[7] - m[5])/S, (m[2] - m[6])/S, (m[3] - m[1])/S]; } else if (m[0] > m[4] && m[0] > m[8]){ const S = Math.sqrt(1 + m[0] - m[4] - m[8])*2; q = [(m[7] - m[5])/S, S/4, (m[1] + m[3])/S, (m[2] + m[6])/S]; } else if (m[4] > m[8]){ const S = Math.sqrt(1 + m[4] - m[0] - m[8])*2; q = [(m[2] - m[6])/S, (m[1] + m[3])/S, S/4, (m[5] + m[7])/S]; } else { const S = Math.sqrt(1 + m[8] - m[0] - m[4])*2; q = [(m[3] - m[1])/S, (m[2] + m[6])/S, (m[5] + m[7])/S, S/4]; } return q; };
const qMul = (a, b) => [a[0]*b[0] - a[1]*b[1] - a[2]*b[2] - a[3]*b[3], a[0]*b[1] + a[1]*b[0] + a[2]*b[3] - a[3]*b[2], a[0]*b[2] - a[1]*b[3] + a[2]*b[0] + a[3]*b[1], a[0]*b[3] + a[1]*b[2] - a[2]*b[1] + a[3]*b[0]], qInv = q => [q[0], -q[1], -q[2], -q[3]];
const qBas = q => { const [w, x, y, z] = q; return { r: [1 - 2*(y*y + z*z), 2*(x*y + w*z), 2*(x*z - w*y)], u: [2*(x*y - w*z), 1 - 2*(x*x + z*z), 2*(y*z + w*x)], f: [-2*(x*z + w*y), -2*(y*z - w*x), -1 + 2*(x*x + y*y)] }; };
const qMix = (a, b, t) => { let c = a[0]*b[0] + a[1]*b[1] + a[2]*b[2] + a[3]*b[3], g = 1; if (c < 0){ c = -c; g = -1; } const th = Math.acos(Math.min(1, c)), sn = Math.sin(th), p = sn < 1e-4 ? 1 - t : Math.sin((1 - t)*th)/sn, q = sn < 1e-4 ? t : Math.sin(t*th)/sn; return a.map((x, i) => x*p + b[i]*q*g); };
// опора — кратчайший поворот от зенита бури к глазу: у неё нет особых направлений, в которых взгляд провернулся бы волчком
const lookQ = P => { const p = nrm3(P), q = [1 + p[2], -p[1], p[0], 0], l = Math.hypot(...q) || 1; return q.map(x => x/l); };
function natCam(q){ const c = camQ(q), S = nat.S, C = S.cam, u = 1 - q, W = sm(1.7, 1 - QS, u), V = sm(1.05, 1 - QS, u); if (V <= 0) return { ...c, W: 0 }; const n = nrm3([c.P[0], c.P[1], c.P[2] + RJ]), m = nrm3([C.P[0], C.P[1], C.P[2] + RJ]), an = Math.acos(clamp1(dot3(n, m), -1, 1)), sn = Math.sin(an) || 1, d = an < 1e-4 ? n : n.map((x, i) => (x*Math.sin((1 - W)*an) + m[i]*Math.sin(W*an))/sn), Z = Math.exp(Math.log(c.Z)*(1 - W) + Math.log(C.Z)*W); let P = W > 0 ? d.map(x => x*(RJ + Z)) : null; if (P) P[2] -= RJ; else P = c.P;
  const a = qMul(qInv(lookQ(c.P)), qOf([c.r, c.u, c.f])), b = qMul(qInv(lookQ(C.P)), qOf([C.r, C.u, C.f])), B = qBas(qMul(lookQ(P), qMix(a, b, V))); return { P, f: B.f, r: B.r, u: B.u, Z: W > 0 ? Z : c.Z, W: V }; }
function natInit(){ tg = +Object.keys(ADDR).find(i => ADDR[i] === 'storm'); mode = 'fall'; side = 1; Object.assign(nat, { t: 0, q: QS, vq: -1, vm: 0, fg: 0, J: null, S: null, up: 0, fov: FOV(), end: 0 }); bolts.length = 0; stormR = 0; stormN = 99; charge = 0; elve = null; FL.fill(0); EL[3] = 0; yaw = yT = 0; pit = pT = .085; restC = worldCam(tg, 0, Math.PI - MOUTH); }
function natLeave(){ if (nat.up && nat.up < 2 && mode === 'rise'){ close(); return; } if (!nat.S || mode === 'fall' && nat.q < -3.2){ close(); return; } if (mode !== 'rise'){ nat.from = mode === 'fall' && nat.J && nat.vm < .5 ? nat.q : null; mode = 'rise'; nat.up = nat.from != null ? 1.5 : 1; nat.t = 0; nat.q1 = nat.from != null ? nat.from : -.45; spd = 1; nat.pit0 = pit; } }
function natJ(q, vq){ const c = natCam(q), S = nat.S, as = innerWidth/innerHeight, tE = Math.min(Math.tan(FOV()/2), 1.10/as, .61), tn = Math.exp(Math.log(tE)*(1 - c.W) + Math.log(S.tan)*c.W), b = c.P[0]*c.P[0] + c.P[1]*c.P[1] + c.P[2]*(c.P[2] + 2*RJ), v = camQ(Math.max(0, Math.min(1, vq))); nat.alt = b/(Math.sqrt(b + RJ*RJ) + RJ);
  nat.jc = { f: c.f, up: c.u, jc: true }; nat.J = { uB: M9(c.r, c.u, c.f), uP: c.P, uPc: b, uAl: Math.max(1, nat.alt), uM: S.uM, uL: SLOC, uFv: [tn*as, tn], uOf: [S.of[0]*c.W, S.of[1]*c.W], uVb: M9(v.r, v.u, v.f), uVm: nat.vm, uFg: nat.fg, uSite: sm(.55, 1, c.W) }; nat.fov = 2*Math.atan(tE); }
function natStep(t, dt){ const N = nat, V = N.vid, T1 = 9.5; dt = Math.min(dt, .05);
  if (mode === 'fall'){
    if (N.frz != null){ N.q = N.frz; natJ(N.q, -1); if (N.onAlt) N.onAlt(N.alt, mode); return; }
    if (!lift){ if (vis && vis.ready('jf')){ const S = N.cam(); if (!S){ close(); return; } natSite(S); N.S = S; lift = t; canvas.style.opacity = '1'; fade = 1; vis.prefetch('v3'); } else if (t - tBase > 60 && !closing){ close(); } if (N.S) natJ(QS, -1); return; }
    N.t += dt*spd*(reduced ? 2.5 : 1); const x = clamp1((N.t - .7)/T1, 0, 1);
    if (N.q < 0){ N.q = QS*(1 - (x*x*(3 - 2*x) + T1/VDUR/-QS*(x*x*x - x*x))); if (x >= 1) N.q = 1e-6; if (V && N.q > -.012*spd && !N.play && V.readyState >= 3){ N.play = true; V.playbackRate = Math.min(3, spd); V.play().catch(() => { N.bad = true; }); } }
    else { N.q = Math.min(1, N.q + dt*spd/VDUR); if (V && !N.play && V.readyState >= 3 && N.q < .05){ N.play = true; V.playbackRate = Math.min(3, spd); V.play().catch(() => { N.bad = true; }); } }
    if (N.play && !N.bad && V.readyState >= 2){ V.playbackRate = Math.min(3, Math.max(1, spd)); N.vq = V.ended ? 1 : V.currentTime/(V.duration || VDUR); if (N.q > 0) N.q += (N.vq - N.q)*Math.min(1, dt*5); N.vm = sm(.004, .10, N.vq); }
    else if (N.q > 0){ N.fg = sm(.03, .26, N.q); N.vm = 0; }                              // съёмки нет — уходим в облако
    natJ(N.q, N.vq); if ((N.play && !N.bad ? N.vq > .996 : N.q > .3) && (!vis || vis.ready('v3'))){ mode = 'in'; arrived = t; still = 0; N.J = null; yaw = yT = 0; pit = pT = .085; stormR = 0; N.end = 0; stormN = 2.4; worldT = 0; strike(0, .9, .9); } }
  else if (mode === 'in'){ N.end += dt; N.alt = 0; N.vm = N.vm > 0 ? 1 - sm(0, 1.1, N.end) : 0; N.fg = N.fg > 0 ? Math.max(0, Math.min(N.fg, 1 - sm(0, 2.2, N.end))) : 0; N.fov += (FOV() - N.fov)*Math.min(1, dt*.9); if (N.vm <= 0 && V && !V.paused) V.pause(); }
  else { N.t += dt*spd*(reduced ? 2 : 1); if (N.up === 1){ N.fg = sm(0, 1.25, N.t); N.vm = 0; pT = N.pit0 + .35*sm(0, 1.6, N.t); N.alt = 30*sm(0, 1.3, N.t); if (N.t > 1.35){ N.up = 1.5; N.t = 0; } }
    if (N.up === 1.5){ const T2 = 7.2, x = clamp1(N.t/T2, 0, 1), e = 1 - (1 - x)*(1 - x)*(1 + 2*x)*(1 - .55*x*(1 - x)); N.q = N.q1 + (QS - N.q1)*e; N.fg = N.from != null ? 0 : 1 - sm(.15, 1.5, N.t); N.vm = 0; N.vq = -1; natJ(N.q, -1); if (x >= 1){ N.up = 2; dissolve(); } } else if (N.up === 2) natJ(QS, -1); }
  if (N.onAlt) N.onAlt(N.alt || 0, mode); }
/* ---- «Пояс вечных сумерек» ----
   Касание звезды — вспышка на краю диска; через несколько секунд над ночной стороной разгорается сияние (на деле частицы летят до планеты часы и дни ○). Касание воды — круги */
const TF = { s: 0, t: 99, a: .8, on: false }, RP = new Float32Array(24); let twA = 0, twN = 0, twR = 0; const TS = [0, .998135, .061049];
function flare(a){ TF.t = 0; TF.a = a; TF.on = true; twN = 34 + Math.random()*22; const f = 36.71*4; audio.ring([{ t: 0, f, g: .040, p: 0 }, { t: .5, f: f*1.5, g: .022, p: -.2 }, { t: 3.2, f: f*2.25, g: .016, p: .5 }, { t: 4.1, f: f*3, g: .013, p: -.5 }]); }
function twTap(d){ const c = dot3(d, TS); if (c > Math.cos(.24)){ touched++; const q = [d[0], d[2] - TS[2]]; flare(Math.hypot(...q) < .03 ? .5 + Math.random()*2 : Math.max(.12, Math.min(3.02, Math.atan2(q[1], q[0])))); }
  else if (d[2] < -.012){ const h = 2.4 + eyeZ, t = h/-d[2]; if (t < 260){ RP.set([eyeX + d[0]*t, d[1]*t, 0, 1], twR*4); twR = (twR + 1) % 6; audio.glug(1.1 + t*.03, .16/(1 + t*.05), clamp1(d[0], -.6, .6)); } } else if (d[2] > .10 && c < .5){ twA = Math.min(1.2, twA + .5); } }
function twStep(t, dt){ if (frozen) return; dt = Math.min(dt, .05); if (mode === 'going' && k > .9){ TF.on = false; TF.t = 99; twA = .10; twN = 99; RP.fill(0); } if (mode === 'in' && twN > 90) twN = 5;
  TF.t += dt; TF.s = TF.t < 14 ? sm(0, .9, TF.t)*Math.exp(-Math.max(0, TF.t - .9)/2.9) : 0; if (mode === 'in' && (twN -= dt) < 0) flare(.35 + Math.random()*2.4);
  const w = TF.t > 2.6 && TF.t < 15 ? 1.05 : .16; twA += (w - twA)*Math.min(1, dt*(w > twA ? .45 : .11)); for (let i = 0; i < 6; i++) if (RP[i*4 + 3] > 0){ RP[i*4 + 2] += dt; RP[i*4 + 3] = Math.max(0, 1 - RP[i*4 + 2]/9); }
  const m = reduced ? 0 : 1, px = ptr.has && mode === 'in' ? ptr.x/innerWidth - .5 : 0, py = ptr.has && mode === 'in' ? ptr.y/innerHeight - .5 : 0; eyeX += (m*(px*.5 + .08*Math.sin(t*.21)) - eyeX)*Math.min(1, dt*1.2); eyeZ += (m*(-py*.25 + .05*Math.sin(t*.33)) - eyeZ)*Math.min(1, dt*1.2); }
function twU(){ return { uFa: [TF.s, TF.t, TF.a, twA], uRp: RP, uYw: volYaw(), uEy: [eyeX, 0, eyeZ], uTime: worldT }; }
const WV = new Float32Array(12), WG = new Float32Array(12);
function volU(){ for (let i = 0; i < 3; i++){ const w = waves[i]; if (!w){ WV[i*4 + 3] = -1; continue; } const c = ctOf(w.age); WV.set([...w.H, c], i*4); WG.set([w.g*(w.pre ? sm(.06, .40, k) : 1)*sm(0, .25, w.age)*(1 - sm(34, 46, w.age)), 1.8 + .7*c, 0, 0], i*4); }
  const y = volYaw() + yaw, dl = reduced ? 0 : -1.1*sm(0, .5, k); return { uWv: WV, uWg: WG, uYw: volYaw(), uHd: [...hdP, hdS], uEy: [eyeX*Math.cos(y) + dl*Math.sin(volYaw()), dl*Math.cos(volYaw()) - eyeX*Math.sin(y), eyeZ], uTime: worldT }; }
const ZERO8 = new Float32Array(8), ZERO3 = new Float32Array(3);
function cursorFx(t, dt, hold){
  const c = Math.min(1, dt*18), busy = path() || mode === 'aim', om = mode === 'in' && ptr.has && onMouth(ptr.x, ptr.y), want = mode === 'in' ? (volIn() ? (volKey() === 'v3' && !om && hold > .25 ? Math.min(1, hold/1.35) : 0) : Math.min(1, hold/1.7)) : mode === 'hub' ? Math.min(1, hold/.9) : 0; cx += (ptr.x - cx)*c; cy += (ptr.y - cy)*c; holdArc += (want - holdArc)*Math.min(1, dt*(want > holdArc ? 12 : 4));
  if (!coarse && izcur){ izcur.style.transform = `translate(${cx}px, ${cy}px) scale(${ptr.ui ? .55 : (hov >= 0 && mode === 'hub' || om || grab ? 1.28 : 1) + .15*holdArc})`; izcur.style.opacity = ptr.has ? String(busy ? .18 : ptr.ui ? .5 : .55 + .35*holdArc) : '0'; izring.setAttribute('stroke-dasharray', `${(holdArc*100).toFixed(1)} 100`); }
  // подсказка — только когда рука отдыхает; после трёх входов тише
  const hm = mode === 'hub' && hov === LH, tail = !nat && mode === 'in' && !om && !sawMouth && t - arrived > 26, txt = !entered ? 'нажмите — включить звук' : mode === 'in' ? (!om && (tail || !volIn()) ? 'обратно к решётке — кротовая нора за спиной' : volIn() && !om ? (volKey() === 'v4' ? 'коснитесь звезды — она вспыхнет, и над льдом зажжётся сияние' : volKey() === 'v3' ? 'коснитесь облака — внутри него вспыхнет молния' : volKey() === 'v2' ? 'возьмите море и подведите к другому' : 'коснитесь кристалла — от него пойдёт свет') : 'кротовая нора — обратно к решётке') : hm ? 'наша вселенная — дорога домой' : hov >= 0 && worldAt(hov) === 'slow' ? 'лес, где свет идёт медленно — войти' : hov >= 0 && worldAt(hov) === 'drops' ? 'моря, которые ничто не держит, — войти' : hov >= 0 && worldAt(hov) === 'storm' ? 'сердце бури на Юпитере — войти' : hov >= 0 && worldAt(hov) === 'twilight' ? 'берег, где звезда не заходит, — войти' : 'нажмите на шар — войти', on = !busy && !(volIn() && !om && !tail && (volKey() === 'v2' ? merged > 0 : touched > 0)) && !ptr.down && !ptr.ui && t - arrived > (mode === 'in' && !om ? 4 : 1.5) && (t - ptr.at > (hm || om || mode === 'hub' && hov >= 0 && WORLDS[worldAt(hov)].vol ? .25 : 1.2) || coarse) && (ptr.has || coarse); if (mode === 'hub' && t - arrived < .1) seenHub++;
  if (izlab.textContent !== txt && labA < .02){ izlab.textContent = txt; labW = 0; } const aim = on && izlab.textContent === txt ? (seenHub > 60*3 ? .34 : .6) : 0; labA += (aim - labA)*Math.min(1, dt*(aim > labA ? 1.4 : 6)); izlab.style.opacity = labA.toFixed(3); if (!labW && labA > .01) labW = izlab.offsetWidth;
  if (!coarse){ const lw = labW || 220, lx = cx + 28 + lw > innerWidth - 12 ? cx - 28 - lw : cx + 28; izlab.style.transform = `translate(${lx}px, ${cy - 7}px)`; }
}
const IZAPI = {
  open, close, leave, prime,
  get active(){ return running; }, get storm(){ return !!nat; }, camQ, natCam: q => natCam(q), get nat(){ return nat; },
  // полотно полностью закрыло страницу — её можно не рисовать
  get opaque(){ return running && !closing && canvas && canvas.style.opacity === '1' && getComputedStyle(canvas).opacity === '1'; },
  // для проверок: поставить сцену в нужное место
  see(m, kk, i, dy){ if (i != null) tg = i; mode = m; k = kk; fade = fadeTo; worldT = 20; waves.length = 0; if (m === 'hub') lookTo(nrm3(LAT[tg]), true); else { yaw = yT = dy || 0; pit = pT = 0; } if (m === 'going' || m === 'back' || m === 'in') { restC = worldCam(tg, 0, Math.PI - MOUTH); if (WORLDS[worldAt(tg)].vol){ pit = pT = .085; } } }, light(x, y, age){ light(volDir(rayAt(x*innerWidth, y*innerHeight)), 1); waves[waves.length - 1].age = age; }, freeze(v){ frozen = frz = v; }, storm(f, el){ FL.set(f); EL.set(el || [0, 0, 0, 0]); }, fl: () => [...FL], tw: { flare, set(s, a, w){ TF.s = s; TF.a = a; twA = w; }, tap: twTap }, drops: { init: dropInit, step: n => { for (let i = 0; i < n; i++) dropStep(i*.033, .033); }, get list(){ return drops; }, where(i){ const q = [drops[i], drops[0]].map(b => { const c = Math.cos(-volYaw()), s2 = Math.sin(-volYaw()), d = nrm3(b.p), x = d[0]*c + d[1]*s2, y = d[1]*c - d[0]*s2, v = [0, 1, 2].map(j => restC.r[j]*x + restC.f[j]*y + restC.u[j]*d[2]), f = cam.f, r = nrm3(crs3(f, cam.up)), u = crs3(r, f), h = Math.tan(cam.fov/2), z = dot3(v, f); return [(dot3(v, r)/z/h*innerHeight/innerWidth + 1)/2*innerWidth, (1 - dot3(v, u)/z/h)/2*innerHeight]; }); return q; } }, get state(){ return { waves: waves.length, mode, k, s, tg, world: worldAt(tg), addr: ADDR, lv: vis && vis.lv, ms: vis && vis.ms }; }, get vis(){ return vis; }
};

return IZAPI;
})();


