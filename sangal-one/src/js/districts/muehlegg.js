{
  QUARTER_HOUSES['309651702'] = { wall: 0xf2f1ec, roof: 0x6e6258, shutter: 0x000000, floors: 3 };
  const BRICK = tex(256, 256, (g, f) => { // Ziegelmuster
    f(0, 0, 256, 256, '#b9a08a');
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) {
      const x = c * 32 + (r % 2 ? 16 : 0), y = r * 16;
      f(x + 1, y + 1, 30, 14, r * 7 % 3 ? '#d08a4e' : '#c67f44');
    }
  });
  landmark('1,3', (t, group) => {
    const A = [58.5, 9.0, 275.5], B = [77.5, 20.0, 296.0];
    const dx = B[0] - A[0], dz = B[2] - A[2], dy = B[1] - A[1];
    const L = Math.hypot(dx, dz), pitch = Math.atan2(dy, L);
    const ux = dx / L, uz = dz / L, px = -uz, pz = ux, yaw = Math.atan2(dx, dz);
    const p = (s, q = 0, h = 0) => [A[0] + ux * s + px * q, A[1] + dy * s / L + h, A[2] + uz * s + pz * q];
    const tilt = m => { m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.x = -pitch; return m; };
    const wand = (x1, z1, x2, z2, nx, nz) => {
      const len = Math.hypot(x2 - x1, z2 - z1), vx = (x2 - x1) / len, vz = (z2 - z1) / len, rot = Math.atan2(nx, nz);
      const at = (m, y, d = 0.22) => [x1 + vx * m + nx * d, y, z1 + vz * m + nz * d];
      const teil = (m, y, d, w, h, th, c, tl = 0) => { const q = at(m, y, d); put('part', q[0], q[1], q[2], rot, w, h, th, c, tl); };
      const ziegel = (m, y0, y1, d) => { const a = at(m, y0, d), b = at(m + 1, y0, d); quad(mat(BRICK), a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], 1, 1); };
      return { at, teil, ziegel, len, rot, vx, vz, nx, nz };
    };
    const schild = (w, m, y, d, bw, bh, text, bg, fg) => {
      const a = w.at(m - bw / 2, y, d), b = w.at(m + bw / 2, y, d);
      quad(signMat(text, bg, fg), [a[0], y - bh / 2, a[2]], [b[0], y - bh / 2, b[2]], [b[0], y + bh / 2, b[2]], [a[0], y + bh / 2, a[2]], 1, 1);
    };
    const HOLZ = 0x8e2f2a, GELB = 0xd9a45c, STEIN = 0x9a958c, ZIEGEL = 0xd08a4e;
    // A: Front, Pfosten nur seitlich, Schild vorn
    const F = wand(48.0, 258.5, 44.8, 260.5, -0.53, -0.85), fm = F.len / 2;
    F.teil(fm, 8.03, 0.22, F.len, 3.86, 0.06, GELB);
    for (const o of [-1.75, -0.75, 0.75, 1.75]) F.teil(fm + o, 8.03, 0.28, 0.18, 3.86, 0.08, HOLZ);
    F.teil(fm, 9.85, 0.28, F.len, 0.16, 0.08, HOLZ); F.teil(fm, 6.45, 0.28, F.len, 0.16, 0.08, HOLZ);
    F.teil(fm - 0.45, 7.2, 0.30, 1.05, 2.2, 0.08, HOLZ);
    { const q = F.at(fm + 0.5, 7.2, 0.30); put('pane', q[0], q[1], q[2], F.rot, 0.95, 2.2, 1, 0x140f0c); }
    for (let i = 0; i < 5; i++) F.teil(fm, 10.0 + i * 0.22, 0.24, F.len - i * 0.7, 0.44, 0.06, ZIEGEL); // Giebel bis 11.0
    schild(F, fm, 9.25, 0.40, 1.5, 0.38, 'Bangor', '#1f2f6b', '#ffffff');
    // Dachkonsolen und Windbretter, 0.9 m vor Wand
    for (const o of [-1.5, 1.5]) F.teil(fm + o, 8.6, 0.55, 0.16, 1.3, 0.08, HOLZ, o < 0 ? -0.72 : 0.72);
    for (const [o1, y1, o2, y2] of [[-2.6, 9.3, 0, 11.3], [0, 11.3, 4.2, 8.7]]) {
      const a = F.at(fm + o1, y1, 0.9), b = F.at(fm + o2, y2, 0.9);
      quad(mat(null, HOLZ), [a[0], a[1] - 0.09, a[2]], [b[0], b[1] - 0.09, b[2]], [b[0], b[1] + 0.09, b[2]], [a[0], a[1] + 0.09, a[2]], 2, 1);
    }
    // Lange Seite: voller Ziegel, dann Bretter zwischen Pfosten, bis 3.5 m
    const S = wand(44.8, 260.5, 50.2, 268.7, -0.835, 0.55);
    const bodS = m => 6.2 + (6.9 - 6.2) * m / S.len;
    for (let m = 0; m < S.len; m += 1) S.ziegel(m, bodS(m) - 0.6, bodS(m) + 3.5, 0.22); // 1 m-Stuecke
    const nP = Math.floor(S.len / 1.3) + 1;
    for (let i = 0; i < nP - 1; i++) { const m0 = i * S.len / (nP - 1), m1 = (i + 1) * S.len / (nP - 1), mc = (m0 + m1) / 2;
      S.teil(mc, bodS(mc) + 1.75, 0.27, m1 - m0 - 0.18, 3.5, 0.05, 0xd8cdb4); }
    S.teil(S.len / 2, bodS(S.len / 2) + 0.18, 0.30, S.len, 0.36, 0.07, STEIN);
    S.teil(S.len / 2, bodS(S.len / 2) + 1.75, 0.30, S.len, 0.14, 0.08, HOLZ); S.teil(S.len / 2, bodS(S.len / 2) + 3.42, 0.30, S.len, 0.14, 0.08, HOLZ);
    for (let i = 0; i < nP; i++) S.teil(i * S.len / (nP - 1), bodS(i * S.len / (nP - 1)) + 1.75, 0.30, 0.16, 3.9, 0.08, HOLZ);
    for (let i = 0; i < nP - 1; i += 3) { const m = (i + 0.5) * S.len / (nP - 1), y = bodS(m) + 2.4;
      S.teil(m, y, 0.30, 0.13, 1.75, 0.07, HOLZ, 0.72); S.teil(m, y, 0.30, 0.13, 1.75, 0.07, HOLZ, -0.72); }
    // Pergola, Balken direkt unter Dachkante
    for (const m of [1.0, 3.6, 6.2, 8.0]) { const q = S.at(m, 0, 2.1), g = ground(q[0], q[2]);
      box(q[0], 0.18, q[2], 0.3, 0.35, 0.3, STEIN, S.rot); box(q[0], 1.55, q[2], 0.18, 2.75, 0.18, HOLZ, S.rot); }
    { const a = S.at(0.7, 0, 2.1), b = S.at(S.len - 0.7, 0, 2.1);
      quad(mat(null, HOLZ), [a[0], ground(a[0], a[2]) + 2.72, a[2]], [b[0], ground(b[0], b[2]) + 2.72, b[2]], [b[0], ground(b[0], b[2]) + 2.87, b[2]], [a[0], ground(a[0], a[2]) + 2.87, a[2]], 4, 1); }
    // Pflaster vor Halle und Pergola, 1 m-Raster, 7 m SW der Wand
    for (let m = 0; m < S.len; m++) for (let qd = 0; qd < 7; qd++) {
      const c = [[m, qd], [m + 1, qd], [m + 1, qd + 1], [m, qd + 1]].map(([mm, qq]) => { const v = S.at(mm, 0, qq + 0.3); return [v[0], ground(v[0], v[2]) + 0.04, v[2]]; });
      quad(mat(null, 0x8f8a84), c[0], c[1], c[2], c[3], 1, 1);
    }
    // Brandmauer: symmetrische Stufen, aussen je 1.5 m
    const W = wand(52.9, 266.9, 47.3, 271.0, -0.59, -0.81);
    for (let m = 0; m < W.len; m += 1) W.ziegel(m, 6.4, m < 1.5 || m > W.len - 2.5 ? 12.2 : m < 2.5 ? 13.0 : 13.8, 0.05);
    for (const [c, wd, top] of [[0.75, 1.5, 12.2], [W.len / 2, W.len - 3, 13.0], [W.len - 0.75, 1.5, 12.2]])
      W.teil(c, top + 0.05, 0.0, wd, 0.1, 0.6, STEIN);
    for (const m of [0.15, W.len - 0.15]) { W.teil(m, 10.0, 0.3, 0.35, 6.0, 0.3, STEIN);
      const q = W.at(m, 13.15, 0.3); mesh(new T.SphereGeometry(0.24, 12, 10), mat(null, STEIN), q[0], q[1], q[2], group); }
    schild(W, W.len / 2, 11.9, 0.30, 3.6, 0.6, 'MÜHLEGGBAHN', '#ffffff', '#2b4fa0');
    { const q = W.at(3.9, 8.15, 0.32); put('pane', q[0], q[1], q[2], W.rot, 1.8, 2.3, 1, 0x2a3a42); put('frame', q[0], q[1], q[2], W.rot, 1.9, 2.4, 1, 0x3a322c); }
    // Gleis
    quad(mat(null, 0x9a958c), p(0, -1.4, -0.12), p(L, -1.4, -0.12), p(L, 1.4, -0.12), p(0, 1.4, -0.12), L / 2, 1);
    for (const s of [-1, 1]) { const a = p(0, s * 1.4, -0.12), b = p(L, s * 1.4, -0.12);
      quad(mat(null, 0x8a857c), a, b, [b[0], b[1] + 0.42, b[2]], [a[0], a[1] + 0.42, a[2]], L / 2, 1); }
    for (const q of [-0.5, 0.5]) { const m = p(L / 2, q, 0.06); tilt(mesh(new T.BoxGeometry(0.07, 0.12, L), mat(null, 0xb8bcc0), m[0], m[1], m[2], group)); }
    for (let s = 0.4; s < L; s += 0.8) { const m = p(s, 0, -0.02); tilt(mesh(new T.BoxGeometry(2.2, 0.09, 0.26), mat(null, 0x5d4632), m[0], m[1], m[2], group)); }
    { const m = p(L / 2, 0, 0.19); tilt(mesh(new T.CylinderGeometry(0.035, 0.035, L, 8), mat(null, 0x444444), m[0], m[1], m[2], group)); }
    // Tunnelportal
    const tp = p(L, 0, 0), ty = yaw + Math.PI;
    mesh(new T.BoxGeometry(5.2, 5.2, 1.2), mat(null, 0x8d8578), tp[0], tp[1] + 1.8, tp[2], group).rotation.y = ty;
    mesh(new T.BoxGeometry(3.4, 4.6, 1.3), mat(null, 0x151311), tp[0], tp[1] + 1.4, tp[2], group).rotation.y = ty;
    // Zaun suedwestlich (q>0)
    for (let s = 0.5; s < L; s += 1.2) { const m = p(s, 1.65, 0.42); tilt(mesh(new T.BoxGeometry(0.07, 1.0, 0.07), mat(null, 0x777777), m[0], m[1], m[2], group)); }
    { const a = p(0, 1.65, 0.95), b = p(L, 1.65, 0.95); tilt(mesh(new T.CylinderGeometry(0.04, 0.04, L, 8), mat(null, 0x999999), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, group)); }
    // Wagen, geneigt
    const car = new T.Group(); group.add(car);
    mesh(new T.BoxGeometry(2.2, 2.5, 5.0), mat(null, 0xe0391f), 0, 1.45, 0, car);
    mesh(new T.BoxGeometry(2.24, 1.15, 4.6), mat(null, 0x1c2a30), 0, 1.95, 0, car);
    mesh(new T.BoxGeometry(2.1, 0.5, 4.8), mat(null, 0xe0391f), 0, 1.1, 0, car);
    { const roof = mesh(new T.CylinderGeometry(1.35, 1.35, 5.0, 16, 1, true, 0, Math.PI), mat(null, 0x6a6f72), 0, 2.65, 0, car);
      roof.rotation.set(Math.PI / 2, 0, 0); roof.rotation.z = Math.PI / 2; }
    mesh(new T.BoxGeometry(2.0, 2.3, 0.08), mat(null, 0x1c2a30), 0, 1.7, -2.53, car);
    for (const x of [-0.55, 0.55]) mesh(new T.BoxGeometry(0.95, 2.2, 0.06), mat(null, 0x9fc4cc), x, 1.7, -2.58, car);
    quad(signMat('M—SG', '#e0391f', '#222222'), [-1.11, 1.45, -1.2], [-1.11, 1.45, 1.2], [-1.11, 1.85, 1.2], [-1.11, 1.85, -1.2], 1, 1);
    const cp = p(4.2, 0, 0.15); car.position.set(cp[0], cp[1], cp[2]); car.rotation.order = 'YXZ'; car.rotation.y = yaw; car.rotation.x = -pitch;
    // Hindernis Gleis
    const poly = [p(0, -1.5), p(L, -1.5), p(L, 1.5), p(0, 1.5)].map(v => [v[0], v[2]]);
    const xs = poly.map(v => v[0]), zs = poly.map(v => v[1]);
    t.solids.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), poly.flat()]);
  });
}
