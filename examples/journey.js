// Premise first: a lonely girl lets a red thread out of her window to find someone. We see from the start that he lives behind the wall.
// Thread: the red line. Sizes: house, hand, town, sky, planet, two faces. Turn: the walls fall. Extras: the whole town comes back.
import { THREE, PAL, ease, clamp } from 'voxel';
import { actor } from 'voxel/actor';
import * as kit from 'voxel/kit';

const RED = '#ff2f45', D = 17, OPEN = 13.85, BACK = 16.67; // walls fall at OPEN; at BACK the first picture is rebuilt, hidden by the last whip
const TOWN = [300, 0, 0], SKY = [0, 300, 0], EARTH = [-300, 0, 0];
const W = [[['एक', 1.3], ['धागा', 1.8]], [['खिड़की', 3.1], ['से', 3.7], ['निकला', 4.1]], [['पूरा', 5.5], ['शहर', 5.95], ['जागा', 6.5]], [['सारा', 8.0], ['आसमान', 8.5]], [['सारी', 10.0], ['दुनिया', 10.5]], [['और', 12.0], ['तुम', 12.5]], [['यहीं', 13.8], ['थे', 14.4]]];
const add = (a, b) => a.map((v, i) => v + b[i]);

export default {
  duration: D, fps: 30,
  build(V) {
    // ---------- two rooms, one wall ----------
    const home = V.set(-1, 1e9); kit.floor(V, { w: 90, d: 60, at: [4.5, -0.12, -8], tile: 2.6, colors: ['#5f9c44', '#6fae4e', '#548c3c'], parent: home });
    kit.hills(V, { radius: 75, at: [4.5, 0, 0], layers: ['#3f6a5a', '#2f4f5a'], h: 12, parent: home });
    const HERS = { w: 9, right: false, window: [0, 3.7, 2.8, 2.4] }, HIS = { at: [9.2, 0, 0], w: 9, left: false, wall: ['#1f7a78', '#1a6c6c', '#268886'], floor: ['#6a4a34', '#5c402c', '#785640'] };
    for (const [from, to, open] of [[-1, BACK, OPEN], [BACK, 1e9, 1e9]]) { const g = V.set(from, to); kit.room(V, { ...HERS, open, parent: g }); kit.room(V, { ...HIS, open, parent: g });
      const between = new THREE.Group(); between.position.x = 4.6; between.rotation.y = -Math.PI / 2; g.add(between); kit.wall(V, { w: 8, h: 6.5, depth: 0.4, colors: ['#8a3f4c', '#7a3444', '#9a4c56'], bump: 0.06, parent: between }); // the wall between them sinks into the ground
      V.on((t) => { between.position.y = -7 * ease.in(clamp((t - open) / 0.45)); }); }
    const stuff = (x, c) => V.blocks([{ p: [x, 0.08, 0.6], s: [4.6, 0.1, 3.4], c }, { p: [x, 0.1, 0.6], s: [3.6, 0.12, 2.5], c: '#f0d9a8' }, { p: [x, 0.12, 0.6], s: [2.6, 0.14, 1.6], c }, { p: [x + 3.1, 1.1, -2.6], s: [1.8, 0.18, 1.1], c: '#7a4a28' }, ...[-0.7, 0.7].map((s) => ({ p: [x + 3.1 + s, 0.5, -2.6], s: [0.16, 1.1, 0.8], c: '#6a3e20' }))], { parent: home });
    stuff(0, '#b8324a'); stuff(8.6, '#2a5f9a'); kit.lantern(V, { at: [3.1, 1.7, -2.6], size: 0.8, power: 9, parent: home }); kit.lantern(V, { at: [11.7, 1.7, -2.6], size: 0.8, power: 9, parent: home });
    V.blocks([0, 1, 2].map((i) => ({ p: [-3, 0.35 + i * 0.5, -2.6], s: [1.7 - i * 0.3, 0.46, 1.1], c: ['#8a5a34', '#a06a3c', '#7a4a28'][i] })).concat({ p: [-3, 1.95, -2.6], s: 0.5, c: RED }), { parent: home }); // the reel of thread
    const her = actor(V, { who: 'her', outfit: 'kurta', main: '#e8980c', accent: '#f4ead8', flower: '#ffffff', parent: home }), him = actor(V, { who: 'him', outfit: 'vest', main: '#2f6fd0', accent: '#f4ead8', hairstyle: 'short', parent: home });
    her.play([{ t: 0, pos: [0, 0, 0.6], yaw: 0.2, pose: 'sit', mood: 'sad' }, { t: 1.2, pos: [0, 0, 0.6], yaw: 0, pose: 'offer', mood: 'calm' }, { t: 2.9, pos: [0.5, 0, -1.6], yaw: 2.9, pose: 'lift', mood: 'smile' }, { t: 11.7, pos: [2.4, 0, 0.8], yaw: 0.2, pose: 'idle', mood: 'sad', cut: true }, { t: 12.7, pos: [2.4, 0, 0.8], yaw: 1.0, pose: 'reach', mood: 'calm' }, { t: OPEN + 0.3, pos: [3.6, 0, 1.2], yaw: 0.9, pose: 'open', mood: 'laugh' }, { t: 15, pos: [3.95, 0, 1.2], yaw: 0.9, pose: 'hold', mood: 'happy' }, { t: BACK, pos: [0, 0, 0.6], yaw: 0.2, pose: 'sit', mood: 'sad', cut: true }]);
    him.play([{ t: 0, pos: [8.6, 0, 0.6], yaw: -0.2, pose: 'sit', mood: 'sad' }, { t: 11.7, pos: [6.8, 0, 0.8], yaw: -0.2, pose: 'idle', mood: 'calm', cut: true }, { t: 12.4, pos: [6.8, 0, 0.8], yaw: -0.9, pose: 'reach', mood: 'smile' }, { t: OPEN + 0.3, pos: [5.6, 0, 1.2], yaw: -0.9, pose: 'open', mood: 'laugh' }, { t: 15, pos: [5.25, 0, 1.2], yaw: -0.9, pose: 'hold', mood: 'happy' }, { t: BACK, pos: [8.6, 0, 0.6], yaw: -0.2, pose: 'sit', mood: 'sad', cut: true }]);

    // ---------- the thread, scene after scene ----------
    kit.ink(V, { t: 1.7, dur: 2.7, color: RED, path: [[-3, 2.1, -2.4], [-1.6, 0.4, 1.8], [0, 1.7, 1.9], [1.5, 1.0, 1.4], [0.9, 2.6, -1.8], [0, 3.6, -3.4], [0.4, 4.2, -7], [3, 7, -16]], parent: V.set(1.7, 11) });
    const town = V.set(4.6, 7.9); town.position.set(...TOWN); V.blocks([{ p: [0, -0.3, 0], s: [130, 0.5, 130], c: '#2f4a4a' }, { p: [0, -0.02, 14], s: [130, 0.1, 5], c: '#2a5f9a' }], { parent: town });
    kit.town(V, { r: 44, n: 420, t: 5.8, dur: 1.5, keep: (x, z) => Math.abs(z - 14) > 4, parent: town }); kit.hills(V, { radius: 80, layers: ['#24305a', '#1c2648'], h: 16, parent: town });
    kit.ink(V, { t: 5.0, dur: 2.4, w: 0.24, glow: 1.1, color: RED, path: [[0, 3, 0], [6, 5, 5], [-7, 4.5, 9], [-13, 5, -2], [-2, 6, -13], [12, 8, -10], [9, 16, -22], [2, 34, -34]], parent: town });
    const sky = V.set(7.3, 9.9); sky.position.set(...SKY); // the thread joins stars into a house with a heart in it
    kit.ink(V, { t: 7.7, dur: 1.7, w: 0.11, glow: 1, color: RED, stars: true, path: [[-1, -9, 0], [-3.4, -3.6, 0], [-3.4, 0.2, 0], [0, 3, 0], [3.4, 0.2, 0], [3.4, -3.6, 0], [0.2, -3.6, 0], [-1.6, -1.4, 0], [-1.5, -0.3, 0], [-0.7, 0.1, 0], [0, -0.6, 0], [0.7, 0.1, 0], [1.5, -0.3, 0], [1.6, -1.4, 0], [0.2, -3.0, 0]], parent: sky });
    const earth = V.set(9.2, 11.85); earth.position.set(...EARTH); kit.globe(V, { r: 5, people: 130, size: 0.62, turns: 3, parent: earth });
    kit.ink(V, { t: 9.6, dur: 1.7, w: 0.17, glow: 1, color: RED, path: Array.from({ length: 25 }, (_, i) => { const a = -2.2 + (i / 24) * 7.6; return [Math.cos(a) * 6.5, -2.4 + i * 0.2, Math.sin(a) * 6.5]; }), parent: earth });
    const line = V.set(11.4, BACK); kit.ink(V, { t: 11.9, dur: 0.8, color: RED, path: [[13, 5.4, 1.6], [10, 2.2, 1.9], [7.4, 1.8, 1.7], [6.3, 1.7, 1.6]], parent: line }); kit.ink(V, { t: OPEN + 0.2, dur: 0.5, color: RED, path: [[6.2, 1.7, 1.8], [4.7, 1.2, 2.0], [3.2, 1.7, 1.8]], parent: V.set(OPEN + 0.2, BACK) });
    kit.stars(V, {});

    // ---------- the turn: walls fall, morning, everyone is here ----------
    const day = V.set(OPEN, BACK); kit.folk(V, { at: [4.6, 0, -11], n: 70, w: 24, d: 7, size: 1.25, t: OPEN + 0.4, parent: day });
    kit.bloom(V, { t: OPEN + 0.35, dur: 1.1, n: 420, at: [4.6, 0, -3], r: 15, from: [0, 4], size: 1, colors: ['#ff5a7c', '#ffb02e', '#fff1d6', '#ff8fa8'], keep: (x, z) => z < 7.5 && !(Math.abs(x) < 9.6 && Math.abs(z - 3) < 4.6) && z > -6.5, parent: day });
    V.burst({ t: OPEN + 0.05, pos: [4.6, 3, 0.5], n: 220, colors: [RED, '#ffd257', '#fff1d6'], size: 0.15, speed: 8, glow: 0.4, parent: day });
    V.drift({ box: [24, 11, 14], at: [4.6, 5, 0], n: 200, colors: ['#ff8fa8', '#ffd257', '#ffffff'], size: 0.12, fall: 0.9, parent: day });

    // ---------- words: on the floor, the wall, the town, the sky ----------
    const say = (k, rows, o) => V.line(rows.map((r) => r.map(([i, x]) => ({ w: W[k][i][0], t: W[k][i][1], ...x }))), { glow: 0.35, exit: 'shrink', color: PAL.cream, ...o }), H = { color: RED, scale: 1.3, in: 'drop' };
    say(0, [[[0], [1, H]]], { pos: [0.2, 0.2, 3.9], rot: [-0.9, 0, 0], width: 3.7, out: 2.55 });
    say(1, [[[0], [1]], [[2, H]]], { pos: [0, 5.6, -2.6], width: 3.9, leading: 1.1, out: 4.9 });
    say(2, [[[0], [1]], [[2, { ...H, color: PAL.gold }]]], { pos: add(TOWN, [0, 19, -12]), width: 15, out: 7.35, from: add(TOWN, [0, 2, 0]) });
    say(3, [[[0]], [[1, H]]], { pos: add(SKY, [0, 5.6, 0]), width: 6.4, out: 9.35 });
    say(4, [[[0]], [[1, { ...H, color: PAL.gold }]]], { pos: add(EARTH, [0, 9.6, 2]), width: 6.4, leading: 1.1, out: 11.35 });
    say(5, [[[0], [1, H]]], { pos: [4.6, 5.0, 4.7], width: 3.9, out: 13.5 });
    say(6, [[[0, H], [1]]], { pos: [4.6, 5.0, 4.7], width: 2.8, color: PAL.navy, glow: 0, out: 16.0 });

    V.camera_([
      { t: 0, pos: [4.6, 5.4, 27], look: [4.6, 3.6, 0], fov: 50, push: 3.2 },
      { t: 1.2, whip: 0.35, pos: [0.6, 5.6, 11.6], look: [0, 1.9, 1.2], fov: 52, push: 0.5 },
      { t: 2.95, whip: 0.35, pos: [-0.9, 3.2, 7.2], look: [0, 4.2, -3.5], fov: 54, push: 0.8 },
      { t: 5.3, whip: 0.5, pos: add(TOWN, [3, 27, 38]), look: add(TOWN, [0, 11, -8]), fov: 52, push: 1.4, drift: [-1, 0, 0] },
      { t: 7.75, whip: 0.4, pos: add(SKY, [0, -2, 17]), look: add(SKY, [0, 1.4, 0]), fov: 52, push: 0.7 },
      { t: 9.8, whip: 0.42, pos: add(EARTH, [0, 5, 27]), look: add(EARTH, [0, 2.6, 0]), fov: 50, push: 1 },
      { t: 11.85, whip: 0.42, pos: [4.6, 3.6, 16], look: [4.6, 4.3, 0], fov: 50, push: 0.9 },
      { t: 13.75, whip: 0.25, pos: [4.6, 2.6, 13.4], look: [4.6, 4.1, 0], fov: 52, push: 0.3 },
      { t: 15.0, whip: 0.3, pos: [4.0, 3.4, 11.6], look: [4.6, 4.2, 0], fov: 52, push: 0.4 },
    ], { loopWhip: 0.65 });

    const sky_ = (top, mid, low, sun, fill, p, fog = [40, 140]) => ({ top, mid, low, sun: { dir: [-0.35, 0.6, 0.75], color: sun, power: p }, sky: { color: fill, power: 0.55 }, amb: 0.3, fog });
    const NIGHT = sky_('#081038', '#1c2c6c', '#5a5a9c', '#ffe0c0', '#b8c4f4', 0.75), DAWN = sky_('#3f86d8', '#ffb8a0', '#ffe0b0', '#ffe2b8', '#ffeee0', 1.05);
    V.env([[0, NIGHT], [OPEN, NIGHT], [OPEN + 0.7, DAWN], [BACK - 0.05, DAWN], [BACK + 0.35, NIGHT], [D, NIGHT]].map(([t, s]) => ({ t, ...s })));
  },
};
