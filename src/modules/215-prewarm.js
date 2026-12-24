/* ---------- v198: прогрев микромира ----------
   Первый показ каждой сцены стоил видеокарте 0,3–0,8 с (сборка шейдеров, загрузка сеток) — ровно посреди погружения.
   Пока человек читает слой и ничего не движется, рисуем будущие сцены по одному предмету в крошечный невидимый кадр. */
const PREWARM = (() => {
  let Q0 = null, i = 0, rt = null, still = 0, next = 0;
  const build = () => { const L = []; for (const [root, cam] of [[stations[6].api.relief, camera], [stations[6].api.lensM, camera], [stations[6].api.dream, camera], ...MICRO.roots().map(g => [g, mcam]), [stations[7].g, camera]]) root.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) L.push([o, cam]); }); return L; };
  return { get left(){ return Q0 ? Q0.length - i : -1; },
    tick(dt, now){
      if (Q0 && i >= Q0.length) return;
      const calm = humanOpen && jKind === "h" && !tr && !zm && Math.abs(depthT - depth) < .01;
      still = calm ? still + dt : 0; if (still < .7 || now < next) return;
      if (!Q0){ if (HMAP.busy || !MICRO.ready) return; Q0 = build(); rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); }
      const t0 = performance.now(), ac = renderer.autoClear, p = renderer.getRenderTarget();
      renderer.autoClear = false; renderer.setRenderTarget(rt);
      while (i < Q0.length && performance.now() - t0 < 5){ const [o, cam] = Q0[i++], v = o.visible, f = o.frustumCulled, ch = o.children; o.visible = true; o.frustumCulled = false; o.children = []; try { renderer.render(o, cam); } catch(e){} o.visible = v; o.frustumCulled = f; o.children = ch; }
      renderer.setRenderTarget(p); renderer.autoClear = ac;
      next = performance.now() + 60; if (i >= Q0.length) rt.dispose();
    } };
})();
