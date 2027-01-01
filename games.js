// Ragdoll arcade: one physics engine, ten games. The games themselves are in GAMES near the end.
const $ = id => document.getElementById(id);
let THREE;
try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
catch (e) { $('blurb').textContent = 'The 3D library did not download. Check your connection and reload.'; throw e; }

const H = 1 / 120, ITER = 7, GRAV = 9.8;
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

// ==================== Renderer ====================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement, scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(75, 1, .04, 140);
camera.rotation.order = 'YXZ'; camera.position.y = 1.65; rig.add(camera); scene.add(rig); scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#000', 10, 40);
const hemi = new THREE.HemisphereLight('#fff', '#444', 1.5), sun = new THREE.DirectionalLight('#fff', 2.8), flashL = new THREE.PointLight('#ffb050', 0, 9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target, flashL);

const GEO = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 16, 11), lo: new THREE.SphereGeometry(1, 12, 8), rock: new THREE.DodecahedronGeometry(1, 0), disc: new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), tube: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 12) };
const mats = new Map();
const mat = (c, rough = .75, metal = 0) => { const k = c + '|' + rough + '|' + metal; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })); return mats.get(k); };
const glow = c => { const k = 'g' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c })); return mats.get(k); };
const scl = (o, s) => Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
function add(parent, geo, m, p = [0, 0, 0], s = 1, r = [0, 0, 0], cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(...p); scl(o, s); o.rotation.set(...r); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68 }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .55 });
// Merge coloured shapes into one geometry: [geometry, colour, position, scale, rotation]
function bake(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color(), tmp = new THREE.Object3D();
  for (const [geo, colour, p = [0, 0, 0], s = 1, r = [0, 0, 0]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); tmp.position.set(...p); scl(tmp, s); tmp.rotation.set(...r); tmp.updateMatrix(); g.applyMatrix4(tmp.matrix); c.set(colour);
    const a = g.attributes.position.array, b = g.attributes.normal.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); } for (let i = 0; i < a.length; i += 3) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry(); for (const [n, d] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(n, new THREE.Float32BufferAttribute(d, 3)); return out;
}
function text(w, h, pw, ph) { const c = document.createElement('canvas'); c.width = pw; c.height = ph; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); m.userData = { g: c.getContext('2d'), t }; return m; }
const FB = '"Rubik Mono One",Impact,sans-serif', FS = 'Rubik,sans-serif';

// ==================== Arenas ====================
let env = null, solids = [], HX = 7, HZ = 7, floorAt = () => 0;
function surface(base, rep, seams, blot = '#000') {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) { g.globalAlpha = rand(.015, .05); g.fillStyle = pick(['#000', '#fff', blot]); g.beginPath(); g.ellipse(rand(0, 512), rand(0, 512), rand(8, 70), rand(6, 45), rand(0, 3), 0, 7); g.fill(); }
  g.globalAlpha = .22; for (let i = 0; i < 2400; i++) { g.fillStyle = pick(['#000', '#fff']); g.fillRect(rand(0, 512), rand(0, 512), 1, 1); }
  g.globalAlpha = .5; g.strokeStyle = '#1c1a18'; g.lineWidth = 4;
  if (seams === 'brick') for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) g.strokeRect(x * 128 + (y % 2) * 64, y * 64, 128, 64);
  else if (seams === 'plank') for (let y = 0; y < 8; y++) { g.strokeRect(-4, y * 64, 520, 64); const x = (y * 197) % 512; g.strokeRect(x, y * 64, 1, 64); }
  else if (seams) g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: .9 });
}
function light(sky, ground, h, sc, s, at, fog, range = 11) { hemi.color.set(sky); hemi.groundColor.set(ground); hemi.intensity = h; sun.color.set(sc); sun.intensity = s; sun.userData.at = V(...at); scene.background.set(fog[0]); scene.fog.color.set(fog[0]); scene.fog.near = fog[1]; scene.fog.far = fog[2]; Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, far: 60 }); sun.shadow.camera.updateProjectionMatrix(); }
const room = (floor, wall, h) => { add(env, GEO.box, floor, [0, -.1, 0], [HX * 2 + .4, .2, HZ * 2 + .4]); if (wall) for (const [x, z, w, d] of [[0, -HZ - .15, HX * 2 + .6, .3], [0, HZ + .15, HX * 2 + .6, .3], [-HX - .15, 0, .3, HZ * 2], [HX + .15, 0, .3, HZ * 2]]) add(env, GEO.box, wall, [x, h / 2, z], [w, h, d], [0, 0, 0], false); };
const crate = (x, h, z, a, b, c = '#8a6238', c2 = '#5f4225') => { solids.push([x, h, z, a, b]); add(env, GEO.box, mat(c), [x, h / 2, z], [a * 2, h, b * 2]); for (const y of [.06, h - .06]) add(env, GEO.box, mat(c2), [x, y, z], [a * 2 + .05, .12, b * 2 + .05]); };
const THEMES = {
  castle() {
    HX = 7; HZ = 8.5; light('#ffd9a8', '#3a2c26', 1.25, '#ffcf96', 2.3, [5, 10, 4], ['#1d1512', 10, 32]); room(surface('#8f8172', [7, 8], true, '#5a3a22'), surface('#a08f7d', [4, 2], 'brick', '#4a3526'), 6);
    for (const x of [-5, 5]) for (const z of [-5, 0, 5]) { solids.push([x, 6, z, .38, .38]); add(env, GEO.tube, mat('#8b7b6a', .9), [x, 3, z], [.4, 6, .4]); add(env, GEO.box, mat('#756656', .9), [x, .2, z], [1, .4, 1]); add(env, GEO.box, mat('#3a2a20'), [x - Math.sign(x) * .48, 2.1, z], [.07, .45, .07]); add(env, GEO.cone, glow('#ffae42'), [x - Math.sign(x) * .48, 2.48, z], [.09, .32, .09], [0, 0, 0], false); add(env, GEO.cone, glow('#fff0b0'), [x - Math.sign(x) * .48, 2.43, z], [.045, .18, .045], [0, 0, 0], false); }
    for (const x of [-3, 0, 3]) { add(env, GEO.box, mat('#8e1f1f', .95), [x, 3.6, -8.45], [1.3, 2.7, .06], [0, 0, 0], false); add(env, GEO.box, mat('#d9a93a', .5, .4), [x, 3.7, -8.4], [.5, .5, .04], [0, 0, .785], false); }
    for (let z = -7; z < 8; z += 3.5) add(env, GEO.box, mat('#4a3324'), [0, 5.9, z], [14, .35, .35], [0, 0, 0], false); add(env, GEO.box, mat('#7c1d1d', .98), [0, .008, 0], [2.2, .016, 15], [0, 0, 0], false);
  },
  warehouse() {
    HX = HZ = 9; light('#e6ecf2', '#4b463c', 1.5, '#fff0d0', 2.6, [4, 10, 5], ['#22252a', 12, 36]); room(surface('#85878a', [7, 7], true), surface('#6f7f8a', [5, 2], true), 5.5);
    crate(-3, 1.1, 1.2, .9, .6); crate(3.1, 1.1, 1, .9, .6); crate(0, 1.25, -2, 1.1, .5, '#4a6a50', '#33503a'); crate(-5.2, 1.5, -3.6, .8, .8); crate(5.2, 1.5, -4, .8, .8, '#8a3f2c', '#5f2a1c'); crate(-6.6, .9, 4, .8, .8); crate(6.5, .9, 4.4, .8, .8);
    for (const x of [-5, 0, 5]) add(env, GEO.box, glow('#fff3cf'), [x, 5.3, 0], [.3, .06, 8], [0, 0, 0], false);
  },
  graveyard() {
    HX = HZ = 12; light('#9db4d8', '#2a3328', 1.5, '#b8d0ff', 2.1, [-7, 12, 3], ['#1f2a38', 6, 30]); room(surface('#4c5a3a', [8, 8], false, '#2f2618'), null);
    add(env, GEO.ball, glow('#e8eed8'), [-26, 24, -40], 3, [0, 0, 0], false).material.fog = false;
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + rand(-.1, .1), r = rand(5, 10), x = Math.cos(a) * r, z = Math.sin(a) * r; solids.push([x, .9, z, .32, .12]); add(env, GEO.box, mat('#7d8288', .95), [x, .4, z], [.62, .85, .18], [rand(-.08, .08), 0, rand(-.08, .08)]); add(env, GEO.tube, mat('#7d8288', .95), [x, .82, z], [.31, .18, .31], [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28, x = Math.cos(a) * 14, z = Math.sin(a) * 14, h = rand(4, 6); add(env, GEO.tube, mat('#2e2824', 1), [x, h / 2, z], [.18, h, .18], [rand(-.1, .1), 0, rand(-.1, .1)]); for (let k = 0; k < 4; k++) add(env, GEO.tube, mat('#2e2824', 1), [x + rand(-.5, .5), h * rand(.6, .95), z], [.05, 1.8, .05], [rand(-1, 1), 0, rand(-1.3, 1.3)]); }
    for (let i = -12; i <= 12; i += 1) for (const [x, z] of [[i, -12.1], [i, 12.1], [-12.1, i], [12.1, i]]) add(env, GEO.box, mat('#1c1f22', .6, .5), [x, .7, z], [.05, 1.4, .05], [0, 0, 0], false);
  },
  white() {
    HX = HZ = 8; light('#ffffff', '#c9ced6', 2.1, '#ffffff', 2, [4, 10, 5], ['#e9ecf0', 12, 34]); room(mat('#dfe3e8', .9), mat('#eef0f3', .9), 5);
    for (const [x, h, z, a, b] of [[-3, 1.1, -1, .6, .6], [3, 1.1, -1, .6, .6], [0, 1.1, 1.6, .9, .35], [-5, 2.5, -4.5, .5, .5], [5, 2.5, -4.5, .5, .5]]) crate(x, h, z, a, b, '#cdd3db', '#b9c0ca');
  },
  sumo() {
    HX = HZ = 30; floorAt = (x, z) => Math.hypot(x, z) < 4.3 ? 0 : -60; light('#ffe0c2', '#5a2f2a', 1.5, '#ffe8c0', 2.7, [4, 11, 5], ['#e08a5a', 20, 90]);
    add(env, new THREE.CylinderGeometry(4.3, 3.4, 2.2, 48), surface('#d9b98a', [3, 3], false, '#8a5a30'), [0, -1.1, 0]); add(env, new THREE.TorusGeometry(4.05, .07, 10, 60), mat('#f3e2bd'), [0, .03, 0], 1, [Math.PI / 2, 0, 0]); for (const x of [-.6, .6]) add(env, GEO.box, mat('#f6efe2'), [x, .006, 0], [.1, .012, .9], [0, 0, 0], false);
    add(env, GEO.disc, glow('#b3472f'), [0, -26, 0], 90, [0, 0, 0], false); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(env, GEO.cone, mat('#9a4a3a', 1), [Math.cos(a) * 42, -14, Math.sin(a) * 42], [15, rand(20, 34), 15], [0, 0, 0], false); }
    for (const a of [.8, 2.35, 3.93, 5.5]) { const x = Math.cos(a) * 4.9, z = Math.sin(a) * 4.9; add(env, GEO.tube, mat('#a3231c', .5), [x, 1, z], [.14, 7, .14]); add(env, GEO.ball, glow('#ffd58a'), [x, 3.2, z], [.28, .36, .28], [0, 0, 0], false); }
  },
  ring() {
    HX = HZ = 3.6; light('#dfe6ff', '#4a3030', 1.3, '#fff6e0', 3.2, [2, 9, 3], ['#14101a', 8, 28]); add(env, GEO.box, surface('#d8dce4', [3, 3], false, '#8a90a0'), [0, -.1, 0], [8, .2, 8]); add(env, GEO.box, mat('#23305e'), [0, -.7, 0], [8.1, 1, 8.1]); add(env, GEO.box, mat('#17141c'), [0, -1.3, 0], [44, .2, 44]);
    for (const x of [-3.8, 3.8]) for (const z of [-3.8, 3.8]) { add(env, GEO.tube, mat(x * z > 0 ? '#c8281e' : '#2450b8', .5), [x, .75, z], [.09, 1.5, .09]); }
    [.5, .9, 1.3].forEach((y, i) => { for (const k of [-3.8, 3.8]) { add(env, GEO.tube, mat(['#d8d8d8', '#c8281e', '#2450b8'][i]), [0, y, k], [.028, 7.6, .028], [0, 0, Math.PI / 2]); add(env, GEO.tube, mat(['#d8d8d8', '#c8281e', '#2450b8'][i]), [k, y, 0], [.028, 7.6, .028], [Math.PI / 2, 0, 0]); } });
    const fans = []; for (let i = 0; i < 90; i++) { const a = rand(0, 6.28), r = rand(7.5, 12), y = -1.2 + (r - 7.5) * .35, c = pick(['#5a3038', '#2f3a58', '#3f4a3a', '#6a5a3a', '#4a3a5a']), p = [Math.cos(a) * r, y, Math.sin(a) * r]; fans.push([GEO.lo, c, [p[0], p[1] + .9, p[2]], [.26, .5, .26]], [GEO.lo, pick(['#8a6248', '#5a3f30', '#a5805f']), [p[0], p[1] + 1.55, p[2]], .15]); } const f = new THREE.Mesh(bake(fans), paint); env.add(f);
  },
  lane() {
    HX = 3; HZ = 11; light('#ffe6f2', '#50304a', 1.5, '#fff2e0', 2.4, [3, 10, 6], ['#3a1838', 14, 40]); room(surface('#d9a860', [1, 10], 'plank', '#8a5522'), surface('#6a2a62', [6, 2], true), 4.5);
    add(env, GEO.box, mat('#f4e6d0'), [0, .006, 3.4], [6, .012, .08], [0, 0, 0], false); for (const x of [-2.97, 2.97]) for (const [y, c] of [[.5, '#ff5fa8'], [3.6, '#4fe0e8']]) add(env, GEO.box, glow(c), [x, y, 0], [.04, .09, 22], [0, 0, 0], false);
    for (let i = -2; i <= 2; i++) add(env, GEO.cone, mat('#8a2f4a'), [i * .6, .007, 1 - Math.abs(i) * .25], [.07, .012, .07], [0, 0, 0], false); env.userData.zmin = 3.7;
  },
  field() {
    HX = 22; HZ = 46; light('#d6eeff', '#5f7a3a', 1.7, '#fff2cc', 2.8, [12, 20, 10], ['#8fd0ee', 45, 130], 26); add(env, GEO.box, surface('#6fa544', [18, 30], false, '#3f6a22'), [0, -.1, 0], [120, .2, 130]);
    for (let i = 0; i < 16; i++) add(env, GEO.ball, mat(i % 2 ? '#5d8f45' : '#78a955', 1), [-90 + i * 12, -4, -80 - (i % 3) * 8], [16, rand(11, 20), 10], [0, 0, 0], false);
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * rand(15, 30), z = rand(-45, 30), h = rand(2, 4); add(env, GEO.tube, mat('#6a4630'), [x, h / 2, z], [.2, h, .2]); add(env, GEO.ball, mat('#3f7a36', 1), [x, h + 1, z], [1.5, 1.8, 1.5]); } env.userData.zmin = 31;
  },
  neon() {
    HX = 7; HZ = 9; light('#d8c8ff', '#2a1840', 1.5, '#ffffff', 2.1, [3, 9, 6], ['#1a0f2c', 10, 30]); room(mat('#2c1c48', .5), mat('#38245c', .8), 6);
    for (let i = 0; i < 7; i++) add(env, new THREE.TorusGeometry(1.2 + i * .05, .035, 8, 40), glow(pick(['#ff4f8b', '#3fe0d0', '#ffd23f'])), [0, 2, -8.7 + i * .1], 1 + i * .32, [0, 0, 0], false); for (const x of [-2, 2]) add(env, GEO.box, glow('#3fe0d0'), [x, .01, 0], [.05, .02, 17], [0, 0, 0], false);
  },
};
function setTheme(name) {
  if (env) { scene.remove(env); env.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  env = new THREE.Group(); solids = []; floorAt = () => 0; THEMES[name](); scene.add(env);
}

// ==================== Sound ====================
let ac;
function audio() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }
function snd(freq, dur, vol, tone = 0, type = 'lowpass', to = .5, wave = 'sine') {
  if (!ac) return; const t = ac.currentTime;
  if (freq) { const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); }
  if (tone) { const o = ac.createOscillator(), k = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(tone, t); o.frequency.exponentialRampToValueAtTime(tone * to, t + dur); k.gain.setValueAtTime(vol * .7, t); k.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(k).connect(ac.destination); o.start(); o.stop(t + dur); }
}
const SFX = { hit: (f, head) => snd(head ? 1500 : 700, .16, clamp(f / 9, .15, .8), head ? 230 : 130), slice: () => { snd(3800, .13, .5, 0, 'highpass'); snd(500, .18, .5, 90); }, clang: () => { snd(5000, .1, .3, 1900, 'highpass', .9, 'triangle'); snd(0, .4, .25, 2730, '', .97); }, shot: big => { snd(big ? 1500 : 2600, big ? .4 : .22, .9, big ? 90 : 150); }, far: () => snd(900, .25, .35, 90), swing: () => snd(1100, .16, .16, 0, 'bandpass'), fire: () => snd(700, .5, .6, 110), boom: () => snd(420, .7, 1, 70), zap: () => snd(6000, .22, .35, 1300, 'highpass', .2, 'sawtooth'), force: () => snd(260, .45, .9, 140, 'lowpass', .25), good: () => snd(0, .22, .3, 620, '', 1.5, 'triangle'), bad: () => snd(0, .35, .3, 260, '', .5, 'square'), click: () => snd(3000, .04, .3) };

// ==================== Ragdolls: point masses joined by sticks ====================
const HEAD = 0, NECK = 1, SL = 2, SR = 3, EL = 4, ER = 5, HL = 6, HR = 7, PL = 8, PR = 9, KL = 10, KR = 11, FL = 12, FR = 13, N = 14;
// Standing pose, facing +z; the person's left side is +x
const REST = [[0, 1.68, .03], [0, 1.49, 0], [.19, 1.43, 0], [-.19, 1.43, 0], [.25, 1.15, -.03], [-.25, 1.15, -.03], [.27, .88, .06], [-.27, .88, .06], [.1, .92, 0], [-.1, .92, 0], [.11, .49, .03], [-.11, .49, .03], [.12, .08, 0], [-.12, .08, 0]];
const MASS = [1, 1.2, 1.5, 1.5, .5, .5, .4, .4, 2, 2, .9, .9, .6, .6], RAD = [.13, .08, .1, .1, .055, .055, .06, .06, .11, .11, .075, .075, .07, .07];
const STICKS = [[NECK, HEAD], [NECK, SL], [NECK, SR], [SL, SR], [SL, PL], [SR, PR], [SL, PR], [SR, PL], [PL, PR], [NECK, PL], [NECK, PR], [SL, EL], [EL, HL], [SR, ER], [ER, HR], [PL, KL], [KL, FL], [PR, KR], [KR, FR]];
const LIMITS = [[HEAD, SL, .24], [HEAD, SR, .24], [HEAD, PL, .6], [HEAD, PR, .6], [SL, HL, .2], [SR, HR, .2], [PL, FL, .36], [PR, FR, .36], [KL, KR, .13], [FL, FR, .13], [SL, KL, .42], [SR, KR, .42], [EL, NECK, .24], [ER, NECK, .24], [KL, PR, .36], [KR, PL, .36]];
const HINGES = [[PL, KL, FL, 1], [PR, KR, FR, 1], [SL, EL, HL, -1], [SR, ER, HR, -1]];
// Hit shapes [a, b, radius, toughness against blades]. Toughness 0 cannot be cut off. a is the joint it comes off at.
const BONES = [[HEAD, HEAD, .145, 11], [NECK, PL, .15, 0], [NECK, PR, .15, 0], [SL, SR, .1, 0], [SL, EL, .065, 8], [EL, HL, .055, 6], [SR, ER, .065, 8], [ER, HR, .055, 6], [PL, KL, .09, 12], [KL, FL, .07, 8], [PR, KR, .09, 12], [KR, FR, .07, 8], [NECK, HEAD, .07, 7]];
const CORE = [HEAD, SL, SR, PL, PR, KL, KR, EL, ER];
const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 14);
const limb = (r0, r1, len) => lathe([[0, -len / 2 - r0 * .8], [r0 * .7, -len / 2 - r0 * .5], [r0, -len / 2], [(r0 + r1) / 2 * 1.08, -len * .1], [r1, len / 2], [r1 * .7, len / 2 + r1 * .5], [0, len / 2 + r1 * .8]]);
const L_ = { uArm: limb(.047, .062, .28), fArm: limb(.036, .05, .28), thigh: limb(.066, .092, .43), shin: limb(.046, .07, .41), neck: new THREE.CylinderGeometry(.055, .07, .16, 12), chest: lathe([[0, -.33], [.13, -.31], [.15, -.22], [.145, -.05], [.185, .14], [.185, .23], [.12, .3], [.05, .33], [0, .33]]), foot: new THREE.SphereGeometry(1, 12, 8) };
const people = [], blobM = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false });
const SKINS = ['#e6b48d', '#c98d61', '#8f5a3a', '#5e3b28', '#f0c8a8'], TOPS = ['#3c4a5c', '#7a2f2a', '#d8d3c2', '#2f4f3e', '#5a5148', '#c08a2e'], LEGS = ['#2b2f3a', '#4d4436', '#3a3a38', '#56616b'], HAIRS = ['#1c1512', '#4a2f1d', '#8a6a3c', '#77736c'];

// o: ai ('melee' 'gun' 'zombie' 'box' 'dummy' 'pin'), wp, hp, speed, tough, dmg, size, skin, top, legs, plain, helm
function person(x, z, o = {}) {
  const s = o.size || rand(.95, 1.06), sk = o.skin || pick(SKINS), tp = o.top || pick(TOPS), lg = o.legs || pick(LEGS), hr = o.hair || pick(HAIRS), sh = o.plain ? sk : '#1d1b19';
  const r = { p: [], q: [], v: [], tg: [], weak: Array(N).fill(0), im: MASS.map(m => 1 / m), rad: [...RAD], sticks: STICKS.map(a => [...a]), limits: LIMITS.map(a => [...a]), hb: BONES.map(a => [...a]), lh: BONES.map(b => b[3]), lost: new Set(), bleed: [], caps: [], wounds: 0, rest: [],
    s, x, z, yaw: o.yaw || 0, ph: rand(0, 6), m: 1, up: 1, down: 0, bal: 10, hp: o.hp || 60, maxHp: o.hp || 60, dead: false, age: 0, atk: -rand(.5, 2), aim: -rand(.3, 1), speed: o.speed || rand(.9, 1.5), held: 0, cool: 0, ai: o.ai || 'melee', dmg: o.dmg || 9, tough: o.tough || 1, g: new THREE.Group(), fw: V(0, 0, 1), hz: V(0, 0, 1), fz: [V(0, 0, 1), V(0, 0, 1)], wd: V(0, 1, 0), stun: 0 };
  for (let i = 0; i < N; i++) { const [a, b, c] = REST[i], cy = Math.cos(r.yaw), sy = Math.sin(r.yaw); r.p.push(V(x + (a * cy + c * sy) * s, b * s, z + (c * cy - a * sy) * s)); r.q.push(V()); r.v.push(V()); r.tg.push(V()); }
  r.rest = STICKS.map(([a, b]) => r.p[a].distanceTo(r.p[b]));
  const baked = (parts, m = paint) => { const q = add(r.g, bake(parts), m); q.scale.setScalar(s); return q; };
  const t = [[L_.chest, tp, [0, .03, 0], [1.1, 1, .76]], [GEO.lo, lg, [0, -.26, 0], [.165, .12, .125]], [GEO.box, sh, [0, -.2, .105], [.07, .045, .03]]]; for (const k of [-1, 1]) t.push([GEO.lo, tp, [k * .17, .22, 0], [.082, .08, .08]]);
  if (o.ai === 'melee' && o.wp) t.push([GEO.box, '#4a3324', [0, .03, .005], [.36, .05, .29], [0, 0, .6]], [GEO.lo, '#6a6f78', [.18, .26, 0], [.11, .07, .11]], [GEO.lo, '#6a6f78', [-.18, .26, 0], [.11, .07, .11]]);
  r.torso = baked(t);
  const h = [[GEO.ball, sk, [0, .02, 0], [.098, .128, .115]], [GEO.lo, sk, [0, -.06, .025], [.07, .068, .08]]];
  if (!o.plain) {
    h.push([GEO.lo, sk, [0, 0, .115], [.017, .027, .024]], [GEO.box, o.ai === 'zombie' ? '#3a1414' : '#7d3f35', [0, -.062, .1], o.ai === 'zombie' ? [.05, .028, .014] : [.045, .008, .012]]);
    for (const k of [-1, 1]) h.push([GEO.lo, o.ai === 'zombie' ? '#e8e29a' : '#f4f1ea', [k * .038, .022, .094], [.019, .012, .012]], [GEO.lo, '#1a1512', [k * .038, .022, .104], .007], [GEO.box, hr, [k * .038, .046, .108], [.042, .009, .014], [0, 0, k * -.2]], [GEO.lo, sk, [k * .1, 0, -.005], [.015, .032, .022]]);
    if (o.helm) h.push([GEO.ball, '#7d838c', [0, .06, -.006], [.112, .108, .125]], [GEO.box, '#9aa0a8', [0, .02, .12], [.018, .1, .012]], [GEO.cone, '#9aa0a8', [0, .18, 0], [.03, .06, .03]]); else h.push([GEO.ball, hr, [0, .05, -.014], [.104, .11, .116]]);
  }
  r.head = baked(h);
  const part = (geo, c, k = 1) => add(r.g, geo, mat(c, .7), [0, 0, 0], Array.isArray(k) ? k.map(a => a * s) : k * s);
  const glove = o.ai === 'box' ? (o.glove || '#c8281e') : sk;
  r.bones = [[L_.neck, sk, NECK, HEAD], [L_.uArm, tp, EL, SL], [L_.uArm, tp, ER, SR], [L_.fArm, sk, HL, EL], [L_.fArm, sk, HR, ER], [L_.thigh, lg, KL, PL], [L_.thigh, lg, KR, PR], [L_.shin, lg, FL, KL], [L_.shin, lg, FR, KR]].map(([g, c, a, b]) => ({ o: part(g, c), a, b }));
  r.hands = [HL, HR].map(i => ({ i, e: i - 2, o: part(GEO.lo, glove, o.ai === 'box' ? [.075, .09, .07] : [.042, .06, .034]) })); r.feet = [FL, FR].map(i => ({ i, k: i - 2, o: part(L_.foot, sh, [.05, .045, .13]) }));
  r.blob = add(scene, GEO.disc, blobM, [x, .012, z], .34, [0, 0, 0], false); r.blob.visible = renderer.xr.isPresenting;
  if (o.wp) { r.wp = o.wp; r.wm = wpMesh(o.wp); r.g.add(r.wm); }
  if (r.ai === 'gun') { r.laser = add(r.g, GEO.box, glow('#ff2a1a'), [0, 0, 0], 1, [0, 0, 0], false); r.laser.visible = false; }
  scene.add(r.g); people.push(r); return r;
}
function dropPerson(r) { for (const h of holders) if (h.grab?.r === r) h.grab = null; scene.remove(r.g, r.blob); people.splice(people.indexOf(r), 1); r.torso.geometry.dispose(); r.head.geometry.dispose(); }
function clearPeople() { for (const r of [...people]) dropPerson(r); }

// ---------- Cutting a limb off: the joint gets a second point, so the piece keeps its full length ----------
function sever(r, k, dv) {
  const [a, b] = k === 0 || k === 12 ? [NECK, HEAD] : r.hb[k], si = r.sticks.findIndex(s => s[0] === a && s[1] === b); if (si < 0 || r.lost.has(b)) return false;
  const n = r.p.length; r.p.push(r.p[a].clone()); r.q.push(r.p[a].clone()); r.v.push(r.v[a].clone()); r.tg.push(V()); r.weak.push(1); r.im.push(1 / .5); r.rad.push(.05); r.sticks[si] = [n, b];
  for (const h of r.hb) if (h[0] === a && h[1] === b) h[0] = n; for (const q of r.bones) if (q.a === b && q.b === a) q.b = n; else if (q.a === a && q.b === b) q.a = n;
  const gone = new Set([b, n]); for (let again = true; again;) { again = false; for (const [x, y] of r.sticks) if (gone.has(x) !== gone.has(y)) { gone.add(x); gone.add(y); again = true; } }
  for (const g of gone) r.lost.add(g); r.limits = r.limits.filter(([x, y]) => gone.has(x) === gone.has(y));
  for (const g of gone) r.v[g].addScaledVector(dv, .35).add(V(rand(-1, 1), rand(1, 2.5), rand(-1, 1)));
  if (gore) { const big = k >= 8 && k < 12 ? .075 : k === 0 || k === 12 ? .06 : .05; for (const i of [a, n]) { r.caps.push({ i, o: add(r.g, GEO.lo, mat('#8c0f0c', .25), [0, 0, 0], big * r.s) }); r.bleed.push({ i, t: i === a ? 4.5 : 1.6, to: i === a ? b : a }); } goo(r.p[a], dv, 26); }
  SFX.slice(); if (gone.has(HR)) disarm(r);
  if (gone.has(HEAD)) kill(r); else if (gone.has(FL) || gone.has(FR)) { r.legless = true; r.hp -= 25; fall(r, 99); if (r.hp <= 0 || G.game?.combat) kill(r); } else r.hp -= r.ai === 'zombie' ? 5 : 22;
  if (r.hp <= 0) kill(r); return true;
}
function disarm(r) { if (!r.wm) return; const w = r.wm; scene.attach(w); loose.push({ m: w, v: r.v[HR].clone().add(V(rand(-1, 1), 1.5, rand(-1, 1))), spin: rand(-8, 8), wp: r.wp, t: 0, dead: true }); r.wm = null; r.wp = null; if (r.laser) r.laser.visible = false; if (r.ai === 'gun') r.ai = 'melee'; }
function kill(r) { if (r.dead) return; r.dead = true; r.age = 0; r.m = 0; disarm(r); if (G.on) { G.kos++; G.game.onKill?.(r); } }
function fall(r, t) { r.down = Math.max(r.down, t); r.m = 0; r.up = 0; r.atk = -1; r.aim = -.5; }

// ---------- Muscles and behaviour ----------
const me = V(), feetMe = V();
const blocked = (a, b) => { for (let i = 1; i < 14; i++) { const t = i / 14, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; for (const [sx, h, sz, p, q] of solids) if (y < h && Math.abs(x - sx) < p && Math.abs(z - sz) < q) return true; } return false; };
function think(r, dt) {
  r.age += dt; r.cool -= dt; r.stun -= dt; const pel = V().copy(r.p[PL]).add(r.p[PR]).multiplyScalar(.5);
  for (const b of r.bleed) if (b.t > 0) { b.t -= dt; b.n = (b.n || 0) + dt * 34 * Math.min(1, b.t / 2); while (b.n > 1) { b.n--; const d = V().copy(r.p[b.i]).sub(r.p[b.to === HEAD ? PL : b.i]); if (d.lengthSq() < .01) d.copy(r.p[b.to]).sub(r.p[b.i]); d.normalize().multiplyScalar(2 + Math.sin(r.age * 11)); goo(r.p[b.i], d, 1, .9); } if (!r.dead && r.ai !== 'zombie') { r.hp -= dt * 5; if (r.hp <= 0) kill(r); } }
  if (pel.y < -3 && !r.dead) { r.fell = true; kill(r); }
  if (r.held || r.dead || r.legless) { r.m = 0; r.up = 0; if (r.held) r.down = Math.max(r.down, .9); if (r.laser) r.laser.visible = false; return; }
  if (r.down > 0) { r.m = 0; r.up = 0; if (r.ai !== 'pin') r.down -= dt; r.x = pel.x; r.z = pel.z; if (r.laser) r.laser.visible = false; return; }
  r.up = Math.min(1, r.up + dt / (r.ai === 'box' ? 2 : 1.3)); r.m = clamp(r.up * 1.4, 0, 1) * (r.stun > 0 ? .55 : 1); r.bal = Math.min(10, r.bal + dt * 2.5);
  const ai = r.ai, hunt = G.on && !['dummy', 'pin'].includes(ai), dx = feetMe.x - r.x, dz = feetMe.z - r.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  if (ai !== 'pin') r.yaw += clamp(Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)), -3 * dt, 3 * dt);
  let go = 0, side = 0; const reach = ai === 'zombie' ? 1 : ai === 'box' ? 1.1 : 1.05 + (r.wp && WP[r.wp].type === 'blade' ? WP[r.wp].len * .75 : 0);
  if (r.up >= 1 && hunt && r.stun <= 0) {
    if (ai === 'gun') {
      const see = !blocked(r.p[HR], me); if (d > 6.5 || !see) go = r.speed; else if (d < 3.4) go = -.9; if (!see) side = r.flank ||= pick([-1, 1]); else if (r.aim < 0) side = Math.sin(r.age * .7 + r.ph * .1) * .7;
      if (see) r.aim += dt; else r.aim = Math.min(r.aim, 0);
      if (r.aim > 1.05) { r.aim = -rand(.5, 1.5); const w = WP[r.wp], from = muzzle(r.wm, w), dir = me.clone().setY(me.y - .18).sub(from).normalize(); for (let i = 0; i < (w.pellets > 1 ? 4 : 1); i++) bullet(from, dir.clone().add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(w.pellets > 1 ? .07 : .018)), G.game.bulletSpeed || 15, { foe: true, dmg: w.pellets > 1 ? 7 : 11 }); SFX.far(); spark(from); r.v[HR].addScaledVector(dir, -4); }
    } else {
      if (d > reach * .95) go = r.speed; else if (d < .65) go = -.8; if (ai === 'box') side = Math.sin(r.age * .9) * .6;
      if (d < reach * 1.25) { r.atk += dt * (r.rate || 1); if (r.atk > .33 && r.atk < .57 && !r.struck && parried(r)) { r.struck = true; r.stun = .9; r.atk = -1; r.v[HR].add(V(rand(-3, 3), 5, -3)); SFX.clang(); spark(r.p[HR]); } if (r.atk > .55) { if (!r.struck) { r.struck = true; r.left = ai === 'box' && Math.random() < .5; if (d < reach * 1.2) hurtMe(r.dmg, r); } if (r.atk > .8) { r.atk = -rand(.5, 1.5) * (r.rest_ || 1); r.struck = false; } } } else if (r.atk > 0) { r.atk = -.3; r.struck = false; }
    }
  } else if (ai === 'dummy' && d > 3.5 && r.up >= 1 && G.game?.follow) go = .6;
  const c = Math.cos(r.yaw), sn = Math.sin(r.yaw), nx = r.x + (sn * go + c * side) * dt, nz = r.z + (c * go - sn * side) * dt;
  if (!solids.some(([x, , z, a, b]) => Math.abs(nx - x) < a + .22 && Math.abs(nz - z) < b + .22)) { r.x = nx; r.z = nz; } else if (go) { const s = r.flank ||= pick([-1, 1]), k = r.speed * s * dt; r.x += c * k; r.z -= sn * k; if (Math.random() < dt * .4) r.flank = -s; }
  r.x = clamp(r.x, .3 - HX, HX - .3); r.z = clamp(r.z, .3 - HZ, HZ - .3); r.ph += Math.max(Math.abs(go), Math.abs(side)) * dt * 5.4;
  if (ai !== 'pin') for (const q of people) if (q !== r && !q.dead) { const a = r.x - q.x, b = r.z - q.z, l = Math.hypot(a, b) || 1; if (l < .8) { r.x += a / l * dt; r.z += b / l * dt; } }
  const off = Math.hypot(pel.x - r.x, pel.z - r.z); if (off > (ai === 'pin' ? .22 : .48) && r.up >= 1) { fall(r, ai === 'pin' ? 99 : 1); return; }
  r.x += (pel.x - r.x) * dt * 2.5; r.z += (pel.z - r.z) * dt * 2.5;
  // Pose
  const mv = Math.min(1, Math.max(Math.abs(go), Math.abs(side))), e = r.up * r.up * (3 - 2 * r.up), sy = .38 + .62 * e, bob = Math.abs(Math.sin(r.ph)) * .025 * mv, sway = Math.sin(r.ph) * (ai === 'zombie' ? .07 : .03) * mv, armed = hunt && e > .9, punchK = r.atk < .4 ? -Math.max(0, r.atk) * .5 : Math.min(1, (r.atk - .4) * 8);
  const aimY = clamp((me.y - .15) / r.s, .7, 1.7);
  for (let i = 0; i < N; i++) {
    let [x, y, z] = REST[i];
    if (i >= FL) { const t = r.ph + (i === FL ? 0 : Math.PI); z += Math.sin(t) * .26 * mv; y += Math.max(0, Math.cos(t)) * .13 * mv; if (ai === 'box') z += i === FL ? .14 : -.14; }
    else if (i >= KL) { const t = r.ph + (i === KL ? 0 : Math.PI); z += Math.sin(t) * .13 * mv + .05 + (1 - e) * .3; y = y * (.6 + .4 * e) + Math.max(0, Math.cos(t)) * .09 * mv; }
    else {
      y = y * sy + bob; x += sway; z += (.05 * mv + (1 - e) * .15 + (ai === 'zombie' ? .1 : 0)) * (y / 1.5);
      if (i >= EL && i <= HR) {
        const L = i % 2 === 0, sd = L ? 1 : -1, hand = i >= HL, sw = Math.sin(r.ph + (L ? Math.PI : 0)) * mv;
        if (armed && ai === 'gun') { if (hand) { x = L ? .02 : -.05; y = aimY * .55 + .6; z = .5; } else { x = .2 * sd; y = 1.18; z = .2; } }
        else if (armed && ai === 'zombie') { if (hand) { x = .15 * sd; y = 1.3 + Math.sin(r.age * 3 + sd) * .06; z = .46 + Math.max(0, punchK) * .12; } else { x = .22 * sd; y = 1.28; z = .24; } }
        else if (armed) { if (hand) { x = .13 * sd; y = 1.36; z = L ? .36 : .28; } else { x = .25 * sd; y = 1.14; z = .1; }
          const act = L === !!r.left; if (act && r.atk > 0) { const k = punchK; if (r.wp) { if (hand) { const u = clamp(r.atk / .4, 0, 1); x = k > 0 ? -.28 + .36 * k : -.13 - .15 * u; y = k > 0 ? 1.72 - .5 * k : 1.36 + .36 * u; z = k > 0 ? .1 + .42 * k : .28 - .18 * u; } else { y = 1.3; z = .15 + Math.max(0, k) * .1; } } else if (hand) { z = .28 + k * .36; y = 1.4 + .05 * k; x = .13 * sd * (1 - Math.max(0, k)); } else { z = .1 + k * .2; y = 1.14 + Math.max(0, k) * .22; } } }
        else z += sw * (hand ? .22 : .1);
      }
    }
    x *= r.s; z *= r.s; r.tg[i].set(r.x + x * c + z * sn, y * r.s, r.z - x * sn + z * c);
  }
  // Which way their weapon points
  if (r.wm) { if (ai === 'gun') { const t = me.clone().setY(me.y - .15).sub(r.p[HR]).normalize(); r.wd.lerp(t, Math.min(1, dt * 9)).normalize(); r.laser.visible = r.aim > .15 && armed; if (r.laser.visible) { const f = muzzle(r.wm, WP[r.wp]), L = f.distanceTo(me); r.laser.position.copy(f).addScaledVector(r.wd, L / 2); r.laser.scale.set(.004 + r.aim * .004, .004 + r.aim * .004, L); r.laser.quaternion.setFromUnitVectors(V(0, 0, 1), r.wd); } }
    else { const f = r.atk > .4 ? clamp((r.atk - .4) * 8, 0, 1) : r.atk > 0 ? -r.atk : .15; r.wd.lerp(V(sn * f, 1 - f * .9, c * f).normalize(), Math.min(1, dt * 22)).normalize(); } }
}

// ---------- Solver ----------
const d_ = V(), a_ = V(), X = V(), Y = V(), Z = V(), t_ = V();
function torsoBasis(r) { const P = r.p; X.copy(P[SL]).sub(P[SR]).add(P[PL]).sub(P[PR]); Y.copy(P[SL]).add(P[SR]).sub(P[PL]).sub(P[PR]).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); }
function join(a, b, wa, wb, len, min) { d_.copy(b).sub(a); const l = d_.length() || 1e-5; if (min && l >= len) return; d_.multiplyScalar((l - len) / l / (wa + wb)); a.addScaledVector(d_, wa); b.addScaledVector(d_, -wb); }
function stepPerson(r) {
  const n = r.p.length, P = r.p, w = r.im;
  for (let i = 0; i < n; i++) {
    const p = P[i], v = r.v[i]; r.q[i].copy(p); r.weak[i] = Math.max(0, r.weak[i] - H * 1.6); const m = r.lost.has(i) ? 0 : r.m * (1 - r.weak[i]);
    if (m > 0) { a_.copy(r.tg[i]).sub(p).multiplyScalar(420).addScaledVector(v, -30).clampLength(0, 75); v.addScaledVector(a_, m * H); }
    v.y -= GRAV * (1 - m * .92) * H; v.clampLength(0, 26); p.addScaledVector(v, H);
  }
  for (let k = 0; k < ITER; k++) {
    for (let j = 0; j < r.sticks.length; j++) { const [a, b] = r.sticks[j]; join(P[a], P[b], w[a], w[b], r.rest[j], false); }
    for (const [a, b, l] of r.limits) join(P[a], P[b], w[a], w[b], l * r.s, true);
    if (r.m < 1) { torsoBasis(r); for (const [h, j, e, s] of HINGES) { if (r.lost.has(e)) continue; const mid = a_.copy(P[h]).add(P[e]).multiplyScalar(.5), b = d_.copy(P[j]).sub(mid).dot(Z) * s; if (b < 0) P[j].addScaledVector(Z, -b * s * .25); } }
    for (const h of holders) if (h.grab?.r === r) P[h.grab.i].copy(h.at);
    for (let i = 0; i < n; i++) bounds(P[i], r.q[i], r.rad[i], .55);
  }
  for (let i = 0; i < n; i++) r.v[i].copy(P[i]).sub(r.q[i]).divideScalar(H).multiplyScalar(.9985);
}
function bounds(p, q, rad, fr) {
  let hit = false; const fy = floorAt(p.x, p.z);
  if (p.y < fy + rad && p.y > fy - .5) { p.y = fy + rad; p.x += (q.x - p.x) * fr * .3; p.z += (q.z - p.z) * fr * .3; hit = true; }
  const lx = HX - rad, lz = HZ - rad; if (p.x < -lx || p.x > lx) { p.x = clamp(p.x, -lx, lx); hit = true; } if (p.z < -lz || p.z > lz) { p.z = clamp(p.z, -lz, lz); hit = true; }
  for (const [x, h, z, a, b] of solids) { const ox = a + rad - Math.abs(p.x - x), oz = b + rad - Math.abs(p.z - z), oy = h + rad - p.y; if (ox > 0 && oz > 0 && oy > 0) { hit = true; if (oy < ox && oy < oz) { p.y = h + rad; p.x += (q.x - p.x) * fr * .3; p.z += (q.z - p.z) * fr * .3; } else if (ox < oz) p.x = x + Math.sign(p.x - x) * (a + rad); else p.z = z + Math.sign(p.z - z) * (b + rad); } }
  return hit;
}

// ==================== Damage ====================
// dv is the speed given to the body part; sharp makes it cut; dmg scales the harm
function strike(r, k, at, dv, { sharp = 0, dmg = 1, quiet = false } = {}) {
  const [a, b] = r.hb[k], force = dv.length(), isHead = k === 0 || k === 12, core = k >= 1 && k <= 3, push = dv.clone().multiplyScalar(1 / r.tough);
  for (const i of a === b ? [a] : [a, b]) { r.v[i].add(push); r.weak[i] = Math.min(1, force / 5 / r.tough); }
  if ((core || isHead) && !r.lost.has(b)) for (const i of [HEAD, NECK, SL, SR, PL, PR]) if (!r.lost.has(i)) { r.v[i].addScaledVector(push, isHead ? .18 : .4); r.weak[i] = Math.max(r.weak[i], Math.min(.8, force / 9 / r.tough)); }
  if (r.cool > 0 && quiet) return; r.cool = .05; goo(at, dv, Math.min(20, 3 + force * (sharp ? 2 : 1.2) | 0)); SFX.hit(force, isHead); wound(r, k, at, sharp);
  const loose_ = r.lost.has(b);
  if (!loose_) { r.bal -= force * (isHead ? 1.7 : core ? 1.1 : .5) / r.tough; r.hp -= force * dmg * (isHead ? 2.6 : core ? 1.5 : .8); }
  if (sharp && gore && r.lh[k]) { r.lh[k] -= force * sharp; if (r.lh[k] <= 0) sever(r, k, dv); }
  if (r.dead || loose_) return;
  if (r.hp <= 0 && (r.ai !== 'zombie' || isHead)) { if (G.on && !G.game.immortal) kill(r); else fall(r, 2); }
  else if (r.bal < 0 || force > 9 * r.tough) { fall(r, r.ai === 'pin' ? 99 : rand(1.1, 2)); r.bal = 8; }
  r.stun = Math.max(r.stun, .18); if (r.atk > 0 && force > 4) r.atk = -.4;
}
const woundM = [mat('#7c0d0a', .2), mat('#a01510', .25)];
function wound(r, k, at, sharp) {
  if (!gore || r.wounds++ > 14) return; const host = k === 0 || k === 12 ? r.head : k <= 3 ? r.torso : r.bones.find(q => (q.a === r.hb[k][0] && q.b === r.hb[k][1]) || (q.b === r.hb[k][0] && q.a === r.hb[k][1]))?.o; if (!host) return;
  draw(r); host.updateWorldMatrix(true, false); const l = host.worldToLocal(at.clone()), flat = host === r.head ? .11 : host === r.torso ? .14 : .055; const rad = Math.hypot(l.x, l.z); if (host === r.head) { if (l.lengthSq() < 1e-6) l.z = 1; l.normalize().multiplyScalar(flat); } else if (rad > 1e-4) { l.x *= flat / rad; l.z *= flat / rad; } else l.z = flat;
  const w = add(host, GEO.lo, pick(woundM), [l.x, l.y, l.z], sharp ? [.012, .05, .02] : [.022, .024, .022], [rand(-1, 1), Math.atan2(l.x, l.z), rand(-1, 1)], false); w.castShadow = false;
}
const segPoint = (p, a, b, out) => { out.copy(b).sub(a); const l = out.lengthSq(), t = l ? clamp(a_.copy(p).sub(a).dot(out) / l, 0, 1) : 0; return out.multiplyScalar(t).add(a); };
// Closest points between two segments; returns the distance and fills c1, c2
const c1 = V(), c2 = V(), u_ = V(), w_ = V(), s_ = V();
function segSeg(a, b, c, d) {
  u_.copy(b).sub(a); w_.copy(d).sub(c); s_.copy(a).sub(c); const A = u_.lengthSq(), E = w_.lengthSq(), f = w_.dot(s_); let s, t;
  if (E < 1e-9) { t = 0; s = A < 1e-9 ? 0 : clamp(-u_.dot(s_) / A, 0, 1); } else { const c0 = u_.dot(s_); if (A < 1e-9) { s = 0; t = clamp(f / E, 0, 1); } else { const B = u_.dot(w_), den = A * E - B * B; s = den > 1e-9 ? clamp((B * f - c0 * E) / den, 0, 1) : 0; t = (B * s + f) / E; if (t < 0) { t = 0; s = clamp(-c0 / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - c0) / A, 0, 1); } } }
  c1.copy(a).addScaledVector(u_, s); c2.copy(c).addScaledVector(w_, t); return c1.distanceTo(c2);
}
// First body part a moving line touches
function segHit(a, b, rad, skip) { let best = null; for (const r of people) { if (r === skip) continue; for (let k = 0; k < r.hb.length; k++) { const [i, j, br] = r.hb[k], d = segSeg(a, b, r.p[i], r.p[j]); if (d < br * r.s + rad) { const t = c1.distanceTo(a); if (!best || t < best.t) best = { r, k, t, at: c2.clone().lerp(c1, .8) }; } } } return best; }
const n_ = V(), c_ = V(), rv_ = V();
function ballHits(p, v, rad, heavy, minSpeed, gain, moves) {
  for (const r of people) { if (!r.lost.size && p.distanceToSquared(r.p[PL]) > 2.8) continue;
    for (let k = 0; k < r.hb.length; k++) { const [a, b, br] = r.hb[k]; segPoint(p, r.p[a], r.p[b], c_); n_.copy(c_).sub(p); const l = n_.length(); if (l > br * r.s + rad || l < 1e-4) continue; n_.divideScalar(l); rv_.copy(v).sub(r.v[a]); const s = rv_.dot(n_); if (moves) p.addScaledVector(n_, (l - br * r.s - rad) * (heavy ? .3 : 1)); if (s <= 0) continue;
      const big = s > minSpeed; if (big) strike(r, k, c_.clone(), rv_.clone().multiplyScalar(gain), { quiet: true }); else for (const i of [a, b]) r.v[i].addScaledVector(n_, s * .3); if (moves) v.addScaledVector(n_, -s * (heavy ? .12 : 1.25)); if (big) return r; } }
  return null;
}
function bodies() {
  for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) { const A = people[i], B = people[j]; if (A.p[PL].distanceToSquared(B.p[PL]) > 4) continue;
    out: for (const a of CORE) for (const b of CORE) { n_.copy(B.p[b]).sub(A.p[a]); const l = n_.length(), m = RAD[a] + RAD[b] + .03; if (l >= m || l < 1e-4) continue; n_.divideScalar(l); const s = rv_.copy(A.v[a]).sub(B.v[b]).dot(n_), push = (m - l) * .25; A.p[a].addScaledVector(n_, -push); B.p[b].addScaledVector(n_, push); if (s > 0) { A.v[a].addScaledVector(n_, -s * .5); B.v[b].addScaledVector(n_, s * .5); } if (s > 4) { const at = B.p[b].clone(), dv = n_.clone().multiplyScalar(s * .6); strike(B, b === HEAD ? 0 : 1, at, dv, { quiet: true }); strike(A, a === HEAD ? 0 : 1, at, dv.clone().multiplyScalar(-.4), { quiet: true }); if (!B.dead) fall(B, B.ai === 'pin' ? 99 : 1.2); break out; } } }
}

// ==================== Blood ====================
let gore = true; try { gore = localStorage.getItem('arcade-blood') !== 'off'; } catch { }
const DN = 320, SN = 420, bloodM = new THREE.MeshStandardMaterial({ color: '#8e0b08', roughness: .16 }), dropM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bloodM, DN), puddle = new THREE.InstancedMesh(GEO.disc, bloodM, SN); puddle.receiveShadow = true; dropM.frustumCulled = puddle.frustumCulled = false; scene.add(dropM, puddle);
const M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), Q = new THREE.Quaternion(), drops = Array.from({ length: DN }, () => ({ p: V(), v: V(), s: 0 })); let di = 0, si = 0;
function wipe() { for (let i = 0; i < SN; i++) puddle.setMatrixAt(i, ZERO); puddle.instanceMatrix.needsUpdate = true; for (const d of drops) d.s = 0; } wipe();
function goo(at, dir, n, keep = .4) { if (!gore || G.game?.clean) return; for (let i = 0; i < n; i++) { const d = drops[di++ % DN]; d.p.copy(at); d.v.copy(dir).multiplyScalar(rand(.3, 1) * keep).add(V(rand(-1, 1), rand(.2, 2), rand(-1, 1)).multiplyScalar(keep > .5 ? .4 : 1.2)); d.s = rand(.006, .02); } }
function stepGoo(dt) {
  for (let i = 0; i < DN; i++) { const d = drops[i]; if (d.s) { d.v.y -= GRAV * dt; d.p.addScaledVector(d.v, dt); const f = floorAt(d.p.x, d.p.z); if (d.p.y < f + .01 || Math.abs(d.p.x) > HX || Math.abs(d.p.z) > HZ) { if (d.p.y < f + .01 && f > -1) { const k = d.s * rand(2.5, 6); M.compose(V(d.p.x, f + .018 + (si % 60) * .00007, d.p.z), Q.identity(), V(k * rand(.8, 1.4), 1, k)); puddle.setMatrixAt(si++ % SN, M); puddle.instanceMatrix.needsUpdate = true; } d.s = 0; } } M.makeScale(d.s, d.s, d.s).setPosition(d.p); dropM.setMatrixAt(i, M); } dropM.instanceMatrix.needsUpdate = true;
}

// ==================== Weapons ====================
// Everything points along -z from the hand
const WP = {
  fists: { name: 'Fists', type: 'fist', rate: .2, dmg: 1, power: 7 }, gloves: { name: 'Gloves', type: 'fist', rate: .22, dmg: 1, power: 6.5 },
  sword: { name: 'Sword', type: 'blade', len: 1, dmg: 1.5, sharp: 1.3, rate: .42, power: 7 }, katana: { name: 'Katana', type: 'blade', len: 1.05, dmg: 1.5, sharp: 1.7, rate: .34, power: 6.5 }, dagger: { name: 'Knife', type: 'blade', len: .38, dmg: 1.5, sharp: .9, rate: .24, power: 6 }, axe: { name: 'Axe', type: 'blade', len: .72, dmg: 1.9, sharp: 2, rate: .6, power: 8.5 }, hammer: { name: 'Hammer', type: 'blade', len: .9, dmg: 1.7, sharp: 0, rate: .7, power: 13 },
  pistol: { name: 'Pistol', type: 'gun', rate: .17, mag: 12, pellets: 1, spread: .006, power: 6, dmg: 2.4, sharp: .55, muzzle: .24 }, shotgun: { name: 'Shotgun', type: 'gun', rate: .75, mag: 6, pellets: 8, spread: .05, power: 4, dmg: 1.5, sharp: .95, muzzle: .72, big: true }, rifle: { name: 'Rifle', type: 'gun', rate: .1, mag: 30, pellets: 1, spread: .014, power: 5, dmg: 1.8, sharp: .6, muzzle: .66, auto: true },
  fire: { name: 'Fireball', type: 'spell', rate: .9, color: '#ff8a2a' }, zap: { name: 'Lightning', type: 'spell', rate: .7, color: '#9fc8ff' }, force: { name: 'Force push', type: 'spell', rate: .8, color: '#d9a8ff' },
  rock: { name: 'Rock', type: 'throw', rate: .35 }, ball: { name: 'Bowling ball', type: 'throw', rate: .6 }, cannon: { name: 'Cannon', type: 'cannon', rate: .5 },
};
const FWD = [Math.PI / 2, 0, 0], wpGeo = {};
const WPARTS = {
  sword: [[GEO.tube, '#3a2418', [0, 0, 0], [.016, .2, .016], FWD], [GEO.lo, '#c9a24a', [0, 0, .11], .026], [GEO.box, '#c9a24a', [0, 0, -.11], [.22, .03, .03]], [GEO.box, '#d3d9e0', [0, 0, -.52], [.045, .009, .8]], [GEO.box, '#8f99a6', [0, 0, -.48], [.012, .012, .7]], [GEO.cone, '#d3d9e0', [0, 0, -.96], [.031, .1, .0065], [-Math.PI / 2, 0, 0]]],
  katana: [[GEO.tube, '#1d1a22', [0, 0, .02], [.016, .27, .016], FWD], [GEO.tube, '#b08a3a', [0, 0, -.12], [.042, .01, .042], FWD], [GEO.box, '#dfe5ec', [0, .004, -.38], [.008, .032, .52], [-.02, 0, 0]], [GEO.box, '#dfe5ec', [0, .022, -.84], [.008, .03, .42], [.06, 0, 0]]],
  dagger: [[GEO.tube, '#2a1c16', [0, 0, 0], [.015, .12, .015], FWD], [GEO.box, '#70767e', [0, 0, -.065], [.08, .022, .018]], [GEO.box, '#d3d9e0', [0, 0, -.19], [.034, .007, .24]], [GEO.cone, '#d3d9e0', [0, 0, -.34], [.024, .07, .005], [-Math.PI / 2, 0, 0]]],
  axe: [[GEO.tube, '#6a452a', [0, 0, -.28], [.017, .82, .017], FWD], [GEO.box, '#9aa3ad', [0, -.07, -.6], [.03, .14, .1]], [GEO.box, '#dfe5ec', [0, -.155, -.6], [.012, .05, .24]], [GEO.box, '#7d8691', [0, .03, -.6], [.045, .08, .07]]],
  hammer: [[GEO.tube, '#5a3a24', [0, 0, -.34], [.02, .95, .02], FWD], [GEO.box, '#7d838c', [0, 0, -.82], [.15, .3, .15]], [GEO.box, '#a8afb8', [0, .16, -.82], [.17, .03, .17]], [GEO.box, '#a8afb8', [0, -.16, -.82], [.17, .03, .17]]],
  pistol: [[GEO.box, '#2a2d33', [0, .035, -.09], [.03, .036, .22]], [GEO.box, '#454a52', [0, .012, -.07], [.026, .02, .16]], [GEO.box, '#1b1c20', [0, -.045, .005], [.028, .12, .045], [.25, 0, 0]], [GEO.box, '#1b1c20', [0, -.012, -.055], [.008, .035, .05]], [GEO.tube, '#111', [0, .035, -.21], [.009, .03, .009], FWD]],
  shotgun: [[GEO.tube, '#2a2d33', [0, .04, -.4], [.014, .62, .014], FWD], [GEO.tube, '#3a3d44', [0, .01, -.36], [.013, .5, .013], FWD], [GEO.box, '#6a3f24', [0, .008, -.36], [.045, .045, .18]], [GEO.box, '#33363d', [0, .025, -.05], [.04, .065, .2]], [GEO.box, '#6a3f24', [0, -.03, .14], [.038, .075, .26], [-.22, 0, 0]]],
  rifle: [[GEO.box, '#2f332e', [0, .03, -.1], [.042, .07, .34]], [GEO.tube, '#1b1c20', [0, .04, -.48], [.011, .38, .011], FWD], [GEO.box, '#4a5142', [0, .035, -.34], [.046, .05, .18]], [GEO.box, '#1b1c20', [0, -.075, -.13], [.026, .17, .055], [-.25, 0, 0]], [GEO.box, '#1b1c20', [0, -.045, .03], [.028, .1, .04], [.3, 0, 0]], [GEO.box, '#4a5142', [0, .015, .2], [.036, .085, .22]], [GEO.box, '#1b1c20', [0, .09, -.08], [.02, .035, .1]]],
  rock: [[GEO.rock, '#77736a', [0, 0, -.07], .08]], ball: [[GEO.ball, '#2b3f8f', [0, 0, -.16], .2], [GEO.lo, '#0c1020', [.03, .15, -.07], .022], [GEO.lo, '#0c1020', [-.03, .15, -.07], .022], [GEO.lo, '#0c1020', [0, .11, -.02], .022]],
};
function wpMesh(n) { const g = new THREE.Group(), w = WP[n]; if (WPARTS[n]) { const m = new THREE.Mesh(wpGeo[n] ||= bake(WPARTS[n]), w.type === 'throw' ? paint : steel); m.castShadow = true; g.add(m); } if (w.type === 'spell') { add(g, GEO.lo, glow(w.color), [0, .03, -.1], .035, [0, 0, 0], false); const o = add(g, GEO.ball, new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: .3, depthWrite: false }), [0, .03, -.1], .065, [0, 0, 0], false); g.userData.orb = o; } return g; }
function muzzle(m, w) { m.updateWorldMatrix(true, false); return m.localToWorld(V(0, .035, -w.muzzle)); }

const bullets = [], loose = [], balls = [], beams = [], props = [];
function bullet(p, dir, speed, o = {}) { const m = add(scene, GEO.box, glow(o.foe ? '#ff5a3a' : '#ffe2a0'), [p.x, p.y, p.z], o.foe ? [.03, .03, .22] : [.012, .012, .5], [0, 0, 0], false); const v = dir.clone().normalize().multiplyScalar(speed); m.quaternion.setFromUnitVectors(V(0, 0, 1), v.clone().normalize()); bullets.push({ m, p: p.clone(), v, t: 3, ...o }); }
function spark(p, c) { flashL.position.copy(p); flashL.intensity = 14; flashL.color.set(c || '#ffb050'); beam(p, p, .05, '#ffe9b0', .05); }
function beam(a, b, t, c, w = .012) { const L = a.distanceTo(b), m = add(scene, L < .01 ? GEO.rock : GEO.box, glow(c), [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], L < .01 ? w : [w, w, L], [0, 0, 0], false); if (L > .01) m.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); beams.push({ m, t }); }
function stepShots(dt) {
  for (let i = bullets.length; i--;) { const b = bullets[i], a = b.p.clone(); b.p.addScaledVector(b.v, dt); b.t -= dt; let end = b.t < 0 || Math.abs(b.p.x) > HX + .1 || Math.abs(b.p.z) > HZ + .1 || b.p.y < floorAt(b.p.x, b.p.z);
    if (!end && blocked(a, b.p)) { end = true; snd(2500, .05, .12); }
    if (b.foe) { if (!end && G.on) { for (const h of holders) if (h.seg && segSeg(a, b.p, h.seg[0], h.seg[1]) < .11) { end = true; SFX.clang(); spark(c1); buzz(h, .6, 50); } if (!end && flat() && hand.swing < .3 && WP[hand.wp]?.type === 'blade' && b.p.distanceTo(me) < 1.1) { end = true; SFX.clang(); spark(b.p); } if (!end && segSeg(a, b.p, me, V(me.x, Math.max(.2, me.y - .85), me.z)) < .17) { end = true; hurtMe(b.dmg, null); } } }
    else { const h = segHit(a, b.p, .012); if (h) { end = true; strike(h.r, h.k, h.at, b.v.clone().normalize().multiplyScalar(b.power), { sharp: b.sharp, dmg: b.dmg }); } }
    b.m.position.copy(b.p); if (end) { scene.remove(b.m); bullets.splice(i, 1); } }
  for (let i = balls.length; i--;) { const b = balls[i], a = b.p.clone(); b.p.addScaledVector(b.v, dt); b.t -= dt; b.m.position.copy(b.p); b.m.scale.setScalar(.1 + Math.sin(b.t * 60) * .015); if (b.t < 0 || b.p.y < .1 || Math.abs(b.p.x) > HX || Math.abs(b.p.z) > HZ || blocked(a, b.p) || segHit(a, b.p, .1)) { explode(b.p, 2.3, 9); scene.remove(b.m); balls.splice(i, 1); } }
  for (let i = beams.length; i--;) { const b = beams[i]; b.t -= dt; if (b.grow) b.m.scale.addScalar(b.grow * dt); if (b.t <= 0) { scene.remove(b.m); beams.splice(i, 1); } }
  flashL.intensity = Math.max(0, flashL.intensity - dt * 110);
  for (let i = loose.length; i--;) { const w = loose[i]; w.t += dt; if (w.stuck) { if (w.t > 12) { w.m.removeFromParent(); loose.splice(i, 1); } continue; }
    const a = w.m.position.clone(), fast = !w.dead; w.v.y -= GRAV * dt; w.m.position.addScaledVector(w.v, dt); w.m.rotateX(-w.spin * dt);
    if (fast) { const d = w.v.clone().normalize(), def = WP[w.wp], h = segHit(a, w.m.position.clone().addScaledVector(d, def.len * .4), .03); if (h) { strike(h.r, h.k, h.at, d.clone().multiplyScalar(def.power * 1.25), { sharp: def.sharp, dmg: def.dmg * 1.5 }); w.dead = true; w.v.multiplyScalar(-.1); if (def.sharp && !h.r.lost.has(h.r.hb[h.k][1])) { const host = h.k === 0 ? h.r.head : h.k <= 3 ? h.r.torso : null; if (host) { w.m.quaternion.setFromUnitVectors(V(0, 0, -1), d); w.m.position.copy(h.at).addScaledVector(d, -def.len * .72); host.attach(w.m); w.stuck = true; w.t = 0; continue; } } } }
    const p = w.m.position, f = floorAt(p.x, p.z), q = p.clone(); if (p.y < f + .05 && f > -1) { p.y = f + .03; if (w.v.y < -2) snd(4000, .07, .2, 900); w.v.multiplyScalar(0); w.spin = 0; w.dead = true; w.m.rotation.set(0, w.m.rotation.y, Math.PI / 2); } else if (bounds(p, q, .05, .5)) { if (fast) SFX.clang(); w.dead = true; w.v.multiplyScalar(-.2); } if (w.t > 12 || p.y < -20) { w.m.removeFromParent(); loose.splice(i, 1); } }
}
function explode(p, rad, pow) { SFX.boom(); spark(p, '#ff9a3a'); flashL.intensity = 60; const m = add(scene, GEO.ball, new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .55, depthWrite: false }), [p.x, p.y, p.z], .3, [0, 0, 0], false); beams.push({ m, t: .16, grow: 9 }); for (const r of people) { const c = r.p[PL].distanceTo(p); if (c > rad + .8) continue; const k = clamp(1.25 - c / rad, .3, 1), dir = r.p[NECK].clone().sub(p).setY(.6).normalize().multiplyScalar(pow * k / r.tough); for (const v of r.v) v.add(dir).add(V(rand(-1, 1), rand(0, 2), rand(-1, 1))); strike(r, 1, r.p[PL].clone(), dir.multiplyScalar(.5), { dmg: 4 }); if (!r.dead) fall(r, r.ai === 'pin' ? 99 : 1.5); if (k > .85 && gore && Math.random() < .6) sever(r, pick([5, 7, 9, 11]), dir); } for (const k of props) { const d = k.p.distanceTo(p); if (d < rad) k.v.add(k.p.clone().sub(p).normalize().multiplyScalar(pow)); } }

// ---------- Rocks and balls ----------
function prop(kind, p, v = V()) { const rock = kind === 'rock', rad = rock ? .075 : .24, o = add(scene, rock ? GEO.rock : GEO.ball, rock ? mat('#77736a', .95) : mat('#2b3f8f', .25), [p.x, p.y, p.z], rad), k = { o, kind, rad, p: p.clone(), q: p.clone(), v: v.clone(), gain: rock ? .55 : 1.5, heavy: !rock, t: 20 }; props.push(k); if (props.length > 24) { const i = props.findIndex(q => !q.held); scene.remove(props[i].o); props.splice(i, 1); } return k; }
function stepProp(k) { if (k.held) return; k.q.copy(k.p); k.v.y -= GRAV * H; k.p.addScaledVector(k.v, H); ballHits(k.p, k.v, k.rad, k.heavy, k.heavy ? 1.2 : 2.5, k.gain, true); const b = k.p.clone(); if (bounds(k.p, k.q, k.rad, 0)) { n_.copy(k.p).sub(b); if (n_.lengthSq() > 1e-12) { n_.normalize(); const s = k.v.dot(n_); if (s < 0) { k.v.addScaledVector(n_, -s * (k.heavy ? 1.12 : 1.35)); if (s < -1.5) snd(1400, .07, Math.min(.5, -s * .05), 150); } k.v.multiplyScalar(k.heavy ? .9993 : .992); } } }
function clearWorld() { clearPeople(); for (const a of [bullets, loose, balls, beams]) for (const o of a.splice(0)) o.m.removeFromParent(); for (const k of props.splice(0)) scene.remove(k.o); for (const h of holders) { h.grab = h.prop = null; h.charge = -1; } for (const f of fruit.splice(0)) scene.remove(f.o); wipe(); dots.visible = false; }

// ==================== The player ====================
const G = { on: false, game: null, hp: 100, kos: 0, score: 0, slow: 1, t: 0 };
const holders = [];
const hold = vr => { const h = { vr, wp: null, wm: null, ammo: 0, cool: 0, reload: 0, charge: -1, at: V(), grab: null, prop: null, v: V(), trail: [], seg: null, swing: 9 }; holders.push(h); return h; };
function buzz(h, s, ms) { try { h.src?.gamepad?.hapticActuators?.[0]?.pulse(s, ms); } catch { } }
function setWeapon(h, n) { h.wm?.removeFromParent(); h.wp = n; h.wm = null; h.seg = null; h.reload = 0; h.charge = -1; if (!n) return; const w = WP[n]; h.ammo = w.mag || 0; if (w.type !== 'fist' && w.type !== 'cannon') { h.wm = wpMesh(n); if (h.vr) (w.type === 'blade' || w.type === 'throw' ? h.mount : h.ctl).add(h.wm); else view.add(h.wm); } label(); }
function cycle(h, d = 1) { const l = G.game.load; if (!l || l.length < 2 || h.grab || h.prop) return; setWeapon(h, l[(l.indexOf(h.wp) + d + l.length) % l.length]); SFX.click(); buzz(h, .3, 30); }
function label() { const w = WP[hand.wp]; $('gun').textContent = !w ? '' : w.mag ? `${w.name}  ${hand.reload > 0 ? 'reloading' : hand.ammo + ' / ' + w.mag}` : w.name; }
// Where a holder is aiming from and to
function aimOf(h) { if (h.vr) { h.ctl.updateWorldMatrix(true, false); return { o: h.ctl.getWorldPosition(V()), d: V(0, 0, -1).transformDirection(h.ctl.matrixWorld) }; } camera.updateWorldMatrix(true, false); return { o: camera.getWorldPosition(V()), d: camera.getWorldDirection(V()) }; }
function use(h) {
  const w = WP[h.wp]; if (!w || !G.on || h.cool > 0 || h.reload > 0) return; const { o, d } = aimOf(h); G.acted = .25;
  if (w.type === 'gun') {
    if (h.ammo <= 0) { h.reload = .9; SFX.click(); label(); return; } h.ammo--; h.cool = w.rate; const from = h.vr ? muzzle(h.wm, w) : o.clone().addScaledVector(d, .25);
    for (let i = 0; i < w.pellets; i++) bullet(from, d.clone().add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(w.spread)), G.game.slowBullets ? 26 : 70, { power: w.power, dmg: w.dmg, sharp: w.sharp });
    SFX.shot(w.big); spark(h.vr ? from : muzzle(h.wm, w)); h.kick = w.big ? 1 : .5; buzz(h, w.big ? 1 : .6, w.big ? 90 : 40); if (!h.vr) look.pitch = Math.min(1.4, look.pitch + (w.big ? .035 : w.auto ? .006 : .012)); if (!h.ammo) h.reload = w.big ? 1.3 : 1; label();
  } else if (w.type === 'spell') {
    h.cool = w.rate; buzz(h, .8, 90); const from = h.vr ? h.wm.getWorldPosition(V()) : o.clone().addScaledVector(d, .4);
    if (h.wp === 'fire') { const m = add(scene, GEO.ball, glow('#ffa23a'), [from.x, from.y, from.z], .1, [0, 0, 0], false); balls.push({ m, p: from, v: d.clone().multiplyScalar(15), t: 2.5 }); SFX.fire(); }
    else if (h.wp === 'zap') { SFX.zap(); const hit = people.filter(r => !r.dead && r.p[NECK].distanceTo(o) < 9 && r.p[NECK].clone().sub(o).normalize().dot(d) > .9).sort((a, b) => a.p[NECK].distanceTo(o) - b.p[NECK].distanceTo(o)).slice(0, 3); let a = from; const bolt = b => { let p = a; for (let i = 1; i <= 6; i++) { const q = a.clone().lerp(b, i / 6).add(i < 6 ? V(rand(-.15, .15), rand(-.15, .15), rand(-.15, .15)) : V()); beam(p, q, .13, '#bfe0ff', .016); p = q; } a = b.clone(); }; if (!hit.length) bolt(o.clone().addScaledVector(d, 6)); for (const r of hit) { bolt(r.p[NECK]); for (const v of r.v) v.add(V(rand(-3, 3), rand(0, 3), rand(-3, 3))); strike(r, 1, r.p[NECK].clone(), d.clone().multiplyScalar(4), { dmg: 3.5 }); if (!r.dead) fall(r, 1.6); } flashL.position.copy(from); flashL.color.set('#9fc8ff'); flashL.intensity = 30; }
    else { SFX.force(); const m = add(scene, GEO.ball, new THREE.MeshBasicMaterial({ color: '#e6ccff', transparent: true, opacity: .3, depthWrite: false }), from.toArray(), .25, [0, 0, 0], false); beams.push({ m, t: .18, grow: 8 }); for (const r of people) { const to = r.p[NECK].clone().sub(o), L = to.length(); if (L > 5 || to.normalize().dot(d) < .72) continue; const f = d.clone().setY(d.y + .3).normalize().multiplyScalar(11 * (1 - L / 8)); for (const v of r.v) v.add(f); if (!r.dead) { r.hp -= 8; if (r.hp <= 0 && !G.game.immortal) kill(r); else fall(r, r.ai === 'pin' ? 99 : 1.5); } } for (const k of props) if (k.p.distanceTo(o) < 4) k.v.addScaledVector(d, 10); }
  } else if (w.type === 'throw' || w.type === 'cannon') { h.charge = 0; if (h.vr && w.type === 'throw') buzz(h, .3, 30); }
  else if (!h.vr) { h.cool = w.rate; h.swing = 0; h.done = false; h.side = !h.side; SFX.swing(); }
  else if (w.type === 'blade') h.charge = 0;    // hold the trigger, let go to throw the blade
}
function unuse(h) {
  const w = WP[h.wp]; if (!w || h.charge < 0) return; const c = h.charge; h.charge = -1; if (!G.on) return; const { o, d } = aimOf(h);
  if (w.type === 'throw') { h.cool = w.rate; const at = h.vr ? h.wm.getWorldPosition(V()) : o.clone().addScaledVector(d, .5).add(V(0, -.12, 0)), heavy = h.wp === 'ball', sp = heavy ? 9 + 8 * Math.min(1, c) : 14 + 6 * Math.min(1, c), v = h.vr ? h.v.clone().multiplyScalar(heavy ? 1.8 : 1.5) : d.clone().setY(d.y + .06).multiplyScalar(sp), k = prop(h.wp, at, v); if (h.vr) h.wm.visible = false; SFX.swing(); G.game.onThrow?.(k); }
  else if (w.type === 'cannon') { h.cool = w.rate; G.game.launch(c); } else if (w.type === 'blade' && h.v.length() > 1.5) throwBlade(h, h.v.clone().multiplyScalar(1.5));
}
function throwBlade(h, v) { const w = WP[h.wp]; if (w?.type !== 'blade' || !h.wm || !h.wm.visible || !G.on) return; const m = wpMesh(h.wp); h.wm.updateWorldMatrix(true, false); h.wm.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.scale.setScalar(1); if (!h.vr) { const { o, d } = aimOf(h); m.position.copy(o).addScaledVector(d, .4); m.quaternion.setFromUnitVectors(V(0, 0, -1), d); } scene.add(m); loose.push({ m, v, spin: w.len > .5 ? 14 : 0, wp: h.wp, t: 0 }); h.wm.visible = false; h.cool = .8; SFX.swing(); }
function tickHolder(h, dt) { h.cool -= dt; h.swing += dt; h.kick = Math.max(0, (h.kick || 0) - dt * 6); if (h.charge >= 0) h.charge += dt; if (h.reload > 0) { h.reload -= dt; if (h.reload <= 0) { h.ammo = WP[h.wp].mag; SFX.click(); label(); } } if (h.wm && !h.wm.visible && h.cool <= 0) h.wm.visible = true; if (h.down && WP[h.wp]?.auto) use(h); if (h.wm?.userData.orb) h.wm.userData.orb.scale.setScalar(.065 + Math.sin(performance.now() / 90) * .008 - Math.max(0, h.cool) * .03); }

function tryGrab(h, at, reach) { let best = reach, f = null; for (const r of people) for (let i = 0; i < r.p.length; i++) { const d = r.p[i].distanceTo(at) - r.rad[i]; if (d < best) { best = d; f = { r, i }; } } for (const k of props) { const d = k.p.distanceTo(at) - k.rad; if (!k.held && d < best) { best = d; f = k; } } if (!f) return false; h.at.copy(at); if (f.r) seize(h, f.r, f.i); else { h.prop = f; f.held = true; } return true; }
function seize(h, r, i) { h.grab = { r, i, im: r.im[i] }; r.held++; r.im[i] = 1e-4; }
function letGo(h, v) { if (h.grab) { const { r, i, im } = h.grab; r.held--; r.im[i] = Math.max(im, 1 / MASS[i] || 0) || im; if (v.length() > 1.5) { for (let j = 0; j < r.v.length; j++) if (r.lost.has(j) === r.lost.has(i)) r.v[j].lerp(v, .75); if (!r.dead) fall(r, 1.6); } h.grab = null; } if (h.prop) { h.prop.held = false; h.prop.v.copy(v); h.prop = null; } }
const facing = r => V(r.p[NECK].x - me.x, 0, r.p[NECK].z - me.z).normalize();
// Did the player block this swing? In VR a blade or glove has to be in its way. On a flat screen, time a swing or hold block.
function parried(r) {
  if (renderer.xr.isPresenting) { const tip = r.wm ? r.p[HR].clone().addScaledVector(r.wd, WP[r.wp].len || .3) : r.p[r.left ? HL : HR].clone(); for (const h of hands) { if (!h.src) continue; if (h.seg && (segSeg(h.seg[0], h.seg[1], r.p[HR], tip) < .15 || segSeg(h.seg[0], h.seg[1], r.p[HR], me) < .1)) { buzz(h, 1, 90); return true; } if (r.ai === 'box' && segSeg(h.at, h.at, r.p[r.left ? HL : HR], me) < .13) { buzz(h, 1, 90); return true; } } return false; }
  return (WP[hand.wp]?.type === 'blade' && r.wm && hand.swing < .22) || (block() && facing(r).dot(camera.getWorldDirection(t_)) > .5);
}
const block = () => G.game?.block && (keys.has('KeyE') || touchBlock) && hand.swing > .25;
let flash = 0; const pv = V();
function hurtMe(n, r) { if (!G.on) return; if (G.game.shove && r) { const d = facing(r); pv.addScaledVector(d, -3.2); SFX.hit(6); for (const h of hands) buzz(h, .7, 80); flash = .4; return; } G.hp -= n * (G.game.hurt || 1); flash = .8; SFX.hit(7); for (const h of hands) buzz(h, .7, 80); if (G.hp <= 0) { G.hp = 0; G.game.lose ? G.game.lose() : end('You went down', G.game.result?.() || `${G.kos} taken out.`); } hud(); }

// ---------- VR hands ----------
const hands = [0, 1].map(i => {
  const h = hold(true), grip = renderer.xr.getControllerGrip(i), ctl = renderer.xr.getController(i), m = new THREE.Group(); Object.assign(h, { i, src: null, ctl, mount: m, tip: V(), base: V(), downs: new Set() }); m.visible = false; rig.add(grip, ctl);
  h.glove = add(m, GEO.ball, mat('#e6b48d', .65), [0, 0, 0], [.038, .043, .052]); add(m, GEO.tube, mat('#4a2a24'), [0, 0, .08], [.036, .09, .036], FWD); h.ray = add(ctl, GEO.box, glow('#fff'), [0, 0, -1.5], [.003, .003, 3], [0, 0, 0], false); h.ray.visible = false;
  ctl.addEventListener('connected', e => { h.src = e.data; (e.data.gripSpace ? grip : ctl).add(m); m.visible = true; if (e.data.handedness === 'left') { m.add(wrist); wrist.position.set(-.05, .05, .09); wrist.rotation.set(-1.1, 0, 0); } if (G.on) arm(); });
  ctl.addEventListener('disconnected', () => { letGo(h, V()); h.src = null; h.seg = null; m.visible = false; });
  ctl.addEventListener('selectstart', () => { audio(); if (!G.on) return pickCard(h); h.down = true; use(h); }); ctl.addEventListener('selectend', () => { h.down = false; unuse(h); });
  ctl.addEventListener('squeezestart', () => { audio(); if (!G.on) return pickCard(h); const at = m.getWorldPosition(V()); if (tryGrab(h, at, .17)) buzz(h, .5, 40); else if (G.game.tele) { const { o, d } = aimOf(h); let best = .97, f = null; for (const r of people) { const t = r.p[NECK].clone().sub(o), L = t.length(), c = t.normalize().dot(d); if (L < 6 && c > best) { best = c; f = r; } } if (f) { h.tele = o.distanceTo(f.p[NECK]); seize(h, f, NECK); h.at.copy(f.p[NECK]); SFX.force(); buzz(h, .6, 100); } } });
  ctl.addEventListener('squeezeend', () => { if (h.grab || h.prop) { letGo(h, h.v.clone().multiplyScalar(h.tele ? 3.2 : 1.35)); h.cool = Math.max(h.cool, .25); } h.tele = 0; });
  return h;
});
const inHand = s => hands.find(h => h.src?.handedness === s);
function arm() { const g = G.game; for (const h of hands) setWeapon(h, h.src?.handedness === 'left' ? g.left || g.load[0] : g.load[0]); setWeapon(hand, g.load[0]); }
let turned = false, menuHeld = false; const btn = {};
function vrInput(dt) {
  let slow = false, moving = 0;
  for (const h of hands) { if (!h.src) continue; const gp = h.src.gamepad, ax = gp?.axes || [], sx = ax[2] || 0, sy = ax[3] || 0; if (gp?.buttons?.[4]?.pressed) slow = true; const nx = !!gp?.buttons?.[5]?.pressed; if (nx && !btn[h.i] && G.on) cycle(h); btn[h.i] = nx;
    if (h.src.handedness === 'left') { if (G.on && !G.game.still && Math.hypot(sx, sy) > .15) { moving = 1; camera.getWorldDirection(t_); move(Math.atan2(-t_.x, -t_.z), sx, sy, 2.3 * dt); } const mb = !!gp?.buttons?.[3]?.pressed; if (mb && !menuHeld && G.on) end('Stopped', 'Pick another game.'); menuHeld = mb; }
    else { if (Math.abs(sx) > .6 && !turned) { turned = true; const a = -Math.sign(sx) * Math.PI / 6, c = camera.getWorldPosition(V()), o = rig.position.clone().sub(c).applyAxisAngle(UP, a); rig.position.x = c.x + o.x; rig.position.z = c.z + o.z; rig.rotation.y += a; for (const q of hands) { q.trail.length = 0; q.fresh = true; } } if (Math.abs(sx) < .3) turned = false; } }
  push(dt); rig.updateMatrixWorld(true); const now = performance.now(); let busy = moving;
  for (const h of hands) { if (!h.src) continue; tickHolder(h, dt); const at = h.mount.getWorldPosition(V()); h.trail.push({ t: now, p: at.clone() }); while (h.trail.length > 2 && now - h.trail[0].t > 70) h.trail.shift(); const a = h.trail[0], b = h.trail.at(-1); if (b.t > a.t) h.v.copy(b.p).sub(a.p).multiplyScalar(1000 / (b.t - a.t)).clampLength(0, 14); busy = Math.max(busy, h.v.length() * .55);
    if (h.tele && h.grab) { const { o, d } = aimOf(h); h.at.lerp(o.addScaledVector(d, Math.max(1, h.tele)), Math.min(1, dt * 10)); } else h.at.copy(at); h.glove.material = mat(G.on && G.game.glove || '#e6b48d', .6); h.glove.scale.set(...(G.on && G.game.glove ? [.07, .075, .085] : [.038, .043, .052])); h.ray.visible = !G.on;
    const w = WP[h.wp]; h.seg = null; if (!G.on || h.grab || h.prop) continue;
    if (w?.type === 'blade' && h.wm?.visible) { h.wm.updateWorldMatrix(true, false); const base = h.wm.localToWorld(V(0, 0, -.12)), tip = h.wm.localToWorld(V(0, 0, -w.len)); if (h.fresh !== false) { h.base.copy(base); h.tip.copy(tip); h.fresh = false; } const tv = tip.clone().sub(h.tip).divideScalar(Math.max(dt, .004)).clampLength(0, 18); h.seg = [base, tip];
      if (h.cool <= 0 && tv.length() > 2) for (let s = 1; s <= 4; s++) { const b0 = h.base.clone().lerp(base, s / 4), t0 = h.tip.clone().lerp(tip, s / 4), q = segHit(b0, t0, .025); if (q) { const f = clamp(tv.length() * .75, 0, 12) * w.power / 7; strike(q.r, q.k, q.at, tv.clone().normalize().multiplyScalar(f), { sharp: w.sharp, dmg: w.dmg }); h.cool = .16; buzz(h, 1, 70); break; } }
      h.sv = tv.length(); h.base.copy(base); h.tip.copy(tip); }
    else { h.fresh = true; if (h.cool <= 0 && h.v.length() > 1.6 && ballHits(h.at, h.v, G.game.glove ? .09 : .07, false, 1.4, 1.5 * (w?.dmg || 1), false)) { h.cool = .18; buzz(h, 1, 60); } } }
  const hv = me.distanceTo(t_.copy(camera.getWorldPosition(V()))) / Math.max(dt, .004); G.motion = Math.max(busy, hv * .8); G.slow = slow ? .28 : 1;
}
function push(dt) { if (pv.lengthSq() < .01) return; rig.position.addScaledVector(pv, dt); pv.multiplyScalar(Math.max(0, 1 - dt * 4)); }
function move(yaw, sx, sy, d) { const c = Math.cos(yaw), s = Math.sin(yaw), at = camera.getWorldPosition(V()), p = V(at.x + (sx * c + sy * s) * d, .9, at.z + (-sx * s + sy * c) * d), q = p.clone(); if (env.userData.zmin) p.z = Math.max(p.z, env.userData.zmin); bounds(p, q, .28, 0); rig.position.x += p.x - at.x; rig.position.z += p.z - at.z; }

// ---------- Flat screen ----------
const hand = hold(false), view = new THREE.Group(); camera.add(view);
const look = { yaw: 0, pitch: 0 }, keys = new Set(), stick = { id: null, x: 0, y: 0 }, drag = { id: null }; let paused = false, slowTouch = false, touchBlock = false, freeMouse = false, spin = 0;
const fists = [-1, 1].map(s => { const f = new THREE.Group(), b = add(f, GEO.ball, mat('#e6b48d', .65), [0, 0, 0], [.05, .055, .065]); add(f, GEO.tube, mat('#3a2a2c'), [0, -.02, .2], [.043, .36, .043], FWD); camera.add(f); return { f, s, b }; });
const flat = () => G.on && !paused && !renderer.xr.isPresenting;
function aimed(reach, slack, sharp) { const { o, d } = aimOf(hand); let best = null; for (const r of people) for (let k = 0; k < r.hb.length; k++) { const [a, b, rad] = r.hb[k]; for (const u of a === b ? [0] : [0, .25, .5, .75, 1]) { const p = r.p[a].clone().lerp(r.p[b], u), t = clamp(t_.copy(p).sub(o).dot(d), 0, reach), off = o.clone().addScaledVector(d, t).distanceTo(p); if (t < reach && off < rad + slack && (!best || t + off * 2 - (sharp && r.lh[k] ? .22 : 0) < best.s)) best = { r, k, p, s: t + off * 2 - (sharp && r.lh[k] ? .22 : 0), a, b }; } } return best; }
function grabOrThrow() { if (!flat() || G.game.block) return; if (hand.grab || hand.prop) return toss(); const a = aimed(G.game.tele ? 6 : 2.3, .2); if (a) { hand.tele = G.game.tele ? 1 : 0; hand.at.copy(a.r.p[a.b]); seize(hand, a.r, a.b); SFX.force(); return; } const { o, d } = aimOf(hand); for (let t = .3; t < 2.6; t += .15) if (tryGrab(hand, o.clone().addScaledVector(d, t), .2)) return; }
function toss() { const { d } = aimOf(hand); d.y += .18; letGo(hand, d.normalize().multiplyScalar(hand.prop ? 14 : 11)); SFX.swing(); }
function press() { audio(); if (!flat()) return; if (hand.grab || hand.prop) return toss(); hand.down = true; use(hand); }
function release() { hand.down = false; unuse(hand); }
canvas.addEventListener('pointerdown', e => { audio(); if (!flat()) return;
  if (e.pointerType === 'mouse') { if (e.button === 2) return grabOrThrow(); if (!document.pointerLockElement && !freeMouse) lock(); press(); return; }
  if (e.clientX < innerWidth * .45 && stick.id === null) { Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstElementChild.style.transform = ''; } else if (drag.id === null) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY }); });
function lock() { freeMouse = true; try { canvas.requestPointerLock()?.then?.(() => freeMouse = false).catch(() => { }); } catch { } }
const turn = (x, y, k) => { look.yaw -= x * k; look.pitch = clamp(look.pitch - y * k, -1.4, 1.4); spin += Math.hypot(x, y) * k; };
addEventListener('pointermove', e => { if (!flat()) return; if (e.pointerType === 'mouse') { if (document.pointerLockElement || freeMouse) turn(e.movementX, e.movementY, .0024); } else if (e.pointerId === stick.id) { const x = (e.clientX - stick.ox) / 45, y = (e.clientY - stick.oy) / 45, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; $('stick').firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; } else if (e.pointerId === drag.id) { turn(e.clientX - drag.x, e.clientY - drag.y, .006); drag.x = e.clientX; drag.y = e.clientY; } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerType === 'mouse') release(); if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } if (e.pointerId === drag.id) drag.id = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (flat() && Math.abs(e.deltaY) > 2) cycle(hand, Math.sign(e.deltaY)); }, { passive: true });
addEventListener('keydown', e => { if (!flat()) return; if (/Space|Arrow/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') return pause(); keys.add(e.code); if (e.code === 'KeyE') grabOrThrow(); if (e.code === 'Space') press(); if (e.code === 'KeyF') { const { d } = aimOf(hand); throwBlade(hand, d.setY(d.y + .05).multiplyScalar(17)); } const n = /^Digit([1-9])$/.exec(e.code); if (n && G.game.load[n[1] - 1]) { setWeapon(hand, G.game.load[n[1] - 1]); SFX.click(); } });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') release(); }); addEventListener('blur', () => { keys.clear(); release(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && flat() && !freeMouse) pause(); });
const tb = (id, f, g) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); audio(); f(); }); if (g) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(ev, g); };
tb('tUse', press, release); tb('tGrab', () => { touchBlock = true; grabOrThrow(); }, () => touchBlock = false); tb('tNext', () => cycle(hand)); tb('tSlow', () => { slowTouch = !slowTouch; $('tSlow').textContent = slowTouch ? 'Normal' : 'Slow'; });
function flatInput(dt) {
  const k = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0; let sx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x, sy = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.y; const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
  if (flat() && !G.game.still) move(look.yaw, sx, sy, 3.3 * dt); push(dt); G.slow = flat() && (slowTouch || k('ShiftLeft', 'ShiftRight')) ? .28 : 1; G.motion = Math.min(1, l) * 1.1 + Math.min(1, spin / Math.max(dt, .004) * .25);
  const ht = keys.has('KeyC') ? 1.05 : 1.65; camera.position.set(0, camera.position.y + (ht - camera.position.y) * Math.min(1, dt * 10), 0); camera.rotation.set(look.pitch, look.yaw, 0); camera.updateWorldMatrix(true, false); tickHolder(hand, dt);
  const w = WP[hand.wp], t = hand.swing, e = t < .1 ? t / .1 : Math.max(0, 1 - (t - .1) / .24), sd = hand.side ? 1 : -1, busy = hand.grab || hand.prop, bl = block() ? 1 : 0, fist = w?.type === 'fist';
  for (const f of fists) { const mine = fist && f.s === sd, p = mine ? e : 0, g = busy ? .5 : 0; f.f.visible = !!(G.on && (fist || (f.s < 0 && busy))); if (!f.f.visible) continue; f.b.material = mat(G.game.glove || '#e6b48d', .6); f.b.scale.set(...(G.game.glove ? [.085, .09, .1] : [.05, .055, .065])); f.f.position.set(f.s * (.2 - .15 * p - g * .1 - bl * .08), -.2 + .13 * p + g * .12 + bl * .13, -.42 - .42 * p - g * .3); f.f.rotation.set(.25 - .2 * p + bl * .7, f.s * .25 * (1 - p), 0); }
  if (hand.wm) { const blade = w.type === 'blade', r = hand.reload > 0 ? 1 : 0, ch = Math.max(0, Math.min(.8, hand.charge)); view.visible = G.on; if (blade) { view.position.set(.26 - .3 * e * sd, -.28 + .12 * e, -.45 - .2 * e); view.rotation.set(.85 - 1.05 * e, sd * (.15 + 1.1 * (t < .1 ? 1 - t / .05 : -e)) * (t < .34 ? 1 : .2), -.35 * sd * e); } else { view.position.set(.17, -.16 - r * .12, -.38 + (hand.kick || 0) * .07 + ch * .12); view.rotation.set((hand.kick || 0) * .22 - r * .7, 0, 0); } }
  if (!hand.done && t > .07 && t < .4 && (fist || w?.type === 'blade')) { hand.done = true; const a = aimed(fist ? 1.8 : 1.15 + w.len, fist ? .12 : .2, w.sharp && !hand.side); if (a) { const { d } = aimOf(hand), r = V(Math.cos(look.yaw), 0, -Math.sin(look.yaw)); d.addScaledVector(r, fist ? -sd * .25 : sd * -.9); d.y += fist ? .12 : -.1; strike(a.r, a.k, a.p, d.normalize().multiplyScalar(w.power * rand(.9, 1.2)), { sharp: w.sharp, dmg: w.dmg }); } }
  const { o, d } = aimOf(hand), to = o.addScaledVector(d, hand.prop ? .7 : hand.tele ? 2 : 1.05); to.y = Math.max(.25, to.y - .12); if (busy) hand.at.lerp(to, Math.min(1, dt * 12)); else hand.at.copy(to);
}

// ==================== Fruit, for Slice rush ====================
const fruit = [], FR_ = [['#3f8f3a', '#f2485a', .15], ['#ff9a2a', '#ffd98a', .09], ['#d92b2b', '#fff2d8', .085], ['#8a4fd0', '#e8d0ff', .1], ['#e8d23a', '#fffbd0', .11]];
const halfG = new Map(), halfGeo = ([a, b]) => { if (!halfG.has(a)) halfG.set(a, bake([[new THREE.SphereGeometry(1, 16, 12, 0, Math.PI), a], [new THREE.CircleGeometry(.97, 20), b, [0, 0, .001], 1, [0, Math.PI, 0]], [new THREE.CircleGeometry(.97, 20), b]])); return halfG.get(a); };
function throwFruit(bomb) { const k = bomb ? ['#1b1b22', '#ff4a2a', .12] : pick(FR_), at = V(rand(-2.6, 2.6), rand(.2, .8), -5.8), to = V(rig.position.x + rand(-.65, .65), rand(1, 1.75), rig.position.z - rand(.6, .8)), T = rand(1.35, 1.7), v = to.sub(at).divideScalar(T); v.y += GRAV * T / 2; const o = new THREE.Group(); add(o, GEO.ball, mat(k[0], .4), [0, 0, 0], k[2]); if (bomb) { add(o, GEO.tube, mat('#c9a24a'), [0, k[2], 0], [.015, .06, .015]); add(o, GEO.lo, glow('#ffd23f'), [0, k[2] + .05, 0], .025); } o.position.copy(at); scene.add(o); fruit.push({ o, v, k, bomb, t: 0 }); snd(900, .1, .12, 300, 'bandpass', 2); }
function cut(f, dir) { f.cut = true; scene.remove(f.o); fruit.splice(fruit.indexOf(f), 1); if (f.bomb) { explode(f.o.position, 1, 2); G.combo = 0; hurtMe(25); return; } G.combo++; const pts = 10 * Math.min(5, 1 + (G.combo / 5 | 0)); G.score += pts; SFX.slice(); SFX.good(); for (const s of [0, 1]) { const o = add(scene, halfGeo(f.k), paint, f.o.position.toArray(), f.k[2], [rand(-.6, .6), s * Math.PI + rand(-.3, .3), 0]); fruit.push({ o, v: f.v.clone().multiplyScalar(.3).addScaledVector(dir, .5).add(V(s ? -1.4 : 1.4, 1.5, 0)), k: f.k, t: 0, half: true }); } for (let i = 0; i < 10; i++) { const p = add(scene, GEO.lo, glow(f.k[1]), f.o.position.toArray(), rand(.01, .025), [0, 0, 0], false); fruit.push({ o: p, v: V(rand(-2, 2), rand(0, 3), rand(-2, 2)), t: 1.2, half: true, k: f.k }); } hud(); }
const lastAim = V(0, 0, -1);

// ==================== HUD, menus ====================
const board = text(4.2, 1.75, 768, 320), wrist = new THREE.Mesh(new THREE.PlaneGeometry(.15, .0625), board.material); scene.add(board);
const cards = new THREE.Group(); cards.visible = false; rig.add(cards);
function hud() {
  const [a, b] = G.on ? G.game.info() : [G.last?.[0] || 'Ragdoll arcade', G.last?.[1] || 'Point and pull a trigger'], { g, t } = board.userData, hp = clamp(G.hp / 100, 0, 1), bar = G.on && !G.game.noHp;
  g.fillStyle = '#1a1113'; g.fillRect(0, 0, 768, 320); g.textAlign = 'center'; g.fillStyle = G.game?.color || '#e23b2e'; g.font = `84px ${FB}`; g.fillText(a, 384, 125, 720); g.fillStyle = '#f6ead9'; g.font = `700 50px ${FS}`; g.fillText(b, 384, 205, 720); if (bar) { g.fillStyle = '#40282a'; g.fillRect(64, 245, 640, 36); g.fillStyle = '#e23b2e'; g.fillRect(64, 245, 640 * hp, 36); } t.needsUpdate = true;
  $('stat').textContent = `${a}. ${b}`; $('hp').firstElementChild.style.transform = `scaleX(${hp})`; $('health').style.visibility = bar ? 'visible' : 'hidden';
}
let msgT = 0; function say(s, t = 1.8) { $('msg').textContent = s; msgT = t; if (renderer.xr.isPresenting) { const { g, t: tx } = toast.userData; g.clearRect(0, 0, 1024, 160); g.textAlign = 'center'; g.font = `88px ${FB}`; g.lineWidth = 16; g.strokeStyle = '#1a1113'; g.strokeText(s, 512, 110, 1000); g.fillStyle = '#f6ead9'; g.fillText(s, 512, 110, 1000); tx.needsUpdate = true; toast.visible = true; } }
const toast = text(1.9, .3, 1024, 160); toast.material.transparent = true; toast.material.depthTest = false; toast.renderOrder = 9; toast.position.set(0, .28, -2); toast.visible = false; camera.add(toast);
const bestOf = id => { try { return +localStorage.getItem('arcade-best-' + id) || 0; } catch { return 0; } };
function end(title, line, score = G.score || G.kos) { if (!G.on) return; G.on = false; const id = G.game.id; for (const h of holders) { letGo(h, V()); h.charge = -1; h.down = false; } let rec = ''; if (score > bestOf(id)) { try { localStorage.setItem('arcade-best-' + id, score); } catch { } rec = ' New best!'; } G.last = [title, line + rec]; dots.visible = false; $('again').hidden = false; $('resume').hidden = true; menu(title, line + rec); G.slow = 1; if (renderer.xr.isPresenting) showCards(true); hud(); }
function menu(t, l) { $('title').textContent = t; $('blurb').textContent = l; list(); $('menu').hidden = false; $('menu').scrollTop = 0; for (const i of ['dot', 'gun', 'hud']) $(i).hidden = true; $('msg').textContent = ''; document.body.classList.remove('on'); keys.clear(); document.exitPointerLock?.(); }
function pause() { if (!flat()) return; paused = true; release(); $('resume').hidden = false; $('again').hidden = true; menu('Paused', G.game.name); }
function unpause() { paused = false; $('menu').hidden = true; for (const i of ['dot', 'gun', 'hud']) $(i).hidden = false; document.body.classList.add('on'); if (matchMedia('(pointer:fine)').matches && !renderer.xr.isPresenting) lock(); }
function list() { $('list').replaceChildren(...GAMES.map(g => { const b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('span'), k = bestOf(g.id); b.style.setProperty('--c', g.color); b.dataset.id = g.id; n.textContent = g.name; d.textContent = g.line; b.append(n, d); if (k) { const s = document.createElement('small'); s.textContent = `Best ${k}`; b.append(s); } b.addEventListener('click', () => { audio(); begin(g.id); b.blur(); }); return b; })); }
function showCards(on) { cards.visible = on; if (!on) return; const c = camera.position; camera.getWorldDirection(t_); cards.position.set(c.x, 0, c.z); cards.rotation.y = Math.atan2(-t_.x, -t_.z) - rig.rotation.y; for (const k of cards.children) paintCard(k); }
function paintCard(k, hot) { const g = k.userData.g, d = k.userData.game, w = d.line.split(' '), lines = ['']; g.fillStyle = hot ? '#fff' : d.color; g.fillRect(0, 0, 512, 300); g.fillStyle = '#1a1113'; g.textAlign = 'left'; g.font = `46px ${FB}`; g.fillText(d.name, 28, 72, 456); g.font = `500 32px ${FS}`; for (const x of w) { if (g.measureText(lines.at(-1) + x).width > 440) lines.push(''); lines[lines.length - 1] += x + ' '; } lines.slice(0, 4).forEach((l, i) => g.fillText(l, 28, 128 + i * 40)); const b = bestOf(d.id); if (b) { g.font = `700 32px ${FS}`; g.fillText('Best ' + b, 28, 282); } k.userData.t.needsUpdate = true; }
const caster = new THREE.Raycaster();
function pointCard(h) { const { o, d } = aimOf(h); caster.set(o, d); cards.updateWorldMatrix(true, true); return caster.intersectObjects(cards.children)[0]?.object; }
function pickCard(h) { if (!cards.visible) return; const c = pointCard(h); if (c) begin(c.userData.game.id); }
let hotCard = null; function hover() { const c = hands.filter(h => h.src).map(pointCard).find(Boolean) || null; if (c !== hotCard) { if (hotCard) paintCard(hotCard); if (c) { paintCard(c, true); SFX.click(); } hotCard = c; } }

// Aiming dots for the cannon
const dots = new THREE.InstancedMesh(GEO.lo, new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false }), 30); dots.visible = false; dots.frustumCulled = false; scene.add(dots);

// ==================== The games ====================
const ring = (r, n) => { const a = n ?? rand(0, 6.28); return [Math.cos(a) * r, Math.sin(a) * r]; };
// Waves of enemies, shared by most of the fighting games
function waves(dt, size, spawn) {
  for (const r of [...people]) if (r.dead && !r.held && (r.age > 9 || r.p[PL].y < -15 || people.length > 11 && r.age > 2)) dropPerson(r);
  const alive = people.filter(r => !r.dead).length; if (!G.queue && !alive) { if (!G.gap) { G.gap = G.wave ? 2.2 : .6; if (G.wave) { G.hp = Math.min(100, G.hp + 30); SFX.good(); } } G.gap -= dt; if (G.gap <= 0) { G.gap = 0; G.wave++; G.queue = size(G.wave); G.next = 0; say('Wave ' + G.wave); hud(); } return; }
  G.next -= dt; if (G.queue && G.next <= 0 && alive < 6) { spawn(G.wave); G.queue--; G.next = rand(.7, 2); }
}
const waveInfo = () => [`Wave ${Math.max(1, G.wave)}`, `${G.kos} down`];
const far = (min = 4) => { for (let i = 0; i < 20; i++) { const x = rand(-HX + .8, HX - .8), z = rand(-HZ + .8, HZ - .8); if (Math.hypot(x - feetMe.x, z - feetMe.z) > min && !solids.some(([a, , b, c, d]) => Math.abs(x - a) < c + .4 && Math.abs(z - b) < d + .4)) return [x, z]; } return [0, -HZ + 1]; };
const GAMES = [
  { id: 'blade', name: 'Blade and spell', color: '#d9913a', line: 'Swords, axes and magic against armed fighters. Parry, throw blades, lift people with your mind.', theme: 'castle', load: ['sword', 'dagger', 'axe', 'fire', 'zap', 'force'], left: 'fire', at: [0, 5.5], tele: true, combat: true, hurt: .8, info: waveInfo,
    start() { G.wave = 0; G.queue = 0; }, tick(dt) { waves(dt, w => 1 + w, w => person(rand(-3, 3), -7.6, { ai: 'melee', wp: pick(w > 1 ? ['sword', 'axe', 'dagger'] : ['sword', 'dagger']), helm: Math.random() < .25 + w * .05, hp: 42 + w * 4, speed: Math.min(2.3, rand(1.1, 1.5) + w * .07), dmg: 9 + w, top: pick(['#4a3a30', '#5a2a24', '#3a4438', '#6a5a44']) })); } },
  { id: 'guns', name: 'Shootout', color: '#8fb0c4', line: 'Pistol, shotgun and rifle. Use the crates: the red laser means someone is about to fire.', theme: 'warehouse', load: ['pistol', 'shotgun', 'rifle', 'dagger'], at: [0, 7], combat: true, info: waveInfo,
    start() { G.wave = 0; G.queue = 0; }, tick(dt) { waves(dt, w => 1 + w, w => { const [x, z] = [rand(-7.5, 7.5), rand(-8.3, -6)]; person(x, z, { ai: 'gun', wp: pick(w > 1 ? ['pistol', 'rifle', 'shotgun'] : ['pistol']), hp: 34 + w * 3, speed: rand(1.3, 1.9), top: pick(['#3a3f46', '#2f3a30', '#54483a']) }); }); } },
  { id: 'zombies', name: 'Graveyard shift', color: '#8fae5a', line: 'Zombies from every side. Only a destroyed head stops them for good.', theme: 'graveyard', load: ['shotgun', 'pistol', 'katana', 'axe'], left: 'katana', at: [0, 0], combat: true, info: waveInfo,
    start() { G.wave = 0; G.queue = 0; }, tick(dt) { waves(dt, w => 3 + w * 2, w => { const [x, z] = ring(10.5); person(x, z, { ai: 'zombie', skin: pick(['#8a9a6a', '#7f8f78', '#9aa083']), top: pick(['#4a4438', '#3a4a48', '#5a3a34']), hp: 34 + w * 2, speed: Math.min(2, rand(.6, 1.1) + w * .07), tough: 1.5, dmg: 9, yaw: Math.atan2(-x, -z) }); }); } },
  { id: 'freeze', name: 'Stop motion', color: '#e8ebf0', line: 'Time only moves when you do. Dodge the bullets, then shoot, slice or throw.', theme: 'white', load: ['pistol', 'katana', 'rock'], at: [0, 6], combat: true, slowBullets: true, bulletSpeed: 9, hurt: 3.1, info: waveInfo,
    start() { G.wave = 0; G.queue = 0; }, scale(dt) { G.acted = Math.max(0, (G.acted || 0) - dt); return clamp(Math.max(G.motion || 0, G.acted ? .8 : 0), .03, 1); },
    tick(dt) { waves(dt, w => 1 + w, w => person(rand(-6.5, 6.5), -7, { ai: Math.random() < .7 ? 'gun' : 'melee', wp: pick(['pistol', 'pistol', 'rifle']), skin: '#d8281c', top: '#c9231a', legs: '#b01c14', plain: true, hp: 14, speed: rand(1.2, 1.8) })); } },
  { id: 'sumo', name: 'Cloud sumo', color: '#e07a4a', line: 'Shove everyone off the ring before they shove you. Hammer, fists or force push.', theme: 'sumo', load: ['fists', 'hammer', 'force'], left: 'force', at: [0, 2.6], shove: true, noHp: true, clean: true, immortal: true, info: () => [`Round ${Math.max(1, G.wave)}`, `${G.kos} thrown off`],
    start() { G.wave = 0; G.queue = 0; }, tick(dt) { waves(dt, w => Math.min(6, 1 + (w / 2 | 0) + (w > 1)), w => { const [x, z] = ring(2.4, rand(3.6, 5.8)); person(x, z, { ai: 'melee', size: rand(1.02, 1.12), skin: pick(SKINS), top: pick(['#e0b48a', '#c98d61']), legs: pick(['#2a3a7a', '#7a1f1f', '#1f5a3a']), speed: rand(1.2, 1.6) + w * .06, tough: 1 + w * .06, hp: 9999 }); }); if (Math.hypot(feetMe.x, feetMe.z) > 4.3) { end('You fell off', `${G.kos} thrown off in ${G.wave} rounds.`); rig.position.set(0, 0, 2.6); } } },
  { id: 'box', name: 'Title fight', color: '#6f8fe0', line: 'Five boxers, each tougher than the last. Block with your gloves, or hold Grab or E.', theme: 'ring', load: ['gloves'], at: [0, 2.2], glove: '#2450b8', block: true, clean: true, info: () => [`Fight ${G.wave} of 5`, G.foe ? `${G.foe.name}: ${Math.max(0, Math.ceil(G.foe.r.hp / G.foe.r.maxHp * 100))}%` : 'Get ready'],
    start() { G.wave = 0; G.foe = null; G.gap = .8; }, tick(dt) { G.gap -= dt; if (!G.foe && G.gap <= 0) { clearPeople(); if (G.wave >= 5) { G.score = 5; return end('Champion', 'You beat all five boxers.', 5); } const n = G.wave++; const name = ['Glass Gary', 'Brick', 'The Mailman', 'Old Thunder', 'The Champ'][n]; G.foe = { name, r: person(0, -2, { ai: 'box', size: 1 + n * .04, hp: 110 + n * 45, speed: 1.3 + n * .15, tough: 1.5 + n * .3, dmg: 7 + n * 2, top: pick(SKINS), legs: ['#c8a02a', '#3a7a4a', '#7a3aa0', '#b0581e', '#1c1c22'][n] }) }; Object.assign(G.foe.r, { rate: 1.1 + n * .16, rest_: 1 - n * .13 }); G.hp = Math.min(100, G.hp + 50); say(name); hud(); } G.tk = (G.tk || 0) + dt; if (G.tk > .25) { G.tk = 0; hud(); } },
    onKill() { say('Knockout!'); SFX.good(); G.foe = null; G.gap = 3; G.score = G.wave; hud(); }, result: () => `You won ${G.wave - 1} of 5 fights.` },
  { id: 'bowl', name: 'People bowling', color: '#ff7ab8', line: 'Ten people, one heavy ball. Hold to wind up, let go to roll. Five frames, two balls each.', theme: 'lane', load: ['ball'], at: [0, 6], noHp: true, clean: true, immortal: true, info: () => [`Score ${G.score}`, `Frame ${Math.min(5, G.frame)} of 5, ball ${G.ball}`],
    start() { G.frame = 1; G.ball = 1; G.wait = 0; this.rack(); }, rack() { clearPeople(); for (const k of props.splice(0)) scene.remove(k.o); for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) person((j - i / 2) * .74, -5.6 - i * .64, { ai: 'pin', top: '#f4f0e6', legs: '#f4f0e6', hp: 9999 }); },
    onThrow(k) { k.v.y = Math.min(k.v.y, 1.5); if (!G.wait) { G.wait = 4.5; G.rolled = true; } setWeapons(null); }, tick(dt) { if (!G.wait) return; G.wait -= dt; if (G.wait > 0) return; G.wait = 0; const down = people.filter(r => r.down > 0 || r.p[HEAD].y < 1.2), n = down.length, strikeIt = G.ball === 1 && n === 10, spare = G.ball === 2 && n === people.length; G.score += n + (strikeIt ? 10 : spare ? 5 : 0); say(strikeIt ? 'Strike! +10' : spare ? 'Spare! +5' : n ? `${n} down` : 'Gutter ball'); (n ? SFX.good : SFX.bad)(); if (strikeIt || G.ball === 2) { G.frame++; G.ball = 1; if (G.frame > 5) return end(`You bowled ${G.score}`, 'A perfect game is 100.', G.score); this.rack(); } else { G.ball = 2; for (const r of down) dropPerson(r); } setWeapons('ball'); hud(); } },
  { id: 'cannon', name: 'Human cannon', color: '#7ecbe8', line: 'Fire volunteers at the bullseye. Point to aim, hold for power, release to launch. Eight shots.', theme: 'field', load: ['cannon'], at: [0, 33.5], still: true, noHp: true, clean: true, immortal: true, info: () => [`Score ${G.score}`, `${G.shots} shots left`],
    start() { G.shots = 8; G.wait = 0; const c = G.cannon = new THREE.Group(); c.position.set(0, .95, 31.6); env.add(c); add(c, L_.cannon ||= new THREE.CylinderGeometry(.3, .38, 1.7, 20), mat('#3a3f48', .4, .6), [0, 0, -.35], 1, [-Math.PI / 2, 0, 0]); add(c, new THREE.TorusGeometry(.31, .05, 10, 24), mat('#c9a24a', .4, .6), [0, 0, -1.2]); add(c, GEO.ball, mat('#3a3f48', .4, .6), [0, 0, .5], .38); for (const x of [-.5, .5]) { add(env, GEO.tube, mat('#7a4a2a'), [x, .5, 31.6], [.5, .1, .5], [0, 0, Math.PI / 2]); add(env, GEO.tube, mat('#c9a24a'), [x * 1.13, .5, 31.6], [.12, .1, .12], [0, 0, Math.PI / 2]); } this.target(); },
    target() { G.mark?.removeFromParent(); const g = G.mark = new THREE.Group(); g.position.set(rand(-7, 7), 0, 31 - rand(13, 36)); env.add(g); [[3.2, '#f4f0e6'], [2.4, '#d92b2b'], [1.6, '#f4f0e6'], [.8, '#d92b2b']].forEach(([r, c], i) => add(g, GEO.disc, mat(c), [0, .012 + i * .006, 0], r, [0, 0, 0], false)); add(g, GEO.tube, mat('#f4f0e6'), [0, 2.2, 0], [.04, 4.4, .04]); add(g, GEO.box, mat('#d92b2b'), [.5, 4, 0], [1, .6, .03]); clearPeople(); for (let i = 0; i < 3; i++) { const [x, z] = ring(2.1, i * 2.1 + .5); person(g.position.x + x, g.position.z + z, { ai: 'pin', hp: 9999 }); } },
    aim() { const h = renderer.xr.isPresenting ? inHand('right') || hands[0] : hand, { d } = aimOf(h); d.y = clamp(d.y + .28, .1, .95); d.normalize(); return { h, d, from: G.cannon.position.clone().addScaledVector(d, 1.3) }; }, power: c => 8 + 15 * (.5 - .5 * Math.cos(Math.min(c, 30) * 2.2)),
    launch(c) { if (G.wait || G.shots <= 0) return; const { d, from } = this.aim(), r = person(from.x, from.z, { ai: 'dummy', top: '#e2b13a', legs: '#c8281e' }); for (const p of r.p) { const k = p.y - 1.1, x = p.x - from.x; p.copy(from).addScaledVector(d, k * .9).add(V(x * .7, 0, 0)); } for (const v of r.v) v.copy(d).multiplyScalar(this.power(c)); fall(r, 99); r.shot = true; G.man = r; G.shots--; G.wait = 7; SFX.boom(); spark(from); for (const h of hands) buzz(h, 1, 200); hud(); },
    tick(dt) { const { h, d, from } = this.aim(); G.cannon.lookAt(G.cannon.position.clone().sub(d)); dots.visible = !G.wait; const p = this.power(Math.max(0, h.charge)), v = d.clone().multiplyScalar(h.charge >= 0 ? p : 15); for (let i = 0; i < 30; i++) { const t = (i + 1) * .11, y = from.y + v.y * t - GRAV * t * t / 2; M.makeScale(.07, .07, .07).setPosition(from.x + v.x * t, y > 0 ? y : -50, from.z + v.z * t); dots.setMatrixAt(i, M); } dots.instanceMatrix.needsUpdate = true;
      if (!G.wait) return; G.wait -= dt; const m = G.man, still = G.wait < 5.5 && m.v[PL].length() < .35 && m.p[PL].y < .6; if (still || G.wait <= 0) { G.wait = 0; const a = m.p[PL], D = Math.hypot(a.x - G.mark.position.x, a.z - G.mark.position.z), pts = D < .8 ? 100 : D < 1.6 ? 60 : D < 2.4 ? 40 : D < 3.2 ? 25 : D < 6 ? 10 : 0, bonk = people.filter(r => r.ai === 'pin' && r.down > 0).length * 25; G.score += pts + bonk; say(pts + bonk ? `+${pts + bonk}${pts === 100 ? ' Bullseye' : ''}` : `Missed by ${D.toFixed(0)} m`); (pts + bonk ? SFX.good : SFX.bad)(); if (!G.shots) return end(`You scored ${G.score}`, 'Eight brave volunteers.', G.score); this.target(); hud(); } } },
  { id: 'slice', name: 'Slice rush', color: '#c07aff', line: 'Fruit flies at you. Slash it in half, miss the bombs. Seventy-five seconds.', theme: 'neon', load: ['katana'], at: [0, 3], still: true, info: () => [`Score ${G.score}`, `${Math.ceil(G.left)} s, streak ${G.combo}`],
    start() { G.left = 75; G.combo = 0; G.next = .8; lastAim.set(0, 0, -1); },
    tick(dt) {
      const s = Math.ceil(G.left); G.left -= dt; if (Math.ceil(G.left) !== s) hud(); if (G.left <= 0) return end(`You scored ${G.score}`, 'Time is up.', G.score); G.next -= dt; if (G.next <= 0) { const n = G.left < 50 && Math.random() < .35 ? 2 : 1; for (let i = 0; i < n; i++) throwFruit(Math.random() < .14); G.next = .55 + .6 * G.left / 75; }
      const vr = renderer.xr.isPresenting, { o, d } = aimOf(hand), quick = spin / Math.max(dt, .004) > 1.1 || hand.swing < .2;
      for (const f of [...fruit]) { f.t += dt; f.v.y -= GRAV * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += dt * 3; const p = f.o.position; if (!f.half) { if (vr) { for (const h of hands) if (h.seg && h.sv > 2 && segSeg(h.seg[0], h.seg[1], p, p) < f.k[2] + .05) { buzz(h, .8, 50); cut(f, h.v); break; } } else if (quick && p.distanceTo(o) < 3.4) { const L = p.distanceTo(o), a = o.clone().addScaledVector(lastAim, L), b = o.clone().addScaledVector(d, L); if (segSeg(a, b, p, p) < f.k[2] + .1) cut(f, d.clone().sub(lastAim).multiplyScalar(4)); } } if (!f.cut && (p.y < 0 || p.z > rig.position.z + 1 || f.half && f.t > 2)) { scene.remove(f.o); const i = fruit.indexOf(f); if (i >= 0) fruit.splice(i, 1); if (!f.half && !f.bomb && G.combo) { G.combo = 0; hud(); } } }
      lastAim.copy(d);
    } },
  { id: 'armory', name: 'Armory', color: '#e2574a', line: 'Every weapon and spell, and people who never fight back. No goal, no limit.', theme: 'castle', load: ['sword', 'katana', 'dagger', 'axe', 'hammer', 'pistol', 'shotgun', 'rifle', 'fire', 'zap', 'force', 'rock', 'fists'], left: 'pistol', at: [0, 4.5], tele: true, noHp: true, follow: true, info: () => ['Armory', `${G.kos} down`],
    start() { for (let i = 0; i < 5; i++) person(-3 + i * 1.5, -1 - (i % 2) * 1.3, { ai: 'dummy', hp: 45 }); }, tick() { for (const r of [...people]) if (r.dead && r.age > 10 && !r.held) dropPerson(r); if (people.filter(r => !r.dead).length < 5) { const [x, z] = far(3); person(x, z, { ai: 'dummy', hp: 45 }); } } },
];
function setWeapons(n) { for (const h of holders) setWeapon(h, n); }
function begin(id) {
  audio(); const g = GAMES.find(q => q.id === id); clearWorld(); $('msg').textContent = ''; msgT = 0; toast.visible = false; G.mark = null; Object.assign(G, { on: true, game: g, hp: 100, kos: 0, score: 0, wave: 0, queue: 0, gap: 0, next: 0, t: 0, acted: 0, last: null }); setTheme(g.theme);
  camera.updateWorldMatrix(true, false); rig.rotation.y = 0; if (!renderer.xr.isPresenting) { look.yaw = 0; look.pitch = -.03; rig.position.set(g.at[0], 0, g.at[1]); } else { camera.getWorldDirection(t_); rig.rotation.y = -(Math.atan2(-camera.matrix.elements[8] * -1, camera.matrix.elements[10]) || 0); const c = camera.position.clone().applyAxisAngle(UP, rig.rotation.y); rig.position.set(g.at[0] - c.x, 0, g.at[1] - c.z); }
  rig.updateMatrixWorld(true); camera.getWorldPosition(me); feetMe.copy(me).setY(0); pv.set(0, 0, 0); arm(); g.start(); showCards(false); $('again').hidden = true; $('tGrab').textContent = g.block ? 'Block' : 'Grab'; $('tNext').hidden = g.load.length < 2;
  board.position.set(0, id === 'cannon' ? 4 : 3.3, id === 'cannon' ? 22 : id === 'sumo' ? -7 : id === 'box' ? -5.5 : -HZ + .25); if (id === 'cannon') board.position.x = -7; if (id === 'blade' || id === 'armory') board.position.y = 2.9; unpause(); hud(); if (renderer.xr.isPresenting) say(g.name, 2.2);
}

// ==================== Drawing ====================
function headLike(o, p, neck, z, fw, keep) { Y.copy(p).sub(neck).normalize(); Z.copy(keep ? z : fw).addScaledVector(Y, -(keep ? z : fw).dot(Y)); if (Z.lengthSq() < .01) Z.set(Y.y, -Y.x, 0.01); Z.normalize(); z.copy(Z); X.crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
function draw(r) {
  const P = r.p; torsoBasis(r); r.fw.copy(Z); r.torso.position.copy(P[SL]).add(P[SR]).add(P[PL]).add(P[PR]).multiplyScalar(.25); r.torso.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  for (const b of r.bones) { t_.copy(P[b.b]).sub(P[b.a]); b.o.position.copy(P[b.a]).addScaledVector(t_, .5); b.o.quaternion.setFromUnitVectors(UP, t_.normalize()); }
  for (const h of r.hands) { t_.copy(P[h.i]).sub(P[h.e]).normalize(); h.o.position.copy(P[h.i]).addScaledVector(t_, .035); h.o.quaternion.setFromUnitVectors(UP, t_); }
  r.feet.forEach((f, i) => { headLike(f.o, P[f.k], P[f.i], r.fz[i], r.fw, r.lost.has(f.i)); f.o.position.copy(P[f.i]).addScaledVector(Z, .05).addScaledVector(Y, -.03); });
  const nk = r.sticks[0][0]; headLike(r.head, P[HEAD], P[nk], r.hz, r.fw, r.lost.has(HEAD)); r.head.position.copy(P[HEAD]); for (const c of r.caps) c.o.position.copy(P[c.i]);
  if (r.wm) { if (r.m < .3) r.wd.copy(P[HR]).sub(P[ER]).normalize(); r.wm.position.copy(P[HR]).addScaledVector(t_.copy(P[HR]).sub(P[ER]).normalize(), .04); r.wm.quaternion.setFromUnitVectors(V(0, 0, -1), r.wd); if (r.ai === 'gun') { r.wm.up.set(0, 1, 0); r.wm.lookAt(r.wm.position.clone().sub(r.wd)); } }
  r.blob.position.x = r.torso.position.x; r.blob.position.z = r.torso.position.z;
}

// ==================== VR entry, resize, loop ====================
async function checkVR() { let ok = false; try { ok = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { } $('vr').hidden = !ok; if (ok) $('note').textContent = 'In VR: swing to hit, trigger fires or casts. Hold the trigger and let go mid-swing to throw a blade. Squeeze the grip to grab. B or Y changes weapon, A or X is slow motion. Left stick moves, right stick turns, press the left stick in to go back to the games.'; else if (matchMedia('(pointer:coarse)').matches) $('note').textContent = 'Drag on the left to move and on the right to look. Attack, Grab, Weapon and Slow are the buttons on the right.'; }
$('vr').addEventListener('click', async () => { audio(); try { await renderer.xr.setSession(await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] })); } catch (e) { $('note').textContent = 'The headset did not start VR: ' + e.message; } });
function presenting(on) { letGo(hand, V()); sun.castShadow = !on; view.visible = !on; for (const f of fists) f.f.visible = false; for (const r of people) r.blob.visible = on; paused = false; if (on) { G.on = false; G.last = null; rig.rotation.y = 0; setTimeout(() => { if (!G.on && renderer.xr.isPresenting) showCards(true); }, 350); hud(); } else { showCards(false); toast.visible = false; G.on = false; rig.rotation.y = 0; resize(); menu('Ragdoll arcade', 'Ten games, all with full physics ragdolls. Pick one.'); $('resume').hidden = true; } }
renderer.xr.addEventListener('sessionstart', () => presenting(true)); renderer.xr.addEventListener('sessionend', () => presenting(false));
function resize() { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 85 : 72; camera.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
$('resume').addEventListener('click', () => { unpause(); $('resume').blur(); }); $('again').addEventListener('click', () => { begin(G.game.id); $('again').blur(); });
const goreText = () => { $('gore').textContent = `Blood: ${gore ? 'on' : 'off'}`; $('gore').setAttribute('aria-pressed', gore); }; $('gore').addEventListener('click', () => { gore = !gore; try { localStorage.setItem('arcade-blood', gore ? 'on' : 'off'); } catch { } goreText(); }); goreText();

let acc = 0, last = 0;
function simulate(dt) {
  camera.getWorldPosition(me); feetMe.copy(me).setY(0); if (G.on) { G.t += dt; G.game.tick(dt); } for (const r of [...people]) think(r, dt);
  acc = Math.min(acc + dt, .06); while (acc >= H) { acc -= H; for (const r of people) stepPerson(r); bodies(); for (const k of props) stepProp(k); }
  for (const h of holders) if (h.prop) { h.prop.p.copy(h.at); h.prop.q.copy(h.at); h.prop.v.set(0, 0, 0); } stepShots(dt); stepGoo(dt);
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0), vr = renderer.xr.isPresenting; last = now; if (vr) { vrInput(dt); if (!G.on && cards.visible) hover(); } else if (!paused) flatInput(dt);
  if (!paused || vr) simulate(dt * G.slow * (G.on && G.game.scale ? G.game.scale(dt) : 1)); spin = 0; for (const r of people) draw(r); for (const k of props) { k.o.position.copy(k.p); if (!k.held) { k.o.rotation.x += k.v.z * dt / k.rad * .6; k.o.rotation.z -= k.v.x * dt / k.rad * .6; } }
  sun.position.copy(sun.userData.at).add(t_.set(rig.position.x, 0, rig.position.z).multiplyScalar(HZ > 20 ? 1 : 0)); sun.target.position.set(HZ > 20 ? rig.position.x : 0, 0, HZ > 20 ? rig.position.z - 8 : 0); if (msgT > 0) { msgT -= dt; if (msgT <= 0) { $('msg').textContent = ''; toast.visible = false; } } if (flash > 0) { flash -= dt * 1.6; $('hurt').style.opacity = Math.max(0, flash); } renderer.render(scene, camera);
}
GAMES.forEach((g, i) => { const c = text(.62, .363, 512, 300); c.userData.game = g; const col = i % 5, a = (col - 2) * -.33, R = 2; c.position.set(-Math.sin(a) * R, 1.72 - (i / 5 | 0) * .4, -Math.cos(a) * R); c.rotation.y = a; cards.add(c); });
setTheme('castle'); rig.position.set(0, 0, 4.5); for (let i = 0; i < 4; i++) person(-2.4 + i * 1.6, .5 - (i % 2), { ai: 'dummy', wp: pick(['sword', 'axe', 'dagger']) }); board.position.set(0, 2.9, -8.2);
list(); hud(); document.fonts?.load?.('40px "Rubik Mono One"').then(hud).catch(() => { }); checkVR(); renderer.setAnimationLoop(frame);
window.arcade = { G, GAMES, people, hands, hand, look, rig, camera, props, bullets, loose, fruit, keys, simulate, strike, sever, person, begin, end, use, unuse, setWeapon, grabOrThrow, toss, throwBlade, renderer, frame, flatInput, hurtMe, V, me, cards, THREE, hud, get gore() { return gore; } };
