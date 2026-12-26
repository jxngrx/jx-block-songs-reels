// Many places, at most five words in each: copy this one. The lines are original, not from a real song.
// Story: her red kite lands on his roof; he follows its string to the moon to bring it back.
import { PAL, ease, clamp } from 'voxel';
import { actor } from 'voxel/actor';
import * as kit from 'voxel/kit';
import { plan, stage } from 'voxel/scenes';

const say = (text, times) => { const words = text.split(' ').map((w, i) => ({ w, t: times[i] })); return { t: times[0], end: times.at(-1) + 0.4, words }; };
const LINES = [ // in a real video: import LINES from './words.json' with { type: 'json' }
  say('तेरी पतंग मेरी छत पे आई', [1.5, 1.95, 3.1, 3.5, 3.85, 4.15]),
  say('डोर पकड़ के चाँद तक जाएँ', [5.3, 5.75, 6.15, 7.3, 7.85, 8.2]),
  say('फिर दोनों घर लौट आएँ', [9.5, 9.95, 10.4, 10.8, 11.2]),
];
const P = plan(LINES);

const sky = (top, mid, low, o = {}) => ({ top, mid, low, sun: { dir: [-0.4, 0.7, 0.7], color: o.sun ?? '#ffe2c4', power: o.p ?? 0.8 }, sky: { color: o.fill ?? '#c4c8f0', power: 0.5 }, amb: 0.28, fog: o.fog ?? [30, 140], fogColor: low });
const DUSK = sky('#232c7a', '#b0628a', '#ef9a6c', { p: 1, sun: '#ffc590', fill: '#ffd9cc' });
const skies = [DUSK, sky('#2f78cc', '#92c4ea', '#e6f2f8', { p: 1, fill: '#e4f0ff' }), sky('#3a1a5c', '#a04a8c', '#f0a0a8', { fill: '#f0c8e0' }), sky('#04082a', '#1a2468', '#4c58a8'), DUSK];

export default {
  duration: P.at(-1).leave + 2.5, fps: 30,
  build(V) {
    const S = stage(V, P, { skies }), { W } = S;
    const HER = { who: 'her', outfit: 'kurta', main: '#e8980c', accent: '#1f8a78', flower: '#ff8fa8' }, HIM = { who: 'him', outfit: 'vest', main: '#2456b8', hairstyle: 'cap', capColor: '#39415c' };
    /** Pixel kite with a tail; sways on its own. */
    const kite = (parent, at, size = 1) => {
      const g = V.set(); parent.add(g); const it = [];
      for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (Math.abs(x) + Math.abs(y) <= 4) it.push({ p: [x * 0.2 * size, y * 0.2 * size, 0], s: 0.2 * size, c: x === 0 || y === 0 ? '#f2b84b' : '#d3202c' });
      for (let i = 0; i < 5; i++) it.push({ p: [(i % 2 ? 0.12 : -0.12) * size, (-1.1 - i * 0.22) * size, 0], s: [0.24 * size, 0.14 * size, 0.1 * size], c: i % 2 ? '#f2b84b' : '#d3202c' });
      V.blocks(it, { parent: g }); g.position.set(...at);
      V.on((t) => { const w = (Math.PI * 2 * t) / V.duration; g.rotation.z = 0.35 + Math.sin(w * 6) * 0.14; g.position.y = at[1] + Math.sin(w * 5) * 0.15; });
      return g;
    };
    const thread = (parent, a, b, n = 34) => V.blocks(Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return { p: a.map((v, j) => v + (b[j] - v) * k - (j === 1 ? Math.sin(k * Math.PI) * 0.7 : 0)), s: 0.06, c: '#fff4e0', glow: 0.6 }; }), { parent });

    // ----- 0 and 4: roofs at dusk; the last scene comes back here -----
    kit.floor(V, { w: 14, d: 12, at: [0, 0, 0], tile: 1.6, parent: W[0] });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.house(V, { at: [s * (10 + (i % 2) * 2), -7, -4 - i * 8], w: 7, h: 6 + i, d: 6, color: ['#8a5a6e', '#a35a4a', '#5e5484', '#4c6284'][i], seed: 9 + i + s, parent: W[0] });
    kit.wall(V, { at: [0, 0, -5.6], w: 14, h: 1.3, depth: 0.5, parent: W[0] }); kit.hills(V, { radius: 110, layers: ['#7a4a63', '#4a3568'], parent: W[0] });
    kit.lights(V, { a: [-7, 4.2, -5], b: [7, 4.2, -5], parent: W[0] }); V.lamp([0, 3.4, 3], { power: 14, dist: 12, parent: W[0] });
    const home = P[4].arrive - P[4].whip / 2; // the pair is together only when we come back
    kite(W[0], [2.1, 3.3, -1.5]);
    const him0 = actor(V, { ...HIM, parent: W[0] }), her0 = actor(V, { ...HER, parent: W[0] }), back = V.duration - 0.45;
    him0.play([{ t: 0, pos: [-1.6, 0, 0], yaw: 0.6, pose: 'reach', mood: 'smile' }, { t: home, cut: true, pos: [-0.75, 0, 0.5], yaw: 0.6, pose: 'offer', mood: 'laugh' }, { t: back, cut: true, pos: [-1.6, 0, 0], yaw: 0.6, pose: 'reach', mood: 'smile' }]);
    her0.play([{ t: 0, pos: [0.75, 0, 0.5], yaw: -0.6, pose: 'shy', mood: 'happy' }]); V.on((t) => { her0.root.visible = t >= home && t < back; });
    S.say(0, [[0], [1]], { 1: { color: PAL.red, scale: 1.4, in: 'drop' } }, { pos: [0, 6.1, -2], size: 1.25 });
    S.cam(0, [{ pos: [0, 7.5, 21], look: [0, 3.6, -2], push: 1.1, fov: 50 }, { t: 1.3, whip: 0.35, pos: [0.6, 2.5, 11.5], look: [0, 4.0, -1], push: 0.5, fov: 54, roll: 0.03 }]);

    // ----- 1: day, the kite stuck on his chimney -----
    kit.floor(V, { w: 16, d: 14, tile: 1.6, colors: ['#d98f6a', '#c67c58', '#e2a27c'], parent: W[1] });
    V.blocks([{ p: [2.3, 1.4, -2], s: [1.5, 2.8, 1.5], c: '#a35a4a' }, { p: [2.3, 2.95, -2], s: [1.9, 0.35, 1.9], c: '#e2b07c' }], { parent: W[1] }); kite(W[1], [2.3, 4.2, -1.6], 0.8);
    kit.clouds(V, { at: [0, 12, -50], box: [90, 16, 20], parent: W[1] }); kit.tree(V, { at: [-6.5, 0, -4], parent: W[1] });
    actor(V, { ...HIM, parent: W[1] }).play([{ t: 0, pos: [-0.4, 0, 0], yaw: 0.35, pose: 'lift', mood: 'laugh' }]);
    S.say(1, [[2, 3], [4, 5]], { 3: { color: PAL.red, scale: 1.4, in: 'drop' } }, { pos: [0, 7.0, -2.2], size: 1.0, color: PAL.navy, glow: 0 });
    S.cam(1, [{ pos: [-0.8, 1.6, 11.5], look: [0, 4.1, -1], push: 0.5, drift: [0.3, 0, 0], fov: 54 }]);

    // ----- 2: they climb the string over the hills -----
    kit.floor(V, { w: 22, d: 16, tile: 2, colors: ['#8a5a8c', '#7a4c80', '#9a6a98'], parent: W[2] }); kit.hills(V, { radius: 80, layers: ['#a04a7c', '#6a2f6a'], parent: W[2] }); kit.flowers(V, { w: 18, d: 10, at: [0, 0, -3], parent: W[2] });
    thread(W[2], [-1.6, 2.4, 0.3], [6, 9, -10]); kite(W[2], [3.0, 5.0, -4], 0.7);
    actor(V, { ...HIM, parent: W[2] }).play([{ t: 0, pos: [-1.6, 0, 0], yaw: 0.5, pose: 'reach', mood: 'smile' }]); actor(V, { ...HER, parent: W[2] }).play([{ t: 0, pos: [1.1, 0, 0.2], yaw: -0.3, pose: 'open', mood: 'happy' }]);
    S.say(2, [[0], [1, 2]], { 0: { color: PAL.gold, scale: 1.4 } }, { pos: [0, 6.5, -1.6], size: 1.0 });
    S.cam(2, [{ pos: [0.9, 1.5, 11], look: [0, 3.9, -1], push: 0.5, drift: [-0.3, 0, 0], fov: 54, roll: -0.04 }]);

    // ----- 3: sitting on the moon -----
    kit.stars(V, { parent: W[3] }); const crescent = [];
    for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) if (Math.hypot(x, y) < 11 && Math.hypot(x, y - 5) > 9.5) crescent.push({ p: [x * 0.32, y * 0.32 + 1.2, 0], s: [0.32, 0.32, 1.5], c: '#ffe6a8', glow: 0.95 });
    V.blocks(crescent, { parent: W[3] }); kite(W[3], [2.7, 3.6, 0.3], 0.55);
    actor(V, { ...HIM, parent: W[3] }).play([{ t: 0, pos: [-0.7, 0.05, 0.5], yaw: 0.35, pose: 'sit', mood: 'smile' }]); actor(V, { ...HER, parent: W[3] }).play([{ t: 0, pos: [0.7, 0.05, 0.5], yaw: -0.35, pose: 'sit', mood: 'happy' }]);
    V.drift({ box: [16, 12, 10], at: [0, 0, 0], n: 130, colors: ['#ffd98a', '#fff'], size: 0.06, flat: false, fall: -0.3, glow: 2, parent: W[3] });
    S.say(3, [[3], [4, 5]], { 3: { color: PAL.gold, scale: 1.5, in: 'pop' } }, { pos: [0, 6.2, -0.8], size: 1.05 });
    S.cam(3, [{ pos: [-0.7, 1.4, 12], look: [0, 3.0, 0], push: 0.5, drift: [0.3, 0.1, 0], fov: 54, roll: 0.04 }]);

    // ----- 4: home, together -----
    S.say(4, [[0, 1], [2], [3, 4]], { 2: { color: PAL.red, scale: 1.45, in: 'drop' } }, { pos: [0, 6.9, -2], size: 0.92 });
    S.cam(4, [{ pos: [0.5, 2.4, 11.5], look: [0, 3.9, -1], push: 0.45, fov: 52 }, { pos: [-0.5, 2.5, 10], look: [0, 3.9, -1], push: 0.3, fov: 54, roll: 0.03 }]);
    V.burst({ t: P[4].words[2].t + 0.1, pos: [0, 4.5, 0], n: 90, colors: ['#d3202c', '#f2b84b', '#fff4e0'], parent: W[4] });
    S.done({ loopWhip: 0.9 });
  },
};
