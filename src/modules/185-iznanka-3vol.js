/* ---------- v238: объёмные миры «Изнанки» ----------
   Не рисунок, а место: съёмка на 360° из Blender (tools/nedra/slow.py) с глубиной каждой точки. Браузер ведёт только свет.
   «Медленный свет»: точка видна тогда, когда вспышка дошла до неё и вернулась к глазу: |точка − рука| + |точка| − |рука| = скорость × время.
   Отсюда же световое эхо в дымке (как у вспышек звёзд) — место на луче, где это равенство выполнено, находится формулой, без шагов.
   Отражения в воде считаются по отражённой точке, поэтому загораются вместе со своим кристаллом. */
// t — снимки: [блок текстуры, файл, данные ли это]; первыми — цветные
const VOL = {
  v1: { t: { a: [9, 'slow-a'], l: [10, 'slow-l'], z: [11, 'slow-z', true] }, far: 300, band: 93.75 },
  v2: { t: { a: [9, 'drops-a'] }, far: 300, band: 180 },
  v3: { t: { a: [9, 'storm-a'], l: [10, 'storm-f'], z: [11, 'storm-g'] }, far: 300, band: 180 }
};
// общее начало: луч из глаза → направление внутри мира, с искажением у кротовой норы. x — вправо, y — вперёд, z — вверх
const VOLH = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 outColor;
uniform mat3 uI; uniform vec3 uAx, uX, uY, uC, uCx, uCy, uEy; uniform vec2 uFv; uniform float uS, uTa, uK, uYw, uTime, uPxS;
const float PI = 3.14159265;
float worm(float wu, float K, out float dim){ float be = atan(1. / K), u = min(.99999, be / max(1e-5, atan(1. / max(wu, 1e-5)))), u2 = u * u, d = smoothstep(.7, 3., K) * (.10 * u2 - .36 * log(max(1e-5, 1. - u2 * u2 * u2))); dim = 1. - smoothstep(3., 5.5, d); return d; }
bool ray(out vec3 d, out float dim){ vec3 v = normalize(uI * vec3((vUv * 2. - 1.) * uFv, -1.)); float ct = clamp(dot(v, uAx), -1., 1.); vec3 e = v - uAx * ct; float l = length(e); e = l > 1e-6 ? e / l : uX;
  float W = l / (1. + ct) / uS, q = 2. * W / max(1e-4, 1. - W * W) / uTa; dim = 0.; d = v; if (W >= 1. || q >= 1.) return false;
  float ps = 2. * atan(max(uK, 1.15) * q / max(1e-3, 1. - q * q)) + worm(W * uS, uK, dim); d = uAx * cos(ps) + e * sin(ps); d = vec3(dot(d, uCx), dot(d, uC), dot(d, uCy)); float cy = cos(uYw), sy = sin(uYw); d = normalize(vec3(d.x * cy + d.y * sy, d.y * cy - d.x * sy, d.z)); return true; }
float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const VOLFS = VOLH + `uniform sampler2D tPa, tPl, tPz; uniform vec4 uWv[3], uWg[3], uHd;
const float LF = 5.70378247, BD = 1.63624617;
vec2 at(vec3 d){ return vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / BD); }
float far(ivec2 i, ivec2 n){ i.x = (i.x + n.x) % n.x; i.y = clamp(i.y, 0, n.y - 1); vec2 c = texelFetch(tPz, i, 0).rg; return exp((c.r * 65280. + c.g * 255.) / 65535. * LF); }
vec3 dirOf(vec2 u){ float a = (u.x - .5) * 2. * PI, e = (.5 - u.y) * BD, c = cos(e); return vec3(sin(a) * c, cos(a) * c, sin(e)); }
// свет всех волн в точке P, видимой с пути длиной T: x — ровное послесвечение, yzw — передний край (синий впереди, янтарный позади)
vec4 lit(vec3 P, float T){ vec4 o = vec4(0.);
  for (int i = 0; i < 3; i++){ float ct = uWv[i].w; if (ct < 0.) continue; vec3 H = uWv[i].xyz; float s = length(P - H), x = ct - (s + T - length(H)), w = .10 + .030 * ct; if (x < -4. * w) continue;
    float f = x / w, tl = x > 0. ? exp(-x / uWg[i].y) * (1. - exp(-f * f * .5)) : 0., g = uWg[i].x; vec3 q = (vec3(f) - vec3(-.35, .30, 1.0)) / 1.05;
    o += vec4(tl * 1.15, exp(-q * q) * vec3(1.25, .92, 1.) * 3. / (1. + pow(s / 9., 1.3)) + exp(-f * f) * .5 / (1. + pow(s / 9., 1.3))) * g; }
  return o; }
void main(){
  vec3 d; float dim; if (!ray(d, dim)){ outColor = vec4(0.); return; }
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

/* «Мир капель»: тяготения нет, вода держится только натяжением поверхности. Моря висят в облаках (tools/nedra/drops.py), ближние — живые.
   Капля — поле расстояний: одна или две сферы, слитые мостиком; луч преломляется на входе и на выходе и видит сквозь неё перевёрнутое небо ●.
   Чем толще вода на пути луча, тем она синее (закон Бугера) ●. uDa, uDb — центры и радиусы двух половин, uDk — мостик, сжатие вдоль оси, высота волн, сдвиг фазы */
const VOLFS2 = VOLH + `uniform sampler2D tPa; uniform vec4 uDa[12], uDb[12], uDk[12]; uniform vec3 uSun; uniform int uDn;
vec3 sky(vec3 d, float lod){ vec3 e = textureLod(tPa, vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / PI), lod).rgb; e *= e; e /= max(1. - e, .004); float s = max(0., dot(d, uSun)); e = pow(e, vec3(1.32)) * vec3(.80, .78, .84); return e + vec3(1., .66, .36) * (26. * smoothstep(.99985, .99995, s) + .9 * pow(s, 2600.) + .22 * pow(s, 260.)); }
float sdf(vec3 p, int i){ vec4 A = uDa[i], B = uDb[i], K = uDk[i]; vec3 ax = B.w > 0. ? normalize(B.xyz - A.xyz + 1e-5) : B.xyz, c = B.w > 0. ? mix(A.xyz, B.xyz, B.w * B.w * B.w / (A.w * A.w * A.w + B.w * B.w * B.w)) : A.xyz, q = p - c; float al = dot(q, ax), z = 1. + K.y; q = (q - ax * al) * sqrt(z) + ax * al / z; vec3 w = q + c;
  float d = length(w - A.xyz) - A.w; if (B.w > 0.){ float e = length(w - B.xyz) - B.w, h = max(K.x - abs(d - e), 0.) / max(K.x, 1e-4); d = min(d, e) - h * h * h * K.x / 6.; }
  if (K.z > 0.){ vec3 n = normalize(q); d -= A.w * K.z * (.6 * sin(3.1 * n.x + 1.7 * n.z + K.w) * cos(2.6 * n.y - 1.9 * n.x + K.w * 1.3) + .4 * sin(5.3 * n.z + 3.7 * n.y - K.w * 1.7)); } return d; }
vec3 nrm(vec3 p, int i, float h){ vec2 e = vec2(1., -1.) * h; return normalize(e.xyy * sdf(p + e.xyy, i) + e.yyx * sdf(p + e.yyx, i) + e.yxy * sdf(p + e.yxy, i) + e.xxx * sdf(p + e.xxx, i)); }
// мелкие волны: по ним видно, что это море, а не стеклянный шар
vec3 chop(vec3 p, vec3 n, float R, float t){ vec3 g = vec3(0.), k = vec3(.62, .31, -.72); float f = 2.6 / sqrt(R), a = 1.; for (int j = 0; j < 7; j++){ float w = .75 * sqrt(f * f * f) * .28; g += k * a * cos(dot(p, k) * f + uTime * w + float(j) * 1.7); k = normalize(vec3(k.y * 1.13 - k.z * .41, k.z + k.x * .57, k.x - k.y * .83)); f *= 1.37; a *= .80; }
  g -= n * dot(g, n); return normalize(n - g * .030 * smoothstep(46., 10., t / sqrt(R))); }
void main(){
  vec3 d; float dim; if (!ray(d, dim)){ outColor = vec4(0.); return; }
  float lod = log2(max(1., max(length(dFdx(d)), length(dFdy(d))) * float(textureSize(tPa, 0).x) / 6.2832 * uPxS)), px = max(length(dFdx(d)), length(dFdy(d)));
  vec3 col = sky(d, lod), ro = uEy; float best = 1e9, cov = 0.; int hit = -1;
  for (int i = 0; i < 12; i++){ if (i >= uDn) break; vec4 A = uDa[i], B = uDb[i]; vec3 c = A.xyz; float R = A.w * 1.12 + .02; if (B.w > 0.){ float L = length(B.xyz - A.xyz); R = (L + A.w + B.w) * .5 * 1.12; c = A.xyz + (B.xyz - A.xyz) / max(L, 1e-4) * (R / 1.12 - A.w); } R *= 1. + abs(uDk[i].y) + uDk[i].z;
    vec3 oc = ro - c; float b = dot(oc, d), h = b * b - dot(oc, oc) + R * R; if (h < 0.) continue; h = sqrt(h); float t = max(.01, -b - h), te = -b + h, mn = 1e9; if (te < 0. || t > best) continue; bool ok = false;
    for (int k = 0; k < 40; k++){ float s = sdf(ro + d * t, i); mn = min(mn, s / t); if (s < min(.0006 * t, .002 * A.w)){ ok = true; break; } t += s * .92; if (t > te) break; }
    float cv = ok ? 1. : smoothstep(px * 1.1, 0., mn) * .0; if (ok && t < best){ best = t; hit = i; cov = cv; } }
  if (hit >= 0){ vec4 A = uDa[hit], B = uDb[hit]; float R = max(A.w, B.w); vec3 p = ro + d * best, n0 = nrm(p, hit, .004 * best * .1 + .002 * R), n = chop(p, n0, R, best); float c = max(0., -dot(d, n)), F = .02 + .98 * pow(1. - c, 5.);
    vec3 rf = sky(reflect(d, n), lod + 1.), r = refract(d, n, 1. / 1.333), q = p - n0 * .006 * R; float s = 0.; for (int k = 0; k < 26; k++){ float e = -sdf(q + r * s, hit); if (e < .001 * R && k > 0) break; s += max(e, .004 * R); }
    q += r * s; vec3 m = -nrm(q, hit, .004 * R), o = refract(r, m, 1.333); float tir = dot(o, o) < .01 ? 1. : 0.; if (tir > .5){ vec3 r2 = reflect(r, m); o = r2; s *= 1.7; } float c2 = max(0., -dot(r, m)), F2 = tir > .5 ? 0. : .02 + .98 * pow(1. - min(1., c2 * 1.05), 5.);
    float len = s / 3.2; vec3 T = exp(-len * vec3(1.35, .60, .235)); vec3 thr = sky(o, lod + 1.2) * (1. - F2) + sky(reflect(r, m), lod + 3.) * F2;
    // рассеянный в воде свет: со стороны солнца бирюза, в глубине синева
    float sun = .5 + .5 * dot(n0, uSun), back = pow(max(0., dot(d, uSun)), 3.); vec3 sc = (vec3(.002, .030, .088) * (.25 + 1.1 * sun) + vec3(.006, .085, .165) * back * .7) * (1. - T);
    vec3 w = thr * T + sc; w = mix(w, rf, F); float fg = 1. - exp(-best / 210.); col = mix(w, col, fg); }
  { float m = dot(col, vec3(.3, .5, .2)); col = max(vec3(0.), mix(vec3(m), col, 1.18)) * .82 / (1. + clamp(m - .55, 0., 2.2) * .55); } outColor = vec4(clamp(col * dim, 0., 6.), 1.); }`;

/* «Сердце бури»: гроза на Юпитере около 50° северной широты. Облака посчитаны по лучам света (tools/nedra/jupray.py): свет низкого солнца, рассеяние в водороде и гелии, тени башен.
   Здесь живут только движение и молнии: у каждой из восьми бурь свой снимок света изнутри, uFl — его сила. storm-f: R — бури 0 и 4, G — 2 и 5, B — 3 и 1 (они по разные стороны неба, их делит азимут); storm-g: R — 6, G — 7, B — даль.
   uEl — вспышка в верхней атмосфере, ~260 км над облаками: x, y — над какой бурей, z — радиус кольца в км, w — сила */
const VOLFS3 = VOLH + `uniform sampler2D tPa, tPl, tPz; uniform float uFl[8]; uniform vec4 uEl; uniform vec2 uSt[8];
vec2 at(vec3 d){ return vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / PI); }
vec3 lin(vec3 e){ e *= e; return e / max(1. - e, .004); }
vec3 agx(vec3 x){ x = mat3(.842479, .0784336, .0792237, .0423282, .878469, .0791661, .0423757, .0784336, .879143) * x; x = clamp((log2(max(x, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = x * x, b = a * a; x = 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + .4298 * a + .1191 * x - .00232;
  x = pow(max(x, 0.), vec3(1.25)); x = mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, 1.25); return clamp(mat3(1.196879, -.0980209, -.0990297, -.0528969, 1.151903, -.0989612, -.0529716, -.0980435, 1.151074) * x, 0., .985); }
float side(vec3 d, int i, int j){ return smoothstep(-.25, .25, dot(d.xy, uSt[i] - uSt[j])); }
vec3 look(vec3 d, float lod){ vec2 u = at(d); vec3 A = lin(textureLod(tPa, u, max(0., lod - .4)).rgb), F = lin(textureLod(tPl, u, max(0., lod - 1.)).rgb), G = lin(textureLod(tPz, u, max(0., lod - 1.)).rgb);
  float a = side(d, 0, 4), b = side(d, 2, 5), c = side(d, 3, 1), L = F.r * mix(uFl[4], uFl[0], a) + F.g * mix(uFl[5], uFl[2], b) + F.b * mix(uFl[1], uFl[3], c) + G.r * uFl[6] + G.g * uFl[7];
  // водород и гелий светят розовато-белым; у самого канала — белым
  return A * .92 + L * vec3(1., .70, 1.02) + max(L - .5, 0.) * vec3(.2, .5, .3); }
void main(){
  vec3 d; float dim; if (!ray(d, dim)){ outColor = vec4(0.); return; }
  float lod = log2(max(1., max(length(dFdx(d)), length(dFdy(d))) * float(textureSize(tPa, 0).x) / 6.2832 * uPxS));
  // ближние облака сдвигаются сильнее дальних
  vec3 r = d; float T = 1000.; for (int i = 0; i < 3; i++){ T = exp(textureLod(tPz, at(r), 1.).b * 6.2146 + 1.6094); r = normalize(uEy + d * T); }
  // дыхание облаков: клубы поднимаются и плывут по кругу циклона; две фазы сменяют друг друга — шва нет
  float g = smoothstep(420., 60., T) * smoothstep(-1.2, -.5, r.z), n1 = ns(r * 5. + 3.), n2 = ns(r * 11. + 9.); vec3 e = normalize(vec3(r.y, -r.x, 0.) + 1e-5), q = cross(e, r); float up = (.35 + 1.3 * n1) * smoothstep(-.35, .05, r.z);
  vec3 fl = (e * (.0022 * (.4 + n2)) + (q.z > 0. ? -q : q) * .0030 * up + e * (n2 - .5) * .0022) * g; float ph = uTime / 11. + n1 * .7, p1 = fract(ph), p2 = fract(ph + .5), w = abs(2. * p1 - 1.);
  vec3 c = mix(look(normalize(r + fl * (p1 - .5) * 1.9), lod), look(normalize(r + fl * (p2 - .5) * 1.9), lod), w);
  // вспышка над бурей: кольцо расходится по нижней ионосфере
  if (uEl.w > 0. && d.z > .08){ vec2 P = d.xy * (260. / d.z) - uEl.xy; float R = length(P), k = (R - uEl.z) / (22. + uEl.z * .10); c += vec3(.36, .30, 1.) * uEl.w * (exp(-k * k) + .20 * smoothstep(uEl.z, 0., R)) * smoothstep(.08, .3, d.z) * smoothstep(600., 2000., T); }
  // рваная дымка у самого лица
  { vec3 h = d * vec3(3., 3., 5.) + vec3(uTime * .10, uTime * .035, -uTime * .02); float m = ns(h) * .6 + ns(h * 2.7 + 7.) * .4; m = smoothstep(.52, .95, m) * .16 * smoothstep(.55, -.25, d.z); float fs = 0.; for (int i = 0; i < 8; i++) fs += uFl[i]; c = mix(c, vec3(.075, .066, .088) + vec3(1., .74, 1.) * min(fs, 2.) * .05, m); }
  // проявка: то, что увидит глаз, пересчитано обратно под плёнку «Изнанки»
  c = -log(1. - agx(c * dim)) / 1.42; outColor = vec4(clamp(c, 0., 6.) * smoothstep(0., .25, dim), 1.); }`;

/* загрузка: файл раскодируется в стороне, в видеопамять уходит полосами — по одной за кадр */
function createPano(gl, key){
  const V = VOL[key], small = matchMedia('(pointer: coarse)').matches || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6144, q = [], BO = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let left = Object.keys(V.t).length, dead = false; const o = { ok: false, bad: false, t: {}, px: null };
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
  for (const k in V.t) load(k, V.t[k][1] + (small ? 'p' : ''), V.t[k][2]);
  o.pump = () => { const j = q.shift(); if (j) j(); }; o.far = d => { if (!o.px) return 14; const X = o.px, x = Math.floor((.5 + Math.atan2(d[0], d[1])/(2*Math.PI))*X.w + X.w) % X.w, y = clamp1(Math.floor((.5 - Math.asin(clamp1(d[2], -1, 1))/(V.band*Math.PI/180))*X.h), 0, X.h - 1), i = (y*X.w + x)*4; return Math.exp((X.d[i]*256 + X.d[i + 1])/65535*Math.log(V.far)); };
  o.drop = () => { dead = true; q.length = 0; Object.values(o.t).forEach(t => gl.deleteTexture(t)); }; return o; }
