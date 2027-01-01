// WEAPON STATS. The server and the game both read this file.
// kind     pellet or bullet (hits at once), blade, nade. projectile: true gives a bullet travel time and drop
// damage   per pellet, bullet or full-power chop
// pellets  how many per shot; spread is the cone half-angle in degrees (hip, then aimed)
// rate     shots per minute; auto: hold to keep firing
// near/far metres where damage starts and stops falling, farMul is what is left at 'far'
// pierce   how much material a shot gets through (see MATERIALS in shared/map.js)
// kick     recoil pattern: [up, sideways] degrees for each shot in a row; recover is degrees per second
// push     how hard it throws bodies; tear: how good it is at ripping parts off, 1 is a shotgun, 0 never
// reload   seconds, or seconds per shell when 'shells' is true
// fit      which attachments it takes (see ATTACH below)
// sound    crack (high snap), body (low thump), tail (echo), pitch in Hz for the thump
const all = { sight: ['dot', 'scope'], muzzle: ['suppressor'], grip: ['grip'], mag: ['extended'] };
export const WEAPONS = {
  pistol: { name: 'Pistol', slot: 'sec', kind: 'bullet', damage: 27, pellets: 1, spread: [1.5, .35], rate: 380, near: 9, far: 32, farMul: .55, pierce: .8, kick: [[1.5, .2], [1.6, -.3], [1.7, .4]], recover: 15, push: 1, tear: .35, mag: 15, reserve: 60, reload: 1.5, zoom: 1.15, aimTime: .13, sway: .8, flash: .11, caliber: .9, fit: { sight: ['dot'], muzzle: ['suppressor'], mag: ['extended'] }, sound: { crack: .75, body: .5, tail: .6, pitch: 150 } },
  revolver: { name: 'Revolver', slot: 'sec', kind: 'bullet', damage: 56, pellets: 1, spread: [2, .25], rate: 140, near: 12, far: 40, farMul: .6, pierce: 1.3, kick: [[5.5, .7], [5.8, -.9], [6, .6]], recover: 17, push: 2.2, tear: .85, mag: 6, reserve: 30, reload: 2.5, zoom: 1.2, aimTime: .18, sway: .9, flash: .18, caliber: 1.15, cylinder: true, fit: { sight: ['dot', 'scope'] }, sound: { crack: 1, body: .85, tail: 1, pitch: 105 } },
  smg: { name: 'SMG', slot: 'pri', kind: 'bullet', damage: 20, pellets: 1, spread: [2.3, .9], rate: 860, auto: true, near: 7, far: 26, farMul: .5, pierce: .7, kick: [[.7, .1], [.75, .25], [.8, -.2], [.8, -.4], [.75, .35], [.7, .2]], recover: 13, push: .8, tear: .3, mag: 32, reserve: 128, reload: 1.9, zoom: 1.2, aimTime: .16, sway: .5, flash: .12, caliber: .9, fit: all, sound: { crack: .7, body: .45, tail: .5, pitch: 165 } },
  rifle: { name: 'Assault rifle', slot: 'pri', kind: 'bullet', damage: 31, pellets: 1, spread: [2.6, .3], rate: 640, auto: true, near: 18, far: 60, farMul: .7, pierce: 2, kick: [[1.1, 0], [1.1, .15], [1.15, .3], [1.1, .45], [1, -.2], [1, -.55], [.95, -.4], [.95, .3]], recover: 13, push: 1.2, tear: .5, mag: 30, reserve: 120, reload: 2.1, zoom: 1.35, aimTime: .2, sway: .55, flash: .2, fit: all, sound: { crack: 1, body: .7, tail: .9, pitch: 120 } },
  shotgun: { name: 'Pump shotgun', slot: 'pri', kind: 'pellet', damage: 13, pellets: 9, spread: [3.4, 2.3], rate: 68, near: 6, far: 26, farMul: .18, pierce: .5, kick: [[5.2, .6], [5.4, -.8], [5.6, .5]], recover: 16, push: 3.4, tear: 1, tearRange: 9, mag: 6, reserve: 36, reload: .52, shells: true, zoom: 1.2, aimTime: .2, sway: .5, pump: true, flash: .24, fit: { sight: ['dot'], mag: ['extended'] }, sound: { crack: .8, body: 1, tail: 1, pitch: 82 } },
  sniper: { name: 'Sniper rifle', slot: 'pri', kind: 'bullet', projectile: true, velocity: 320, damage: 98, pellets: 1, spread: [5, .02], rate: 42, near: 200, far: 400, farMul: 1, pierce: 3.5, kick: [[6.5, .5], [6.5, -.6]], recover: 13, push: 3.2, tear: 2, tearRange: 200, mag: 5, reserve: 25, reload: 2.7, zoom: 4, aimTime: .32, sway: 1, flash: .28, caliber: 1.3, bolt: true, scope: true, fit: { muzzle: ['suppressor'], mag: ['extended'] }, sound: { crack: 1.2, body: 1, tail: 1.5, pitch: 88 } },
  lmg: { name: 'LMG', slot: 'pri', kind: 'bullet', damage: 30, pellets: 1, spread: [3.8, .7], rate: 720, auto: true, near: 20, far: 60, farMul: .7, pierce: 2.2, kick: [[1.3, .2], [1.2, -.4], [1.1, .5], [1, -.6], [.9, .5], [.8, -.3]], recover: 10, push: 1.3, tear: .5, mag: 80, reserve: 160, reload: 4.6, zoom: 1.25, aimTime: .38, sway: .8, flash: .22, fit: { sight: ['dot', 'scope'], grip: ['grip'] }, sound: { crack: .95, body: .9, tail: 1, pitch: 100 } },
  machete: { name: 'Machete', slot: 'mel', kind: 'blade', damage: 58, reach: [.18, .62], swing: .3, rate: 130, push: 2.2, tear: 0, sound: { pitch: 2300 } },
  axe: { name: 'Fire axe', slot: 'mel', kind: 'blade', damage: 96, reach: [.3, .58], swing: .42, rate: 76, push: 3.6, tear: 0, sound: { pitch: 1500 } },
  grenade: { name: 'Grenade', slot: 'nade', kind: 'nade', carry: 2, damage: 175, radius: 6.5, fuse: 2.4, speed: 13, rate: 60, push: 6, tear: 1.3, tearRange: 99 },
};
export const ORDER = Object.keys(WEAPONS);
// ATTACHMENTS. Numbers multiply the weapon's own stat; zoom replaces it
export const ATTACH = {
  dot: { name: 'Red dot', zoom: 1.4, aimed: .8 }, scope: { name: '3x scope', zoom: 3, aimed: .7, aimTime: 1.35, sway: 1.3 },
  suppressor: { name: 'Suppressor', quiet: true, damage: .92, far: .85, kick: .92 },
  grip: { name: 'Foregrip', kick: .72, hip: .85, aimTime: 1.1 }, extended: { name: 'Extended magazine', mag: 1.5, reload: 1.2, aimTime: 1.08 },
};
const cache = new Map();
// Keep only attachments the weapon really takes
export const fitOf = (id, a) => { const o = {}; if (a && typeof a === 'object') for (const s in WEAPONS[id]?.fit || {}) if (WEAPONS[id].fit[s].includes(a[s])) o[s] = a[s]; return o; };
// Stats after attachments
export function eff(id, a) { const w = WEAPONS[id]; if (!w || !a || !w.fit) return w; const f = fitOf(id, a), k = id + JSON.stringify(f); if (cache.has(k)) return cache.get(k); const o = { ...w }; for (const n of Object.values(f)) { const t = ATTACH[n]; for (const s of ['damage', 'far', 'aimTime', 'sway', 'reload']) if (t[s]) o[s] *= t[s]; if (t.mag) o.mag = Math.round(o.mag * t.mag); if (t.zoom) o.zoom = t.zoom; if (t.quiet) o.quiet = true; if (t.hip || t.aimed) o.spread = [o.spread[0] * (t.hip || 1), o.spread[1] * (t.aimed || 1)]; if (t.kick) o.kick = o.kick.map(([u, s]) => [u * t.kick, s * t.kick]); } cache.set(k, o); return o; }
