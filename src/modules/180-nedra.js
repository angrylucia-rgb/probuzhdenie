/* ---------- v228–230: «Погружение к ядру» — движок слоёв ----------
   Сцены недр рассчитаны заранее в Blender (tools/nedra): лучи, преломление, дымка. Сюда приходят опорные кадры вдоль пути камеры:
   слои света отдельными картинками (e = √(x/(1+x))) и точная глубина. Сетка раздвигает кадр по глубине обратно в пространство,
   поэтому камера правда летит, а свет остаётся живым: фонарь водят и гасят, жар дышит. Лучей в кадре нет.
   Океан и дно — картинки Люсии: рыбы и кашалот вырезаны и плывут, дым идёт по карте потоков, глубина дна — от нейросети.
   Нижняя мантия — настоящий расчёт конвекции (tools/nedra/conv3d.py, lowrm.py). Море железа у границы ядра считает шейдер: вихри вращают рисунок течений, гладь отражает рассчитанный потолок. */
const NEDRA = (() => {
  const MW = { p:"", tx:1.0588, ty:.59558, cx:-.2541, cy:0 }, MP = c => ({ p:"p", tx:.42, ty:.74667, cx:c[0], cy:c[1] }), PIC = { p:"", tx:1.05, ty:.45, cx:0, cy:0, pic:1 };
  const M = NEDRA_META, ONE = { keys:[0], pose:[[0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]] };
  // hi/lo — цвет перехода у нижней и верхней границы слоя (общий с соседом); без цвета слой растворяется
  const SC = {
    7:{ id:"nd-ocean", kind:"water", f:{ a:"a", b:"b", i:"f", w:"w" }, set:{ w:PIC, p:PIC }, ...ONE, glow:[.33, .30], lo:null, hi:[.0010, .0030, .0070], tm:1 },
    8:{ id:"nd-dno", kind:"dno", solo:true, t:["c", "m"], near:.4, far:90, set:{ w:PIC, p:PIC }, ...ONE, s0:-1, s1:1, k:[2, 2], glow:[.38, .05], lo:[.0010, .0030, .0070], hi:[.0030, .0018, .0010], tm:1, off:s => [s*.12, s < 0 ? -s*1.05 : -s*.42, s < 0 ? -s*1.5 : -s*1.15] },
    9:{ id:"nd-crust", kind:"crust", t:["l", "u", "h"], near:.4, far:90, set:{ w:MW, p:MP([.03, -.22]) }, keys:M.crust.keys, pose:M.crust.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.05, -.20], lo:[.0030, .0018, .0010], hi:[.34, .062, .009], heat:1, lamp:.72, dust:[.16, .15, .13] },
    10:{ id:"nd-mantle", kind:"mantle", t:["h", "l"], near:.4, far:90, set:{ w:MW, p:MP([.03, -.40]) }, keys:M.mantle.keys, pose:M.mantle.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[0, -.137], lo:[.34, .062, .009], hi:[.44, .17, .035], heat:.76, lamp:1, film:"nd-mantle", dust:[.10, .11, .10] },
    11:{ id:"nd-zone", kind:"zone", t:["h", "l", "u"], near:.4, far:90, set:{ w:MW, p:MP([.05, -.30]) }, keys:M.zone.keys, pose:M.zone.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.02, -.10], lo:[.44, .17, .035], hi:[.050, .018, .012], heat:1.5, lamp:.62, film:"nd-zone", dust:[.08, .11, .18] },
    12:{ id:"nd-lower", kind:"lower", t:["h"], near:.4, far:90, set:{ w:MW, p:MP([.27, -.30]) }, keys:M.lower.keys, pose:M.lower.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.30, .10], lo:[.050, .018, .012], hi:[.40, .085, .012], heat:.92, lamp:0, film:"nd-lower", dust:[.03, .02, .02] },
    13:{ id:"nd-core", kind:"core", t:["h"], near:.4, far:400, set:{ w:{ ...MW, cy:.04 }, p:MP([.10, -.38]) }, keys:M.core.keys, pose:M.core.pose, s0:-2, s1:2, k:[4.2, 4.2], glow:[.06, -.01], lo:[.40, .085, .012], hi:[.80, .60, .38], heat:.82, lamp:0, dust:[.05, .02, .01] },
    14:{ id:"nd-icore", kind:"icore", t:["h"], near:.4, far:200, set:{ w:{ ...MW, cy:.06 }, p:MP([.08, -.30]) }, keys:M.icore.keys, pose:M.icore.pose, s0:-2, s1:3, k:[4.2, 4.6], glow:[.06, .06], lo:[.80, .60, .38], hi:[1.05, .86, .62], heat:.80, lamp:0, off:(s, S) => [0, 0, S.dv*.75] },
    15:{ id:"nd-iron", kind:"iron", live:true, set:{ w:{ p:"", tx:1.9, ty:.62, cx:-.55, cy:0 }, p:MP([0, -.30]) }, ...ONE, glow:[0, 0], lo:[1.05, .86, .62], hi:null, heat:0, lamp:0 },
    // v232: ветка «Биосфера» — те же слои, глубина сдвинута на 20: 29 — подстилка глазами муравья, 30 — почва глазами клеща
    27:{ id:"nd-krona", kind:"wood", sp:"krona", solo:true, t:["c", "n", "m"], near:.4, far:90, set:{ w:PIC, p:PIC }, ...ONE, s0:-1, s1:1, k:[2, 2], glow:[.30, .10], lo:null, hi:null, tm:1, off:s => [s*.10, s*-.22, -s*.62] },
    28:{ id:"nd-stvol", kind:"wood", sp:"stvol", solo:true, t:["c", "n", "m"], near:.4, far:90, set:{ w:PIC, p:PIC }, ...ONE, s0:-1, s1:1, k:[2, 2], glow:[.36, -.08], lo:null, hi:null, tm:1, off:s => [s*.08, s*-.10, -s*.42] },
    29:{ id:"nd-litter", kind:"litter", t:["h", "l", "u"], near:.4, far:130, set:{ w:{ ...MW, cy:.10 }, p:MP([.14, -.24]) }, keys:M.litter.keys, pose:M.litter.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.17, .12], lo:null, hi:[.012, .006, .003], heat:1.12, lamp:1.7, film:"nd-litter", dust:[.34, .36, .20] },
    30:{ id:"nd-roots", kind:"roots", t:["h", "l", "u"], near:.4, far:130, set:{ w:{ ...MW, cy:.02 }, p:{ p:"p", tx:.46, ty:.81778, cx:.14, cy:-.20 } }, keys:M.roots.keys, pose:M.roots.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.10, .02], lo:[.012, .006, .003], hi:[.0016, .0010, .0008], heat:.80, lamp:1, dust:[.20, .15, .10] },
    // v233: 31 — поверхность корня глазами бактерии. Камера мелко дрожит: молекулы воды толкают всё живое — броуновское движение ●
    31:{ id:"nd-bact", kind:"bact", t:["h", "l", "u"], near:.4, far:170, set:{ w:{ ...MW, cy:.06 }, p:{ p:"p", tx:.44, ty:.78222, cx:.15, cy:-.22 } }, keys:M.bact.keys, pose:M.bact.pose, s0:-2, s1:3, k:[4.4, 4.7], glow:[.16, .14], lo:[.0016, .0010, .0008], hi:[.0010, .0020, .0026], heat:1.25, lamp:1.35, film:"nd-bact", dust:[.10, .13, .14],
      off:() => { const t = reduce ? 0 : U.time.value, k = reduce ? 0 : .022, f = (a, b) => Math.sin(t*a + b) + .7*Math.sin(t*a*2.13 + b*3) + .5*Math.sin(t*a*3.71 + b*7); return [f(1.9, .3)*k, f(1.6, 2)*k*.6, f(2.2, 4.1)*k]; } } };
  const S = { a:0, lamp:1, film:0, filmT:0, uv:0, dive:0, dv:0, stop:0, spin:1, qp:-1, qs:-1, free:0, cold:0, sig:0, sigT:0, quo:0, tree:0, soft:0, on:false, L:0 }; let st = null; const G = {};
  const DEC = `vec3 dc(vec3 e){ vec3 q = min(e*e, vec3(0.9985)); return q/(1.0 - q); } float h11(float n){ return fract(sin(n*91.345)*47453.5453); } float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    float vn2(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.0 - 2.0*f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }`;
  const VS = `attribute vec2 aU; uniform sampler2D tD; uniform mat3 uR; uniform vec3 uC; uniform vec4 uF; uniform vec2 uZ; varying vec2 vU; varying float vL; varying vec3 vP;
    void main(){ vec4 t = texture2D(tD, aU); float d = (floor(t.r*255.0 + 0.5)*4.0 + floor(t.g*3.0 + 0.5))/1023.0; vL = uZ.x + (uZ.y - uZ.x)*d; vU = aU;
      vec2 g = aU*2.0 - 1.0; g *= 1.0 + 0.35*step(0.9930, abs(g)); vec3 r = normalize(vec3(uF.z + g.x*uF.x, uF.w + g.y*uF.y, -1.0)); vP = uC + uR*r*exp(vL); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.0); }`;
  const FH = `uniform sampler2D t0, t1, t2; uniform float uT, uHk, uLk, uW, uUv, uSg, uNt; uniform vec4 uWv; uniform vec2 uPtr, uRes; varying vec2 vU; varying float vL; varying vec3 vP; ${DEC}
    float breath(float d){ return 1.0 + 0.20*sin(uT*0.55 + d*0.33) + 0.08*sin(uT*0.91 + vP.x*0.5 + vP.y*0.4); }                  // жар дышит: медленная волна идёт из глубины к зрителю
    float spot(float k){ vec2 q = (gl_FragCoord.xy/uRes - uPtr)*vec2(uRes.x/uRes.y, 1.0); return exp(-dot(q, q)*k); }`;
  // вес пикселя: растянутые места и края кадра почти не голосуют, если соседний опорный кадр видит это место лучше
  const FT = `void main(){ float w = uW; if (w < 1.0){ float g = length(vec2(dFdx(vL), dFdy(vL)))/max(1.0e-6, max(length(vec2(dFdx(vU.x), dFdy(vU.x))), length(vec2(dFdx(vU.y), dFdy(vU.y))))); vec2 e = min(vU, 1.0 - vU); w = max(w, 0.0006)*mix(1.0, 0.02, smoothstep(22.0, 55.0, g))*mix(0.01, 1.0, smoothstep(0.0, 0.06, min(e.x, e.y))); }
      float d = exp(vL); vec3 c = shade(d);
      if (uWv.y + uWv.w > 0.002){ float l = dot(c, vec3(0.33)), p = (d - uWv.x)/(0.35 + 0.16*uWv.x), s = (d - uWv.z)/(0.35 + 0.16*uWv.z); c += (c*2.2 + vec3(1.0, 0.72, 0.34)*(0.05 + 0.5*l))*uWv.y*exp(-p*p) + (c*1.8 + vec3(0.36, 0.62, 1.0)*(0.06 + 0.6*l))*uWv.w*exp(-s*s); }      // «Удар»: волна высвечивает камень по пути
      gl_FragColor = vec4(c*w, w); }`;
  const ADD = { transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor };
  const SH = {
    mantle:`vec3 shade(float d){ return dc(texture2D(t0, vU).rgb)*uHk*breath(d) + dc(texture2D(t1, vU).rgb)*uLk*(0.42 + 1.35*spot(7.0))*(0.55 + 0.45*smoothstep(1.5, 4.0, d)); }`,
    // лампа · ультрафиолет: минералы светятся сами, а где-то глубоко внизу — жар
    crust:`vec3 shade(float d){ vec3 l = dc(texture2D(t0, vU).rgb), u = dc(texture2D(t1, vU).rgb), h = dc(texture2D(t2, vU).rgb); float s = spot(6.0);
      return l*uLk*(0.20 + 1.5*s) + u*uUv*(0.62 + 0.75*s)*(0.94 + 0.06*sin(uT*1.3 + vP.x*2.0 + vP.y)) + h*uHk*breath(d); }`,
    // синяя друза: жар снизу, фонарь за курсором; «вода» — свечение из толщи кристаллов ○
    zone:`vec3 shade(float d){ vec3 h = dc(texture2D(t0, vU).rgb), l = dc(texture2D(t1, vU).rgb), u = dc(texture2D(t2, vU).rgb); float s = spot(5.5);
      return h*uHk*breath(d) + l*uLk*(0.34 + 1.25*s) + u*uUv*(0.55 + 0.9*s)*(0.86 + 0.14*sin(uT*0.9 + vP.x*1.1 + vP.y*0.7 + vP.z)); }`,
    // лес: солнце сквозь листья чуть переливается, как под кронами; ночью светятся грибница и шляпки
    litter:`vec3 shade(float d){ vec3 h = dc(texture2D(t0, vU).rgb), l = dc(texture2D(t1, vU).rgb), u = dc(texture2D(t2, vU).rgb); float s = spot(5.5), sw = 1.0 + 0.10*sin(uT*0.31 + vP.x*0.16) + 0.06*sin(uT*0.53 + vP.y*0.11 + vP.x*0.07);
      vec3 n = (h*0.06 + l*0.30)*vec3(0.30, 0.55, 1.0); return h*uHk*sw*(0.94 + 0.22*s) + l*uLk*(0.80 + 0.55*s) + uNt*n*(0.30 + 1.3*s) + uUv*(u*(0.72 + 0.28*sin(uT*0.7 + vP.x*0.5 + vP.y*0.3))); }`,
    // крона и ствол: рассвет и ночь одной раскладки; карта t2 — туман (R), листва (G), вода (B)
    wood:`vec3 pic(vec2 u){ u = clamp(u, vec2(0.001), vec2(0.999)); vec3 a = pow(texture2D(t0, u).rgb, vec3(2.2)); return uNt < 0.002 ? a : mix(a, pow(texture2D(t1, u).rgb, vec3(2.2))*vec3(0.50, 0.60, 0.78), uNt); }
      vec3 shade(float d){ vec3 m = texture2D(t2, vU).rgb; vec2 u = vU; float gu = 0.55 + 0.45*sin(uT*0.23 + vU.x*4.0); u.x += m.g*gu*(0.0013*sin(uT*1.15 + vU.x*38.0 + vU.y*19.0) + 0.0005*sin(uT*2.6 + vU.y*70.0)); u.y += m.g*gu*0.0009*sin(uT*1.35 + vU.x*52.0);
        if (m.b > 0.01){ float z = 1.0/(0.10 + 0.62 - vU.y); vec2 q = vec2((vU.x - 0.78)*z*7.0, z*3.2); float r1 = length(q - vec2(-0.6, 10.5)), w = 0.55*sin(q.y*3.1 + uT*0.9 + sin(q.x*1.7 + uT*0.5)) + 0.45*sin(r1*7.0 - uT*2.1)*exp(-r1*0.32); u += m.b*vec2(0.0011, 0.0034)*w; }
        vec3 c; if (m.r > 0.01){ // туман течёт: две фазы одного сдвига сменяют друг друга
          float p1 = fract(uT*0.045), p2 = fract(p1 + 0.5); vec2 f = vec2(0.030, 0.003); vec3 a = pic(u - f*(p1 - 0.5)), b = pic(u - f*(p2 - 0.5)); c = mix(pic(u), mix(a, b, abs(p1*2.0 - 1.0)), m.r); c *= 1.0 + m.r*0.16*(vn2(vec2(vU.x*9.0 - uT*0.05, vU.y*26.0)) - 0.5); } else c = pic(u);
        if (m.b > 0.01){ float g = vn2(vec2(vU.x*90.0 + uT*0.4, vU.y*150.0 - uT*0.7)); c += m.b*c*1.2*smoothstep(0.72, 0.95, g); }
        float s = spot(6.0); c *= mix(1.0, 0.92 + 0.22*s, 1.0 - uNt); c *= mix(1.0, 0.80 + 1.7*s, uNt); return c; }`,
    // грибница: в карте t2 — время прихода сигнала (R/G) и сама нить (G); импульсы бегут от корня наружу
    roots:`vec3 shade(float d){ vec3 h = dc(texture2D(t0, vU).rgb), l = dc(texture2D(t1, vU).rgb); float s = spot(5.0); vec3 c = h*uHk*breath(d*0.5)*(0.82 + 0.40*s) + l*uLk*(0.55 + 1.25*s);
      if (uUv > 0.002){ vec3 m = dc(texture2D(t2, vU).rgb); float g = clamp(m.g, 0.0, 1.0), a = clamp((m.r/max(m.g, 0.02) - 0.18)/0.54, 0.0, 1.0), q = 0.0; for (int i = 0; i < 4; i++){ float x = uSg - float(i)*0.62 - a; q += x < 0.0 ? exp(-x*x*1800.0) : exp(-x*9.0); } c += g*uUv*(vec3(1.0, 0.70, 0.30)*q*7.0 + vec3(0.16, 0.11, 0.055)); }
      return c; }`,
    // кворум: в карте t2 — когда волна согласия дойдёт до клетки (R/G) и сама клетка (G); включившись, клетки светятся дальше ○
    bact:`vec3 shade(float d){ vec3 h = dc(texture2D(t0, vU).rgb), l = dc(texture2D(t1, vU).rgb); float s = spot(5.0); vec3 c = h*uHk*(0.88 + 0.28*s) + l*uLk*(0.55 + 1.20*s);
      if (uUv > 0.002){ vec3 m = dc(texture2D(t2, vU).rgb); float g = clamp(m.g, 0.0, 1.0), a = m.r/max(m.g, 0.02), x = uSg - a, on = smoothstep(0.0, 0.07, x), fr = exp(-(x - 0.035)*(x - 0.035)*420.0); float sh = 0.10 + 2.6*dot(h + l, vec3(0.34)); c += g*uUv*sh*(vec3(0.03, 0.80, 0.40)*on*(0.40 + 0.14*sin(uT*1.6 - a*26.0)) + vec3(0.55, 1.0, 0.40)*fr*0.95); }
      return c; }`,
    lower:`vec3 shade(float d){ return dc(texture2D(t0, vU).rgb)*uHk*(1.0 + 0.10*sin(uT*0.42 + d*0.22) + 0.04*sin(uT*0.8 + vP.x*0.4)); }`,
    icore:`vec3 shade(float d){ vec3 c = dc(texture2D(t0, vU).rgb); float l = dot(c, vec3(0.3, 0.55, 0.15)); c *= mix(0.42, 1.25, smoothstep(0.05, 1.1, l)); return c*uHk*(1.0 + 0.05*sin(uT*0.35 + d*0.1)); }`,
    core:`vec3 shade(float d){ return dc(texture2D(t0, vU).rgb)*uHk*(0.6 + 0.4*breath(d*0.4)); }`,
    dno:`uniform vec3 uVn[5]; vec3 pic(vec2 u){ vec3 c = texture2D(t0, u).rgb; return pow(c, vec3(2.2)); }
      vec3 shade(float d){ vec3 m = texture2D(t1, vU).rgb; vec2 u = vU; u.x += m.b*0.0022*sin(uT*1.1 + vU.x*46.0 + vU.y*30.0)*(1.0 + 0.4*sin(uT*0.37)); u.y += m.b*0.0012*sin(uT*0.9 + vU.x*60.0);
        vec3 c; if (m.r > 0.004){ // дым: две фазы одного потока сменяют друг друга; сдвиг не заходит за жерло
          float sp = 0.085, p1 = fract(uT*0.16), p2 = fract(p1 + 0.5), L = m.g*0.5; vec2 cu = vec2(vn2(vU*vec2(26.0, 11.0) + vec2(0.0, -uT*0.55)) - 0.5, vn2(vU*vec2(24.0, 12.0) + vec2(7.0, -uT*0.5)) - 0.5)*m.r;
          float d1 = sp*p1*L/(L + 0.05), d2 = sp*p2*L/(L + 0.05); vec3 a = pic(u - vec2(cu.x*0.010*(0.4 + p1), d1 + cu.y*0.012*p1)), b = pic(u - vec2(cu.x*0.010*(0.4 + p2), d2 + cu.y*0.012*p2)); c = mix(pic(u), mix(a, b, abs(p1*2.0 - 1.0)), m.r); } else c = pic(u);
        float s = spot(5.5), e = min(min(vU.x, 1.0 - vU.x)*2.33, min(vU.y, 1.0 - vU.y)); vec3 o = c*uLk*(0.20 + 1.9*s); o += c*vec3(0.05, 0.10, 0.16)*0.35;
        float off = 1.0 - uLk; for (int i = 0; i < 5; i++){ vec2 q = (vU - uVn[i].xy)*vec2(2.33, 1.0)/uVn[i].z; float r = dot(q, q); o += vec3(1.0, 0.20, 0.045)*(exp(-r*9.0)*0.34 + exp(-r*1.1)*0.035)*(0.8 + 0.2*sin(uT*1.7 + float(i)*2.0))*off*(0.35 + 2.0*dot(c, vec3(0.4)) + 0.4); }
        return o*smoothstep(0.0, 0.07, e); }` };
  // искры и пыль: летят из глубины мимо камеры, прячутся за предметами
  const PV = `attribute vec4 aS; uniform float uT, uPx, uDn; uniform vec3 uEye, uAx; varying float vA, vK; void main(){ float sp = (0.35 + aS.w*0.55)*uDn, z = mod(aS.z*46.0 + uT*sp, 46.0); vec3 p = uEye + uAx*(44.0 - z); vec3 r1 = normalize(cross(uAx, vec3(0.31, 0.17, 0.93))), r2 = cross(uAx, r1); float an = aS.x*6.2832 + uT*0.07*(aS.w - 0.5), r = mix(0.5, 3.6, sqrt(aS.y)); p += r1*(cos(an)*r + 0.25*sin(uT*0.4 + aS.x*40.0)) + r2*(sin(an)*r + 0.25*cos(uT*0.33 + aS.y*50.0));
      vec4 m = viewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*m; float d = max(0.3, -m.z); gl_PointSize = clamp(uPx*(0.010 + 0.016*aS.w*aS.w)/d, 1.0, uPx*0.012); vA = smoothstep(0.7, 2.2, d)*smoothstep(44.0, 26.0, d)*(0.35 + 0.65*pow(0.5 + 0.5*sin(uT*(0.6 + aS.w) + aS.x*60.0), 2.0)); vK = smoothstep(2.0, 26.0, d); }`;
  const PF = `uniform float uHk, uLk, uHot; uniform vec3 uDs; varying float vA, vK; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; vec3 c = uDs*uLk + mix(vec3(0.30, 0.09, 0.02), vec3(3.2, 1.15, 0.28), vK)*uHk*uHot; gl_FragColor = vec4(c*vA*(1.0 - r)*(1.0 - r), 1.0); }`;
  // проявка: AgX для рассчитанных сцен, мягкое плечо для фотографий; марево у жара, виньетка; поверх — запись «ускоренного времени»
  const SF = `uniform sampler2D tS, tV; uniform float uA, uT, uV, uAs, uBl, uTm, uSh, uEg, uTp; uniform vec3 uEc; uniform vec2 uG, uFx; uniform vec4 uVm; varying vec2 vUv; float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    vec3 agx(vec3 v){ v = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104)*v; v = clamp((log2(max(v, vec3(1.0e-10))) + 12.47393)/16.5, 0.0, 1.0); vec3 a = v*v, b = a*a;
      v = 15.5*b*a - 40.14*b*v + 31.96*b - 6.868*a*v + 0.4298*a + 0.1191*v - 0.00232; v = pow(max(v, vec3(0.0)), vec3(1.25)); float l = dot(v, vec3(0.2126, 0.7152, 0.0722)); v = l + (v - l)*1.25;
      return clamp(mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116)*v, 0.0, 1.0); }
    vec3 soft(vec3 c){ vec3 k = max(c - 0.6, vec3(0.0)); c = min(c, vec3(0.6)) + 0.4*(1.0 - exp(-k/0.4)); return pow(c, vec3(1.0/2.2)); }
    vec3 fk(vec2 u){ vec4 q = texture2D(tS, u); vec3 c = q.rgb/max(q.a, 1.0e-5); return c/(1.0 + c); }      // сглаживание краёв шаров (FXAA)
    vec4 fxaa(vec2 u){ const vec3 L = vec3(0.3, 0.6, 0.1); vec3 m = fk(u), a = fk(u + uFx*vec2(-1.0)), b = fk(u + uFx*vec2(1.0, -1.0)), c = fk(u + uFx*vec2(-1.0, 1.0)), d = fk(u + uFx); float M = dot(m, L), A = dot(a, L), B = dot(b, L), C = dot(c, L), D = dot(d, L), mn = min(M, min(min(A, B), min(C, D))), mx = max(M, max(max(A, B), max(C, D)));
      vec2 r = vec2(-((A + B) - (C + D)), (A + C) - (B + D)); float q = max((A + B + C + D)*0.03125, 0.0078); r = clamp(r/(min(abs(r.x), abs(r.y)) + q), vec2(-8.0), vec2(8.0))*uFx; vec3 e = 0.5*(fk(u - r/6.0) + fk(u + r/6.0)), f = e*0.5 + 0.25*(fk(u - r*0.5) + fk(u + r*0.5)); float F = dot(f, L); vec3 o = F < mn || F > mx ? e : f; return vec4(o/max(vec3(0.02), 1.0 - o), 1.0); }
    void main(){ vec2 g = (vUv - uG)*vec2(uAs, 1.0); float r = length(g), sh = exp(-r*r*22.0)*0.00045*uSh; vec2 u = vUv + sh*vec2(sin(vUv.y*90.0 - uT*2.3) + sin(vUv.y*47.0 + uT*1.7), cos(vUv.x*80.0 + uT*1.9));
      vec4 hs = texture2D(tS, u); if (uFx.x > 0.0) hs = fxaa(u); vec3 h = hs.rgb/max(hs.a, 1.0e-5)*(1.0 + uBl); h = mix(h, uEc, uEg); vec3 c = uTm > 0.5 ? soft(h) : agx(h); if (uV > 0.001){ vec3 v = texture2D(tV, uVm.xy + vUv*uVm.zw).rgb; c = mix(c, v, uV); }
      vec2 q = vUv - 0.5; c *= 1.0 - 0.42*smoothstep(0.30, 0.80, length(q*vec2(1.0, 0.86))); c *= mix(1.0 - uTp, 1.0, smoothstep(1.02, 0.80, vUv.y)); c += (h21(gl_FragCoord.xy*0.31 + fract(uT)) - 0.5)*0.011; gl_FragColor = vec4(c, uA); }`;

  /* ---- общее для всех сцен ---- */
  function make(){
    const LOW = mobile || (navigator.deviceMemory && navigator.deviceMemory < 4), gx = LOW ? 256 : 512, gy = LOW ? 144 : 288;
    const u = { uT:U.time, uHk:{ value:1 }, uLk:{ value:1 }, uUv:{ value:0 }, uSg:{ value:-1 }, uNt:{ value:0 }, uWv:{ value:new THREE.Vector4() }, uPtr:{ value:new THREE.Vector2(.65, .5) }, uRes:{ value:new THREE.Vector2(1, 1) } };
    const grid = (a, b) => { a--; b--; const n = (a + 1)*(b + 1), uv = new Float32Array(n*2), ix = new Uint32Array(a*b*6); let k = 0; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++){ uv[k++] = (i + .5)/(a + 1); uv[k++] = (j + .5)/(b + 1); } k = 0;
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++){ const p = j*(a + 1) + i, q = p + a + 1; ix[k++] = p; ix[k++] = p + 1; ix[k++] = q; ix[k++] = q; ix[k++] = p + 1; ix[k++] = q + 1; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute("aU", new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
    const cam = new THREE.PerspectiveCamera(60, 1, .1, 600); cam.matrixAutoUpdate = false;
    const n = LOW ? 160 : 380, aS = new Float32Array(n*4); for (let i = 0; i < n*4; i++) aS[i] = Math.random(); const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n*3), 3)); pg.setAttribute("aS", new THREE.BufferAttribute(aS, 4)); pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const pu = { uT:U.time, uHk:u.uHk, uLk:u.uLk, uPx:{ value:900 }, uDn:{ value:1 }, uHot:{ value:1 }, uDs:{ value:new THREE.Vector3() }, uEye:{ value:new THREE.Vector3() }, uAx:{ value:new THREE.Vector3(0, 0, -1) } }, pts_ = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms:pu, vertexShader:PV, fragmentShader:PF, ...ADD })); pts_.frustumCulled = false;
    const s3 = new THREE.Scene(); s3.add(pts_);
    const rt = new THREE.WebGLRenderTarget(8, 8, { type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:true, stencilBuffer:false });
    const uQ = { tS:{ value:rt.texture }, tV:{ value:null }, uA:{ value:0 }, uT:U.time, uV:{ value:0 }, uAs:{ value:1 }, uBl:{ value:0 }, uTm:{ value:0 }, uFx:{ value:new THREE.Vector2() }, uSh:{ value:1 }, uTp:{ value:0 }, uEg:{ value:0 }, uEc:{ value:new THREE.Vector3() }, uG:{ value:new THREE.Vector2(.6, .4) }, uVm:{ value:new THREE.Vector4(0, 0, 1, 1) } };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms:uQ, transparent:true, depthTest:false, depthWrite:false, vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader:SF })); quad.frustumCulled = false; quad.renderOrder = -98; quad.visible = false;
    return { J:SHC.job(renderer, [[s3, cam]]), u, pts:pts_, pu, s3, cam, rt, uQ, quad, GW:grid(gx, gy), GP:grid(gy, gx), LOW, set:null };
  }
  /* ---- своя часть каждой сцены: собирается, когда она рядом ---- */
  function build(L){ if (G[L]) return G[L]; const F = SC[L], g = G[L] = { F }; if (F.kind === "water") g.W = NDWATER(st, DEC); else if (F.live) g.W = NDIRON(st, DEC); else {
      const extra = F.kind === "dno" ? { uVn:{ value:[[.6875, .738, .10], [.731, .725, .075], [.620, .525, .075], [.507, .632, .06], [.847, .570, .05]].map(v => new THREE.Vector3(...v)) } } : {};
      const side = () => { const own = { t0:{ value:null }, t1:{ value:null }, t2:{ value:null }, tD:{ value:null }, uR:{ value:new THREE.Matrix3() }, uC:{ value:new THREE.Vector3() }, uF:{ value:new THREE.Vector4() }, uZ:{ value:new THREE.Vector2() }, uW:{ value:1 } };
        const mt = o => new THREE.ShaderMaterial(Object.assign({ uniforms:Object.assign({}, st.u, extra, own), vertexShader:VS, fragmentShader:FH + SH[F.kind] + FT, extensions:{ derivatives:true }, side:THREE.DoubleSide, blending:THREE.NoBlending }, o)); return { own, mt }; };
      const A = g.A = side(), B = g.B = side(); const SUM = { ...ADD, blendSrcAlpha:THREE.OneFactor, depthFunc:THREE.LessEqualDepth }; g.mA = new THREE.Mesh(st.GW, A.mt()); g.mY = new THREE.Mesh(st.GW, A.mt({ colorWrite:false })); g.mC = new THREE.Mesh(st.GW, A.mt(SUM)); g.mZ = new THREE.Mesh(st.GW, B.mt({ colorWrite:false })); g.mB = new THREE.Mesh(st.GW, B.mt(SUM));
      g.ms = [g.mA, g.mY, g.mC, g.mZ, g.mB]; g.ms.forEach(m => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.geometry = st.set === "p" && !F.set.p.pic ? st.GP : st.GW; }); g.s1 = new THREE.Scene(); g.s2 = new THREE.Scene(); g.s0 = new THREE.Scene(); g.s1.add(g.mA); g.s0.add(g.mY, g.mC); g.s2.add(g.mZ, g.mB); g.mY.renderOrder = g.mZ.renderOrder = 0; g.mC.renderOrder = g.mB.renderOrder = 1; if (F.kind === "core") g.sea = NDSEA(st, DEC, T => loadOne("nd-core-env", T)); if (F.kind === "icore") g.snow = NDSNOW(st, st.LOW); if (F.sp) g.les = NDLES(st, DEC, F.sp); if (F.kind === "bact") g.bac = NDBAC(st); }
    const list = []; if (g.W) list.push([g.W.scene, st.cam]); else { list.push([g.s1, st.cam], [g.s0, st.cam], [g.s2, st.cam]); if (g.sea) list.push(...g.sea.scenes.map(s => [s, st.cam])); if (g.snow) list.push([g.snow.scene, st.cam]); if (g.les) list.push([g.les.scene, st.cam]); if (g.bac) list.push([g.bac.scene, st.cam]); } g.J = SHC.job(renderer, list); return g; }

  /* ---- картинки: сперва место остановки, потом — путь ---- */
  const q = { run:0, l:[] }, TEX = {}, up_ = [];                       // up_ — готовые картинки ждут своей очереди в видеопамять: по одной за кадр
  // картинку берём файлом: из файла браузер разжимает, режет и переворачивает её в фоне, и в видеопамять она уходит без заминки
  const BO = { imageOrientation:"flipY", premultiplyAlpha:"none", colorSpaceConversion:"none" };
  // размер WebP — из заголовка: VP8, VP8L или VP8X
  const dims = v => { const t = v.getUint32(12); if (t === 0x56503820) return [v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383]; if (t === 0x5650384c){ const b = v.getUint32(21, true); return [(b & 16383) + 1, (b >> 14 & 16383) + 1]; } return [(v.getUint32(24, true) & 0xffffff) + 1, (v.getUint32(27, true) >>> 0 & 0xffffff) + 1]; };
  const file = async u => { const r = await fetch(u); if (!r.ok) throw 0; const b = await r.blob(), [w, h] = dims(new DataView(await b.slice(0, 32).arrayBuffer())); return { b, w, h }; };
  const plain = u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok({ im, w:im.naturalWidth, h:im.naturalHeight }); im.onerror = no; im.src = u; });
  function slow(o, i, n){ if (n < 2) return o.im; const c = document.createElement("canvas"); c.width = o.w; c.height = o.h/n; c.getContext("2d").drawImage(o.im, 0, -i*o.h/n); return c; }
  const cut = (o, i, n) => o.b ? createImageBitmap(o.b, 0, i*o.h/n, o.w, o.h/n, BO).catch(() => (o.p = o.p || plain(o.u.includes("#") ? URL.createObjectURL(o.b) : o.u)).then(z => slow(z, i, n))) : Promise.resolve(slow(o, i, n));
  function pump(){ while (q.run < 4 && q.l.length){ const j = q.l.shift(); q.run++; (j.raw ? split(j.u) : window.createImageBitmap && window.fetch ? file(j.u).catch(() => plain(j.u)) : plain(j.u)).then(o => { q.run--; o.u = j.u; j.f(o); pump(); }, () => { q.run--; if (++j.n < 3) setTimeout(() => { q.l.push(j); pump(); }, 900*j.n); pump(); }); } }
  const put = (im, i, n, f) => cut(im, i, n).then(b => up_.push(() => f(b)));
  const tex = (im, near, wrap) => { const t = new THREE.Texture(im); t.premultiplyAlpha = false; if (window.ImageBitmap && im instanceof ImageBitmap) t.flipY = false; if (near){ t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } else { t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } if (wrap) t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; renderer.initTexture(t); if (im.close) setTimeout(() => im.close(), 0); return t; };
  const get = (nm, f) => { q.l.push({ u:"maps/" + nm + ".webp", n:0, f }); pump(); };
  function loadOne(nm, f){ get(nm, im => put(im, 0, 1, b => f(tex(b, false, true)))); }
  // глубины всех кадров сцены лежат одной стопкой: грузим раз, дальше режем
  const DP = {}; function deep(b, f){ const d = DP[b] || (DP[b] = { w:[] }); if (d.im) return f(d.im); d.w.push(f); if (d.w.length === 1) get(b + "-d", im => { d.im = im; d.w.splice(0).forEach(g => g(im)); }); }
  // кадры пути, кроме остановки, лежат связкой: файлы WebP подряд, границы видны из их заголовков (tools/nedra/join.py)
  const RS = {}; function rest(b, j, f){ const d = RS[b] || (RS[b] = { w:[] }); const go = () => { const v = d.v[j], u = d.u + "#" + j; file2(v).then(o => { o.u = u; f(o); }, () => { const s = URL.createObjectURL(v); plain(s).then(o => { o.u = s; f(o); }); }); }; if (d.v) return go(); d.w.push(go); if (d.w.length > 1) return; q.l.push({ u:"maps/" + b + "-r.webp", n:0, raw:1, f:x => { d.u = x.u; d.v = x.v; d.w.splice(0).forEach(g => g()); } }); pump(); }
  const split = async u => { const r = await fetch(u); if (!r.ok) throw 0; const b = await r.blob(), v = []; let a = 0; while (a + 12 < b.size){ const h = new DataView(await b.slice(a, a + 12).arrayBuffer()), n = h.getUint32(4, true) + 8; if (h.getUint32(0) !== 0x52494646) throw 0; v.push(b.slice(a, a + n, "image/webp")); a += n + (n & 1); } return { v }; };
  const file2 = async b => { if (!window.createImageBitmap) throw 0; const [w, h] = dims(new DataView(await b.slice(0, 32).arrayBuffer())); return { b, w, h }; };
  function want(F, k, V){ const id = F.id + V + k; if (TEX[id]) return TEX[id]; if (F.live) return TEX[id] = { n:0, ok:true, F }; const o = TEX[id] = { n:0, ok:false, F }, b = F.id + V; let need = 0;
    const slot = nm => { need++; return im => { if (o.gone){ if (im.close) im.close(); return; } o[nm] = tex(im, nm === "tD"); if (++o.n === need) o.ok = true; }; };
    if (F.f) for (const [nm, c] of Object.entries(F.f)){ const f = slot(nm); get(b + "-" + c, im => put(im, 0, 1, f)); }
    else if (F.solo) for (const [c, nm] of [["d", "tD"], ...F.t.map((c, i) => [c, "t" + i]), ...(F.sp ? [["x", "tx"]] : [])]){ const f = slot(nm); get(b + "-" + c + k, im => put(im, 0, 1, f)); }
    else { const L = F.t.filter(c => c !== "u"), fd = slot("tD"), fs = L.map(c => slot("t" + F.t.indexOf(c))); deep(b, im => put(im, F.keys.indexOf(k), F.keys.length, fd)); { const f = im => L.forEach((c, i) => put(im, i, L.length, fs[i])); if (k) rest(b, F.keys.filter(q => q).indexOf(k), f); else get(b + "-s0", f); } if (!k && L.length < F.t.length){ const f = slot("t" + F.t.indexOf("u")); get(b + "-u" + k, im => put(im, 0, 1, f)); } }
    return o; }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), up = new THREE.Vector3(), rt_ = new THREE.Vector3(), fw = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const mat = (p, m) => m.set(p[4], p[5], p[6], 0, p[7], p[8], p[9], 0, p[10], p[11], p[12], 0, 0, 0, 0, 1);
  const bind = (X, F, i, C, o) => { const p = F.pose[i], w = X.own; w.t0.value = o.t0; w.t1.value = o.t1 || o.t0; w.t2.value = o.t2 || o.t0; w.tD.value = o.tD; w.uC.value.set(p[1], p[2], p[3]); w.uR.value.set(p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11], p[12]); w.uF.value.set(C.tx, C.ty, C.cx, C.cy); w.uZ.value.set(Math.log(F.near), Math.log(F.far)); };
  let ms = 0, mx_ = 0, my_ = 0, lk = 1, uv = 0, vis = 0, still = 0, cur = null;

  /* ---- запись «ускоренного времени» ---- */
  const V = { el:null, tx:null, ok:false, k:0, set:"" };
  function film(on){ const F = cur; if (!on){ S.film = 0; return; } if (!F || !F.film) return;
    const key = F.film + st.set; if (V.el && V.set !== key){ V.el.pause(); V.el.remove(); V.tx.dispose(); V.el = null; V.ok = false; V.k = 0; }
    if (!V.el){ const e = V.el = document.createElement("video"); V.set = key; V.ok = false; e.muted = true; e.playsInline = true; e.setAttribute("playsinline", ""); e.preload = "auto"; const p = "film/" + F.film + (st.set === "p" ? "p" : "");
      for (const [x, t] of [["-av1.mp4", 'video/mp4; codecs="av01.0.05M.08"'], [".mp4", 'video/mp4; codecs="avc1.64001f"']]){ const s = document.createElement("source"); s.src = p + x; s.type = t; e.appendChild(s); }
      V.tx = new THREE.VideoTexture(e); V.tx.minFilter = V.tx.magFilter = THREE.LinearFilter; e.addEventListener("playing", () => { V.ok = true; }); e.addEventListener("error", () => { S.film = 0; }, true); st.uQ.tV.value = V.tx; }
    S.film = 1; V.el.currentTime = 0; const pr = V.el.play(); if (pr) pr.catch(() => { S.film = 0; }); }

  const pick = D => { if (D > 15 && D < 16.5) return 15; let b = 0, bd = .62; for (const k in SC){ const d = Math.abs(D - k); if (d < bd){ bd = d; b = +k; } } return b; };
  // картинки остановки — заранее, ещё на подходе и до того, как построен мир Земли
  const drop = far => { for (const id in TEX){ const o = TEX[id]; if (!far(o.F)) continue; o.gone = true; for (const k in o) if (o[k] && o[k].isTexture) o[k].dispose(); delete TEX[id]; } };
  const LV = F => { for (const k in SC) if (SC[k] === F) return +k; };
  const near = D => { if (up_.length) up_.shift()(); if (Math.random() < .02) drop(F => Math.abs(LV(F) - D) > 3.1);      // дальние сцены не держат видеопамять: из кэша вернутся быстро
     for (const k in SC) if (D - k > -2.6 && D - k < 1.2) want(SC[k], SC[k].f ? "" : 0, SC[k].set[W/H < .8 ? "p" : "w"].p);
     for (const k in SC) if (!SC[k].f && Math.abs(D - k) < 1.15 && TEX[SC[k].id + SC[k].set[W/H < .8 ? "p" : "w"].p + 0]?.ok) for (const q of SC[k].keys) want(SC[k], q, SC[k].set[W/H < .8 ? "p" : "w"].p); };      // остальной путь — ещё на подходе
  const hide = () => { if (st) st.quad.visible = false; S.a = 0; S.on = false; if (S.film) film(0); return 0; };
  return { S, SC, G, near, get quad(){ if (!st) st = make(); return st.quad; }, film, get el(){ return V; },
    lamp(on){ S.lamp = on ? 1 : 0; },
    // D — глубина, wD — она же с «остановками» (warp), a — видимость мира Земли
    update(D, wD, a, px, py, portrait, dt){
      if (!st) return 0; const L = pick(D), F = SC[L]; S.L = L; cur = F; if (!F || a < .01) return hide();
      const set = W/H < .8 ? "p" : "w", C = F.set[set]; if (st.set !== set){ st.set = set; for (const k in G) if (G[k].ms && !SC[k].set.p.pic) G[k].ms.forEach(m => m.geometry = set === "p" ? st.GP : st.GW); if (S.film) film(0); }
      for (const k in SC) if (Math.abs(D - k) < 1.3 && !G[k]){ build(+k); break; }                // по одной сцене за кадр
      const o0 = want(F, F.f ? "" : 0, C.p), g = G[L]; if (!o0.ok || !g || !g.J.step(5) || !st.J.step(5) || g.sea && !g.sea.ready()) return hide();
      if (!F.f && (Math.abs(D - L) < .6 || still > 1.2)) for (const k of F.keys) want(F, k, C.p); still += dt;
      const dl = D - L, e = wD - L, o = (F.lo ? 1 : smooth(-.60, -.40, dl))*(F.hi || L === 15 ? 1 : 1 - smooth(.42, .60, dl)); vis += (o - vis)*Math.min(1, dt*9); S.a = Math.min(o, vis + .02)*a; S.on = S.a > .5 && Math.abs(dl) < .25;
      const ed = dl < 0 ? F.lo ? smooth(-.36, -.50, dl) : 0 : F.hi ? smooth(.36, .50, dl) : 0, ec = dl < 0 ? F.lo : F.hi; st.uQ.uEg.value = ed; if (ec) st.uQ.uEc.value.set(...ec);
      if (S.film && (Math.abs(dl) > .10 || !F.film)) film(0);
      const lv = S.film && V.ok && V.el && V.el.readyState >= 2 ? 1 : 0; V.k += (lv - V.k)*(1 - Math.exp(-dt*2.6)); if (V.k < .002) V.k = 0; S.filmT = V.el && V.el.duration ? V.el.currentTime/V.el.duration : 0;
      const hold = 1 - smooth(0, .5, V.k + (S.film ? .25 : 0)), dr = (coarse ? .5 : 1)*hold; mx_ += (px*dr - mx_)*Math.min(1, dt*3); my_ += (py*dr - my_)*Math.min(1, dt*3);
      if (Math.abs(dl) > .05 && (L < 20 || L > 29)) S.uv = 0; if (S.film && S.uv) S.uv = 0; if (Math.abs(dl) > .3){ S.stop = 0; S.free = 0; S.cold = 0; S.sig = 0; S.quo = 0; S.lamp = 1; if (dl < 0 || L !== 7) S.dive = 0; }
      S.dv += (Math.max(S.dive, L === 7 ? smooth(.04, .34, dl) : L === 14 ? smooth(.10, .42, dl) : 0) - S.dv)*(1 - Math.exp(-dt*(dl > .05 ? 4 : .75))); S.spin += ((S.stop ? 0 : 1) - S.spin)*(1 - Math.exp(-dt*.55));
      let s = 0;
      if (!g.W){ s = e < 0 ? e*F.k[0] : e*F.k[1]; s += (reduce || F.keys.length < 2 ? 0 : .10*(.5 - .5*Math.cos(U.time.value*.13)))*hold*(1 - smooth(.02, .2, Math.abs(e))); if (S.force != null) s = S.force; s = clamp(s, F.s0, F.s1);
        // пока крайние кадры пути не пришли, камера не уходит дальше готовых
        if (F.keys.length > 1){ let a = 0, b = 0; for (const q of F.keys) if (TEX[F.id + C.p + q]?.ok){ a = Math.min(a, q); b = Math.max(b, q); } a = a <= F.s0 ? F.s0 : a - .3; b = b >= F.s1 ? F.s1 : b + .5; const e2 = 1 - Math.exp(-dt*2.4); g.b0 = g.b0 == null ? a : a > g.b0 ? a : g.b0 + (a - g.b0)*e2; g.b1 = g.b1 == null ? b : b < g.b1 ? b : g.b1 + (b - g.b1)*e2; s = clamp(s, g.b0, g.b1); }
        // какие кадры готовы: A — последний позади камеры, B — первый впереди
        const K = F.keys; let ia = -1, ib = -1; for (let i = 0; i < K.length; i++){ const t = TEX[F.id + C.p + K[i]]; if (!t || !t.ok) continue; if (K[i] <= s + 1e-4) ia = i; else { ib = i; break; } } if (ia < 0){ ia = ib; ib = -1; }
        const sa = K[ia], w = ib >= 0 ? smooth(.14, .88, (s - sa)/(K[ib] - sa)) : 0; bind(g.A, F, ia, C, TEX[F.id + C.p + K[ia]]); g.useB = w > .004; if (g.useB){ bind(g.B, F, ib, C, TEX[F.id + C.p + K[ib]]); g.B.own.uW.value = w*.9999; g.A.own.uW.value = (1 - w)*.9999; } else g.A.own.uW.value = 1; }
      ms = s; const K = F.keys, P = F.pose; let j = 0; while (j < K.length - 2 && s > K[j + 1]) j++; const p0 = P[j], p1 = P[Math.min(j + 1, K.length - 1)], f = K.length > 1 ? clamp((s - K[j])/(K[j + 1] - K[j]), 0, 1) : 0; qa.setFromRotationMatrix(mat(p0, m4)); qb.setFromRotationMatrix(mat(p1, m4)); qa.slerp(qb, f);
      // камера: между опорными точками пути, с лёгким сдвигом за курсором
      const mk = C.pic ? .55 : 1; rt_.set(1, 0, 0).applyQuaternion(qa); up.set(0, 1, 0).applyQuaternion(qa); fw.set(0, 0, -1).applyQuaternion(qa); v3.set(p0[1] + (p1[1] - p0[1])*f, p0[2] + (p1[2] - p0[2])*f, p0[3] + (p1[3] - p0[3])*f).addScaledVector(rt_, mx_*.15*mk).addScaledVector(up, -my_*.10*mk); if (F.off){ const q3 = F.off(s, S); v3.x += q3[0]; v3.y += q3[1]; v3.z += q3[2]; }
      qb.setFromAxisAngle(up, mx_*.016*mk); qa.premultiply(qb); qb.setFromAxisAngle(rt_, my_*.010*mk); qa.premultiply(qb); st.cam.matrixWorld.compose(v3, qa, one); st.cam.matrixWorldInverse.copy(st.cam.matrixWorld).invert(); st.pu.uEye.value.copy(v3); st.pu.uAx.value.copy(fw);
      // кадр: окно внутри картинки, с запасом по краям; на телефоне широкая картинка занимает верх экрана, над карточкой
      const z = 1.06, asp = W/H; let hy = C.ty/z, hx = hy*asp, cx = C.cx, cy = C.cy; if (hx > C.tx/z){ hx = C.tx/z; hy = hx/asp; }
      if (set === "p"){ if (C.pic){ hy = C.ty*1.72; hx = hy*asp; cy = C.ty/1.03 - hy; cx = clamp(F.glow[0], -C.tx/z + hx, C.tx/z - hx); } } else { const rm = C.tx/z - hx; cx = clamp(F.glow[0] - hx*.30, C.cx - rm, C.cx + rm); cy = C.cy; }
      const n = .1; st.cam.projectionMatrix.makePerspective((cx - hx)*n, (cx + hx)*n, (cy + hy)*n, (cy - hy)*n, n, 600); st.cam.projectionMatrixInverse.copy(st.cam.projectionMatrix).invert(); st.win = [cx, cy, hx, hy];
      const Q = st.uQ; Q.uVm.value.set((cx - hx - C.cx + C.tx)/(2*C.tx), (cy - hy - C.cy + C.ty)/(2*C.ty), hx/C.tx, hy/C.ty); Q.uG.value.set(.5 + (F.glow[0] - cx)/(2*hx), .5 + (F.glow[1] - cy)/(2*hy)); Q.uAs.value = asp; Q.uTm.value = F.tm || 0; Q.uTp.value = L === 7 ? .74*(1 - S.dv) : L === 27 ? .74 : L === 28 ? .55 : .25; Q.uSh.value = L === 10 || L === 13 ? 1 : L === 12 ? .5 : 0;
      if (S.sig || S.quo){ S.sigT += dt; if (S.sig && S.sigT > 15) S.sig = 0; } else S.sigT = 0; if (S.film) S.quo = 0; st.u.uSg.value = L === 30 ? S.sigT*.21 - .05 : L === 31 ? S.sigT*.115 - .03 : -1;
      const uvT = (L === 9 || L === 11 || L > 20 && L < 30) && S.uv || L === 30 && S.sig || L === 31 && S.quo ? 1 : 0; uv += (uvT - uv)*(1 - Math.exp(-dt*2.6)); lk += (S.lamp*(1 - (L === 9 || L === 29 ? uvT : L === 11 ? .72*uvT : L === 30 ? .6*uvT : L === 31 ? .45*uvT : 0)) - lk)*(1 - Math.exp(-dt*3.2));
      const wl = set === "p" ? 1.2 : 1, wh = set === "p" && L === 10 ? .72 : 1; st.u.uNt.value = L > 20 && L < 30 ? uv : 0; st.u.uUv.value = uv*(L === 11 ? .8 : L > 20 ? 1 : .55)*(1 - smooth(.10, .35, Math.abs(s))); st.u.uLk.value = (F.lamp ?? 1)*lk*(C.pic ? 1 : wl); st.u.uHk.value = (F.heat || 0)*wh*(L === 10 ? 1 + .28*(1 - lk) : L === 29 ? 1 - uv : L === 30 ? 1 - .72*uv : L === 31 ? 1 - .52*uv : 1);   // без фонаря глаза привыкают к темноте
      st.pu.uDs.value.set(...(F.dust || [0, 0, 0])); st.pu.uHot.value = L === 9 ? .10 : L > 20 ? .02 : 1; st.pu.uDn.value = L === 9 || L > 20 ? .35 : 1; g.dust = !!F.dust;
      { const w = st.u.uWv.value, f = q => q < 0 || q > 1.9 ? 0 : smooth(0, .12, q)*(1 - smooth(1.0, 1.9, q)), r = q => .5*Math.exp(Math.max(0, q)*2.9); w.set(r(S.qp), f(S.qp)*(reduce ? .4 : 1), r(S.qs), f(S.qs)*(reduce ? .4 : 1)); }      // S.qp, S.qs — секунды с прихода волн
      if (g.W) g.W.step(dt, { e:Math.min(0, e), so:1 - (1 - S.soft)*(1 - .5*smooth(.04, .9, dl)), s:S, T:U.time.value, win:st.win, tex:o0, lk, mx:mx_, my:my_, ptr:st.u.uPtr.value, port:set === "p" }); if (g.sea) g.sea.step(dt, S, TEX); if (g.snow) g.snow.step(dt, S); if (g.les){ g.les.set(o0.tx); g.les.step(dt); } if (g.bac) g.bac.step(dt);
      Q.uBl.value = L === 10 || L === 13 ? 1.6*smooth(.30, .55, dl) : 0; Q.uFx.value.set(L === 15 || L === 31 ? 1/st.rt.width : 0, 1/st.rt.height); Q.uV.value = V.k; Q.uA.value = S.a; st.quad.visible = S.a > .003; st.go = st.quad.visible && !(V.k > .997) && ed < .999; st.g = g; return S.a; },
    pre(){ if (!st || !st.go || !st.quad.visible) return; const v = renderer.getDrawingBufferSize(WAKE_SZ), k = Math.min(1, (st.LOW ? 1100 : 2200)/Math.max(v.x, v.y)), w = Math.max(8, Math.round(v.x*k)), h = Math.max(8, Math.round(v.y*k)), g = st.g; if (st.rt.width !== w || st.rt.height !== h) st.rt.setSize(w, h);
      st.u.uRes.value.set(w, h); st.pu.uPx.value = h; { const c = coarse && !touchOn, tx = c ? (st.set === "p" ? .55 : .68) : (mx + .5)/W, ty = c ? (st.set === "p" ? .74 : .5) : 1 - my/H; st.u.uPtr.value.x += (tx - st.u.uPtr.value.x)*.10; st.u.uPtr.value.y += (ty - st.u.uPtr.value.y)*.10; }
      const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; if (g.sea) g.sea.pre(); renderer.setRenderTarget(st.rt); renderer.setClearColor(0x000000, 0); renderer.clear();
      if (g.W) g.W.draw(st.cam, h); else { if (g.useB){ renderer.render(g.s0, st.cam); renderer.clearDepth(); renderer.render(g.s2, st.cam); } else renderer.render(g.s1, st.cam); if (g.sea) g.sea.draw(st.cam, h); if (g.snow) renderer.render(g.snow.scene, st.cam); if (g.les) renderer.render(g.les.scene, st.cam); if (g.bac) renderer.render(g.bac.scene, st.cam); } if (g.dust) renderer.render(st.s3, st.cam);
      renderer.setRenderTarget(old); renderer.setClearColor(0x05060c, 1); renderer.autoClear = ac; },
    dbg:() => ({ s:ms, L:S.L, set:st && st.set, a:S.a, vk:V.k, tex:Object.keys(TEX).filter(k => TEX[k].ok) }) };
})();
