// Saved progress, loadout and settings, kept in this browser.
const KEY = 'blade-and-spell-v1';
export const DEFAULTS = {
  xp: 0, points: 0, skills: {}, temper: {}, best: {}, clears: 0, loadout: { hipR: 'longsword', hipL: null, backR: 'shield', backL: null }, spell: 'fire',
  set: { difficulty: 'normal', gore: 2, master: 80, effects: 100, ambience: 60, quality: 'auto', fov: 75, sens: 100, invert: false, turn: 'snap', vignette: true, move: 'smooth', grip: 'hold', lefty: false, height: 0, shake: true, assist: true, keys: {} },
};
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge({ ...(a[k] || {}) }, b[k]) : b[k]; return a; };
export const save = merge(structuredClone(DEFAULTS), (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } }
export function wipeSave() { const s = save.set; for (const k in save) delete save[k]; Object.assign(save, structuredClone(DEFAULTS), { set: s }); store(); }
export const levelOf = xp => Math.floor(Math.sqrt(xp / 40)), xpFor = l => l * l * 40;
