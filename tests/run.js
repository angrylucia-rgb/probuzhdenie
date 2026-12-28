#!/usr/bin/env node
// Автотесты «Космолябии» — проверяют собранный сайт (dist/) в настоящем браузере (Playwright, Chromium).
//   node tests/run.js                 — все тесты
//   node tests/run.js smoke nav-hash  — выбранные (по началу имени)
// Переменные: DIST — папка сборки (по умолчанию ../dist рядом с tests/), PORT — порт сервера (8790).
// Перед каждым пушем: собрать dist (DIST=… python3 build3.py) и прогнать тесты. Любой FAIL — повод не пушить.
// Графика в тестах программная (SwiftShader): медленно, но одинаково на любой машине.
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), crypto = require('crypto'), http = require('http');
const DIST = path.resolve(process.env.DIST || path.join(__dirname, '..', 'dist'));
const PORT = +(process.env.PORT || 8790), B = `http://127.0.0.1:${PORT}`;
const ARGS = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
const T = []; const test = (name, fn) => T.push({ name, fn });
const KHR = require('./khr.js');
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let browser;

// страница с принятыми условиями и без подсказки о языке; собирает ошибки, нарушения CSP и ответы 4xx/5xx
async function page(opt = {}){
  const ctx = await browser.newContext(opt.device ? { ...devices[opt.device] } : { viewport: { width: 1200, height: 800 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('cosmo-terms', '1.0'); localStorage.setItem('cosmo-lang', 'x'); } catch(e){} });
  if (!opt.noKHR) await ctx.addInitScript(KHR);
  const p = await ctx.newPage(); p.errs = []; p.csp = []; p.fails = []; p.refimg = 0;
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (/shader error|not compiled|INVALID_(OPERATION|ENUM|VALUE|FRAMEBUFFER)/i.test(m.text())) p.errs.push('WebGL: ' + m.text().slice(0, 300)); });   // шейдер, который не собрался, — тоже ошибка
  p.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) p.csp.push(m.text().slice(0, 200)); });
  p.on('response', r => { if (r.status() >= 400) p.fails.push(r.status() + ' ' + r.url()); if (/\/refimg\//.test(r.url()) && r.status() === 200) p.refimg++; });
  p.done = () => ctx.close();
  return p;
}
const ready = p => p.waitForFunction(() => document.getElementById('loader').classList.contains('done'), null, { timeout: 90000 });
const clean = p => { ok(!p.errs.length, 'ошибки JS: ' + p.errs.slice(0, 3).join(' | ')); ok(!p.csp.length, 'нарушения CSP: ' + p.csp.slice(0, 2).join(' | ')); ok(!p.fails.length, 'ответы с ошибкой: ' + p.fails.slice(0, 4).join(', ')); };
const st = p => p.evaluate(() => ({ h: location.hash, path: location.pathname,
  open: ['chHuman', 'chBio', 'chDims', 'chTime', 'chTree', 'chThought', 'chRef', 'chPath', 'chFly', 'chAtl', 'chScl', 'chLab', 'chObs'].filter(id => { const e = document.getElementById(id); return e && e.classList.contains('open'); }) }));
// ждать, пока условие на состоянии не выполнится (графика программная — сцены грузятся по-разному)
async function until(p, f, ms = 30000){ const t0 = Date.now(); let s; while (Date.now() - t0 < ms){ s = await st(p); if (f(s)) return s; await sleep(500); } return s; }

/* ---------- без браузера: файлы сборки ---------- */
test('assets', async () => {
  for (const f of ['index.html', 'en/index.html', 'legal/index.html', 'en/legal/index.html', 'robots.txt', 'sitemap.xml', 'vercel.json', 'data/bio.json']) ok(fs.existsSync(path.join(DIST, f)), 'нет файла ' + f);
  for (const f of ['index.html', 'en/index.html']){
    const html = fs.readFileSync(path.join(DIST, f), 'utf8'), app = html.match(/"\/app\/(ru|en)\.js\?v=[0-9a-f]{10}"/); ok(app, f + ': нет скрипта сайта');
    // v223: основной скрипт — файлом, уже сжатым brotli
    const s = html + require('zlib').brotliDecompressSync(fs.readFileSync(path.join(DIST, 'app', app[1] + '.js'))).toString('utf8'); let n = 0; const miss = [];
    ok(!/<script>\(async function/.test(html) && fs.statSync(path.join(DIST, 'app', app[1] + '.js')).size < 1.1e6, f + ': скрипт сайта не вынесен или не сжат');
    for (const m of s.matchAll(/(["'])v\/[0-9a-f]{10}\/([^"'?#\s]+)\1/g)){ if (/\$\{|\+/.test(m[2])) continue; n++; if (!fs.existsSync(path.join(DIST, m[2]))) miss.push(m[2]); }
    ok(n > 100, f + ': мало адресов ресурсов (' + n + ')'); ok(!miss.length, f + ': нет файлов ' + miss.slice(0, 5).join(', '));
    // хеш встроенного скрипта в CSP совпадает со скриптом — иначе браузер его не запустит
    const scs = [...html.matchAll(/<script(?: data-w)?>([\s\S]*?)<\/script>/g)], sc = scs[0], csp = s.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    ok(sc && csp, f + ': нет скрипта или CSP');
    ok(scs.length === 3, f + ': встроенных скриптов ' + scs.length);
    for (const m of scs) ok(csp[1].includes("'sha256-" + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64') + "'"), f + ': хеш скрипта не совпадает с CSP');
    const lib = s.match(/\/vendor\/(lib\.[0-9a-f]{8}\.js)/); ok(lib && fs.existsSync(path.join(DIST, 'vendor', lib[1])), f + ': нет файла библиотеки');
  }
  const L = fs.readFileSync(path.join(DIST, 'legal/index.html'), 'utf8'); ok(!/<script/i.test(L), 'на /legal/ есть скрипт');
});

/* ---------- v223: быстрый старт — шейдеры собираются вместе, микромир и слои Земли достраиваются после титула ---------- */
test('start', async () => {
  const p = await page(); await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, l = P.linkProgram, g = P.getProgramInfoLog; window.__g = { n:0, one:0 }; P.linkProgram = function(q){ __g.n++; return l.call(this, q); }; P.getProgramInfoLog = function(q){ __g.one++; return g.call(this, q); }; });   // журнал сборки three читает, только когда ждёт программу одну
  await p.goto(B + '/'); await ready(p); const a = await p.evaluate(() => ({ ...__g }));
  ok(a.n > 60 && a.n < 160, 'программ к титулу: ' + a.n); ok(a.one < 8, 'до титула собраны по одной: ' + a.one); await sleep(4000);
  const a1 = await p.evaluate(() => __g.one); ok(a1 - a.one < 6, 'на титуле собраны по одной: ' + (a1 - a.one));
  await p.waitForFunction(n => __g.n > n + 40, a.n, { timeout: 120000 });      // без действий человека строится остальное
  await p.evaluate(() => { location.hash = '#/j/human/12'; }); await until(p, s => s.h === '#/j/human/12' && s.open.includes('chHuman'), 40000); await sleep(5000);
  ok((await p.screenshot({ clip: { x: 640, y: 150, width: 460, height: 460 } })).length > 150000, 'клетка не нарисована'); clean(p); await p.done(); return a.n + ' программ до титула';
});

/* ---------- загрузка: RU и EN ---------- */
for (const [name, url] of [['smoke-ru', '/'], ['smoke-en', '/en/']]) test(name, async () => {
  const p = await page({ noKHR: name === 'smoke-en' }); const t0 = Date.now();       // EN — ещё и путь без параллельной сборки
  await p.goto(B + url, { waitUntil: 'load', timeout: 120000 }); await ready(p); await sleep(4000);
  const lang = await p.evaluate(() => document.documentElement.lang); ok(lang === (url === '/' ? 'ru' : 'en'), 'язык страницы ' + lang);
  ok(p.refimg >= 10, 'текстуры станции «Человек» не загрузились (' + p.refimg + ')');
  clean(p); await p.done(); return 'загрузка ' + ((Date.now() - t0)/1000).toFixed(1) + ' с';
});

/* ---------- свет кадра (v193): HDR-проявитель работает, плотные сцены не выгорают в белое ---------- */
test('light', async () => {
  const p = await page(); await p.addInitScript(() => localStorage.setItem('cosmo-q', '2'));
  await p.goto(B + '/#/j/g3/0'); await ready(p); await until(p, s => s.open.includes('chHuman')); await sleep(9000);
  const m = async () => { const b = (await p.screenshot({ clip: { x: 620, y: 80, width: 560, height: 640 } })).toString('base64');
    return p.evaluate(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let w = 0, s = 0; for (let i = 0; i < d.length; i += 4){ if (d[i] > 249 && d[i+1] > 249 && d[i+2] > 249) w++; s += d[i] + d[i+1] + d[i+2]; } const n = d.length/4; return { white: w/n, mean: s/n/3 }; }, b); };
  const a = await m(); ok(a.mean > 6 && a.mean < 110, 'Ланиакея: средняя яркость ' + a.mean.toFixed(1)); ok(a.white < .015, 'Ланиакея выгорает в белое: ' + (a.white*100).toFixed(1) + ' %');
  // у буфера кадра в каждом кадре есть глубина (без неё дальняя стенка лимба рисуется поверх гравировки, и через кадр — мерцание)
  const dep = await p.evaluate(() => new Promise(r => { const gl = document.getElementById('gl').getContext('webgl2'), de = gl.drawElements, o = []; gl.drawElements = function(m, c, t, f){ if (c > 20000) o.push(gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)); if (o.length >= 8){ gl.drawElements = de; r(o); } return de.call(this, m, c, t, f); }; setTimeout(() => r(o), 20000); }));
  ok(dep.length >= 4 && dep.every(x => x), 'буфер кадра без глубины: ' + JSON.stringify(dep));
  await p.evaluate(() => { location.hash = '#/j/human/5'; }); await sleep(16000);
  const h = await m(); ok(h.white < .03, 'Физическое тело выгорает в белое: ' + (h.white*100).toFixed(1) + ' %');
  clean(p); await p.done(); return `белого: ${(a.white*100).toFixed(2)} % и ${(h.white*100).toFixed(2)} %`;
});

/* ---------- вступление (v194): идёт, ускоряется по касанию, отпускает интерфейс ---------- */
test('intro', async () => {
  const p = await page(); await p.addInitScript(() => localStorage.setItem('cosmo-intro', 'force'));
  await p.goto(B + '/'); await ready(p); await sleep(600);
  ok(await p.evaluate(() => document.body.classList.contains('intro-on')), 'вступление не началось');
  await p.mouse.click(600, 300); await p.waitForFunction(() => !document.body.classList.contains('intro-on'), null, { timeout: 30000 });
  await sleep(4000); await p.click('#begin', { timeout: 20000 }); const s = await until(p, s => s.h === '#/s/0'); ok(s.h === '#/s/0', 'после вступления «Начать путь» не работает: ' + s.h);
  const v = await p.evaluate(() => ({ t: document.querySelector('.intro h1').textContent, skip: !!document.getElementById('inSkip') })); ok(/КОСМОЛЯБИЯ/i.test(v.t), 'заголовок: ' + v.t); ok(!v.skip, 'кнопка «Пропустить» осталась');
  clean(p); await p.done();
});

/* ---------- адреса мест (#/…) и «Назад» браузера ---------- */
test('nav-hash', async () => {
  const p = await page();
  await p.goto(B + '/#/j/earth/4'); await ready(p);
  let s = await until(p, s => s.open.includes('chHuman')); ok(s.open.includes('chHuman') && s.h === '#/j/earth/4', 'прямая ссылка на слой: ' + JSON.stringify(s));
  await p.evaluate(() => { location.hash = '#/bio?bm=2'; }); s = await until(p, s => s.open.includes('chBio')); ok(s.open.includes('chBio') && !s.open.includes('chHuman'), 'биом по адресу: ' + JSON.stringify(s));
  await p.goBack(); s = await until(p, s => s.open.includes('chHuman')); ok(s.open.includes('chHuman') && s.h === '#/j/earth/4', '«Назад» браузера: ' + JSON.stringify(s));
  await p.goForward(); s = await until(p, s => s.open.includes('chBio')); ok(s.open.includes('chBio'), '«Вперёд» браузера: ' + JSON.stringify(s));
  // смена слоя колесом — замена записи истории, а не новая
  await p.evaluate(() => { location.hash = '#/j/earth/3'; }); s = await until(p, s => s.open.includes('chHuman') && s.h === '#/j/earth/3');
  const n0 = await p.evaluate(() => history.length); await p.mouse.move(600, 400);
  for (let i = 0; i < 2; i++){ await p.mouse.wheel(0, 400); await sleep(600); }
  s = await until(p, s => s.h !== '#/j/earth/3', 8000); const n1 = await p.evaluate(() => history.length);
  ok(/^#\/j\/earth\/[45]$/.test(s.h) && n1 === n0, 'листание слоёв: ' + s.h + ', записей ' + n0 + '→' + n1);
  // мусорный адрес стирается, ошибок нет
  for (const bad of ['#/j/__proto__/1', '#/j/earth/999', '#/xx/1', '#/bio?e=constructor']){ await p.evaluate(h => { location.hash = h; }, bad); await sleep(1200); s = await st(p); ok(s.h === '', 'адрес ' + bad + ' не стёрт: ' + s.h); }
  clean(p); await p.done();
  // EN: путь /en/ сохраняется (на странице <base href="/">)
  const q = await page(); await q.goto(B + '/en/#/dm/3'); await ready(q);
  s = await until(q, s => s.open.includes('chDims')); ok(s.open.includes('chDims') && s.path === '/en/' && s.h === '#/dm/3', 'EN по адресу: ' + JSON.stringify(s));
  await q.evaluate(() => document.getElementById('dmClose').click()); s = await until(q, s => !s.open.length && s.h === '', 15000);
  ok(s.path === '/en/' && s.h === '', 'EN после закрытия: ' + JSON.stringify(s));
  clean(q); await q.done();
});

/* ---------- меню-прибор (v210): кинематика шестерён, вкладки, оглавление, поиск, переходы, клавиатура ---------- */
test('gears', async () => { require('child_process').execFileSync('node', [path.join(__dirname, 'gears.js')], { stdio: 'pipe' }); });   // без браузера: числа зубьев, передаточные отношения, зубья не врезаются друг в друга
test('menu-layers', async () => {
  const p = await page(); await p.goto(B + '/'); await ready(p); await sleep(1500);
  const E = f => p.evaluate(f), open = () => E(() => { const m = document.getElementById('menu'); return m.classList.contains('open') && document.body.classList.contains('nv-on'); });
  await E(() => document.getElementById('menuBtn').click()); await sleep(5000); ok(await open(), 'меню не открылось');
  ok(await E(() => document.querySelector('#nvTabs [aria-selected="true"]').dataset.tab) === 'all', 'первая вкладка — не оглавление');
  // оглавление: раскрываем всё и считаем страницы
  for (let k = 0; k < 6; k++){ /* соседние разделы сами сворачиваются — обходим их по одному */ break; }
  await E(() => { window.__toc = new Map(); let sec = 0, bad = 0; const top = document.querySelectorAll('.nv-toc > .nv-g').length;
    const walk = (find, deep) => { const n = find().length; for (let i = 0; i < n; i++){ const b = find()[i].querySelector(':scope > .nv-gh [data-k]'); if (!b) continue; if (b.getAttribute('aria-expanded') === 'false') b.click(); document.querySelectorAll('.nv-toc .nv-row').forEach(r => { if (!(+r.dataset.i >= 0) || !r.querySelector('b').textContent.trim()) bad++; __toc.set(r.dataset.i, 1); }); if (deep < 3) walk(() => { const g = find()[i]; return g ? [...g.querySelectorAll(':scope > .nv-gk > .nv-g')] : []; }, deep + 1); } };
    walk(() => [...document.querySelectorAll('.nv-toc > .nv-g')], 0); __toc.sec = top; __toc.bad = bad; });
  const t = await E(() => ({ sec: __toc.sec, n: __toc.size, bad: __toc.bad, said: +/\d+/.exec(document.querySelector('.nv-note').textContent)[0] }));
  ok(t.sec === 14 && t.n > 690 && !t.bad, 'оглавление: ' + JSON.stringify(t)); ok(t.said - t.n <= 24, 'в оглавлении не хватает страниц: ' + JSON.stringify(t));
  // остальные вкладки не пустые
  for (const [id, sel, min] of [['th', '.nv-c', 5], ['ex', '.nv-c', 25], ['go', '.nv-row', 8], ['st', '.nv-go button', 2]]){ await E('document.getElementById("nvT-' + id + '").click()'); const n = await E('document.querySelectorAll("#nvBody ' + sel + '").length'); ok(n >= min, 'вкладка ' + id + ': ' + n); }
  // станция VI: слои; переход к слою
  await E(() => document.querySelector('.nv-dial [data-pick="5"]').click()); await sleep(500);
  const lv = await E(() => document.querySelectorAll('#nvBody [data-l]').length); ok(lv >= 16, 'слоёв Земли в меню ' + lv);
  await p.keyboard.press('ArrowRight'); ok(await E(() => document.querySelector('.nv-dial [aria-current]').dataset.pick) === '6', 'стрелка на клавиатуре не выбирает станцию'); await p.keyboard.press('ArrowLeft');
  await E(() => document.querySelectorAll('#nvBody [data-g="0"][data-l]')[3].click());
  let s = await until(p, s => s.open.includes('chHuman') && /^#\/j\/earth\//.test(s.h)); ok(s.open.includes('chHuman') && s.h === '#/j/earth/3', 'переход к слою: ' + JSON.stringify(s)); ok(!(await open()), 'меню осталось открытым');
  // из главы: кнопка «← Меню», отметка «вы здесь», поиск, Esc
  await sleep(1500); await E(() => document.getElementById('menuBtn').click()); await sleep(3000); ok(await open(), 'меню не открылось из погружения');
  await E(() => document.getElementById('nvQ').focus()); await p.keyboard.type('митохондр'); await sleep(600); ok(await E(() => document.querySelectorAll('#nvBody .nv-row').length) >= 5, 'поиск в меню');
  await p.keyboard.press('Escape'); ok(await open() && await E(() => document.getElementById('nvQ').value) === '', 'Esc не очистил поиск'); await p.keyboard.press('Escape'); await sleep(2500); ok(!(await open()), 'Esc не закрыл меню'); s = await st(p); ok(s.h === '#/j/earth/3', 'после закрытия место потеряно: ' + JSON.stringify(s));
  // стрелку поворачивают рукой: прибор стоит слева, центр — посередине свободного места
  await E(() => document.getElementById('menuBtn').click()); await sleep(4000); const c = await E(() => { const q = document.getElementById('nvPanel').getBoundingClientRect(); return [q.left/2, innerHeight/2, Math.min(q.left/2, innerHeight/2)*.66, +(document.querySelector('.nv-dial [aria-current]') || { dataset: {} }).dataset.pick]; });
  await p.mouse.move(c[0] + c[2], c[1]); await p.mouse.down(); for (let i = 1; i <= 10; i++){ const a = i*.105; await p.mouse.move(c[0] + Math.cos(a)*c[2], c[1] + Math.sin(a)*c[2]); await sleep(60); } await p.mouse.up(); await sleep(1200);
  const pk = await E(() => { const q = document.querySelector('.nv-dial [aria-current]'); return q ? +q.dataset.pick : -1; }); ok(pk === 7, 'поворот стрелки рукой: станция ' + (pk + 1) + ' вместо 8');
  ok(await E(() => !!document.getElementById('mpShare')), 'нет кнопки «Ссылка на это место»');
  clean(p); await p.done(); return t.n + ' страниц в оглавлении, всего ' + t.said;
});

/* ---------- рождение Луны (v213): запись расчёта загружается, идёт по времени, режимы и ползунок работают ---------- */
test('theia', async () => {
  const p = await page(); await p.goto(B + '/#/j/moon/1'); await ready(p); await until(p, s => s.open.includes('chHuman')); await p.waitForSelector('.th-cap.on', { timeout: 90000 }); await sleep(2500);
  const E = f => p.evaluate(f), seek = v => p.evaluate(v => { const r = document.getElementById('thS'); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }, v);
  const lum = async () => { const b = (await p.screenshot({ clip: { x: 500, y: 90, width: 680, height: 560 } })).toString('base64'); return p.evaluate(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let lit = 0, w = 0, r = 0, bl = 0; for (let i = 0; i < d.length; i += 4){ const m = Math.max(d[i], d[i + 1], d[i + 2]); if (m > 60) lit++; if (d[i] > 249 && d[i + 1] > 249 && d[i + 2] > 249) w++; r += d[i]; bl += d[i + 2]; } const n = d.length/4; return { lit: lit/n, white: w/n, rb: r/(bl + 1) }; }, b); };
  await seek(9); await sleep(3000); const a = await lum(); ok(a.lit > .03 && a.white < .03, 'удар: ' + JSON.stringify(a)); const t1 = await E(() => document.getElementById('thT').textContent);
  await seek(24); await sleep(3000); const b = await lum(), t2 = await E(() => document.getElementById('thT').textContent); ok(b.lit > .01 && t1 !== t2, 'рукав: ' + JSON.stringify([b, t1, t2]));
  await E(() => document.querySelector('[data-thm="1"]').click()); await sleep(2500); const o = await lum(); ok(o.rb < b.rb*.9, 'режим «чьё вещество» не меняет цвет: ' + JSON.stringify([b.rb, o.rb]));
  await E(() => document.querySelector('[data-thm="2"]').click()); await sleep(6000); ok((await lum()).lit > .02, 'разрез пустой');
  await E(() => { document.querySelector('[data-thm="0"]').click(); }); await seek(76); await sleep(4000); ok((await lum()).lit > .02, 'в финале нет Луны');
  await E(() => { location.hash = '#/j/moon/2'; }); await sleep(6000); ok(!(await E(() => document.querySelector('.th-cap').classList.contains('on'))), 'подпись осталась на другом слое');
  clean(p); await p.done();
});

/* ---------- первый визит (v211): плашка ничего не закрывает, кнопки соседних станций, логотип, колесо, поиск по смыслу ---------- */
test('first-visit', async () => {
  const p = await page(); await p.addInitScript(() => { if (!sessionStorage.getItem('fv')){ localStorage.removeItem('cosmo-terms'); sessionStorage.setItem('fv', '1'); } }); await p.goto(B + '/'); await ready(p); await sleep(6500);
  const E = f => p.evaluate(f), box = q => E('(() => { const e = document.querySelector("' + q + '"), r = e && e.getBoundingClientRect(); return e ? [r.left, r.top, r.right, r.bottom] : null; })()');
  const tb = await box('.terms-bar'); ok(tb, 'нет плашки условий'); await E(() => document.getElementById('begin').click()); let s = await until(p, s => s.h === '#/s/0'); await sleep(2500);
  const nx = await box('#stNext'); ok(nx[3] <= tb[1] + 1 && nx[2] - nx[0] > 60, 'кнопка «дальше» под плашкой: ' + JSON.stringify([nx, tb]));
  await p.click('.terms-bar .tb-ok'); await sleep(900); await p.click('#stNext'); s = await until(p, s => s.h === '#/s/1'); ok(s.h === '#/s/1', 'кнопка «дальше»: ' + s.h);
  await sleep(1500); ok(await E(() => document.getElementById('stPrev').textContent.includes('Абсолют')), 'имя предыдущей станции');
  await p.mouse.move(700, 400); for (let i = 0; i < 2; i++){ await p.mouse.wheel(0, 100); await sleep(80); } s = await until(p, s => s.h === '#/s/2'); ok(s.h === '#/s/2', 'два щелчка колеса: ' + s.h);
  // в погружении циферблат в углу не нажимается
  await sleep(1500); await E(() => { location.hash = '#/j/earth/2'; }); await until(p, s => s.open.includes('chHuman')); await sleep(9000); ok(await E(() => getComputedStyle(document.getElementById('foot')).visibility) === 'hidden', 'циферблат доступен в погружении');
  // поиск: другая форма слова, жаргон, точное имя — первым
  await E(() => document.querySelector('#menuBtn').click()); await sleep(1500); ok(/Земля/.test(await E(() => document.getElementById('nvPlace').textContent)), 'нет строки «вы здесь»');
  for (const [q, want] of [['дыхательная практика', /дых|восьми этапов/i], ['тираннозавр', /^Тираннозавр$/], ['чёрная дыра', /^Чёрная дыра$/], ['луна', /^Луна$/], ['главная', /Титул/], ['найти тиранозавра и дыхание', /./]]){ await p.fill('#nvQ', q); await sleep(500); const r = await E(() => { const b = document.querySelector('#nvBody .nv-row b'); return b ? b.textContent : ''; }); ok(want.test(r), 'поиск «' + q + '»: первым «' + r + '»'); }
  // существо открывается в своём пласте
  await p.fill('#nvQ', 'тираннозавр'); await sleep(500); await E(() => document.querySelector('#nvBody .nv-row').click()); await until(p, s => s.open.includes('chBio')); await sleep(6000);
  const eye = await E(() => document.querySelector('#chBio .tm-cat').textContent); ok(/Мел/.test(eye), 'пласт тираннозавра: ' + eye);
  await E(() => document.getElementById('bioClose').click()); await sleep(2500); if ((await st(p)).open.length){ await p.keyboard.press('Escape'); await sleep(1500); await p.keyboard.press('Escape'); await sleep(2000); }
  await E(() => document.getElementById('toTitle').click()); s = await until(p, s => !s.open.length && s.h === '', 45000); ok(s.h === '', 'логотип не ведёт на титул: ' + s.h);
  clean(p); await p.done();
});

/* ---------- «Назад» в главе возвращает туда, откуда пришли ---------- */
test('chapter-back', async () => {
  const p = await page(); await p.goto(B + '/#/j/abs/0'); await ready(p); await until(p, s => s.open.includes('chHuman'));
  let d = -1;
  for (let i = 0; i < 8 && d < 0; i++){ await p.evaluate(i => { location.hash = '#/j/abs/' + i; }, i); await sleep(1500); if (await p.evaluate(() => !!document.querySelector('#chHuman.open button[data-dims]'))) d = i; }
  ok(d >= 0, 'на слоях Абсолюта нет кнопки «Лестница измерений»');
  await p.evaluate(() => document.querySelector('#chHuman.open button[data-dims]').click());
  let s = await until(p, s => s.open.includes('chDims')); ok(s.open.includes('chDims'), 'Лестница не открылась');
  const lbl = await p.evaluate(() => document.getElementById('dmClose').textContent); ok(/←/.test(lbl), 'кнопка главы: ' + lbl);
  await p.evaluate(() => document.getElementById('dmClose').click());
  s = await until(p, s => s.open.includes('chHuman') && s.h === '#/j/abs/' + d); ok(s.open.includes('chHuman') && s.h === '#/j/abs/' + d, '«Назад» из главы: ' + JSON.stringify(s));
  clean(p); await p.done();
});

/* ---------- полёт Земля ↔ Луна: без вспышки, обратно — на тот же слой ---------- */
test('moon-flight', async () => {
  const p = await page(); await p.goto(B + '/#/j/earth/2'); await ready(p);
  await p.waitForFunction(() => document.getElementById('moonBtn').classList.contains('on'), null, { timeout: 60000 });
  await p.evaluate(() => { window.__fx = 0; const fx = document.getElementById('loopFx'); (function f(){ window.__fx = Math.max(window.__fx, +getComputedStyle(fx).opacity || 0); requestAnimationFrame(f); })(); document.getElementById('moonBtn').click(); });
  let s = await until(p, s => s.h === '#/j/moon/0', 90000); ok(s.h === '#/j/moon/0', 'не долетели до Луны: ' + s.h);
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.moonfly')).opacity === '0', null, { timeout: 60000 });
  await p.mouse.move(800, 400); for (let i = 0; i < 4; i++){ await p.mouse.wheel(0, -500); await sleep(300); }
  s = await until(p, s => s.h === '#/j/earth/2', 90000); ok(s.h === '#/j/earth/2', 'вернулись не на тот слой: ' + s.h);
  await p.waitForFunction(() => document.getElementById('moonBtn').classList.contains('on'), null, { timeout: 60000 });
  const fx = await p.evaluate(() => window.__fx); ok(fx < .05, 'была вспышка: ' + fx);
  clean(p); await p.done();
});

/* ---------- v201: ткани — объёмный срез: части называют себя, вход в нейроны через канал остеона без вспышки ---------- */
test('tissue', async () => {
  const p = await page(); await p.goto(B + '/#/j/human/9'); await ready(p); let s = await until(p, s => s.h === '#/j/human/9', 60000); await sleep(6000);
  const v = p.viewportSize(), names = new Set();
  for (const [x, y] of [[.79, .62], [.90, .26], [.585, .34], [.52, .56], [.75, .45], [.66, .30]]){ await p.mouse.move(v.width*x - 14, v.height*y - 6); await p.mouse.move(v.width*x, v.height*y, { steps: 3 }); await sleep(1500);
    const n = await p.evaluate(() => { const e = [...document.querySelectorAll('.pk')].find(e => e.textContent === 'Ткани'); return e && +e.parentElement.style.opacity > .5 ? e.parentElement.querySelector('b').textContent : ''; }); if (n) names.add(n); }
  ok(names.size >= 3, 'карточки частей ткани: ' + [...names].join(', '));
  await p.evaluate(() => { window.__fx = 0; const fx = document.getElementById('loopFx'); (function f(){ window.__fx = Math.max(window.__fx, +getComputedStyle(fx).opacity || 0); requestAnimationFrame(f); })(); });
  for (const [b, h] of [['hdDown', '#/j/human/10'], ['hdUp', '#/j/human/9'], ['hdUp', '#/j/human/8']]){ await p.evaluate(b => document.getElementById(b).click(), b); s = await until(p, s => s.h === h, 60000); ok(s.h === h, 'ждали ' + h + ': ' + s.h); await sleep(4000); }
  const fx = await p.evaluate(() => window.__fx); ok(fx < .05, 'была вспышка: ' + fx);
  clean(p); await p.done();
});

/* ---------- v202: сон — карты спящего пришли, четыре слоя листаются, стадии на записи ночи называют себя ---------- */
test('dream', async () => {
  const p = await page(); const got = new Set(); p.on('response', r => { const m = /maps\/(sleep-\w+)\.webp/.exec(r.url()); if (m && r.status() === 200) got.add(m[1]); });
  await p.goto(B + '/#/j/dream/1'); await ready(p); let s = await until(p, s => s.h === '#/j/dream/1', 60000); await sleep(14000);
  ok(got.size === 3, 'карты спящего: ' + [...got].join(', '));
  const v = p.viewportSize(), names = new Set();
  for (let k = 0; k < 2 && names.size < 2; k++) for (const x of [.56, .60, .66, .72, .78, .84]) for (const y of [.80, .84]){ await p.mouse.move(v.width*x - 9, v.height*y); await p.mouse.move(v.width*x, v.height*y, { steps: 2 }); await sleep(700);
    const n = await p.evaluate(() => { const e = [...document.querySelectorAll('.pk')].find(e => e.textContent === 'Гипнограмма'); return e && +e.parentElement.style.opacity > .5 ? e.parentElement.querySelector('b').textContent : ''; }); if (n) names.add(n); }
  ok(names.size >= 2, 'стадии сна: ' + [...names].join(', '));
  for (const [b, h] of [['hdDown', '#/j/dream/2'], ['hdDown', '#/j/dream/3'], ['hdUp', '#/j/dream/2']]){ await p.evaluate(b => document.getElementById(b).click(), b); s = await until(p, s => s.h === h, 60000); ok(s.h === h, 'ждали ' + h + ': ' + s.h); await sleep(2500); }
  clean(p); await p.done();
});

/* ---------- v203: в покое фигура равна иллюстрации, при повороте рукой не рвётся и не вылезает за разумные пределы ---------- */
test('relief-turn', async () => {
  const p = await page(); await p.goto(B + '/#/j/human/5'); await ready(p); let s = await until(p, s => s.h === '#/j/human/5', 60000); await sleep(9000); const v = p.viewportSize();
  const shot = async () => { const b = await p.screenshot(); return p.evaluate(async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let l = 1e9, r = 0, n = 0; for (let y = Math.floor(c.height*.2); y < c.height*.8; y += 2) for (let X = Math.floor(c.width*.52); X < c.width*.98; X += 2){ const i = (y*c.width + X)*4; if (d[i] + d[i + 1] + d[i + 2] > 210){ n++; if (X < l) l = X; if (X > r) r = X; } } return { w:(r - l)/c.width, n:n/(c.width*c.height)*4 }; }, 'data:image/png;base64,' + b.toString('base64')); };
  // ждём, пока вход закончится: на медленной машине фигура ещё проявляется
  let a = await shot(); for (let k = 0; k < 10; k++){ await sleep(2000); const b = await shot(); const same = a.n > .02 && Math.abs(b.n/a.n - 1) < .03; a = b; if (same) break; } ok(a.n > .02, 'фигуры не видно: ' + a.n);
  for (const dx of [-420, 420]){ await p.mouse.move(v.width*.7, v.height*.5); await p.mouse.down(); await p.mouse.move(v.width*.7 + dx, v.height*.5, { steps: 10 }); await sleep(1200); const b = await shot(); await p.mouse.up(); ok(Math.abs(b.n/a.n - 1) < .25, 'фигура исказилась: площадь ' + (b.n/a.n).toFixed(2)); await sleep(6000); }
  clean(p); await p.done();
});

/* ---------- v205: объёмные туманности — облако сплошное, полёт сквозь него прячет панель и возвращает, время съедает столпы ---------- */
test('nebula', async () => {
  const p = await page(); await p.goto(B + '/#/atl/ori'); await ready(p); await until(p, s => s.h === '#/atl/ori', 60000); await sleep(12000); const v = p.viewportSize();
  const shot = async () => { const b = await p.screenshot(); return p.evaluate(async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const X = im.width*.45 | 0, W = im.width*.42 | 0, Y = im.height*.12 | 0, H = im.height*.62 | 0, d = x.getImageData(X, Y, W, H).data; let n = 0, r = 0, g = 0; for (let i = 0; i < d.length; i += 4){ if (Math.max(d[i], d[i + 1], d[i + 2]) > 45) n++; r += d[i]; g += d[i + 2]; } return { n: n/(d.length/4), rb: r/(g + 1) }; }, 'data:image/png;base64,' + b.toString('base64')); };
  const a = await shot(); ok(a.n > .22 && a.rb > 1.1, 'Орион: облако не видно ' + JSON.stringify(a));
  await p.evaluate(() => document.getElementById('atlTrip').click()); await sleep(5000);
  let f = await p.evaluate(() => [document.getElementById('chAtl').classList.contains('at-fly-on'), +getComputedStyle(document.querySelector('#chAtl .time-in')).opacity]); ok(f[0] && f[1] < .1, 'полёт не спрятал панель: ' + f);
  await p.keyboard.press('Escape'); await sleep(2500); f = await p.evaluate(() => [document.getElementById('chAtl').classList.contains('at-fly-on'), +getComputedStyle(document.querySelector('#chAtl .time-in')).opacity, location.hash]); ok(!f[0] && f[1] > .9 && f[2] === '#/atl/ori', 'Esc должен остановить полёт, а не закрыть главу: ' + f);
  await p.evaluate(() => { location.hash = '#/atl/m16'; }); await until(p, s => s.h === '#/atl/m16', 20000); await sleep(9000); const m0 = await shot(); ok(m0.n > .3, 'Столпы: облако не видно ' + JSON.stringify(m0));
  await p.evaluate(() => { const r = document.getElementById('atlR'); r.value = r.max; r.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(9000); const m1 = await shot(); ok(m1.rb < m0.rb*.93, 'Столпы не испаряются: ' + m0.rb + ' → ' + m1.rb);
  await p.evaluate(() => { location.hash = '#/atl/crab'; }); await sleep(9000); const c = await shot(); ok(c.n > .12, 'Краб не виден ' + JSON.stringify(c));
  clean(p); await p.done();
});

/* ---------- v206: атом — объёмное облако, форма меняется; TON 618 — тень, диск и Солнечная система на одном ползунке ---------- */
const zone = async (p, x0, y0, w0, h0) => { const b = await p.screenshot(); return p.evaluate(async ([u, x0, y0, w0, h0]) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(im.width*x0 | 0, im.height*y0 | 0, im.width*w0 | 0, im.height*h0 | 0).data; let n = 0, r = 0, b = 0; for (let i = 0; i < d.length; i += 4){ if (Math.max(d[i], d[i + 1], d[i + 2]) > 90) n++; r += d[i]; b += d[i + 2]; } return { n: n/(d.length/4), rb: r/(b + 1) }; }, ['data:image/png;base64,' + b.toString('base64'), x0, y0, w0, h0]); };
test('atom-ton', async () => {
  const p = await page(); await p.goto(B + '/#/j/g8/0'); await ready(p); await until(p, s => s.h === '#/j/g8/0', 60000); await sleep(8000);
  const click = q => p.evaluate(q => document.querySelector(q).click(), q); await click('[data-el=H]'); await click('[data-hs="2p"]'); await sleep(14000);
  const up = await zone(p, .6, .25, .2, .22), dn = await zone(p, .6, .52, .2, .22); ok(up.n + dn.n > .04, 'облако 2p не видно ' + JSON.stringify([up, dn])); ok(Math.max(up.rb, dn.rb) > Math.min(up.rb, dn.rb)*1.15, 'доли 2p должны отличаться цветом ' + JSON.stringify([up, dn]));
  ok(await p.evaluate(() => !document.getElementById('atHs').hidden), 'нет выбора облаков водорода'); await click('[data-el=C]'); ok(await p.evaluate(() => document.getElementById('atHs').hidden), 'выбор облаков остался у углерода');
  await p.evaluate(() => { location.hash = '#/atl/ton'; }); await until(p, s => s.h === '#/atl/ton', 30000);
  const setV = async v => { await p.evaluate(v => { const r = document.getElementById('atlR'); r.value = v*1000; r.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(6000); return zone(p, .42, .1, .5, .7); };
  const m = await setV(.45), f = await setV(.8); ok(m.n < .03, 'внутри тени должно быть темно: ' + m.n); ok(f.n > .12, 'диска не видно: ' + f.n);
  clean(p); await p.done();
});

/* ---------- v207: у станций свои кадры; режим «без текста» прячет панели, центрирует сцену и возвращает всё обратно ---------- */
test('shots-bare', async () => {
  const p = await page(); await p.goto(B + '/#/s/4'); await ready(p); await until(p, s => s.h === '#/s/4', 60000); await sleep(16000);
  const sun = await zone(p, .55, .2, .3, .6); ok(sun.n > .5 && sun.rb > 1.6, 'Солнце должно занимать правую половину кадра: ' + JSON.stringify(sun));
  const vis = () => p.evaluate(() => { const v = q => { const e = document.querySelector(q), c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > .1; }; return { st: v('#st'), acts: v('.acts'), foot: v('#foot'), out: !document.getElementById('bareOut').hidden, h: location.hash }; });
  let a = await vis(); ok(a.st && a.acts && !a.out, 'до включения всё должно быть видно: ' + JSON.stringify(a));
  await p.evaluate(() => document.getElementById('btnBare').click()); await sleep(7000); a = await vis(); ok(!a.st && !a.acts && !a.foot && a.out, 'текст не спрятан: ' + JSON.stringify(a));
  const mid = await zone(p, .4, .3, .2, .4); ok(mid.n > .8, 'в режиме без текста Солнце должно встать в центр: ' + mid.n);
  await p.keyboard.press('Escape'); await sleep(3000); a = await vis(); ok(a.st && a.acts && !a.out && a.h === '#/s/4', 'Esc не вернул текст: ' + JSON.stringify(a));
  await p.keyboard.press('t'); await sleep(1500); await p.evaluate(() => { location.hash = '#/j/human/5'; }); await until(p, s => s.h === '#/j/human/5', 30000); await sleep(6000);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('#chHuman .hd-grid')).visibility === 'hidden'), 'панель слоя видна в режиме без текста'); await p.evaluate(() => document.getElementById('bareOut').click()); await sleep(2500);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('#chHuman .hd-grid')).visibility === 'visible'), 'панель слоя не вернулась');
  await p.evaluate(() => { location.hash = '#/s/10'; }); await until(p, s => s.h === '#/s/10', 30000); await sleep(12000); const q0 = await zone(p, .5, .2, .4, .5);
  for (let k = 0; k < 30; k++) await p.mouse.move(700 + 420*Math.random(), 200 + 330*Math.random(), { steps: 4 }); await sleep(300); const q1 = await zone(p, .5, .2, .4, .5); ok(q0.n < .01 && q1.n > q0.n*3 + .0008, 'вакуум не отозвался на движение: ' + q0.n + ' → ' + q1.n);
  clean(p); await p.done();
});

/* ---------- v208: Древо и Лестница измерений — объём и общий «проявитель»; «без текста» в главах ---------- */
test('tree-dims', async () => {
  const p = await page(); await p.goto(B + '/#/tree'); await ready(p); await until(p, s => s.h === '#/tree', 60000); await sleep(9000);
  const t = await zone(p, .4, .1, .5, .75); ok(t.n > .015 && t.rb > 1.2, 'дерева не видно: ' + JSON.stringify(t));
  const bare = () => p.evaluate(() => ({ b: document.body.classList.contains('bare'), v: getComputedStyle(document.querySelector('.ch-time.open .time-in')).visibility, btn: getComputedStyle(document.getElementById('btnBare')).display !== 'none', h: location.hash }));
  let s = await bare(); ok(s.btn && s.v === 'visible', 'нет кнопки «без текста» в главе: ' + JSON.stringify(s));
  await p.evaluate(() => document.getElementById('btnBare').click()); await sleep(5000); s = await bare(); ok(s.b && s.v === 'hidden', 'панель главы не спрятана: ' + JSON.stringify(s));
  const mid = await zone(p, .36, .1, .28, .8); ok(mid.n > .01, 'без текста дерево должно встать в центр: ' + mid.n);
  await p.keyboard.press('Escape'); await sleep(2000); s = await bare(); ok(!s.b && s.v === 'visible' && s.h.startsWith('#/tree'), 'Esc должен вернуть текст, а не закрыть главу: ' + JSON.stringify(s));
  for (const [h, q, lo] of [['#/dm/3', null, .004], ['#/dm/4', '[data-m4=net]', .006], ['#/dm/4', '[data-m4=knot]', .006], ['#/dm/5', '[data-m5=hose]', .003], ['#/dm/6', '[data-m6=cy]', .05], ['#/dm/7', '[data-m7=brain]', .0005]]){
    await p.evaluate(h => { location.hash = h; }, h); await until(p, s => s.h === h, 20000); if (q) await p.evaluate(q => document.querySelector('#dmTools ' + q).click(), q); await sleep(5000); const d = await zone(p, .4, .1, .55, .8); ok(d.n > lo, h + ' ' + (q || '') + ': фигуры не видно ' + d.n); }
  clean(p); await p.done();
});

/* ---------- v209: дыхание с музыкой, фокус станций, путь через начало круга, опыты Биосферы ---------- */
test('breath-focus', async () => {
  const p = await page();
  // подслушиваем значения, которые сцена отдаёт шейдерам: uEx — «вдох» кадра, uAir — фокус пыли
  await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, gl = P.getUniformLocation, f1 = P.uniform1f, f4 = P.uniform4f, N = new WeakMap(); window.__u = { ex: [], air: 0 };
    P.getUniformLocation = function(pr, n){ const l = gl.call(this, pr, n); if (l && (n === 'uEx' || n === 'uAir')) N.set(l, n); return l; };
    P.uniform1f = function(l, v){ if (l && N.get(l) === 'uEx') window.__u.ex.push(v); return f1.call(this, l, v); };
    P.uniform4f = function(l, a, b, c, d){ if (l && N.get(l) === 'uAir') window.__u.air = Math.max(window.__u.air, b); return f4.call(this, l, a, b, c, d); }; });
  await p.goto(B + '/#/s/3'); await ready(p); await until(p, s => s.h === '#/s/3', 40000); await sleep(9000);
  let u = await p.evaluate(() => ({ air: __u.air, ex: Math.max(0, ...__u.ex) })); ok(u.air > 3, 'на станции нет глубины резкости: ' + u.air); ok(u.ex < 1.001, 'без музыки сцена не должна дышать: ' + u.ex);
  await p.click('#sound'); await sleep(14000); u = await p.evaluate(() => Math.max(...__u.ex)); ok(u > 1.01, 'с музыкой сцена не дышит: ' + u); await p.click('#sound');
  // со станции IV короткий путь к XI идёт назад, через титул: раньше там и обрывался
  await p.evaluate(() => { location.hash = '#/s/10'; }); await sleep(22000); const h = await p.evaluate(() => location.hash); ok(h === '#/s/10', 'переход IV → XI оборвался: ' + h);
  clean(p); await p.done();
});
test('bio-lab', async () => {
  const p = await page(); await p.goto(B + '/#/bio'); await ready(p); await until(p, s => s.open.includes('chBio'), 60000); await sleep(8000);
  const ink = () => p.evaluate(() => { const c = [...document.querySelectorAll('#chBio canvas')].find(c => c.className.includes('sim') || c.id.toLowerCase().includes('sim')); if (!c) return -1; const g = c.getContext('2d'), d = g.getImageData(c.width*.38 | 0, 0, c.width*.6 | 0, c.height).data; let n = 0, k = 0; for (let i = 0; i < d.length; i += 28){ k++; if (Math.max(d[i], d[i + 1], d[i + 2]) > 90 && d[i + 3] > 60) n++; } return n/k; });
  for (const [btn, n] of [['#bioBasB', 5], ['#bioMechB', 9]]){ await p.evaluate(b => document.querySelector(b).click(), btn); await sleep(1500); await p.evaluate(() => document.querySelector('[data-mi="0"]').click());
    for (let i = 0; i < n; i++){ await sleep(2500); const v = await ink(); ok(v > .002, `${btn}, опыт ${i + 1}: пусто (${v})`); if (i < n - 1) await p.evaluate(() => document.getElementById('bioMNext').click()); }
    await p.evaluate(() => document.getElementById('bioMList').click()); await sleep(800); }
  // v210: узкое окно (схема не выходит из строя) и переход к опыту из меню, когда Биосфера уже открыта
  await p.setViewportSize({ width: 860, height: 700 }); await sleep(1500);
  for (const th of [33, 29]){ await p.evaluate(() => document.getElementById('menuBtn').click()); await sleep(1500); await p.evaluate(t => { document.getElementById('nvT-ex').click(); document.querySelector('#nvBody [data-th="' + t + '"]').click(); }, th); await sleep(5000); const v = await ink(); ok(v > .002, 'опыт ' + th + ' из меню в узком окне: пусто (' + v + ')'); }
  clean(p); await p.done();
});

/* ---------- v204: сайт открыт в фоновой вкладке — кадров нет, но загрузка доходит до конца ---------- */
test('load-hidden', async () => {
  const p = await page(); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(B + '/'); await p.waitForFunction(() => document.getElementById('lpct').textContent === '100', null, { timeout: 60000, polling: 400 }); await p.done();
});

/* ---------- v198: сквозное погружение нейроны → … → ДНК и обратно: без вспышки, без ошибок шейдеров ---------- */
test('micro-dive', async () => {
  const p = await page(); await p.goto(B + '/#/j/human/10'); await ready(p); await until(p, s => s.h === '#/j/human/10', 60000);
  await p.evaluate(() => { window.__fx = 0; const fx = document.getElementById('loopFx'); (function f(){ window.__fx = Math.max(window.__fx, +getComputedStyle(fx).opacity || 0); requestAnimationFrame(f); })(); });
  await p.mouse.move(800, 400); let s;
  for (const h of ['#/j/human/11', '#/j/human/12', '#/j/human/13', '#/j/human/14', '#/j/human/15', '#/j/g7/0']){ await p.evaluate(() => document.getElementById('hdDown').click()); s = await until(p, s => s.h === h, 60000); ok(s.h === h, 'вниз, ждали ' + h + ': ' + s.h); }
  await sleep(6000);
  for (const h of ['#/j/human/15', '#/j/human/14']){ await p.evaluate(() => document.getElementById('hdUp').click()); s = await until(p, s => s.h === h, 60000); ok(s.h === h, 'вверх, ждали ' + h + ': ' + s.h); await sleep(5000); }
  const fx = await p.evaluate(() => window.__fx); ok(fx < .05, 'была вспышка: ' + fx);
  clean(p); await p.done();
});

/* ---------- v199: тело с глубиной: карты рельефа пришли, слои сменяются, линза открывает кость, рука поворачивает фигуру ---------- */
test('human-relief', async () => {
  const p = await page(); const got = new Set(); p.on('response', r => { const m = /maps\/(human-[\w-]+)\.webp/.exec(r.url()); if (m && r.status() === 200) got.add(m[1]); });
  await p.goto(B + '/#/j/human/4'); await ready(p); let s = await until(p, s => s.h === '#/j/human/4', 60000);
  // v200: лотос на фигуре выбирается щелчком
  await p.waitForFunction(() => document.querySelectorAll('.hlist button').length === 7, null, { timeout: 30000 }); await sleep(6000);
  { const v = p.viewportSize(); let sel = false; for (const y of [.43, .5, .36, .58]){ await p.mouse.move(v.width*.69, v.height*y - 8); await sleep(200); await p.mouse.move(v.width*.70, v.height*y, { steps: 3 }); await sleep(1500); await p.mouse.down(); await p.mouse.up(); await sleep(800); sel = await p.evaluate(() => !!document.querySelector('.hlist button[aria-current="true"]')); if (sel) break; } ok(sel, 'центр не выбрался щелчком по фигуре'); }
  await p.evaluate(() => document.getElementById('hdDown').click()); s = await until(p, s => s.h === '#/j/human/5', 60000); ok(s.h === '#/j/human/5', 'центры → тело: ' + s.h);
  for (const h of ['#/j/human/6', '#/j/human/7', '#/j/human/8']){ await p.evaluate(() => document.getElementById('hdDown').click()); s = await until(p, s => s.h === h, 60000); ok(s.h === h, 'ждали ' + h + ': ' + s.h); }
  for (const k of ['human-z', 'human-fib', 'human-n-body', 'human-n-mus', 'human-n-org', 'human-n-bone']) ok(got.has(k), 'не загрузилась карта ' + k + ': ' + [...got]);
  await sleep(4000); const v = p.viewportSize(); let tip = '';
  for (const y of [.42, .5, .3, .56]){ await p.mouse.move(v.width*.68, v.height*y - 12); await sleep(300); await p.mouse.move(v.width*.695, v.height*y, { steps: 4 }); await sleep(4500); tip = await p.evaluate(() => { const e = document.querySelector('.ptip'); return +getComputedStyle(e).opacity > .3 ? e.innerText : ''; }); if (/Кость/i.test(tip)) break; }
  ok(/Кость/i.test(tip), 'подсказка о кости не появилась: ' + tip);
  await p.mouse.down(); await p.mouse.move(v.width*.85, v.height*.45, { steps: 10 }); await p.mouse.up(); await sleep(500);
  clean(p); await p.done();
});

/* ---------- «Глубокий космос»: полёт (адрес, расчёт, смена цели), «Свет из прошлого», «Звезда рождения», выход; английская версия ---------- */
test('fly', async () => {
  const p = await page(); await p.goto(B + '/#/fly/prox?v=g1'); await ready(p);
  let s = await until(p, s => s.open.includes('chFly'), 60000); ok(s.open.includes('chFly'), 'глава не открылась по адресу: ' + JSON.stringify(s));
  await p.waitForFunction(() => document.getElementById('flyCard').innerText.length > 50, null, { timeout: 30000 });
  const card = await p.evaluate(() => document.getElementById('flyCard').innerText);
  ok(/Проксима/i.test(card) && /3,54 года/.test(card) && /5,87 года/.test(card), 'расчёт 1 g до Проксимы: ' + card.slice(0, 160));
  // v221: кабина — на стоянке виден весь путь, стрелка скорости меняет показания, взгляд назад включается и сбрасывается стартом
  await p.waitForFunction(() => document.getElementById('chFly').classList.contains('fl-cab') && document.querySelector('#flyHud .fl-t3').textContent === 'Расстояние: 4,25 светового года', null, { timeout: 30000 });
  const dk = await p.evaluate(() => [...document.querySelectorAll('.fl-dl')].filter(b => !b.hidden).map(b => { const q = b.getBoundingClientRect(); return [b.dataset.k, q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight && q.width > 40]; }));
  ok(dk.length === 4 && dk.every(x => x[1]), 'приборы кабины на экране: ' + JSON.stringify(dk));
  await p.focus('.fl-dl[data-k="spd"]'); for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowUp');
  await p.waitForFunction(() => /^v = 90,5% c|^v = 0,905 c · γ = 2,35/.test(document.querySelector('#flyHud .fl-t4').textContent), null, { timeout: 30000 });
  await p.click('.fl-dl[data-k="back"]'); ok(await p.getAttribute('.fl-dl[data-k="back"]', 'aria-pressed') === 'true', 'взгляд назад не включился');
  await p.evaluate(() => document.getElementById('flyGo').click()); ok(await p.getAttribute('.fl-dl[data-k="back"]', 'aria-pressed') === 'false', 'старт не вернул взгляд вперёд');
  await p.waitForFunction(() => /^Пройдено: 4,25/.test(document.querySelector('#flyHud .fl-t3').textContent) && document.getElementById('flyGo').textContent.includes('Ещё раз') && document.querySelector('#flyHud .fl-t1').textContent === 'Время в пути: 5,87 года', null, { timeout: 150000 });
  ok(await p.evaluate(() => document.querySelector('#flyHud .fl-t1').textContent) === 'Время в пути: 5,87 года', 'время в пути по прилёту');
  const t3 = await p.evaluate(() => document.querySelector('#flyHud .fl-t3').textContent); ok(/^Пройдено: 4,25 светового года из 4,25/.test(t3), 'итог полёта: ' + t3);
  await p.evaluate(() => [...document.querySelectorAll('#flyDest .fl-d')].find(b => /Андромеды/.test(b.textContent)).click());
  s = await until(p, s => s.h === '#/fly/and?v=g1', 15000); ok(s.h === '#/fly/and?v=g1', 'адрес после смены цели: ' + s.h);
  ok(/28,6 года/.test(await p.evaluate(() => document.getElementById('flyCard').innerText)), 'на борту до Андромеды не 28,6 года');
  // «Свет из прошлого»: Плеяды — 444 года, ≈1582 год; свет доходит «сегодня»
  await p.evaluate(() => [...document.querySelectorAll('#flyModes [data-m]')].find(b => b.dataset.m === 'sky').click());
  await p.waitForFunction(() => !document.getElementById('chFly').classList.contains('fl-cab'), null, { timeout: 30000 });
  await p.evaluate(() => [...document.querySelectorAll('#flyDest .fl-d')].find(b => /Плеяды/.test(b.textContent)).click());
  s = await until(p, s => s.h === '#/sky/ple', 15000); ok(s.h === '#/sky/ple', 'адрес «Света из прошлого»: ' + s.h);
  const sk = await p.evaluate(() => document.getElementById('flyCard').innerText); ok(/444 года назад/.test(sk) && /Свет вышел: 158[23] год/.test(sk), 'карточка Плеяд: ' + sk.slice(0, 160));
  await p.evaluate(() => document.getElementById('flyGo').click());
  await p.waitForFunction(() => document.querySelector('#flyHud .fl-t1').textContent === 'Сегодня', null, { timeout: 120000 });
  // «Звезда рождения»: 1990 → Арктур (36,7 св. года)
  await p.evaluate(() => [...document.querySelectorAll('#flyModes [data-m]')].find(b => b.dataset.m === 'born').click());
  await p.fill('#flyBY', '1990'); await p.selectOption('#flyBM', '7'); await p.click('#flyBGo');
  await p.waitForFunction(() => /Арктур/.test(document.getElementById('flyCard').innerText), null, { timeout: 15000 });
  s = await until(p, s => s.h === '#/sky/born', 15000); ok(s.h === '#/sky/born', 'адрес «Звезды рождения»: ' + s.h);
  ok(!/1990/.test(await p.evaluate(() => location.href)), 'год рождения попал в адрес');
  await p.evaluate(() => document.getElementById('flyClose').click());
  s = await until(p, s => !s.open.includes('chFly') && !/fly|sky/.test(s.h), 15000); ok(!s.open.includes('chFly') && !/fly|sky/.test(s.h), 'выход из главы: ' + JSON.stringify(s));
  clean(p); await p.done();
  const e = await page(); await e.goto(B + '/en/#/fly/moon?v=car'); await ready(e);
  s = await until(e, s => s.open.includes('chFly'), 60000); ok(s.open.includes('chFly'), 'EN: глава не открылась');
  await e.waitForFunction(() => document.getElementById('flyCard').innerText.length > 50, null, { timeout: 30000 });
  const ce = await e.evaluate(() => document.getElementById('flyCard').innerText); ok(/160 days/.test(ce) && /384,400 km/.test(ce) && !/[А-яЁё]/.test(ce), 'EN карточка: ' + ce.slice(0, 160));
  clean(e); await e.done();
});

/* ---------- «Атлас чудес»: адрес страницы, смена объекта, игрушки, выход ---------- */
test('obs', async () => {      // v224: «Обсерватория» — созвездия в глубину и слияние чёрных дыр
  const p = await page(); await p.goto(B + '/#/obs/con/uma'); await ready(p); let s = await until(p, s => s.open.includes('chObs'), 60000); ok(s.h === '#/obs/con/uma', 'адрес сцены: ' + s.h);
  await p.waitForFunction(() => /Большой Ковш/.test(document.getElementById('obsCard').innerText) && document.querySelectorAll('#obsList .at-c').length === 6, null, { timeout: 30000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.ob-l b')].some(b => b.textContent === 'Дубхе'), null, { timeout: 60000 });
  await p.evaluate(() => document.getElementById('obS').click()); await p.waitForFunction(() => [...document.querySelectorAll('.ob-l span')].some(b => /123 св\. лет/.test(b.textContent)) && document.getElementById('obS').getAttribute('aria-pressed') === 'true', null, { timeout: 60000 });
  await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 100; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => /через 100.000 лет/.test(document.getElementById('obV').textContent), null, { timeout: 30000 });
  const bx = await p.locator('#obsCv').boundingBox(); await p.mouse.dblclick(bx.width*.7, bx.height*.4); await p.waitForFunction(() => document.getElementById('obE').getAttribute('aria-pressed') === 'true', null, { timeout: 60000 });   // двойное нажатие — вид с Земли
  await p.evaluate(() => document.querySelector('#obsModes [data-h=ev]').click()); s = await until(p, s => s.h === '#/obs/gw/gw250114', 20000); ok(s.h === '#/obs/gw/gw250114', 'адрес слияния: ' + s.h);
  await p.waitForFunction(() => /До слияния 0,\d+ с/.test(document.getElementById('obH').textContent), null, { timeout: 60000 }); ok(/240.000 → 370.000/.test(await p.locator('#obsCard').innerText()), 'площадь горизонтов');
  await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 1000; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => /Новая дыра/.test(document.getElementById('obH').textContent), null, { timeout: 60000 });
  await p.evaluate(() => document.getElementById('obM').click()); await sleep(1500); await p.evaluate(() => document.getElementById('obM').click());
  await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 300; r.dispatchEvent(new Event('input')); }); await sleep(3000); ok((await p.screenshot({ clip: { x: 560, y: 90, width: 600, height: 380 } })).length > 150000, 'дыры не нарисованы');
  await p.keyboard.press('Escape'); s = await until(p, s => !s.open.length, 15000); ok(!s.open.length, 'глава не закрылась'); clean(p); await p.done(); });

test('obsky', async () => {      // v225: «Чужое небо» — девять миров
  const p = await page(); await p.goto(B + '/#/obs/sky/enc'); await ready(p); let s = await until(p, s => s.open.includes('chObs'), 60000); ok(s.h === '#/obs/sky/enc', 'адрес мира: ' + s.h);
  await p.waitForFunction(() => /Гейзеры под Сатурном/.test(document.getElementById('obsCard').innerText) && document.querySelectorAll('#obsList .at-c').length === 9 && /\S/.test(document.getElementById('obV').textContent), null, { timeout: 60000 }); let sz = 0; for (let i = 0; i < 20 && sz < 40000; i++){ await sleep(2000); sz = (await p.screenshot({ clip: { x: 560, y: 90, width: 600, height: 380 } })).length; } ok(sz > 40000, 'мир не нарисован: ' + sz);
  for (const [i, h, re] of [[3, 'mars', /Земля — вечерняя звезда/], [0, 'moon', /полная фаза/]]){
    await p.evaluate(i => document.querySelectorAll('#obsList .at-c')[i].click(), i); s = await until(p, s => s.h === '#/obs/sky/' + h, 20000); ok(s.h === '#/obs/sky/' + h, 'адрес: ' + s.h);
    await p.evaluate(v => { const r = document.getElementById('obT'); r.value = v; r.dispatchEvent(new Event('input')); }, h === 'mars' ? 950 : 500); await p.waitForFunction(q => new RegExp(q).test(document.getElementById('obV').textContent), re.source, { timeout: 60000 }); }
  await p.keyboard.press('Escape'); s = await until(p, s => !s.open.length, 15000); ok(!s.open.length, 'глава не закрылась'); clean(p); await p.done(); });

test('obsev', async () => {      // v225: события — падение, разорванная звезда, килоновая
  const p = await page(); await p.goto(B + '/#/obs/fall/hov'); await ready(p); await until(p, s => s.open.includes('chObs'), 60000);
  await p.waitForFunction(() => /Минута здесь/.test(document.getElementById('obV').textContent) && document.getElementById('obD').textContent === 'Стрелец A*', null, { timeout: 60000 }); await p.evaluate(() => document.getElementById('obD').click()); await p.waitForFunction(() => document.getElementById('obD').textContent === 'M87*', null, { timeout: 30000 });
  await p.evaluate(() => document.getElementById('obF').click()); let s = await until(p, s => s.h === '#/obs/fall/in', 20000); ok(s.h === '#/obs/fall/in', 'отпустить двигатель: ' + s.h); await p.waitForFunction(() => /До горизонта/.test(document.getElementById('obV').textContent), null, { timeout: 60000 });
  await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 1000; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => !document.getElementById('obI').hidden, null, { timeout: 60000 });
  await p.evaluate(() => document.querySelectorAll('#obsList .at-c')[0].click()); await p.waitForFunction(() => /Часы зонда/.test(document.getElementById('obV').textContent), null, { timeout: 60000 }); await sleep(2500); ok((await p.screenshot({ clip: { x: 560, y: 90, width: 600, height: 380 } })).length > 90000, 'дыра не нарисована');
  await p.evaluate(() => document.querySelector('#obsSubs [data-m=tde]').click()); s = await until(p, s => s.h === '#/obs/tde/full', 20000); ok(s.h === '#/obs/tde/full', 'адрес разрыва: ' + s.h); await p.waitForFunction(() => /Прилив вытягивает|стала лентой/.test(document.getElementById('obV').textContent), null, { timeout: 90000 });
  await p.evaluate(() => document.querySelector('#obsSubs [data-m=kn]').click()); await p.waitForFunction(() => /До слияния .* Гц/.test(document.getElementById('obV').textContent), null, { timeout: 60000 }); await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 900; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => /Прошло .*сут/.test(document.getElementById('obV').textContent), null, { timeout: 60000 });
  clean(p); await p.done(); });

test('obslaw', async () => {      // v225: законы — линза, гравитация, горизонт
  const p = await page(); await p.goto(B + '/#/obs/lens/ring'); await ready(p); await until(p, s => s.open.includes('chObs'), 60000); await p.waitForFunction(() => /радиус кольца 2/.test(document.getElementById('obV').textContent), null, { timeout: 60000 }); await sleep(2500);
  await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 1290; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => /трлн солнц · радиус кольца 5,/.test(document.getElementById('obV').textContent), null, { timeout: 30000 });
  await p.evaluate(() => document.getElementById('obE').click()); await p.waitForFunction(() => /Без линзы/.test(document.getElementById('obV').textContent), null, { timeout: 30000 });
  await p.evaluate(() => document.querySelector('#obsSubs [data-m=grav]').click()); let s = await until(p, s => s.h === '#/obs/grav/throw', 20000); ok(s.h === '#/obs/grav/throw', 'адрес: ' + s.h); await p.waitForFunction(() => /планет 2/.test(document.getElementById('obV').textContent), null, { timeout: 60000 });
  const b = await p.locator('#obsCv').boundingBox(); await p.mouse.move(b.width*.82, b.height*.30); await p.mouse.down(); await p.mouse.move(b.width*.82 + 20, b.height*.30 - 12); await p.mouse.move(b.width*.82 + 60, b.height*.30 - 34); await p.waitForFunction(() => /побег/.test(document.getElementById('obV').textContent), null, { timeout: 30000 }); await p.mouse.up(); await p.waitForFunction(() => /планет 3/.test(document.getElementById('obV').textContent), null, { timeout: 30000 });
  await p.evaluate(() => document.querySelector('#obsSubs [data-m=hor]').click()); await p.waitForFunction(() => /горизонт событий/.test(document.getElementById('obV').textContent), null, { timeout: 60000 }); await p.evaluate(() => document.querySelectorAll('#obsList .at-c')[1].click()); await p.waitForFunction(() => /горизонта событий нет/.test(document.getElementById('obV').textContent), null, { timeout: 60000 });
  clean(p); await p.done(); });

test('nedra', async () => {      // v228: «Погружение к ядру» — верхняя мантия: сцена, фонарь, время, глубиномер
  const p = await page(); await p.goto(B + '/#/j/earth/10?br=litho'); await ready(p); await p.waitForFunction(() => document.getElementById('ndg').classList.contains('on') && document.getElementById('ndAct').classList.contains('on'), null, { timeout: 90000 });
  ok(/200/.test(await p.locator('#ndKm').textContent()) && /ГПа/.test(await p.locator('#ndPr').textContent()) && /жар камня/.test(await p.locator('#ndL').textContent()), 'глубиномер'); await sleep(2500);
  const c = { x: 640, y: 90, width: 420, height: 380 }, a = (await p.screenshot({ clip: c })).length; ok(a > 110000, 'мантия не нарисована: ' + a);
  const act = k => p.evaluate(k => document.querySelector('.nd-act [data-k=' + k + ']').click(), k), txt = k => p.evaluate(k => document.querySelector('.nd-act [data-k=' + k + ']').textContent, k); await act('lamp'); await p.waitForFunction(() => /Зажечь/.test(document.querySelector('.nd-act [data-k=lamp]').textContent), null, { timeout: 30000 });
  await act('film'); await p.waitForFunction(() => document.querySelector('.nd-act [data-k=film]').textContent === 'Вернуть' && /млн лет/.test(document.querySelector('.nd-cap b').textContent), null, { timeout: 60000 }); await act('film');
  await p.goto(B + '/#/j/earth/3'); await p.waitForFunction(() => !document.getElementById('ndg').classList.contains('on'), null, { timeout: 60000 }); clean(p); await p.done(); });

test('nedra-all', async () => {      // v229–230: океан, дно, кора, переходная зона, нижняя мантия, ядро — сцена нарисована, жест работает
  const p = await page(); for (const [d, k, re, min] of [[7, 'dive', /≈ 600 м/, 90000], [8, 'lamp', /тепловое свечение/, 90000], [9, 'uv', /свет, которого не видно/, 110000], [11, 'uv', /вода без капель/, 110000], [12, 'film', /млн лет/, 70000], [13, 'stop', /поле гаснет/, 90000], [15, 'free', /железо гвоздя/, 100000], [14, 'dive', /центр Земли/, 100000]]){
    await p.goto(B + '/#/j/earth/' + d + '?br=litho'); if (d > 7) await p.reload(); await ready(p); await p.waitForFunction(k => { const a = document.getElementById('ndAct'); return a.classList.contains('on') && a.querySelector('[data-k=' + k + ']'); }, k, { timeout: 120000 }); await sleep(2500);
    const z = (await p.screenshot({ clip: { x: 640, y: 90, width: 420, height: 380 } })).length; ok(z > min, 'слой ' + d + ' не нарисован: ' + z);
    await p.evaluate(k => document.querySelector('.nd-act [data-k=' + k + ']').click(), k); await p.waitForFunction(r => new RegExp(r, 'i').test(document.querySelector('.nd-cap.on')?.textContent || ''), re.source, { timeout: 90000 }); }
  await p.evaluate(() => { const b = document.querySelector('.nd-act [data-k=dive]'); b.click(); document.getElementById('ndHit').click(); }); await p.waitForFunction(() => /Инге Леманн/.test(document.querySelector('.nd-cap.on')?.textContent || ''), null, { timeout: 90000 });      // «Удар»: волна дошла до внутреннего ядра
  clean(p); await p.done(); });

test('les', async () => {      // v232: ветка «Биосфера» — ростомер, подстилка и корни в объёме, ночь, время, сигнал, срез корня
  const p = await page(), act = k => p.evaluate(k => document.querySelector('.nd-act [data-k=' + k + ']').click(), k), cap = r => p.waitForFunction(r => new RegExp(r, 'i').test(document.querySelector('.nd-cap.on')?.textContent || ''), r.source, { timeout: 90000 });
  await p.goto(B + '/#/j/earth/7?br=bio'); await ready(p); await p.waitForFunction(() => document.getElementById('rost').classList.contains('on') && !document.getElementById('ndg').classList.contains('on'), null, { timeout: 90000 }); ok(/^1 м$/.test(await p.locator('#roH').textContent()), 'рост на кроне'); await p.evaluate(() => document.getElementById('roHit').click()); await cap(/ростом с птицу/); await act('uv'); await p.evaluate(() => document.getElementById('roHit').click()); await cap(/лес только дышит/); await act('tree'); await p.waitForFunction(() => document.querySelector('.bsc-sun.on') && +document.querySelector('.bsc-cv').style.opacity > .95, null, { timeout: 60000 }); await act('tree'); await p.waitForFunction(() => +document.querySelector('.bsc-cv').style.opacity < .1, null, { timeout: 60000 });
  for (const [d, h, k, re, min] of [[9, '3 мм', 'uv', /живой свет/, 110000], [10, '0,1 мм', 'sig', /сигнал бежит/, 110000], [11, '1 мкм', 'quo', /кворум/, 110000]]){
    await p.goto(B + '/#/j/earth/' + d + '?br=bio'); await p.reload(); await ready(p); await p.waitForFunction(k => { const a = document.getElementById('ndAct'); return a.classList.contains('on') && a.querySelector('[data-k=' + k + ']'); }, k, { timeout: 120000 }); await sleep(2500);
    ok(await p.locator('#roH').textContent() === h, 'рост: ' + await p.locator('#roH').textContent()); const z = (await p.screenshot({ clip: { x: 640, y: 90, width: 420, height: 380 } })).length; ok(z > min, 'слой ' + d + ' не нарисован: ' + z);
    await act(k); await cap(re); if (d === 9){ await act('uv'); await act('film'); await cap(/мес\./); } if (d === 11){ await act('quo'); await act('film'); await cap(/\+ \d+ ч/); } }
  await p.goto(B + '/#/j/earth/10?br=bio'); await p.waitForFunction(() => document.querySelector('.nd-act.on [data-k=cut]'), null, { timeout: 60000 });
  await act('cut'); await p.waitForFunction(() => document.querySelector('.bsc-dive.on .bsc-dv-t')?.textContent === 'Микориза внутри корня', null, { timeout: 60000 }); await p.keyboard.press('Escape'); await p.waitForFunction(() => document.getElementById('ndAct').classList.contains('on'), null, { timeout: 60000 });
  clean(p); await p.done(); });

test('iznanka', async () => {      // v234: «Изнанка» — погружение, решётка вселенных, вход в шар и обратно
  const p = await page(); await p.goto(B + '/#/obs/fall/in'); await ready(p); await until(p, s => s.open.includes('chObs'), 60000); await p.evaluate(() => { const r = document.getElementById('obT'); r.value = 1000; r.dispatchEvent(new Event('input')); }); await p.waitForFunction(() => !document.getElementById('obI').hidden, null, { timeout: 60000 });
  await p.evaluate(() => document.getElementById('obI').click()); const md = (m, ms) => p.waitForFunction(m => { const c = document.querySelector('.izc'); return c && c.style.display !== 'none' && c.dataset.mode === m; }, m, { timeout: ms }); await md('dive', 60000); await sleep(6000); await p.keyboard.press('Enter'); await md('hub', 200000); await sleep(4000);
  const sz = (await p.screenshot()).length; ok(sz > 500000, 'решётка не нарисована: ' + sz);
  let inside = false; for (let i = 0; i < 14 && !inside; i++){ await p.keyboard.press(i % 3 === 2 ? 'ArrowDown' : 'ArrowLeft'); await sleep(2500); await p.keyboard.press('Enter'); await sleep(700); inside = await p.evaluate(() => document.querySelector('.izc').dataset.mode !== 'hub'); } ok(inside, 'в шар не войти');
  await md('in', 200000); await sleep(2500); ok((await p.screenshot()).length > 60000, 'мир пуст'); await p.keyboard.press('Escape'); await md('hub', 200000); await p.keyboard.press('Escape'); await md('exit', 60000); await sleep(3000); const jp = +await p.evaluate(() => document.querySelector('.izc').dataset.jump); ok(jp > 0 && jp < 260, 'взгляд прыгнул на переходе: ' + jp + ' °/с'); await p.keyboard.press('Escape'); await p.waitForFunction(() => document.querySelector('.izc').style.display === 'none', null, { timeout: 60000 });
  clean(p); await p.done(); });

test('storm', async () => {      // v243: «Сердце бури» — спуск со страницы Юпитера, касание, подпись, подъём к тому же кадру
  const p = await page(); await p.goto(B + '/#/j/jup/0'); await ready(p); await until(p, s => s.open.includes('chHuman'), 60000); await p.waitForFunction(() => document.querySelector('[data-storm]'), null, { timeout: 60000 }); await sleep(6000);
  await p.evaluate(() => document.querySelector('[data-storm]').click()); const md = (m, ms) => p.waitForFunction(m => { const c = document.querySelector('.izc'); return c && c.style.display !== 'none' && c.dataset.mode === m; }, m, { timeout: ms }); await md('fall', 60000); await md('in', 180000); await sleep(2500);
  let s = await st(p); ok(s.h === '#/storm', 'адрес бури: ' + s.h); ok((await p.screenshot()).length > 150000, 'буря пуста'); await p.mouse.click(300, 300); await p.evaluate(() => document.querySelector('.stm-i').click()); await sleep(900); ok(await p.evaluate(() => document.querySelectorAll('.stm-card.on li').length) === 5, 'подпись не открылась');
  const jp = +await p.evaluate(() => document.querySelector('.izc').dataset.jump); ok(jp > 0 && jp < 260, 'взгляд прыгнул: ' + jp + ' на ' + await p.evaluate(() => document.querySelector('.izc').dataset.jq)); await p.keyboard.press('Escape'); await md('rise', 60000); await p.waitForFunction(() => document.querySelector('.izc').style.display === 'none', null, { timeout: 120000 }); await sleep(2500); s = await until(p, s => s.h === '#/j/jup/0', 20000); ok(s.h === '#/j/jup/0' && s.open.includes('chHuman'), 'после подъёма: ' + s.h); clean(p); await p.done(); });

test('atlas', async () => {
  const p = await page(); await p.goto(B + '/#/atl/q3c'); await ready(p);
  let s = await until(p, s => s.open.includes('chAtl'), 60000); ok(s.open.includes('chAtl'), 'атлас не открылся по адресу');
  await p.waitForFunction(() => /Квазар 3C 273/.test(document.getElementById('atlCard').innerText) && document.querySelectorAll('#atlGrid .at-c').length === 21, null, { timeout: 30000 });
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[1].click());
  s = await until(p, s => s.h === '#/atl/ori', 15000); ok(s.h === '#/atl/ori', 'адрес после выбора туманности: ' + s.h);
  await p.evaluate(() => document.getElementById('atlB').click());
  ok(await p.evaluate(() => document.getElementById('atlB').getAttribute('aria-pressed')) === 'true', 'инфракрасный не включился');
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[2].click()); await p.evaluate(() => document.getElementById('atlB').click()); await sleep(1500);
  await p.evaluate(() => document.getElementById('atlB').click());   // звук пульсара — включить и выключить без ошибок
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[4].click()); await sleep(1500);
  const t0 = await p.evaluate(() => document.getElementById('atlTv').textContent);
  await p.evaluate(() => { const r = document.getElementById('atlR'); r.value = 700; r.dispatchEvent(new Event('input')); });
  await p.waitForFunction(() => /^\+7 /.test(document.getElementById('atlTv').textContent), null, { timeout: 60000 });
  ok(/^\+0 /.test(t0), 'начало симуляции: ' + t0);
  // вторая шестёрка: поймать луч пульсара Паруса, линза под курсором, звук и контраст реликтового излучения
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[8].click()); await sleep(1200);
  await p.evaluate(() => document.getElementById('atlB').click());
  ok(/из 1$/.test(await p.evaluate(() => document.getElementById('atlTv').textContent)), 'счёт «Поймать луч» не обновился');
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[10].click()); await sleep(1200);
  await p.mouse.move(900, 380); await p.mouse.move(820, 420); await sleep(800);
  await p.evaluate(() => document.querySelectorAll('#atlGrid .at-c')[11].click()); await sleep(1200);
  await p.evaluate(() => { document.getElementById('atlB').click(); document.getElementById('atlB2').click(); }); await sleep(1500);
  await p.evaluate(() => document.getElementById('atlB2').click());
  s = await until(p, s => s.h === '#/atl/cmb', 15000); ok(s.h === '#/atl/cmb', 'адрес реликтового излучения: ' + s.h);
  // вторая очередь: музыка резонансов TRAPPIST-1, «чирп» GW150914, вспышка магнетара, небо Омеги Центавра
  for (const i of [14, 18]){ await p.evaluate(i => document.querySelectorAll('#atlGrid .at-c')[i].click(), i); await sleep(1500);
    await p.evaluate(() => { document.getElementById('atlB').click(); document.getElementById('atlB2').click(); }); await sleep(2500); await p.evaluate(() => document.getElementById('atlB2').click()); }
  for (const i of [15, 16, 20]){ await p.evaluate(i => document.querySelectorAll('#atlGrid .at-c')[i].click(), i); await sleep(1200); await p.evaluate(() => document.getElementById('atlB').click()); await sleep(1200); }
  s = await until(p, s => s.h === '#/atl/gold', 15000); ok(s.h === '#/atl/gold', 'адрес золотой пластинки: ' + s.h);
  await p.evaluate(() => document.getElementById('atlClose').click());
  s = await until(p, s => !s.open.includes('chAtl') && !/atl/.test(s.h), 15000); ok(!s.open.includes('chAtl') && !/atl/.test(s.h), 'выход из атласа: ' + JSON.stringify(s));
  clean(p); await p.done();
});

/* ---------- «Масштабы»: размеры (ползунок → Солнце, «вы здесь»), радиопузырь, адреса, выход ---------- */
test('scales', async () => {
  const p = await page(); await p.goto(B + '/#/scl/size'); await ready(p);
  let s = await until(p, s => s.open.includes('chScl'), 60000); ok(s.open.includes('chScl'), '«Размеры» не открылись по адресу');
  await p.waitForFunction(() => /Луна/.test(document.getElementById('sclCard').innerText), null, { timeout: 30000 });
  await p.evaluate(() => { const r = document.getElementById('sclR'); r.value = 400; r.dispatchEvent(new Event('input')); });
  await p.waitForFunction(() => /Солнце/.test(document.querySelector('#sclCard h3').textContent), null, { timeout: 30000 });
  ok(/Земля на этом экране: [\d,]+ пикс/.test(await p.evaluate(() => document.getElementById('sclHint').textContent)), 'нет подписи «вы здесь»');
  await p.evaluate(() => document.querySelector('#sclModes [data-m="radio"]').click());
  s = await until(p, s => s.h === '#/scl/radio', 15000); ok(s.h === '#/scl/radio', 'адрес радиопузыря: ' + s.h);
  ok(/Аресибо/.test(await p.evaluate(() => document.getElementById('sclCard').innerText)), 'нет посланий в радиопузыре');
  await p.evaluate(() => document.getElementById('sclClose').click());
  s = await until(p, s => !s.open.includes('chScl') && !/scl/.test(s.h), 15000); ok(!s.open.includes('chScl') && !/scl/.test(s.h), 'выход из «Масштабов»: ' + JSON.stringify(s));
  clean(p); await p.done();
});

/* ---------- «Опыты · тело как вселенная»: вход со слоя «Физическое тело», разбор тела, дыхание, возраст, адрес ---------- */
test('lab', async () => {
  const p = await page(); await p.goto(B + '/#/j/human/5'); await ready(p);
  let s = await until(p, s => s.open.includes('chHuman'), 60000);
  await p.waitForFunction(() => document.querySelector('#chHuman.open button[data-lab="body"]'), null, { timeout: 30000 }).catch(() => {});
  ok(await p.evaluate(() => !!document.querySelector('#chHuman.open button[data-lab="body"]')), 'на слое «Физическое тело» нет кнопки опыта');
  await p.evaluate(() => document.querySelector('#chHuman.open button[data-lab="body"]').click());
  s = await until(p, s => s.open.includes('chLab') && s.h === '#/lab/body', 30000); ok(s.h === '#/lab/body', 'опыт не открылся: ' + JSON.stringify(s));
  await p.evaluate(() => { const r = document.getElementById('labR'); r.value = 1000; r.dispatchEvent(new Event('input')); document.getElementById('labB').click(); });
  ok(await p.waitForFunction(() => /Большой взрыв/.test(document.getElementById('labHint').textContent), null, { timeout: 15000 }).then(() => true, () => false), 'нет легенды происхождения атомов');
  await p.evaluate(() => document.querySelectorAll('#labList .at-c')[1].click());
  ok(await p.waitForFunction(() => /вдохов в минуту/.test(document.getElementById('labHint').textContent), null, { timeout: 15000 }).then(() => true, () => false), 'нет подсказки дыхания');
  await p.evaluate(() => document.querySelectorAll('#labList .at-c')[4].click()); await sleep(800);
  await p.evaluate(() => { document.getElementById('labBD').value = '1990-07-15'; document.getElementById('labBGo').click(); });
  ok(await p.waitForFunction(() => /Оборотов вокруг Солнца/.test(document.getElementById('labOut').textContent), null, { timeout: 15000 }).then(() => true, () => false), 'счётчики возраста не появились: ' + await p.evaluate(() => [location.hash, document.getElementById('labBD') && document.getElementById('labBD').value, document.getElementById('labBMsg') && document.getElementById('labBMsg').textContent, document.getElementById('labOut').innerText.slice(0, 60)].join(' | ')));
  s = await until(p, s => s.h === '#/lab/age', 15000); ok(s.h === '#/lab/age', 'адрес возраста: ' + s.h);
  ok(!/1990/.test(await p.evaluate(() => location.href)), 'дата рождения попала в адрес');
  await p.evaluate(() => document.getElementById('labClose').click());
  s = await until(p, s => !s.open.includes('chLab'), 15000); ok(!s.open.includes('chLab'), 'опыты не закрылись');
  clean(p); await p.done();
});

/* ---------- сбой видеокарты: сообщение и перезапуск ---------- */
test('context-loss', async () => {
  const p = await page(); await p.goto(B + '/'); await ready(p);
  let nav = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) nav++; });
  const r = await p.evaluate(async () => { const c = document.getElementById('gl'), gl = c.getContext('webgl2') || c.getContext('webgl'), x = gl.getExtension('WEBGL_lose_context');
    x.loseContext(); await new Promise(r => setTimeout(r, 800)); const v = getComputedStyle(document.getElementById('nogl')).display; x.restoreContext(); return v; });
  for (let i = 0; i < 24 && !nav; i++) await sleep(500);   // перезапуск — после события webglcontextrestored, на программной графике до нескольких секунд
  ok(r === 'grid', 'сообщение не показано'); ok(nav >= 1, 'страница не перезапустилась');
  await p.done();
});

/* ---------- телефон: без горизонтальной прокрутки ---------- */
test('mobile', async () => {
  for (const [dev, url] of [['iPhone 13', '/'], ['iPhone SE', '/en/']]){
    const p = await page({ device: dev }); await p.goto(B + url + '#/j/earth/5'); await ready(p); await sleep(2500);
    let w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(w[0] <= w[1], dev + ': ширина ' + w);
    await p.evaluate(() => document.getElementById('menuBtn').click()); await sleep(1200);
    w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(w[0] <= w[1], dev + ' меню: ширина ' + w);
    clean(p); await p.done();
  }
});

/* ---------- касание (v196): след, поворот рукой, лампа, поток между станциями ---------- */
const tap = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('нет ' + s); e.click(); }, s);
/* ---------- Космический календарь — прибор (v218) ---------- */
test('calendar', async () => {
  const p = await page(); await p.goto(B + '/#/cal/13800000000', { waitUntil: 'load', timeout: 120000 }); await ready(p); await p.waitForFunction(() => document.getElementById('chTime').classList.contains('open'), null, { timeout: 60000 }); await sleep(9000);
  const S = () => p.evaluate(() => ({ day: document.getElementById('tmDay').textContent + document.getElementById('tmClock').textContent, ring: document.getElementById('tmRing').textContent, nm: (document.querySelector('#tmCard h3') || {}).textContent, c3: document.getElementById('chTime').classList.contains('c3'), on: document.documentElement.classList.contains('cal-on') }));
  let a = await S(); ok(a.c3 && a.on, 'прибор не включился'); ok(/Большой взрыв/.test(a.nm), 'первое событие: ' + a.nm);
  // яркость прибора: в центре правой части кадра не чернота
  const px = await p.screenshot({ clip: { x: 640, y: 250, width: 300, height: 300 } }); ok(px.length > 60000, 'кадр прибора пустой (' + px.length + ')');
  await p.mouse.move(786, 416); await p.mouse.wheel(0, 700); await sleep(3500); let b = await S(); ok(b.day !== a.day, 'колесо не двигает стрелку');
  // стрелку крутим рукой по лимбу: круг кольца — вокруг (786, 416)
  const R = 270; await p.mouse.move(786 + R, 416); await p.mouse.down(); for (let i = 1; i <= 8; i++){ const t = i/8*.7; await p.mouse.move(786 + R*Math.cos(t), 416 + R*.89*Math.sin(t)); await sleep(60); } await p.mouse.up(); await sleep(2500); const c = await S(); ok(c.day !== b.day, 'стрелка не крутится рукой');
  await p.evaluate(() => document.querySelector('[data-nv="1"]').click()); await sleep(2500); ok((await S()).nm !== c.nm, 'листание событий'); await tap(p, '#tmCycBtn'); await sleep(1500); ok(await p.evaluate(() => !document.getElementById('tmCyc').hidden), 'циклы не открылись');
  await p.fill('#tmAge', '40'); await tap(p, '#tmAgeGo'); await sleep(4000); ok(/[78] /.test((await S()).ring), '«Ваш возраст» не довёл до последних колец');
  await tap(p, '#btnBare'); await sleep(1500); await p.keyboard.press('Escape'); await sleep(800);
  await tap(p, '#timeClose'); await sleep(2500); const z = await S(); ok(!z.on, 'после закрытия интерфейс кольца скрыт'); clean(p); await p.done();
});

/* ---------- v219: единая верхняя строка, карточка на телефоне, размер текста, подсказки, «Продолжить» ---------- */
test('shell', async () => {
  const p = await page(); await p.goto(B + '/#/tree/dino'); await ready(p); await until(p, s => s.open.includes('chTree'), 60000); await sleep(5000);
  const R = q => p.evaluate(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(), c = getComputedStyle(e); return { l: r.left, t: r.top, w: r.width, h: r.height, v: c.visibility !== 'hidden' && +c.opacity > .5 && c.display !== 'none' }; }, q);
  const pos0 = await R('#treeClose'), acts0 = await R('#acts'); ok(pos0.l < 60 && pos0.v && acts0.v, 'строка главы: ' + JSON.stringify([pos0, acts0]));
  for (const [h, id, q] of [['#/bio', 'chBio', '#bioClose'], ['#/j/earth/2', 'chHuman', '#hBack'], ['#/ref/guide', 'chRef', '#refClose']]){ await p.evaluate(h => { location.hash = h; }, h); await until(p, s => s.open.includes(id), 30000); await sleep(2500); const a = await R(q), b = await R('#acts'); ok(Math.abs(a.t - pos0.t) < 2 && Math.abs(a.l - pos0.l) < 16 && a.v && b.v && Math.abs(b.t - acts0.t) < 2, h + ': выход и строка не на своём месте ' + JSON.stringify([a, b])); }
  // поиск и размер текста работают прямо из главы
  await p.click('#btnSearch'); await sleep(500); ok(await p.evaluate(() => document.getElementById('srch').classList.contains('open')), 'поиск из главы'); await p.keyboard.press('Escape'); await sleep(400);
  const fs0 = (await R('.ref-body p')).h; await p.click('#btnText'); await p.click('#btnText'); await sleep(400); ok((await R('.ref-body p')).h > fs0*1.2, 'текст не стал крупнее'); ok(await p.evaluate(() => localStorage.getItem('cosmo-text')) === '2', 'размер не запомнился');
  // «?» показывает жесты; «Продолжить» помнит место
  await p.evaluate(() => { location.hash = '#/tree/dino'; }); await until(p, s => s.open.includes('chTree'), 30000); await sleep(3500); if (!await p.evaluate(() => document.getElementById('guide').classList.contains('on'))) await p.click('#btnHelp'); await sleep(900); ok((await p.evaluate(() => document.getElementById('guide').textContent)).includes('древо') && (await R('#guide')).v, 'подсказка жестов');
  await p.goto('about:blank'); await p.goto(B + '/'); await ready(p); await sleep(7500); const nm = await p.evaluate(() => document.getElementById('again').hidden ? '' : document.getElementById('againNm').textContent); ok(/Древо жизни · Динозавры/.test(nm), '«Продолжить»: ' + nm);
  await p.evaluate(() => document.getElementById('again').click()); const s = await until(p, s => s.h === '#/tree/dino', 40000); ok(s.h === '#/tree/dino', '«Продолжить» не вернуло: ' + s.h); clean(p); await p.done();
  // телефон: карточка в трёх положениях, пульт не закрывает предмет
  const m = await page({ device: 'iPhone 13' }); await m.goto(B + '/#/lab/body'); await ready(m); await until(m, s => s.open.includes('chLab'), 60000); await sleep(4000);
  const G = () => m.evaluate(() => { const r = q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.top, b.bottom]; }; return { sheet: r('#chLab .time-in'), toy: r('#labToy'), H: innerHeight, W: document.documentElement.scrollWidth - innerWidth }; });
  let g = await G(); ok(g.W <= 0 && g.toy[1] <= g.sheet[0] && g.toy[0] > g.H*.2, 'пульт опыта: ' + JSON.stringify(g));
  const pull = async (y0, y1) => { await m.mouse.move(190, y0); await m.mouse.down(); await m.mouse.move(190, (y0 + y1)/2); await m.mouse.move(190, y1); await m.mouse.up(); };   // взмах в два шага, как настоящая рука
  await pull(g.sheet[0] + 8, g.H - 40); await sleep(2500); g = await G(); ok(g.H - g.sheet[0] < 130, 'карточка не сложилась: ' + JSON.stringify(g)); ok(await m.evaluate(() => document.querySelector('#chLab .sh-h b').textContent) === 'Из чего вы сделаны', 'имя в полоске');
  await m.evaluate(() => document.querySelector('#chLab .sh-h').click()); await sleep(2500); await m.evaluate(() => document.querySelector('#chLab .sh-h').click()); await sleep(2500); g = await G(); ok(g.sheet[0] < 80, 'карточка не раскрылась: ' + JSON.stringify(g)); clean(m); await m.done();
});

/* ---------- v220: «Компас пути» и «Моя астролябия» — приборы ---------- */
test('instruments', async () => {
  const p = await page(); await p.goto(B + '/#/compass'); await ready(p); await p.waitForFunction(() => document.getElementById('chCompass').classList.contains('open'), null, { timeout: 60000 }); await sleep(9000);
  const E = f => p.evaluate(f), H2 = () => E(() => document.querySelector('.cp-body h2').textContent), shot = async () => (await p.screenshot({ clip: { x: 650, y: 200, width: 400, height: 420 } })).length;
  ok(await E(() => document.getElementById('chCompass').classList.contains('c3')), 'компас без прибора'); ok(await shot() > 90000, 'прибор не нарисован');
  await tap(p, '#cpStart'); await sleep(4000); let lab = await E(() => [...document.querySelectorAll('.cp-labs button')].map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left + r.width/2, r.top + r.height/2, r.left, r.right]; })); ok(lab.length === 5 && lab.every(l => l[3] > 0 && l[4] < 1200), 'подписи у лимба: ' + JSON.stringify(lab));
  // в покое видеокарта отдыхает: ни одного вызова рисования
  const calls = () => p.evaluate(async () => { const gl = document.getElementById('gl').getContext('webgl2'), o = gl.drawElements; let n = 0; gl.drawElements = function(){ n++; return o.apply(this, arguments); }; await new Promise(r => setTimeout(r, 1500)); gl.drawElements = o; return n; });
  const rest = async w => { let n = 1; for (let i = 0; i < 14 && n; i++){ await sleep(2500); n = await calls(); } ok(!n, w + ': прибор рисуется в покое (' + n + ')'); };
  await rest('компас');
  const q1 = await H2(); await p.mouse.click(lab[2][1], lab[2][2]); await sleep(3500); ok(await H2() !== q1, 'ответ на приборе не сработал');
  // меню поверх компаса: Esc закрывает меню, а не компас
  await tap(p, '#menuBtn'); await sleep(3500); await p.keyboard.press('Escape'); await sleep(3000); ok(await E(() => document.getElementById('chCompass').classList.contains('open') && !document.getElementById('menu').classList.contains('open')), 'Esc в меню закрыл компас');
  for (let i = 0; i < 5; i++){ await tap(p, '.cp-ans button'); await sleep(2200); } await sleep(4000); ok(await E(() => document.querySelectorAll('.cp-steps li').length > 0 && document.querySelectorAll('.cp-labs button i').length > 0), 'маршрут не показан на приборе');
  // своя астролябия: камень станции отзывается, строка списка — тоже
  await p.evaluate(() => { location.hash = '#/s/2'; }); await until(p, s => s.h === '#/s/2', 40000); await sleep(2000); await p.evaluate(() => { location.hash = '#/mine'; }); await p.waitForFunction(() => document.getElementById('chMine').classList.contains('open'), null, { timeout: 30000 }); await sleep(14000);
  let tp = ''; for (let y = 90; y < 330 && !/Абсолют/.test(tp); y += 7){ await p.mouse.move(880, y); await sleep(120); tp = await E(() => { const t = document.getElementById('mnTip'); return t.classList.contains('on') ? t.textContent : ''; }); } ok(/Абсолют/.test(tp), 'камень Абсолюта не отозвался: ' + tp);
  await rest('астролябия');
  ok(await E(() => document.querySelectorAll('.mn-stats [data-r]').length) === 11, 'строк счётчиков не 11'); await tap(p, '#mnClose'); await sleep(2500); ok(!await E(() => document.documentElement.classList.contains('cal-on')), 'интерфейс кольца скрыт после закрытия'); clean(p); await p.done();
});

/* ---------- v222: «Созерцание»: сайт ведёт сам, касание останавливает, глава под ним не закрывается ---------- */
test('calm', async () => {
  const p = await page(); await p.goto(B + '/#/calm'); await ready(p); await p.waitForFunction(() => document.getElementById('chCalm').classList.contains('open'), null, { timeout: 60000 }); await sleep(2500);
  const E = f => p.evaluate(f), cur = () => E(() => [...document.querySelectorAll('#calmDots i')].findIndex(x => x.className === 'c')), clear = () => p.waitForFunction(() => document.getElementById('calmVeil').style.opacity === '0', null, { timeout: 90000 });
  const cd = await E(() => [...document.querySelectorAll('.cm-card')].map(b => [b.dataset.r, b.querySelector('img').naturalWidth > 100, /^≈ \d+ мин$/.test(b.lastChild.textContent)])); ok(cd.length === 10 && cd.every(c => c[2]), 'карточки прогулок: ' + JSON.stringify(cd)); ok(cd.slice(0, 3).every(c => c[1]), 'картинки прогулок не загрузились');
  await tap(p, '#calmOpt [data-k="snd"]'); ok(await p.getAttribute('#calmOpt [data-k="snd"]', 'aria-pressed') === 'false', 'настройка музыки не переключилась');
  // кольцо: первая станция, стрелка — к следующей; истории браузера прогулка не засоряет
  const h0 = await E(() => history.length); await tap(p, '.cm-card[data-r="ring"]'); await p.waitForFunction(() => document.body.classList.contains('calm-on') && document.body.classList.contains('bare'), null, { timeout: 15000 });
  let s = await until(p, s => s.h === '#/s/0', 60000); ok(s.h === '#/s/0', 'первая станция: ' + s.h); await clear(); ok(!(await E(() => document.getElementById('chCalm').classList.contains('open'))), 'выбор прогулок остался открыт');
  await sleep(3000); await p.keyboard.press('ArrowRight'); ok(await cur() === 1, 'стрелка не перевела к следующей сцене'); s = await until(p, s => s.h === '#/s/1', 60000); ok(s.h === '#/s/1', 'вторая станция: ' + s.h); await clear(); ok(await E(() => history.length) <= h0 + 1, 'прогулка пишет историю браузера');
  // касание останавливает и до сцены не доходит
  await p.mouse.click(700, 330); await sleep(2500); const a = await E(() => ({ c: document.body.className, box: document.getElementById('calm').hidden, pill: !document.getElementById('calmPill').hidden, st: getComputedStyle(document.getElementById('st')).visibility }));
  ok(!/calm-on|bare\b/.test(a.c) && a.box && a.pill && a.st === 'visible', 'остановка касанием: ' + JSON.stringify(a)); s = await st(p); ok(s.h === '#/s/1' && !s.open.length, 'касание нажало на сцену: ' + JSON.stringify(s));
  // «Продолжить», затем глава со своим холстом: Esc останавливает прогулку, а атлас остаётся
  await tap(p, '#calmPill'); await p.waitForFunction(() => document.body.classList.contains('calm-on'), null, { timeout: 15000 }); await p.keyboard.press('Escape'); await sleep(1500); ok(!(await E(() => document.body.classList.contains('calm-on'))), 'Esc не остановил прогулку');
  await p.evaluate(() => { location.hash = '#/calm'; }); await p.waitForFunction(() => document.getElementById('chCalm').classList.contains('open'), null, { timeout: 30000 }); await sleep(1500); await tap(p, '.cm-card[data-r="deep"]'); s = await until(p, s => s.open.includes('chAtl'), 60000); ok(s.open.includes('chAtl'), 'атлас в прогулке не открылся'); await clear();
  await p.keyboard.press('Escape'); await sleep(2500); s = await st(p); ok(s.open.includes('chAtl') && s.h === '#/atl/ori' && !(await E(() => document.body.classList.contains('calm-on'))), 'Esc закрыл главу под прогулкой: ' + JSON.stringify(s));
  clean(p); await p.done();
});

/* ---------- Биосфера: стена, сцена, детектив, каменные опыты (v214–v217) ---------- */
const bioAt = async (p, h) => { await p.goto(B + '/#/bio' + h, { waitUntil: 'load', timeout: 120000 }); await ready(p); await p.waitForFunction(() => document.getElementById('chBio').classList.contains('open'), null, { timeout: 60000 }); await sleep(2500); };
test('bio-bag', async () => {
  const p = await page(); await bioAt(p, '?e=cretaceous'); await p.waitForFunction(() => { const e = document.querySelector('.bio-bag'); return e && !e.hidden; }, null, { timeout: 60000 });
  for (const [k, re] of [['uv', /мел/i], ['loupe', /кокколит/i], ['acid', /10 %/], ['age', /полураспад/i]]){ await tap(p, `[data-bag="${k}"]`); await sleep(900); const t = await p.evaluate(() => document.getElementById('bagCap').textContent); ok(re.test(t), k + ': подпись «' + t.slice(0, 60) + '»'); ok(await p.evaluate(k => document.querySelector(`[data-bag="${k}"]`).getAttribute('aria-pressed') === 'true', k), k + ' не выбран'); }
  clean(p); await p.done();
});
test('bio-scene', async () => {
  const p = await page(); await bioAt(p, '?e=cretaceous'); await tap(p, '#bioLife');
  await p.waitForFunction(() => { const e = document.querySelector('.bio-inst'); return e && !e.hidden && e.querySelector('[data-web]'); }, null, { timeout: 120000 });
  await p.focus('#biDial'); await p.keyboard.press('End'); await sleep(1500); ok(await p.evaluate(() => document.getElementById('biDial').getAttribute('aria-valuetext')) === 'полночь', 'круг суток не дошёл до полуночи');
  await tap(p, '[data-wx]'); await sleep(1500); await p.keyboard.press('Home');
  await tap(p, '[data-web]'); await sleep(1500); ok(/ест|пищ/i.test(await p.evaluate(() => document.getElementById('biCap').textContent)), 'пищевая сеть без подписи');
  await tap(p, '[data-man]'); await sleep(1200); ok(await p.evaluate(() => document.querySelector('[data-web]').getAttribute('aria-pressed') === 'false' && document.querySelector('[data-man]').getAttribute('aria-pressed') === 'true'), 'человек и сеть включены вместе');
  await tap(p, '[data-air]'); await sleep(600); ok(await p.evaluate(() => document.querySelectorAll('#biCap .ba-r').length) === 3, 'нет трёх шкал воздуха');
  await tap(p, '[data-ext]'); await sleep(2500); ok(await p.evaluate(() => !document.querySelector('.bio-ext').hidden && document.getElementById('bxH').textContent.length > 3), 'вымирание не началось');
  await p.keyboard.press('Escape'); await sleep(800); ok(await p.evaluate(() => document.querySelector('.bio-ext').hidden && document.getElementById('chBio').classList.contains('open')), 'Escape не закрыл вымирание'); clean(p); await p.done();
});
test('bio-detective', async () => {
  const p = await page(); await bioAt(p, '?e=cretaceous'); await tap(p, '#bioDetB'); await sleep(1500);
  ok(await p.evaluate(() => !document.querySelector('.bio-det').hidden && document.querySelectorAll('[data-o]').length === 4), 'нет дела с четырьмя ответами');
  for (const c of ['fos', 'uv', 'th', 'ac', 'age']){ await tap(p, `[data-c="${c}"]`); await sleep(500); } ok(await p.evaluate(() => document.querySelectorAll('.bd-cl li').length) === 5, 'улик не пять'); ok(!/e=/.test(await p.evaluate(() => location.hash)), 'адрес выдаёт ответ');
  for (let i = 0; i < 4 && !(await p.evaluate(() => !!document.getElementById('bdN'))); i++){ await tap(p, '[data-o]:not([disabled])'); await sleep(500); }
  ok(await p.evaluate(() => !!document.getElementById('bdN') && document.querySelectorAll('.bd-st b.on').length >= 1), 'дело не раскрыто'); await sleep(2000); await tap(p, '#bdN'); await sleep(1500);
  ok(/2 из 6/.test(await p.evaluate(() => document.querySelector('.bio-det .eyebrow').textContent)), 'нет второго дела'); await p.keyboard.press('Escape'); await sleep(600);
  ok(await p.evaluate(() => document.querySelector('.bio-det').hidden && document.getElementById('chBio').classList.contains('open')), 'Escape не закрыл дело'); clean(p); await p.done();
});
test('bio-stone', async () => {
  const p = await page(); await bioAt(p, '?e=jurassic'); await tap(p, '#bioBasB'); await sleep(1500);
  const N = await p.evaluate(() => document.querySelectorAll('.bio-jr-ph').length); ok(N === 8, 'тем в журнале ' + N);
  for (const [i, L] of [[5, ['[data-mv="open"]', '[data-mv="anox"]', '[data-mb="again"]']], [6, ['[data-mv="C"]', '[data-mv="K"]', '[data-mb="run"]']], [7, ['lay', 'fold', 'cut', 'lay', 'dike', 'fault', 'reset'].map(k => `[data-mb="${k}"]`)]]){ await tap(p, `[data-mi="${i}"]`); await sleep(900); for (const s of L){ await tap(p, s); await sleep(500); } await tap(p, '#bioMList'); await sleep(700); }
  clean(p); await p.done();
});

test('touch', async () => {
  const p = await page(); await p.goto(B + '/#/s/3'); await ready(p); await until(p, s => s.h === '#/s/3'); await sleep(5000);
  for (let i = 0; i < 12; i++) await p.mouse.move(560 + i*18, 330 + Math.sin(i)*40);
  await p.mouse.move(700, 330); await p.mouse.down(); for (let i = 1; i <= 12; i++) await p.mouse.move(700 + i*14, 330 + i*3);
  ok(await p.evaluate(() => document.body.classList.contains('grab')), 'объект не берётся рукой'); await p.mouse.up(); await sleep(1500);
  let s = await st(p); ok(!s.open.length && s.h === '#/s/3', 'после поворота открылась станция: ' + JSON.stringify(s)); ok(await p.evaluate(() => localStorage.getItem('cosmo-grab') === '1'), 'поворот не запомнен');
  ok(!(await p.evaluate(() => document.body.classList.contains('grab'))), 'объект не отпущен');
  await p.mouse.wheel(0, 500); await sleep(2500);                                             // поток материи к следующей станции
  for (const h of ['#/j/moon/0', '#/j/bh/0', '#/j/human/7']){ await p.evaluate(h => { location.hash = h; }, h); await until(p, s => s.h === h); await sleep(5000);
    await p.mouse.move(800, 380); await sleep(1200); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(800 + i*12, 380 - i*8); await p.mouse.up(); await sleep(1500); s = await st(p); ok(s.h === h && s.open.includes('chHuman'), 'поворот увёл со слоя ' + h + ': ' + s.h); }
  clean(p); await p.done();
  // палец: вбок — поворот, вверх — листание слоёв
  const q = await page({ device: 'Pixel 7' }); await q.goto(B + '/#/j/earth/2'); await ready(q); await until(q, s => s.open.includes('chHuman')); await sleep(5000);
  const c = await q.context().newCDPSession(q), T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await T('touchStart', 120, 200); for (let i = 1; i <= 10; i++) await T('touchMove', 120 + i*16, 200 + i); const g = await q.evaluate(() => document.body.classList.contains('grab')); await T('touchEnd');
  ok(g, 'палец вбок не поворачивает'); await sleep(1500); s = await st(q); ok(s.h === '#/j/earth/2', 'поворот пальцем сменил слой: ' + s.h);
  await T('touchStart', 200, 260); for (let i = 1; i <= 12; i++) await T('touchMove', 200, 260 - i*18); await T('touchEnd');
  s = await until(q, s => s.h !== '#/j/earth/2', 15000); ok(s.h !== '#/j/earth/2', 'палец вверх не листает слои'); clean(q); await q.done();
});

/* ---------- запуск ---------- */
(async () => {
  ok(fs.existsSync(path.join(DIST, 'index.html')), 'нет сборки: ' + DIST);
  const srv = spawn('python3', [path.join(__dirname, 'server.py'), DIST, String(PORT)], { stdio: 'ignore' });
  const up = () => new Promise(r => http.get(B + '/robots.txt', res => { res.resume(); r(res.statusCode === 200); }).on('error', () => r(false)));
  for (let i = 0; i < 40 && !(await up()); i++) await sleep(250);
  browser = await chromium.launch({ args: ARGS });
  const want = process.argv.slice(2), run = T.filter(t => !want.length || want.some(w => t.name.startsWith(w)));
  let fail = 0; const t0 = Date.now();
  for (const t of run){
    const s = Date.now();
    try { const note = await Promise.race([t.fn(), sleep(240000).then(() => { throw new Error('тайм-аут 240 с'); })]);
      console.log(`PASS  ${t.name}  (${((Date.now() - s)/1000).toFixed(0)} с)${note ? '  ' + note : ''}`); }
    catch(e){ fail++; console.log(`FAIL  ${t.name}  — ${e.message}`); }
    // упавший тест не закрывает свою страницу — закрываем всё, иначе она рисует дальше и тормозит остальные
    for (const c of browser.contexts()) await c.close().catch(() => {});
  }
  await browser.close(); srv.kill();
  console.log(`\n${run.length - fail} из ${run.length} прошли, ${((Date.now() - t0)/1000).toFixed(0)} с`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
