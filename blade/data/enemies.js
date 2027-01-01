// ENEMY STATS. armor: hard 0..1 is how much it stops, hp is how much blunt force breaks it.
// skill multiplies block and parry chances. morale: below 35 they back off, below 15 they run.
export const ENEMIES = {
  swordsman: { name: 'Swordsman', hp: 75, size: 1, speed: 2.5, weapons: ['longsword'], off: null, skill: 1, aggression: 1, morale: 80, poise: 1.1, damage: 1, xp: 12,
    look: { top: '#5a2f2a', legs: '#3b3328', kind: 'leather' }, armor: { head: [0, 0], torso: [.25, 40], arm: [0, 0], leg: [0, 0] } },
};
