// Every sound is generated here, so nothing is sampled from anywhere else.
import { S, clamp, rand, camera, V } from './core.js';
import { save } from './save.js';
let ac, master, amb, rev; const noiseBuf = {};
export function audio() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); amb = ac.createGain(); const c = ac.createDynamicsCompressor(); master.connect(c); amb.connect(c); c.connect(ac.destination);
      const n = ac.sampleRate * 1.4 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } rev = ac.createConvolver(); rev.buffer = b; const g = ac.createGain(); g.gain.value = .16; rev.connect(g).connect(c); volumes(); }
    ac.resume();
  } catch { }
}
export function volumes() { if (!ac) return; const m = save.set.master / 100; master.gain.value = m * save.set.effects / 100; amb.gain.value = m * save.set.ambience / 100 * .5; }
const ear = V(), rel = V();
function out(at) { const g = ac.createGain(), p = ac.createStereoPanner(); let v = 1; if (at) { camera.getWorldPosition(ear); rel.copy(at).sub(ear); const d = rel.length(); v = 1 / (1 + d * .16); rel.applyQuaternion(camera.getWorldQuaternion(camera.userData.q ||= camera.quaternion.clone()).invert()); p.pan.value = clamp(rel.x / Math.max(1, d), -1, 1) * .8; } g.gain.value = v; g.connect(p); p.connect(master); p.connect(rev); return g; }
function noise(o, freq, dur, vol, type = 'lowpass', q = .7) { const k = dur.toFixed(2); if (!noiseBuf[k]) { const n = ac.sampleRate * dur | 0, b = noiseBuf[k] = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf[k]; s.playbackRate.value = rand(.9, 1.1) * (S.scale < 1 ? .7 : 1); f.type = type; f.Q.value = q; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(o); s.start(); }
function tone(o, f0, f1, dur, vol, wave = 'sine', delay = 0) { const t = ac.currentTime + delay, s = ac.createOscillator(), g = ac.createGain(), k = S.scale < 1 ? .75 : 1; s.type = wave; s.frequency.setValueAtTime(f0 * k, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(g).connect(o); s.start(t); s.stop(t + dur); }
const live = f => (...a) => { if (ac && ac.state === 'running') f(...a); };
export const sfx = {
  swing: live((w, at, k = 1) => noise(out(at), 1500 / (.6 + w.weight * .45), .14 + w.weight * .05, .22 * k, 'bandpass', 1.2)),
  flesh: live((w, at, k, cut) => { const o = out(at); noise(o, cut ? 3200 : 650, .14, .5 * k, cut ? 'highpass' : 'lowpass'); tone(o, 150 + w.sound.body * 20, 55, .16, .5 * k * (.4 + w.sound.body)); if (cut) noise(o, 500, .2, .45 * k); }),
  armor: live((w, at, k) => { const o = out(at), p = w.sound.pitch; noise(o, 2600, .07, .4 * k, 'highpass'); tone(o, p * .8, p * .78, w.sound.ring * .6, .16 * k, 'triangle'); tone(o, p * 1.93, p * 1.9, w.sound.ring * .4, .1 * k); tone(o, 130, 60, .14, .5 * k * w.sound.body); }),
  clash: live((w, at, k = 1) => { const o = out(at), p = w.sound.pitch * rand(.94, 1.06); noise(o, 5200, .07, .4 * k, 'highpass'); tone(o, p, p * .985, w.sound.ring, .2 * k, 'triangle'); tone(o, p * 1.51, p * 1.49, w.sound.ring * .8, .13 * k); tone(o, p * 2.74, p * 2.7, w.sound.ring * .6, .09 * k); tone(o, 170, 70, .1, .35 * k * w.sound.body); }),
  parry: live(at => { const o = out(at); tone(o, 2100, 2080, .7, .22, 'triangle'); tone(o, 3160, 3130, .6, .14); noise(o, 6000, .1, .4, 'highpass'); }),
  wood: live((at, k = 1) => { const o = out(at); noise(o, 900, .09, .6 * k); tone(o, 210, 120, .12, .4 * k, 'triangle'); }),
  breakA: live(at => { const o = out(at); noise(o, 1800, .35, .7, 'highpass'); for (let i = 0; i < 4; i++) tone(o, rand(500, 1400), rand(300, 700), .3, .1, 'triangle', i * .04); }),
  step: live((at, wet, k = 1) => noise(out(at), wet ? 1400 : 420, wet ? .2 : .08, (wet ? .14 : .16) * k, wet ? 'bandpass' : 'lowpass')),
  splash: live((at, k = 1) => noise(out(at), 1100, .4, .4 * k, 'bandpass', .5)),
  hurt: live(() => { const o = out(); noise(o, 420, .22, .9); tone(o, 120, 50, .25, .7); }),
  kick: live(at => { const o = out(at); noise(o, 320, .16, .9); tone(o, 110, 45, .2, .8); }),
  fire: live((at, k = 1) => { const o = out(at); noise(o, 800, .5, .55 * k); tone(o, 190, 70, .4, .3 * k, 'sawtooth'); }), boom: live((at, k = 1) => { const o = out(at); noise(o, 380, .7, 1 * k); tone(o, 90, 30, .6, .8 * k); }),
  storm: live(at => { const o = out(at); noise(o, 5200, .3, .5, 'highpass'); tone(o, 1500, 160, .24, .18, 'sawtooth'); tone(o, 70, 35, .5, .5, 'triangle', .04); }),
  frost: live((at, k = 1) => { const o = out(at); noise(o, 4200, .4, .25 * k, 'bandpass', 3); for (let i = 0; i < 4; i++) tone(o, rand(1700, 3800), rand(1500, 3000), .35, .05 * k, 'sine', i * .05); }), shatter: live(at => { const o = out(at); noise(o, 3800, .5, .9, 'highpass'); for (let i = 0; i < 9; i++) tone(o, rand(1200, 5200), rand(900, 3000), rand(.15, .6), .07, 'triangle', rand(0, .12)); tone(o, 140, 50, .3, .6); }),
  force: live((at, k = 1) => { const o = out(at); noise(o, 240, .5, 1 * k); tone(o, 160, 40, .5, .6 * k); }), shadow: live(at => { const o = out(at); tone(o, 90, 620, .22, .25); noise(o, 700, .35, .35, 'bandpass', 4); tone(o, 310, 60, .5, .22, 'sine', .12); }),
  charge: live(k => tone(out(), 180 + k * 320, 190 + k * 360, .12, .05, 'triangle')), full: live(() => { const o = out(); tone(o, 660, 990, .2, .14, 'triangle'); }), fizzle: live(() => tone(out(), 240, 120, .18, .2, 'square')),
  bow: live((at, k = 1) => { const o = out(at); tone(o, 190, 95, .16, .4 * k, 'triangle'); noise(o, 2400, .1, .25 * k, 'bandpass'); }), creak: live(() => noise(out(), 620, .1, .1, 'bandpass', 9)), thunk: live(at => { const o = out(at); noise(o, 1400, .05, .5); tone(o, 260, 140, .09, .35, 'triangle'); }),
  focus: live(on => tone(out(), on ? 420 : 130, on ? 110 : 420, .45, .3)), ui: live(() => tone(out(), 520, 700, .06, .1, 'triangle')), good: live(() => [523, 659, 784].forEach((f, i) => tone(out(), f, f, .35, .13, 'triangle', i * .09))), bad: live(() => [330, 262, 196].forEach((f, i) => tone(out(), f, f * .98, .5, .16, 'triangle', i * .16))), loot: live(at => [880, 1175, 1568].forEach((f, i) => tone(out(at), f, f, .3, .1, 'sine', i * .06))), alert: live(at => tone(out(at), 300, 430, .14, .16, 'sawtooth')), bell: live(at => { const o = out(at); for (const [m, v] of [[1, .4], [2.02, .2], [2.74, .15], [4.1, .08]]) tone(o, 110 * m, 109 * m, 2.6, v); }),
  voice: live((at, k = 1, pitch = 1) => { const o = out(at), f = rand(120, 170) * pitch; tone(o, f * 1.5, f * .8, .28, .2 * k, 'sawtooth'); noise(o, 900, .2, .16 * k, 'bandpass', 2); }),
};
// Slow generated ambience: a wandering low chord plus wind, water or dripping for each map
let bed = null, next = 0;
export function ambience(kind) { if (!ac) return; bed?.stop(); bed = null; const n = ac.sampleRate * 4 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 6 * Math.min(1, i / 8000, (n - i) / 8000); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = { water: 700, wind: 420, cave: 160 }[kind] || 300; f.Q.value = .5; g.gain.value = .5; s.connect(f).connect(g).connect(amb); s.start(); bed = s; }
const SCALE = [0, 2, 3, 5, 7, 8, 10];
export function music(fight) { if (!ac || ac.state !== 'running' || ac.currentTime < next || !save.set.ambience) return; const beat = fight ? .5 : 1.6; next = ac.currentTime + beat * (fight ? 1 : rand(1, 2)); const f = 73.4 * 2 ** ((SCALE[Math.random() * 7 | 0] + (Math.random() < .3 ? 12 : 0)) / 12), play = (fr, dur, v, w) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = w; o.frequency.value = fr; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.4, dur * .3)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(amb); g.connect(rev); o.start(t); o.stop(t + dur); }; play(f, fight ? 1 : 4.5, .22, 'triangle'); play(f * 1.5, fight ? .8 : 4, .1, 'sine'); if (fight) play(55, .28, .5, 'sine'); }
