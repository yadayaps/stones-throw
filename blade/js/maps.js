// MAP LAYOUTS. box(x, z, width, depth, bottom, top, colour, options) makes something solid.
import { GEO, V, mat, rand, pick } from './core.js';
export const MAPS = {
  arena: {
    name: 'The Drowned Ring', line: 'A flooded arena with dry stone islands. Water slows you down and carries lightning.', sound: 'water', water: .22, waterSize: [46, 46], dome: '#3f6f86', bounds: [-13, -13, 13, 13], start: [0, 9.2, 0], rack: [3.6, 9.9, Math.PI],
    light: { sky: '#cfe6ea', ground: '#3d4a44', amb: 1.45, sun: '#ffe2b4', power: 2.9, at: [-9, 14, 6], fog: ['#9fb9b6', 18, 75] },
    build({ box, deco, stoneDeco, torch, spawn, patrol, prop, glow }) {
      box(0, 0, 30, 30, -2, 0, '#5f6a5c');
      // Ring wall in sixteen pieces, tall enough that nobody climbs out
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = Math.cos(a) * 13.6, z = Math.sin(a) * 13.6; box(x, z, 4.1, 4.1, -1, 3.4, i % 2 ? '#8b8f84' : '#979a8d', { wall: true }); if (i % 3 === 0) { stoneDeco(GEO.tube, '#a3a596', [Math.cos(a) * 12, 4.6, Math.sin(a) * 12], [.35, 2.6, .35]); stoneDeco(GEO.box, '#8b8f84', [Math.cos(a) * 12, 6, Math.sin(a) * 12], [1, .35, 1]); } }
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + .13, x = Math.cos(a) * 17, z = Math.sin(a) * 17; stoneDeco(GEO.box, '#7c8177', [x, 4.2, z], [5, 2.4, 5], [0, -a, 0]); stoneDeco(GEO.box, '#70756c', [Math.cos(a) * 21, 6, Math.sin(a) * 21], [6, 4, 5], [0, -a, 0]); }
      // Centre dais, with steps on two sides
      box(0, 0, 5.4, 5.4, -1, .55, '#a8a592'); box(0, 3, 2.4, .7, -1, .3, '#a8a592'); box(0, -3, 2.4, .7, -1, .3, '#a8a592'); deco(GEO.ring, '#c9a24a', [0, .565, 0], [1.7, 1.7, .4], [Math.PI / 2, 0, 0]);
      // Islands
      for (const [x, z, w, d, h] of [[-6.5, 4.5, 3.4, 2.8, .4], [6.5, 4, 3, 3.4, .4], [-7, -4.5, 3, 3.4, .4], [6.5, -5, 3.6, 2.8, .4], [0, 9.6, 8, 3.2, .4], [0, -9.4, 6, 2.6, .4]]) box(x, z, w, d, -1, h, '#99978a');
      // Broken walls to climb, and pillars
      box(-9.2, -.5, 1.4, 3.4, -1, 1.9, '#8d8c80'); box(9.3, -.4, 1.4, 3, -1, 1.6, '#8d8c80'); box(9.3, 1.7, 1.2, 1.2, -1, .9, '#8d8c80');
      for (const [x, z, h] of [[-3.9, -6.6, 3.4], [3.9, -6.6, 1.3], [-3.9, 6.3, 2.2], [4, 6.6, 3.4]]) { box(x, z, .8, .8, -1, h, '#b0ae9f', h > 2.4 ? { wall: true } : {}); stoneDeco(GEO.box, '#9c9a8c', [x, .25, z], [1.15, .5, 1.15]); }
      deco(GEO.tube, '#a7a595', [-2.2, .35, -8], [.38, 3.4, .38], [0, .5, Math.PI / 2]);
      for (let i = 0; i < 34; i++) { const a = rand(0, 6.28), r = rand(4.5, 11); deco(GEO.cone, pick(['#5c7a48', '#6d8a4e']), [Math.cos(a) * r, .3, Math.sin(a) * r], [.05, rand(.5, .9), .05], [rand(-.2, .2), 0, rand(-.2, .2)]); }
      for (const a of [.4, 1.2, 1.95, 2.75, 3.55, 4.3, 5.1, 5.9]) torch(Math.cos(a) * 11.3, 2.3, Math.sin(a) * 11.3);
      for (const p of [[0, -9.4], [-7, -4.5], [6.5, -5], [-6.5, 4.5], [6.5, 4], [-3, -9.5], [3, -9.5], [0, 0]]) spawn(...p); patrol([0, -9], [-7, -4.5], [0, 0], [6.5, -5], [-6.5, 4], [6.5, 4]);
      for (const p of [[-7, 4.2], [6.9, 4.9], [6.2, -5.4], [-6.6, -5.3]]) prop('barrel', ...p, .4); prop('crate', -2.6, 9.6, .4); prop('crate', 2.5, -9.5, .4);
    } },
};
