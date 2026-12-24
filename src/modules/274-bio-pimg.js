const PIMG = (() => {
  const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`;
  // v214. Картина эпохи: параллакс по глубине, плывущие облака, живая вода и линия воды, каустика на дне, лучи, время суток.
  // uDep: R — глубина (ближе — больше), G — небо, B — поверхность воды над линией среза
  const FI = `uniform sampler2D uTex, uDep, uMoonT; uniform vec2 uPar, uCur, uSun; uniform vec4 uR, uMoon; uniform float uA, uT, uWl, uK, uAR, uHz, uFlow, uAur, uEmis, uRain, uCurK, uWind, uFloor, uFire, uWaveK; uniform vec3 uImp; uniform vec3 uLi[5]; varying vec2 vUv;
${BLIGHT.GLSL}
float caus(vec2 p, float t){ p = mod(p*2.0, 6.28319) - 250.0; vec2 i = p; float c = 1.0; const float K = 0.005;
  for (int n = 0; n < 4; n++){ float q = t*(1.0 - 3.5/float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1.0/length(vec2(p.x/(sin(i.x + q)/K), p.y/(cos(i.y + q)/K))); }
  c = 1.17 - pow(c/4.0, 1.4); return pow(abs(c), 8.0); }
float stars(vec2 p, float s, float th){ p *= s; vec2 i = floor(p), f = fract(p) - 0.5; float h = h21(i); if (h < th) return 0.0; vec2 o = (vec2(h21(i + 7.1), h21(i + 3.7)) - 0.5)*0.7; float r = length(f - o), b = (h - th)/(1.0 - th);
  return smoothstep(0.10 + 0.10*b, 0.0, r)*(0.25 + 0.75*b*b)*(0.75 + 0.25*sin(uT*(1.0 + 3.0*h21(i + 1.3)) + h*50.0)); }
void main(){ vec2 q = (vUv - uR.xy)/uR.zw, qc = clamp(q, 0.0, 1.0); float outY = abs(q.y - qc.y)*uR.w/uR.z*uAR, outX = abs(q.x - qc.x)*uAR, out_ = max(outY, outX);
  if (outX > 0.3){ gl_FragColor = vec4(0.02, 0.024, 0.047, uA); return; }
  float d = texture2D(uDep, qc).r; vec2 uv = qc - uPar*(d - 0.3)*uK;
  if (outY > 0.002 && outX < 0.002){ uv = vec2(qc.x, clamp(qc.y, 0.004, 0.996)); vec3 e = vec3(0.0); for (int i = -4; i <= 4; i++) e += texture2D(uTex, vec2(uv.x + float(i)*0.03, uv.y + (uv.y > 0.5 ? -0.03 : 0.03))).rgb; e = relight(e/9.0, 0.0, 0.0);
    gl_FragColor = vec4(mix(e*0.8, vec3(0.02, 0.024, 0.047), smoothstep(0.0, 0.055, out_)), uA); return; }
  // ---- линия воды качается: волна сдвигает картинку у среза, вглубь и вверх сдвиг быстро гаснет ----
  float wl = uWl > 0.0 ? 1.0 - uWl : -1.0, dw = 1.0;
  if (uWl > 0.0){ float X = uv.x*uAR, wv = (0.50*sin(X*8.0 + uT*0.55) + 0.30*sin(X*19.0 - uT*0.90) + 0.20*sin(X*43.0 + uT*1.45))*0.0040*(1.0 + 1.8*uStorm)*uWaveK; dw = uv.y - wl; uv.y -= wv*exp(-abs(dw)*24.0); dw = uv.y - wl; }
  float under = uWl > 0.0 ? smoothstep(0.0012, -0.0012, dw) : 0.0;
  vec3 M = texture2D(uDep, uv).rgb; d = M.r; float sky = M.g*(1.0 - under), wat = M.b*(1.0 - under);
  // ---- поверхность воды: рябь в перспективе ----
  float k = clamp((uv.y - max(wl, 0.0))/max(uHz + 0.004 - max(wl, 0.0), 0.02), 0.0, 1.0), Z = 1.0/(1.06 - k); vec2 wp = vec2((uv.x - 0.5)*uAR*Z*5.0, Z*3.0); float rip = 0.0;
  if (wat > 0.01){ float a = vn(wp*vec2(3.0, 5.0) + vec2(uT*0.25, uT*0.55)), b = vn(wp*vec2(7.0, 13.0) - vec2(uT*0.40, uT*0.80)); rip = a*0.6 + b*0.4; uv += vec2((a - 0.5)*0.0042, (b - 0.5)*0.0034)*wat*(1.05 - 0.75*k)*(1.0 + uStorm); }
  if (under > 0.0) uv += under*vec2(sin(uv.y*58.0 + uT*1.1)*0.00055, sin(uv.x*70.0 + uT*0.8)*0.0004);
  uv = clamp(uv, 0.001, 0.999); vec3 c0 = texture2D(uTex, uv).rgb;
  // ---- трава и листва от ветра, водоросли от зыби ----
  float veg = smoothstep(0.02, 0.09, c0.g - max(c0.r*0.92, c0.b))*smoothstep(0.10, 0.40, d)*(1.0 - sky)*(1.0 - wat);
  if (veg > 0.01){ float w = mix(sin(uT*1.15 + uv.x*23.0 + uv.y*11.0) + 0.5*sin(uT*2.3 + uv.y*57.0) + uWind*1.6*(vn(vec2(uv.x*6.0 - uT*0.9, uv.y*4.0)) - 0.35), 1.7*sin(uT*0.7 + uv.x*9.0 + uv.y*16.0), under); uv.x += veg*w*0.0011*(0.4 + d); c0 = texture2D(uTex, clamp(uv, 0.001, 0.999)).rgb; }
  // ---- облака плывут: две фазы перетекают одна в другую, поэтому нет ни скачка, ни конца ----
  vec3 c = c0;
  if (sky > 0.02 && uFlow > 0.0){ float p1 = fract(uT/46.0), p2 = fract(p1 + 0.5); vec2 fl = vec2(0.030, 0.0022)*uFlow*(0.6 + 0.4*uv.y); vec2 u1 = clamp(uv - fl*(p1 - 0.5), 0.001, 0.999), u2 = clamp(uv - fl*(p2 - 0.5), 0.001, 0.999);
    float s1 = texture2D(uDep, u1).g, s2 = texture2D(uDep, u2).g; vec3 a = mix(c0, texture2D(uTex, u1).rgb, smoothstep(0.75, 0.95, s1)), b = mix(c0, texture2D(uTex, u2).rgb, smoothstep(0.75, 0.95, s2)); c = mix(c0, mix(a, b, abs(p1*2.0 - 1.0)), smoothstep(0.6, 0.95, sky)); }
  float l0 = dot(c, LW), far = (1.0 - smoothstep(0.02, 0.30, d))*(1.0 - sky)*(1.0 - under), lit = uLw.x + 0.75*uLw.y + 0.07*uLw.z;
  // ---- под водой: солнечная сетка на дне и камнях, лучи от поверхности ----
  if (under > 0.0){ float dd = -dw/max(wl, 0.05), up = uFloor*smoothstep(0.012, 0.085, d - texture2D(uDep, uv + vec2(0.0, 0.055)).r); vec2 cp = vec2((uv.x - 0.5)*uAR, 0.9)/(d*1.1 + 0.16);
    float cs = min(caus(cp*2.4, uT*0.42 + 23.0), 1.6); c += c*cs*up*(1.05 - 0.55*dd)*0.52*under*lit*(1.0 - 0.7*uStorm);
    float X = (uv.x - 0.5)*uAR + dw*0.55, r = vn(vec2(X*5.0 + uT*0.045, uT*0.10))*0.62 + vn(vec2(X*15.0 - uT*0.07, uT*0.17 + 5.0))*0.38; r = smoothstep(0.42, 0.86, r);
    c += (c*1.1 + 0.03)*r*exp(dw*3.6)*0.55*(1.0 - 0.45*smoothstep(0.35, 0.85, d))*under*lit*(1.0 - 0.8*uStorm); }
  c = relight(c, far, under);
  // ---- небо: заря, звёзды, Луна, сияние ----
  float h = clamp((uv.y - uHz)/max(1.0 - uHz, 0.05), 0.0, 1.0); vec2 sd = (uv - vec2(uSun.x, uHz + uSun.y))*vec2(uAR, 1.0); float sr = dot(sd, sd);
  if (uLw.y > 0.001){ c = mix(c, c*mix(vec3(1.22, 0.86, 0.60), vec3(0.62, 0.60, 0.88), smoothstep(0.0, 0.8, h)), sky*uLw.y*0.8); c += uGh*(exp(-sr*70.0)*0.55 + exp(-sqrt(sr)*4.2)*0.30)*uLw.y*(sky + 0.22*far + 0.10*wat)*(1.0 - 0.75*uStorm); }
  if (uLw.z > 0.001 && sky > 0.01){ vec2 sp = vec2(uv.x*uAR, uv.y); float cl = smoothstep(0.62, 1.0, l0), mw = exp(-pow((sp.y - 0.70 - (sp.x - 1.0)*0.32 - 0.10*vn(sp*2.0))*5.0, 2.0)); vec3 st = vec3(0.0);
    st += vec3(0.92, 0.95, 1.0)*stars(sp, 62.0, 0.80) + vec3(1.0, 0.90, 0.78)*stars(sp + 4.3, 38.0, 0.93)*1.3 + vec3(0.8, 0.88, 1.0)*stars(sp + 9.1, 120.0, 0.72 - 0.25*mw)*0.55*(0.5 + mw);
    st += vec3(0.20, 0.21, 0.30)*mw*(0.25 + 0.75*vn(sp*9.0))*vn(sp*3.0 + 2.0)*0.55; c = mix(c, vec3(0.012, 0.020, 0.050) + c*0.42, sky*uLw.z*0.8); c += st*sky*uLw.z*(1.0 - 0.72*cl)*smoothstep(0.0, 0.25, h)*(1.0 - 0.95*uStorm);
    if (uAur > 0.0){ float w1 = vn(vec2(sp.x*1.6 + uT*0.03, uT*0.05))*0.5, y0 = 0.17 + w1*0.55, ry = vn(vec2(sp.x*26.0 + w1*18.0, uT*0.25))*0.6 + vn(vec2(sp.x*70.0, uT*0.5))*0.4, v = h - y0, cu = smoothstep(0.0, 0.035, v)*exp(-max(v, 0.0)*4.6)*(0.25 + 0.95*ry)*smoothstep(0.25, 0.7, vn(vec2(sp.x*1.1 - uT*0.02, 3.0 + uT*0.03)));
      c += mix(vec3(0.16, 0.95, 0.50), vec3(0.55, 0.22, 0.80), smoothstep(0.05, 0.42, v))*cu*uAur*0.62*sky*uLw.z*(1.0 - 0.9*uStorm); }
    vec2 md = (uv - uMoon.xy)*vec2(uAR, 1.0)/uMoon.z; float mr = length(md); if (uMoon.w > 0.0){ if (mr < 1.0){ vec4 mt = texture2D(uMoonT, md*0.5 + 0.5); c = mix(c, mt.rgb*1.15, mt.a*sky*uLw.z*(1.0 - 0.8*uStorm)); } c += vec3(0.42, 0.50, 0.68)*(exp(-max(mr - 1.0, 0.0)*1.5)*0.22 + exp(-max(mr - 1.0, 0.0)*0.32)*0.12)*sky*uLw.z*(1.0 - 0.8*uStorm); } }
  // ---- вымирание: зарево за горизонтом и летящий астероид ----
  if (uFire > 0.001){ float y = uv.y - uHz, n = vn(vec2(uv.x*uAR*7.0, uT*0.5)) * 0.6 + vn(vec2(uv.x*uAR*23.0 + 4.0, uT*1.3))*0.4; c += uFire*(vec3(1.0, 0.34, 0.07)*exp(-abs(y)*(y > 0.0 ? 6.0 - 2.5*n : 16.0))*(0.28 + 0.75*n) + vec3(0.24, 0.05, 0.01)*exp(-max(y, 0.0)*1.6))*(sky + far*0.45 + 0.35*wat*n)*uExp; }
  if (uImp.z > 0.001){ vec2 e = (uv - uImp.xy)*vec2(uAR, 1.0), dr = normalize(vec2(-0.86, 0.50)); float a0 = dot(e, dr), a = max(a0, 0.0), w = abs(dot(e, vec2(-dr.y, dr.x))); float tr = smoothstep(-0.004, 0.012, a0)*exp(-a*5.0)*exp(-w*w/(0.00004 + 0.00035*a)), hd = exp(-dot(e, e)*9000.0) + 0.16*exp(-sqrt(dot(e, e))*16.0); c += (vec3(1.0, 0.72, 0.38)*tr*1.5 + vec3(1.0, 0.95, 0.85)*hd*2.6)*uImp.z*max(sky, 0.25); }
  // ---- блики на воде: днём россыпью, на закате и при Луне — дорожкой ----
  if (wat > 0.01){ float n = vn(wp*vec2(16.0, 46.0) + vec2(uT*0.5, uT*1.6))*vn(wp*vec2(29.0, 71.0) - vec2(uT*0.7, uT*1.1)), sp = smoothstep(0.42, 0.62, n); float w = 0.05 + 0.13*(1.0 - k);
    float ps = exp(-pow((uv.x - uSun.x)*uAR/w, 2.0)), pm = exp(-pow((uv.x - uMoon.x)*uAR/w, 2.0))*step(0.5, uMoon.w);
    c += wat*(1.0 - 0.8*uStorm)*(vec3(1.0, 0.98, 0.92)*sp*0.30*l0*uLw.x + uGh*(sp*(0.35 + 1.6*ps) + 0.30*ps*rip)*uLw.y + vec3(0.62, 0.72, 0.92)*(sp*1.5 + 0.20*rip)*pm*uLw.z);
    if (uRain > 0.0){ vec2 g = wp*vec2(5.0, 9.0), id = floor(g); float t = fract(uT*1.5 + h21(id)*9.0), r = length((fract(g) - 0.5)*vec2(1.0, 1.0)); c += wat*uRain*vec3(0.5, 0.55, 0.6)*smoothstep(0.07, 0.0, abs(r - t*0.45))*(1.0 - t)*0.35*lit; } }
  if (uWl > 0.0) c += vec3(0.55, 0.75, 0.74)*smoothstep(0.0014, 0.0, abs(dw + 0.0024))*0.16*lit;                                   // тонкий светлый мениск под линией воды
  // ---- лава светит сама, окна и костры — огоньками ----
  if (uEmis > 0.0){ float e = smoothstep(0.20, 0.52, c0.r - c0.b)*smoothstep(0.34, 0.72, c0.r)*(1.0 - sky)*step(uv.y, uHz + 0.24); c = mix(c, c0*(0.86 + 0.42*vn(uv*vec2(60.0, 40.0) + vec2(uT*0.35, -uT*0.6))), e*uEmis); }
  if (uLw.z > 0.001) for (int i = 0; i < 5; i++){ if (uLi[i].z <= 0.0) break; vec2 g = (uv - vec2(uLi[i].x, 1.0 - uLi[i].y))*vec2(uAR, 1.0); float r = dot(g, g)/(uLi[i].z*uLi[i].z); c += vec3(1.0, 0.60, 0.26)*(exp(-r*9.0)*1.1 + exp(-r*0.35)*0.16)*uLw.z*(0.86 + 0.14*sin(uT*(7.0 + float(i)) + float(i)*2.1)); }
  // ---- ночью вода светится там, где по ней ведут курсором ----
  if (under > 0.0 && uCurK > 0.001){ vec2 g = (uv - uCur)*vec2(uAR, 1.0), cl = floor(uv*vec2(uAR, 1.0)*170.0); float s = step(0.86, h21(cl))*smoothstep(0.5, 0.1, length(fract(uv*vec2(uAR, 1.0)*170.0) - 0.5))*(0.5 + 0.5*sin(uT*6.0 + h21(cl + 2.0)*40.0)); c += vec3(0.10, 0.72, 1.0)*(s*1.3 + 0.10)*exp(-dot(g, g)*90.0)*uCurK*uLw.z*under; }
  // боковые края — плавное размытие и уход в темноту, без полос растяжения
  float ex = min(q.x, 1.0 - q.x)*uAR, bl = smoothstep(0.12, -0.04, ex);
  if (bl > 0.001){ float rad = 0.006 + 0.06*bl, rx = rad/uAR; vec2 bc = vec2(clamp(uv.x, rx + 0.002, 0.998 - rx), clamp(uv.y, 0.002, 0.998)); vec3 acc = vec3(0.0);
    for (int i = 0; i < 16; i++){ float fi = float(i), an = fi*2.39996, rr = sqrt((fi + 0.5)/16.0); acc += texture2D(uTex, clamp(bc + vec2(cos(an)*rx, sin(an)*rad)*rr, 0.001, 0.999)).rgb; }
    c = mix(c, relight(acc/16.0, far, under), smoothstep(0.0, 0.55, bl)); c *= 1.0 - 0.22*smoothstep(0.07, -0.02, ex); }
  c = mix(c, vec3(0.02, 0.024, 0.047), smoothstep(0.0, 0.2, outX) + (1.0 - smoothstep(0.0, 0.2, outX))*smoothstep(0.0, 0.16, outY));
  c += (h21(gl_FragCoord.xy*0.37 + fract(uT)) - 0.5)*0.012;                                                                  // тонкое зерно: убирает ступени на ночном небе
  gl_FragColor = vec4(c, uA); }`;
  const VP = `attribute float aS, aPh; uniform float uT, uPR, uK, uY0, uY1; varying float vA;
void main(){ vec3 p = position; float h = uY1 - uY0, t = 0.0;
  if (uK < 0.5){ p.x += sin(uT*0.21 + aPh*6.0)*0.5; p.y += sin(uT*0.29 + aPh*9.0)*0.3; }                         // пылинки, споры
  else if (uK < 1.5){ t = fract(aPh + uT*(0.05 + aS*0.05)); p.y = uY0 + t*h; p.x += sin(uT*1.7 + aPh*20.0)*0.05; }   // пузырьки вверх
  else if (uK < 2.5){ t = fract(aPh - uT*(0.03 + aS*0.03)); p.y = uY0 + t*h; p.x += sin(uT*0.5 + aPh*12.0)*0.35; }   // снег, ржавчина, «морской снег» вниз
  else { t = fract(aPh + uT*(0.03 + aS*0.04)); p.y = uY0 + t*h; p.x += sin(uT*0.8 + aPh*14.0)*0.25; }                // искры вверх
  vec4 mv = modelViewMatrix*vec4(p, 1.0); gl_PointSize = (1.6 + 2.2*aS + 7.0*pow(aS, 14.0))*uPR*(18.0/max(-mv.z, 1.0)); gl_Position = projectionMatrix*mv;
  vA = (uK > 2.5 ? (1.0 - t) : uK > 0.5 && uK < 2.5 ? smoothstep(0.0, 0.1, t)*smoothstep(1.0, 0.85, t) : 1.0)*(0.35 + 0.65*pow(0.5 + 0.5*sin(uT*(0.7 + aS) + aPh*30.0), 2.0))/(1.0 + 2.0*pow(aS, 14.0)); }`;
  const FP = `uniform vec3 uC, uLw; uniform float uA, uWp, uFa; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d)*4.0; if (r > 1.0) discard; vec3 c = mix(uC, vec3(0.25, 0.80, 1.0), uWp*uLw.z*0.7); gl_FragColor = vec4(c, vA*uA*uFa*(1.0 - r)*(1.0 - r)*(uLw.x*0.75 + uLw.y + uLw.z*(uWp > 0.5 ? 0.55 : 0.16))); }`;
  // погода: косые струи в три плана · песчаная мгла · метель · метеоры
  const FW = `uniform float uA, uT, uK, uWx, uAs, uFl; varying vec2 vUv;
${BLIGHT.GLSL}
float rain(vec2 p, float s, float t){ p.x += p.y*0.16; p *= vec2(s*84.0, s*2.3); float id = floor(p.x), h = h21(vec2(id, s)); p.y += t*(9.0 + 5.0*h)*s + h*30.0; float y = fract(p.y), r = h21(vec2(id, floor(p.y))); return step(0.42, r)*smoothstep(0.42, 0.05, abs(fract(p.x) - 0.5))*smoothstep(0.0, 0.10, y)*smoothstep(0.62, 0.10, y); }
void main(){ vec2 p = vec2(vUv.x*uAs, vUv.y); vec4 o = vec4(0.0); float br = uLw.x + 0.7*uLw.y + 0.16*uLw.z + uFlash;
  if (uK < 0.5){ float r = rain(p, 0.8, uT)*0.55 + rain(p + 3.1, 1.4, uT)*0.40 + rain(p + 7.7, 2.4, uT)*0.28; float v = vn(vec2(p.x*2.0 - uT*0.25, p.y*1.4 + uT*0.2)); o = vec4(vec3(0.78, 0.84, 0.90)*br, r*0.34 + v*0.07); }
  else if (uK < 1.5){ float n = 0.0, a = 0.55; vec2 q = vec2(p.x*1.6 - uT*0.55, p.y*3.2 + uT*0.05); for (int i = 0; i < 5; i++){ n += a*vn(q); q = q*2.07 + vec2(-uT*0.35, 3.1); a *= 0.5; } float g = smoothstep(1.0, 0.05, vUv.y); o = vec4(vec3(0.86, 0.60, 0.38)*(0.72 + 0.4*n)*br, smoothstep(0.28, 0.95, n + g*0.35)*(0.50 + 0.40*g)*(0.40 + 0.60*clamp(br, 0.0, 1.0))); }
  else if (uK < 2.5){ float s = 0.0; for (int i = 0; i < 4; i++){ float fi = float(i), z = 20.0 + fi*15.0; vec2 q = vec2(p.x*z - uT*(3.4 + fi*1.1), p.y*z + uT*(1.6 + fi*0.5) + sin(p.x*3.0 + uT + fi)*0.6), id = floor(q); float h = h21(id + fi*17.0); s += step(0.52, h)*smoothstep(0.24, 0.05, length(fract(q) - 0.5 - (vec2(h21(id + 4.0), h) - 0.5)*0.45))*(0.85 - 0.14*fi); }
    float v = vn(vec2(p.x*1.5 - uT*0.9, p.y*3.0))*0.6 + vn(vec2(p.x*4.0 - uT*1.7, p.y*7.0))*0.4; o = vec4(vec3(0.93, 0.96, 1.0)*br, min(1.0, s*0.75 + v*0.34)); }
  else if (uK > 3.5){ float a = 0.0; vec3 em = vec3(0.0); for (int i = 0; i < 4; i++){ float fi = float(i), z = 13.0 + fi*10.0; vec2 q = vec2(p.x*z - uT*(0.5 + fi*0.2) + sin(p.y*5.0 + uT*0.6 + fi)*0.5, p.y*z + uT*(1.1 + fi*0.4)), id = floor(q); float h = h21(id + fi*13.0), g = smoothstep(0.17, 0.03, length(fract(q) - 0.5 - (vec2(h21(id + 4.0), h21(id + 8.0)) - 0.5)*0.6)); if (h > 0.90) em += vec3(1.0, 0.46, 0.12)*g*(0.6 + 0.4*sin(uT*9.0 + h*80.0)); else if (h > 0.42) a += g*0.55; }
    float v = vn(vec2(p.x*1.3 - uT*0.12, p.y*2.0 + uT*0.05))*0.6 + vn(vec2(p.x*3.4, p.y*4.6 + uT*0.12))*0.4; float s = min(1.0, a + v*0.22); o = vec4((uAshC*1.5*s + em*1.7*uFl)/max(s + dot(em, vec3(0.5)), 0.001), min(1.0, s + dot(em, vec3(0.6))*uFl)); }
  else { for (int i = 0; i < 5; i++){ float fi = float(i), T = uT*0.33 + fi*0.37, n = floor(T), t = fract(T); vec2 a = vec2(h21(vec2(n, fi))*uAs*1.2, 1.05 + 0.1*fi), dir = normalize(vec2(-0.75, -0.62 - 0.2*h21(vec2(fi, n)))); vec2 h = a + dir*t*1.5, e = p - h; float u = -dot(e, dir), w = abs(dot(e, vec2(-dir.y, dir.x))); float tr = smoothstep(0.0, 0.004, u + 0.003)*exp(-max(u, 0.0)*9.0)*smoothstep(0.0032, 0.0, w)*smoothstep(1.0, 0.7, t); o.rgb += vec3(1.0, 0.74, 0.44)*tr + vec3(1.0, 0.92, 0.75)*exp(-dot(e, e)*9000.0)*smoothstep(1.0, 0.7, t); o.a = max(o.a, max(tr, exp(-dot(e, e)*9000.0))); } o.a = min(1.0, o.a); }
  gl_FragColor = vec4(o.rgb, o.a*uWx*uA); }`;
  const FM = `uniform float uA, uT, uK; uniform vec3 uC; uniform vec3 uLw; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
void main(){ float n = fbm(vec2(vUv.x*5.0 + uT*0.02*(1.0 + uK), vUv.y*3.0 + uK*5.0)); float b = smoothstep(0.0, 0.5, vUv.y)*smoothstep(1.0, 0.55, vUv.y);
  gl_FragColor = vec4(uC*(uLw.x + uLw.y*vec3(1.05, 0.82, 0.66) + uLw.z*vec3(0.18, 0.26, 0.42)), smoothstep(0.42, 0.85, n)*b*0.4*uA*(uLw.x + uLw.y + 0.35*uLw.z)); }`;
  const FR = `uniform float uA, uT; uniform vec3 uC; uniform vec3 uLw; varying vec2 vUv;
void main(){ float x = vUv.x*7.0 - vUv.y*1.8; float s = pow(max(0.0, sin(x + sin(uT*0.11)*0.7)), 22.0) + 0.6*pow(max(0.0, sin(x*0.53 + 1.9 + sin(uT*0.07))), 26.0);
  gl_FragColor = vec4(uC, s*smoothstep(0.0, 0.45, vUv.y)*0.18*uA*(uLw.x + 0.9*uLw.y)); }`;
  const FX = { ember:["E", [1, .55, .22]], dust:["D", [1, .85, .6]], motes:["D", [1, .95, .7]], spores:["D", [1, .9, .45]], snow:["S", [.95, .97, 1]], bubbles:["B", [.85, .97, 1]],
    plankton:["P", [.8, .95, .85]], rust:["R", [1, .55, .25]], vent:["V", [.9, .95, .9]], haze:["M", [.6, .35, .25]], mist:["M", [.75, .85, .75]], frost:["M", [.9, .95, 1]], rays:["Y", [.85, 1, .9]] };
  // диск Луны — из карты NASA, которой пользуется станция «Луна» (вид с Земли), 256 px
  let MT = null; function moonTex(base){ if (!MT){ MT = new THREE.TextureLoader().load(base + "moon.webp"); MT.minFilter = THREE.LinearFilter; MT.generateMipmaps = false; } return MT; }
  function build(id, base){
    const C = BIO_PIMG[id]; if (!C) return null;
    const grp = new THREE.Group(), disp = [], U = Object.assign({ uT:{ value:0 }, uA:{ value:0 }, uPR:{ value:Math.min(2, devicePixelRatio || 1) } }, BLIGHT.U), SK = BIO_SKY[id] || {}, WX = BIO_WX[id] || null;
    const st = { ok:false, dep:null, dw:0, dh:0, rect:null, par:new THREE.Vector2() };
    const mk = (vs, fs, uni, o) => { const m = new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, uni), transparent: true, depthWrite: false, depthTest: false }, o || {})); disp.push(m); return m; };
    const ld = new THREE.TextureLoader(), tI = ld.load(base + id + ".webp", () => { st.ok = true; amb(); }), tD = new THREE.Texture();
    // карта сцены <id>_m.webp: три серых кадра друг под другом — глубина, небо, поверхность воды; собираем их в R, G, B одной текстуры
    { const di = new Image(); di.onload = () => { const w = di.naturalWidth, h = di.naturalHeight/3 | 0, c = document.createElement("canvas"); c.width = w; c.height = h*3; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(di, 0, 0);
        const D = x.getImageData(0, 0, w, h*3).data, O = new Uint8Array(w*h*4), n = w*h; for (let i = 0; i < n; i++){ const y = n - (i/w | 0)*w - w + i % w; O[y*4] = D[i*4]; O[y*4 + 1] = D[(i + n)*4]; O[y*4 + 2] = D[(i + 2*n)*4]; O[y*4 + 3] = 255; }
        st.dep = D; st.dw = w; st.dh = h; tD.image = { data:O, width:w, height:h }; tD.isDataTexture = true; tD.flipY = false; tD.needsUpdate = true; st.md = true; }; di.src = base + id + "_m.webp"; }
    // v145: уменьшенная копия картинки 64 px — средний цвет вокруг существа (подстройка его света под окружение)
    function amb(){ try { const im = tI.image, w = 64, h = Math.max(8, Math.round(64*im.height/im.width)), c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); st.col = x.getImageData(0, 0, w, h).data; st.cw = w; st.ch = h; } catch (e){} }
    [tI, tD].forEach(t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; disp.push(t); });
    const IU = { uTex:{ value:tI }, uDep:{ value:tD }, uPar:{ value:st.par }, uWl:{ value:C.wl || 0 }, uK:{ value:.022 }, uAR:{ value:C.ar || 3168/1344 }, uR:{ value:new THREE.Vector4(0, 0, 1, 1) }, uHz:{ value:1 - (SK.hz || .5) }, uSun:{ value:new THREE.Vector2(SK.sun != null ? SK.sun : .5, .03) }, uMoon:{ value:new THREE.Vector4(SK.mu != null ? SK.mu : SK.sun > .5 ? SK.sun - .30 : (SK.sun || .5) + .26, 0, .030*(SK.m || 1), SK.h && id !== "hadean" ? 1 : 0) },
      uMoonT:{ value:null }, uFlow:{ value:{ archean:0, hadean:0, snowball:0, carboniferous:0, bm_deep:0 }[id] != null ? 0 : 1 }, uAur:{ value:SK.aur || 0 }, uEmis:{ value:id === "hadean" ? 1 : 0 }, uFire:{ value:0 }, uWaveK:{ value:1 }, uImp:{ value:new THREE.Vector3(0, 0, 0) }, uFloor:{ value:{ jurassic:0, cretaceous:0, bm_ocean:0, bm_deep:0, paleogene:.35, neogene:.35 }[id] != null ? { paleogene:.35, neogene:.35 }[id] || 0 : 1 }, uRain:{ value:0 }, uWind:{ value:0 }, uCur:{ value:new THREE.Vector2(-9, -9) }, uCurK:{ value:0 },
      uLi:{ value:[0, 1, 2, 3, 4].map(k => new THREE.Vector3(...((SK.li || [])[k] || [0, 0, 0]))) } };
    IU.uMoon.value.y = IU.uHz.value + (1 - IU.uHz.value)*.54; IU.uMoonT.value = moonTex(base);
    const img = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mk(VS, FI, IU)); img.renderOrder = -20; grp.add(img); disp.push(img.geometry);
    const R = (s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; })(id.length*97);
    const fx = [];
    for (const f of C.fx){ const [k, col] = FX[f] || []; if (!k || (k === "Y" && C.wl)) continue;   // v214: лучи под водой рисует сама картина
      if (k === "M" || k === "Y"){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mk(VS, k === "M" ? FM : FR, { uC:{ value:new THREE.Vector3(...col) }, uK:{ value:fx.length } }, k === "Y" ? { blending: THREE.AdditiveBlending } : {})); m.renderOrder = k === "Y" ? -15 : 5; grp.add(m); disp.push(m.geometry); fx.push({ k, f, o:m }); continue; }
      const n = { E:260, D:90, S:420, B:200, P:130, R:220, V:160 }[k], P = new Float32Array(n*3), aS = new Float32Array(n), aPh = new Float32Array(n);
      for (let i = 0; i < n; i++){ aS[i] = R(); aPh[i] = R(); P[i*3] = R(); P[i*3 + 1] = R(); P[i*3 + 2] = R(); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P.slice(), 3)); g.setAttribute("aS", new THREE.BufferAttribute(aS, 1)); g.setAttribute("aPh", new THREE.BufferAttribute(aPh, 1)); disp.push(g);
      const kind = { D:0, P:0, B:1, V:1, S:2, R:2, E:3 }[k], o = new THREE.Points(g, mk(VP, FP, { uC:{ value:new THREE.Vector3(...col) }, uWp:{ value:k === "P" ? 1 : 0 }, uFa:{ value:k === "P" || k === "D" ? .62 : 1 }, uK:{ value:kind }, uY0:{ value:0 }, uY1:{ value:1 } }, { blending: THREE.AdditiveBlending }));
      o.frustumCulled = false; o.renderOrder = 6; grp.add(o); fx.push({ k, f, o, P }); }
    // погода: одна плоскость поверх сцены, рисуется, только пока погода идёт
    const wxK = WX ? { rain:0, storm:0, dust:1, snow:2, meteor:3 }[WX.k] : 0, WU = { uWx:{ value:0 }, uFl:{ value:0 }, uK:{ value:wxK }, uAs:{ value:C.ar || 3168/1344 } };
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mk(VS, FW, WU)); wm.renderOrder = 2000; wm.visible = false; grp.add(wm); disp.push(wm.geometry);
    // глубина в точке картинки (u, v сверху) → 0…1, ближе = больше
    const depthAt = (u, v) => { if (!st.dep) return .5; const x = Math.min(st.dw - 1, Math.max(0, u*st.dw | 0)), y = Math.min(st.dh - 1, Math.max(0, v*st.dh | 0)); return st.dep[(y*st.dw + x)*4]/255; };
    // раскладка: картинка «вписывается с обрезкой» в область сцены (на телефоне — над карточкой), с запасом под параллакс
    // раскладка: плоскость закрывает весь экран; картинка — прямоугольник внутри неё. ПК: ширина ≈ ширина экрана, при открытом тексте
    // правый край прижат к краю экрана (левая часть уходит под текст), при свёрнутом — по центру; сверху и снизу — мягкое продолжение в темноту.
    // Телефон: картинка во всю высоту области сцены, палец водит её вбок. fold: 0 — текст открыт, 1 — свёрнут; left — правый край текста (доля ширины).
    function layout(cam, port, Z, pan, fold, left, tilt, zoom){
      const un = (x, y) => new THREE.Vector3(x, y, .5).unproject(cam).sub(cam.position).normalize();
      const at = (x, y) => { const d = un(x, y), t = (Z - cam.position.z)/d.z; return cam.position.clone().addScaledVector(d, t); };
      const a = at(-1, -1), b = at(1, 1), rw = b.x - a.x, rh = b.y - a.y, A = C.ar || 3168/1344;
      img.scale.set(rw*1.02, rh*1.02, 1); img.position.set((a.x + b.x)/2, (a.y + b.y)/2, Z);
      let W, H, cx, cy;
      if (port){ const bo = BARE.own; H = rh*(.48 + .47*fold + .08*fold*bo);   /* v222: без текста — во весь экран */ W = H*A; cx = (a.x + b.x)/2 + (W - rw)*.5*(pan || 0); cy = (b.y - rh*.235)*(1 - fold) + ((a.y + b.y)/2 + rh*.035*(1 - bo))*fold; }
      else { // ПК: картинка крупно (чуть выше экрана), курсор водит по ней: у левого края виден левый край картины, у правого — правый
        H = rh*1.12; W = H*A; if (W < rw*1.15){ W = rw*1.15; H = W/A; } W *= 1 + (zoom || 0); H *= 1 + (zoom || 0);
        const L = a.x + rw*(left || 0)*(1 - fold), xl = L + W/2, xr = b.x - W/2, t = ((pan || 0) + 1)/2;
        cx = xl + (xr - xl)*t; cy = (a.y + b.y)/2 + (H - rh)*.5*(tilt || 0); }
      const pw = rw*1.02, ph = rh*1.02, px0 = img.position.x - pw/2, py0 = img.position.y - ph/2;
      IU.uR.value.set((cx - W/2 - px0)/pw, (cy - H/2 - py0)/ph, W/pw, H/ph);
      const r = st.rect = { x0: cx - W/2, y1: cy + H/2, W, H, Z };
      const wly = C.wl ? r.y1 - C.wl*H : r.y1 - H;
      { const y0 = wly, y1 = r.y1 + H*.03; wm.scale.set(W, y1 - y0, 1); wm.position.set(cx, (y0 + y1)/2, Z + 2.6); WU.uAs.value = W/(y1 - y0); }
      for (const F of fx){
        if (F.k === "M" || F.k === "Y"){ const wet = F.k === "Y" && C.wl && C.wl < .5 || F.f === "rays" && C.wl;
          const y0 = F.k === "Y" ? (wet ? r.y1 - H : wly) : (C.wl ? wly : r.y1 - H*.95), y1 = F.k === "Y" ? (wet ? wly : r.y1) : y0 + H*(F.f === "haze" ? .55 : .3);
          F.o.scale.set(W, Math.abs(y1 - y0), 1); F.o.position.set(cx, (y0 + y1)/2, Z + .1); continue; }
        const wet = F.k === "B" || F.k === "P" && C.wl || F.k === "V" || F.k === "R" && C.wl, y0 = wet ? r.y1 - H : (C.wl ? wly : r.y1 - H), y1 = wet ? (C.wl ? wly : r.y1) : F.k === "D" ? y0 + (r.y1 - y0)*.62 : r.y1;   // пылинки — у земли, не в небе
        const P = F.P, pos = F.o.geometry.attributes.position, A2 = pos.array, vx = C.vent;
        for (let i = 0; i < P.length/3; i++){ A2[i*3] = F.k === "V" && vx ? r.x0 + (vx[0] + (P[i*3] - .5)*.03)*W : r.x0 + P[i*3]*W; A2[i*3 + 1] = y0 + P[i*3 + 1]*(y1 - y0); A2[i*3 + 2] = Z + .3 + P[i*3 + 2]*2.5; }
        pos.needsUpdate = true; const u = F.o.material.uniforms; u.uY0.value = F.k === "V" && vx ? r.y1 - vx[1]*H : y0; u.uY1.value = y1; }
      return r;
    }
    grp.visible = false;
    // средний цвет окна картинки вокруг (u, v сверху), радиус — в долях ширины; null, пока картинка не загружена
    const colorAt = (u, v, rad) => { if (!st.col) return null; const w = st.cw, h = st.ch, cx = u*w, cy = v*h, rx = Math.max(1, rad*w), ry = Math.max(1, rad*w);
      let r = 0, g = 0, bl = 0, n = 0;
      for (let y = Math.max(0, cy - ry | 0); y <= Math.min(h - 1, cy + ry | 0); y++) for (let x = Math.max(0, cx - rx | 0); x <= Math.min(w - 1, cx + rx | 0); x++){ const i = (y*w + x)*4; r += st.col[i]; g += st.col[i + 1]; bl += st.col[i + 2]; n++; }
      return n ? [r/n/255, g/n/255, bl/n/255] : null; };
    return { grp, C, st, img: true, IU, wxOn: false, WX, ext: null, depthAt, colorAt, dep: tD, tex: tI, kPar: IU.uK, layout,
      toWorld(u, v){ const r = st.rect; return r ? [r.x0 + u*r.W, r.y1 - v*r.H] : [0, 0]; },
      shift(u, v){ const r = st.rect; if (!r) return [0, 0]; const d = depthAt(u, v); return [st.par.x*(d - .3)*IU.uK.value*r.W, st.par.y*(d - .3)*IU.uK.value*r.H]; },
      update(T, A, px, py, dt){ U.uT.value = T; U.uA.value = A*(st.ok ? 1 : 0); st.par.set(px, py); grp.visible = U.uA.value > .004;
        const w = WU.uWx, k = Math.min(1, (dt || .016)*.55); if (this.ext){ const V = this.ext; WU.uK.value = 4; w.value = V.em; WU.uFl.value = Math.min(1, V.fire + V.gold*.5); wm.visible = V.em > .003; IU.uFire.value = V.fire; IU.uWaveK.value = V.wave; IU.uRain.value = 0; this.wxV = 0; return; }
        if (WU.uK.value === 4){ WU.uK.value = wxK; w.value = 0; IU.uFire.value = 0; IU.uWaveK.value = 1; IU.uImp.value.z = 0; } w.value += ((this.wxOn ? 1 : 0) - w.value)*k; if (!this.wxOn && w.value < .003) w.value = 0; wm.visible = w.value > .003;
        const wet = wxK === 0 ? w.value : 0; IU.uRain.value = wet; IU.uWind.value = w.value*(wxK === 3 ? 0 : 1); this.wxV = w.value; },
      dispose(){ disp.forEach(d => d.dispose()); } };
  }
  return { build, has: id => !!BIO_PIMG[id] };
})();

