// Settings and loadout, kept in this browser
const KEY = 'shootout-v1', base = { ok: false, name: 'Player ' + (100 + Math.random() * 900 | 0), load: { pri: 'shotgun', sec: 'pistol', mel: 'machete', att: {} }, set: { gore: 2, sens: 1, aimSens: .7, fov: 78, volume: .8, quality: 2, snap: true, hold: true }, play: { mode: 'ffa', bots: 3, skill: 1 } };
let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
export const save = { ...base, ...s, load: { ...base.load, ...s.load }, set: { ...base.set, ...s.set }, play: { ...base.play, ...s.play } };
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
