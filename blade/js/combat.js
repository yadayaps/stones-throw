// What happens when something hits somebody.
import { S, V, clamp, rand, pick, scene, segSeg, hitA, hitB } from './core.js';
import { COMBAT, PARTS } from '../data/weapons.js'; import { SPELLS } from '../data/spells.js'; import { save } from './save.js'; import { sfx } from './sound.js'; import { blood, sparks, puff, word, temp, wave } from './fx.js';
import { setIce, sever, wound, breakArmor, segHit, HEAD, NECK, SL, SR, PL, PR, HL, HR, FL, FR, ER } from './ragdoll.js'; import { looseWeapon, removeLoose } from './weapons.js'; import { statusHit } from './magic.js'; import { noise, onHurt, onDeath, disarm } from './ai.js';
const T = V(), T2 = V();
// Which side of the enemy an attack comes in from, used by their guard: 'high', 'left', 'right' or 'thrust'
export function attackDir(r, v, stab) { if (stab) return 'thrust'; const c = Math.cos(r.yaw), n = Math.sin(r.yaw), x = v.x * c - v.z * n; return -v.y > Math.abs(x) * 1.1 ? 'high' : x < 0 ? 'left' : 'right'; }

// Work out one weapon contact. v is the speed of the weapon where it touches
export function weaponHit(h, q, v, o = {}) {
  const w = h.w, r = q.r, sp = v.length(), d = T.copy(v).normalize(), along = Math.abs(d.dot(h.dir(T2))), reach = q.u, dir0 = d.clone(); if (sp < COMBAT.minSpeed) { push(r, q.k, d.clone().multiplyScalar(sp * .25)); return null; }
  const pow = Math.min(o.flat ? 1 : COMBAT.maxPower, sp / COMBAT.fullSpeed), stab = w.pierce > 0 && along > .72 && reach > .6, edge = Math.abs(dir0.clone().addScaledVector(T2, -dir0.dot(T2)).normalize().dot(h.edge(V()))); let kind, base;
  if (stab) { kind = 'pierce'; base = w.pierce; } else if (w.slash > 0 && edge > .5) { kind = 'slash'; base = w.slash * (.55 + .45 * edge); } else { kind = 'blunt'; base = w.slash > 0 ? Math.max(w.blunt, w.slash * .25) : w.blunt; }
  if (w.head && reach < w.head) { base *= .35; kind = 'blunt'; }        // hit with the shaft, not the head
  return strike(r, q.k, q.at, { dir: dir0, kind, damage: base * pow * (h.two ? 1.25 : 1) * (1 + .08 * (h.temper || 0)) * (o.mul || 1), poise: w.poise * pow * (h.two ? 1.3 : 1), push: sp * clamp(w.weight / 2.2, .35, 1.5) * .55, w, infuse: h.infuse, held: h });
}
// The common path for every kind of harm: weapons, kicks, falls, spells
export function strike(r, k, at, { dir, kind = 'blunt', damage = 5, poise = 2, push: pu = 3, w = null, infuse = null, held = null, quiet = false, magic = false } = {}) {
  const [a, b, , , part] = r.hb[k], gone = r.lost.has(b), zone = part === 'neck' ? 'head' : part, arm = r.armor?.[zone], hard = arm && arm.hp > 0 && !gone ? arm.hard : 0; let dmg = damage * PARTS[part], res = { kind, dmg: 0 };
  if (hard && !magic) { dmg *= 1 - hard * (kind === 'slash' ? .85 : kind === 'pierce' ? .35 : .4); arm.hp -= kind === 'blunt' ? damage * 1.7 : damage * .5; if (arm.hp <= 0) { const m = breakArmor(r, zone); sfx.breakA(at); sparks(at, 14); word('Armor broken', at.clone().setY(at.y + .4)); if (m) temp(m, 8, { v: dir.clone().multiplyScalar(2).add(V(rand(-1, 1), 3, rand(-1, 1))), geo: true }); } }
  if (S.ambush > S.time && w && !r.dead) { dmg *= 2; S.ambush = 0; word('Ambush', at.clone().setY(at.y + .5), '#c79bff'); } else if (!r.dead && !gone && w && !r.passive && r.aware < .5) { dmg *= 1.8; word('Unseen', at.clone().setY(at.y + .5)); }
  if (r.fx?.frozen > 0 && kind === 'blunt' && damage > 7 && !magic) { S.shatter?.(r, k, dir, at); return res; }
  const dv = dir.clone().multiplyScalar(pu); push(r, k, dv, kind); if (hard > .2) { if (!quiet) { sfx.armor(w || { sound: { pitch: 800, ring: .3, body: .5 } }, at, clamp(damage / 25, .3, 1)); sparks(at, 8); } } else if (!quiet) sfx.flesh(w || { sound: { body: .6 } }, at, clamp(damage / 25, .3, 1), kind !== 'blunt');
  if (!hard || kind === 'pierce') { if (!magic) { blood(at, dv, kind === 'blunt' ? 3 : 6 + damage * .35 | 0); wound(r, k, at, kind === 'slash'); } }
  // Cutting through: only a clean edge does it, and armour has to be gone first
  if (kind === 'slash' && save.set.gore === 2 && r.lh[k] > 0 && hard < .5) { const neck = k === 0 || k === 12; r.lh[k] -= dmg / PARTS[part] * (r.dead || gone ? 1 : .6); if (r.lh[k] <= 0) { if (neck && !r.dead && r.hp > dmg) r.lh[k] = 1; else cutOff(r, k, dv); } }
  if (gone) return res; if (infuse && !r.dead) statusHit(r, infuse.id, 1, at); if (r.dead) return res; r.hp -= dmg; res.dmg = dmg; r.bal -= poise / r.poise * (part === 'head' ? 1.4 : part === 'leg' ? 1.25 : 1); onHurt(r, dmg, kind, part, dir);
  if (r.hp <= 0) kill(r); else if (r.bal <= 0) { r.bal = 10; fall(r, rand(1.1, 1.9)); } else r.stagger = Math.max(r.stagger || 0, clamp(poise * .07, .1, .6)); return res;
}
export function push(r, k, dv, kind) { const [a, b] = r.hb[k], f = dv.length(), m = 1 / (r.size || 1) ** 2; for (const i of a === b ? [a] : [a, b]) { r.v[i].addScaledVector(dv, m); r.weak[i] = Math.min(1, f / 5); } if (k <= 3 || k === 12) for (const i of [HEAD, NECK, SL, SR, PL, PR]) if (!r.lost.has(i)) { r.v[i].addScaledVector(dv, .38 * m); r.weak[i] = Math.max(r.weak[i], Math.min(.75, f / 10)); } r.asleep = false; }
export function shove(r, dv) { for (let i = 0; i < r.v.length; i++) r.v[i].add(dv); r.asleep = false; }
export function cutOff(r, k, dv) { const g = sever(r, k, dv); if (!g) return; sfx.flesh({ sound: { body: 1 } }, r.p[0], 1, true); if (g.has(HR)) disarm(r, V(rand(-1, 1), 2, rand(-1, 1))); if (g.has(HL)) disarm(r, V(rand(-1, 1), 2, rand(-1, 1)), true); if (g.has(HEAD)) kill(r); else if (!r.dead) { r.morale -= 45; if (g.has(FL) || g.has(FR)) { r.legless = true; if (r.fx.frozen > 0) r.fx.frozen = 0; fall(r, 99); r.hp -= 20; } else r.hp -= 15; if (r.hp <= 0) kill(r); } }
export function fall(r, t) { if (r.dead) return; r.down = Math.max(r.down, t); r.m = 0; r.up = 0; r.atk = null; r.guard = null; }
export function kill(r) { if (r.dead) return; r.dead = true; r.age = 0; r.m = 0; r.atk = null; if (r.fx?.frozen > 0) { r.fx.frozen = 0; setIce(r, false); } S.kills++; if (Math.random() < .6) sfx.voice(r.p[HEAD], .9, .8); disarm(r, V(rand(-1, 1), 1, rand(-1, 1))); disarm(r, V(rand(-1, 1), 1, rand(-1, 1)), true); onDeath(r); S.player.focus = Math.min(S.player.maxFocus, S.player.focus + COMBAT.player.focusOnKill); S.hooks.kill?.(r); }

// A thrown weapon reaches somebody
export function looseHit(l, q, v) {
  const d = v.clone().normalize(), w = l.w, tipFirst = l.b.clone().sub(l.a).normalize().dot(d), edge = w.flight === 'spin' ? true : tipFirst > .5; l.flying = false; const good = w.flight !== 'tumble' && edge;
  strike(q.r, q.k, q.at, { dir: d, kind: !good ? 'blunt' : w.flight === 'point' ? 'pierce' : 'slash', damage: (good ? Math.max(w.pierce, w.slash) : w.blunt) * clamp(v.length() / 13, .3, 1.3) * (1 + .08 * l.temper), poise: w.poise * 1.2, push: clamp(w.weight, .4, 3) * 2.2, w, infuse: l.infuse }); S.hooks.thrown?.(q.r);
  const host = q.k === 0 ? q.r.head : q.k <= 3 ? q.r.torso : null; if (good && host && !q.r.lost.has(q.r.hb[q.k][1])) { l.m.quaternion.setFromUnitVectors(V(0, 0, -1), d); l.m.position.copy(q.at).addScaledVector(d, -w.length * .8); host.attach(l.m); l.stuck = q.r; } else { l.va.multiplyScalar(-.15); l.vb.multiplyScalar(-.1); l.va.y += 1.5; }
}
// The player's weapon meets an enemy weapon or shield. Returns true if it was stopped
export function guardCheck(h, r, v) {
  if (r.dead || r.down > 0 || r.fx?.frozen > 0 || r.fx?.shock > 0 || r.held || r.openUntil > S.time) return false; const sp = v.length(); let d = 9, kind = null;
  if (r.offHeld?.w.kind === 'shield') { const s = r.offHeld.m.position, e = segSeg(h.base, h.tip, s, s); if (e < (r.guard ? r.offHeld.w.radius + .08 : r.offHeld.w.radius * .8)) { d = e; kind = 'shield'; } }
  if (!kind && r.weapon && r.weapon.w.kind !== 'bow') { const e = segSeg(h.base, h.tip, r.weapon.base, r.weapon.tip); if (e < (r.guard ? .2 : .05)) { d = e; kind = 'weapon'; } } if (!kind) return false; const at = hitA.clone(), o = kind === 'shield' ? r.offHeld : r.weapon, heavy = clamp(h.w.weight / 1.5, .5, 2);
  if (sp > 2) { if (kind === 'shield') { sfx.wood(at, clamp(sp / 9, .3, 1)); puff(at, 4, '#b08a5a', { speed: 1, life: .3, grav: 5 }); } else { sfx.clash(h.w, at, clamp(sp / 9, .3, 1)); sparks(at, 6 + sp | 0); } r.bal -= h.w.poise * clamp(sp / COMBAT.fullSpeed, 0, 1.4) * (kind === 'shield' ? .75 : .8) * 1.5 / r.poise * (h.w.blunt > h.w.slash ? 1.7 : 1); r.v[kind === 'shield' ? HL : HR].addScaledVector(v, .22 * heavy); r.weak[kind === 'shield' ? HL : HR] = .5; if (r.bal <= 0) { r.bal = 6; r.guard = null; r.stagger = 1.3; r.guardT = 0; r.openUntil = S.time + 1.4; word('Guard broken', at.clone().setY(at.y + .4)); }
    if (kind === 'weapon' && sp > COMBAT.disarmSpeed && r.stagger > 0 && Math.random() < .35 * heavy) { disarm(r, v.clone().multiplyScalar(.4).setY(3)); word('Disarmed', at.clone().setY(at.y + .4)); } r.blockedAt = S.time; } h.stop(-.15); return true;
}
export function dropHeld(h, vel = V(), o = {}) { const l = looseWeapon(h.id, h.m.position, h.m.quaternion, vel, { temper: h.temper, infuse: h.infuse, ...o }); h.remove(); return l; }
