/* ---------- v238: объёмные миры «Изнанки» ----------
   Не рисунок, а место: съёмка на 360° из Blender (tools/nedra/slow.py) с глубиной каждой точки. Браузер ведёт только свет.
   «Медленный свет»: точка видна тогда, когда вспышка дошла до неё и вернулась к глазу: |точка − рука| + |точка| − |рука| = скорость × время.
   Отсюда же световое эхо в дымке (как у вспышек звёзд) — место на луче, где это равенство выполнено, находится формулой, без шагов.
   Отражения в воде считаются по отражённой точке, поэтому загораются вместе со своим кристаллом. */
// t — снимки: [блок текстуры, файл, данные ли это]; первыми — цветные
const VOL = {
  v1: { t: { a: [9, 'slow-a'], l: [10, 'slow-l'], z: [11, 'slow-z', true] }, far: 300, band: 93.75 },
  v2: { t: { a: [9, 'drops-a'] }, far: 300, band: 180 },
  // четвёртое поле — «один файл на все экраны» (без мелкой копии для телефона)
  v3: { t: { a: [9, 'storm-a'], l: [10, 'storm-f', false, 1], z: [11, 'storm-g', false, 1] }, far: 300, band: 180 },
  v4: { t: { a: [9, 'twilight-a'] }, far: 300, band: 180 },
  jf: { t: { a: [9, 'storm-m', false, 1] }, far: 300, band: 180, own: 1 }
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
const VOLAGX = `vec3 lin(vec3 e){ e *= e; return e / max(1. - e, .004); }
vec3 agx(vec3 x){ x = mat3(.842479, .0784336, .0792237, .0423282, .878469, .0791661, .0423757, .0784336, .879143) * x; x = clamp((log2(max(x, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = x * x, b = a * a; x = 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + .4298 * a + .1191 * x - .00232;
  x = pow(max(x, 0.), vec3(1.25)); x = mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, 1.25); return clamp(mat3(1.196879, -.0980209, -.0990297, -.0528969, 1.151903, -.0989612, -.0529716, -.0980435, 1.151074) * x, 0., .985); }
// кадр пролёта (съёмка film/storm): b — вправо, вверх, вперёд
vec4 fly(sampler2D t, mat3 b, vec3 d){ vec3 q = d * b; vec2 u = q.xy / max(q.z, .05) / vec2(1.12, .62); vec2 e = smoothstep(vec2(1.02), vec2(.985), abs(u)); return vec4(lin(textureLod(t, vec2(.5 + .5 * u.x, .5 - .5 * u.y), 0.).rgb), q.z > .05 ? e.x * e.y : 0.); }
vec3 mist(vec3 d, float t){ return vec3(.30, .245, .235) * (.70 + .5 * ns(d * 3. + vec3(0., t * .9, 0.)) + .25 * ns(d * 7. + vec3(t * 1.3, 0., 2.))); }
`;
const VOLFS3 = VOLH + `uniform sampler2D tPa, tPl, tPz; uniform sampler2D tFv; uniform float uFl[8], uVm, uFg; uniform vec4 uEl; uniform vec2 uSt[8]; uniform mat3 uVb;
vec2 at(vec3 d){ return vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / PI); }
` + VOLAGX + `float side(vec3 d, int i, int j){ return smoothstep(-.25, .25, dot(d.xy, uSt[i] - uSt[j])); }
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
  if (uVm > 0.){ vec4 v = fly(tFv, uVb, d); c = mix(c, v.rgb * .92, uVm * v.a); } if (uFg > 0.) c = mix(c, mist(d, uTime), uFg);
  // проявка: то, что увидит глаз, пересчитано обратно под плёнку «Изнанки»
  c = -log(1. - agx(c * dim)) / 1.42; outColor = vec4(clamp(c, 0., 6.) * smoothstep(0., .25, dim), 1.); }`;

/* «Пояс вечных сумерек»: планета, всегда повёрнутая к красному карлику одной стороной; мы на границе дня и ночи, и звезда здесь не заходит никогда.
   Замысел — мир twilight, сделанный другим ИИ; берег переснят (tools/nedra/twilight.py), а небо, звезда, вода и сияние — живые, считаются здесь.
   Непрозрачность снимка несёт сразу два числа: есть ли берег и сколько воздуха перед ним. uFa — вспышка: сила, возраст, где на краю диска, сила сияния; uRp — круги на воде: x, y, возраст, сила */
const VOLFS4 = VOLH + VOLAGX + `uniform sampler2D tPa; uniform vec4 uFa, uRp[6];
const vec3 S = vec3(0., .998135, .061049); const float RS = .122;
float fb(vec3 p){ return ns(p) * .5 + ns(p * 2.03 + 5.) * .27 + ns(p * 4.1 + 11.) * .15 + ns(p * 8.3 + 17.) * .08; }
vec3 haze(vec3 d){ float mu = dot(d, S), e = max(d.z, 0.); vec3 c = mix(vec3(.030, .044, .105), vec3(.006, .012, .042), smoothstep(0., .65, e)); float k = .5 + .5 * mu;
  c += vec3(.42, .135, .085) * exp(-e * 4.2) * k * k * k + vec3(1.25, .36, .12) * pow(max(mu, 0.), 12.) * exp(-e * 2.6) * .42 + vec3(.115, .062, .120) * exp(-pow((e - .13) / .10, 2.)) * (1. - k) * .8; return c; }
vec3 land(vec3 L, vec3 d){ return L * (1. + uFa.x * vec3(.85, .55, .35)); }
vec3 star(vec3 d, float w, out float inside){ vec2 q = vec2(d.x, (d.z - S.z) * 1.06) / RS; float r = length(q), sz = sqrt(max(0., 1. - min(r * r, 1.))); inside = smoothstep(1. + w, 1. - w, r); vec3 c = vec3(0.); float an = atan(q.y, q.x);
  if (inside > 0.){ vec2 g = q / (.55 + .6 * sz); float a = fb(vec3(g * 9.5, uTime * .05)), b = ns(vec3(g * 27., uTime * .12)), sp = smoothstep(.66, .76, fb(vec3(g * vec2(4.2, 7.) + 9.3, uTime * .012))); c = mix(vec3(1.30, .16, .025), vec3(2.05, .44, .080), smoothstep(.15, .95, sz)) * (.22 + .82 * pow(sz, .70)) * (.38 + 1.05 * a + .24 * b) * mix(1., .30, sp * smoothstep(.1, .5, sz)); c *= mix(vec3(.92, .60, .42), vec3(1.), smoothstep(-.9, .5, q.y)); c += vec3(2.4, 1.3, .7) * uFa.x * exp(-pow(length(q - .82 * vec2(cos(uFa.z), sin(uFa.z))) * 3.2, 2.)); }
  // корона и протуберанцы: языки растут у края и опадают
  float o = max(r - 1., 0.), f1 = fb(vec3(an * 3.2, o * 5. - uTime * .10, uTime * .04)), dl = atan(sin(an - uFa.z), cos(an - uFa.z)), fl = exp(-dl * dl * 9.) * uFa.x, h = .05 + .10 * smoothstep(.5, .8, f1) + .62 * fl * (.55 + .9 * f1);
  c += (1. - inside) * vec3(2.2, .50, .15) * (exp(-o / h) * (.26 + 1.6 * fl) * (.55 + .9 * f1) + .17 * exp(-o * 2.6)) * (1. + .5 * uFa.x); return c; }
vec3 sky(vec3 d, float w){ vec3 c = haze(d); float mu = dot(d, S), e = max(d.z, 0.), dark = smoothstep(.75, .15, mu) * smoothstep(.02, .25, e);
  if (dark > 0. && w < .2){ vec3 g = d * 190., f = floor(g); float s = hs(f + 3.); if (s > .982){ vec3 o = fract(g) - .5; c += mix(vec3(.7, .8, 1.), vec3(1., .8, .6), hs(f)) * pow((s - .982) * 55., 2.) * .55 * exp(-dot(o, o) * 42.) * dark; } }
  // перистые облака: ветер с дневной стороны на ночную, полосы сходятся к звезде
  { vec2 p = d.xy / (e + .10); p.y -= uTime * .010; float wv = fb(vec3(p * vec2(.55, .22), 1.)); float n = fb(vec3(p.x * 1.5 + wv * 2.2, p.y * .34 + wv, uTime * .008)), m = fb(vec3(p * vec2(5.5, 1.5) + wv * 3., 7.)); float a = smoothstep(.47, .78, n * .74 + m * .30) * smoothstep(.0, .10, e) * smoothstep(1., .5, e); vec3 lit = vec3(1.7, .56, .24) * pow(.5 + .5 * mu, 5.) + vec3(.16, .085, .135) * (.4 + .6 * (.5 - .5 * mu)); c = mix(c, lit * (.65 + .7 * m) * (1. + .5 * uFa.x), a * .80); }
  // сияние над ночной стороной: занавеси
  if (uFa.w > .003 && e > .02){ vec2 p = d.xy / (e + .16); float bk = smoothstep(.72, -.35, mu), a = 0.; for (int i = 0; i < 3; i++){ float k = float(i); vec2 q = p * (.55 + .22 * k) + k * 3.7; q.x += 1.1 * (ns(vec3(q * .8, uTime * .06 + k)) - .5); float l = abs(ns(vec3(q.x * 1.1, q.y * .55, uTime * .035 + k * 9.)) - .5); a += exp(-l * 34.) * (.45 + .9 * ns(vec3(q.x * 9., q.y * 9., uTime * .5 + k))) * (1. - .22 * k); }
    float hg = smoothstep(.02, .16, e) * smoothstep(1., .35, e); c += mix(vec3(.10, .95, .52), vec3(.62, .18, .62), smoothstep(.16, .62, e)) * a * hg * bk * uFa.w * .44; }
  float in1; vec3 st = star(d, w, in1); if (mu < 0.) st *= 0., in1 = 0.; return mix(c, vec3(0.), in1) + st; }
vec4 shore(vec3 d, float lod){ vec4 t = textureLod(tPa, vec2(.5 + atan(d.x, d.y) / (2. * PI), .5 - asin(clamp(d.z, -1., 1.)) / PI), lod); return vec4(lin(t.rgb), t.a); }
vec3 over(vec3 back, vec3 d, float lod){ vec4 t = shore(d, lod); float cov = smoothstep(.02, .28, t.a), h = clamp((t.a - .30) / .70, 0., 1.); return mix(back, mix(haze(vec3(d.xy, max(d.z, .02))) * .85, land(t.rgb, d), mix(1., h, step(.3, t.a))), cov); }
void main(){
  vec3 d; float dim; if (!ray(d, dim)){ outColor = vec4(0.); return; }
  float px = max(length(dFdx(d)), length(dFdy(d))), lod = max(0., log2(max(1., px * float(textureSize(tPa, 0).x) / 6.2832 * uPxS)) - .4); vec3 c;
  if (d.z > -.0006) c = sky(d, px * 1.5 / RS);
  else { float hh = 2.4 + uEy.z, t = hh / -d.z; vec2 p = uEy.xy + d.xy * t; vec3 g = vec3(0.); float fp = t * px / max(.05, -d.z), rs = 0.;
    // волны: длинная зыбь и рябь; то, что мельче пикселя, уходит в размытие отражения
    float an = .35; for (int i = 0; i < 9; i++){ float L = 9. * pow(.62, float(i)), k = 6.2832 / L, a = .0068 * L * (i < 2 ? .55 : i < 5 ? .90 : .45), kp = smoothstep(L * .75, L * .16, fp * .5); vec2 u = vec2(cos(an), sin(an)); float ph = dot(p, u) * k + uTime * sqrt(9.8 * k) * .42 + float(i) * 2.1; g.xy += u * cos(ph) * a * k * kp * (.4 + 1.2 * ns(vec3(p / (L * 5.), float(i)))); rs += a * k * (1. - kp); an += 1.9; }
    for (int i = 0; i < 6; i++){ vec4 r = uRp[i]; if (r.w <= 0.) continue; vec2 v = p - r.xy; float l = length(v), o = l - r.z * 2.6, e = exp(-o * o * .55 / (1. + r.z * .35)) * r.w / (1. + l * .10); g.xy += v / max(l, .01) * cos(o * 4.2) * e * .24; }
    vec3 N = normalize(vec3(-g.xy, 1.)), r = reflect(d, N); r.z = abs(r.z) + .0008; r = normalize(r); float F = .02 + .98 * pow(1. - max(0., dot(-d, N)), 5.); F = mix(F, .55, smoothstep(.0, .25, rs) * .35);
    vec3 rf = over(sky(r, .10 + rs * 1.6), r, lod + 1. + rs * 14.); c = mix(vec3(.0045, .0085, .017), rf, F * .96); c = mix(c, haze(vec3(d.xy, .004)), smoothstep(900., 9000., t) * .6); }
  c = over(c, d, lod); c = -log(1. - agx(c * dim * 1.05)) / 1.42; outColor = vec4(clamp(c, 0., 6.) * smoothstep(0., .25, dim), 1.); }`;

/* Спуск к буре с орбиты Юпитера. Три уровня приближения переходят один в другой: карта планеты (та же, что на странице) → 24 000 км вокруг, посчитанная турбулентность (tools/nedra/jupturb.py) → 2 500 км, наши облака сверху;
   последние 800 км — съёмка пролёта. uP — глаз относительно точки прибытия, км (x, y — по касательной, z — вверх); uPc = |глаз|² − R²; uL — Солнце; uM — касательная рамка → карта */
const VOLJF = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 outColor;
uniform mat3 uB, uM, uVb; uniform vec2 uFv, uOf; uniform vec3 uP, uL; uniform float uPc, uAl, uVm, uFg, uTime, uSite; uniform sampler2D tPa, tJm, tFv;
const float PI = 3.14159265, RJ = 71492.;
float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1, 0, 0)), f.x), mix(hs(i + vec3(0, 1, 0)), hs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hs(i + vec3(0, 0, 1)), hs(i + vec3(1, 0, 1)), f.x), mix(hs(i + vec3(0, 1, 1)), hs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float h31(vec3 p){ p = fract(p*0.3183099 + vec3(0.11, 0.17, 0.23)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float s = 0.0, a = 0.55; for (int k = 0; k < 3; k++){ s += a*vn(p); p *= 2.07; a *= 0.5; } return s/0.96; }
` + VOLAGX + `
// цвет планеты — как у шара на странице (137-body-mesh.js)
vec3 jup(vec3 n){ vec2 uv = vec2(atan(n.x, n.z)/6.2831853 + 0.5, asin(clamp(n.y, -1.0, 1.0))/3.1415927 + 0.5); uv.y += 0.010*(fbm(n*vec3(5.0, 26.0, 5.0)) - 0.5); uv.x += 0.016*(fbm(n*vec3(9.0, 40.0, 9.0) + vec3(7.0)) - 0.5);
  vec4 m = textureLod(tJm, uv, 0.); m.r *= 0.90 + 0.10*fbm(n*14.0 + vec3(2.0)) + 0.08*(fbm(n*48.0) - 0.5); vec3 c = mix(vec3(0.92,0.85,0.72), vec3(0.62,0.40,0.24), m.g); c = mix(c, vec3(0.80,0.34,0.20), m.b*0.9); c = mix(c, vec3(1.0,0.98,0.94), m.a*0.85); c = mix(c, vec3(0.55,0.60,0.68), smoothstep(0.72, 0.95, abs(n.y))*0.6); return c * clamp(0.70 + 1.0*(m.r - 0.7), 0.35, 1.1); }
void main(){
  vec3 d = normalize(uB * vec3((vUv * 2. - 1. - uOf) * uFv, 1.)), U = uP + vec3(0., 0., RJ), c = vec3(0.); float b = dot(U, d), D = b * b - uPc, px = length(fwidth(d));
  float sr = max(28., uAl * px * 1.6);
  if (D > 0. && b < 0.){ float t = uPc / (-b + sqrt(D)); vec3 q = uP + d * t, n = (q + vec3(0., 0., RJ)) / RJ; n = normalize(n); float mu = dot(n, uL), r = atan(length(q.xy), RJ + q.z) * RJ; vec2 w = q.xy / max(length(q.xy), 1e-3) * r;
    // страница: мягкий свет с терминатором и светящимся краем
    float lam = max(mu, 0.), lit = mix(lam, lam / (lam + .35) * 1.12, .35) * smoothstep(-.10, .06, mu), fr = pow(1. - max(dot(n, -d), 0.), 3.); vec3 cj = jup(uM * n), P = cj * (.05 + 1.2 * lit) + vec3(.95, .85, .70) * .30 * fr * smoothstep(-.3, .4, mu) * 1.4;
    // с высоты зерно и плёнка те же, что внутри бури
    c = P;
    float wm = smoothstep(62000., 21000., r + 9000. * ns(vec3(w / 9000., 3.))) * smoothstep(150000., 30000., uAl) * mix(.72, 1., smoothstep(60000., 9000., uAl)); float day = smoothstep(-.055, .045, mu) * (1. + 3. * clamp(mu - .05, 0., .4));
    vec3 G = cj * vec3(.36, .27, .21) * day; c = mix(c, G, smoothstep(120000., 25000., uAl));
    float l0 = log2(max(1., t * px / 11.7 / max(.25, dot(n, -d)))), l1 = log2(max(1., t * px / 1.22 / max(.25, dot(n, -d))));
    if (wm > 0.){ // рисунок периодичен: дальше от бури — он же, сдвинутый, чтобы не узнавался
      vec2 u = w / 24000. + .5; u.y = 1. - u.y; vec2 u2 = fract(w.yx / 31000. * vec2(1., -1.) + vec2(.37, .81)), u1 = clamp(u, .003, .997); vec3 M = mix(lin(textureLod(tPa, vec2(clamp(u2.x, .002 + .0004 * exp2(l0), .998 - .0004 * exp2(l0)) * .5, u2.y), l0).rgb), lin(textureLod(tPa, vec2(u1.x * .5, u1.y), l0).rgb), smoothstep(11200., 7600., r + 1600. * ns(vec3(w / 2600., 5.)))); { float m = dot(M, vec3(.33)); M = mix(M, M * (cj / max(dot(cj, vec3(.33)), .05)), .55) * mix(.62, 1.12, smoothstep(.02, .30, m)); } float ws = smoothstep(1220., 850., r + 160. * ns(vec3(w / 170., 1.))) * smoothstep(16000., 6000., uAl);
      if (ws > 0.){ vec2 v = w / 2500. + .5; v.y = 1. - v.y; v = clamp(v, .002, .998); v.x = .5 + v.x * .5; M = mix(M, lin(textureLod(tPa, v, l1).rgb), ws); } c = mix(c, M * mix(day, 1., smoothstep(3000., 900., r)) * 1.05, wm); }
    // воздух вдоль луча: у края синеет
    float air = 1. - exp(-.10 / max(.03, dot(n, -d))); c = mix(c, vec3(.070, .125, .245) * (.25 + day * .6), air * .55 * smoothstep(120000., 25000., uAl)); }
  else { float tm = max(0., -b), h = length(U + d * tm) - RJ, mu = dot(normalize(U + d * tm), uL); c = vec3(.10, .20, .44) * mix(1., .45, smoothstep(20000., 90000., uAl)) * exp(-h / sr) * smoothstep(-.12, .10, mu) * 1.1 * step(b, 0.);
    vec3 g = d * 260., f = floor(g); float s = hs(f + 5.); if (s > .985){ vec3 o = fract(g) - .5; c += vec3(.9, .95, 1.) * (s - .985) * 40. * exp(-dot(o, o) * 60.) * smoothstep(2000., 60000., uAl); } }
  if (uVm > 0.){ vec4 v = fly(tFv, uVb, d); c = mix(c, v.rgb * .92, uVm * v.a); } if (uFg > 0.) c = mix(c, mist(d, uTime), uFg);
  vec3 x = -log(1. - agx(c)) / 1.42; outColor = vec4(clamp(mix(x, -log(1. - min(c, .97)) / 1.42, uSite), 0., 6.), 1.); }`;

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
  for (const k in V.t) load(k, V.t[k][1] + (small && !V.t[k][3] ? 'p' : ''), V.t[k][2]);
  o.pump = () => { const j = q.shift(); if (j) j(); }; o.far = d => { if (!o.px) return 14; const X = o.px, x = Math.floor((.5 + Math.atan2(d[0], d[1])/(2*Math.PI))*X.w + X.w) % X.w, y = clamp1(Math.floor((.5 - Math.asin(clamp1(d[2], -1, 1))/(V.band*Math.PI/180))*X.h), 0, X.h - 1), i = (y*X.w + x)*4; return Math.exp((X.d[i]*256 + X.d[i + 1])/65535*Math.log(V.far)); };
  o.drop = () => { dead = true; q.length = 0; Object.values(o.t).forEach(t => gl.deleteTexture(t)); }; return o; }
