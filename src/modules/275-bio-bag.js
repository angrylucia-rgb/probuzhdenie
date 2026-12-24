/* ---------- «Сумка геолога» (v215): фонарь, ультрафиолет, шлиф, кислота, возраст ---------- */
const BBAG = (() => {
  const box = $("chBio"), el = document.createElement("div"); el.className = "bio-bag"; el.hidden = true;
  const I = { lamp:'<path d="M5 9h7l4-3v12l-4-3H5zM19 8l2-1M19 12h3M19 16l2 1"/>', uv:'<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    loupe:'<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 21 21M7 10h6M10 7v6"/>', acid:'<path d="M12 3c3.6 4.6 5.6 7.6 5.6 10.6a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.4 7.6 12 3z"/><path d="M9.5 14a2.6 2.6 0 0 0 2.5 2.6"/>', age:'<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>' };
  const T = [["lamp", "Фонарь"], ["uv", "Ультрафиолет"], ["loupe", "Шлиф"], ["acid", "Кислота"], ["age", "Возраст"]];
  el.innerHTML = `<div class="bi-cap bag-cap" id="bagCap" aria-live="polite"></div><div class="bag-row" role="toolbar" aria-label="Сумка геолога"><span class="bag-t">Сумка геолога</span>${T.map(([k, n]) => `<button data-bag="${k}" aria-pressed="${k === "lamp"}" data-hover><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg><span>${n}</span></button>`).join("")}</div>`;
  box.appendChild(el);
  const cap = el.querySelector("#bagCap"); let ST = null, id = null, cur = "lamp", tm = 0;
  const HALF = { U:[4.468e9, "урана-238"], K:[1.25e9, "калия-40"], C:[5730, "углерода-14"], Cs:[30.1, "цезия-137"] };
  const say = (h, ms) => { cap.innerHTML = h; cap.classList.add("on"); clearTimeout(tm); if (ms) tm = setTimeout(() => cap.classList.remove("on"), ms); };
  const pct = x => x >= .995 ? (x*100).toFixed(2) : x >= .1 ? (x*100).toFixed(x > .9 ? 1 : 0) : (x*100).toFixed(1);
  // кривая распада: сколько исходного изотопа осталось
  function decay(iso, age){ const [h, nm] = HALF[iso], k = Math.pow(2, -age/h), n = Math.max(2, Math.ceil(age/h) + 1), X = t => 6 + 288*t/(n*h), Y = v => 78 - 66*v; let d = ""; for (let i = 0; i <= 60; i++){ const t = n*h*i/60; d += (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(Math.pow(2, -t/h)).toFixed(1); }
    let g = ""; for (let i = 1; i <= n; i++) g += `<path d="M${X(i*h).toFixed(1)} 78V${Y(Math.pow(2, -i)).toFixed(1)}" stroke="rgba(214,172,94,.3)" stroke-dasharray="2 3"/>`;
    return `<svg class="bag-dec" viewBox="0 0 300 84" aria-hidden="true"><path d="M6 8V78H296" fill="none" stroke="rgba(236,222,192,.4)"/>${g}<path d="${d}" fill="none" stroke="#e6bf74" stroke-width="1.8"/><circle cx="${X(age).toFixed(1)}" cy="${Y(k).toFixed(1)}" r="4.5" fill="#fff1cf"/></svg><span class="bag-n">Осталось <b>${pct(k).replace(".", EN_L ? "." : ",")} %</b> ${nm} · полураспад ${iso === "U" ? "4,47 млрд" : iso === "K" ? "1,25 млрд" : iso === "C" ? "5730" : "30"} лет</span>`; }
  function text(){ const g = GEO[id]; if (!g) return ""; if (cur === "uv") return `<b>Ультрафиолет</b> ${g.uv[2]} ${mk(g.uv[3])}`; if (cur === "acid") return `<b>Кислота</b> Нажмите на камень — капните 10 % соляной кислоты. Карбонат зашипит.`;
    if (cur === "loupe") return `<b>${g.th[1]}</b> ${g.th[2]} <i>Рисунок построен программой по законам оптики, это не фотография.</i>`; if (cur === "age"){ const a = g.ag; return `<b>${a[2]}</b> <i>${a[0]} · ${a[1]}</i>${a[3]} ${mk("s")}${decay(a[4], a[5])}`; } return ""; }
  function pick(k, quiet){ cur = k; el.querySelectorAll("[data-bag]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bag === k))); if (ST) ST.tool(k === "age" ? "lamp" : k); const t = text(); if (t && !quiet) say(t, k === "acid" ? 9000 : 0); else cap.classList.remove("on"); if (!quiet && k !== "lamp") Music.tick(2); }
  el.querySelectorAll("[data-bag]").forEach(b => b.onclick = () => pick(b.dataset.bag === cur ? "lamp" : b.dataset.bag));
  return { attach(s){ if (ST === s) return; ST = s; s.cb.acid = (i, lv) => { if (BDET.on){ BDET.acid(); Music.fizz(lv); return; } const g = GEO[i]; if (g) say(`<b>${["Не шипит", "Шипит слабо", "Бурно шипит"][lv]}</b> ${g.ac[1]} ${mk("s")}`, 12000); Music.fizz(lv); }; },
    show(v, i){ if (el.hidden === v){ el.hidden = !v; if (!v && cur !== "lamp") pick("lamp", true); } if (v && i !== id){ id = i; const t = text(); if (t && cur !== "acid") say(t, 0); else cap.classList.remove("on"); } }, pick, decay, get tool(){ return cur; } };
})();
