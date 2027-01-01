// SPELL STATS. tap = quick cast, charge = held until full (power goes from 1 to 'charged').
export const SPELLS = {
  fire: { name: 'Fire', color: '#ff8a2a', mana: 16, chargeTime: .9, charged: 2.1, damage: 16, speed: 15, radius: 1.3, push: 4, burn: 4, burnDps: 7, infuseDamage: 7, infuseTime: 1, help: 'Throws a fireball. Burning enemies lose health and nerve.' },
  storm: { name: 'Storm', color: '#a9c8ff', mana: 20, chargeTime: .8, charged: 1.9, damage: 15, range: 13, jumps: 2, jumpRange: 4, stun: .9, wet: 1.6, infuseDamage: 5, infuseTime: 1, help: 'Lightning that jumps between enemies and stuns them. Water carries it further.' },
  frost: { name: 'Frost', color: '#9fe6ff', mana: 17, chargeTime: .9, charged: 2, damage: 8, speed: 13, radius: 1.5, chill: .55, freeze: 3.2, shatter: 130, infuseTime: 1, help: 'Slows, then freezes solid. Hit a frozen enemy with something blunt to shatter them.' },
  force: { name: 'Force', color: '#d9c8ff', mana: 14, chargeTime: .7, charged: 1.6, damage: 6, range: 6, push: 9, lift: 11, throwSpeed: 14, slam: 5, infuseTime: 1, help: 'Tap to push. Hold while aiming at someone or something to pull it in and lift it, then let go to throw.' },
  shadow: { name: 'Shadow', color: '#9a6bff', mana: 18, chargeTime: .7, charged: 1, damage: 0, range: 7, ambush: 2.5, decoy: 6, drain: 5, infuseTime: 1, help: 'Tap to step through shadow; your next hit does double damage. Charge to leave a decoy.' },
};
export const INFUSE = { time: 14, mana: 25 };
// Combos: what happens when two things meet. bonus is extra damage.
export const COMBOS = { overload: { name: 'Overload', bonus: 26, radius: 2.4 }, thermal: { name: 'Thermal shock', bonus: 34 }, steam: { name: 'Steam', bonus: 8, blind: 2.5 }, conduct: { name: 'Conducted' }, shatter: { name: 'Shattered' } };
