// ---------- 3D core: renderer, toon look, ink outlines, sky, light, camera, shot3d() ----------
const R3 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R3.setPixelRatio(1); R3.setSize(W, H, false);
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap;
R3.outputColorSpace = THREE.SRGBColorSpace;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const COL = c => new THREE.Color(c);

// 3-step toon ramp (a 2-step one for skin/heads so it reads like the 2D crescent shade)
function rampTex(vals) { const d = new Uint8Array(vals); const t = new THREE.DataTexture(d, vals.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
const RAMP3 = rampTex([110, 185, 255]), RAMP2 = rampTex([200, 255]);
function toon(color, o = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: o.ramp || RAMP3, map: o.map || null, transparent: !!o.opacity, opacity: o.opacity ?? 1 });
  if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  return m;
}
const INK_HULL = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
// mesh with an inverted-hull ink outline of absolute thickness w (world units). Works for convex, centred shapes.
function ink(geo, mat, w = 0.02, o = {}) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, typeof mat === 'string' || typeof mat === 'number' ? toon(mat) : mat);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  g.add(m);
  if (w > 0) {
    geo.computeBoundingBox(); const bb = geo.boundingBox, sz = bb.getSize(V3()), c = bb.getCenter(V3());
    const hull = new THREE.Mesh(geo, INK_HULL);
    hull.scale.set(sz.x > 1e-3 ? 1 + 2 * w / sz.x : 1, sz.y > 1e-3 ? 1 + 2 * w / sz.y : 1, sz.z > 1e-3 ? 1 + 2 * w / sz.z : 1);
    hull.position.copy(c).multiply(V3(1 - hull.scale.x, 1 - hull.scale.y, 1 - hull.scale.z));
    g.add(hull);
  }
  g.mesh = m; return g;
}
// quick shapes (all toon + ink outline); o.w = outline width, o.seg = smoothness
const box = (w, h, d, c, o = {}) => ink(new THREE.BoxGeometry(w, h, d), c, o.w ?? 0.02, o);
const cyl = (rt, rb, h, c, o = {}) => ink(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24), c, o.w ?? 0.02, o);
const ball = (r, c, o = {}) => ink(new THREE.SphereGeometry(r, o.seg || 24, Math.round((o.seg || 24) * .7)), c, o.w ?? 0.02, o);
const cone = (r, h, c, o = {}) => ink(new THREE.ConeGeometry(r, h, o.seg || 24), c, o.w ?? 0.02, o);
const flat = (w, d, c, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), typeof c === 'object' && c.isMaterial ? c : toon(c)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };
function at(obj, x, y, z, ry = 0, s = 1) { obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.setScalar(s); return obj; }

// canvas texture helper
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}

// ---------- sky + light ----------
function skyDome(scene, top = '#3a8ef0', bot = '#a8dcff', o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: COL(bot) }, b: { value: COL(top) }, sunDir: { value: (o.sunDir || V3(.5, .4, .6)).clone().normalize() }, sunCol: { value: COL(o.sunCol || '#fff6d8') }, sunSize: { value: o.sunSize ?? 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 a; uniform vec3 b; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; varying vec3 p;
      void main(){ float h = clamp(p.y*1.5+.1,0.,1.); vec3 c = mix(a,b,h);
        float d = dot(p, sunDir); if (sunSize > 0.) { c = mix(c, sunCol, smoothstep(1.-sunSize*1.6, 1.-sunSize, d)*.35); if (d > 1.-sunSize) c = sunCol; }
        gl_FragColor = vec4(c,1.); }` }));
  m.renderOrder = -1; scene.add(m); return m;
}
function daylight(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky || '#ffffff', o.ground || '#7a8aa0', o.amb ?? 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sunCol || '#fff1d6', o.sun ?? 2.3);
  sun.position.copy(o.dir || V3(6, 12, 7)); sun.castShadow = true;
  const s = o.area || 10; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  return { hemi, sun, follow(p) { sun.target.position.copy(p); sun.position.copy(p).add(o.dir || V3(6, 12, 7)); } };
}
function clouds(scene, seed = 1, n = 6, o = {}) {
  const r = rng(seed), mat = toon('#ffffff', { emissive: o.tint || '#a9bdd2', ei: .9 }); const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group(); [[0, 0, 1], [1.1, -.2, .8], [-1.1, -.25, .75], [.45, .5, .72], [-.5, .35, .6]].forEach(([a, b, s]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 12), mat); m.position.set(a, b, (r() - .5) * .4); c.add(m); });
    const ang = r() * TAU, d = (o.dist || 70) + r() * 40;
    c.position.set(Math.cos(ang) * d, (o.y || 22) + r() * 14, Math.sin(ang) * d); c.scale.setScalar(4 + r() * 3); c.lookAt(0, c.position.y, 0); g.add(c);
  }
  scene.add(g); return g;
}

// ---------- camera ----------
function makeCam(fov = 38) { return new THREE.PerspectiveCamera(fov, W / H, 0.05, 600); }
function aim(cam, pos, look, roll = 0) { cam.position.copy(pos); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(look); cam.updateMatrixWorld(); return cam; }
// point on a circle around `look`: deg 0 = in front (+z), 90 = right side (+x)
const orbit = (look, deg, r, h) => { const a = deg * Math.PI / 180; return V3(look.x + Math.sin(a) * r, h, look.z + Math.cos(a) * r); };
// handheld drift as a small 3D offset
const drift = (t, a = .03) => { const [x, y] = shake(t * .35, a, 1, 2); return V3(x, y, Math.sin(t * .9 + 1) * a * .5); };
function camShake(cam, t, t0, amp = .06, dur = .35) { const k = clamp((t - t0) / dur); if (k <= 0 || k >= 1) return; const s = shake(t, amp * (1 - k), 2.5, 7); cam.position.x += s[0]; cam.position.y += s[1]; cam.updateMatrixWorld(); }

// ---------- shots ----------
// SHOTS.push(shot3d({ start, end, tr, kit: 'sawah', kitOpts: {...}, build(S){...}, update(S, lt, t){...}, over(ctx, lt, t){...} }))
//   S = { scene, cam, kit, chars: [], light } ; build adds characters/props, update poses them and moves S.cam.
//   update must depend only on lt/t (a render can start mid-shot).
let LIVE = null; // the one built stage (only one shot is ever on screen; whips blur a single shot)
function disposeScene(scene) {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { if (m === INK_HULL) return; for (const k in m) { const v = m[k]; if (v && v.isTexture && v !== RAMP2 && v !== RAMP3) v.dispose(); } m.dispose(); }); });
}
function shot3d(def) {
  const shot = Object.assign({}, def);
  shot.draw = (ctx, lt, t) => {
    if (!LIVE || LIVE.def !== def) {
      if (LIVE) disposeScene(LIVE.S.scene);
      const scene = new THREE.Scene(); const cam = makeCam(def.fov || 38);
      const S = { scene, cam, chars: [], t: 0 };
      S.kit = def.kit ? KITS[def.kit](S, def.kitOpts || {}) : { ground: () => 0 };
      S.add = (ch) => { scene.add(ch.root); S.chars.push(ch); if (S.kit.tint) ch.setTint(S.kit.tint); return ch; };
      def.build && def.build(S);
      LIVE = { def, S };
    }
    const S = LIVE.S; S.t = lt;
    def.update && def.update(S, lt, t);
    S.kit.update && S.kit.update(S, lt, t);
    for (const ch of S.chars) ch.faceCam(S.cam);
    R3.render(S.scene, S.cam);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(R3.domElement, 0, 0, W, H);
    if (def.over) { ctx.save(); def.over(ctx, lt, t, S); ctx.restore(); }
  };
  return shot;
}
// project a 3D point to 2D canvas pixels (for 2D overlays: bursts, sparkles, arrows)
function toScreen(S, p) { const v = p.clone().project(S.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; }
const KITS = {};
