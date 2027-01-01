// WEAPON STATS. The server and the game both read this file.
// damage   per pellet, or per full-power chop
// pellets  how many per shot; spread is the cone half-angle in degrees (hip, then aimed)
// rate     shots per minute; auto: hold to keep firing
// near/far metres where damage starts and stops falling, farMul is what is left at 'far'
// pierce   how much material a shot gets through (see MATERIALS in shared/map.js)
// kick     recoil pattern: [up, sideways] degrees for each shot in a row; recover is degrees per second
// push     how hard it throws bodies; tear: how good it is at ripping parts off (see gore.js)
// reload   seconds, or seconds per shell when 'shells' is true
// sound    crack (high snap), body (low thump), tail (echo), pitch in Hz for the thump
export const WEAPONS = {
  shotgun: { name: 'Pump shotgun', kind: 'pellet', damage: 13, pellets: 9, spread: [3.4, 2.3], rate: 68, auto: false, near: 6, far: 26, farMul: .18, pierce: .5, kick: [[5.2, .6], [5.4, -.8], [5.6, .5]], recover: 16, push: 3.4, tear: 1, mag: 6, reserve: 36, reload: .52, shells: true, zoom: 1.2, aimTime: .2, sway: .5, pump: true, length: .78, sound: { crack: .8, body: 1, tail: 1, pitch: 82 } },
  machete: { name: 'Machete', kind: 'blade', damage: 58, reach: [.18, .62], swing: .3, rate: 130, push: 2.2, tear: 0, sound: { pitch: 2300 } },
};
export const ORDER = ['shotgun', 'machete'];
