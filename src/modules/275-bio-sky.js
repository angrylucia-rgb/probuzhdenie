/* ---------- «Биосфера»: сутки и погода эпохи (v214) ----------
   Прибор справа внизу: круг суток (верх — полдень, левый край — восход, низ — полночь) и кнопки сцены.
   Сутки у каждой эпохи свои (BIO_SKY), погода — та, следы которой есть в породе (BIO_WX). */
const BSKY = (() => {
  const box = $("chBio"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, el = document.createElement("div"); el.className = "bio-inst"; el.hidden = true;
  const C = 60, R = 47, P = (t, r) => { const a = (t - .5)*Math.PI*2; return [C + Math.sin(a)*r, C - Math.cos(a)*r]; };
  const hue = t => { const e = -Math.cos(t*Math.PI*2); return e > .5 ? "#e9d9a8" : e > .12 ? "#e8b877" : e > -.12 ? (t < .5 ? "#d98f8f" : "#d9743f") : e > -.45 ? "#5b4a78" : "#26355e"; };
  let seg = ""; for (let i = 0; i < 72; i++){ const a = P(i/72 + .0015, R), b = P((i + 1)/72 - .0015, R); seg += `<path d="M${a[0].toFixed(2)} ${a[1].toFixed(2)}A${R} ${R} 0 0 1 ${b[0].toFixed(2)} ${b[1].toFixed(2)}" stroke="${hue((i + .5)/72)}"/>`; }
  el.innerHTML = `<div class="bi-cap" id="biCap" aria-live="polite"></div><div class="bi-btns" id="biBtns"></div>
    <div class="bi-dial" id="biDial" role="slider" tabindex="0" aria-label="Время суток" aria-valuemin="0" aria-valuemax="24" data-hover><svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="55" fill="rgba(6,8,12,.66)"/><path d="M13 60A47 47 0 0 0 107 60Z" fill="rgba(30,44,84,.34)"/><g fill="none" stroke-width="2.6" stroke-linecap="butt">${seg}</g><path d="M17 60H34M86 60H103" stroke="rgba(214,172,94,.5)" stroke-width="1"/>
      <g id="biMoon"><circle r="4.6" fill="#c9d2e6"/><circle cx="2.1" cy="-1" r="3.9" fill="#141a2c"/></g><g id="biSun"><circle r="13" fill="rgba(255,214,140,.16)"/><circle r="6.4" fill="#ffd98f"/></g></svg><span class="bi-h"><b id="biH"></b><i>часа в сутках</i></span></div>`;
  box.appendChild(el);
  const dial = el.querySelector("#biDial"), cap = el.querySelector("#biCap"), btns = el.querySelector("#biBtns"), sun = el.querySelector("#biSun"), moon = el.querySelector("#biMoon"), hEl = el.querySelector("#biH");
  let id = null, K = null, tod = .5, to = .5, sp = .06, wx = 0, wxOn = false, fl = 0, flN = 0, flT = 0, capT = 0, lastMove = performance.now(), idleK = 0, gx = 0, gy = 0, mv = 0, drawn = -1, thr = [];
  const NAMES = [[.04, "полночь"], [.2, "ночь"], [.3, "рассвет"], [.42, "утро"], [.58, "полдень"], [.70, "день"], [.80, "закат"], [.96, "ночь"], [1.01, "полночь"]], nameOf = t => NAMES.find(n => t < n[0])[1];
  const plural = h => { const n = parseFloat(String(h).replace(/[^\d,]/g, "").replace(",", ".")); return String(h).includes(",") ? "часа в сутках" : n % 10 === 1 && n % 100 !== 11 ? "час в сутках" : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? "часа в сутках" : "часов в сутках"; };
  function say(html, ms){ cap.innerHTML = html; cap.classList.add("on"); clearTimeout(capT); if (!(ms > 1e8)) capT = setTimeout(() => cap.classList.remove("on"), ms || 9000); }
  const hush = () => { clearTimeout(capT); cap.classList.remove("on"); };
  const dayText = () => `<b>${nameOf(tod)[0].toUpperCase() + nameOf(tod).slice(1)}</b> ${K.d ? `Суток в году: ${K.d}. ` : ""}${K.t} ${mk(K.mk)}`;
  // угол указателя → доля суток
  const at = e => { const r = dial.getBoundingClientRect(), x = e.clientX - r.left - r.width/2, y = e.clientY - r.top - r.height/2; return ((Math.atan2(x, -y)/(Math.PI*2) + .5) % 1 + 1) % 1; };
  let drag = false;
  const put = t => { to = t; tod = t; sp = .3; if (K) say(dayText()); };
  dial.addEventListener("pointerdown", e => { drag = true; dial.setPointerCapture(e.pointerId); put(at(e)); e.preventDefault(); dial.focus({ preventScroll:true }); });
  dial.addEventListener("pointermove", e => { if (drag) put(at(e)); });
  const up = () => { drag = false; }; dial.addEventListener("pointerup", up); dial.addEventListener("pointercancel", up);
  dial.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); put(((tod + (e.deltaY > 0 ? .02 : -.02)) % 1 + 1) % 1); }, { passive:false });
  dial.addEventListener("keydown", e => { const d = { ArrowRight:.0208, ArrowUp:.0208, ArrowLeft:-.0208, ArrowDown:-.0208, PageUp:.125, PageDown:-.125 }[e.key]; if (e.key === "Home") put(.5); else if (e.key === "End") put(0); else if (d) put(((tod + d) % 1 + 1) % 1); else return; e.preventDefault(); e.stopPropagation(); });
  dial.addEventListener("pointerenter", () => { if (K) say(dayText()); });
  addEventListener("pointermove", e => { lastMove = performance.now(); const x = e.clientX/innerWidth*2 - 1, y = e.clientY/innerHeight*2 - 1; mv = Math.min(1, mv + Math.hypot(x - gx, y - gy)*3); gx = x; gy = y; }, { passive:true });
  addEventListener("touchstart", () => { lastMove = performance.now(); }, { passive:true });
  function wxBtn(){ const W = BIO_WX[id]; if (!W) return ""; return `<button class="bi-b" data-wx aria-pressed="${wxOn}" data-hover>${W.nm}</button>`; }
  function paint(extra){ btns.innerHTML = wxBtn() + (extra || ""); const b = btns.querySelector("[data-wx]"); if (b) b.onclick = () => { wxOn = !wxOn; b.setAttribute("aria-pressed", String(wxOn)); const W = BIO_WX[id]; say(`<b>${W.nm}</b> ${W.t} ${mk(W.mk)}`); Music.weather(wxOn ? W.k : ""); }; }
  const V = new THREE.Vector3();
  return {
    el, say, hush, btns, paint, get wx(){ return wx; }, get tod(){ return tod; }, set(t, instant){ to = t; if (instant) tod = t; }, get id(){ return id; },
    // вход в сцену: рассвет разгорается в день
    enter(i, dawn){ if (i === id) return; id = i; K = BIO_SKY[i] || { h:"24", d:"365", mk:"s", t:"Сегодня Луна отходит от Земли на 3,8 см в год, и сутки понемногу растут." }; wxOn = false; wx = 0; fl = 0; Music.weather(""); hEl.textContent = K.h.replace("≈ ", "").replace(",", EN_L ? "." : ","); el.querySelector(".bi-h i").textContent = plural(K.h); cap.classList.remove("on");
      if (dawn && !reduce){ tod = .262; to = .5; sp = .034; } else { tod = to = .5; } drawn = -1; paint(this.extra ? this.extra(i) : ""); if (this.bind) this.bind(btns); },
    leave(){ if (id == null) return; id = null; K = null; wxOn = false; Music.weather(""); el.hidden = true; cap.classList.remove("on"); BLIGHT.set(.5); BLIGHT.U.uStorm.value = 0; BLIGHT.U.uFlash.value = 0; },
    show(v){ if (el.hidden === v) el.hidden = !v; },
    frame(dt, T, PAN, cam, Z){
      let d = to - tod; if (Math.abs(d) > .5) d -= Math.sign(d); const st = sp*dt*Math.min(1, .15 + Math.abs(d)*9); tod = Math.abs(d) <= st ? to : ((tod + Math.sign(d)*st) % 1 + 1) % 1; BLIGHT.set(tod);
      PAN.wxOn = wxOn; const W = BIO_WX[id], U = BLIGHT.U; wx = PAN.wxV || 0; U.uStorm.value = wx*({ rain:.62, storm:.88, snow:.45, dust:.30, meteor:0 }[W && W.k] || 0);
      // молнии: вспышка из двух-трёх толчков, гром приходит позже
      if (W && W.k === "storm" && wx > .55 && !reduce){ flT -= dt; if (flT <= 0){ flT = 5 + Math.random()*8; flN = T; const far = .6 + Math.random()*2.4; thr = [T, 1.1 - far*.25]; setTimeout(() => { if (wxOn) Music.thunder(far); }, far*900); } } else flT = 2.2;
      const q = T - flN, pulse = (a, w) => q > a ? Math.exp(-(q - a)/w) : 0; fl = flN && q < 1.4 ? Math.min(1, pulse(0, .05)*.55 + pulse(.10, .07)*.9 + pulse(.26, .16)*.7)*(thr[1] || .8) : 0; U.uFlash.value = fl*.62;
      if (Math.abs(tod - drawn) > .0008){ drawn = tod; const s = P(tod, R), m = P((tod + .5) % 1, R); sun.setAttribute("transform", `translate(${s[0].toFixed(2)} ${s[1].toFixed(2)})`); moon.setAttribute("transform", `translate(${m[0].toFixed(2)} ${m[1].toFixed(2)})`); dial.setAttribute("aria-valuenow", (tod*24).toFixed(1)); dial.setAttribute("aria-valuetext", nameOf(tod)); }
      // курсор в воде: ночное свечение
      const r = PAN.st.rect; mv = Math.max(0, mv - dt*.55); if (r){ V.set(gx, -gy, .5).unproject(cam).sub(cam.position).normalize(); const t = (Z - cam.position.z)/V.z, x = cam.position.x + V.x*t, y = cam.position.y + V.y*t; PAN.IU.uCur.value.set((x - r.x0)/r.W, 1 - (r.y1 - y)/r.H); PAN.IU.uCurK.value = mv; }
      // никто не трогает мышь — камера сама медленно ведёт взгляд по картине
      const idle = performance.now() - lastMove > 7000 && !reduce && !drag; idleK += ((idle ? 1 : 0) - idleK)*Math.min(1, dt*.5); return idleK; },
    get idle(){ return idleK; } };
})();
