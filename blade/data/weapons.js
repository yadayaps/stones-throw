// WEAPON STATS. Edit freely: the game reads everything from here.
// weight  kilos. Heavier weapons lag behind your hand and hit harder
// length  metres from the hand to the tip
// zone    which part of the weapon does full damage, 0 = hand, 1 = tip
// slash / pierce / blunt   damage at full swing speed, by type of hit
// poise   how badly a hit knocks an enemy off balance
// swing   seconds for one swing on a flat screen
// hands   1 = one-handed, 1.5 = either, 2 = two-handed
// slot    'hip' or 'back'
// flight  how it flies when thrown: 'point', 'spin' or 'tumble'
// sound   pitch in Hz, ring in seconds, body = low thump 0..1
export const WEAPONS = {
  longsword: { name: 'Longsword', kind: 'blade', weight: 1.5, length: 1.05, zone: [.12, 1], slash: 22, pierce: 24, blunt: 8, poise: 4.5, swing: .5, hands: 1.5, slot: 'hip', flight: 'spin', sound: { pitch: 1500, ring: .45, body: .4 } },
  shield: { name: 'Round shield', kind: 'shield', weight: 2.6, length: .1, radius: .36, zone: [0, 1], slash: 0, pierce: 0, blunt: 15, poise: 8, swing: .4, hands: 1, slot: 'back', flight: 'tumble', sound: { pitch: 420, ring: .25, body: .8 } },
};
// Damage multiplier by body part
export const PARTS = { head: 1.8, neck: 1.8, torso: 1, arm: .6, leg: .7 };
export const COMBAT = {
  fullSpeed: 6.5,        // tip speed in m/s that gives full damage
  minSpeed: 1.9,         // slower than this only pushes
  maxPower: 1.35,        // cap on the speed bonus
  parryWindow: .24,      // seconds after raising your guard that count as a perfect parry
  disarmSpeed: 7.5,      // knocking an enemy weapon this fast can disarm
  kick: { reach: 1.5, push: 6.5, poise: 7, damage: 5, cooldown: .9 },
  player: { hp: 100, mana: 100, manaRegen: 9, focus: 100, focusDrain: 22, focusRegen: 3, focusOnKill: 22, focusOnParry: 12, slow: .35 },
};
