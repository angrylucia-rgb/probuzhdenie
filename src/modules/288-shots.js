/* ---------- v207: мизансцены — у каждой станции на кольце свой кадр ----------
   Раньше все двенадцать были сняты одинаково: предмет в 13,5 от камеры, латунь понизу. Теперь станция задаёт кадр сама:
   d — расстояние до точки внимания, az и el — откуда смотрим (градусы), roll — крен, fov — угол объектива, t — точка внимания
   в осях станции (вправо, вверх, к зрителю), ox — сдвиг кадра вправо (доля ширины), br — яркость латуни, bv — её видимость, bg — яркость фона,
   fp — глубина резкости для пыли (размер кружка, пиксели), ln и fr — размытие краёв кадра (187-breath.js),
   sway — размах медленного дрейфа, p — поправки для узкого экрана.
   Между станциями камера отходит на общий план (вес падает до нуля), поэтому перелёт читается как «отъезд — путь — новый кадр».
   При погружении вес уходит вместе с кольцом: слои станции снимает прежняя камера. */
const SHOT = (() => {
  const DEG_ = Math.PI/180;
  const L = [
    /* I    */ { fp:9, ln:.0060, fr:[.40, .90], d:10, az:0, el:2, t:[0, -.5, 0], ox:.10, br:.45, sway:1.5 },
    /* II   */ { fp:9, ln:.0060, fr:[.42, 1.0], d:5.2, az:24, el:10, roll:.16, fov:62, t:[0, 0, 0], ox:.13, br:.4, sway:7 },
    /* III  */ { fp:11, d:1.4, az:0, el:2, fov:76, t:[0, .6, 0], ox:.04, bv:0, sway:8 },
    /* IV   */ { fp:8, ln:.0045, fr:[.48, 1.05], d:7.6, az:-18, el:-26, roll:-.20, fov:58, t:[.4, .6, 0], ox:.10, br:.6, sway:3 },
    /* V    */ { fp:5, d:.24, az:-6, el:3, fov:46, t:[0, .008, 0], ox:.34, bv:0, bg:.6, sway:3, p:{ d:.25, t:[0, .012, 0] } },
    /* VI   */ { fp:7, ln:.0050, fr:[.62, 1.15], d:4.1, az:0, el:10, fov:48, t:[0, 1.45, 0], ox:.25, br:.35, bg:.5, sway:2 },
    /* VII  */ { fp:7, ln:.0060, fr:[.52, .92], d:7.0, az:-7, el:-5, fov:44, t:[0, .25, 0], ox:.17, sway:2.5, p:{ d:8.2, t:[0, .75, 0] } },
    /* VIII */ { fp:8, ln:.0060, fr:[.50, .98], d:5.0, az:18, el:-46, roll:.10, fov:60, t:[0, .3, 0], ox:.12, sway:4 },
    /* IX   */ { fp:8, ln:.0060, fr:[.52, .95], d:10, az:0, el:7, fov:44, t:[0, .1, 0], ox:.20, br:.7, sway:3, p:{ d:12.5, t:[0, .4, 0] } },
    /* X    */ { fp:10, ln:.0055, fr:[.40, .95], d:4.6, az:0, el:5, fov:66, t:[0, -.2, 0], ox:.10, br:.22, sway:3 },
    /* XI   */ { fp:9, d:3.2, az:0, el:0, fov:60, t:[0, 0, 0], ox:.08, bv:0, bg:.28, sway:3 },
    /* XII  */ { fp:7, ln:.0050, fr:[.40, .95], d:22, az:0, el:6, fov:48, t:[0, -3.0, 0], ox:.16, br:.35, bg:.5, sway:1 }
  ];
  const D = { d:13.5, az:0, el:0, roll:0, fov:48, t:[0, 0, 0], ox:.08, br:1, bv:1, bg:1, sway:0 };
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), q = new THREE.Vector3();
  let i = 0, w = 0, cur = D;
  // s — место на кольце, on — общий вес (кольцо открыто, порталов и погружений нет)
  function step(P, s, on, T){
    const r = Math.round(s); i = mod(r, N); cur = L[i];
    w = on*(1 - smooth(.04, .55, Math.abs(s - r)));
    if (w < .0005){ w = 0; return; }
    const port = innerWidth < 760, o = port && cur.p ? { ...cur, ...cur.p } : cur, g = stations[i].g, m = port ? 1.45 : 1; cur = o;
    const sw = reduce ? 0 : o.sway || 0, az = ((o.az || 0) + Math.sin(T*.09)*sw)*DEG_, el = ((o.el || 0) + Math.sin(T*.067 + 1)*sw*.35)*DEG_, t = o.t;
    tgt.set(t[0], t[1], t[2]).applyQuaternion(g.quaternion).add(g.position);
    pos.set(Math.sin(az)*Math.cos(el), Math.sin(el), Math.cos(az)*Math.cos(el)).multiplyScalar(o.d*m*(reduce ? 1 : 1 - .014*BRE.v)).applyQuaternion(g.quaternion).add(tgt);
    P.pos.lerp(pos, w); P.tgt.lerp(tgt, w);
  }
  const mix = k => { const a = cur[k] != null ? cur[k] : D[k]; return D[k] + (a - D[k])*w; };
  return { L, step, mix, tgt, get cur(){ return cur; }, of: j => j === i ? w : 0, get w(){ return w; }, get i(){ return i; }, get far(){ return clamp(cur.d/13.5, .12, 1)*w + 1 - w; } };
})();
