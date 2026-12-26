// Demo with original placeholder lines (not a real song). One place, one shot, one object: his lantern becomes her moon.
import { PAL, kf, ease } from 'voxel';
import { actor } from 'voxel/actor';
import * as kit from 'voxel/kit';

const DUSK = { top: '#1f2a80', mid: '#a4558c', low: '#f09a62', sun: { dir: [0.62, 0.5, -0.42], color: '#ffc590', power: 1.35 }, sky: { color: '#ffd9cc', power: 0.62 }, amb: 0.3, fogColor: '#c97a78', fog: [40, 260] };
const NIGHT = { top: '#040a2c', mid: '#1a1f5c', low: '#4a2f78', sun: { dir: [-0.45, 0.6, 0.7], color: '#ffe0c0', power: 0.75 }, sky: { color: '#aab0ee', power: 0.5 }, amb: 0.24, fogColor: '#2a2560', fog: [30, 240], bloom: 0.3 };

export default {
  duration: 18, fps: 30,
  build(V) {
    // ----- world: courtyard, gate, lane, terrace, water: one straight line the camera flies down -----
    const yard = V.set(-1, 99), lane = V.set(-1, 99);
    kit.floor(V, { w: 40, d: 30, at: [0, 0, 7], tile: 2.5, parent: yard });
    kit.gate(V, { at: [0, 0, -6], w: 13, h: 9.6, arch: [4.6, 5.8], parent: yard });
    for (const s of [-1, 1]) {
      kit.tree(V, { at: [s * 11, 0, -4], h: 4.6, r: 3, seed: 3 + s, leaves: ['#d9708f', '#e88aa6', '#c9557c', '#f2b0c0'], parent: yard });
      kit.flowers(V, { at: [s * 10, 0, 2], w: 6, d: 14, seed: 20 + s, parent: yard });
      kit.wall(V, { at: [s * 13.4, 0, -7], w: 14, h: 4, parent: yard });
      ['#7d4f78', '#a85f4c', '#4f5f94', '#8c4a5e', '#5c5288'].forEach((color, i) => kit.house(V, { at: [s * 7.2, 0, -13 - i * 7], yaw: -s * Math.PI / 2, w: 6.6, h: 7 + ((i * 3 + (s > 0 ? 2 : 0)) % 4), d: 6, color, seed: 30 + i * 2 + s, parent: lane }));
    }
    kit.floor(V, { w: 16, d: 56, at: [0, 0, -36], tile: 2, colors: ['#5d5470', '#6b6080', '#544b66'], parent: lane });
    for (let i = 0; i < 5; i++) kit.lights(V, { a: [-4.2, 6.6 + (i % 2), -13 - i * 6.5], b: [4.2, 6.9, -15 - i * 6.5], n: 16, parent: lane });
    for (let i = 0; i < 4; i++) V.lamp([i % 2 ? 3 : -3, 4, -15 - i * 8], { power: 26, dist: 14, parent: lane });
    kit.water(V, { at: [0, -1.2, -112], w: 220, d: 96, glint: '#cfe0ff', color: '#1c2f63', parent: lane });
    kit.hills(V, { at: [0, 0, -30], radius: 150, layers: ['#6d4775', '#4a3568'], h: 20 });
    kit.stars(V, { parent: V.set(8, 17.2) });

    const MOON = [0, 27, -135], moon = kit.disc(V, { at: MOON, r: 9, color: '#fff0c9', glow: 1.25 });
    V.on((t) => { const k = t < 9 ? 1 : ease.back(Math.min(1, Math.max(0.001, (t - 13.05) / 0.35))); moon.visible = t < 9 || t > 13.05; moon.scale.setScalar(k); });

    // ----- cast -----
    const her = actor(V, { who: 'her', outfit: 'kurta', main: '#e0930f', accent: '#c8141f', flower: '#ff8fa8' });
    const him = actor(V, { who: 'him', outfit: 'vest', main: '#157a6b' });
    her.play([
      { t: 0, pos: [0, 0, -5], yaw: 0.1, pose: 'idle', mood: 'calm' },
      { t: 3.4, yaw: 2.6, pose: 'walk' }, { t: 4.5, pos: [0.6, 0, -6.6], yaw: 2.6, pose: 'idle' },
      { t: 5.35, yaw: -0.35, pose: 'idle', mood: 'smile' },
      { t: 6.14, cut: true, pos: [0.86, 0, 0.6], yaw: -0.8, pose: 'shy', mood: 'smile', gaze: -1 }, { t: 7.1, mood: 'happy' },
      { t: 7.9, cut: true, pos: [0.75, 0, -17], yaw: Math.PI, pose: 'walk', mood: 'smile' },
      { t: 10.9, pos: [0.75, 0, -25], pose: 'walk' }, { t: 11.15, cut: true, pos: [0.8, 0, -56], yaw: Math.PI, pose: 'idle' },
      { t: 12.0, pose: 'lift' }, { t: 13.7, pos: [0.7, 0, -56], yaw: -0.5, pose: 'hug', mood: 'happy' },
      { t: 17.35, cut: true, pos: [0, 0, -5], yaw: 0.1, pose: 'idle', mood: 'calm' },
    ]);
    him.play([
      { t: 0, pos: [-9, 0, 8], yaw: 2.4, pose: 'idle' }, { t: 3.6, pos: [-6, 0, 6], yaw: 2.2, pose: 'run' },
      { t: 4.35, pos: [-2.15, 0, -0.6], yaw: 2.6, pose: 'reach' },
      { t: 6.14, cut: true, pos: [-0.86, 0, 0.6], yaw: 0.8, pose: 'offer', mood: 'smile', gaze: 1 }, { t: 7.1, mood: 'laugh', eyes: true },
      { t: 7.9, cut: true, pos: [-0.75, 0, -17], yaw: Math.PI, pose: 'walk' }, { t: 10.9, pos: [-0.75, 0, -25], pose: 'walk' },
      { t: 11.15, cut: true, pos: [-0.8, 0, -56], yaw: Math.PI, pose: 'idle' }, { t: 12.0, pose: 'lift' },
      { t: 13.7, pos: [-0.7, 0, -56], yaw: 0.6, pose: 'hug', mood: 'smile', gaze: 1 },
      { t: 17.35, cut: true, pos: [-9, 0, 8], yaw: 2.4, pose: 'idle' },
    ]);

    // ----- the motif object -----
    const lamp = kit.lantern(V, { parent: him.hand.R, at: [0, -0.42, 0.1], size: 0.46 }), free = kit.lantern(V, { size: 0.8, power: 30 });
    V.on((t) => { lamp.visible = t < 12.25 || t > 17.35; free.visible = t >= 12.25 && t < 13.1; if (free.visible) { free.position.set(...kf(t, [[12.25, [0, 3.7, -56.4]], [13.1, MOON, 'in']])); free.scale.setScalar(kf(t, [[12.25, 1], [13.1, 14, 'in']])); } });

    // ----- words: they live ON things (gate band, arch, lane, sky) -----
    V.line([[{ w: 'आज', t: 1.5 }, { w: 'की', t: 2.1 }, { w: 'शाम', t: 2.5, color: PAL.gold }]], { pos: [0, 7.1, -4.7], size: 1.45, out: 7.7, exit: 'shrink', from: [0, 3, 4], glow: 0.75 });
    V.line([[{ w: 'थोड़ा', t: 4.5 }], [{ w: 'ठहर', t: 5.0, color: PAL.red, scale: 1.35, in: 'drop' }, { w: 'जा', t: 5.5, color: PAL.red, scale: 1.35, in: 'drop' }]], { pos: [0.1, 5.55, -4.4], size: 0.98, out: 6.05, glow: 0.8 });
    V.line([[{ w: 'दिल', t: 8.4, color: PAL.pink, scale: 1.5 }, { w: 'की', t: 8.9 }], [{ w: 'गली', t: 9.3, in: 'pop' }, { w: 'में', t: 10.0, in: 'pop' }]], { pos: [0, 7.2, -30], size: 1.6, out: 10.85, from: [-0.7, 1.5, -20], glow: 0.55 });
    V.line([[{ w: 'चाँद', t: 13.15, color: PAL.gold, scale: 1.5, in: 'pop' }], [{ w: 'उतर', t: 14.3 }, { w: 'आ', t: 14.9 }]], { pos: [0, 5.75, -56.5], size: 0.62, out: 16.1, from: [0, 9, -70], glow: 0.55 });
    V.burst({ t: 13.05, pos: [0, 8.5, -75], n: 140, colors: ['#fff0c9', '#ffd08a'], glow: 2, size: 0.16, speed: 9, gravity: 3 });
    V.burst({ t: 5.05, pos: [-0.8, 3.4, -2.4], n: 70, colors: ['#d3202c', '#ff8a5c'], speed: 3 });
    V.drift({ box: [26, 12, 26], at: [0, 0, 2], n: 150, colors: ['#f4a6c0', '#ffd9e2', '#e8678c'], parent: yard });
    V.drift({ box: [9, 8, 46], at: [0, 0, -34], n: 170, colors: ['#ffd98a'], size: 0.05, flat: false, fall: -0.3, glow: 2.2, parent: lane });

    // ----- light and camera -----
    V.env([{ t: 0, ...DUSK }, { t: 7.5, ...DUSK }, { t: 8.1, ...NIGHT }, { t: 16.3, ...NIGHT }, { t: 17.4, ...DUSK }]);
    V.camera_([
      { t: 0, pos: [0, 15, 38], look: [0, 6.5, -6], push: 3.5, fov: 48 },
      { t: 1.25, pos: [0.9, 1.5, 13.2], look: [0, 4.9, -6], push: 0.9, drift: [-0.5, 0, 0], fov: 52, whip: 0.5, roll: 0.03 },
      { t: 2.95, pos: [-1.1, 1.0, 11.6], look: [0, 4.7, -6], push: 0.7, drift: [0.3, 0.1, 0], fov: 60, roll: -0.03, whip: 0.28 },
      { t: 4.35, pos: [0.6, 1.6, 7.6], look: [0, 3.9, -5], push: 0.7, fov: 52, whip: 0.35 },
      { t: 6.3, pos: [-0.35, 2.4, 7.0], look: [0, 2.7, 0.6], push: 0.45, drift: [0.4, 0, 0], fov: 42, whip: 0.32 },
      { t: 8.15, pos: [0, 3.0, -9.5], look: [0, 4.6, -26], push: 1.7, fov: 56, whip: 0.5 },
      { t: 9.75, pos: [0.6, 2.7, -13.6], look: [0, 4.8, -29], push: 1.9, fov: 54, roll: 0.05, whip: 0.35 },
      { t: 11.45, pos: [-0.8, 1.7, -46.8], look: [0, 4.2, -60], push: 0.6, drift: [0.5, 0, 0], fov: 55, whip: 0.6 },
      { t: 13.1, pos: [0, 2.2, -47.4], look: [0, 4.4, -58], push: 0.4, fov: 55, whip: 0.45 },
      { t: 14.2, pos: [-0.3, 2.3, -49.4], look: [0, 3.75, -57], push: 0.25, drift: [0.25, 0, 0], fov: 50, whip: 0.35 },
    ], { loopWhip: 1.3, loopVia: [0, -5.5, 0] });
  },
};
