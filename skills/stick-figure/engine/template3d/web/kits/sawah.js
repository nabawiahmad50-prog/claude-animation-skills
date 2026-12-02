// ---------- kit: rice fields (sawah) ----------
// opts: { growth: 0..1 (seedling -> tall), ripe: 0..1 (green -> gold), planted: 0..1 (share of clumps present),
//         empty: [[x0, z0, x1, z1], ...] areas with no rice (e.g. where a farmer is planting) }
// Paddies are flooded (y = -0.12); dikes (pematang) are dry paths at y = 0 along x = 0 and z = +-PADDY.
KITS.sawah = (S, o = {}) => {
  const sc = S.scene;
  skyDome(sc, '#3a8ef0', '#bfe6ff', { sunDir: V3(.5, .35, -.8), sunSize: .03 });
  const L = daylight(sc, { dir: V3(5, 11, 6), area: 12 });
  clouds(sc, 11, 8, { y: 18 });
  const WATER = -0.12, P = 5; // paddy size
  // muddy floor + water
  const mud = flat(160, 160, toon('#7a5a3a')); mud.position.y = -0.35; sc.add(mud);
  const water = flat(160, 160, toon('#8fd0d8', { opacity: 0.82 })); water.position.y = WATER; water.material.depthWrite = false; water.renderOrder = 2; water.receiveShadow = true; sc.add(water);
  // dikes
  const dikes = [];
  const dike = (x, z, w, d) => { const m = box(w, 0.5, d, '#8a6a3a', { w: 0.015 }); m.position.set(x, -0.25, z); sc.add(m); const top = flat(w - 0.02, d - 0.02, toon('#7fb94a')); top.position.set(x, 0.002, z); sc.add(top); dikes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); };
  for (let i = -6; i <= 6; i++) dike(0 + i * (P * 2 + 0.6), 0, 0.6, 140);
  for (let j = -6; j <= 6; j++) dike(0, j * P, 140, 0.5);
  // rice: instanced clumps of thin cones. S.kit.grow(growth, ripe) re-sizes and re-colours them (time-lapse).
  const r = rng(21), planted = o.planted ?? 1, empty = o.empty || [];
  const blade = new THREE.ConeGeometry(0.02, 1, 4); blade.translate(0, 0.5, 0);
  const green = COL('#5cc244'), gold = COL('#e8b830');
  const N = 42000, inst = new THREE.InstancedMesh(blade, toon('#ffffff'), N); inst.castShadow = true; inst.receiveShadow = true;
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), toon('#f2c94c'), Math.ceil(N / 5)); heads.castShadow = true;
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(), BL = [];
  const onDike = (x, z) => dikes.some(([a, b, c, d]) => x > a - .25 && x < c + .25 && z > b - .25 && z < d + .25);
  for (let gx = -18; gx <= 18 && BL.length < N - 6; gx += 0.42) for (let gz = -26; gz <= 14 && BL.length < N - 6; gz += 0.42) {
    const x = gx + (r() - .5) * .08, z = gz + (r() - .5) * .08;
    if (onDike(x, z) || r() > planted || empty.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) continue;
    const far = Math.hypot(x, z - 2) > 12;
    const hj = 0.85 + r() * .3, cj = 0.85 + r() * .25, rj = 0.8 + r() * .4;
    for (let k = 0; k < (far ? 3 : 5); k++) {
      e.set((r() - .5) * .5, r() * TAU, (r() - .5) * .5);
      BL.push({ p: V3(x + (r() - .5) * .05, WATER - 0.05, z + (r() - .5) * .05), q: new THREE.Quaternion().setFromEuler(e), h: hj * (0.8 + r() * .4), cj, rj });
    }
  }
  inst.count = BL.length; heads.count = Math.ceil(BL.length / 5);
  const col = new THREE.Color(), one = V3(1, 1, 1), hq = new THREE.Quaternion();
  function grow(g, ripe) {
    const H = 0.25 + g * 0.75;
    BL.forEach((b, i) => {
      m4.compose(b.p, b.q, V3(1, H * b.h, 1)); inst.setMatrixAt(i, m4);
      col.copy(green).lerp(gold, clamp(ripe * b.rj)).multiplyScalar(b.cj); inst.setColorAt(i, col);
      if (i % 5 === 0) { const k = clamp((ripe - 0.35) / 0.4) ; const top = V3(0, H * b.h * .95, 0).applyQuaternion(b.q).add(b.p); m4.compose(top, hq, V3(k, 2.2 * k, k)); heads.setMatrixAt(i / 5, m4); }
    });
    inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  }
  grow(o.growth ?? 1, o.ripe ?? 0);
  sc.add(inst, heads);
  // far mountains, palms, a hut
  for (const [x, z, s, c] of [[-40, -90, 26, '#4f8f5a'], [10, -110, 34, '#5a9a66'], [60, -85, 22, '#4f8f5a'], [-90, -60, 20, '#5a9a66']]) { const m = cone(s, s * 0.9, c, { w: 0, seg: 6 }); m.position.set(x, s * .45 - 1, z); sc.add(m); }
  const palm = (x, z, h = 5) => { const g = new THREE.Group(); const t = cyl(0.12, 0.18, h, '#8a6a3a', { w: 0.02, seg: 10 }); t.position.y = h / 2; t.rotation.z = 0.08; g.add(t); for (let i = 0; i < 7; i++) { const f = ball(0.9, '#3a9a4a', { w: 0.02, seg: 10 }); f.scale.set(1.4, 0.12, 0.35); f.position.set(Math.cos(i * .9) * .9, h + .05, Math.sin(i * .9) * .9); f.rotation.y = -i * .9; f.rotation.z = -0.35; g.add(f); } g.position.set(x, 0, z); sc.add(g); };
  palm(-12, -14); palm(-9.5, -16, 6); palm(13, -12); palm(16, -18, 6.5); palm(-22, 4); palm(24, 2, 5.5);
  const hut = new THREE.Group(); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = cyl(.07, .07, 1.6, '#8a5228', { w: .012 }); p.position.set(x, .8, z); hut.add(p); }
  const fl = box(2.3, .1, 2.3, '#c98d4c', { w: .015 }); fl.position.y = .7; hut.add(fl); const roof = cone(2.1, 1.1, '#b5894a', { w: .03, seg: 4 }); roof.rotation.y = Math.PI / 4; roof.position.y = 2.1; hut.add(roof);
  hut.position.set(7.5, 0, -10); sc.add(hut);
  return {
    // feet stand on dikes (0) or in the flooded paddy (mud under the water)
    ground: (x, z) => onDike(x, z) ? 0 : WATER - 0.16,
    grow,
    update(S) { L.follow(S.chars[0] ? S.chars[0].root.position : V3()); },
  };
};
