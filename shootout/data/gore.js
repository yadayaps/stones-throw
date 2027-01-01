// GORE RULES. The server uses these to decide what comes off; the look of it is set in LOOK below.
// hp     how much a body zone takes before it gives way
// hurt   how much of the damage counts against the person's 100 health
export const ZONES = {
  head: { hp: 42, hurt: 2.6 }, neck: { hp: 38, hurt: 2 }, chest: { hp: 150, hurt: 1 }, belly: { hp: 120, hurt: .9 },
  uArm: { hp: 52, hurt: .5 }, fArm: { hp: 42, hurt: .42 }, hand: { hp: 24, hurt: .3 }, thigh: { hp: 74, hurt: .65 }, shin: { hp: 55, hurt: .5 }, foot: { hp: 30, hurt: .35 },
};
export const RULES = {
  burstHead: 58,     // damage to the head from one shot that blows it apart
  tearLimb: 44,      // damage to a limb from one shot that rips it off
  tearRange: 9,      // beyond this many metres, pellets break bones but don't rip
  tornLength: .26,   // share of a limb destroyed where it was ripped
  bisect: 95,        // damage from one hit that parts the body at the waist
  deadEasier: 1.5,   // dead bodies come apart this much more easily
  glance: .35,       // a blade running along a limb instead of across it keeps this much power
  cutLoss: .62,      // power a blade keeps after going right through something
  bleedOut: 5,       // health lost per second for each missing limb
  guts: 70,          // total belly damage that spills the guts
  ribs: 55,          // total chest damage that exposes the ribs
};
export const LIMITS = { awake: 10, bodies: 22, chunks: 90, gutsRopes: 6, decals: 1400, drops: 420, detailRange: 16 };   // frozen first, then the oldest removed
export const LOOK = { blood: '#6d0705', bloodWet: '#8c0a07', muscle: '#8e1713', fat: '#d9a65a', bone: '#e6dcc0', brain: '#b9837b', guts: '#b0524a', skinTear: '#5c0d0a' };
