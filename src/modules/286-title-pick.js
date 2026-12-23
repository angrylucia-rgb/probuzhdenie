/* ---------- v211: предметы на кольце титула — тоже вход ----------
   Навёл — имя станции, нажал — полёт к ней. Положения берём из самой сцены, поэтому подпись держится за предмет. */
const TPICK = (() => {
  const tt = $("ttip"), v = new THREE.Vector3(); let hot = -1;
  const near = (x, y, r) => { if (pos > -.7 || menuOpen || INTRO.on || locked() || BARE.on) return -1; let b = -1, bd = r;
    for (let i = 0; i < 12; i++){ v.copy(stations[i].g.position).project(camera); if (v.z > 1) continue; const d = Math.hypot((v.x + 1)/2*innerWidth - x, (1 - v.y)/2*innerHeight - y); if (d < bd){ bd = d; b = i; } } return b; };
  const free = e => !(e.target.closest && e.target.closest("button,a,input,.terms-bar,.cp-invite,.lang-tip,.mini text"));
  function show(i){ if (i === hot) return; hot = i; tt.classList.toggle("on", i >= 0); document.documentElement.classList.toggle("tt-on", i >= 0); if (i < 0) return;
    tt.firstChild.textContent = ST[i].n; tt.lastChild.textContent = ST[i].name; v.copy(stations[i].g.position).project(camera); const w = tt.offsetWidth, x = (v.x + 1)/2*innerWidth, y = (1 - v.y)/2*innerHeight; tt.style.transform = `translate(${Math.round(clamp(x - w/2, 10, innerWidth - w - 10))}px,${Math.round(y < innerHeight - 110 ? y + 34 : y - 76)}px)`; Music.hover(); }
  addEventListener("pointermove", e => show(free(e) && e.pointerType !== "touch" ? near(e.clientX, e.clientY, Math.min(56, innerWidth*.06)) : -1), { passive:true });
  addEventListener("click", e => { if (!free(e)) return; const i = near(e.clientX, e.clientY, 48); show(-1); if (i >= 0) goTo(i); });
  return { near, off(){ if (hot >= 0) show(-1); } };
})();
