// ---------- shot list: "Dari mana nasi di piringmu?" ----------
// Times are seconds of the reference voice (audio/words_ref.json). Character's left = +x, it faces +z.
const SHOTS = [];
const DIN = { cols: PAL.red };                                   // the one eating
const TANI = { cols: PAL.blue, hat: 'caping' };                   // farmer
const DAGANG = { cols: PAL.green, hat: 'peci' };                  // market seller
const PELAUT = { cols: PAL.navy, hat: 'sailor', belt: false };    // sailor
const lookAt = (x, y, z) => V3(x, y, z);

// dinner table at night: guy on a chair, plate in front of him
function dinner(S, o = {}) {
  const t = PROPS.table({ w: 1.5, d: 0.9 }); S.scene.add(t);
  const chair = PROPS.chair(); at(chair, 0, 0, -0.75); S.scene.add(chair);
  const plate = PROPS.ricePlate(); at(plate, 0, 0.77, -0.12); S.scene.add(plate);
  const glass = cyl(0.05, 0.045, 0.16, '#bfe6ff', { w: 0.008 }); at(glass, 0.42, 0.85, -0.05); S.scene.add(glass);
  const ch = S.add(makeStick(DIN)); ch.root.position.set(0, -0.12, -0.72);
  const spoon = ch.hold('l', PROPS.spoon(), (s) => { s.rotation.set(-1.1, 0, 0.2); });
  S.scene.add(spoon);
  return { ch, plate, spoon };
}
const SIT = { lLeg: [1.45, 0.1, 1.45], rLeg: [1.45, 0.1, 1.45] };

// A: "Pernah kepikiran, sepiring nasi ini" — push in on him staring at his plate
SHOTS.push(shot3d({ start: 0, end: 2.95, tr: 'whip', kit: 'room', kitOpts: { night: true },
  build(S) { S.d = dinner(S); },
  update(S, lt, t) {
    const { ch } = S.d;
    ch.pose(Object.assign({}, SIT, { lean: 0.18 + Math.sin(t * 1.3) * .02, head: [0.1 * Math.sin(t * .8), 0.32, 0.06],
      lArm: { ik: [0.12, 0.95, 0.5] }, rArm: { ik: [-0.32, 1.25 + Math.sin(t * 6) * .01, 0.32] } }));
    ch.face = { eyes: 'normal', look: [0, 1], mouth: lt > 1.2 ? 'o' : 'flat', brows: lt > 0.5 ? 'worried' : null, blink: blinkAt(t) };
    const k = easeOut(clamp(lt / 2.95));
    aim(S.cam, orbit(V3(0, 1.0, -0.4), lerp(35, 20, k), lerp(3.6, 2.6, k), lerp(1.7, 1.5, k)).add(drift(t, .02)), V3(0, lerp(1.0, 1.05, k), -0.45));
  } }));

// B: "sudah menempuh perjalanan sejauh apa?" — crane up over the plate, he scratches his head
SHOTS.push(shot3d({ start: 2.95, end: 5.9, tr: 'whip', kit: 'room', kitOpts: { night: true },
  build(S) { S.d = dinner(S); },
  update(S, lt, t) {
    const { ch } = S.d;
    const sc = Math.sin(lt * 18) * 0.03;
    ch.pose(Object.assign({}, SIT, { lean: 0.05, head: [0, -0.15, 0.18], lArm: { ik: [0.12, 0.95, 0.45] }, rArm: { ik: [-0.36 + sc, 1.78, 0.05] } }));
    ch.face = { eyes: 'normal', look: [0.6, -1], mouth: 'sad', brows: 'up', blink: blinkAt(t, 2) };
    const k = ease(clamp(lt / 2.9));
    aim(S.cam, V3(lerp(0.4, 0.15, k), lerp(1.2, 3.4, k), lerp(1.4, 1.6, k)).add(drift(t, .02)), V3(0, lerp(0.95, 0.95, k), lerp(-0.2, -0.35, k)));
  } }));

// C: "Semuanya dimulai di sawah." — fly low over young rice to the farmer on the dike, he waves
SHOTS.push(shot3d({ start: 5.9, end: 9.3, tr: 'whip', kit: 'sawah', kitOpts: { growth: 0.25 },
  build(S) { S.tani = S.add(makeStick(TANI)); S.tani.root.position.set(0, 0, 2.5); S.tani.root.rotation.y = 0.35; },
  update(S, lt, t) {
    const ch = S.tani;
    ch.pose(idlePose(t, { rArm: lt > 1.2 ? waveArm(t) : [0.05, 0.3, 0.25], lArm: [0.05, 0.3, 0.3] }));
    ch.face = { eyes: lt > 1.2 ? 'happy' : 'normal', mouth: 'grin', blink: blinkAt(t) };
    const k = easeOut(clamp(lt / 3.4));
    aim(S.cam, V3(lerp(-6, -1.6, k), lerp(1.3, 1.2, k), lerp(16, 6.4, k)).add(drift(t, .04)), V3(lerp(-2, 0, k), 1.05, 2.5));
  } }));

// D: "Petani menanam bibit padi satu per satu," — planting while stepping backwards, camera orbits
const PLANT = { x: 2.6, z: 2.0 };
function planter(S, lt, t, walk = true) {
  const ch = S.tani, cyc = (t * 0.85) % 1, dip = Math.sin(clamp(cyc / 0.55) * Math.PI);
  ch.root.position.set(PLANT.x, S.kit.ground(PLANT.x, PLANT.z), PLANT.z - (walk ? lt * 0.12 : 0));
  ch.pose({ lean: 0.85 + dip * 0.12, lLeg: [0.35, 0.2, 0.55], rLeg: [-0.05, 0.2, 0.5], bob: -0.1,
    lArm: { ik: [0.22, 0.72, 0.42] }, rArm: { ik: [-0.12, lerp(0.55, 0.12, dip), lerp(0.5, 0.62, dip)] }, head: [0, -0.45, 0] });
  return dip;
}
function plantedRows(S, z0) { // the seedlings already in the mud in front of him
  const g = new THREE.Group(); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const s = PROPS.seedlings(5); s.scale.setScalar(0.9); at(s, PLANT.x - 0.8 + j * 0.4, -0.2, z0 + 0.5 + i * 0.42); g.add(s); } S.scene.add(g); return g;
}
SHOTS.push(shot3d({ start: 9.3, end: 12.3, tr: 'cut', kit: 'sawah', kitOpts: { growth: 0.12, empty: [[0.3, 0.25, 10.3, 4.75]] },
  build(S) {
    S.tani = S.add(makeStick(TANI)); plantedRows(S, 2.0);
    S.tani.hold('l', PROPS.seedlings(9), (o) => o.rotation.set(0.3, 0, 0.2)); S.scene.add(S.tani.props[0].obj);
    S.tani.hold('r', PROPS.seedlings(3), (o) => o.rotation.set(0.2, 0, -0.1)); S.scene.add(S.tani.props[1].obj);
  },
  update(S, lt, t) {
    planter(S, lt, t);
    S.tani.face = { eyes: 'normal', look: [0, 1], mouth: 'smile', blink: blinkAt(t, 1) };
    const p = S.tani.root.position;
    aim(S.cam, orbit(V3(p.x, 0, p.z), lerp(40, 110, ease(clamp(lt / 3))), 3.4, 1.4).add(drift(t, .03)), V3(p.x, 0.75, p.z + 0.2));
  } }));

// E: "langsung di lumpur yang berair." — low close-up at the water, the hand pushes a seedling into the mud
SHOTS.push(shot3d({ start: 12.3, end: 15.0, tr: 'whip', kit: 'sawah', kitOpts: { growth: 0.12, empty: [[0.3, 0.25, 10.3, 4.75]] },
  build(S) {
    S.tani = S.add(makeStick(TANI)); plantedRows(S, 2.0);
    S.tani.hold('l', PROPS.seedlings(9), (o) => o.rotation.set(0.3, 0, 0.2)); S.scene.add(S.tani.props[0].obj);
    S.tani.hold('r', PROPS.seedlings(3), (o) => o.rotation.set(0.2, 0, -0.1)); S.scene.add(S.tani.props[1].obj);
    S.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
    S.ring.rotation.x = -Math.PI / 2; S.scene.add(S.ring);
  },
  update(S, lt, t) {
    const dip = planter(S, lt, t, false);
    S.tani.face = { eyes: 'happy', mouth: 'smile' };
    const h = S.tani.handWorld('r');
    const cyc = (t * 0.85) % 1, rk = clamp((cyc - 0.25) / 0.6); S.ring.position.set(h.x, -0.115, h.z); S.ring.scale.setScalar(0.05 + rk * 0.35); S.ring.material.opacity = (1 - rk) * 0.8 * (rk > 0 ? 1 : 0);
    const p = S.tani.root.position;
    aim(S.cam, V3(p.x - 2.5 + lt * .1, 0.45, p.z + 2.9).add(drift(t, .015)), V3(p.x - 0.1, 0.45, p.z + 0.5));
  } }));

// F: "Sekitar tiga sampai empat bulan kemudian, padinya menguning dan siap dipanen." — time-lapse, rice grows and turns gold
SHOTS.push(shot3d({ start: 15.0, end: 20.6, tr: 'whip', kit: 'sawah', kitOpts: { growth: 0.12 },
  build(S) { S.tani = S.add(makeStick(TANI)); S.tani.root.position.set(0, 0, 2.6); S.tani.root.rotation.y = 0.5; S.sickle = S.tani.hold('r', PROPS.sickle(), o => o.rotation.set(0, 0, -0.4)); S.scene.add(S.sickle); },
  update(S, lt, t) {
    const g = kf(lt, [[0.3, 0.12], [3.4, 1]]), ripe = kf(lt, [[2.2, 0], [3.9, 1]]);
    S.kit.grow(g, ripe);
    const ch = S.tani, ok = lt > 3.9;
    S.sickle.visible = ok;
    ch.pose(idlePose(t, ok ? { rArm: [-0.4, 2.0 + Math.sin(lt * 9) * .1 * Math.exp(-(lt - 3.9) * 2), 0.6], lArm: [0.05, 0.5, 1.6] } : { lArm: [0.05, 0.5, 1.6], rArm: [0.05, 0.5, 1.6] }));
    ch.face = { eyes: ok ? 'happy' : 'normal', look: [ok ? 0 : -1, 0.3], mouth: ok ? 'grin' : 'smile', blink: blinkAt(t, 3), blush: ok };
    const k = ease(clamp(lt / 5.6));
    aim(S.cam, orbit(V3(0, 0, 2.6), lerp(-60, -15, k), lerp(9, 4.2, k), lerp(4.5, 1.6, k)).add(drift(t, .03)), V3(0, lerp(0.6, 1.0, k), 2.6));
  },
  over(ctx, lt) { // day counter in a little sign
    const days = Math.round(kf(lt, [[0.3, 0], [3.6, 110]]));
    if (lt > 0.2 && lt < 4.4) { const a = clamp((lt - .2) / .2) * clamp((4.4 - lt) / .2), s = .9 + .1 * backOut(clamp((lt - .2) / .3));
      ctx.globalAlpha = a; ctx.translate(540, 330); ctx.scale(s, s); rrect(ctx, -190, -70, 380, 140, 30); fillStroke(ctx, '#fff7e0', 8);
      text(ctx, `hari ${days}`, 0, 8, 78, INK, null, 0, 'Poppins', 700); }
  } }));

// G1: "Gabahnya digiling jadi beras," — the seller heaves a sack of rice onto the stall
SHOTS.push(shot3d({ start: 20.6, end: 23.05, tr: 'whip', kit: 'city', kitOpts: { market: false },
  build(S) {
    const st = PROPS.stall({ roof: '#e0392f' }); at(st, 4.6, 0.15, -1, -Math.PI / 2); S.scene.add(st);
    S.sack = PROPS.sack({ label: '#2f63c9' }); S.scene.add(S.sack);
    S.dg = S.add(makeStick(DAGANG)); S.dg.root.position.set(3.75, 0.15, -2.3); S.dg.root.rotation.y = Math.PI * 0.9;
  },
  update(S, lt, t) {
    const lift = ease(clamp((lt - 0.4) / 1.2));
    const sackPos = V3(lerp(3.6, 4.2, lift), lerp(0.15, 0.95, lift), lerp(-2.95, -2.2, lift)); S.sack.position.copy(sackPos); S.sack.rotation.set(0, 0.3, 0);
    const ch = S.dg; ch.root.updateMatrixWorld(true);
    const L = ch.root.worldToLocal(sackPos.clone().add(V3(0.2, 0.45, 0))), R = ch.root.worldToLocal(sackPos.clone().add(V3(-0.2, 0.45, 0)));
    ch.pose({ lean: lerp(0.55, 0.05, lift), lLeg: [0.25, 0.12, 0.3 * (1 - lift)], rLeg: [-0.1, 0.12, 0.3 * (1 - lift)], lArm: { ik: L.toArray() }, rArm: { ik: R.toArray() }, head: [0, lerp(0.3, -0.1, lift), 0] });
    ch.face = { eyes: lift < 1 ? 'closed' : 'happy', mouth: lift < 1 ? 'flat' : 'grin', brows: lift < 1 ? 'angry' : null };
    aim(S.cam, V3(lerp(2.3, 2.0, lt / 2.4), 1.35, lerp(-5.2, -4.8, lt / 2.4)).add(drift(t, .025)), V3(3.9, 1.0, -2.4));
    camShake(S.cam, lt, 1.6, 0.03);
  } }));

// G2: "lalu diangkut truk ke pasar di kota." — the truck rolls in to the market, camera low on the curb
SHOTS.push(shot3d({ start: 23.05, end: 25.85, tr: 'whip', kit: 'city', kitOpts: { market: true },
  build(S) { S.truck = PROPS.truck(); S.scene.add(S.truck); S.dg = S.add(makeStick(DAGANG)); S.dg.root.position.set(4.0, 0.15, 2.2); S.dg.root.rotation.y = -1.9; },
  update(S, lt, t) {
    const z = kf(lt, [[0, -26], [2.4, -1.6, easeOut]]);
    S.truck.position.set(1.7, Math.sin(lt * 30) * 0.01, z);
    for (const c of S.truck.children) if (c.children[0] && c.children[0].geometry && c.children[0].geometry.type === 'CylinderGeometry' && c.rotation.z) c.rotation.x = -z / 0.36;
    S.dg.pose(idlePose(t, { rArm: lt > 1.6 ? waveArm(t) : [0.05, 0.3, 0.3] }));
    S.dg.face = { eyes: 'normal', look: [-1, 0], mouth: lt > 1.6 ? 'grin' : 'smile', blink: blinkAt(t) };
    const k = ease(clamp(lt / 2.8));
    aim(S.cam, V3(lerp(3.3, 3.0, k), lerp(0.45, 0.9, k), lerp(4.5, 5.6, k)).add(drift(t, .03)), V3(lerp(1.7, 2.6, k), lerp(1.2, 1.2, k), lerp(-8, 0.5, k)));
  } }));

// H: "Tapi kalau stok di dalam negeri kurang," — the stall is empty, the seller shrugs
SHOTS.push(shot3d({ start: 25.85, end: 28.8, tr: 'whip', kit: 'city', kitOpts: { market: false },
  build(S) { const st = PROPS.stall({ roof: '#2f63c9', sacks: false }); at(st, 4.6, 0.15, 0, -Math.PI / 2); S.scene.add(st); S.dg = S.add(makeStick(DAGANG)); S.dg.root.position.set(5.5, 0.15, 0); S.dg.root.rotation.y = -Math.PI / 2; },
  update(S, lt, t) {
    const sh = ease(clamp((lt - 0.9) / 0.4)) * (1 - ease(clamp((lt - 2.3) / 0.4)));
    S.dg.pose(idlePose(t, { lArm: [0.4 * sh, lerp(0.25, 1.1, sh), lerp(0.25, 1.4, sh)], rArm: [0.4 * sh, lerp(0.25, 1.1, sh), lerp(0.25, 1.4, sh)], head: [0, 0.05, 0.12 * sh], bob: sh * 0.03 }));
    S.dg.face = { eyes: 'normal', look: [0, 0.3], mouth: 'sad', brows: 'worried', blink: blinkAt(t, 1) };
    const k = easeOut(clamp(lt / 2.9));
    aim(S.cam, V3(lerp(1.4, 2.6, k), lerp(1.5, 1.4, k), lerp(-1.6, -0.6, k)).add(drift(t, .02)), V3(5.0, lerp(1.0, 1.25, k), 0));
  } }));

// I: "beras bahkan datang naik kapal dari negara lain." — cargo ship full of sacks, sailor waves, camera cranes up
SHOTS.push(shot3d({ start: 28.8, end: 32.4, tr: 'whip', kit: 'ship', kitOpts: { cargo: true },
  build(S) { S.pl = S.add(makeStick(PELAUT)); S.pl.root.position.set(-0.6, 0, 0.6); S.pl.root.rotation.y = 0.3; },
  update(S, lt, t) {
    S.pl.pose(idlePose(t, { rArm: waveArm(t, 2), lArm: [0.05, 0.4, 1.5] }));
    S.pl.face = { eyes: 'happy', mouth: 'grin', blink: 0 };
    const k = ease(clamp(lt / 3.6));
    aim(S.cam, orbit(V3(-0.6, 0, 0.6), lerp(10, 60, k), lerp(3.4, 5.8, k), lerp(1.3, 3.8, k)).add(drift(t, .03)), V3(-0.6, lerp(1.1, 0.6, k), lerp(0.6, -0.6, k)));
  } }));

// J: "Jadi, jangan sisakan nasimu. Perjalanannya panjang banget." — he eats every grain, the camera pulls back
SHOTS.push(shot3d({ start: 32.4, end: 37.5, tr: 'cut', kit: 'room', kitOpts: { night: true },
  build(S) { S.d = dinner(S); },
  update(S, lt, t) {
    const { ch, plate } = S.d;
    const cyc = (lt * 0.9) % 1, up = Math.sin(clamp(cyc / 0.7) * Math.PI);
    const eating = lt < 3.2;
    const tgt = eating ? [lerp(0.1, 0.02, up), lerp(0.95, 1.38, up), lerp(0.55, 0.38, up)] : [0.18, 0.9, 0.42];
    ch.pose(Object.assign({}, SIT, { lean: eating ? 0.12 : -0.05, head: [0, eating ? 0.15 - up * .1 : -0.05, 0], lArm: { ik: tgt }, rArm: eating ? [0.2, 0.3, 1.2] : { ik: [-0.28, 1.02, 0.12] } }));
    const chew = eating && up > 0.8 ? 'o' : (eating ? 'smile' : 'grin');
    ch.face = { eyes: eating ? 'normal' : 'happy', look: [0, eating ? 1 - up : 0], mouth: chew, blush: !eating, blink: blinkAt(t, 4) };
    const left = clamp(1 - lt / 3.2); plate.children[1].scale.set(Math.max(.05, left), 0.75 * Math.max(.05, left), Math.max(.05, left));
    plate.children.forEach((c, i) => { if (i > 1) c.visible = (i - 2) / 26 < left; });
    const k = ease(clamp((lt - 0.4) / 4.4));
    aim(S.cam, orbit(V3(0, 1, -0.4), lerp(15, -35, k), lerp(2.5, 5.2, k), lerp(1.4, 2.6, k)).add(drift(t, .02)), V3(0, lerp(1.15, 1.0, k), -0.4));
  } }));
