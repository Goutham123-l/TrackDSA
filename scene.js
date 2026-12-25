/* TrackDSA 3D story. One laptop, six scenes, moved by normal scrolling.
   Every scene has a pose for wide screens and one for phones. No WebGL, a very slow device or
   "reduce motion" leaves the page in its still version (class "still" on <html>). */
import * as T from './lib/three.slim.js';

const root = document.documentElement, $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

if (!reduce && window.gsap && window.ScrollTrigger) start().catch(() => still()); else still();
function still() { root.classList.add('still'); window.ScrollTrigger?.getAll().forEach(x => x.kill()); cancelAnimationFrame(still.raf); still.off = true; }

async function start() {
  let gl;
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return still(); }
  const stage = $('#stage');
  stage.prepend(gl.domElement);
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.12;

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
  cam.position.set(0, .35, 8.6);
  cam.lookAt(0, .05, 0);
  const pm = new T.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .42;
  const key = new T.DirectionalLight('#ffe9f6', 1.7); key.position.set(2.5, 5, 5); scene.add(key);
  const pinkL = new T.PointLight('#ff4fa3', 34, 14); pinkL.position.set(-4, 1.6, 2.6); scene.add(pinkL);
  const vioL = new T.PointLight('#9b5cff', 40, 16); vioL.position.set(4.4, 2.4, -1.5); scene.add(vioL);
  const hand = new T.PointLight('#ffb8e0', 0, 9); hand.position.set(0, 0, 3.4); scene.add(hand);   // follows the cursor

  /* ---- textures ---- */
  const load = new T.TextureLoader(), aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const fix = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const tex = n => load.loadAsync(`img/${n}`).then(fix);
  const draw = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return fix(new T.CanvasTexture(c)); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const glowTex = draw(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const [tA, tB, c1, c1on, c2, tRoad, tRew, tToday, tIcon] = await Promise.all(['widget-a.webp', 'widget-b.webp', 'card-1.webp', 'card-1-done.webp', 'card-2.webp', 'st-roadmap.webp', 'st-rewards.webp', 'st-today.webp', 'icon.png'].map(tex));
  if (document.fonts) await Promise.race([document.fonts.load('700 40px "Plus Jakarta Sans"'), new Promise(r => setTimeout(r, 1200))]);
  const desk = draw(1440, 913, (g, w, h) => {
    g.fillStyle = '#2a1240'; g.fillRect(0, 0, w, h);
    for (const [x, y, r, c] of [[.16, .1, .75, '#6a3fc4'], [.95, .95, .8, '#d8468a'], [.6, .4, .55, '#30489a']]) { const q = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w); q.addColorStop(0, c); q.addColorStop(1, 'rgba(42,18,64,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.fillStyle = 'rgba(14,7,22,.78)'; g.fillRect(0, h - 62, w, 62);
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff8fc6', '#b596ff', '#ffd38a', '#8fe7ca', '#9dbcff', '#e8d5ef'][i]; rr(g, w / 2 - 165 + i * 57, h - 47, 32, 32, 9); g.fill(); }
  });
  const keys = draw(1024, 420, (g, w, h) => {
    g.fillStyle = '#130b1c'; rr(g, 0, 0, w, h, 26); g.fill();
    const rows = [14, 14, 13, 12, 8], hh = h / 5 - 4;
    rows.forEach((n, r) => { const wide = r === 4; let x = 14; for (let i = 0; i < n; i++) { const kw = wide ? (i === 3 ? 372 : 81) : (w - 28 - (n - 1) * 10) / n; g.shadowColor = 'rgba(255,110,190,.75)'; g.shadowBlur = 7; g.fillStyle = '#2b1d3b'; rr(g, x, 10 + r * (hh + 4), kw, hh - 6, 9); g.fill(); x += kw + 10; } });
  });

  /* ---- the laptop, made from simple shapes ---- */
  const W = 3.2, D = 2.16, H = 2.06, SW = 3.02, SH = SW / (1440 / 913);
  const metal = new T.MeshStandardMaterial({ color: '#59416f', metalness: .86, roughness: .34 }), dark = new T.MeshStandardMaterial({ color: '#0c0712', metalness: .3, roughness: .45 });
  const rig = new T.Group(), body = new T.Group(), lid = new T.Group();
  scene.add(rig); rig.add(body); body.position.set(0, -.55, 0);
  const base = new T.Mesh(new T.RoundedBoxGeometry(W, .13, D, 4, .06), metal); body.add(base);
  const flat = (w, h, m, x, y, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); return p; };
  body.add(flat(W * .88, .98, new T.MeshStandardMaterial({ map: keys, emissiveMap: keys, emissive: '#7d3a86', emissiveIntensity: .55, roughness: .6, transparent: true }), 0, .067, -.38));
  body.add(flat(1.02, .6, new T.MeshStandardMaterial({ color: '#6b5284', metalness: .7, roughness: .28 }), 0, .067, .62));
  body.add(lid); lid.position.set(0, .07, -D / 2 + .05);
  const back = new T.Mesh(new T.RoundedBoxGeometry(W, H, .07, 4, .034), metal); back.position.set(0, H / 2, -.035); lid.add(back);
  const bezel = new T.Mesh(new T.RoundedBoxGeometry(W - .05, H - .05, .02, 3, .01), dark); bezel.position.set(0, H / 2, .004); lid.add(bezel);
  const badge = new T.Mesh(new T.PlaneGeometry(.42, .42), new T.MeshBasicMaterial({ map: tIcon, transparent: true })); badge.rotation.y = Math.PI; badge.position.set(0, H / 2, -.0715); lid.add(badge);
  const flatM = (map, o = {}) => new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true, ...o });
  const screens = [desk, tRoad, tRew, tToday].map((t, i) => { const p = new T.Mesh(new T.PlaneGeometry(SW, SH), flatM(t)); p.position.set(0, H / 2 + .01, .0155 + i * .0012); p.renderOrder = 1 + i; lid.add(p); return p; });
  const spill = new T.Mesh(new T.PlaneGeometry(6.4, 4.6), new T.MeshBasicMaterial({ map: glowTex, color: '#b04cff', transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false })); spill.position.set(0, H / 2, -.35); lid.add(spill);
  const shade = flat(5.2, 3.6, new T.MeshBasicMaterial({ map: glowTex, color: '#07020c', transparent: true, opacity: .8, depthWrite: false }), 0, -.11, .1); shade.renderOrder = -1; body.add(shade);

  /* ---- the widget: the app's own pictures, so it can leave the screen ---- */
  const wid = new T.Group(), WH = 2, WW = WH * 970 / 1080; scene.add(wid);
  const layer = (map, w, h, y, z, o) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), flatM(map, { depthWrite: false })); p.position.set(0, y, z); p.renderOrder = o; wid.add(p); return p; };
  const halo = layer(glowTex, WW * 2.1, WH * 1.75, 0, -.06, 9); halo.material.color.set('#ff4fa3'); halo.material.blending = T.AdditiveBlending;
  const wA = layer(tA, WW, WH, 0, 0, 10), wB = layer(tB, WW, WH, 0, .002, 11), cw = WW * 350.4 / 388, ch = WH * 57.85 / 431.25, cy = (.5 - 359.03 / 431.25) * WH;
  const k1 = layer(c1, cw, ch, cy, .02, 12), k1on = layer(c1on, cw, ch, cy, .021, 13), k2 = layer(c2, cw, ch, cy, .022, 14);

  /* ---- the roadmap: a glowing path out of the screen, one stop per phase ---- */
  const path = new T.Group(); body.add(path);
  const curve = new T.CatmullRomCurve3([[0, 1.02, -.86], [.62, .74, -.3], [-.62, .5, .25], [.72, .36, .95], [-.55, .22, 1.62], [.5, .1, 2.3], [.05, .02, 2.8]].map(p => new T.Vector3(...p)));
  const tubeG = new T.TubeGeometry(curve, 260, .026, 8), tubeN = tubeG.index.count;
  const tube = new T.Mesh(tubeG, new T.MeshBasicMaterial({ color: '#ff7cc0', toneMapped: false })); path.add(tube);
  const soft = new T.Mesh(new T.TubeGeometry(curve, 200, .085, 8), new T.MeshBasicMaterial({ color: '#ff4fa3', transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false })), softN = soft.geometry.index.count; path.add(soft);
  const label = (big, small, col = '#fff') => { const t = draw(512, small ? 150 : 104, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px "Plus Jakarta Sans",system-ui,sans-serif'; const tw = Math.max(g.measureText(big).width, small ? 190 : 0) + 56; g.fillStyle = 'rgba(20,9,30,.88)'; rr(g, (w - tw) / 2, 4, tw, h - 8, 30); g.fill(); g.fillStyle = col; g.fillText(big, w / 2, small ? 52 : h / 2 + 2); if (small) { g.font = '600 34px "Plus Jakarta Sans",system-ui,sans-serif'; g.fillStyle = '#dccbe2'; g.fillText(small, w / 2, 104); } });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(.86, .86 * (small ? 150 : 104) / 512, 1); s.renderOrder = 20; return s; };
  const stops = ['Basics', 'Sorting', 'Binary search', 'Linked lists', 'Stacks', 'Trees', 'Graphs', 'DP'].map((n, i) => {
    const u = .1 + i * .127, g = new T.Group(); g.position.copy(curve.getPointAt(u)); g.userData.u = u;
    const ball = new T.Mesh(new T.SphereGeometry(.068, 24, 16), new T.MeshBasicMaterial({ color: i < 2 ? '#5fe3b4' : i === 2 ? '#ffc85a' : '#ffd0e8', toneMapped: false })), gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: ball.material.color, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false })); gl.scale.setScalar(.5);
    const l = label(n); l.position.set(i % 2 ? -.02 : .02, .2, 0); l.scale.multiplyScalar(mix(.78, .98, i / 7)); g.add(ball, gl, l); path.add(g); return g;
  });

  /* ---- the six ranks, as medals that orbit the laptop ---- */
  const orbit = new T.Group(); scene.add(orbit);
  const coins = [['🥉', 'Bronze', 'Start here', '#e0a070'], ['🥈', 'Silver', '500 XP', '#d4dde8'], ['🥇', 'Gold', '1,500 XP', '#ffc85a'], ['💠', 'Platinum', '3,500 XP', '#7fe3d8'], ['💎', 'Diamond', '7,000 XP', '#9cc2ff'], ['👑', 'Master', '12,000 XP', '#ff8fd8']].map(([e, n, xp, c]) => {
    const g = new T.Group(), rim = new T.MeshStandardMaterial({ color: c, metalness: .92, roughness: .24 });
    const face = new T.MeshBasicMaterial({ toneMapped: false, map: draw(256, 256, x => { const q = x.createRadialGradient(100, 80, 10, 128, 128, 135); q.addColorStop(0, '#4a2a66'); q.addColorStop(1, '#1d0d2a'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); x.lineWidth = 9; x.strokeStyle = c; x.beginPath(); x.arc(128, 128, 104, 0, TAU); x.stroke(); x.font = '118px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 128, 138); }) });
    const spin = new T.Group(), edge = new T.Mesh(new T.CylinderGeometry(.33, .33, .075, 48), rim), f1 = new T.Mesh(new T.CircleGeometry(.29, 40), face), f2 = f1.clone(); edge.rotation.x = Math.PI / 2; f1.position.z = .039; f2.position.z = -.039; f2.rotation.y = Math.PI; spin.add(edge, f1, f2);
    const l = label(n, xp, c); l.position.y = -.5; g.add(spin, l); g.userData = { spin, l }; orbit.add(g); return g;
  });

  /* ---- behind everything: a binary tree of 7 nodes. The root is lit; each scene lights one more ---- */
  const tree = new T.Group(); tree.position.set(0, .1, -6); scene.add(tree);
  const N = [[0, 3.1], [-3.9, 1.3], [3.9, 1.3], [-6, -2.5], [-2, -2.5], [2, -2.5], [6, -2.5]], up = new T.Vector3(0, 1, 0);
  const stick = (a, b, r, m) => { const A = new T.Vector3(...N[a], 0), B = new T.Vector3(...N[b], 0), d = B.clone().sub(A), g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 6).translate(0, d.length() / 2, 0), m); g.position.copy(A); g.quaternion.setFromUnitVectors(up, d.normalize()); g.add(c); tree.add(g); return g; };
  const dim = new T.MeshBasicMaterial({ color: '#8a5fae', transparent: true, opacity: .2 }), lit = new T.MeshBasicMaterial({ color: '#ff7cc0', toneMapped: false, transparent: true, opacity: .34 });
  const nodes = N.map(([x, y], i) => { const g = new T.Group(), b = new T.Mesh(new T.SphereGeometry(.15, 24, 16), new T.MeshBasicMaterial({ color: '#8a5fae', toneMapped: false, transparent: true, opacity: .5 })), a = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#ff4fa3', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); g.position.set(x, y, 0); g.add(b, a); tree.add(g); if (!i) return { b, a }; const p = (i - 1) >> 1; stick(p, i, .018, dim); return { b, a, e: stick(p, i, .034, lit) }; });
  const dust = new T.BufferGeometry(), dp = new Float32Array(420); for (let i = 0; i < 420; i += 3) { dp[i] = (Math.random() - .5) * 17; dp[i + 1] = (Math.random() - .5) * 9; dp[i + 2] = -5.5 + Math.random() * 6; }
  dust.setAttribute('position', new T.BufferAttribute(dp, 3)); const motes = new T.Points(dust, new T.PointsMaterial({ map: glowTex, color: '#ffc4e6', size: .085, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); scene.add(motes);

  /* ---- poses: laptop place, size and turn; widget place when it is out ---- */
  const POSE = {
    wide: { lap: [[1.95, -.28, 0, 1.16, -.46, .1], [-1.75, -.55, -.3, 1.18, .5, .14], [2.2, -.5, -1.6, 1.05, -.5, .1], [-1.7, .1, -.9, 1.12, .42, .34], [1.95, -.05, -.5, .92, -.3, .16], [0, -1.95, .2, 1.2, 0, .13]], wid: [[-.95, .12, 2.2, .98, .2], [1.35, .05, 2.5, 1.2, -.2]], orb: [1.75, .12, -.5, 1.62, 1.1], tree: 1 },
    tall: { lap: [[-.04, -.4, -.3, .94, -.4, .2], [-.1, -.7, -1.2, 1.1, .5, .22], [.1, -.7, -2, 1.05, -.5, .2], [0, -.02, -1.5, 1.02, .3, .48], [0, 0, -1.1, .92, -.34, .24], [0, -.5, 0, .98, -.18, .18]], wid: [[.08, .12, 1.9, 1.12, .2], [0, .1, 2.3, 1.24, -.14]], orb: [0, .15, -.4, 1.34, 1.5], tree: .7 }
  };
  const GLOW = ['#5b2790', '#7a2a6b', '#8c2560', '#2c3f8f', '#7d5220', '#a3286f'].map(c => new T.Color(c));
  const s = { t: 0, open: 0 }, HOLD = 60 / 165;                 // each scene is 165svh tall and holds still for 60 of it
  const seg = (a, b) => ease(clamp((s.t - a) / (b - a)));       // 0→1 while the story runs from a to b
  let P = POSE.wide, tall = false, mx = 0, my = 0, tx = 0, ty = 0, dirty = 3, last = 0, live = 0;

  const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), m4 = new T.Matrix4(), col = new T.Color();
  function frame(now) {
    const open = Math.max(s.open, clamp(s.t * 2.2));             // scrolling opens the lid too, so it is never left shut
    // laptop: between the poses of this scene and the next, moving only after the hold
    const i = Math.min(5, Math.floor(s.t)), k = i < 5 ? ease(clamp((s.t - i - HOLD * .7) / (1 - HOLD * .7))) : 0, A = P.lap[i], B = P.lap[Math.min(5, i + 1)], a = n => mix(A[n], B[n], k), idle = Math.sin(now / 1400);
    rig.position.set(a(0), a(1) + idle * .025, a(2)); rig.scale.setScalar(a(3)); rig.rotation.set(a(5) + my * (tall ? .16 : .08), a(4) + mx * (tall ? .3 : .14), 0);
    const o = ease(open); lid.rotation.x = mix(Math.PI / 2 - .02, -.3, o);
    const on = clamp((open - .35) / .4); spill.material.opacity = .34 * on; screens.forEach(p => p.material.color.setScalar(on));
    // what the screen shows: desktop → roadmap → rewards → today
    const S1 = seg(2.6, 2.95), S2 = seg(3.6, 3.95), S3 = seg(4.6, 4.95);
    screens[1].material.opacity = S1; screens[2].material.opacity = S2; screens[3].material.opacity = S3;

    // the widget: on the desktop, then out in front, then back
    rig.updateMatrixWorld(true);
    const out = seg(HOLD, .95) * (1 - seg(2.42, 2.92)), g2 = seg(1.45, 1.95), show = on * (1 - seg(2.62, 2.92));
    wid.visible = show > .01;
    if (wid.visible) {
      v.set(SW / 2 - .1 - WW * .245, H / 2 + SH / 2 - .1 - .49, .03 + .03 * on); lid.localToWorld(v); m4.copy(lid.matrixWorld).decompose(new T.Vector3(), q, sc);
      const [x, y, z, sz, r] = P.wid[0].map((n, j) => mix(n, P.wid[1][j], g2));
      wid.position.copy(v).lerp(new T.Vector3(x, y + idle * .04, z), out); wid.position.y += Math.sin(out * Math.PI) * .35;
      wid.quaternion.copy(q).slerp(new T.Quaternion().setFromEuler(e.set(my * .12, r + mx * (tall ? .34 : .2), 0)), out); wid.scale.setScalar(mix(sc.x * .49, sz, out));
      const done = seg(1.93, 2.0), slide = seg(2.08, 2.26);
      halo.material.opacity = .3 * out * show; wA.material.opacity = show; wB.material.opacity = seg(2.02, 2.12) * show;
      k1.material.opacity = (1 - slide) * show; k1on.material.opacity = done * (1 - slide) * show; k1.position.x = k1on.position.x = -slide * .75;
      k2.material.opacity = slide * show; k2.position.x = (1 - slide) * .75;
      const pop = 1 + Math.sin(done * Math.PI) * .05; k1.scale.setScalar(pop); k1on.scale.setScalar(pop);
      for (const p of [wA, k1, k1on, wB, k2]) p.material.color.setScalar(on);
    }

    // the roadmap path grows out of the screen
    const grow = seg(2.66, 3.14), gone = seg(3.5, 3.85); path.visible = grow > .005 && gone < .995;
    if (path.visible) { tube.geometry.setDrawRange(0, Math.floor(tubeN / 3 * grow) * 3); soft.geometry.setDrawRange(0, Math.floor(softN / 3 * grow) * 3); path.scale.setScalar(1 - gone * .6); path.position.set(0, gone * .9, -gone * .8);
      stops.forEach(g => { const p = clamp((grow - g.userData.u + .02) / .07) * (1 - gone); g.scale.setScalar(Math.max(.001, p * (1.35 - .35 * p) * (tall ? 1.25 : 1))); }); }

    // the medals
    const oin = seg(3.62, 4.02), oout = seg(4.5, 4.9), ov = oin * (1 - oout); orbit.visible = ov > .005;
    if (orbit.visible) { const [ox, oy, oz, rx, rz] = P.orb, turn = (s.t - 3.6) * 2.5 + now / 9000; coins.forEach((c, j) => { const th = turn + j / 6 * TAU, R = .25 + .75 * ov; c.position.set(ox + Math.cos(th) * rx * R, oy + Math.sin(th * 2) * .16 + (tall ? .05 : .12) - Math.sin(th) * .42, oz + Math.sin(th) * rz * R + .4); c.scale.setScalar(Math.max(.001, ov) * (tall ? 1 : 1.05)); c.userData.spin.rotation.y = Math.sin(now / 1100 + j) * .45 + (1 - ov) * 6; c.userData.l.material.opacity = clamp((Math.sin(th) + .75) * 1.6) * ov; }); }

    // tree, light and colour
    nodes.forEach((n, j) => { const p = j ? seg(j - 1.28, j - .95) : 1; const l = j === 1 ? Math.max(p, on) : p; if (n.e) { n.e.scale.set(1, Math.max(.001, l), 1); n.e.visible = l > .01; } n.b.material.color.set('#8a5fae').lerp(col.set('#ff9ccf'), l); n.b.scale.setScalar(.8 + l * .5); n.a.material.opacity = l * .34; n.a.scale.setScalar(1 + l * (1.7 + idle * .12)); });
    tree.scale.setScalar(P.tree); tree.rotation.y = mx * -.05; tree.position.x = mx * -.25; motes.rotation.y = mx * .03 + now / 90000;
    col.copy(GLOW[i]).lerp(GLOW[Math.min(5, i + 1)], k); stage.style.setProperty('--glow', '#' + col.getHexString()); stage.style.setProperty('--gx', (tall ? 50 : 50 + rig.position.x * 11) + '%');
    hand.position.set(mx * 4.2, -my * 2.4, 3.2);
    gl.render(scene, cam);
  }

  /* ---- size ---- */
  let dpr = Math.min(devicePixelRatio || 1, 1.75);
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    tall = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)').matches; P = tall ? POSE.tall : POSE.wide;
    gl.setPixelRatio(tall ? Math.min(dpr, 1.6) : dpr); gl.setSize(w, h, false); cam.aspect = w / h;
    if (tall) { cam.fov = clamp(Math.atan(.212 / cam.aspect) * 360 / Math.PI, 34, 58); cam.setViewOffset(w, h, 0, h * .17, w, h); }   // laptop in the upper part, words below
    else { cam.fov = clamp(32 * Math.max(1, 1.62 / cam.aspect), 32, 46); cam.clearViewOffset(); }
    cam.updateProjectionMatrix(); dirty = 3;
  }

  /* ---- draw only while something can move: 4 seconds after the last scroll or cursor move it rests ---- */
  const wake = () => { live = performance.now() + 4000; };
  let seen = true, slow = 0, n = 0;
  function loop(now) {
    still.raf = requestAnimationFrame(loop);
    if (still.off || !seen || document.hidden) { last = 0; return; }
    if (now > live && dirty < 1) { last = 0; return; }
    const dt = last ? now - last : 16; last = now; mx += (tx - mx) * Math.min(1, dt / 160); my += (ty - my) * Math.min(1, dt / 160); if (dirty > 0) dirty--;
    frame(now);
    if (n < 90 && dt > 1 && dt < 700) { n++; slow += dt; if (n === 45 || n === 90) { const avg = slow / 45; slow = 0; if (avg > 90 && n === 90 && !window.tdsaKeep3d) return still(); if (avg > 24) { dpr = Math.max(1, dpr * .72); size(); } } }   // a slow device gets fewer pixels, a very slow one the still version
  }

  /* ---- scroll, words and the little tree in the corner ---- */
  const says = [...document.querySelectorAll('.say')], nav = $('#tree'), XY = [[66, 8], [32, 40], [100, 40], [13, 76], [50, 76], [83, 76], [119, 76]], names = ['Start', 'Tick it. Next one.', 'On your desktop', 'One tap', 'Roadmap', 'Rewards', 'Get it free'];
  nav.innerHTML = `<svg viewBox="0 0 132 86">${XY.slice(1).map(([x, y], j) => { const [a, b] = XY[j >> 1]; return `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}"/>`; }).join('')}${XY.map(([x, y], j) => `<a href="#s${Math.max(1, j)}" aria-label="${names[j]}"${j ? '' : ' tabindex="-1" aria-hidden="true"'}><title>${names[j]}</title><circle cx="${x}" cy="${y}" r="6"/></a>`).join('')}</svg>`;
  const dots = [...nav.querySelectorAll('a')], lines = [...nav.querySelectorAll('line')]; let was = -1;
  function words() {
    const at = clamp(Math.floor(s.t + .34), 0, 5); says.forEach((x, j) => x.classList.toggle('in', s.t > j - .34 && s.t < j + (j === 5 ? 9 : .62)));
    if (at !== was) { was = at; dots.forEach((d, j) => { d.classList.toggle('on', j <= at + 1); d.classList.toggle('now', j === at + 1); }); lines.forEach((l, j) => l.classList.toggle('on', j <= at)); }
  }
  gsap.registerPlugin(ScrollTrigger);
  root.classList.remove('still');
  size();
  gsap.to(s, { t: 5, ease: 'none', onUpdate: () => { wake(); words(); }, scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: .55 } });
  new IntersectionObserver(([x]) => { seen = x.isIntersecting; wake(); }).observe($('#story'));
  new IntersectionObserver(([x]) => nav.classList.toggle('gone', x.isIntersecting)).observe($('#more'));
  new ResizeObserver(() => { size(); wake(); }).observe(stage);

  /* ---- the cursor tilts the laptop and carries a light ---- */
  const torch = $('#torch');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    addEventListener('pointermove', ev => { tx = ev.clientX / innerWidth * 2 - 1; ty = ev.clientY / innerHeight * 2 - 1; hand.intensity = 16; torch.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`; torch.classList.add('on'); wake(); }, { passive: true });
    root.addEventListener('pointerleave', () => { tx = ty = 0; hand.intensity = 0; torch.classList.remove('on'); wake(); });
  }
  else {
    // phones: tilting the phone (or sliding a finger sideways) turns the laptop
    let b0 = null, g0 = null, sensor = false;
    addEventListener('deviceorientation', ev => {
      if (ev.gamma == null || Math.abs(ev.beta) > 85) return;
      if (b0 === null) { b0 = ev.beta; g0 = ev.gamma; }
      b0 += (ev.beta - b0) * .01; g0 += (ev.gamma - g0) * .01;                       // slowly re-centres to how the phone is held
      const x = clamp((ev.gamma - g0) / 18, -1, 1), y = clamp((ev.beta - b0) / 22, -1, 1);
      if (Math.abs(x - tx) + Math.abs(y - ty) > .05) { sensor = true; tx = x; ty = y; hand.intensity = 14; wake(); }
    });
    addEventListener('touchmove', ev => { if (sensor) return; tx = ev.touches[0].clientX / innerWidth * 2 - 1; hand.intensity = 14; wake(); }, { passive: true });
    addEventListener('touchend', () => { if (!sensor) { tx = 0; wake(); } }, { passive: true });
  }
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  gl.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); still(); });

  words(); wake();
  gsap.to(s, { open: 1, duration: 1.7, delay: .15, ease: 'power2.inOut', onUpdate: wake });      // the lid opens as the page arrives
  window.tdsa = { s, tilt: () => [tx, ty, mx], frame, words, size, still };                                                  // for testing
  requestAnimationFrame(loop);
}
