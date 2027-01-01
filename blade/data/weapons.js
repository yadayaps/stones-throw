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
// head    fraction of the length where the striking head starts; hits below it are only the shaft
// parry   makes the perfect-parry window longer
// stack   how many you carry;  magic  multiplies spell power while held
// sound   pitch in Hz, ring in seconds, body = low thump 0..1
export const WEAPONS = {
  dagger: { name: 'Dagger', kind: 'blade', weight: .45, length: .42, zone: [.15, 1], slash: 13, pierce: 27, blunt: 3, poise: 1.8, swing: .3, hands: 1, slot: 'hip', flight: 'point', sound: { pitch: 2500, ring: .25, body: .1 } },
  shortsword: { name: 'Shortsword', kind: 'blade', weight: 1, length: .74, zone: [.13, 1], slash: 18, pierce: 24, blunt: 5, poise: 3.2, swing: .4, hands: 1, slot: 'hip', flight: 'spin', sound: { pitch: 1900, ring: .35, body: .25 } },
  longsword: { name: 'Longsword', kind: 'blade', weight: 1.5, length: 1.05, zone: [.12, 1], slash: 22, pierce: 24, blunt: 8, poise: 4.5, swing: .5, hands: 1.5, slot: 'hip', flight: 'spin', sound: { pitch: 1500, ring: .45, body: .4 } },
  greatsword: { name: 'Greatsword', kind: 'blade', weight: 3.1, length: 1.4, zone: [.14, 1], slash: 34, pierce: 29, blunt: 14, poise: 8, swing: .72, hands: 2, slot: 'back', flight: 'spin', sound: { pitch: 980, ring: .65, body: .7 } },
  axe: { name: 'Axe', kind: 'blade', weight: 1.5, length: .68, zone: [.1, 1], head: .68, slash: 27, pierce: 0, blunt: 11, poise: 5.5, swing: .48, hands: 1, slot: 'hip', flight: 'spin', sound: { pitch: 1050, ring: .2, body: .6 } },
  battleaxe: { name: 'Battle axe', kind: 'blade', weight: 3.3, length: 1.15, zone: [.1, 1], head: .74, slash: 40, pierce: 0, blunt: 17, poise: 9, swing: .78, hands: 2, slot: 'back', flight: 'spin', sound: { pitch: 760, ring: .3, body: .85 } },
  mace: { name: 'Mace', kind: 'blunt', weight: 1.9, length: .7, zone: [.1, 1], head: .74, slash: 0, pierce: 0, blunt: 24, poise: 8, swing: .5, hands: 1, slot: 'hip', flight: 'spin', sound: { pitch: 640, ring: .2, body: .9 } },
  warhammer: { name: 'Warhammer', kind: 'blunt', weight: 4, length: 1.15, zone: [.1, 1], head: .78, slash: 0, pierce: 0, blunt: 40, poise: 13, swing: .88, hands: 2, slot: 'back', flight: 'tumble', sound: { pitch: 430, ring: .3, body: 1 } },
  spear: { name: 'Spear', kind: 'blade', weight: 1.7, length: 1.5, zone: [.1, 1], head: .82, slash: 11, pierce: 34, blunt: 8, poise: 4, swing: .46, hands: 1.5, slot: 'back', flight: 'point', grip: .5, sound: { pitch: 1700, ring: .25, body: .4 } },
  halberd: { name: 'Halberd', kind: 'blade', weight: 3.2, length: 1.6, zone: [.1, 1], head: .74, slash: 36, pierce: 32, blunt: 12, poise: 8, swing: .8, hands: 2, slot: 'back', flight: 'tumble', grip: .5, sound: { pitch: 880, ring: .4, body: .7 } },
  staff: { name: 'Staff', kind: 'blunt', weight: 1.3, length: 1.05, zone: [0, 1], slash: 0, pierce: 0, blunt: 15, poise: 5, swing: .42, hands: 1.5, slot: 'back', flight: 'tumble', grip: .5, magic: 1.25, sound: { pitch: 330, ring: .15, body: .6 } },
  bow: { name: 'Bow', kind: 'bow', weight: .8, length: .2, zone: [0, 1], slash: 0, pierce: 30, blunt: 4, poise: 3, swing: .5, hands: 2, slot: 'back', flight: 'tumble', draw: .75, arrow: 30, sound: { pitch: 500, ring: .1, body: .3 } },
  knives: { name: 'Throwing knives', kind: 'blade', weight: .25, length: .28, zone: [.2, 1], slash: 8, pierce: 26, blunt: 2, poise: 1.5, swing: .26, hands: 1, slot: 'hip', flight: 'point', stack: 6, sound: { pitch: 3000, ring: .2, body: .05 } },
  buckler: { name: 'Buckler', kind: 'shield', weight: 1.3, length: .1, radius: .22, zone: [0, 1], slash: 0, pierce: 0, blunt: 11, poise: 6, swing: .32, hands: 1, slot: 'hip', flight: 'tumble', parry: 1.5, sound: { pitch: 720, ring: .3, body: .5 } },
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
