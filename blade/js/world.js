// Maps are built from solid boxes: the same boxes are drawn, walked on, climbed and bumped into.
import { THREE, S, scene, hemi, sun, GEO, V, rand, clamp, add, bake, mat, glow, pick } from './core.js';
import { ambience } from './sound.js';
import { MAPS } from './maps.js';
const noiseTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.globalAlpha = rand(.02, .07); g.fillStyle = pick(['#000', '#fff', '#333']); g.beginPath(); g.ellipse(rand(0, 512), rand(0, 512), rand(6, 70), rand(6, 45), rand(0, 3), 0, 7); g.fill(); } g.globalAlpha = .22; for (let i = 0; i < 3500; i++) { g.fillStyle = pick(['#000', '#fff']); g.fillRect(rand(0, 512), rand(0, 512), 1.5, 1.5); } g.globalAlpha = .38; g.strokeStyle = '#111'; g.lineWidth = 4; for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { g.strokeRect(x * 256 + (y % 2) * 128 + rand(-4, 4), y * 128, 256, 128); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
export const stone = new THREE.MeshStandardMaterial({ map: noiseTex, vertexColors: true, roughness: .9 });
const ripple = (() => { const n = 128, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let k = 0; k < 14; k++) { const a = Math.round(rand(-5, 5)), b = Math.round(rand(-5, 5)), p = rand(0, 7); for (let i = 0; i < n * n; i++) h[i] += Math.sin((i % n) / n * 6.283 * a + (i / n | 0) / n * 6.283 * b + p); } for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0, dx = h[y * n + (x + 1) % n] - h[i], dy = h[(y + 1) % n * n + x] - h[i]; d.set([128 - dx * 42, 128 - dy * 42, 255, 255], i * 4); } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.repeat.set(9, 9); return t; })();
const waterM = new THREE.MeshStandardMaterial({ color: '#2b6f74', roughness: .12, metalness: .15, transparent: true, opacity: .72, normalMap: ripple, normalScale: new THREE.Vector2(.7, .7) });

export function loadMap(id) {
  if (S.map) { scene.remove(S.map.group); S.map.group.traverse(o => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); }); }
  const def = MAPS[id], group = new THREE.Group(), m = S.map = { id, def, group, solids: [], parts: [], deco: [], waterY: def.water ?? -99, spawns: [], patrol: [], props: [], gates: [], chests: [], lights: [], ticks: [] };
  const api = {
    // Solid box from y0 to y1. wall: nobody stands on it. hidden: not drawn
    box(x, z, w, d, y0, y1, c = '#8d8a80', o = {}) { const s = { x, z, a: w / 2, b: d / 2, y0, y1, ...o }; m.solids.push(s); if (!o.hidden) m.parts.push([GEO.box, c, [x, (y0 + y1) / 2, z], [w, y1 - y0, d]]); return s; },
    deco(geo, c, p, s, r) { m.deco.push([geo, c, p, s, r]); }, stoneDeco(geo, c, p, s, r) { m.parts.push([geo, c, p, s, r]); }, glow(geo, c, p, s, r) { return add(group, geo, glow(c), p, s, r, false); }, mesh(geo, mt, p, s, r, cast) { return add(group, geo, mt, p, s, r, cast); },
    stairs(x, z, w, n, dir, y0, c, rise = .28, run = .42) { for (let i = 0; i < n; i++) { const [dx, dz] = dir; api.box(x + dx * run * i, z + dz * run * i, dx ? run : w, dz ? run : w, y0 - 1, y0 + rise * (i + 1), c); } },
    spawn(x, z) { m.spawns.push([x, z]); }, patrol(...p) { m.patrol.push(...p); }, prop(kind, x, z, y = 0) { m.props.push([kind, x, y, z]); }, torch(x, y, z) { add(group, GEO.tube, mat('#3a2a20'), [x, y - .2, z], [.04, .4, .04]); add(group, GEO.cone, glow('#ffae42'), [x, y + .12, z], [.08, .28, .08], [0, 0, 0], false); add(group, GEO.cone, glow('#fff0b0'), [x, y + .07, z], [.04, .15, .04], [0, 0, 0], false); m.lights.push(V(x, y + .1, z)); }, m, group, rand, pick,
  };
  // Highest surface you can stand on at x, z without stepping up more than half a metre from y
  m.ground = (x, z, y = 99, r = .12) => { let best = -100; for (const s of m.solids) if (!s.wall && !s.open && s.y1 > best && s.y1 <= y + .5 && Math.abs(x - s.x) < s.a + r && Math.abs(z - s.z) < s.b + r) best = s.y1; return best; };
  m.blocked = (a, b) => { const L = a.distanceTo(b), n = Math.ceil(L / .28); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; for (const s of m.solids) if (!s.open && y < s.y1 && y > s.y0 && Math.abs(x - s.x) < s.a && Math.abs(z - s.z) < s.b) return s; } return null; };
  def.build(api); m.start = def.start; m.rack = def.rack; m.bounds = def.bounds;
  const st = new THREE.Mesh(bake(m.parts, .42), stone); st.castShadow = st.receiveShadow = true; group.add(st); if (m.deco.length) { const d = new THREE.Mesh(bake(m.deco), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })); d.castShadow = d.receiveShadow = true; group.add(d); } m.parts = m.deco = null;
  if (def.water != null) { const w = new THREE.Mesh(new THREE.PlaneGeometry(...(def.waterSize || [60, 60])).rotateX(-Math.PI / 2), waterM); w.position.y = def.water; w.receiveShadow = true; group.add(w); m.ticks.push(t => { ripple.offset.set(t * .02, t * .013); }); }
  const L = def.light; hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.amb; sun.color.set(L.sun); sun.intensity = L.power; sun.userData.at = V(...L.at); scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; scene.background.set(L.fog[0]);
  if (def.dome) { const d = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(L.fog[0]) }, b: { value: new THREE.Color(def.dome) } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(0.02,.55,h)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); d.renderOrder = -1; group.add(d); m.ticks.push(() => d.position.copy(S.player?.feet || V())); }
  // Flickering light follows the nearest torches
  m.torch = [0, 1].map(() => { const l = new THREE.PointLight(def.light.lamp || '#ff9a42', 0, 11, 1.6); group.add(l); return l; });
  scene.add(group); buildNav(m); ambience(def.sound); return m;
}
export function stepWorld(dt) { const m = S.map; if (!m) return; for (const f of m.ticks) f(S.time, dt); if (m.lights.length && S.player) { const near = [...m.lights].sort((a, b) => a.distanceToSquared(S.player.head) - b.distanceToSquared(S.player.head)); m.torch.forEach((l, i) => { if (near[i]) { l.position.copy(near[i]); l.intensity = (S.map.def.light.bright || 1) * 9 + Math.sin(S.time * 11 + i * 3) * 1.1 + Math.sin(S.time * 23 + i) * .8; } }); } }

// Push a point out of the solid world. Returns true if it touched something
export function collide(p, q, rad, fr, list = S.map.solids) {
  let hit = false;
  for (const s of list) { if (s.open) continue; const ox = s.a + rad - Math.abs(p.x - s.x), oz = s.b + rad - Math.abs(p.z - s.z); if (ox <= 0 || oz <= 0) continue; const up = s.y1 + rad - p.y, dn = p.y - s.y0 + rad; if (up <= 0 || dn <= 0) continue; hit = true;
    if (!s.wall && (up < .16 + rad * .5 && ox > rad * .5 && oz > rad * .5 || up < ox && up < oz && up < dn)) { p.y = s.y1 + rad; p.x += (q.x - p.x) * fr * .3; p.z += (q.z - p.z) * fr * .3; } else if (dn < ox && dn < oz) p.y = s.y0 - rad; else if (ox < oz) p.x = s.x + Math.sign(p.x - s.x || 1) * (s.a + rad); else p.z = s.z + Math.sign(p.z - s.z || 1) * (s.b + rad); }
  return hit;
}
export const nearby = (p, r) => S.map.solids.filter(s => Math.abs(p.x - s.x) < s.a + r && Math.abs(p.z - s.z) < s.b + r && p.y < s.y1 + r + 1 && p.y > s.y0 - r - 1);

// ---------- Walking routes: a height grid searched with A* ----------
const CELL = .5;
export function buildNav(m) {
  const [x0, z0, x1, z1] = m.bounds, w = Math.ceil((x1 - x0) / CELL), d = Math.ceil((z1 - z0) / CELL), h = new Float32Array(w * d).fill(-100);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; let top = -100, wall = false; for (const s of m.solids) { if (s.roof) continue; if (s.wall && !s.open) { if (Math.abs(x - s.x) < s.a + .3 && Math.abs(z - s.z) < s.b + .3) wall = true; } else if (!s.wall && Math.abs(x - s.x) < s.a + .05 && Math.abs(z - s.z) < s.b + .05) top = Math.max(top, s.y1); } h[j * w + i] = wall ? -100 : top; }
  m.nav = { x0, z0, w, d, h, at(x, z) { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= w || j >= d ? -1 : j * w + i; }, pos(k) { return [x0 + (k % w + .5) * CELL, z0 + ((k / w | 0) + .5) * CELL]; } };
  // Cells next to a big step count as unsafe, so people don't walk off ledges or scrape corners
  m.nav.edge = h.map((v, k) => { if (v < -50) return 1; for (const o of [1, -1, w, -w]) { const n = h[k + o]; if (n === undefined || n < -50 || Math.abs(n - v) > .5) return 1; } return 0; });
}
const near_ = (n, x, z) => { let k = n.at(x, z); if (k >= 0 && n.h[k] > -50) return k; for (let r = 1; r < 6; r++) for (let a = 0; a < 8 * r; a++) { k = n.at(x + Math.cos(a / (8 * r) * 6.28) * r * CELL, z + Math.sin(a / (8 * r) * 6.28) * r * CELL); if (k >= 0 && n.h[k] > -50) return k; } return -1; };
export function walkLine(ax, az, bx, bz) { const n = S.map.nav, L = Math.hypot(bx - ax, bz - az), c = Math.ceil(L / .3); let last = null; for (let i = 0; i <= c; i++) { const k = n.at(ax + (bx - ax) * i / c, az + (bz - az) * i / c); if (k < 0 || n.h[k] < -50) return false; if (last !== null && Math.abs(n.h[k] - last) > .5) return false; last = n.h[k]; } return true; }
export function route(ax, az, bx, bz) {
  const n = S.map.nav, a = near_(n, ax, az), b = near_(n, bx, bz); if (a < 0 || b < 0) return null; const g = new Map([[a, 0]]), from = new Map(), open = [[0, a]], [tx, tz] = n.pos(b); let best = a, bd = 1e9, count = 0;
  while (open.length && count++ < 2600) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const k = open[m][1]; open[m] = open.at(-1); open.pop(); if (k === b) { best = b; break; } const x = k % n.w;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const i = x + dx; if (i < 0 || i >= n.w) continue; const q = k + dx + dz * n.w; if (!(n.h[q] > -50) || Math.abs(n.h[q] - n.h[k]) > .5) continue; if (dx && dz && (!(Math.abs(n.h[k + dx] - n.h[k]) <= .5) || !(Math.abs(n.h[k + dz * n.w] - n.h[k]) <= .5))) continue; const c = g.get(k) + (dx && dz ? 1.41 : 1) + n.edge[q] * 1.5; if (c < (g.get(q) ?? 1e9)) { g.set(q, c); from.set(q, k); const [px, pz] = n.pos(q), e = Math.hypot(px - tx, pz - tz) / CELL; if (e < bd) { bd = e; best = q; } open.push([c + e, q]); } } }
  const path = []; for (let k = best; k !== undefined; k = from.get(k)) path.push(n.pos(k)); path.reverse(); const out = []; let i = 0; while (i < path.length - 1) { let j = Math.min(path.length - 1, i + 14); while (j > i + 1 && !walkLine(...path[i], ...path[j])) j--; out.push(path[j]); i = j; } return out;
}
export function safeSpot(x, z) { const n = S.map.nav, k = near_(n, x, z); return k < 0 ? [x, z] : n.pos(k); }
