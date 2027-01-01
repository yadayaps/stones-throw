// Ragdolls: point masses joined by sticks, pulled towards a pose by muscles. Kept from the arcade and extended
// with uneven ground, armour that breaks off, and freezing.
import { THREE, S, scene, GEO, V, UP, rand, pick, clamp, add, bake, mat, paint, steel, inVR, segSeg, hitA, hitB } from './core.js';
import { collide, nearby } from './world.js'; import { blood, puff } from './fx.js'; import { save } from './save.js';
export const H = 1 / 120, G = 9.8; const ITER = 6;
export const HEAD = 0, NECK = 1, SL = 2, SR = 3, EL = 4, ER = 5, HL = 6, HR = 7, PL = 8, PR = 9, KL = 10, KR = 11, FL = 12, FR = 13, N = 14;
export const REST = [[0, 1.68, .03], [0, 1.49, 0], [.19, 1.43, 0], [-.19, 1.43, 0], [.25, 1.15, -.03], [-.25, 1.15, -.03], [.27, .88, .06], [-.27, .88, .06], [.1, .92, 0], [-.1, .92, 0], [.11, .49, .03], [-.11, .49, .03], [.12, .08, 0], [-.12, .08, 0]];
const MASS = [1, 1.2, 1.5, 1.5, .5, .5, .4, .4, 2, 2, .9, .9, .6, .6], RAD = [.13, .08, .1, .1, .055, .055, .06, .06, .11, .11, .075, .075, .07, .07];
const STICKS = [[NECK, HEAD], [NECK, SL], [NECK, SR], [SL, SR], [SL, PL], [SR, PR], [SL, PR], [SR, PL], [PL, PR], [NECK, PL], [NECK, PR], [SL, EL], [EL, HL], [SR, ER], [ER, HR], [PL, KL], [KL, FL], [PR, KR], [KR, FR]];
const LIMITS = [[HEAD, SL, .24], [HEAD, SR, .24], [HEAD, PL, .6], [HEAD, PR, .6], [SL, HL, .2], [SR, HR, .2], [PL, FL, .36], [PR, FR, .36], [KL, KR, .13], [FL, FR, .13], [SL, KL, .42], [SR, KR, .42], [EL, NECK, .24], [ER, NECK, .24], [KL, PR, .36], [KR, PL, .36]];
const HINGES = [[PL, KL, FL, 1], [PR, KR, FR, 1], [SL, EL, HL, -1], [SR, ER, HR, -1]];
// [a, b, radius, cut toughness (0 = can't come off), part]
const BONES = [[HEAD, HEAD, .145, 30, 'head'], [NECK, PL, .15, 0, 'torso'], [NECK, PR, .15, 0, 'torso'], [SL, SR, .1, 0, 'torso'], [SL, EL, .065, 30, 'arm'], [EL, HL, .055, 24, 'arm'], [SR, ER, .065, 30, 'arm'], [ER, HR, .055, 24, 'arm'], [PL, KL, .09, 42, 'leg'], [KL, FL, .07, 32, 'leg'], [PR, KR, .09, 42, 'leg'], [KR, FR, .07, 32, 'leg'], [NECK, HEAD, .07, 26, 'neck']];
const lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 12), limb = (a, b, l) => lathe([[0, -l / 2 - a * .8], [a * .7, -l / 2 - a * .5], [a, -l / 2], [(a + b) / 2 * 1.08, -l * .1], [b, l / 2], [b * .7, l / 2 + b * .5], [0, l / 2 + b * .8]]);
const L_ = { uArm: limb(.047, .062, .28), fArm: limb(.036, .05, .28), thigh: limb(.066, .092, .43), shin: limb(.046, .07, .41), neck: new THREE.CylinderGeometry(.055, .07, .16, 10), chest: lathe([[0, -.33], [.13, -.31], [.15, -.22], [.145, -.05], [.185, .14], [.185, .23], [.12, .3], [.05, .33], [0, .33]]) };
const SKIN = ['#e6b48d', '#c98d61', '#8f5a3a', '#5e3b28', '#f0c8a8'], HAIR = ['#1c1512', '#4a2f1d', '#8a6a3c', '#77736c'], iceM = new THREE.MeshStandardMaterial({ color: '#bfe8f5', roughness: .1, metalness: .1, emissive: '#2a6a88', emissiveIntensity: .5 }), shadowM = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false });

export function makeBody(x, y, z, look = {}, s = 1, yaw = 0) {
  const sk = look.skin || pick(SKIN), tp = look.top || '#5a5148', lg = look.legs || '#3a3a38', hr = pick(HAIR), sh = '#241c18';
  const r = { p: [], q: [], v: [], tg: [], weak: Array(N).fill(0), im: MASS.map(m => 1 / m), rad: [...RAD], sticks: STICKS.map(a => [...a]), limits: LIMITS.map(a => [...a]), hb: BONES.map(a => [...a]), lh: BONES.map(b => b[3] * s), lost: new Set(), bleed: [], caps: [], wounds: 0, rest: [], s, x, y, z, yaw, m: 1, up: 1, down: 0, held: 0, g: new THREE.Group(), fw: V(0, 0, 1), hz: V(0, 0, 1), fz: [V(0, 0, 1), V(0, 0, 1)], near: [], pieces: {} };
  const c = Math.cos(yaw), n = Math.sin(yaw); for (let i = 0; i < N; i++) { const [a, b, d] = REST[i]; r.p.push(V(x + (a * c + d * n) * s, y + b * s, z + (d * c - a * n) * s)); r.q.push(V()); r.v.push(V()); r.tg.push(r.p[i].clone()); } r.rest = STICKS.map(([a, b]) => r.p[a].distanceTo(r.p[b]));
  const baked = (parts, m = paint, p = r.g) => { const o = add(p, GEO.box, m); o.geometry = bake(parts); if (p === r.g) o.scale.setScalar(s); return o; }, k = look.kind, two = [-1, 1];
  const t = [[L_.chest, tp, [0, .03, 0], [1.1, 1, .76]], [GEO.lo, lg, [0, -.26, 0], [.165, .12, .125]], [GEO.box, sh, [0, -.2, 0], [.33, .05, .25]], [GEO.box, '#b08a3a', [0, -.2, .125], [.05, .05, .02]]]; for (const q of two) t.push([GEO.lo, tp, [q * .17, .22, 0], [.082, .08, .08]]);
  if (k === 'leather' || k === 'archer') t.push([GEO.box, '#3c281c', [0, .05, 0], [.37, .05, .29], [0, 0, .6]]); if (k === 'bare') t[0][1] = sk; if (k === 'robe') t.push([GEO.cone, tp, [0, -.5, 0], [.34, .95, .3]], [GEO.tube, look.trim || '#c9a24a', [0, -.16, 0], [.17, .04, .135]]);
  r.torso = baked(t);
  const h = [[GEO.ball, sk, [0, .02, 0], [.098, .128, .115]], [GEO.lo, sk, [0, -.06, .025], [.07, .068, .08]], [GEO.lo, sk, [0, 0, .115], [.017, .027, .024]], [GEO.box, '#7d3f35', [0, -.062, .1], [.045, .008, .012]]];
  for (const q of two) h.push([GEO.lo, '#f4f1ea', [q * .038, .022, .094], [.019, .012, .012]], [GEO.lo, '#1a1512', [q * .038, .022, .104], .007], [GEO.box, hr, [q * .038, .046, .108], [.042, .009, .014], [0, 0, q * -.25]], [GEO.lo, sk, [q * .1, 0, -.005], [.015, .032, .022]]);
  if (k === 'archer' || k === 'robe') h.push([GEO.ball, tp, [0, .035, -.022], [.125, .145, .13]], [GEO.cone, tp, [0, .13, -.1], [.07, .16, .07], [-1, 0, 0]]); else h.push([GEO.ball, hr, [0, .05, -.014], [.104, .11, .116]]); if (Math.random() < .4) h.push([GEO.lo, hr, [0, -.09, .07], [.055, .05, .045]]);
  r.head = baked(h);
  // Armour is separate so it can be broken off
  const A = '#8a919b', B = '#b4bac2';
  if (look.plate) r.pieces.torso = baked([[L_.chest, look.plate, [0, .04, .004], [1.2, .92, .9]], ...two.flatMap(q => [[GEO.ball, B, [q * .2, .25, 0], [.11, .09, .11]], [GEO.box, A, [q * .1, -.27, .09], [.13, .15, .05]]]), [GEO.box, B, [0, .08, .165], [.03, .34, .02]]], steel, r.torso);
  if (look.helm) { const H = [[GEO.ball, look.helm, [0, .055, -.004], [.118, .125, .13]], [GEO.box, B, [0, .01, .125], [.018, .12, .014]]]; if (look.fullHelm) H.push([GEO.tube, look.helm, [0, -.035, .01], [.108, .13, .118]], [GEO.box, '#111', [0, .025, .126], [.13, .014, .01]]); if (look.horns) for (const q of two) H.push([GEO.cone, '#d8cfb4', [q * .15, .16, 0], [.03, .2, .03], [0, 0, q * -.7]]); r.pieces.head = baked(H, steel, r.head); }
  const part = (geo, c, q = 1) => add(r.g, geo, mat(c, .7), [0, 0, 0], Array.isArray(q) ? q.map(a => a * s) : q * s), sleeve = k === 'bare' ? sk : tp, fore = look.plate ? A : k === 'bare' ? '#4a3324' : sk;
  r.bones = [[L_.neck, sk, NECK, HEAD], [L_.uArm, sleeve, EL, SL], [L_.uArm, sleeve, ER, SR], [L_.fArm, fore, HL, EL], [L_.fArm, fore, HR, ER], [L_.thigh, lg, KL, PL], [L_.thigh, lg, KR, PR], [L_.shin, look.plate ? A : lg, FL, KL], [L_.shin, look.plate ? A : lg, FR, KR]].map(([g, c, a, b]) => ({ o: part(g, c), a, b }));
  r.hands = [HL, HR].map(i => ({ i, e: i - 2, o: part(GEO.lo, look.plate ? A : sk, [.042, .06, .036]) })); r.feet = [FL, FR].map(i => ({ i, k: i - 2, o: part(GEO.lo, sh, [.05, .045, .13]) })); r.blob = add(scene, GEO.disc, shadowM, [x, y + .02, z], .34 * s, [0, 0, 0], false); scene.add(r.g); return r;
}
export function dropBody(r) { scene.remove(r.g, r.blob); r.g.traverse(o => { if (o.geometry?.attributes?.color) o.geometry.dispose(); }); }
export function setIce(r, on) { r.g.traverse(o => { if (!o.isMesh) return; if (on) { o.userData.m ||= o.material; o.material = iceM; } else if (o.userData.m) { o.material = o.userData.m; o.userData.m = null; } }); }
export function breakArmor(r, where) { const m = r.pieces[where]; if (!m) return null; delete r.pieces[where]; scene.attach(m); return m; }

// The joint gets a second point, so the severed piece keeps its full length
export function sever(r, k, dv) {
  const [a, b] = k === 0 || k === 12 ? [NECK, HEAD] : r.hb[k], si = r.sticks.findIndex(s => s[0] === a && s[1] === b); if (si < 0 || r.lost.has(b)) return null; const n = r.p.length; r.p.push(r.p[a].clone()); r.q.push(r.p[a].clone()); r.v.push(r.v[a].clone()); r.tg.push(V()); r.weak.push(1); r.im.push(2); r.rad.push(.05); r.sticks[si] = [n, b];
  for (const h of r.hb) if (h[0] === a && h[1] === b) h[0] = n; for (const q of r.bones) if (q.a === b && q.b === a) q.b = n; else if (q.a === a && q.b === b) q.a = n;
  const gone = new Set([b, n]); for (let more = true; more;) { more = false; for (const [x, y] of r.sticks) if (gone.has(x) !== gone.has(y)) { gone.add(x); gone.add(y); more = true; } } for (const g of gone) { r.lost.add(g); r.v[g].addScaledVector(dv, .35).add(V(rand(-1, 1), rand(1, 2.5), rand(-1, 1))); } r.limits = r.limits.filter(([x, y]) => gone.has(x) === gone.has(y));
  const size = k >= 8 && k < 12 ? .075 : k === 0 || k === 12 ? .06 : .05; for (const i of [a, n]) { r.caps.push({ i, o: add(r.g, GEO.lo, mat('#8c0f0c', .25), [0, 0, 0], size * r.s) }); r.bleed.push({ i, t: i === a ? 4.5 : 1.6, to: i === a ? b : a }); } blood(r.p[a], dv, 26); return gone;
}
export function stepBleed(r, dt) { let lost = 0; for (const b of r.bleed) if (b.t > 0) { b.t -= dt; lost += dt; b.n = (b.n || 0) + dt * 30 * Math.min(1, b.t / 2); while (b.n > 1) { b.n--; const d = V().copy(r.p[b.i]).sub(r.p[b.to === HEAD ? PL : b.i]); if (d.lengthSq() < .01) d.copy(r.p[b.to]).sub(r.p[b.i]); blood(r.p[b.i], d.normalize().multiplyScalar(2 + Math.sin(S.time * 11)), 1, .9); } } return lost; }

const d_ = V(), a_ = V(), X = V(), Y = V(), Z = V(), t_ = V(), M = new THREE.Matrix4();
function basis(r) { const P = r.p; X.copy(P[SL]).sub(P[SR]).add(P[PL]).sub(P[PR]); Y.copy(P[SL]).add(P[SR]).sub(P[PL]).sub(P[PR]).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); }
function join(a, b, wa, wb, len, min) { d_.copy(b).sub(a); const l = d_.length() || 1e-5; if (min && l >= len) return; d_.multiplyScalar((l - len) / l / (wa + wb)); a.addScaledVector(d_, wa); b.addScaledVector(d_, -wb); }
export const pins = [];   // { r, i, at } points held by a hand or by force magic
export function stepBody(r) {
  const P = r.p, n = P.length, w = r.im; if (r.asleep) return;
  for (let i = 0; i < n; i++) { const p = P[i], v = r.v[i]; r.q[i].copy(p); r.weak[i] = Math.max(0, r.weak[i] - H * 1.6); const m = r.lost.has(i) ? 0 : r.m * (1 - r.weak[i]); if (m > 0) { a_.copy(r.tg[i]).sub(p).multiplyScalar(460).addScaledVector(v, -31).clampLength(0, 95); v.addScaledVector(a_, m * H); } v.y -= G * (1 - m * .92) * H; v.clampLength(0, 24); if (p.y < S.map.waterY) v.multiplyScalar(.992); p.addScaledVector(v, H); }
  for (let k = 0; k < ITER; k++) { for (let j = 0; j < r.sticks.length; j++) { const [a, b] = r.sticks[j]; join(P[a], P[b], w[a], w[b], r.rest[j], false); } for (const [a, b, l] of r.limits) join(P[a], P[b], w[a], w[b], l * r.s, true);
    if (r.m < 1) { basis(r); for (const [h, j, e, s] of HINGES) { if (r.lost.has(e)) continue; const mid = a_.copy(P[h]).add(P[e]).multiplyScalar(.5), b = d_.copy(P[j]).sub(mid).dot(Z) * s; if (b < 0) P[j].addScaledVector(Z, -b * s * .25); } }
    for (const h of pins) if (h.r === r) P[h.i].copy(h.at); if (k % 2) for (let i = 0; i < n; i++) collide(P[i], r.q[i], r.rad[i], .55, r.near); }
  for (let i = 0; i < n; i++) r.v[i].copy(P[i]).sub(r.q[i]).divideScalar(H).multiplyScalar(.9985);
}
const CORE = [HEAD, SL, SR, PL, PR, KL, KR, EL, ER];
// Bodies push each other. Returns hard collisions so combat can turn them into damage
export function bumpBodies(list, onHit) { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const A = list[i], B = list[j]; if (A.p[PL].distanceToSquared(B.p[PL]) > 4) continue; out: for (const a of CORE) for (const b of CORE) { d_.copy(B.p[b]).sub(A.p[a]); const l = d_.length(), m = RAD[a] + RAD[b] + .03; if (l >= m || l < 1e-4) continue; d_.divideScalar(l); const s = a_.copy(A.v[a]).sub(B.v[b]).dot(d_), push = (m - l) * .25; A.p[a].addScaledVector(d_, -push); B.p[b].addScaledVector(d_, push); if (s > 0) { A.v[a].addScaledVector(d_, -s * .5); B.v[b].addScaledVector(d_, s * .5); } if (s > 4.5) { onHit(A, B, B.p[b].clone(), d_.clone().multiplyScalar(s * .6)); break out; } } } }
export function refreshNear(r) { r.near = nearby(r.p[PL], 2.3 + (r.down || r.dead ? 1 : 0)); if (r.lost.size) for (const i of r.lost) for (const s of nearby(r.p[i], .6)) if (!r.near.includes(s)) r.near.push(s); }
// First body part that a moving line touches
export function segHit(a, b, rad, skip) { let best = null; for (const r of S.enemies) { if (r === skip || r.p[PL].distanceToSquared(a) > 36 && !r.lost.size && r.p[PL].distanceToSquared(b) > 36) continue; for (let k = 0; k < r.hb.length; k++) { const [i, j, br] = r.hb[k], d = segSeg(a, b, r.p[i], r.p[j]); if (d < br * r.s + rad) { const t = hitA.distanceTo(a); if (!best || t < best.t) best = { r, k, t, u: hitA.s, at: hitB.clone().lerp(hitA, .8), part: r.hb[k][4] }; } } } return best; }
function orient(o, p, n, z, fw, own) { Y.copy(p).sub(n).normalize(); Z.copy(own ? z : fw).addScaledVector(Y, -(own ? z : fw).dot(Y)); if (Z.lengthSq() < .01) Z.set(Y.y, -Y.x, .01); Z.normalize(); z.copy(Z); X.crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
export function drawBody(r) {
  const P = r.p; basis(r); r.fw.copy(Z); r.torso.position.copy(P[SL]).add(P[SR]).add(P[PL]).add(P[PR]).multiplyScalar(.25); r.torso.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  for (const b of r.bones) { t_.copy(P[b.b]).sub(P[b.a]); b.o.position.copy(P[b.a]).addScaledVector(t_, .5); b.o.quaternion.setFromUnitVectors(UP, t_.normalize()); } for (const h of r.hands) { t_.copy(P[h.i]).sub(P[h.e]).normalize(); h.o.position.copy(P[h.i]).addScaledVector(t_, .035); h.o.quaternion.setFromUnitVectors(UP, t_); }
  r.feet.forEach((f, i) => { orient(f.o, P[f.k], P[f.i], r.fz[i], r.fw, r.lost.has(f.i)); f.o.position.copy(P[f.i]).addScaledVector(Z, .05).addScaledVector(Y, -.03); }); orient(r.head, P[HEAD], P[r.sticks[0][0]], r.hz, r.fw, r.lost.has(HEAD)); r.head.position.copy(P[HEAD]); for (const c of r.caps) c.o.position.copy(P[c.i]);
  r.blob.visible = inVR() || !S.shadows; if (r.blob.visible) r.blob.position.set(r.torso.position.x, S.map.ground(r.torso.position.x, r.torso.position.z, r.torso.position.y) + .02, r.torso.position.z);
}
const woundM = [mat('#7c0d0a', .2), mat('#a01510', .25)];
export function wound(r, k, at, cut) { if (!save.set.gore || r.wounds++ > 12) return; const [a, b] = r.hb[k], host = k === 0 || k === 12 ? r.head : k <= 3 ? r.torso : r.bones.find(q => (q.a === a && q.b === b) || (q.b === a && q.a === b))?.o; if (!host) return; drawBody(r); host.updateWorldMatrix(true, false); const l = host.worldToLocal(at.clone()), f = host === r.head ? .11 : host === r.torso ? .14 : .055, d = Math.hypot(l.x, l.z); if (host === r.head) { if (l.lengthSq() < 1e-6) l.z = 1; l.normalize().multiplyScalar(f); } else if (d > 1e-4) { l.x *= f / d; l.z *= f / d; } else l.z = f; add(host, GEO.lo, pick(woundM), [l.x, clamp(l.y, -.3, .3), l.z], cut ? [.012, .055, .02] : [.022, .024, .022], [rand(-1, 1), Math.atan2(l.x, l.z), rand(-1, 1)], false); }
