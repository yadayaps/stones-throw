// The level, as solid boxes: [x, z, width, depth, bottom, top, material, colour]
// density: how much 'pierce' one metre of it uses up. Anything over 50 stops everything.
export const MATERIALS = { concrete: { density: 99, hit: 'stone' }, brick: { density: 99, hit: 'stone' }, wood: { density: 5, hit: 'wood' }, sheet: { density: 14, hit: 'metal' }, steel: { density: 99, hit: 'metal' } };
export const MAPS = {
  range: {
    name: 'Packing plant', size: 15, roof: [-15, -15, 15, 1.5], roofY: 5,   // the roofed part counts as indoors for sound
    boxes: [
      [0, -15.2, 31, .4, 0, 5.4, 'concrete', '#8b8f8c'], [-15.2, 0, .4, 31, 0, 5.4, 'concrete', '#858a88'], [15.2, 0, .4, 31, 0, 5.4, 'concrete', '#858a88'], [0, 15.2, 31, .4, 0, 3.4, 'brick', '#7d5548'],
      [-9.5, 1.5, 11, .3, 0, 5, 'brick', '#8a6152'], [9.5, 1.5, 11, .3, 0, 5, 'brick', '#8a6152'], [0, 1.5, 8, .3, 3, 5, 'brick', '#8a6152'],
      [-5, -5, .12, 5, 0, 2.3, 'wood', '#a98456'], [5.2, -6, 4.4, .07, 0, 2.3, 'sheet', '#6f8790'], [0, -10.5, 5, .12, 0, 1.25, 'wood', '#a98456'],
      [-10.5, -10, 1.3, 1.3, 0, 1.3, 'wood', '#9a7448'], [-9.1, -10.2, 1.1, 1.1, 0, 1.1, 'wood', '#a98456'], [-10.3, -10, .9, .9, 1.3, 2.2, 'wood', '#a98456'], [10.5, -11, 1.3, 1.3, 0, 1.3, 'wood', '#9a7448'],
      [9.5, -1.2, 2.4, 1.1, 0, .95, 'steel', '#56616b'], [-11, -2, 1.1, 2.6, 0, .95, 'steel', '#56616b'],
      [-7, 8, 5, 2.2, 0, 2.3, 'steel', '#3f6a78'], [7.5, 9.5, 2.2, 5, 0, 2.3, 'steel', '#a3552f'], [1, 6.5, 3, .5, 0, 1, 'concrete', '#9a9d98'], [-1, 11.5, 3, .5, 0, 1, 'concrete', '#9a9d98'], [-12, 12.4, 1.2, 1.2, 0, 1.2, 'wood', '#a98456'],
      [0, -6.75, 30.8, 16.9, 5, 5.2, 'steel', '#4d565c'],
      [-4.2, -14.2, .5, .5, 0, 5, 'concrete', '#9a9d98'], [4.2, -14.2, .5, .5, 0, 5, 'concrete', '#9a9d98'],
    ],
    spawns: [[-12, -13, 2.4], [12, -13, -2.4], [-13, 4, 1.6], [13, 4, -1.6], [-12.5, 14, .7], [12, 14, -.7], [0, 13.5, 0], [0, -13, 3.14]],
    dummy: [0, -4, Math.PI],
  },
};
