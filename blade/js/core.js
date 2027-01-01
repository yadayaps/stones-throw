// Shared state, renderer, lights and small helpers. Every other file imports from here.
import * as THREE from 'three';
export { THREE };
export const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FWD = V(0, 0, -1);
export const $ = id => document.getElementById(id);

// S is the whole game state
export const S = { mode: null, running: false, paused: true, time: 0, scale: 1, map: null, enemies: [], loose: [], shots: [], decoy: null, kills: 0, stats: {}, hooks: {} };

export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); document.body.prepend(renderer.domElement);
export const canvas = renderer.domElement, scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(75, 1, .04, 220);
camera.rotation.order = 'YXZ'; camera.position.y = 1.65; rig.add(camera); scene.add(rig); scene.background = new THREE.Color('#223'); scene.fog = new THREE.Fog('#223', 12, 60);
export const hemi = new THREE.HemisphereLight('#fff', '#444', 1.4), sun = new THREE.DirectionalLight('#fff', 2.6), flashL = new THREE.PointLight('#ffb050', 0, 9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .035; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 60 }); scene.add(hemi, sun, sun.target, flashL);
export const inVR = () => renderer.xr.isPresenting;

export const GEO = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 16, 11), lo: new THREE.SphereGeometry(1, 10, 7), rock: new THREE.DodecahedronGeometry(1, 0), ico: new THREE.IcosahedronGeometry(1, 0), disc: new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), tube: new THREE.CylinderGeometry(1, 1, 1, 12), cone: new THREE.ConeGeometry(1, 1, 10), spike: new THREE.ConeGeometry(1, 1, 5), ring: new THREE.TorusGeometry(1, .06, 6, 28) };
export const along = [Math.PI / 2, 0, 0], point = [-Math.PI / 2, 0, 0];   // rotations that lay a cylinder or cone along -z
const mats = new Map();
export const mat = (c, rough = .75, metal = 0) => { const k = c + rough + '|' + metal; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })); return mats.get(k); };
export const glow = (c, o = 1) => { const k = 'g' + c + o; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 })); return mats.get(k); };
export const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .5 });
const scl = (o, s) => Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
export function add(parent, geo, m, p = [0, 0, 0], s = 1, r = [0, 0, 0], cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(...p); scl(o, s); o.rotation.set(...r); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
// Merge coloured shapes into one geometry: [geometry, colour, position, scale, rotation]. uv: lay a texture over it by world position
export function bake(parts, uv = 0) {
  const pos = [], nor = [], col = [], tex = [], c = new THREE.Color(), t = new THREE.Object3D();
  for (const [geo, colour, p = [0, 0, 0], s = 1, r = [0, 0, 0]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); t.position.set(...p); scl(t, s); t.rotation.set(...r); t.updateMatrix(); g.applyMatrix4(t.matrix); c.set(colour);
    const a = g.attributes.position.array, b = g.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(b[i], b[i + 1], b[i + 2]); col.push(c.r, c.g, c.b); if (uv) { const x = Math.abs(b[i]), y = Math.abs(b[i + 1]), z = Math.abs(b[i + 2]); if (y > x && y > z) tex.push(a[i] * uv, a[i + 2] * uv); else if (x > z) tex.push(a[i + 2] * uv, a[i + 1] * uv); else tex.push(a[i] * uv, a[i + 1] * uv); } }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); return out;
}
export function panel(w, h, pw, ph) { const c = document.createElement('canvas'); c.width = pw; c.height = ph; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false, transparent: true })); m.userData = { g: c.getContext('2d'), t, c }; return m; }
// A rotation that points -z along dir with the cutting edge (-y) towards edge
const bx = V(), by = V(), bz = V(), bm = new THREE.Matrix4();
export function aimQuat(dir, edge, out = new THREE.Quaternion()) { bz.copy(dir).normalize().negate(); by.copy(edge).negate(); by.addScaledVector(bz, -by.dot(bz)); if (by.lengthSq() < 1e-6) by.set(bz.z, bz.x, bz.y).addScaledVector(bz, -(bz.z * bz.x + bz.x * bz.y + bz.y * bz.z)); by.normalize(); bx.crossVectors(by, bz); return out.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); }

// Closest points between two segments. Returns the distance and fills hitA, hitB
export const hitA = V(), hitB = V(); const u_ = V(), w_ = V(), s_ = V();
export function segSeg(a, b, c, d) {
  u_.copy(b).sub(a); w_.copy(d).sub(c); s_.copy(a).sub(c); const A = u_.lengthSq(), E = w_.lengthSq(), f = w_.dot(s_); let s, t;
  if (E < 1e-9) { t = 0; s = A < 1e-9 ? 0 : clamp(-u_.dot(s_) / A, 0, 1); } else { const c0 = u_.dot(s_); if (A < 1e-9) { s = 0; t = clamp(f / E, 0, 1); } else { const B = u_.dot(w_), den = A * E - B * B; s = den > 1e-9 ? clamp((B * f - c0 * E) / den, 0, 1) : 0; t = (B * s + f) / E; if (t < 0) { t = 0; s = clamp(-c0 / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - c0) / A, 0, 1); } } }
  hitA.copy(a).addScaledVector(u_, s); hitB.copy(c).addScaledVector(w_, t); hitA.s = s; return hitA.distanceTo(hitB);
}
export const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
