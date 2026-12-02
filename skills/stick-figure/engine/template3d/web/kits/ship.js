// ---------- kit: ship deck at sea ----------
// opts: { cargo: true (sacks + crates instead of barrels), sunset: false }
KITS.ship = (S, o = {}) => {
  const sc = S.scene;
  skyDome(sc, o.sunset ? '#5a6fd0' : '#3a8ef0', o.sunset ? '#ffb37a' : '#a8dcff', { sunDir: V3(-.6, .25, -.8), sunSize: .035, sunCol: o.sunset ? '#ffd27a' : '#fffbe8' });
  const L = daylight(sc, { dir: V3(6, 12, 7), sunCol: o.sunset ? '#ffc08a' : '#fff1d6' });
  clouds(sc, 3, 7);
  const sea = flat(500, 500, toon('#1f8fd6')); sea.position.y = -1.4; sc.add(sea);
  // a few far islands
  for (const [x, z, s] of [[-60, -90, 9], [80, -120, 14], [130, 40, 10]]) { const isl = ink(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), toon('#3fa35b'), 0); isl.scale.set(s * 2, s * .6, s); isl.position.set(x, -1.4, z); sc.add(isl); }
  const deck = new THREE.Group(); sc.add(deck);
  for (let i = 0; i < 15; i++) { const p = box(0.645, 0.2, 16, i % 2 ? '#b9773f' : '#a8682f', { w: 0.004 }); p.position.set(-4.5 + i * 0.645, -0.1, 0); deck.add(p); }
  for (const x of [-4.85, 4.85]) { const r = box(0.25, 0.9, 16, '#7a4524', { w: 0.025 }); r.position.set(x, 0.35, 0); deck.add(r); const rail = box(0.35, 0.1, 16, '#5c3418', { w: 0.02 }); rail.position.set(x, 0.85, 0); deck.add(rail); }
  const hullL = box(10.2, 1.6, 16.2, '#5c3418', { w: 0.03 }); hullL.position.y = -1.0; deck.add(hullL);
  const mast = cyl(0.2, 0.26, 13, '#8a5228', { w: 0.035 }); mast.position.set(1.6, 6.4, -3.2); deck.add(mast);
  const sail = box(5, 4.2, 0.08, '#f4ecd8', { w: 0.03 }); sail.position.set(1.6, 7, -2.9); deck.add(sail);
  const r = rng(7);
  if (o.cargo) {
    for (let i = 0; i < 10; i++) { const s = PROPS.sack({ label: ['#2f63c9', '#e0392f', '#3fa35b'][i % 3] }); s.rotation.y = r() * 2; at(s, -3.4 + (i % 5) * 0.62, 0, -1.6 - Math.floor(i / 5) * 0.7); deck.add(s); }
    for (let i = 0; i < 4; i++) { const s = PROPS.sack({ label: '#e0392f' }); s.rotation.set(Math.PI / 2, 0, r()); at(s, -3.1 + i * 0.62, 0.72, -1.95); s.rotation.set(Math.PI / 2, 0, r()); deck.add(s); }
    const crate = box(1, 1, 1, '#c98d4c', { w: 0.03 }); at(crate, 3.4, 0.5, 1.6, .4); deck.add(crate);
    const crate2 = box(.8, .8, .8, '#b77a3d', { w: 0.03 }); at(crate2, 3.5, 1.4, 1.6, .9); deck.add(crate2);
  } else {
    for (const [x, z, ry] of [[-2.4, -1.2, 0], [-3.1, -0.4, 1], [2.6, 1.4, 0]]) { const b = new THREE.Group(); b.add(cyl(0.42, 0.42, 1, '#a0602c', { w: 0.03 })); for (const y of [-.32, .32]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.445, .445, .08, 24), toon('#4a3a33')); h.position.y = y; b.add(h); } at(b, x, .5, z, ry); deck.add(b); }
  }
  return {
    ground: () => 0,
    update(S, lt, t) { deck.position.y = Math.sin(t * 1.1) * 0.03; deck.rotation.z = Math.sin(t * 0.8) * 0.012; for (const c of S.chars) c.root.position.y = deck.position.y; L.follow(S.chars[0] ? S.chars[0].root.position : V3()); },
  };
};
