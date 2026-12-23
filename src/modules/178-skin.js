/* ---------- v212: SKIN — готовые цельные сетки ветвящихся форм ----------
   Считаются заранее (tools/skin): раскладка ветвей → поле расстояний с плавным слиянием на развилках → одна замкнутая
   оболочка без стыков. Хранятся в пикселях картинки без потерь: сервер отдаёт её как обычное изображение.
   Вершина: положение, нормаль; A и B — угол вокруг оси у ствола и у боковой ветви (узор одной переходит в узор другой по весу w);
   l — путь от корня, s — путь в толщинах, цвет — по номеру узла. */
const SKIN = (() => {
  async function bytes(url){ const im = new Image(); im.decoding = "async"; im.src = url; await im.decode(); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d", { willReadFrequently:true, colorSpace:"srgb" }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, n = c.width*c.height, o = new Uint8Array(n*3); for (let i = 0, j = 0; i < n; i++, j += 3){ o[j] = d[i*4]; o[j + 1] = d[i*4 + 1]; o[j + 2] = d[i*4 + 2]; } c.width = c.height = 0; return o; }
  // calm — можно не спешить: файл берём после загрузки страницы, в простое, или сразу, как открыто погружение
  const settled = calm => new Promise(r => { const t0 = performance.now(), go = () => { const l = $("loader"); if (!l.classList.contains("done")) return setTimeout(go, 250); if (!calm || document.querySelector("#chHuman.open") || performance.now() - t0 > 9000) return r(); setTimeout(go, 250); }; go(); });
  async function load(url, calm){
    await settled(calm); const b = await bytes(url), jl = b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24, M = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + jl))), n = M.nv; let p = 4 + jl;
    const r16 = f => { let v = 0; for (let i = 0; i < n; i++){ const z = b[p + i] << 8 | b[p + n + i]; v = v + ((z >> 1) ^ -(z & 1)) & 65535; f(i, v); } p += n*2; }, r8 = f => { let v = 0; for (let i = 0; i < n; i++){ v = v + b[p + i] & 255; f(i, v); } p += n; }, s8 = v => v > 127 ? v - 256 : v;
    const pos = new Float32Array(n*3), nor = new Int8Array(n*4), an = new Int8Array(n*4), a = new Float32Array(n*4), q = new Uint8Array(n*4), id = new Uint8Array(n*4), lb = new Uint8Array(n*4), ox = new Float32Array(n);
    for (let c = 0; c < 3; c++) r16((i, v) => { pos[i*3 + c] = M.lo[c] + v/65535*M.sc; });
    r8((i, v) => { ox[i] = s8(v)/127; }); r8((i, v) => { let x = ox[i], y = s8(v)/127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0){ const t = x; x = (1 - Math.abs(y))*(t >= 0 ? 1 : -1); y = (1 - Math.abs(t))*(y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); nor[i*4] = x/l*127; nor[i*4 + 1] = y/l*127; nor[i*4 + 2] = z/l*127; });
    for (let c = 0; c < 4; c++) r8((i, v) => { an[i*4 + c] = s8(v); });
    r8((i, v) => { a[i*4 + 3] = v/255; }); r16((i, v) => { a[i*4] = M.l0 + v/65535*M.lm; }); r16((i, v) => { a[i*4 + 1] = v/65535*M.sm; }); r16((i, v) => { a[i*4 + 2] = v/65535*M.sm; });
    for (let c = 0; c < 4; c++) r8((i, v) => { q[i*4 + c] = v; });                 // золото, угасание, толщина/0,35, затенение
    for (let c = 0; c < 3; c++) r8((i, v) => { id[i*4 + c] = v; }); for (let c = 0; c < 2; c++) r8((i, v) => { lb[i*4 + c] = v; });   // узлы 1 и 2, доля второго; ствол, боковая ветвь
    const ix = new Uint16Array(M.ni); let hw = 0; for (let i = 0; i < M.ni; i++){ const v = hw - (b[p + i] << 8 | b[p + M.ni + i]); ix[i] = v; if (v === hw) hw++; }
    const g = new THREE.BufferGeometry(), A = (nm, arr, k, nr) => g.setAttribute(nm, new THREE.BufferAttribute(arr, k, nr)); A("position", pos, 3); A("normal", nor, 4, true); A("aN", an, 4, true); A("aL", a, 4); A("aQ", q, 4, true); A("aI", id, 4, false); A("aB", lb, 4, false); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);
    return { geo:g, meta:M };
  }
  // та же сетка для материала SOLID: f(узел, золото, угасание, l, толщина) → [цвет, данные шейдера]
  function solid(geo, f){ const id = geo.attributes.aI.array, q = geo.attributes.aQ.array, a = geo.attributes.aL.array, n = id.length/4, C = new Float32Array(n*3), X = new Float32Array(n*4); for (let i = 0; i < n; i++){ const [c, x] = f(id[i*4], q[i*4]/255, q[i*4 + 1]/255, a[i*4], q[i*4 + 2]/255); C.set(c, i*3); X.set(x, i*4); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", geo.attributes.position); g.setAttribute("normal", geo.attributes.normal); g.setAttribute("aCol", new THREE.BufferAttribute(C, 3)); g.setAttribute("aX", new THREE.BufferAttribute(X, 4)); g.setIndex(geo.index); return g; }
  return { load, solid };
})();
