/* ---------- v201: ткани — объёмный срез ----------
   Слой «Ткани» был последним из точек. Теперь это вырезанный блок: слева компактная кость, посередине надкостница, справа мышца.
   · Кость — «объёмная текстура»: рисунок считается по месту в пространстве, поэтому верх и боковые срезы сходятся сами.
     Остеоны ● — пластины вокруг канала с сосудами и нервом; между пластинами лакуны костных клеток; между остеонами — остатки старых.
   · Мышца — волокна с поперечными полосами (саркомеры ●), ядра у края ●, на срезе видны миофибриллы.
   · Погружение идёт внутрь канала центрального остеона: его стенки расходятся, и внутри уже видны нейроны (ZIN[1] = 20).
   Размеры частей относительно друг друга условны ○. */
const TIS_OS = [[-1.55, .35, .92, .25, .34], [-3.25, .95, .78, .17, 0], [-2.75, -1.05, .80, .18, .22], [-1.05, -1.55, .74, .16, 0], [-.05, -.55, .64, .15, .13], [-.22, 1.35, .62, .15, 0], [-1.75, 2.13, .66, -.15, 0],
  [-4.35, -.35, .62, .14, .10], [-4.1, -1.95, .66, .15, 0], [-2.3, -2.65, .64, .14, .10], [-.55, -2.9, .62, .14, 0], [-3.1, 1.98, .55, -.13, 0], [-4.5, 1.6, .5, .12, 0]];
function makeTissue(){
  const S = SOLID, V3 = (x, y, z) => new THREE.Vector3(x, y, z), add = (a, b, k) => S.mad(a, b, k === undefined ? 1 : k), g = new THREE.Group(), BOT = -3.5, FOG = { fog:[.050, .024, .020, 1], fogZ:[-16.5, -10.5] };
  const uOs = { value:TIS_OS.map(o => new THREE.Vector4(o[0], o[1], o[2], o[3])) }, NO = TIS_OS.length;
  // ---- кость ----
  const mB = S.mb(), CB = [.84, .74, .57], hf = (x, z) => .5 + .25*Math.sin(x*3.1 + z*2.3) + .25*Math.sin(x*5.7 - z*4.1);
  // контур блока: передний срез проходит через остеон — видно канал вдоль
  const out = []; { const zf = x => 2.10 + .20*Math.sin(1.7*x + .5) + .07*Math.sin(5*x), N = 90; for (let i = 0; i <= N; i++){ const x = -5.0 + 5.62*i/N; out.push([x, zf(x)]); } for (let i = 1; i <= 40; i++){ const t = i/40; out.push([.62 + .03*Math.sin(t*9), zf(.62) + (-3.6 - zf(.62))*t]); } for (let i = 1; i < 40; i++) out.push([.62 - 5.62*i/40, -3.6]); for (let i = 0; i <= 40; i++){ const t = i/40; out.push([-5.0 - .14*Math.sin(t*7), -3.6 + (zf(-5) + 3.6)*t]); } }
  const inside = (x, z) => { let c = false; for (let i = 0, j = out.length - 1; i < out.length; j = i++){ const a = out[i], b = out[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0])*(z - a[1])/(b[1] - a[1]) + a[0]) c = !c; } return c; };
  // верх: веер от середины к контуру — край совпадает со стенкой
  { const c0 = [-2.2, -.7], n = out.length; mB.grid(n - 1, 26, (u, v) => { const o = out[Math.round(u*(n - 1))], x = c0[0] + (o[0] - c0[0])*v, z = c0[1] + (o[1] - c0[1])*v, y = 1 - .05*Math.pow(v, 14); return [[x, y, z], [0, 1, 0], CB, [x, y, z, 0]]; });
    const nW = out.map((o, i) => { const a = out[(i + n - 1) % n], b = out[(i + 1) % n]; return S.nz([-(b[1] - a[1]), 0, b[0] - a[0]]); });
    mB.grid(n - 1, 30, (u, v) => { const i = Math.round(u*(n - 1)), o = out[i], y = .95 + (BOT - .95)*v, m = nW[i], k = .035*Math.sin(y*4.0 + o[0]*3) + .02*Math.sin(y*11 + o[1]*7); return [[o[0] + m[0]*k*v, y, o[1] + m[2]*k*v], m, CB, [o[0], y, o[1], 1]]; }); }
  TIS_OS.forEach((o, i) => { const [cx, cz, R, rc, h] = o; if (rc < 0) return; const P = (r, a, y) => [cx + Math.cos(a)*r, y, cz + Math.sin(a)*r];
    if (h){ mB.grid(56, 10, (u, v) => { const a = u*TAU, r = rc + (R - .012 - rc)*v, p = P(r, a, 1 + h - .05*Math.pow(v, 10) - .03*Math.pow(1 - v, 8)); return [p, [0, 1, 0], CB, [...p, 0]]; });
      mB.grid(56, 6, (u, v) => { const a = u*TAU, p = P(R - .012, a, .96 + (h - .01)*v + .01); return [p, [Math.cos(a), .05, Math.sin(a)], CB, [...p, 1]]; }); }
    if (inside(cx, cz)) mB.grid(40, 26, (u, v) => { const a = u*TAU, y = 1 + h - .02 + (BOT + .5 - 1 - h)*v, p = P(rc*(1 + .05*Math.sin(a*3 + y*2)), a, y); return [p, [-Math.cos(a), 0, -Math.sin(a)], CB, [p[0], y, p[2], 2]]; }); });
  const BFS = `
    float bd = 9.0, dd = 0.0, R = 1.0, rc = 0.1, id = 0.0, cut = 0.0; vec2 dc = vec2(0.0); for (int i = 0; i < ${NO}; i++){ vec2 e = x.xz - uOs[i].xy; float q = length(e), k = q - uOs[i].z; if (k < bd){ bd = k; dd = q; R = uOs[i].z; rc = abs(uOs[i].w); cut = step(uOs[i].w, 0.0); dc = e; id = float(i); } }
    float kd = x.w; bool hole = kd < 0.5 && dd < rc && cut < 0.5;
    float ln = 0.0, lac = 0.0, isl = step(bd, 0.0); vec3 lt = vec3(0.78, 0.69, 0.55), dk = vec3(0.62, 0.51, 0.38);
    if (kd > 1.5){ float gl = exp((x.y - 1.3)*0.75); c = mix(vec3(0.30, 0.13, 0.05), vec3(0.98, 0.70, 0.34), gl)*(0.78 + 0.34*fbm(x.xyz*vec3(9.0, 3.0, 9.0))); em = vec3(1.0, 0.58, 0.20)*(0.10 + 0.22*gl)*(id < 0.5 ? 1.25 : 0.8); wet = 0.45; sss = 0.8; }
    else {
      if (isl > 0.5){
        float wob = (vn(vec3(dc*5.0, x.y*2.0 + id*7.0)) - 0.5)*0.35, t = (dd - rc)/(R - rc), m = 7.0, k = max(0.0, t*m + wob), fr = fract(k), j = floor(k); float al2 = mod(j + id, 2.0);
        c = mix(dk, lt, 0.62 + 0.38*al2)*(0.92 + 0.16*vn(x.xyz*vec3(9.0, 3.0, 9.0)));
        float fw = fwidth(k); ln = smoothstep(0.5 - 0.055 - fw, 0.5 - 0.02 + fw*0.3, abs(fr - 0.5))*(1.0 - smoothstep(0.18, 0.60, fw));
        // лакуны: вытянутые вдоль пластин ячейки костных клеток, от них — тонкие канальцы
        float a = atan(dc.y, dc.x), n = 5.0 + floor(j)*5.0 + id, q = kd < 0.5 ? a/6.2831853*n : x.y*4.5, h1 = h21t(vec2(j + id*13.0, floor(q + j*0.37))), du = (fract(q + j*0.37) - 0.5 + (h1 - 0.5)*0.35)*(kd < 0.5 ? 6.2831853*dd/n : 0.2222), dv = (fr - 0.5)*(R - rc)/m;
        float la = (du/0.052)*(du/0.052) + (dv/0.0135)*(dv/0.0135); float lf = 1.0 - smoothstep(0.012, 0.034, fwidth(dd)); lac = (1.0 - smoothstep(0.55, 1.15, la))*step(0.22, h1)*lf; float cn = (1.0 - smoothstep(0.0, 0.10, abs(du)))*(0.5 + 0.5*sin(du*520.0 + j*2.0))*(1.0 - smoothstep(0.02, 0.09, abs(dv)))*(1.0 - smoothstep(0.004, 0.012, fwidth(du)));
        c = mix(c, vec3(0.34, 0.20, 0.11), max(ln*0.62, max(lac*0.88, cn*0.20)));
        float ce = 1.0 - smoothstep(0.0, 0.022, abs(bd)); c = mix(c, vec3(0.42, 0.27, 0.16), ce*0.75); ln = max(ln, ce);
        em = vec3(1.0, 0.56, 0.20)*exp(-(dd - rc)*(id < 0.5 ? 6.5 : 10.0))*(id < 0.5 ? 0.20 : 0.10);
        if (cut > 0.5 && dd < rc){ float s = sqrt(max(0.0, 1.0 - dd*dd/(rc*rc))); c = vec3(0.42, 0.20, 0.08)*(1.1 - 0.75*s); em = vec3(0.9, 0.42, 0.12)*0.10; ln = -2.5*s; lac = 0.0; }
      } else {
        // вставочные пластины — куски прежних остеонов: дуги разных направлений
        float s1 = vn(x.xyz*vec3(1.3, 0.4, 1.3) + 5.0), aa = floor(s1*5.0)*1.3; vec2 dr = vec2(cos(aa), sin(aa)); float k = dot(x.xz, dr)*9.0 + 1.6*sin(dot(x.xz, vec2(-dr.y, dr.x))*2.2) + (kd > 0.5 ? x.y*0.25 : 0.0), fw = fwidth(k); ln = smoothstep(0.38 - fw, 0.49, abs(fract(k) - 0.5))*(1.0 - smoothstep(0.16, 0.55, fw))*0.6; c = mix(dk, lt, 0.45 + 0.35*vn(x.xyz*4.0)); c = mix(c, vec3(0.42, 0.28, 0.17), ln*0.45);
        vec2 q = vec2(k*0.5, dot(x.xz, vec2(-dr.y, dr.x))*4.0 + x.y*2.0), f = fract(q) - 0.5; float h1 = h21t(floor(q)); lac = (1.0 - smoothstep(0.6, 1.1, dot(f*vec2(7.0, 3.6), f*vec2(7.0, 3.6))))*step(0.55, h1)*(1.0 - smoothstep(0.10, 0.34, fw)); c = mix(c, vec3(0.34, 0.20, 0.11), lac*0.85);
      }
      H = -ln*0.016 - lac*0.026 + fbm(x.xyz*vec3(11.0, 5.0, 11.0))*0.020; n = bumpN(n, H, 1.0); wet = 0.16; sss = 0.34;
      if (kd > 0.5) c *= mix(0.80, 1.0, smoothstep(${BOT.toFixed(1)}, 0.4, x.y))*(0.86 + 0.14*smoothstep(0.2, 0.7, fbm(vec3(x.x*9.0, x.y*1.2, x.z*9.0)))); em += c*vec3(0.20, 0.13, 0.07)*step(0.5, kd);
      c *= mix(0.60, 1.0, smoothstep(-3.5, -9.5, vP.z)); em *= mix(0.7, 1.0, smoothstep(-3.5, -9.5, vP.z));
    }
    if (hole) discard;`;
  g.add(S.mesh(mB.geo(), S.mat({ side:THREE.DoubleSide, ...FOG, u:{ uOs }, decl:`uniform vec4 uOs[${NO}]; float h21t(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }`, fs:BFS }), -1.4));
  // ---- сосуды и нервы каналов ----
  const mV = S.mb(), GO = [1, .72, .30], RE = [.74, .12, .11], BL = [.25, .29, .58], ZF = x => 2.10 + .20*Math.sin(1.7*x + .5) + .07*Math.sin(5*x);
  TIS_OS.forEach((o, i) => { const [cx, cz, , rc, h] = o; if (rc < 0 || !inside(cx, cz)) return; const top = 1 + h, big = i === 0, run = (off, r, col, y1, ty) => { const p = [], w = big ? .70 : .46; for (let j = 0; j <= 44; j++){ const t = j/44, y = BOT + .5 + (y1 - BOT - .5)*t, a = off + (y - y1)*.8; p.push([cx + Math.cos(a)*rc*w, y, cz + Math.sin(a)*rc*w]); } const q = p[44], R = rc*r;
      mV.tube(p, R, col, t => [t*7 + i, ty, i, 0], { sides:big ? 20 : 9, cap:!big });
      // ровный срез: у сосуда — стенка и просвет, у нерва — пучки волокон
      if (big) mV.grid(28, 8, (u, v) => { const a = u*TAU, d = ty === 2 ? .78 + .34*Math.pow(.5 + .5*Math.cos(a*5)*Math.sin(v*9), 2) : v > .74 ? .85 : .16; return [[q[0] + Math.cos(a)*R*v, q[1] + (ty === 2 ? .02 : v > .74 ? .008 : -.05)*(1 - v*v), q[2] + Math.sin(a)*R*v], [0, 1, 0], col.map(c => c*d), [7 + i, ty, i, 1]]; }); };
    run(0, big ? .19 : .30, RE, top - (big ? .10 : .30), 0); run(2.1, big ? .22 : .34, BL, top - (big ? .13 : .32), 1); run(4.2, big ? .17 : .22, GO, top + (big ? -.05 : h ? .20 : .08), 2); });
  // передний срез: продольный канал остеона, от него — поперечные каналы (Фолькмана) к соседям
  { const xc = -1.75, w = (x, y, k) => [x, y, ZF(x) + (k || .03)], wig = (y, a) => a*Math.sin(y*2.3) + a*.6*Math.sin(y*5.1 + 1); const L = (pts, r, col, ty) => mV.tube(pts, r, col, t => [t*6, ty, 20, 0], { sides:9 });
    const col = (x0, dx, r, c, ty, y1) => { const p = []; for (let j = 0; j <= 50; j++){ const y = BOT + .15 + (y1 - BOT - .15)*j/50; p.push(w(x0 + dx + wig(y + dx*9, .022), y)); } L(p, r, c, ty); };
    const br = (xa, ya, xb, yb, r, c, ty, sg) => { const p = []; for (let j = 0; j <= 30; j++){ const t = j/30, x = xa + (xb - xa)*t; p.push(w(x, ya + (yb - ya)*t + sg*.16*Math.sin(t*Math.PI) + .03*Math.sin(t*14), .028)); } L(p, r, c, ty); };
    for (const [x0, k] of [[xc, 1], [-3.85, .8], [-.12, .8]]){ col(x0, 0, .052*k, GO, 2, x0 === xc ? 1.05 : .9); col(x0, .075*k, .034*k, RE, 0, .9); col(x0, -.075*k, .036*k, BL, 1, .9); }
    br(xc, .05, -3.85, .32, .036, GO, 2, 1); br(xc, -1.35, -3.85, -1.05, .034, GO, 2, -1); br(xc, -.35, -.12, -.10, .036, GO, 2, 1); br(xc, -2.05, -.12, -1.75, .034, GO, 2, -1); br(xc, -.42, -.12, -.17, .020, RE, 0, 1); br(xc, -1.42, -3.85, -1.12, .020, RE, 0, -1); br(-3.85, -.3, -4.9, -.05, .026, GO, 2, 1); br(-3.85, -2.2, -4.9, -2.4, .026, GO, 2, -1); br(-.12, -.9, .55, -.75, .026, GO, 2, 1); }
  // ---- мышца: пучок волокон, срезанный ступенями ----
  const mM = S.mb(), FB = [], RF = .445; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) FB.push([1.42 + c*.90 + (r % 2 ? .45 : 0), .62 - r*.79, [.7, 1.35, 1.95, 2.45, 2.85][r] + .22*Math.sin(c*2.1 + r), r*5 + c]);
  const fp = (f, z) => [f[0] + .10*Math.sin(z*.55 + f[0]), f[1] + .10*Math.sin(z*.7 + 1) - .030*Math.max(0, z + 1)*Math.max(0, z + 1), z];
  FB.forEach(f => { const [x0, y0, ze, id] = f, z0 = -4.6, SG = 22, nz = 70, sh = (a, k) => 1 + .035*Math.sin(a*3 + id) + .025*Math.sin(a*5 + id*2 + k*.6);
    mM.grid(SG, nz, (u, v) => { const a = u*TAU, z = z0 + (ze - z0)*v, p = fp(f, z), r = RF*sh(a, z)*(1 - .035*Math.pow(v, 30)); return [[p[0] + Math.cos(a)*r, p[1] + Math.sin(a)*r, p[2]], [Math.cos(a), Math.sin(a), 0], [.80, .26, .24], [z*2.35 + id*.37, a, id, 0]]; });
    mM.grid(SG, 7, (u, v) => { const a = u*TAU, p = fp(f, ze), r = RF*sh(a, ze)*.965*v; return [[p[0] + Math.cos(a)*r, p[1] + Math.sin(a)*r, p[2] + .035*(1 - v*v)], [Math.cos(a)*.25*v, Math.sin(a)*.25*v - .05, 1], [.70, .17, .16], [Math.cos(a)*r, Math.sin(a)*r, id, 1 + v]]; }); });
  g.add(S.mesh(mM.geo(), S.mat({ side:THREE.DoubleSide, ...FOG, decl:`float h21t(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      vec3 vor(vec2 q){ vec2 i = floor(q), f = fract(q); float d1 = 9.0, d2 = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 k = vec2(float(x), float(y)); vec2 r = k + vec2(h21t(i + k), h21t(i + k + 7.7))*0.75 + 0.12 - f; float d = dot(r, r); if (d < d1){ d2 = d1; d1 = d; id = h21t(i + k + 3.3); } else if (d < d2) d2 = d; } return vec3(sqrt(d2) - sqrt(d1), sqrt(d1), id); }`,
    // волна сокращения: саркомеры сближаются, волокно чуть толще
    vs:`float wv = 0.5 + 0.5*sin(uTime*0.75 - position.z*0.9 + x.z*1.7); if (x.w < 0.5) p += n*0.018*wv;`,
    fs:`if (x.w < 0.5){ float wv = sin(uTime*0.75 - vO.z*0.9 + x.z*1.7), s = x.x*3.0 + 0.11*wv + (vn(vec3(x.y*7.0, x.z, x.x*0.6)) - 0.5)*0.16, f = fract(s), fw = fwidth(s), sh = 1.0 - smoothstep(0.16, 0.60, fw);
        float A = smoothstep(0.20 - fw, 0.27 + fw, f)*(1.0 - smoothstep(0.73 - fw, 0.80 + fw, f)), Hz = smoothstep(0.42, 0.47, f)*(1.0 - smoothstep(0.53, 0.58, f)), Z = 1.0 - smoothstep(0.02, 0.05 + fw, min(f, 1.0 - f));
        float fib = vn(vec3(x.y*19.0, x.x*0.35, x.z*3.0)); vec3 li = vec3(0.93, 0.50, 0.43), da = vec3(0.56, 0.115, 0.125); c = mix(li, da, mix(0.5, A*(1.0 - 0.30*Hz), sh)); c = mix(c, vec3(0.42, 0.08, 0.10), Z*0.55*sh); c *= 0.80 + 0.36*fib;
        vec2 q = vec2(x.x*0.42 + x.z*0.7, x.y*0.95 + x.z), k = floor(q), g2 = fract(q) - 0.5; float h1 = h21t(k + x.z), nu = (1.0 - smoothstep(0.7, 1.05, dot(g2*vec2(3.3, 8.0), g2*vec2(3.3, 8.0))))*step(0.62, h1); c = mix(c, vec3(0.40, 0.24, 0.50), nu*0.72);
        H = fib*0.016 + (A - 0.5)*0.008*sh + nu*0.012; n = bumpN(n, H, 1.0); wet = 0.62; sss = 1.0; }
      else { float e = x.w - 1.0; vec3 v = vor(x.xy*17.0 + x.z*3.0); float fq = fwidth(x.x)*17.0, bd = mix(1.0 - smoothstep(0.03, 0.15 + fq*0.3, v.x), 0.4, smoothstep(0.25, 0.9, fq)); c = mix(vec3(0.70, 0.17, 0.155)*(0.80 + 0.40*v.z), vec3(0.95, 0.60, 0.52), bd*0.62); float ed = smoothstep(0.90, 0.97, e); c = mix(c, vec3(0.97, 0.76, 0.66), ed); H = (1.0 - bd)*0.014; n = bumpN(n, H, 1.0); wet = 0.55; sss = 0.8; }` }), -1.4));
  // двигательный нерв ветвится по волокнам, рядом — капилляры
  { const tp = (f, z, k) => { const p = fp(f, z); return [p[0], p[1] + RF + (k || .045), p[2]]; }, F0 = FB.slice(0, 5);
    const N1 = (pts, r0, r1, col, ty) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), P = cv.getPoints(46).map(p => [p.x, p.y, p.z]); mV.tube(P, t => r0 + (r1 - r0)*t, col, t => [t*8, ty, 30, 0], { sides:9 }); };
    N1([[2.7, 1.55, -4.4], tp(F0[1], -3.0, .14), [2.85, 1.20, -1.7], tp(F0[2], -.6, .05), tp(F0[2], .3, .03)], .085, .038, GO, 2); N1([[2.85, 1.20, -1.7], [2.30, 1.14, -1.1], tp(F0[1], -.2, .05), tp(F0[0], .15, .03)], .052, .026, GO, 2); N1([[2.76, 1.24, -2.3], [3.6, 1.18, -1.8], tp(F0[3], -1.0, .05), tp(F0[4], -.4, .03)], .056, .026, GO, 2); N1([tp(F0[2], -.6, .05), [3.52, 1.06, -.05], tp(F0[3], .45, .02)], .036, .022, GO, 2);
    for (const [i, z] of [[2, .3], [0, .15], [4, -.4], [3, .45]]){ const p = tp(F0[i], z, .012); for (let k = 0; k < 7; k++){ const a = k/7*TAU; mV.ball([p[0] + Math.cos(a)*.075, p[1] - .012*Math.abs(Math.cos(a)), p[2] + Math.sin(a)*.085], .032, GO, [k, 2, 31, 0], { u:9, v:6 }); } }
    for (const [i, s] of [[0, 1], [1, 1], [2, 1], [3, 1]]) N1([0, 1, 2, 3, 4, 5].map(k => { const z = -4.4 + k*1.0, p = fp(F0[i], z); return [p[0] + .45, p[1] + RF*.62 + .03*Math.sin(k*2 + i), p[2]]; }), .034, .030, RE, 0); }
  g.add(S.mesh(mV.geo(), S.mat({ ...FOG, fs:`float pu = pow(0.5 + 0.5*sin(x.x*2.2 - uTime*(x.y > 1.5 ? 2.6 : 1.7) + x.z), 14.0); wet = 0.75; sss = 1.0; if (x.y > 1.5){ c *= 0.86 + 0.22*vn(vec3(vO.x*30.0, vO.y*5.0, vO.z*30.0)); em = vec3(1.0, 0.74, 0.34)*(0.13 + 0.85*pu); } else em = c*(0.03 + 0.10*pu); if (x.w > 0.5){ em *= 0.2; sss = 0.35; wet = 0.35; H = vn(vO*60.0)*0.004; n = bumpN(n, H, 1.0); }` }), -1.45));
  // ---- надкостница: плотный лист между костью и мышцей ----
  const mP = S.mb(); for (let l = 0; l < 3; l++) mP.grid(60, 26, (u, v) => { const z = -3.6 + 5.95*u, s = v*2 - 1, y = 1.02 - .10*l + .05*Math.sin(z*1.7 + l) - (v < .5 ? (.5 - v)*2 : (v - .5)*2)*4.4, x = .735 + l*.052 + .022*Math.sin(z*2.6 + y*1.3 + l*2) + .020*Math.sign(s)*Math.min(1, Math.abs(s)*14); return [[x, y, z], [s < 0 ? -1 : 1, .35*(1 - Math.min(1, Math.abs(s)*8)), .05], [[.93, .70, .60], [.86, .56, .50], [.94, .77, .66]][l], [z, y, l, 0]]; });
  g.add(S.mesh(mP.geo(true), S.mat({ side:THREE.DoubleSide, ...FOG, fs:`float f = vn(vec3(x.x*3.0, x.y*34.0, x.z*9.0)); c *= 0.74 + 0.42*f; H = f*0.010; n = bumpN(n, H, 1.0); wet = 0.5; sss = 1.1;` }), -1.4));
  // пылинки в свете среза
  g.add(pts(500*Math.min(1, Q), (i, o) => { o.p = [rn()*6, 1.2 + Math.random()*2.6, rn()*4]; o.c = [1, .86, .64]; o.s = .5; }, `p += vec3(sin(uTime*0.2 + aSeed*30.0), sin(uTime*0.15 + aSeed*11.0), cos(uTime*0.17 + aSeed*20.0))*0.25; a = 0.22;`));
  const O0 = TIS_OS[0], fy = 1 + O0[4] - .55, base = new THREE.Euler(.66, -.40, -.02);
  // ось канала (местная y) становится взглядом: внутри канала мы летим вдоль него
  const fq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0)));
  // подсказки: у каждой части — несколько точек [x, y, z, радиус] в осях блока
  const PICK = [
    { at:TIS_OS.filter(o => o[3] > 0 && o !== O0).map(o => [o[0], 1 + o[4], o[1], o[2]*.85]).concat([[O0[0], 1.3, O0[1] + .62, .34], [O0[0] + .62, 1.3, O0[1], .34], [O0[0] - .62, 1.3, O0[1], .34]]), name:"Остеон", desc:"Строительная единица плотной кости: костные пластины, вложенные друг в друга, как годовые кольца.", note:"Старые остеоны разбираются, на их месте строятся новые — так скелет обновляется всю жизнь." },
    { at:[[O0[0], 1.34, O0[1], .36]], pri:3, name:"Центральный канал (гаверсов)", desc:"По нему идут сосуды и нервные волокна, которые питают кость и связывают её с телом.", note:"Дальше мы войдём именно в этот канал." },
    { at:[[-2.8, .34, 2.0], [-3.4, .4, 2.0], [-2.2, .2, 2.05], [-2.8, -1.36, 2.0], [-3.4, -1.2, 2.0], [-2.2, -1.45, 2.05], [-.95, -.08, 2.2], [-.5, -.05, 2.2], [-.95, -2.05, 2.2], [-.5, -1.95, 2.2]].map(q => [...q, .30]), pri:1, name:"Поперечный канал (Фолькмана)", desc:"Соединяет продольные каналы между собой и с поверхностью кости.", note:"Благодаря таким каналам кровь попадает вглубь даже самой плотной кости." },
    { at:[1.9, 1.2, .5, -.2, -.9, -1.6, -2.3].map(z => [.80, .85, z, .26]).concat([[.8, -.3, 2.2, .26], [.8, -1.2, 2.2, .26]]), pri:2, name:"Надкостница", desc:"Прочная оболочка кости: в ней сосуды, нервы и клетки, из которых растёт новая кость.", note:"Боль при ударе по кости — во многом от нервов надкостницы: их здесь очень много." },
    { at:FB.filter(f => f[0] < 5).flatMap(f => [[f[0], f[1] - .06, f[2] - .1, .5], [f[0], f[1], f[2] - .9, .5]]).concat([-3.4, -2.4, -1.4].flatMap(z => [1.42, 2.32, 3.22, 4.12].map(x => [x, .8, z, .5]))), name:"Мышечное волокно", desc:"Одна очень длинная клетка со множеством ядер. Полосы — ряды саркомеров, сократительных единиц.", note:"При сокращении нити скользят навстречу друг другу, и полосы сближаются." },
    { at:[[2.7, 1.5, -4.1, .3], [2.6, 1.3, -3.2, .3], [2.85, 1.2, -2.3, .3], [2.85, 1.2, -1.5, .3], [3.05, 1.12, -.8, .26], [3.2, 1.1, .1, .26], [2.3, 1.12, -1.0, .24], [1.6, 1.1, .1, .24], [3.6, 1.15, -1.7, .24], [4.1, 1.1, -.9, .24]], pri:2, name:"Двигательный нерв", desc:"Ветвится и подходит к волокнам; каждая веточка заканчивается нервно-мышечным синапсом.", note:"Одна нервная клетка управляет сразу группой волокон — от нескольких до тысячи и больше." }];
  const a = V3(), b = V3(); let hit = null;
  return { g, f:V3(O0[0], fy, O0[1]), fq, upd(t){ g.rotation.set(base.x + Math.sin(t*.10)*.030, base.y + Math.sin(t*.13)*.10, base.z); },
    pick(mx, my, on){ hit = null; if (!on) return null; g.updateMatrixWorld(true); let bs = -1e9; const ms = g.matrixWorld.getMaxScaleOnAxis(); for (const e of PICK) for (const q of e.at){ a.set(q[0], q[1], q[2]).applyMatrix4(g.matrixWorld); b.copy(a); b.x += q[3]*ms; a.project(mcam); b.project(mcam); const x = (a.x + 1)/2*W, y = (1 - a.y)/2*H, r = Math.abs(b.x - a.x)/2*W, d = Math.hypot(mx - x, my - y)/r; if (d < 1.1){ const k = (e.pri || 0) - d; if (k > bs){ bs = k; hit = { e, box:{ x, y, r:Math.max(r*.9, 30) } }; } } } return hit; },
    get hit(){ return hit; } };
}
// пролёт сквозь губчатую кость: сплошные перекладины и красный мозг между ними
function makeTrabeculae(scn, uFly){
  const S = SOLID, m = S.mb(), nodes = [], N = mobile ? 170 : 260; for (let i = 0; i < N; i++) nodes.push([rn()*7.2, rn()*5.2, -Math.random()*62]);
  const seen = new Set(), used = new Set(), C1 = [.90, .77, .58];
  nodes.forEach((p, i) => { const ds = nodes.map((q, j) => [Math.hypot(q[0] - p[0], q[1] - p[1], (q[2] - p[2])*.7), j]).filter(q => q[1] !== i).sort((x, y) => x[0] - y[0]);
    for (let k = 0; k < 4; k++){ const j = ds[k][1], id = Math.min(i, j)*1e4 + Math.max(i, j); if (seen.has(id)) continue; seen.add(id); const q = nodes[j], th = .13 + Math.random()*.10, bx = rn()*.35, by = rn()*.35, P = []; let near = 9; for (let e = 0; e <= 8; e++){ const u = e/8, w = Math.sin(u*Math.PI); P.push([p[0] + (q[0] - p[0])*u + bx*w, p[1] + (q[1] - p[1])*u + by*w, p[2] + (q[2] - p[2])*u]); near = Math.min(near, Math.hypot(P[e][0], P[e][1])); }
      if (near < .95) continue; used.add(i); used.add(j); // посередине — просвет, по нему летим
      m.tube(P, u => th*(1 + .55*Math.pow(Math.abs(u - .5)*2, 3)), C1, u => [i, u, 0, 0], { sides:8, sq:[1.2, .86], cap:true }); }
  });
  used.forEach(i => m.ball(nodes[i], .335, C1, [i, 0, 1, 0], { u:16, v:11, bump:d => 1 + .10*Math.sin(d[0]*4 + i)*Math.cos(d[1]*3) }));
  const M = S.mat({ side:THREE.DoubleSide, u:{ uFly }, decl:"uniform float uFly;", vs:"p.z += uFly;", fog:[.085, .020, .018, 1], fogZ:[-34, -4], fs:`if (vP.z > -0.35) discard; float q = fbm(vO*3.2); H = q*0.05; n = bumpN(n, H, 1.0); c *= 0.66 + 0.62*q; wet = 0.35; sss = 0.7; em = vec3(1.0, 0.30, 0.12)*0.07*(1.0 - smoothstep(-12.0, -2.0, vP.z)); if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(-0.35, -2.4, vP.z)) discard;` });
  const o = S.mesh(m.geo(), M, -1.5); scn.add(o); return M;
}
