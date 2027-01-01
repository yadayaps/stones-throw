// Weapon models, weapons held in a hand (with weight and lag) and weapons lying about or flying.
import { THREE, S, scene, GEO, V, UP, rand, clamp, add, bake, steel, mat, glow, along, point, segSeg, hitA } from './core.js';
import { WEAPONS } from '../data/weapons.js'; import { SPELLS } from '../data/spells.js'; import { collide, nearby } from './world.js'; import { puff, sparks } from './fx.js'; import { sfx } from './sound.js'; import { segHit } from './ragdoll.js';
const I = '#d3d9e0', D = '#8f99a6', W = '#5a3a24', Gd = '#c9a24a', K = '#3a2418';
// Everything points along -z from the hand, with the cutting edge facing -y
const MODELS = {
  dagger: [[GEO.tube, K, [0, 0, .01], [.013, .13, .013], along], [GEO.lo, Gd, [0, 0, .09], .02], [GEO.box, Gd, [0, 0, -.06], [.02, .11, .02]], [GEO.box, I, [0, 0, -.2], [.007, .034, .28]], [GEO.cone, I, [0, 0, -.38], [.005, .08, .024], point]],
  shortsword: [[GEO.tube, K, [0, 0, .01], [.015, .16, .015], along], [GEO.lo, Gd, [0, 0, .11], .026], [GEO.box, Gd, [0, 0, -.08], [.028, .18, .028]], [GEO.box, I, [0, 0, -.37], [.009, .052, .56]], [GEO.cone, I, [0, 0, -.69], [.0065, .1, .037], point]],
  greatsword: [[GEO.tube, K, [0, 0, .08], [.017, .4, .017], along], [GEO.lo, D, [0, 0, .3], .035], [GEO.box, D, [0, 0, -.13], [.034, .34, .034]], [GEO.box, I, [0, 0, -.72], [.011, .066, 1.16]], [GEO.box, D, [0, 0, -.62], [.014, .018, .95]], [GEO.cone, I, [0, 0, -1.35], [.008, .12, .047], point]],
  axe: [[GEO.tube, W, [0, 0, -.24], [.016, .8, .016], along], [GEO.box, D, [0, 0, -.58], [.034, .06, .09]], [GEO.box, I, [0, -.08, -.58], [.016, .12, .13]], [GEO.box, I, [0, -.145, -.58], [.008, .03, .19]]],
  battleaxe: [[GEO.tube, W, [0, 0, -.35], [.019, 1.4, .019], along], [GEO.box, D, [0, 0, -1], [.045, .07, .14]], ...[-1, 1].flatMap(q => [[GEO.box, I, [0, q * .1, -1], [.018, .14, .18]], [GEO.box, I, [0, q * .185, -1], [.009, .04, .29]]]), [GEO.cone, I, [0, 0, -1.11], [.02, .1, .02], point]],
  mace: [[GEO.tube, K, [0, 0, -.2], [.016, .7, .016], along], [GEO.lo, D, [0, 0, -.6], .055], ...[0, 1, 2, 3, 4, 5].map(i => [GEO.box, I, [Math.cos(i * 1.047) * .06, Math.sin(i * 1.047) * .06, -.6], [.06, .014, .14], [0, 0, i * 1.047]])],
  warhammer: [[GEO.tube, W, [0, 0, -.35], [.02, 1.4, .02], along], [GEO.box, D, [0, 0, -1.04], [.1, .26, .12]], [GEO.box, I, [0, -.15, -1.04], [.13, .05, .15]], [GEO.cone, I, [0, .2, -1.04], [.045, .16, .045]]],
  spear: [[GEO.tube, W, [0, 0, -.35], [.015, 2, .015], along], [GEO.tube, D, [0, 0, -1.28], [.021, .09, .021], along], [GEO.cone, I, [0, 0, -1.41], [.012, .22, .038], point]],
  halberd: [[GEO.tube, W, [0, 0, -.4], [.018, 2, .018], along], [GEO.cone, I, [0, 0, -1.5], [.014, .24, .03], point], [GEO.box, I, [0, -.1, -1.27], [.014, .17, .17]], [GEO.box, I, [0, -.19, -1.27], [.008, .03, .25]], [GEO.cone, I, [0, .1, -1.27], [.016, .16, .028]]],
  staff: [[GEO.tube, W, [0, 0, -.1], [.018, 1.9, .018], along], [GEO.ring, Gd, [0, 0, -1.04], [.06, .06, .18], [0, Math.PI / 2, 0]], [GEO.ico, '#7fe0d6', [0, 0, -1.04], .04], [GEO.tube, Gd, [0, 0, -.94], [.023, .05, .023], along]],
  bow: [[GEO.tube, K, [0, 0, 0], [.017, .16, .02]], ...[-1, 1].flatMap(q => [[GEO.tube, W, [0, q * .2, .035], [.013, .28, .017], [q * .3, 0, 0]], [GEO.tube, W, [0, q * .45, .15], [.01, .28, .013], [q * .55, 0, 0]]]), [GEO.tube, '#ded6c2', [0, 0, .22], [.002, 1.14, .002]]],
  knives: [[GEO.box, K, [0, 0, .01], [.012, .022, .1]], [GEO.box, I, [0, 0, -.12], [.006, .028, .16]], [GEO.cone, I, [0, 0, -.235], [.0045, .07, .02], point]],
  buckler: [[GEO.tube, D, [0, 0, -.05], [.22, .02, .22], along], [GEO.ring, Gd, [0, 0, -.06], [.21, .21, .4]], [GEO.ball, I, [0, 0, -.065], [.07, .07, .05]]],
  longsword: [[GEO.tube, K, [0, 0, .02], [.016, .25, .016], along], [GEO.lo, Gd, [0, 0, .16], .028], [GEO.box, Gd, [0, 0, -.11], [.03, .24, .03]], [GEO.box, I, [0, 0, -.55], [.009, .048, .86]], [GEO.box, D, [0, 0, -.5], [.012, .013, .74]], [GEO.cone, I, [0, 0, -1.01], [.0065, .1, .034], point]],
  shield: [[GEO.tube, '#7a4a2c', [0, 0, -.05], [.36, .035, .36], along], [GEO.ring, D, [0, 0, -.055], [.355, .355, .5]], [GEO.ball, I, [0, 0, -.07], [.09, .09, .05]], ...[0, 1, 2, 3].map(i => [GEO.box, '#2f5a63', [0, 0, -.07], [.05, .66, .012], [0, 0, i * .785]]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [GEO.lo, Gd, [Math.cos(i * .785) * .3, Math.sin(i * .785) * .3, -.075], .016])],
};
const geos = {};
export const arrowMesh = () => { const m = new THREE.Mesh(geos.arrow ||= bake([[GEO.tube, W, [0, 0, 0], [.006, .7, .006], along], [GEO.cone, I, [0, 0, -.38], [.013, .07, .013], point], [GEO.box, '#e8e0cc', [0, 0, .29], [.004, .05, .11]], [GEO.box, '#b5482f', [0, 0, .29], [.05, .004, .11]]]), steel); m.castShadow = true; return m; };
export function weaponMesh(id) { const g = new THREE.Group(), m = new THREE.Mesh(geos[id] ||= bake(MODELS[id]), steel); m.castShadow = m.receiveShadow = true; g.add(m); g.userData.id = id; return g; }

// A weapon in someone's hand. It is pulled towards the hand by a spring: the heavier it is, the more it lags and the harder it lands
export class Held {
  constructor(id, o = {}) { this.id = id; this.w = WEAPONS[id]; this.m = weaponMesh(id); this.pos = V(); this.quat = new THREE.Quaternion(); this.vel = V(); this.ang = V(); this.base = V(); this.tip = V(); this.b0 = V(); this.t0 = V(); this.tv = V(); this.fresh = true; this.two = false; this.recent = new Map(); this.temper = o.temper || 0; this.infuse = null; scene.add(this.m); }
  // space: the matrix of the thing the hand moves with (camera or play area), so turning round doesn't drag the weapon
  follow(pos, quat, space, dt) {
    const grip = this.two ? 1.9 : 1, k = clamp(1500 * grip / this.w.weight, 260, 2600), c = 2 * Math.sqrt(k) * .92, kr = clamp(1700 * grip / (this.w.weight * (.35 + this.w.length)), 240, 2600), cr = 2 * Math.sqrt(kr) * .9;
    if (this.fresh) { this.pos.copy(pos); this.quat.copy(quat); this.vel.set(0, 0, 0); this.ang.set(0, 0, 0); }
    const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; for (let i = 0; i < n; i++) { this.vel.addScaledVector(t1.copy(pos).sub(this.pos), k * h).multiplyScalar(Math.max(0, 1 - c * h)); this.pos.addScaledVector(this.vel, h); q1.copy(this.quat).invert().premultiply(quat); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); const s = Math.sqrt(Math.max(0, 1 - q1.w * q1.w)), a = 2 * Math.acos(clamp(q1.w, -1, 1)); if (s > 1e-4) this.ang.addScaledVector(t1.set(q1.x / s, q1.y / s, q1.z / s), a * kr * h); this.ang.multiplyScalar(Math.max(0, 1 - cr * h)); const w = this.ang.length(); if (w > 1e-5) this.quat.premultiply(q1.setFromAxisAngle(t1.copy(this.ang).divideScalar(w), w * h)).normalize(); }
    this.m.matrixAutoUpdate = true; mx.compose(this.pos, this.quat, one).premultiply(space).decompose(this.m.position, this.m.quaternion, this.m.scale); this.m.updateMatrixWorld(true); this.track(dt);
  }
  track(dt) { this.b0.copy(this.base); this.t0.copy(this.tip); this.m.localToWorld(this.base.set(0, 0, -this.w.length * this.w.zone[0])); this.m.localToWorld(this.tip.set(0, 0, -this.w.length * this.w.zone[1])); if (this.fresh) { this.b0.copy(this.base); this.t0.copy(this.tip); this.fresh = false; } this.tv.copy(this.tip).sub(this.t0).divideScalar(Math.max(dt, .004)); this.stepInfuse(dt); for (const [r, t] of this.recent) if (t < S.time) this.recent.delete(r); }
  stepInfuse(dt) { const f = this.infuse; if (!f) return; f.t -= dt; if (Math.random() < dt * 60) { const u = Math.random(); puff(V().copy(this.base).lerp(this.tip, u), 1, SPELLS[f.id].color, { speed: .25, up: .4, life: .35, size: .07 }); } if (f.t <= 0) this.infuse = null; }
  // Losing speed when it lands: armour stops a weapon, flesh only slows it
  stop(k) { this.vel.multiplyScalar(k); this.ang.multiplyScalar(k); }
  dir(out = V()) { return out.copy(FW).applyQuaternion(this.m.quaternion); } edge(out = V()) { return out.copy(DN).applyQuaternion(this.m.quaternion); }
  remove() { scene.remove(this.m); }
}
const t1 = V(), q1 = new THREE.Quaternion(), mx = new THREE.Matrix4(), one = V(1, 1, 1), FW = V(0, 0, -1), DN = V(0, -1, 0);

// Loose weapons are two points joined by a stick, so they tumble, roll off ledges and can be picked up by anyone
export function looseWeapon(id, at, quat, vel = V(), o = {}) { const w = WEAPONS[id], L = Math.max(.3, w.kind === 'shield' ? .5 : w.length), m = weaponMesh(id); m.quaternion.copy(quat); const d = FW.clone().applyQuaternion(quat), l = { id, w, m, L, a: at.clone().addScaledVector(d, w.kind === 'shield' ? -L / 2 : -.1), b: at.clone().addScaledVector(d, w.kind === 'shield' ? L / 2 : L - .1), va: vel.clone(), vb: vel.clone(), q: quat.clone(), t: 0, flying: !!o.thrown, by: o.by || null, temper: o.temper || 0, infuse: o.infuse || null, spin: o.spin || 0 }; if (o.thrown && w.flight === 'spin') { const ax = V(1, 0, 0).applyQuaternion(quat).cross(d).normalize(); l.vb.addScaledVector(ax, L * 6.5); l.va.addScaledVector(ax, -L * 6.5); } scene.add(m); S.loose.push(l); if (S.loose.length > 26) { const i = S.loose.findIndex(k => !k.keep && !k.flying); if (i >= 0) removeLoose(S.loose[i]); } return l; }
export function removeLoose(l) { l.m.removeFromParent(); const i = S.loose.indexOf(l); if (i >= 0) S.loose.splice(i, 1); }
export function stepLoose(l, h, onHit) {
  if (l.stuck || l.pulled) return; const a0 = l.a.clone(), b0 = l.b.clone(); if (l.rest > .6) return; l.va.y -= 9.8 * h; l.vb.y -= 9.8 * h; if (l.flying && l.w.flight === 'point') { const v = l.va.clone().add(l.vb).multiplyScalar(.5), s = v.length(); if (s > 2) { const d = l.b.clone().sub(l.a).normalize().lerp(v.divideScalar(s), h * 20).normalize(), c = l.a.clone().add(l.b).multiplyScalar(.5); l.a.copy(c).addScaledVector(d, -l.L / 2); l.b.copy(c).addScaledVector(d, l.L / 2); } } const a1 = l.a.clone(), b1 = l.b.clone(); l.a.addScaledVector(l.va, h); l.b.addScaledVector(l.vb, h);
  if (l.flying) { const v = l.va.clone().add(l.vb).multiplyScalar(.5), q = segHit(l.a, l.b, .03, l.by); if (q && v.length() > 3) { onHit(l, q, v); return; } }
  const d = l.b.clone().sub(l.a), len = d.length() || 1; d.multiplyScalar((len - l.L) / len / 2); l.a.add(d); l.b.sub(d); let hit = false; if (!l.near || l.t - (l.nt || 0) > .1) { l.near = nearby(l.a, 1.6); l.nt = l.t; } for (const [p, q] of [[l.a, a0], [l.b, b0]]) hit = collide(p, q, l.w.kind === 'shield' ? .05 : .03, 1.6, l.near) || hit;
  const sp = Math.max(l.va.length(), l.vb.length()); l.va.copy(l.a).sub(a1).divideScalar(h); l.vb.copy(l.b).sub(b1).divideScalar(h); if (hit) { if (sp > 2.5 && l.t - (l.snd || -1) > .12) { l.snd = l.t; sfx.clash(l.w, l.a, Math.min(.8, sp / 12)); if (sp > 6) sparks(l.b, 5); } l.flying = false; l.va.multiplyScalar(.93); l.vb.multiplyScalar(.93); if (sp < .35) l.rest = (l.rest || 0) + h; else l.rest = 0; } else l.rest = 0; l.t += h;
}
export function drawLoose(l) { if (l.stuck) return; const d = t1.copy(l.b).sub(l.a).normalize(), now = FW.clone().applyQuaternion(l.q); l.q.premultiply(q1.setFromUnitVectors(now, d)); l.m.quaternion.copy(l.q); l.m.position.copy(l.a).addScaledVector(d, l.w.kind === 'shield' ? l.L / 2 : .1); }
export const looseMid = l => l.stuck ? l.m.getWorldPosition(V()) : V().copy(l.a).lerp(l.b, .2);
