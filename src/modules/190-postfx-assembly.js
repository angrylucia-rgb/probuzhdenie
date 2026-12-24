/* ---------- постобработка ---------- */
let composer = null, bloom = null, glowPeak = 0;
const bloomHook = v => { glowPeak = v; };
let film = null, filmQ = null, bhMs = 0;       // film — проходы кадра, filmQ — лестница качества (см. 189-kadr.js)
try {
  film = KADR.make(renderer, [[scene, camera], [mscene, mcam], [tscene, tcam], [nscene, ncam]], { str: mobile ? .65 : .8, rad:.55, thr:.35, wid:.75 });
  if (film){ composer = film.C; bloom = film.B; film.show(3, false);
    filmQ = KADR.ladder(renderer, v => { film.samples(v.m); film.k = PR*v.s; film.size(innerWidth, innerHeight, film.k); U.pr.value = film.k; }); }
} catch(e){ composer = null; bloom = null; film = null; filmQ = null; }
const BLOOM_K = film && film.hdr ? .5 : 1;
if (!composer) renderer.autoClear = false;

/* ---------- сборка станций ---------- */
progress(.05); await frame();
try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch(e){}
BRASS.engrave();
const stations = [];
for (let i = 0; i < N; i++){
  const th = i/N*TAU;
  const g = new THREE.Group();
  g.position.set(Math.sin(th)*R, 3.4, -Math.cos(th)*R);
  g.lookAt(0, 3.4, 0);
  scene.add(g);
  const turn = new THREE.Group(), inner = new THREE.Group(); g.add(turn); turn.add(inner);   // turn — поворот рукой (GRAB, v196)
  const upd = BUILD[i](inner);
  const num = label(ST[i].n, "400 72px Forum, Georgia, serif", "#D6AC5E", 1.9); num.position.set(0, -5.4, 0); g.add(num);
  const nm = label(ST[i].short.toUpperCase(), "500 30px 'JetBrains Mono', monospace", "#A9A7BD", .72); nm.position.set(0, -6.7, 0); g.add(nm);
  const mats = [], pts_ = [];
  g.traverse(o => { if (o.material && o !== nm && o !== num && !o.userData.self) mats.push([o.material, o.material.opacity ?? 1]); if (o.isPoints){ pts_.push(o); o.material.uniforms.uPush.value = PUSH[i]; o.material.uniforms.uRad.value = RAD[i]; } });
  stations.push({g, turn, inner, upd, mats, pts:pts_, vis:1, nm, num, api:upd.api, hov:0, hit:new THREE.Vector3(), H:{h:0, x:0, y:0}, dv:0, fit:1});
  progress(.1 + .8*(i+1)/N);
  await frame();
}
// v223: шейдеры титула — разом; кружок загрузки живёт, пока драйвер их собирает. Чего на титуле не видно, собирается сразу после него
{ const vis = SHC.shown(scene), J = SHC.job(renderer, [[scene, camera, vis], [tscene, tcam], [mscene, mcam]], [...(film && film.mats || []), ...V3D.first, ...SHC.twins(vis)]); while (!J.step(12)){ progress(.9 + .1*J.k); await frame(); } SHC.rest(renderer, scene, camera, vis); }
progress(1);

