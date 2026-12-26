/* ---------- v232: ростомер — ветка «Биосфера» ----------
   Чем глубже, тем меньше вы сами: птица, лягушка, муравей, клещ. На циферблате ваш рост не меняется —
   растёт капля росы рядом с вами. Настоящий размер капли — 2 мм. Стрелка — логарифмическая шкала роста. */
const ROST = (() => {
  const HT = [[6.4, 1.7], [7, 1], [8, .03], [9, .003], [10, .0001], [11, 1e-6], [12, 1e-6]], DEW = .002;
  const CMP = { 7:["вы ростом с птицу", "Гарпия, сидящая на ветке, — как трёхлетний ребёнок, до метра. Сейба поднимается над ней на шестьдесят таких ростов."],
    8:["всё больше в 57 раз", "Вы ростом с квакшу. Лужа у корней стала озером, моховая подушка — холмом с рощей, а бромелия поднялась, как пальма."],
    9:["всё больше в 570 раз", "Гриб в 3 см высится, как шестиэтажный дом. Лист лежит сводом в 57 метров, капля росы — шар вам по грудь."],
    10:["всё больше в 17 000 раз", "Песчинка в миллиметр — дом в 17 метров. Нить грибницы толщиной с руку, а бактерия — с виноградину."],
    11:["всё больше в 1,7 млн раз", "Корневой волосок — башня толщиной 17 метров. Бактерия — автомобиль, а песчинка — гора в 1,7 километра."] };
  const at = d => { let i = 0; while (i < HT.length - 2 && d > HT[i + 1][0]) i++; const [a, x] = HT[i], [b, y] = HT[i + 1], f = clamp((d - a)/(b - a), 0, 1); return Math.exp(Math.log(x) + (Math.log(y) - Math.log(x))*f*f*(3 - 2*f)); };
  const n1 = v => String(v).replace(".", SITE_LANG === "en" ? "." : ","), gr = v => String(v).replace(/\B(?=(\d{3})+$)/g, "\u202f"), r2 = v => { const k = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v/k)*k; };
  const len = h => h >= .995 ? n1(Math.round(h*10)/10) + " м" : h >= .01 ? n1(+(h*100).toFixed(h < .1 ? 1 : 0)) + " см" : h >= .00095 ? n1(+(r2(h*1000)).toFixed(1)) + " мм" : h >= 1.05e-5 ? n1(+(r2(h*1000)).toFixed(h < 9e-5 ? 3 : 2)) + " мм" : n1(+(r2(h*1e6)).toFixed(h < 9.5e-6 ? 1 : 0)) + " мкм";
  // шкала: 1,7 м сверху → 0,1 мм почти на полном круге
  const A0 = -140, A1 = 140, ang = h => A0 + (A1 - A0)*clamp(Math.log(1.7/h)/Math.log(1.7e6), 0, 1), P = (a, r) => { a *= Math.PI/180; return (Math.sin(a)*r).toFixed(2) + " " + (-Math.cos(a)*r).toFixed(2); };
  let tk = ""; for (let e = 0; e >= -6; e--) for (let m = 1; m < 10; m++){ const h = m*Math.pow(10, e); if (h > 1.7 || h < 9.9e-7) continue; const a = ang(h); tk += `M${P(a, m === 1 ? 62.5 : 66.5)}L${P(a, 70)}`; }
  const el = document.createElement("aside"); el.className = "ndg ndr"; el.id = "rost"; el.setAttribute("aria-label", "Ростомер");
  el.innerHTML = `<button class="nd-hit" id="roHit" data-hover aria-pressed="false" aria-label="Сравнить: каким стал мир вокруг"><svg class="nd-dial" viewBox="-80 -80 160 160" aria-hidden="true"><defs>
    <clipPath id="roC"><circle r="57"/></clipPath><linearGradient id="roB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dca0"/><stop offset=".28" stop-color="#8d6830"/><stop offset=".5" stop-color="#e6c078"/><stop offset=".76" stop-color="#5a3f1a"/><stop offset="1" stop-color="#c79a50"/></linearGradient>
    <linearGradient id="roS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26402c"/><stop offset=".62" stop-color="#15251a"/><stop offset="1" stop-color="#0c130d"/></linearGradient><linearGradient id="roG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeebc"/><stop offset="1" stop-color="#d9a24a"/></linearGradient>
    <radialGradient id="roD" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".12" stop-color="#d8f3ff" stop-opacity=".85"/><stop offset=".55" stop-color="#7cc4e2" stop-opacity=".42"/><stop offset=".9" stop-color="#bdeaff" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></radialGradient>
    <radialGradient id="roL" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle r="77" fill="#0b0a0c"/><circle r="74.5" fill="none" stroke="url(#roB)" stroke-width="5"/><circle r="71" fill="#0c0b10"/><path d="${tk}" stroke="#d6ac5e" stroke-opacity=".75" stroke-width=".9"/>
    <g clip-path="url(#roC)"><rect x="-58" y="-58" width="116" height="116" fill="url(#roS)"/><rect x="-58" y="31" width="116" height="30" fill="#2a2013"/><path d="M-58 31H58" stroke="#d6ac5e" stroke-opacity=".5" stroke-width=".7"/>
      <g transform="translate(-24 31)" fill="url(#roG)"><circle cy="-40.6" r="4.7"/><path d="M-4.6-34.6Q0-36.4 4.6-34.6Q7.4-33 7.6-29.6L8.6-17.2Q8.7-15.6 7.4-15.5Q6.3-15.4 6-16.8L4.6-27V-15.4L4.2-1.4Q4.1 0 2.5 0Q1 0 .9-1.4L0-14.2L-.9-1.4Q-1 0-2.5 0Q-4.1 0-4.2-1.4L-4.6-15.4V-27L-6-16.8Q-6.3-15.4-7.4-15.5Q-8.7-15.6-8.6-17.2L-7.6-29.6Q-7.4-33-4.6-34.6Z"/></g>
      <circle id="roDw" cx="20" cy="30" r="1" fill="url(#roD)"/></g>
    <circle r="57.5" fill="none" stroke="#d6ac5e" stroke-opacity=".55" stroke-width=".8"/><g id="roN"><path d="M0-71.5L2.8-61.5H-2.8Z" fill="#fff6dc"/><circle cy="-61" r="4.6" fill="#fff3c8" fill-opacity=".25"/></g><circle r="71" fill="url(#roL)"/></svg><span aria-hidden="true">Сравнить</span></button>
    <dl class="nd-rd"><div class="nd-k"><dt>Ваш рост</dt><dd id="roH"></dd></div><div><dt>Меньше в</dt><dd id="roX"></dd></div><div><dt>Росинка</dt><dd id="roW"></dd></div><div><dt>Правит</dt><dd id="roF"></dd></div></dl>`;
  document.body.append(el);
  const Q = id => document.getElementById(id), D_ = { n:Q("roN"), dw:Q("roDw"), h:Q("roH"), x:Q("roX"), w:Q("roW"), f:Q("roF") }, put = (e, s) => { if (e.dataset.v !== s){ e.dataset.v = s; e.textContent = s; } };
  let cmp = false, last = -1, t0 = 0; const hit = Q("roHit"); hit.onclick = () => { cmp = !cmp; t0 = performance.now(); hit.setAttribute("aria-pressed", String(cmp)); };
  const off = () => { cmp = false; hit.setAttribute("aria-pressed", "false"); };
  return { at, el, step(D, on){
    const g = on && D > 6.72 && D < 11.6; el.classList.toggle("on", g); if (!g){ if (cmp) off(); return 0; }
    if (Math.abs(D - last) > .002){ last = D; const h = at(D), x = 1.7/h, w = DEW/h, r = Math.max(.7, 22.6*w); D_.n.setAttribute("transform", `rotate(${ang(h).toFixed(1)})`); D_.dw.setAttribute("r", r.toFixed(1)); D_.dw.setAttribute("cy", (31 - r).toFixed(1)); D_.dw.setAttribute("cx", Math.max(18, (r < 31 ? r : Math.sqrt(62*r - 961)) - 9).toFixed(1));
      put(D_.h, len(h)); put(D_.x, x >= 999999 ? n1(Math.round(x/1e5)/10) + " млн раз" : (x < 10 ? n1(Math.round(x*10)/10) : gr(r2(x))) + (x < 1.95 || x >= 5 || x % 1 ? " раз" : " раза")); put(D_.w, "×" + (w < .095 ? n1(w.toFixed(3).replace(/0+$/, "")) : w < 9.5 ? n1(Math.round(w*10)/10) : gr(r2(w))) + " роста"); put(D_.f, h > .008 ? "тяжесть" : h > 2.2e-5 ? "плёнка воды" : "вязкость"); }
    if (cmp && performance.now() - t0 > 16000) off(); const L = Math.round(D); return cmp && Math.abs(D - L) < .3 && CMP[L] ? CMP[L] : 0;
  } };
})();
