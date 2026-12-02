// ---------- kit: a city street ----------
// Road runs along z (x from -3.5 to 3.5), sidewalks at |x| 3.5..6 (y = 0.15), buildings beyond.
// opts: { market: true (stalls on the right sidewalk), night: false }
KITS.city = (S, o = {}) => {
  const sc = S.scene, night = !!o.night;
  skyDome(sc, night ? '#0c1430' : '#3a8ef0', night ? '#2a3466' : '#bfe6ff', { sunDir: V3(-.4, .5, -.8), sunSize: night ? .02 : 0, sunCol: '#fff3c4' });
  const L = daylight(sc, { dir: V3(-5, 12, 4), amb: night ? .4 : 1.5, sun: night ? .3 : 2.2, sunCol: night ? '#8fa8ff' : '#fff1d6', area: 12 });
  if (!night) clouds(sc, 5, 6, { y: 30 });
  const road = flat(7, 300, toon('#4a4650')); road.position.y = 0; sc.add(road);
  for (let z = -150; z < 150; z += 3) { const d = flat(0.15, 1.5, new THREE.MeshBasicMaterial({ color: '#f4f0e6' })); d.position.set(0, 0.005, z); sc.add(d); }
  for (const s of [-1, 1]) {
    const sw = box(2.5, 0.15, 300, '#c9c3bb', { w: 0.01 }); sw.position.set(s * 4.75, 0.075, 0); sc.add(sw);
    const curb = box(0.15, 0.17, 300, '#e8e4dc', { w: 0.01 }); curb.position.set(s * 3.55, 0.085, 0); sc.add(curb);
  }
  // buildings with window grids
  const winTex = (base, lit) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let y = 16; y < h - 20; y += 40) for (let x = 14; x < w - 20; x += 38) { c.fillStyle = INK; c.fillRect(x - 3, y - 3, 28, 30); c.fillStyle = lit && ((x * 7 + y * 3) % 5 < 3) ? '#ffd77a' : '#8fc8ec'; c.fillRect(x, y, 22, 24); } }, { repeat: [1, 1] });
  const r = rng(13), palette = ['#f2b52a', '#e0392f', '#2f8a6a', '#f07a26', '#7a4bc4', '#2f63c9', '#f2d6a8', '#e86a8a'];
  for (const s of [-1, 1]) {
    let z = -80;
    while (z < 60) {
      const w = 4 + r() * 3, h = 5 + r() * 9, d = 5;
      const col = palette[Math.floor(r() * palette.length)];
      const t = winTex(col, night); t.repeat.set(Math.round(w / 1.6), Math.round(h / 3));
      const mats = [toon('#ffffff', { map: t }), toon('#ffffff', { map: t }), toon(col), toon(col), toon('#ffffff', { map: t }), toon('#ffffff', { map: t })];
      if (night) mats.forEach(m => { m.emissive.set('#3a2a10'); });
      const b = ink(new THREE.BoxGeometry(d, h, w), mats, 0.04); b.position.set(s * (6 + d / 2), h / 2, z + w / 2); sc.add(b);
      const roof = box(d + .3, .3, w + .3, '#5a4a4a', { w: 0.02 }); roof.position.set(s * (6 + d / 2), h + .15, z + w / 2); sc.add(roof);
      z += w + 0.2;
    }
  }
  // street lamps + trees
  for (let z = -60; z < 40; z += 12) for (const s of [-1, 1]) {
    const lamp = new THREE.Group(); const pole = cyl(.06, .08, 4.2, '#3a3438', { w: .012, seg: 10 }); pole.position.y = 2.1; lamp.add(pole);
    const arm = box(.9, .08, .08, '#3a3438', { w: .01 }); arm.position.set(-s * .4, 4.15, 0); lamp.add(arm);
    const head = box(.4, .12, .25, night ? '#fff2b0' : '#e8e4dc', { w: .01 }); head.position.set(-s * .8, 4.08, 0); lamp.add(head);
    if (night && Math.abs(z) < 30) { const pl = new THREE.PointLight('#ffd79a', 8, 10, 1.4); pl.position.set(-s * .8, 3.9, 0); lamp.add(pl); }
    lamp.position.set(s * 3.9, 0.15, z); sc.add(lamp);
    if ((z / 12) % 2 === 0) { const tr = new THREE.Group(); const tk = cyl(.1, .14, 1.8, '#8a5a2b', { w: .015, seg: 10 }); tk.position.y = .9; tr.add(tk); const cr = ball(1, '#3fa35b', { w: .03, seg: 16 }); cr.position.y = 2.4; tr.add(cr); tr.position.set(s * 5.2, .15, z + 6); sc.add(tr); }
  }
  if (o.market) { for (const [z, roofC] of [[-6, '#e0392f'], [-2.5, '#2f63c9'], [1, '#3fa35b']]) { const st = PROPS.stall({ roof: roofC }); at(st, 5, 0.15, z, -Math.PI / 2); sc.add(st); } }
  // a few parked cars
  for (const [z, c] of [[-14, '#2f63c9'], [9, '#f2b52a']]) { const car = new THREE.Group(); const b = box(1.7, .6, 3.6, c, { w: .025 }); b.position.y = .55; car.add(b); const top = box(1.5, .55, 1.9, c, { w: .025 }); top.position.set(0, 1.1, -.2); car.add(top); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .4), toon('#a8dcff')); gl.position.set(0, 1.12, .76); gl.rotation.x = -.2; car.add(gl); for (const [x, zz] of [[-.8, 1.1], [.8, 1.1], [-.8, -1.1], [.8, -1.1]]) { const wh = cyl(.3, .3, .2, '#26222a', { w: .015 }); wh.rotation.z = Math.PI / 2; wh.position.set(x, .3, zz); car.add(wh); } car.position.set(-2.4, 0, z); sc.add(car); }
  return {
    ground: (x) => Math.abs(x) > 3.55 ? 0.15 : 0,
    tint: night ? '#c9c4e6' : null,
    update(S) { L.follow(S.chars[0] ? S.chars[0].root.position : V3()); },
  };
};
