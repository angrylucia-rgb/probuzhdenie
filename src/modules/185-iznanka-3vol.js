/* ---------- v238: объёмные миры «Изнанки» ----------
   Не рисунок, а место: съёмка на 360° из Blender (tools/nedra/slow.py) с глубиной каждой точки. Браузер ведёт только свет.
   «Медленный свет»: точка видна тогда, когда вспышка дошла до неё и вернулась к глазу: |точка − рука| + |точка| − |рука| = скорость × время.
   Отсюда же световое эхо в дымке (как у вспышек звёзд) — место на луче, где это равенство выполнено, находится формулой, без шагов.
   Отражения в воде считаются по отражённой точке, поэтому загораются вместе со своим кристаллом. */
const VOL = {
  v1: { a: 'slow-a', l: 'slow-l', z: 'slow-z', eye: 1.7, far: 300, band: 93.75 }
};
const VOLFS = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tPa, tPl, tPz; uniform mat3 uI; uniform vec3 uAx, uX, uY, uC, uCx, uCy, uEy; uniform vec2 uFv; uniform float uS, uTa, uK, uYw, uTime, uPxS; uniform vec4 uWv[3], uWg[3], uHd;
const float LF = 5.70378247, BD = 1.63624617, PI = 3.14159265;
float worm(float wu, float K, out float dim){ float be = atan(1. / K), u = min(.99999, be / max(1e-5, atan(1. / max(wu, 1e-5)))), u2 = u * u, d = smoothstep(.7, 3., K) * (.10 * u2 - .36 * log(max(1e-5, 1. - u2 * u2 * u2))); dim = 1. - smoothstep(3., 5.5, d); return d; }
vec2 at(vec3 d){ return vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / BD); }
float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float far(ivec2 i, ivec2 n){ i.x = (i.x + n.x) % n.x; i.y = clamp(i.y, 0, n.y - 1); vec2 c = texelFetch(tPz, i, 0).rg; return exp((c.r * 65280. + c.g * 255.) / 65535. * LF); }
vec3 dirOf(vec2 u){ float a = (u.x - .5) * 2. * PI, e = (.5 - u.y) * BD, c = cos(e); return vec3(sin(a) * c, cos(a) * c, sin(e)); }
// свет всех волн в точке P, видимой с пути длиной T: x — ровное послесвечение, yzw — передний край (синий впереди, янтарный позади)
vec4 lit(vec3 P, float T){ vec4 o = vec4(0.);
  for (int i = 0; i < 3; i++){ float ct = uWv[i].w; if (ct < 0.) continue; vec3 H = uWv[i].xyz; float s = length(P - H), x = ct - (s + T - length(H)), w = .10 + .030 * ct; if (x < -4. * w) continue;
    float f = x / w, tl = x > 0. ? exp(-x / uWg[i].y) * (1. - exp(-f * f * .5)) : 0., g = uWg[i].x; vec3 q = (vec3(f) - vec3(-.35, .30, 1.0)) / 1.05;
    o += vec4(tl * 1.15, exp(-q * q) * vec3(1.25, .92, 1.) * 3. / (1. + pow(s / 9., 1.3)) + exp(-f * f) * .5 / (1. + pow(s / 9., 1.3))) * g; }
  return o; }
void main(){
  vec3 v = normalize(uI * vec3((vUv * 2. - 1.) * uFv, -1.)); float ct = clamp(dot(v, uAx), -1., 1.); vec3 e = v - uAx * ct; float l = length(e); e = l > 1e-6 ? e / l : uX;
  float W = l / (1. + ct) / uS, q = 2. * W / max(1e-4, 1. - W * W) / uTa; if (W >= 1. || q >= 1.){ outColor = vec4(0.); return; }
  float dim, ps = 2. * atan(max(uK, 1.15) * q / max(1e-3, 1. - q * q)) + worm(W * uS, uK, dim);
  vec3 d = uAx * cos(ps) + e * sin(ps); d = vec3(dot(d, uCx), dot(d, uC), dot(d, uCy)); float cy = cos(uYw), sy = sin(uYw); d = normalize(vec3(d.x * cy + d.y * sy, d.y * cy - d.x * sy, d.z));
  float lod = log2(max(1., max(length(dFdx(d)), length(dFdy(d))) * float(textureSize(tPa, 0).x) / 6.2832 * uPxS));
  // голова чуть смещается — ближнее сдвигается сильнее дальнего
  vec3 r = d; for (int i = 0; i < 3; i++){ float T = exp(textureLod(tPz, at(r), 0.).b * LF); r = normalize(uEy + d * T); }
  // вода дышит: отражения чуть плывут
  float below = smoothstep(-.006, -.05, r.z); if (below > 0.){ float dw = 1.7 / max(.02, -r.z); vec2 pw = r.xy * dw; r.z += below * .0045 * (ns(vec3(pw * vec2(1.1, .5), uTime * .35)) - .5) * min(1.6, 14. / dw); r = normalize(r); }
  vec2 u = at(r); vec3 A = textureLod(tPa, u, lod).rgb, L = textureLod(tPl, u, lod).rgb; A *= A; A /= max(1. - A, .004); A *= .25; L *= L; L /= max(1. - L, .004); { float m = dot(L, vec3(.3, .5, .2)); L = max(vec3(0.), mix(vec3(m), L, 1.06)) / (1. + m * .55); }
  // волна — по четырём соседним точкам глубины: край кристалла остаётся гладким
  ivec2 n = textureSize(tPz, 0); vec2 g = u * vec2(n) - .5, fr = fract(g); ivec2 b = ivec2(floor(g)); vec3 o = vec3(0.); float Tm = 0., hv = 0.;
  for (int k = 0; k < 4; k++){ ivec2 i = b + ivec2(k & 1, k >> 1); float wt = ((k & 1) == 1 ? fr.x : 1. - fr.x) * (k > 1 ? fr.y : 1. - fr.y); if (wt < .004) continue; vec3 c = dirOf((vec2(i) + .5) / vec2(n)); float T = far(i, n); Tm += min(T, 200.) * wt; if (T > 292. && c.z > -.004) continue;
    vec3 P = c * T; bool wa = c.z < -.004 && 1.7 + P.z < .05 || T > 292.;
    if (wa){ T = min(T, 1.7 / max(1e-3, -c.z)); P = c * T; o += (L * 1.2 + A * 1.1 + .006) * lit(P, T).yzw * .30 * wt; c.z = -c.z; T = far(ivec2(i.x, n.y - 1 - i.y), n); if (T > 292.) continue; P = c * T; }
    vec4 f = lit(P, T); o += (L * 1.35 + A * 1.2 + .004) * (f.x + f.yzw) * wt; if (uHd.w > 0.){ vec3 h = P - uHd.xyz; hv += wt * uHd.w * exp(-dot(h, h) / max(.6, dot(uHd.xyz, uHd.xyz) * .012)); } }
  // эхо в дымке
  vec3 E = vec3(0.); for (int i = 0; i < 3; i++){ float x = uWv[i].w; if (x < 0.) continue; vec3 H = uWv[i].xyz; float L0 = length(H), c = x + L0, dh = dot(r, H), t = (c * c - L0 * L0) / max(1e-3, 2. * (c - dh)), s = max(0., c - t);
    float ms = ns(r * t * .22 + vec3(0., uTime * .05, 0.)) * .65 + ns(r * t * .6 + vec3(uTime * .07, 0., 3.)) * .35; float I = 1. / (s * (s + t - dh) * .16 + 1.2 + x * .05) * exp(-t * .012) * (.25 + 1.5 * ms * ms) * smoothstep(0., .5, x) * (1. - smoothstep(Tm * .92, Tm * 1.04 + .3, t));
    E += mix(vec3(1., .86, .66), vec3(.42, .62, 1.), smoothstep(0., 14., x)) * I * uWg[i].x; }
  // покой: у горизонта светлая полоса — на ней читаются силуэты; выше ночь гуще
  float up = abs(r.z); vec3 N = A * mix(1.3, .85, smoothstep(.05, .6, up)); N += vec3(.0135, .0310, .0590) * ((1. - exp(-Tm / 30.)) * exp(-up * 1.7) + .30 * smoothstep(.02, .35, -r.z)) * dim;
  vec3 col = N + o * 1.25 + L * hv * .30 + E * .42; outColor = vec4(clamp(col * dim, 0., 8.), 1.); }`;

/* загрузка: файл раскодируется в стороне, в видеопамять уходит полосами — по одной за кадр */
function createPano(gl, key){
  const V = VOL[key], small = matchMedia('(pointer: coarse)').matches || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6144, q = [], BO = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let left = 3, dead = false; const o = { ok: false, bad: false, t: {}, px: null };
  const dims = v => { const c = String.fromCharCode(v.getUint8(12), v.getUint8(13), v.getUint8(14), v.getUint8(15)); if (c === 'VP8X') return [1 + v.getUint8(24) + (v.getUint8(25) << 8) + (v.getUint8(26) << 16), 1 + v.getUint8(27) + (v.getUint8(28) << 8) + (v.getUint8(29) << 16)]; if (c === 'VP8L'){ const b = v.getUint32(21, true); return [1 + (b & 16383), 1 + ((b >> 14) & 16383)]; } return [v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383]; };
  const plain = u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok({ im, w: im.naturalWidth, h: im.naturalHeight }); im.onerror = no; im.src = u; });
  const file = async u => { const r = await fetch(u); if (!r.ok) throw 0; const b = await r.blob(), [w, h] = dims(new DataView(await b.slice(0, 32).arrayBuffer())); return { b, w, h }; };
  const load = (slot, name, data) => { const u = 'maps/' + name + '.webp'; (window.createImageBitmap && window.fetch ? file(u).catch(() => plain(u)) : plain(u)).then(async f => { if (dead) return;
      const t = gl.createTexture(), H = 160, n = Math.ceil(f.h/H); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, data ? 1 : 5, gl.RGBA8, f.w, f.h); const P = [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, data ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR]]; P.forEach(p => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1])); o.t[slot] = t;
      for (let i = 0; i < n; i++){ const y = i*H, h = Math.min(H, f.h - y), src = f.b ? await createImageBitmap(f.b, 0, y, f.w, h, BO) : f.im; if (dead) return; if (data) look(src, f, y, h);
        await new Promise(ok => q.push(() => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, t); if (f.b){ gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, src); src.close(); } else if (!i) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); ok(); })); }
      if (!data) await new Promise(ok => q.push(() => { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); ok(); }));
      if (!--left) o.ok = true; }).catch(() => { o.bad = true; }); };
  // маленькая копия глубины для руки: куда попал взгляд
  let cv = null; const look = (src, f, y, h) => { try { if (!cv){ cv = document.createElement('canvas'); cv.width = 768; cv.height = 200; } const g = cv.getContext('2d', { willReadFrequently: true }), k = cv.height/f.h; g.imageSmoothingEnabled = false; f.b ? g.drawImage(src, 0, Math.round(y*k), cv.width, Math.round((y + h)*k) - Math.round(y*k)) : g.drawImage(src, 0, 0, cv.width, cv.height); if (!f.b || y + h >= f.h) o.px = { d: g.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height }; } catch (e) {} };
  const p = small ? 'p' : ''; load('a', V.a + p); load('l', V.l + p); load('z', V.z + p, true);
  o.pump = () => { const j = q.shift(); if (j) j(); }; o.far = d => { if (!o.px) return 14; const X = o.px, x = Math.floor((.5 + Math.atan2(d[0], d[1])/(2*Math.PI))*X.w + X.w) % X.w, y = clamp1(Math.floor((.5 - Math.asin(clamp1(d[2], -1, 1))/(V.band*Math.PI/180))*X.h), 0, X.h - 1), i = (y*X.w + x)*4; return Math.exp((X.d[i]*256 + X.d[i + 1])/65535*Math.log(V.far)); };
  o.drop = () => { dead = true; q.length = 0; Object.values(o.t).forEach(t => gl.deleteTexture(t)); }; return o; }
