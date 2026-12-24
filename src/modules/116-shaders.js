/* ---------- v223: шейдеры собираются все сразу ----------
   three собирает программы видеокарты по одной и после каждой ждёт ответа: на титуле их около трёхсот, и при первом заходе это 10–12 секунд
   даже на сильной видеокарте. Драйвер умеет собирать их параллельно (KHR_parallel_shader_compile) — надо только не спрашивать о готовности сразу.
   job() проводит обычный renderer.compile, но на вопросы three («собралось? какие переменные?») отвечает заглушкой; когда драйвер закончил,
   списки переменных заполняются по-настоящему. Сами шейдеры и картинка — те же. Без расширения всё идёт по-старому.
   J.step() двигает дело понемногу, J.now() — дождаться прямо сейчас. Если материал понадобился раньше, three спросит его переменные (getUniforms) —
   и в этот момент именно эта программа дождётся сборки: картинка верна всегда, вопрос только в паузе. */
const SHC = (() => {
  const pend = new Map(); let inJob = false;                // программа WebGL → { P — программа three, U — её переменные, M — материалы }
  // list — [сцена, камера, предметы?]: с предметами собираются только их материалы (свет берётся из всей сцены)
  function job(R, list, mats, quiet){
    const gl = R.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile"), made = new Set(), use = new Set();
    let sc = null; if (mats && mats.length){ sc = new THREE.Scene(); const g = new THREE.PlaneGeometry(1, 1); for (const m of mats) sc.add(new THREE.Mesh(g, m)); }
    const all = sc ? [...list, [sc, new THREE.Camera()]] : list, each = (s, objs, f) => objs ? objs.forEach(f) : s.traverse(f), comp = () => { for (const [s, c, objs] of all) try { if (objs) s.traverse = f => objs.forEach(f); R.compile(s, c); } catch(e){ console.warn("[shaders]", e); } finally { if (objs) delete s.traverse; } };
    if (!ext || !R.properties || gl.isContextLost()){ comp(); return { ready:true, k:1, n:0, step(){ return true; }, now(){} }; }
    const LS = gl.LINK_STATUS, AU = gl.ACTIVE_UNIFORMS, AA = gl.ACTIVE_ATTRIBUTES, CS = ext.COMPLETION_STATUS_KHR, X = Object.getPrototypeOf(gl), par = X.getProgramParameter, log = X.getProgramInfoLog, wait = p => made.has(p) || pend.has(p);
    gl.linkProgram = p => { X.linkProgram.call(gl, p); made.add(p); };
    gl.getProgramParameter = (p, q) => wait(p) ? q === LS ? true : q === AU || q === AA ? 0 : par.call(gl, p, q) : par.call(gl, p, q);
    gl.getProgramInfoLog = p => wait(p) ? "" : log.call(gl, p); gl.getShaderInfoLog = () => "";
    inJob = true; try { comp(); } finally { inJob = false; for (const k of ["linkProgram", "getProgramParameter", "getProgramInfoLog", "getShaderInfoLog"]) delete gl[k]; }
    for (const [s, , objs] of all) each(s, objs, o => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]){ const mp = R.properties.get(m); if (!mp.programs) continue; for (const P of mp.programs.values()) if (wait(P.program)){ hold(P); pend.get(P.program).M.add(m); use.add(m); } } });
    if (!quiet) gl.flush(); const M = [...use], Q = [...new Set([...made, ...M.flatMap(m => [...R.properties.get(m).programs.values()].map(P => P.program))])].filter(p => pend.has(p)), n = Q.length + M.length; let i = 0, j = 0;
    // пока программа собирается, её getUniforms сначала дождётся сборки — на случай, если предмет показали раньше срока
    function hold(P){ if (pend.has(P.program)) return; const own = P.getUniforms; pend.set(P.program, { P, own, M:new Set() }); P.getUniforms = () => { if (!inJob) early(P.program); return own(); }; }
    function early(p){ const e = pend.get(p); if (!e) return; fill(p); e.M.forEach(wire); }
    // программа готова: читаем её настоящие переменные в тот же объект, который уже держит three
    function fill(p){ const e = pend.get(p); if (!e) return; pend.delete(p); if (e.P.program !== p) return;       // сцену закрыли раньше, чем программа собралась
      e.P.getUniforms = e.own; if (!par.call(gl, p, LS) && !gl.isContextLost()) console.error("THREE.WebGLProgram: shader error (parallel): " + log.call(gl, p) + (gl.getAttachedShaders(p) || []).map(s => X.getShaderInfoLog.call(gl, s)).join("\n")); const U = e.own(), N = new U.constructor(gl, p); U.seq = N.seq; U.map = N.map; }
    function wire(m){ const mp = R.properties.get(m); if (mp.currentProgram && !pend.has(mp.currentProgram.program)){ const U = mp.currentProgram.getUniforms(); mp.uniformsList = U.constructor.seqWithValue(U.seq, mp.uniforms); } }
    const J = { ready:false, get k(){ return n ? (i + j)/n : 1; }, n:Q.length,
      step(ms, force){ if (J.ready) return true; const t0 = performance.now(), lim = ms || 6;
        while (i < Q.length){ const e = pend.get(Q[i]); if (e && e.P.program !== Q[i]){ pend.delete(Q[i++]); continue; } if (!force && !par.call(gl, Q[i], CS) && !gl.isContextLost()) return false; fill(Q[i++]); if (!force && performance.now() - t0 > lim) return false; }
        while (j < M.length){ wire(M[j++]); if (!force && performance.now() - t0 > lim) return false; }
        return J.ready = true; },
      now(){ J.step(0, true); } };
    if (!n) J.ready = true; return J;
  }
  // bg — собрать заранее, в фоне; sync — перед самым показом: если фон не успел или сцену ещё не готовили, дождаться (вместе, а не по одной)
  const wait = [], seen = new Map(); let tm = 0;
  function tick(){ tm = 0; if (wait.length && wait[0].step(4)) wait.shift(); if (wait.length) tm = setTimeout(tick, 30); }
  function bg(R, s, c){ seen.set(s, s.children.length); const J = job(R, [[s, c]]); if (J.ready) return; wait.push(J); if (!tm) tm = setTimeout(tick, 30); }
  function sync(R, s, c){ if (seen.get(s) !== s.children.length){ seen.set(s, s.children.length); wait.push(job(R, [[s, c]])); } while (wait.length) wait.shift().now(); }
  // rest — то, что есть в сцене, но на титуле не видно (слои внутри станций): собирается сразу после титула, понемногу
  const shown = s => { const a = []; s.traverse(o => { let v = true; for (let q = o; q && v; q = q.parent) v = q.visible || q.userData.tit; if (v) a.push(o); }); return a; };   // tit — включается с первого кадра титула
  // twins — фигуры человека сначала плоские, а когда придут карты рельефа, материал меняет шейдер (rlBind, 119). Собираем второй вид заранее, на материале-двойнике:
  // three узнает готовую программу по ключу, и подмена проходит без паузы
  const kept = [];
  function twins(list){ const a = []; for (const o of list){ const m = o.material, u = m && m.uniforms; if (!u || !u.uZ || !u.uN || m.userData.rl) continue; const t = new THREE.ShaderMaterial(); for (const k of Object.keys(m)) if (!/^(uuid|userData|version|_listeners)$/.test(k)) t[k] = m[k]; t.defines = { ...m.defines, RELIEF:1 }; a.push(t); } kept.push(...a); return a; }
  function rest(R, s, c, not){ const Q = [], W = [], was = new Set(not); s.traverse(o => { if (o.material && !was.has(o)) Q.push(o); }); const g = new THREE.PlaneGeometry(1, 1); Q.push(...twins(Q).map(m => new THREE.Mesh(g, m)));
    (function go(){ const t0 = performance.now(), more = () => performance.now() - t0 < 4;
      while (W.length && more() && W[0].step(4)) W.shift();
      while (Q.length && W.length < 2 && more()){ const J = job(R, [[s, c, Q.splice(0, 1)]], null, true); if (!J.ready) W.push(J); }      // не больше двух сразу: видеокарта в это время рисует титул
      if (Q.length || W.length) setTimeout(go, 30); })(); }
  return { job, bg, sync, rest, shown, twins };
})();
/* ---------- v223: миры, которых нет на титуле, строятся после него ----------
   Микромир (180) и слои Земли (181) — секунда работы процессора и десятки мегабайт, а увидеть их можно, только погрузившись. Теперь строитель — генератор:
   между своими частями он отдаёт управление (yield), и сайт строит мир кусочками в паузах между кадрами, а шейдеры собираются параллельно (SHC).
   Пришли раньше — step() работает быстрее, now() достраивает сразу. stub — ответы, пока мира нет; потом их заменяют настоящие методы. */
const LAZY = (() => {
  const L = []; let dead = 0; const due = () => performance.now() > dead;
  function make(id, gen, parts, stub){
    let it = null, api = null, J = null; const o = { ...stub, ready:false, id,
      step(ms){ if (o.ready) return true; const t0 = performance.now(); dead = t0 + ms;
        if (!api){ if (!it) it = gen(); do { const r = it.next(); if (r.done){ api = r.value; it = null; } } while (!api && performance.now() - t0 < ms); if (!api) return false; if (performance.now() - t0 > ms) return false; }
        if (!J) J = jobs(); if (!J.step(ms)) return false; done(); return true; },
      now(){ if (o.ready) return; while (!api) o.step(1e9); if (!J) J = jobs(); J.now(); done(); } };
    // шейдеры — партиями по нескольку предметов: сама выдача заданий драйверу тоже стоит времени
    function jobs(){ const Q = [], W = []; for (const g of parts(api)) g.traverse(q => { if (q.material) Q.push([q, mcam]); });
      return { step(ms){ const t0 = performance.now(); const cap = ms > 8 ? 99 : 2;       // в паузах — по две программы, чтобы видеокарта успевала рисовать; когда человек уже летит сюда — все
        while (Q.length || W.length){ while (W.length && W[0].step(ms)) W.shift(); if (Q.length && W.length < cap){ const J = SHC.job(renderer, Q.splice(0, 1), null, true); if (!J.ready) W.push(J); } else if (W.length) return false; if (performance.now() - t0 > ms) return false; } return true; },
        now(){ if (Q.length) W.push(SHC.job(renderer, Q.splice(0))); while (W.length) W.shift().now(); } }; }
    function done(){ const st = o.step, nw = o.now; Object.assign(o, api); o.step = st; o.now = nw; o.ready = true; if (o.born) o.born(); }
    L.push(o); return o;
  }
  // в паузах: пока ничего не происходит — маленькими порциями; куда человек идёт — то и первым (want)
  let want = null, on = false;
  const next = () => (want && !want.ready ? want : L.find(o => !o.ready)) || null;
  function idle(dl){ const o = next(); if (!o){ on = false; return; } if (!document.hidden && !INTRO.on && !zm && !tr) o.step(dl && !dl.didTimeout ? Math.min(8, Math.max(3, dl.timeRemaining() - 3)) : 8); plan(); }
  function plan(){ if (window.requestIdleCallback) requestIdleCallback(idle, { timeout:60 }); else setTimeout(idle, 60); }
  return { make, due, want(o){ want = o; }, start(){ if (!on){ on = true; plan(); } }, get left(){ return L.filter(o => !o.ready).length; }, list:L };
})();
