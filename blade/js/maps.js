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
  monastery: {
    name: 'Highreed Monastery', line: 'Terraces on a cliff. There are no railings, so a good push ends a fight.', sound: 'wind', dome: '#c46f4a', bounds: [-14, -19, 14, 13], start: [0, 10, 0], rack: [-5.6, 11.2, Math.PI / 2], rack2: 1,
    light: { sky: '#f2cdb0', ground: '#5a4a52', amb: 1.25, sun: '#ffb27a', power: 3.2, at: [13, 9, 5], fog: ['#e0a07c', 24, 130] },
    build({ box, deco, stoneDeco, torch, spawn, patrol, prop, stairs, mesh, group }) {
      const A = '#b7a58e', B = '#a08e7a', R = '#8f4a36', W = '#cdbda4';
      box(0, 8, 15, 9, -9, 0, A); box(0, -3, 20, 11, -9, 1.68, B); box(-4.5, -13.5, 11, 9, -9, 3.36, A); box(8.2, -14, 6.4, 6.4, -9, 3.36, A); box(3, -14, 4.2, 1.7, 3.06, 3.36, '#6a4a34');   // lower court, cloister, upper hall, bell rock, plank bridge
      stairs(-3.6, 5.3, 3, 6, [0, -1], 0, W); stairs(5.2, 5.3, 2.4, 6, [0, -1], 0, W); stairs(-6, -6.05, 3, 6, [0, -1], 1.68, W);
      // Cloister arcade
      for (const x of [-9, -6, -3, 3, 6, 9]) { box(x, 1.7, .5, .5, 1.68, 4.5, W, { wall: true }); stoneDeco(GEO.box, W, [x, 4.5, 1.7], [.8, .22, .8]); } stoneDeco(GEO.box, R, [-6, 4.85, 1.7], [7.6, .3, 1.7], [.14, 0, 0]); stoneDeco(GEO.box, R, [6, 4.85, 1.7], [7.6, .3, 1.7], [.14, 0, 0]);
      box(0, -3.4, 2.2, 2.2, 1.68, 2.3, W); deco(GEO.tube, '#56616b', [0, 2.34, -3.4], [.8, .06, .8]); box(-9.3, -4.6, 1, 4.4, 1.68, 2.7, B); box(8.8, -6, 1.6, 1.2, 1.68, 2.9, B);
      // Hall with a doorway at the front
      box(-4.5, -17.6, 11, .6, 3.36, 7.4, W, { wall: true }); box(-9.7, -13.5, .6, 8.4, 3.36, 7.4, W, { wall: true }); for (const x of [-8.6, -.2]) box(x, -9.6, .6, .6, 3.36, 7.4, W, { wall: true }); box(-2, -9.5, 2.6, .5, 3.36, 4.5, B); stoneDeco(GEO.box, R, [-4.5, 7.7, -13.6], [12.2, .4, 9.6], [0, 0, 0]); stoneDeco(GEO.box, R, [-4.5, 8.2, -13.6], [9, .7, 6.4]); box(-7.6, -14.5, 1, 1, 3.36, 4.4, B); box(-2.4, -15.6, 2.8, 1, 3.36, 4.2, '#6a4a34');
      // Bell frame
      for (const x of [6.4, 10]) box(x, -14, .4, .4, 3.36, 6.8, '#6a4a34', { wall: true }); stoneDeco(GEO.box, '#6a4a34', [8.2, 6.85, -14], [4.4, .35, .4]); deco(GEO.cone, '#a9812f', [8.2, 5.9, -14], [.62, 1.1, .62]); deco(GEO.ring, '#c9a24a', [8.2, 5.37, -14], [.62, .62, .9], [Math.PI / 2, 0, 0]);
      // Cliff, distant peaks and pines
      for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28, r = rand(9, 15); deco(GEO.rock, pick(['#7d6a5e', '#6c5b52', '#8a7566']), [Math.cos(a) * r, rand(-16, -7), Math.sin(a) * r - 3], [rand(3, 5.5), rand(4, 8), rand(3, 5.5)], [rand(0, 3), rand(0, 3), 0]); } const far = mat('#a8705c', 1), far2 = mat('#c48a6c', 1); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + .2, r = rand(75, 120); mesh(GEO.cone, i % 2 ? far : far2, [Math.cos(a) * r, rand(-28, -14), Math.sin(a) * r], [rand(22, 38), rand(34, 62), rand(22, 38)], [0, rand(0, 3), 0], false); }
      for (const [x, z, y] of [[-6.6, 11.4, 0], [6.6, 5.2, 0], [9, 1, 1.68], [-9.2, .6, 1.68]]) { deco(GEO.tube, '#4a3526', [x, y + .5, z], [.09, 1, .09]); for (let k = 0; k < 3; k++) deco(GEO.cone, '#3f5a3a', [x, y + 1.3 + k * .6, z], [.75 - k * .18, 1, .75 - k * .18]); }
      for (const [x, y, z] of [[-9, 3.4, 1.4], [9, 3.4, 1.4], [-3, 3.4, 1.4], [3, 3.4, 1.4], [-8.6, 5.6, -9.2], [-.2, 5.6, -9.2], [-4.5, 5.6, -17.2]]) torch(x, y, z);
      for (const p of [[-4, -4], [5, -4], [0, -6.5], [-4.5, -13], [-6.8, -11.6], [8.2, -12.4], [7.5, -1], [-7.5, -1]]) spawn(...p); patrol([-5, -3], [5, -3], [0, 0], [-4.5, -12.5], [8, -12.2], [0, -7]);
      prop('barrel', 6, 10.5); prop('barrel', -7.8, -1.6, 1.68); prop('crate', 7.6, -3, 1.68); prop('barrel', -8.4, -12, 3.36); prop('crate', 5, 11, 0);
    } },
  mine: {
    name: 'The Singing Mine', line: 'Crystal tunnels that run down to something old.', sound: 'cave', bounds: [-12, -72, 12, 8], start: [0, 5.5, 0], rack: [-5.8, 5, Math.PI / 2], dungeon: true,
    light: { sky: '#b4cfe6', ground: '#6a5a86', amb: 3.1, sun: '#c4d4ff', power: 1.5, bright: 2.4, at: [4, 14, 5], fog: ['#1f2a40', 12, 52], lamp: '#8fd8ff' },
    // Each room: where its gate is, who is inside, and where the chest stands
    rooms: [{ z: 8, gate: -7.5, foes: ['brawler', 'swordsman'], chest: [5.4, -5.2] }, { z: -11.5, gate: -26.5, foes: ['guard', 'archer', 'swordsman', 'archer'], chest: [-8.6, -24.6, 1.4] }, { z: -30.5, gate: -44.5, foes: ['mage', 'knight', 'brawler', 'brawler', 'mage'], chest: [7.8, -42.6] }, { z: -48.5, gate: null, foes: ['boss'], chest: [0, -69.5] }],
    build({ box, deco, stoneDeco, torch, spawn, patrol, prop, glow, mesh, stairs, m }) {
      const A = '#8a86a4', B = '#767292', F = '#9391b0', wl = { wall: true }, C = ['#5fe3d0', '#8f7bff', '#ff7bc8']; box(0, -32, 26, 84, -2, 0, F); mesh(GEO.box, mat('#4a4562', 1), [0, 6.6, -32], [26, .6, 84], [0, 0, 0], false);
      const room = (x0, x1, z0, z1) => { box(x0 - .8, (z0 + z1) / 2, 1.6, z0 - z1 + 3, 0, 6.4, A, wl); box(x1 + .8, (z0 + z1) / 2, 1.6, z0 - z1 + 3, 0, 6.4, A, wl); }, front = (z, x0, x1, gap) => { for (const s of [-1, 1]) { const e = s < 0 ? x0 : x1, w = Math.abs(e) - gap; box(s * (gap + w / 2), z, w, 1, 0, 6.4, B, wl); } stoneDeco(GEO.box, B, [0, 5, z], [gap * 2, 2.8, 1]); };
      room(-7, 7, 7, -7); box(0, 7.6, 15, 1, 0, 6.4, B, wl); front(-7.5, -7, 7, 1.5); room(-1.9, 1.9, -8.5, -11); front(-11.5, -10, 10, 1.5); room(-10, 10, -12, -26); front(-26.5, -10, 10, 1.5); room(-1.9, 1.9, -27.5, -30); front(-30.5, -10, 10, 1.5); room(-10, 10, -31, -44); front(-44.5, -10, 10, 1.5); room(-1.9, 1.9, -45.5, -48); front(-48.5, -11, 11, 1.5); room(-11, 11, -49, -71); box(0, -71.5, 24, 1, 0, 6.4, B, wl);
      // Room two has a ledge with steps, room three is broken up by pillars, the last is open with a dais
      box(-8.3, -20.5, 3.4, 11, 0, 1.4, F); stairs(-5.97, -17, 2, 4, [-1, 0], 0, '#a5a2c2', .28, .42); box(6.5, -18, 1.6, 1.6, 0, 1.2, B); box(3.6, -22.4, 2.6, .7, 0, 1, B); for (const [x, z] of [[-5, -34.5], [5, -35], [-4.6, -40.5], [4.4, -40]]) { box(x, z, 1.3, 1.3, 0, 6.4, A, wl); } box(0, -37.5, 2.6, 2.6, 0, .45, F); box(0, -62, 8, 6, 0, .4, '#a5a2c2'); for (const [x, z] of [[-7.5, -54], [7.5, -54], [-7.5, -66], [7.5, -66]]) box(x, z, 1.5, 1.5, 0, 6.4, A, wl);
      for (let i = 0; i < 90; i++) { const z = rand(-71, 6), big = z < -49 || z > -26.5 && z < -12 || z > -44 && z < -31, w = z < -49 ? 10.7 : big ? 9.7 : z > -7 ? 6.7 : 1.7, s = pick([-1, 1]), c = C[i % 7 === 0 ? 2 : i % 2], h = rand(.3, 1.3), up = Math.random() < .55; mesh(GEO.spike, CR(c), up ? [s * (w - rand(0, .35)), h * .4, z] : [s * w, rand(1, 5), z], [h * .22, h, h * .22], up ? [rand(-.3, .3), rand(0, 3), s * rand(.1, .5)] : [rand(-.3, .3), 0, s * rand(1.1, 1.9)], false); } for (let i = 0; i < 40; i++) deco(GEO.spike, pick(['#3a364a', '#4a4659']), [rand(-9, 9), 5.7, rand(-70, 5)], [rand(.15, .4), rand(.8, 2), rand(.15, .4)], [Math.PI, 0, 0]);
      for (const z of [3, -3, -15, -23, -34, -41, -53, -60, -67]) for (const s of [-1, 1]) m.lights.push(V(s * (z < -49 ? 9 : z > -7 ? 5.6 : 8.2), 2.6, z)); for (const [x, z] of [[-6.8, 1], [6.8, -3], [-1.8, -9.5], [1.8, -29], [-1.8, -46.5]]) torch(x, 2.5, z);
      const sp = [[[-3, -4], [3, -3.5]], [[3, -21], [-8, -19], [-1, -23], [8, -23.5]], [[0, -41.5], [-2, -38], [6.8, -37], [-7, -37.5], [7, -42]], [[0, -62], [-5, -58], [5, -58], [-6, -64], [6, -64]]]; m.roomSpawns = sp; for (const r of sp) for (const p of r) spawn(...p); patrol([0, 0], [0, -16], [0, -33], [0, -55], [4, -5], [6, -24]);
      prop('barrel', 5.8, 3.5); prop('crate', -6, -5.5); prop('barrel', 8.6, -14); prop('crate', 9, -15.2); prop('barrel', 2, -25); prop('barrel', -8.6, -32.5); prop('crate', 8.6, -32.4); prop('barrel', -9, -43); prop('barrel', 9.5, -51); prop('barrel', -9.5, -51); prop('crate', 9.6, -69);
    } },
};
import * as THREE from 'three'; const crm = {}; const CR = c => crm[c] ||= new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .15, metalness: .1, flatShading: true });
