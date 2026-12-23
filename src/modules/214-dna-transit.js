/* ---------- v198: «Хромосома ↔ Клетка и ДНК» без вспышки ----------
   Последний кадр микромира и первый кадр станции VIII — одна и та же спираль (SOLID.dna, 22 пары, общая фаза вращения).
   Вперёд: станция подменяется сразу, но экран ещё закрыт микромиром; его спираль дорастает, переезжает ровно туда,
   где нарисована спираль станции (место, размер и поворот берутся с экрана), и только тогда микромир растворяется.
   Назад — то же в обратном порядке: микромир проступает поверх той же спирали и отдаляется до хромосомы. */
const DNT = (() => {
  const S = { o:0, w:0, d:15, x:0, y:0, k:.1, q:new THREE.Quaternion(), ok:false }, a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), z = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.28);
  // где на экране спираль станции: центр, высота единицы длины и поворот относительно камеры
  function rect(){
    const hx = SOLID.HX; if (!hx) return;
    camera.updateMatrixWorld(true); hx.updateWorldMatrix(true, false);
    hx.getWorldPosition(a); hx.getWorldScale(b); const sc = b.y; b.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(sc).add(a);
    a.project(camera); b.project(camera); S.x = a.x; S.y = a.y; S.k = Math.hypot(b.x - a.x, b.y - a.y);
    hx.getWorldQuaternion(q); S.q.copy(camera.quaternion).conjugate().multiply(q).multiply(z); S.ok = true;
  }
  return {
    pair: (x, y) => (x === "human" && y === "g7") || (x === "g7" && y === "human"),
    TJ: dir => dir > 0 ? .02 : .95, DUR: dir => dir > 0 ? 2.7 : 2.5,
    begin(){ S.ok = false; S.d0 = clamp(this.md(depth), 14, 15); },
    // v204: слой 15 «Нуклеосома» стоит внутри прежнего пути 14 → 15 (спираль станции VIII)
    md: d => d <= 14 ? d : 14 + .66*(d - 14),
    // состояние для MICRO.update; null — обычный ход
    state(hE){
      if (!tr || !tr.dna) return null;
      const t = tr.t;
      if (tr.dir > 0){
        S.d = tr.jumped ? S.d0 + (15 - S.d0)*smooth(0, 1.5, t) : S.d0;
        S.w = smooth(.35, 1.75, t); S.o = hE*(1 - smooth(1.7, 2.6, t)); if (tr.jumped) rect();
      } else if (!tr.jumped){ rect(); S.d = 15; S.w = 1; S.o = hE*smooth(0, .85, t); }
      else { S.d = 15 - (15 - this.md(Math.max(0, depth)))*smooth(.95, 2.4, t); S.w = 1 - smooth(.95, 2.3, t); S.o = hE; }
      if (!S.ok) S.w = 0;
      return S;
    } };
})();
