// ---------- kit: a room (dining room / living room) ----------
// opts: { night: false, wall: '#f2d6a8', floor: '#b9773f', size: [8, 7] }
// Walls between the camera and the room hide themselves (cutaway), so the camera can orbit freely.
KITS.room = (S, o = {}) => {
  const sc = S.scene, night = !!o.night, [RW, RD] = o.size || [8, 7], WH = 3.2;
  sc.background = COL(night ? '#0c1430' : '#a8dcff');
  sc.add(new THREE.HemisphereLight(night ? '#5d6fb0' : '#fff6ea', night ? '#2a2030' : '#8a6a50', night ? 0.55 : 1.4));
  const sun = new THREE.DirectionalLight(night ? '#8fa8ff' : '#fff1d6', night ? 0.35 : 1.6); sun.position.set(-3, 9, 6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sc.add(sun);
  // floor planks
  for (let i = 0; i < RW / 0.5; i++) { const p = box(0.5, 0.1, RD, i % 2 ? (o.floor || '#b9773f') : '#ad6c35', { w: 0.003 }); p.position.set(-RW / 2 + 0.25 + i * 0.5, -0.05, 0); sc.add(p); }
  const wallMat = toon(o.wall || '#f2d6a8');
  const walls = [];
  function wall(w, pos, ry, normal, hole) {
    const g = new THREE.Group();
    if (!hole) { const m = box(w, WH, 0.16, wallMat, { w: 0.02 }); m.position.y = WH / 2; g.add(m); }
    else { // window opening [x, y, w, h]
      const [hx, hy, hw, hh] = hole;
      const parts = [[-w / 2, hx - hw / 2, 0, WH], [hx + hw / 2, w / 2, 0, WH], [hx - hw / 2, hx + hw / 2, 0, hy - hh / 2], [hx - hw / 2, hx + hw / 2, hy + hh / 2, WH]];
      for (const [x0, x1, y0, y1] of parts) { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) continue; const m = box(x1 - x0, y1 - y0, 0.16, wallMat, { w: 0.02 }); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); g.add(m); }
      const frame = new THREE.Group();
      for (const [x, y, fw, fh] of [[hx, hy - hh / 2, hw + .1, .08], [hx, hy + hh / 2, hw + .1, .08], [hx - hw / 2, hy, .08, hh], [hx + hw / 2, hy, .08, hh], [hx, hy, .05, hh], [hx, hy, hw, .05]]) { const f = box(fw, fh, 0.22, '#f6f1e8', { w: 0.012 }); f.position.set(x, y, 0); frame.add(f); }
      g.add(frame);
      // view outside: sky / night with moon
      const out = new THREE.Mesh(new THREE.PlaneGeometry(hw * 3, hh * 3), new THREE.MeshBasicMaterial({ color: night ? '#16224a' : '#9fd4ff' })); out.position.set(hx, hy, -1.2); g.add(out);
      if (night) { const moon = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); moon.position.set(hx + hw * .25, hy + hh * .2, -1.1); g.add(moon); }
      else { const hill = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#5cb85c' })); hill.position.set(hx - .3, hy - hh / 2 - .2, -1.1); g.add(hill); }
    }
    g.position.copy(pos); g.rotation.y = ry; sc.add(g); walls.push({ g, n: normal, p: pos.clone() });
  }
  wall(RW, V3(0, 0, -RD / 2), 0, V3(0, 0, 1), [1.2, 1.7, 1.6, 1.2]);
  wall(RD, V3(-RW / 2, 0, 0), Math.PI / 2, V3(1, 0, 0));
  wall(RD, V3(RW / 2, 0, 0), -Math.PI / 2, V3(-1, 0, 0));
  wall(RW, V3(0, 0, RD / 2), Math.PI, V3(0, 0, -1));
  // baseboards + decor
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), toon(o.rug || '#c0463e')); rug.rotation.x = -Math.PI / 2; rug.scale.y = 0.7; rug.position.y = 0.005; rug.receiveShadow = true; sc.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.3, 40), toon('#f2b52a')); rug2.rotation.x = -Math.PI / 2; rug2.scale.y = 0.7; rug2.position.y = 0.008; sc.add(rug2);
  const shelf = box(1.4, 1.8, 0.4, '#8a5228', { w: 0.025 }); at(shelf, -RW / 2 + 0.4, 0.9, -1.4, Math.PI / 2); sc.add(shelf);
  const r = rng(2); for (let i = 0; i < 6; i++) { const b = box(0.08, 0.3 + r() * .1, 0.22, ['#e0392f', '#2f63c9', '#3fa35b', '#f2b52a'][i % 4], { w: 0.008 }); at(b, -RW / 2 + 0.55, 1.25 + (i > 2 ? 0.5 : 0), -1.8 + (i % 3) * 0.15); sc.add(b); }
  const pic = box(1.0, 0.7, 0.04, '#7a4524', { w: 0.015 }); at(pic, -1.4, 1.9, -RD / 2 + 0.1); sc.add(pic);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.55), toon('#7fc4e8')); at(art, -1.4, 1.9, -RD / 2 + 0.125); sc.add(art);
  const mtn = new THREE.Mesh(new THREE.CircleGeometry(0.3, 3), toon('#3fa35b')); at(mtn, -1.45, 1.78, -RD / 2 + 0.13); mtn.rotation.z = Math.PI / 2; sc.add(mtn);
  const plant = new THREE.Group(); plant.add(cyl(0.2, 0.15, 0.4, '#c0463e', { w: 0.015 })); for (let i = 0; i < 5; i++) { const l = ball(0.18, '#3fa35b', { w: 0.012 }); l.scale.set(.6, 1.4, .3); l.position.set(Math.sin(i * 1.3) * .12, 0.45, Math.cos(i * 1.3) * .12); l.rotation.set(Math.sin(i) * .5, i, Math.cos(i) * .5); plant.add(l); } at(plant, RW / 2 - 0.6, 0.2, -RD / 2 + 0.6); sc.add(plant);
  // ceiling lamp (the warm light at night)
  const lamp = PROPS.lamp({ cord: 0.7, power: night ? 9 : 2 }); at(lamp, 0, WH - 0.7, 0); sc.add(lamp);
  return {
    ground: () => 0,
    tint: night ? '#c9c4e6' : null,
    update(S) { for (const w of walls) { const v = S.cam.position.clone().sub(w.p); w.g.visible = v.dot(w.n) > 0; } },
  };
};
