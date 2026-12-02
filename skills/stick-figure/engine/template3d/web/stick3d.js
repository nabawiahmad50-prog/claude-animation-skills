// ---------- the stick figure: a 3D rig that reads as 2D ink from every side ----------
// Limbs are unlit black capsules (a round-capped stroke from any angle), the head is a white toon sphere with
// an ink outline, and the face is a canvas sprite redrawn every frame for the camera's angle
// (front, three-quarter, profile, back). Torso = striped toon bean.
const PAL = {
  red: ['#e0392f', '#f6f1e8'], blue: ['#2f63c9', '#f6f1e8'], yellow: ['#f2b52a', '#f2b52a'], green: ['#3fa35b', '#3fa35b'],
  navy: ['#2a3f8f', '#f6f1e8'], purple: ['#7a4bc4', '#7a4bc4'], orange: ['#f07a26', '#f07a26'], teal: ['#1d9a9a', '#f6f1e8'],
  white: ['#f4f0e6', '#f4f0e6'], batik: ['#8a4a22', '#e8c36a'], grey: ['#7a8088', '#7a8088'],
};
const RAMP_HEAD = rampTex([214, 255]), RAMP_BODY = rampTex([170, 255]);
const BLACK_MAT = new THREE.MeshBasicMaterial({ color: INK });
const HIP = 0.6, SHO = 0.47, HEAD_Y = 0.93, HEAD_R = 0.36, UPPER = 0.28, LOWER = 0.26, THIGH = 0.31, SHIN = 0.31;

function makeStick(o = {}) {
  const cols = o.cols || PAL.red;
  const root = new THREE.Group(), upper = new THREE.Group(), headG = new THREE.Group();
  upper.position.y = HIP; root.add(upper); headG.position.y = HEAD_Y; upper.add(headG);
  const LIMB = new THREE.CapsuleGeometry(0.032, 1, 6, 12);
  const seg = (parent) => { const m = new THREE.Mesh(LIMB, BLACK_MAT); m.castShadow = true; parent.add(m); return m; };
  const L = { lUp: seg(upper), lLo: seg(upper), rUp: seg(upper), rLo: seg(upper), lTh: seg(root), lSh: seg(root), rTh: seg(root), rSh: seg(root) };
  const blob = (parent, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), BLACK_MAT); m.castShadow = true; parent.add(m); return m; };
  const hand = { l: blob(upper, 0.058), r: blob(upper, 0.058) };
  const foot = { l: blob(root, 1), r: blob(root, 1) };
  for (const f of [foot.l, foot.r]) f.scale.set(0.085, 0.05, 0.13);

  // torso bean with stripes + belt
  const tex = canvasTex(64, 512, (c, w, h) => {
    c.fillStyle = cols[0]; c.fillRect(0, 0, w, h);
    if (cols[1] !== cols[0]) { c.fillStyle = cols[1]; for (let i = 0; i < 7; i++) c.fillRect(0, 70 + i * 52, w, 26); }
    if (o.belt !== false) { c.fillStyle = '#4a2c1c'; c.fillRect(0, 388, w, 28); }
    if (o.vest) { c.fillStyle = o.vest; c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h); }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const torso = ink(new THREE.CapsuleGeometry(0.235, 0.2, 10, 28), toon('#ffffff', { map: tex, ramp: RAMP_BODY }), 0.026, { receive: false });
  torso.position.y = 0.3; torso.scale.z = 0.74; upper.add(torso);
  if (o.belt !== false) { const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.02), toon('#e8c04a')); buckle.position.set(0, 0.1 - 0.0, 0.176); upper.add(buckle); torso.buckle = buckle; }

  // head
  const head = ink(new THREE.SphereGeometry(HEAD_R, 40, 28), toon('#f6f2ea', { ramp: RAMP_HEAD }), 0.03, { receive: false });
  headG.add(head);
  // face sprite
  const fc = document.createElement('canvas'); fc.width = fc.height = 512;
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: ftex, transparent: true, depthWrite: false }));
  root.add(face);
  // hats
  if (o.hat) headG.add(makeHat(o.hat, o.hatCol));

  // soft contact shadow, like the 2D one
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshBasicMaterial({ color: '#28141e', transparent: true, opacity: 0.2, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 0.62; shadow.position.y = 0.012; shadow.renderOrder = 1; root.add(shadow);

  const ch = { root, upper, headG, face: { eyes: 'normal', mouth: 'smile', look: [0, 0], blink: 0, talk: 0, brows: null, blush: false, ...(o.face || {}) }, patch: o.patch || 0, props: [] };
  const Y = V3(0, 1, 0), X = V3(1, 0, 0);
  function place(m, a, b) { const d = V3().subVectors(b, a), len = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, Math.max(len, 1e-3), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); }
  function angLimb(base, side, [fw, out, bend], l1, l2, down) {
    // fw: swing forward (+) / back (-); out: raise sideways (0 = hanging, PI/2 = horizontal, PI = straight up); bend: elbow/knee
    const dir = V3(side * Math.sin(out), -Math.cos(out), 0).applyAxisAngle(X, -fw).normalize();
    const mid = base.clone().addScaledVector(dir, l1);
    const d2 = dir.clone().applyAxisAngle(X, down ? bend : -bend);
    return [base, mid, mid.clone().addScaledVector(d2, l2)];
  }
  function ikLimb(base, side, T, l1, l2) {
    const v = V3().subVectors(T, base); const dist = clamp(v.length(), 0.05, l1 + l2 - 1e-3); const dir = v.normalize();
    const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const pole = V3(side * 0.5, -0.6, -0.45); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const mid = base.clone().addScaledVector(dir, x).addScaledVector(pole, h);
    return [base, mid, base.clone().addScaledVector(dir, dist)];
  }
  // p: { lArm, rArm: [fw, out, bend] | {ik: [x,y,z] in root space}, lLeg, rLeg: [fw, out, bend], bob, lean, sway, head: [yaw, pitch, roll] }
  ch.pose = (p = {}) => {
    const bob = p.bob || 0;
    upper.position.y = HIP + bob; upper.rotation.set(p.lean || 0, 0, p.sway || 0);
    const hd = p.head || [0, 0, 0]; headG.rotation.set(hd[1] || 0, hd[0] || 0, hd[2] || 0, 'YXZ');
    root.updateMatrixWorld(true);
    for (const [k, side] of [['l', 1], ['r', -1]]) { // character's left = +x (it faces +z)
      const S = V3(side * 0.2, SHO, 0); const a = p[k + 'Arm'] || [0.05, 0.28, 0.25];
      let pts;
      if (a.ik) { const T = upper.worldToLocal(root.localToWorld(V3(...a.ik))); pts = ikLimb(S, side, T, UPPER, LOWER); }
      else pts = angLimb(S, side, a, UPPER, LOWER, false);
      place(L[k + 'Up'], pts[0], pts[1]); place(L[k + 'Lo'], pts[1], pts[2]); hand[k].position.copy(pts[2]);
      const Hp = V3(side * 0.11, HIP + bob * .5, 0); const g = p[k + 'Leg'] || [0, 0.06, 0];
      const lp = angLimb(Hp, side, g, THIGH, SHIN, true);
      place(L[k + 'Th'], lp[0], lp[1]); place(L[k + 'Sh'], lp[1], lp[2]); foot[k].position.copy(lp[2]).add(V3(0, 0.03, 0.05));
    }
    root.updateMatrixWorld(true);
    for (const pr of ch.props) { const hp = ch.handWorld(pr.side); pr.obj.position.copy(hp); if (pr.fn) pr.fn(pr.obj, hp); }
  };
  ch.handWorld = side => hand[side].getWorldPosition(V3());
  ch.headWorld = () => headG.getWorldPosition(V3());
  // hold(side, obj, fn): obj follows the hand every frame (fn(obj, handPos) may rotate/offset it)
  ch.hold = (side, obj, fn) => { ch.props.push({ side, obj, fn }); return obj; };
  ch.setTint = c => { face.material.color.set(c); };

  // ---- face, redrawn for the camera every frame ----
  ch.faceCam = cam => {
    root.updateMatrixWorld(true);
    const hw = ch.headWorld(), q = headG.getWorldQuaternion(new THREE.Quaternion());
    const f = V3(0, 0, 1).applyQuaternion(q), up = V3(0, 1, 0).applyQuaternion(q);
    const toCam = cam.position.clone().sub(hw); const dist = toCam.length(); toCam.normalize();
    const front = f.dot(toCam);
    // sprite sits just in front of the sphere, scaled so it lines up with the head's outline
    const d = HEAD_R * 1.04; face.position.copy(root.worldToLocal(hw.clone().addScaledVector(toCam, d)));
    const sc = 2 * HEAD_R * (dist - d) / dist; face.scale.set(sc, sc, 1);
    // where the face points on screen, in head radii
    const camR = V3(1, 0, 0).applyQuaternion(cam.quaternion), camU = V3(0, 1, 0).applyQuaternion(cam.quaternion);
    const kx = clamp(f.dot(camR), -1, 1), ky = clamp(-f.dot(camU), -1, 1);
    const rot = Math.atan2(up.dot(camR), up.dot(camU)) * -1; // head roll on screen
    drawFace(fc.getContext('2d'), fc.width, front, kx, ky, rot);
    ftex.needsUpdate = true;
  };
  function drawFace(ctx, s, front, kx, ky, rot) {
    const F = ch.face, R = s / 2 * 0.985, cx = s / 2, cy = s / 2;
    ctx.clearRect(0, 0, s, s);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(rot); ctx.translate(-cx, -cy);
    const strap = () => { ctx.beginPath(); ctx.moveTo(cx - R * 1.1, cy - 0.62 * R - ky * .3 * R); ctx.lineTo(cx + R * 1.1, cy - 0.02 * R - ky * .3 * R); ctx.lineWidth = 0.075 * R; ctx.strokeStyle = INK; ctx.stroke(); };
    if (front < -0.3) { if (ch.patch) { ctx.save(); ctx.translate(s, 0); ctx.scale(-1, 1); strap(); ctx.restore(); } ctx.restore(); return; }
    ctx.globalAlpha = clamp((front + 0.3) / 0.25);
    const fx = cx + kx * R * 0.62, fy = cy + ky * R * 0.5;              // face centre slides as the head turns
    const sx = Math.sqrt(Math.max(0.05, 1 - kx * kx)), sy = Math.sqrt(Math.max(0.2, 1 - ky * ky)); // foreshortening
    const sep = 0.36 * R * sx, eyeY = fy - 0.06 * R * sy;
    const blink = F.blink >= 1 || F.eyes === 'closed';
    if (ch.patch) strap();
    const eye = (side) => {
      if (sx < 0.45 && side === -Math.sign(kx || 1)) return; // far eye hides in profile
      const x = fx + side * sep;
      if (ch.patch === side) { ctx.beginPath(); ctx.ellipse(x, eyeY, 0.21 * R * Math.max(.5, sx), 0.18 * R * sy, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); return; }
      ctx.lineWidth = 0.055 * R; ctx.strokeStyle = INK; ctx.lineCap = 'round';
      if (blink) { ctx.beginPath(); ctx.moveTo(x - 0.13 * R * sx, eyeY); ctx.lineTo(x + 0.13 * R * sx, eyeY); ctx.stroke(); return; }
      if (F.eyes === 'happy') { ctx.beginPath(); ctx.arc(x, eyeY + 0.05 * R, 0.12 * R * sx, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return; }
      const big = F.eyes === 'wide' ? 1.3 : 1;
      ctx.beginPath(); ctx.ellipse(x, eyeY, 0.15 * R * sx * big, 0.2 * R * sy * big, 0, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      const lk = F.look || [0, 0];
      ctx.beginPath(); ctx.ellipse(x + (lk[0] * 0.06 + kx * 0.04) * R, eyeY + (lk[1] * 0.07 + 0.03) * R, 0.085 * R * Math.max(.6, sx) * (big > 1 ? .8 : 1), 0.095 * R * sy, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    };
    eye(1); eye(-1);
    if (F.brows) {
      ctx.lineWidth = 0.06 * R; ctx.strokeStyle = INK; ctx.lineCap = 'round';
      for (const side of [1, -1]) {
        if (sx < 0.45 && side === -Math.sign(kx || 1)) continue;
        const x = fx + side * sep, y = eyeY - 0.3 * R * sy; const tilt = F.brows === 'angry' ? -0.1 : F.brows === 'worried' ? 0.1 : 0; const lift = F.brows === 'up' ? -0.08 * R : 0;
        ctx.beginPath(); ctx.moveTo(x - side * 0.12 * R * sx, y + lift + tilt * R * -1 * 0); ctx.lineTo(x + side * 0.12 * R * sx, y + lift + tilt * R); ctx.stroke();
      }
    }
    if (F.blush) { ctx.fillStyle = 'rgba(240,120,120,.4)'; for (const side of [1, -1]) { ctx.beginPath(); ctx.ellipse(fx + side * sep * 1.25, fy + 0.2 * R, 0.09 * R * sx, 0.05 * R, 0, 0, TAU); ctx.fill(); } }
    // mouth
    const mx = fx, my = fy + 0.36 * R * sy, mw = 0.27 * R * sx;
    ctx.lineWidth = 0.055 * R; ctx.strokeStyle = INK; ctx.lineJoin = ctx.lineCap = 'round';
    const talk = clamp(F.talk || 0);
    const M = talk > 0.05 && (F.mouth === 'smile' || F.mouth === 'flat') ? 'open' : F.mouth;
    if (M === 'smile') { ctx.beginPath(); ctx.moveTo(mx - mw, my - .02 * R); ctx.quadraticCurveTo(mx, my + 0.2 * R * sy, mx + mw, my - .02 * R); ctx.stroke(); }
    else if (M === 'flat') { ctx.beginPath(); ctx.moveTo(mx - mw * .8, my + .04 * R); ctx.lineTo(mx + mw * .8, my + .04 * R); ctx.stroke(); }
    else if (M === 'sad') { ctx.beginPath(); ctx.moveTo(mx - mw * .8, my + .12 * R); ctx.quadraticCurveTo(mx, my - 0.06 * R, mx + mw * .8, my + .12 * R); ctx.stroke(); }
    else if (M === 'o') { ctx.beginPath(); ctx.ellipse(mx, my + .06 * R, 0.08 * R * sx, 0.11 * R * sy, 0, 0, TAU); ctx.fillStyle = '#7a2230'; ctx.fill(); ctx.stroke(); }
    else { // grin / open: filled mouth, opens with `talk`
      const open = M === 'grin' ? 0.22 : 0.06 + 0.22 * talk;
      ctx.beginPath(); ctx.moveTo(mx - mw, my - .02 * R); ctx.quadraticCurveTo(mx, my + (open * 2 + .04) * R * sy, mx + mw, my - .02 * R); ctx.closePath();
      ctx.fillStyle = '#7a2230'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(mx, my + (open * 1.4 + .06) * R * sy, mw * .5, 0.1 * R, 0, 0, TAU); ctx.fillStyle = '#e0656e'; ctx.fill(); ctx.restore();
      ctx.stroke();
    }
    ctx.restore();
  }
  ch.pose({});
  return ch;
}

function makeHat(kind, col) {
  const g = new THREE.Group();
  if (kind === 'bandana') {
    const cap = ink(new THREE.SphereGeometry(HEAD_R * 1.04, 32, 16, 0, TAU, 0, Math.PI * 0.42), col || '#d8312b', 0.022); cap.rotation.x = -0.25; g.add(cap);
    const k1 = ball(0.06, col || '#d8312b', { w: 0.015 }); k1.position.set(0.05, 0.12, -0.36); g.add(k1);
    for (const s of [-1, 1]) { const tail = box(0.05, 0.2, 0.02, col || '#d8312b', { w: 0.012 }); tail.position.set(0.05 + s * 0.06, 0.0, -0.39); tail.rotation.z = s * 0.35; g.add(tail); }
  } else if (kind === 'caping') { // Indonesian conical bamboo hat
    const c = cone(0.66, 0.32, col || '#e2bf73', { w: 0.02, seg: 36 }); c.position.y = 0.36; g.add(c);
    const band = cyl(0.33, 0.37, 0.05, '#8a5a2b', { w: 0.01 }); band.position.y = 0.27; g.add(band);
  } else if (kind === 'cap') {
    const cap = ink(new THREE.SphereGeometry(HEAD_R * 1.04, 32, 16, 0, TAU, 0, Math.PI * 0.4), col || '#2f63c9', 0.02); cap.rotation.x = -0.1; g.add(cap);
    const brim = cyl(0.22, 0.22, 0.03, col || '#2f63c9', { w: 0.012 }); brim.scale.set(1, 1, 0.7); brim.position.set(0, 0.2, 0.3); brim.rotation.x = 0.15; g.add(brim);
  } else if (kind === 'peci') {
    const p = cyl(0.3, 0.32, 0.2, col || '#262428', { w: 0.015, seg: 32 }); p.scale.z = 0.86; p.position.y = 0.3; p.rotation.x = -0.12; g.add(p);
  } else if (kind === 'sailor') {
    const p = cyl(0.3, 0.32, 0.14, col || '#f4f0e6', { w: 0.015, seg: 32 }); p.position.y = 0.3; g.add(p);
    const top = cyl(0.36, 0.36, 0.03, col || '#f4f0e6', { w: 0.012, seg: 32 }); top.position.y = 0.38; g.add(top);
  }
  return g;
}

// ---------- pose helpers (all depend only on time) ----------
// walk cycle: steps per second, stride
function walkPose(t, sp = 1.6, amp = 0.45, extra = {}) {
  const ph = t * TAU * sp, sw = Math.sin(ph) * amp;
  const knee = o => Math.max(0, -Math.sin(ph + o)) * 0.75;
  return Object.assign({ lLeg: [sw, 0.06, knee(0)], rLeg: [-sw, 0.06, knee(Math.PI)], lArm: [-sw * .8, 0.25, 0.3], rArm: [sw * .8, 0.25, 0.3], bob: Math.abs(Math.sin(ph)) * 0.035 }, extra);
}
const idlePose = (t, extra = {}) => Object.assign({ lArm: [0.05, 0.25 + Math.sin(t * 2) * .02, 0.25], rArm: [0.05, 0.25 + Math.sin(t * 2 + 1) * .02, 0.25], bob: Math.sin(t * 2.4) * 0.006 }, extra);
const waveArm = (t, sp = 2.2) => [-0.55, 2.2 + 0.22 * Math.sin(t * TAU * sp), 0.45 + 0.3 * Math.sin(t * TAU * sp)];
// mouth movement while the voice is speaking (t = shot-list time; WORDS are in voice time)
function talkAt(t, from = -1, to = 1e9) { if (t < from || t > to) return 0; const tn = toNew(t); const w = WORDS.find(w => tn >= w.s && tn < w.e); if (!w) return 0; return .35 + .45 * Math.abs(Math.sin(t * 19)); }
const blinkAt = (t, seed = 0) => { const p = (t + seed * 1.7) % 3.3; return p > 3.15 ? 1 : 0; };
