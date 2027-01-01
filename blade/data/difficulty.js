// DIFFICULTY changes how enemies think, not just how tough they are.
// react     seconds before they respond to what you do
// block     base chance to block an attack they saw coming
// adapt     how quickly they learn a move you repeat
// attackers how many may attack at the same moment
// feint     chance to fake an attack
// punish    chance to strike when you miss
// windup    length of their wind-up (longer is easier to read)
// gap       pause between attacks
export const DIFFICULTY = {
  easy: { name: 'Squire', react: .3, block: .25, adapt: .25, attackers: 1, feint: 0, punish: .2, dodge: .2, windup: 1.3, gap: 1.4, damage: .6, sight: .8 },
  normal: { name: 'Knight', react: .17, block: .5, adapt: .5, attackers: 2, feint: .14, punish: .5, dodge: .45, windup: 1, gap: .8, damage: 1, sight: 1 },
  hard: { name: 'Warlord', react: .1, block: .68, adapt: .8, attackers: 3, feint: .28, punish: .8, dodge: .7, windup: .8, gap: .45, damage: 1.25, sight: 1.15 },
};
