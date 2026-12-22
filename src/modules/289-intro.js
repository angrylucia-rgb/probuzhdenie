/* ---------- v194: вступление — астролябия собирается из темноты ----------
   Камера скользит вдоль лимба, свет бежит по гравировке и зажигает её; у имени первой станции камера поднимается,
   на места встают внешнее кольцо, шестерни, «паук» и алидада, по кругу загораются станции, проступает заголовок.
   Показывается один раз целиком (≈ 8 с); при следующих визитах — короткая сборка (≈ 4 с); в той же вкладке, по прямой
   ссылке на место, при «меньше движения» и без видеокарты — не показывается. Любое действие ускоряет её до конца.
   Проверка: localStorage "cosmo-intro" = "force" — всегда целиком. */
const INTRO = (() => {
  const D = 8.4, S = (a, b) => smooth(0, 1, clamp((t - a)/(b - a), 0, 1));
  const M = { pos:new THREE.Vector3(), tgt:new THREE.Vector3(), up:new THREE.Vector3(0, 1, 0) };
  const lines = []; let on = false, t = 0, spd = 1, last = 0, shown = false;
  const pol = (v, a, r, y) => v.set(Math.sin(a)*r, y, -Math.cos(a)*r);
  const op = (o, f) => o.traverse(x => { if (x.material && x.material.uniforms && x.material.uniforms.uOpacity) x.material.uniforms.uOpacity.value = f; });
  const hurry = () => { if (on) spd = Math.max(spd, 7); };
  const EV = ["pointerdown", "wheel", "keydown", "touchstart"];
  function start(){
    let mode = "", was = false; try { mode = localStorage.getItem("cosmo-intro") || ""; was = !!sessionStorage.getItem("cosmo-intro"); sessionStorage.setItem("cosmo-intro", "1"); } catch(e){}
    if (mode !== "force" && (was || location.hash || reduce || !film || !film.hdr || (filmQ && filmQ.soft))) return;
    if (mode !== "force"){ try { localStorage.setItem("cosmo-intro", "1"); } catch(e){} }
    on = true; t = mode && mode !== "force" ? 3.5 : 0; spd = t ? 1.25 : 1; last = 0;
    astro.traverse(o => { if (o.material && !o.material.uniforms && !lines.some(x => x[0] === o.material)) lines.push([o.material, o.material.opacity]); });
    document.body.classList.add("intro-on"); EV.forEach(e => addEventListener(e, hurry, { capture:true, passive:true }));
    const b = $("inSkip"); b.hidden = false; setTimeout(() => b.classList.add("on"), 1400);
  }
  function reveal(){
    if (shown) return; shown = true; const h = intro.querySelector("h1");
    document.body.classList.remove("intro-on"); document.body.classList.add("intro-out"); chars(h, h.textContent, .05);
    $("inSkip").classList.remove("on"); setTimeout(() => { document.body.classList.remove("intro-out"); $("inSkip").remove(); }, 2600);
  }
  function finish(){
    on = false; reveal(); EV.forEach(e => removeEventListener(e, hurry, { capture:true }));
    BRASS.gear.position.y = 0; BRASS.rete.position.y = .30; BRASS.cogs.children.forEach(h => { h.position.y = -.16; h.scale.setScalar(1); }); BRASS.ald.rotation.y = 0; BRASS.U.uSwK.value = 0;
    for (const o of [BRASS.gear, BRASS.cogs, BRASS.rete]) op(o, 1); lines.forEach(([m, b]) => { m.opacity = b; }); stations.forEach(s => s.g.scale.setScalar(1));
  }
  // камера: вдоль лимба к имени первой станции, затем вверх к общему виду
  function cam(P){
    if (!on) return;
    const q = clamp(t/3.7, 0, 1), k = q*q*(3 - 2*q), a = (-58 + 58*k)*Math.PI/180;
    pol(M.pos, a, 34.2 - 1.2*k, 1.5 + 1.4*k); pol(M.tgt, a + (30*(1 - k))*Math.PI/180, 40.4, .15);
    const z = S(3.5, 7.0), h = z*z*(3 - 2*z);
    const y = Math.exp(Math.log(M.pos.y) + (Math.log(P.pos.y) - Math.log(M.pos.y))*h), f = 1 - smooth(0, .8, h);                 // отъезд назад и вверх: лимб всё время остаётся в кадре
    M.pos.set(P.pos.x + (M.pos.x - P.pos.x)*f, y, P.pos.z + (M.pos.z - P.pos.z)*f);
    M.tgt.lerp(P.tgt, smooth(.34, 1, h)); M.up.set(0, 1, 0).lerp(P.up, smooth(.15, .8, h)).normalize();
    P.pos.copy(M.pos); P.tgt.copy(M.tgt); P.up.copy(M.up);
  }
  const st = i => on ? S(4.7 + i*.13, 5.3 + i*.13) : 1;
  // детали: вызывается после BRASS.update и astroFade
  function parts(now){
    if (!on) return;
    if (last) t += Math.min(.1, (now - last)/1000)*spd; last = now;
    if (target > -.98 || locked()) hurry();
    if (t >= D){ finish(); return; }
    const B = BRASS, g = S(3.5, 5.3), r = S(4.0, 6.0), al = S(5.0, 5.9), ta = Math.max(0, t - 5.0);
    B.gear.position.y = -24*(1 - g); B.gear.rotation.y += 1.1*(1 - g); op(B.gear, S(3.4, 4.6));
    B.cogs.children.forEach((h, k) => { const c = S(4.5 + k*.07, 5.3 + k*.07); h.position.y = -.16 + 13*(1 - c); h.rotation.y += 5*(1 - c); h.scale.setScalar(.3 + .7*c); }); op(B.cogs, S(4.4, 5.2));
    B.rete.position.y = .30 + 40*(1 - r); B.rete.rotation.y -= 1.3*(1 - r); op(B.rete, S(4.0, 5.2));
    B.ald.rotation.y = 2.4*Math.exp(-ta*1.9)*Math.cos(ta*3.4)*(1 - S(7.4, D)); B.aldFade(al);
    const w = S(5.4, 7.0); lines.forEach(([m, b]) => { m.opacity = b*w; });
    // свет: сперва тьма и только бегущий фронт, потом проступает металл
    B.U.uLum.value *= .16 + .84*S(.8, 4.2); B.U.uTi.value *= S(6.2, 7.2);
    if (t < 4.6){ const k = clamp(t/3.7, 0, 1); B.U.uSw.value = -54 + 78*k*k*(3 - 2*k); B.U.uSwK.value = S(.1, .7)*(1 - S(3.9, 4.6)); }
    else { B.U.uSw.value = 380*clamp((t - 4.7)/1.9, 0, 1); B.U.uSwK.value = S(4.65, 4.9)*(1 - S(6.6, 7.8)); }
    stations.forEach((s, i) => { const c = clamp((t - 4.7 - i*.13)/.7, 0, 1), e = 1 - Math.pow(1 - c, 3); s.g.scale.setScalar(.25 + .75*e + .22*Math.sin(c*Math.PI)); });
    if (t > 6.5) reveal();
  }
  return { start, cam, parts, st, hurry, get bg(){ return on ? .05 + .95*S(3.2, 6.4) : 1; }, get on(){ return on; }, get t(){ return t; }, set t(v){ t = v; } };
})();
