// ---------- props: small functions that return a THREE.Group (toon + ink outline) ----------
const PROPS = {
  // plate with a mound of rice (n grains on top for texture)
  ricePlate(o = {}) {
    const g = new THREE.Group();
    const plate = cyl(0.22, 0.16, 0.04, o.plate || '#f2f6fa', { w: 0.012, seg: 32 }); plate.position.y = 0.02; g.add(plate);
    const mound = ink(new THREE.SphereGeometry(0.15, 24, 12, 0, TAU, 0, Math.PI / 2), toon('#fbfaf4', { ramp: RAMP_HEAD }), 0.012); mound.scale.y = 0.75; mound.position.y = 0.04; g.add(mound);
    const r = rng(4), gm = toon('#ffffff');
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 0.12, gr = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.016, 2, 6), gm); const y = Math.sqrt(Math.max(0, 0.0225 - d * d)) * 0.75 + 0.04; gr.position.set(Math.cos(a) * d, y, Math.sin(a) * d); gr.rotation.set(r() * 3, r() * 3, r() * 3); g.add(gr); }
    return g;
  },
  bowl(o = {}) { const g = new THREE.Group(); const b = ink(new THREE.SphereGeometry(0.13, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), toon(o.col || '#f2f6fa'), 0.012); b.position.y = 0.13; g.add(b); const rice = ink(new THREE.SphereGeometry(0.12, 20, 10, 0, TAU, 0, Math.PI / 2), toon('#fbfaf4', { ramp: RAMP_HEAD }), 0.01); rice.scale.y = .6; rice.position.y = 0.12; g.add(rice); return g; },
  spoon() { const g = new THREE.Group(); const h = cyl(0.012, 0.012, 0.22, '#c8ccd2', { w: 0.006 }); h.position.y = 0.11; g.add(h); const s = ball(0.035, '#c8ccd2', { w: 0.006 }); s.scale.set(1, .4, 1.4); g.add(s); return g; },
  // rice sack (karung)
  sack(o = {}) {
    const g = new THREE.Group();
    const b = ink(new THREE.CapsuleGeometry(0.22, 0.28, 6, 16), toon(o.col || '#efe6cf'), 0.02); b.scale.set(1, 1, 0.6); b.position.y = 0.36; g.add(b);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), toon(o.label || '#2f63c9')); lbl.position.set(0, 0.38, 0.135); g.add(lbl);
    const tie = cyl(0.06, 0.09, 0.08, o.col || '#efe6cf', { w: 0.012 }); tie.position.y = 0.72; g.add(tie);
    return g;
  },
  // bundle of rice seedlings (bibit)
  seedlings(n = 7) {
    const g = new THREE.Group(), r = rng(9), m = toon('#5cc244');
    for (let i = 0; i < n; i++) { const l = ink(new THREE.ConeGeometry(0.012, 0.32 + r() * .1, 5), m, 0.006); l.position.set((r() - .5) * .06, 0.15, (r() - .5) * .06); l.rotation.set((r() - .5) * .5, 0, (r() - .5) * .5); g.add(l); }
    const root = ball(0.04, '#6b4a2a', { w: 0.008 }); root.scale.y = .6; g.add(root);
    return g;
  },
  sickle() { const g = new THREE.Group(); const h = cyl(0.02, 0.02, 0.2, '#8a5228', { w: 0.008 }); h.position.y = -0.05; g.add(h); const blade = ink(new THREE.TorusGeometry(0.11, 0.015, 6, 20, Math.PI * 1.2), toon('#c8ccd2'), 0.008); blade.position.y = 0.12; blade.rotation.y = Math.PI / 2; g.add(blade); return g; },
  table(o = {}) {
    const g = new THREE.Group(), w = o.w || 1.6, d = o.d || 0.9, h = o.h || 0.74;
    const top = box(w, 0.06, d, o.col || '#b9773f', { w: 0.02 }); top.position.y = h; g.add(top);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(0.07, h, 0.07, o.leg || '#8a5228', { w: 0.015 }); l.position.set(x * (w / 2 - 0.08), h / 2, z * (d / 2 - 0.08)); g.add(l); }
    return g;
  },
  chair(o = {}) {
    const g = new THREE.Group(); const seat = box(0.48, 0.05, 0.45, o.col || '#a8682f', { w: 0.015 }); seat.position.y = 0.46; g.add(seat);
    const back = box(0.48, 0.5, 0.05, o.col || '#a8682f', { w: 0.015 }); back.position.set(0, 0.72, -0.2); g.add(back);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(0.05, 0.46, 0.05, o.leg || '#7a4524', { w: 0.01 }); l.position.set(x * .19, .23, z * .18); g.add(l); }
    return g;
  },
  lamp(o = {}) { // hanging lamp with a real light
    const g = new THREE.Group(); const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, o.cord || 0.8), BLACK_MAT); cord.position.y = (o.cord || 0.8) / 2; g.add(cord);
    const shade = ink(new THREE.ConeGeometry(0.28, 0.22, 24, 1, true), toon(o.col || '#2f8a6a', { emissive: '#000' }), 0.015); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff2b0' })); bulb.position.y = -0.1; g.add(bulb);
    const L = new THREE.PointLight(o.light || '#ffd79a', o.power ?? 6, 9, 1.4); L.position.y = -0.2; L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.002; g.add(L); g.light = L;
    return g;
  },
  // small truck with a load of sacks
  truck(o = {}) {
    const g = new THREE.Group(), c = o.col || '#2f8a6a';
    const cab = box(1.6, 1.0, 1.1, c, { w: 0.03 }); cab.position.set(0, 1.05, 1.5); g.add(cab);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.45), toon('#a8dcff', { emissive: '#3a6f9a', ei: .5 })); win.position.set(0, 1.25, 2.06); g.add(win);
    const bed = box(1.7, 0.18, 2.6, '#7a4524', { w: 0.03 }); bed.position.set(0, 0.7, -0.4); g.add(bed);
    for (const x of [-0.85, 0.85]) { const side = box(0.06, 0.45, 2.6, '#a8682f', { w: 0.02 }); side.position.set(x, 1.0, -0.4); g.add(side); }
    const chassis = box(1.5, 0.25, 4.0, '#3a3438', { w: 0.02 }); chassis.position.set(0, 0.5, 0.2); g.add(chassis);
    for (const [x, z] of [[-.8, 1.4], [.8, 1.4], [-.8, -1.1], [.8, -1.1]]) { const wh = cyl(0.36, 0.36, 0.26, '#26222a', { w: 0.02, seg: 24 }); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.36, z); g.add(wh); const hub = cyl(0.14, 0.14, 0.28, '#c8ccd2', { w: 0 }); hub.rotation.z = Math.PI / 2; hub.position.set(x, 0.36, z); g.add(hub); }
    for (const x of [-.45, .45]) { const hl = ball(0.1, '#fff4c2', { w: 0.01 }); hl.position.set(x, 0.8, 2.06); hl.scale.z = .4; g.add(hl); }
    if (o.load !== false) { const r = rng(5); for (let i = 0; i < 9; i++) { const s = PROPS.sack({ label: ['#2f63c9', '#e0392f', '#3fa35b'][i % 3] }); s.scale.setScalar(.85); s.rotation.set(Math.PI / 2, 0, (r() - .5) * .4); s.position.set(-0.45 + (i % 3) * 0.45, 0.98 + Math.floor(i / 9) * .3, -1.4 + Math.floor(i / 3) * 0.75); g.add(s); } }
    return g;
  },
  // market stall: table + canopy + sacks of rice
  stall(o = {}) {
    const g = new THREE.Group();
    const t = PROPS.table({ w: 2.2, d: 1, h: 0.8, col: '#c98d4c' }); g.add(t);
    for (const x of [-1.05, 1.05]) for (const z of [-0.45, 0.45]) { const p = cyl(0.04, 0.04, 2.3, '#7a4524', { w: 0.01 }); p.position.set(x, 1.15, z); g.add(p); }
    const roof = box(2.6, 0.08, 1.5, o.roof || '#e0392f', { w: 0.02 }); roof.position.y = 2.3; roof.rotation.x = 0.12; g.add(roof);
    for (let i = 0; i < 5; i++) { const st = box(0.52, 0.02, 1.52, i % 2 ? '#f6f1e8' : (o.roof || '#e0392f'), { w: 0 }); st.position.set(-1.04 + i * 0.52, 2.35, 0); st.rotation.x = 0.12; g.add(st); }
    if (o.sacks !== false) for (let i = 0; i < 3; i++) { const s = PROPS.sack({ label: ['#2f63c9', '#e0392f', '#3fa35b'][i] }); s.scale.setScalar(0.7); s.position.set(-0.7 + i * 0.7, 0.83, 0); g.add(s); }
    return g;
  },
};
