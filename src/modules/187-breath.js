/* ---------- v209: «дыхание» сцены и мягкий фокус станций ----------
   Дыхание. Громкость музыки превращается в медленный «вдох» BRE.v (0…1): вдох около полусекунды, выдох — две. Она сравнивается
   со своими же тихими и громкими местами за последние секунды, поэтому тихий фон и густой аккорд дышат одинаково заметно. Без музыки — ноль.
   Вдох чуть усиливает свечение (189-kadr.js), яркость пыли и на процент приближает камеру (288-shots.js).
   Колокольчик и чаша пускают по пыли кольца волну света от объекта станции — не чаще раза в пять секунд.
   Фокус. Камера, вставшая на станцию, наводится на её объект: пыль ближе и дальше превращается в мягкие кружки (шейдер точек),
   латунь и края кадра — в размытие последнего прохода. В перелёте, погружениях и порталах всё резкое. */
const AIR = (() => {
  let fast = 0, hi = 0, lo = 0, ring = 0, next = null, wT = -1, wA = 0, wMin = 0, seen = null, t = 0;
  const tmp = new THREE.Vector3();
  function bell(dl, vel){ if (reduce || typeof performance === "undefined") return; const at = performance.now()/1000 + Math.max(0, dl || 0); if (at < wMin) return; wMin = at + 5.4; next = { at, vel:Math.min(1, vel) }; }
  function breath(dt){
    const l = Music.level(), up = (k, tu, td) => 1 - Math.exp(-dt/(k ? tu : td));
    if (l <= 0){ fast *= Math.exp(-dt/.6); hi = lo = 0; } else { fast += (l - fast)*up(l > fast, .45, .9); if (!hi) hi = lo = fast; hi += (fast - hi)*up(fast > hi, .4, 5); lo += (fast - lo)*up(fast < lo, .4, 3.5); }
    ring *= Math.exp(-dt/1.6);
    const v = l > 0 ? clamp(.72*(fast - lo)/Math.max(hi - lo, .25*hi, 1e-4) + .5*ring, 0, 1) : 0; BRE.v += (v - BRE.v)*(1 - Math.exp(-dt/(v > BRE.v ? .45 : 1.3))); if (BRE.v < .001 && v === 0) BRE.v = 0; if (reduce) BRE.v = Math.min(BRE.v, .35); }
  // точкам кольца — общие фокус и волна; объекты достраиваются по ходу, поэтому обходим сцену при каждом новом прибытии
  function hook(key){ if (seen === key) return; seen = key; scene.traverse(o => { const u = o.isPoints && o.material.uniforms; if (u && u.uAir){ u.uAir = U.air; u.uWv = U.wv; } }); }
  // w — вес кадра станции, tgt — точка внимания в мире
  function step(dt, w, i, tgt, L){
    t += dt; breath(dt); if (w > 0) hook(i); const now = performance.now()/1000;
    if (next && now >= next.at){ wT = 0; wA = ring = next.vel; next = null; }
    if (wT >= 0){ wT += dt; if (wT > 5) wT = -1; }
    camera.updateMatrixWorld(); tmp.copy(tgt).applyMatrix4(camera.matrixWorldInverse); const d = Math.max(.05, -tmp.z), s = clamp(d/8, .12, 2.6);
    U.air.value.set(d, L.fp == null ? 0 : L.fp*smooth(.55, 1, w), BRE.v*(w > 0 ? 1 : 0), 0); U.wvc.value.copy(tmp);
    U.wv.value.set(wT*s*4.2*(1 - .05*wT), wT < 0 ? 0 : wA*.8*w*smooth(0, .5, wT)*(1 - smooth(2.2, 5, wT)), s*1.1, 0);
  }
  // размытие кадра вокруг объекта: центр — сам объект на экране; ln — радиус в долях высоты, fr — где начинается и где полное
  function lens(D, w, tgt, L, dt, off){
    const on = off || !L.ln ? 0 : L.ln*smooth(.5, 1, w); D.uDof.value += (on - D.uDof.value)*Math.min(1, dt*2.4); if (D.uDof.value < .0002) D.uDof.value = 0;
    if (w > 0){ tmp.copy(tgt).project(camera); const f = L.fr || [.34, .95]; D.uFc.value.set((tmp.x + 1)/2, (tmp.y + 1)/2, camera.aspect); D.uFr.value.set(f[0], f[1]); }
  }
  return { bell, step, lens, get wave(){ return U.wv.value.y; } };
})();
