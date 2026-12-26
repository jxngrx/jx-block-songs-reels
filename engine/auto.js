// A reel that shows what the words say. Needs words.json and story.json ({} is fine) beside it; see lexicon.mjs and story.mjs.
// Each picture takes the main spot when its word is sung, then steps aside for the next. The place follows the meaning.
import { THREE, PAL, ease, clamp } from 'voxel';
import { actor } from 'voxel/actor';
import * as kit from 'voxel/kit';
import { plan, stage } from 'voxel/scenes';
import { MAKE, ring } from 'voxel/things';
import { story, colorFor } from 'voxel/lexicon';
import LINES from './words.json' with { type: 'json' };
import GIVEN from './story.json' with { type: 'json' };

const P = plan(LINES), last = P.length - 1, S = story(P, GIVEN);
const sky = (top, mid, low, o = {}) => ({ top, mid, low, sun: { dir: [-0.4, 0.7, 0.7], color: o.sun ?? '#ffe2c4', power: o.p ?? 0.8 }, sky: { color: o.fill ?? '#c4c8f0', power: 0.5 }, amb: 0.28, fog: o.fog ?? [30, 140], fogColor: o.fogColor ?? low });
const HER = { who: 'her', outfit: 'kurta', main: GIVEN.her ?? '#e8980c', accent: '#f4ead8', flower: '#ff8fa8' }, HIM = { who: 'him', outfit: 'vest', main: GIVEN.him ?? '#2456b8', hairstyle: 'cap', capColor: '#39415c' };
const navy = { color: PAL.navy, glow: 0 }, maroon = { color: PAL.maroon, glow: 0 };
const ground = (V, g, colors, o) => (g.userData.floor = kit.floor(V, { w: 46, d: 40, tile: 2.2, colors, parent: g, ...o })), GRASS = ['#6fae4e', '#5f9c44', '#80bd5c'], SNOW = ['#dfe8f4', '#cfdbec', '#eef3fa'];
const row = (V, g, z0 = 2) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.house(V, { at: [s * 9, 0, z0 - i * 7], yaw: -s * Math.PI / 2, w: 6, h: 6 + (i % 3), d: 5, color: ['#8a5a6e', '#a35a4a', '#5e5484', '#4c6284'][i], seed: 9 + i + s, parent: g }); };
const PLACE = {
  dusk: { sky: sky('#232c7a', '#b0628a', '#ef9a6c', { p: 1, sun: '#ffc590', fill: '#ffd9cc' }), build(V, g) { ground(V, g); row(V, g); kit.lights(V, { a: [-7, 5, -9], b: [7, 5, -9], parent: g }); V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); } },
  meadow: { sky: sky('#4a90dc', '#a4cfee', '#eaf4f8', { p: 1, fill: '#e4f0ff' }), words: navy, build(V, g) { ground(V, g, GRASS); kit.flowers(V, { w: 22, d: 12, at: [0, 0, -5], parent: g }); kit.clouds(V, { at: [0, 15, -50], box: [90, 12, 16], parent: g }); for (const s of [-1, 1]) kit.tree(V, { at: [s * 7.5, 0, -8], seed: 4 + s, parent: g }); } },
  night: { sky: sky('#04082a', '#1a2468', '#4c58a8'), build(V, g) { kit.stars(V, { parent: g }); ground(V, g, ['#3f5a58', '#48665f', '#375050']); kit.hills(V, { radius: 40, layers: ['#232c6a'], h: 9, parent: g }); V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); V.drift({ box: [16, 7, 12], n: 90, colors: ['#ffe08a'], size: 0.05, flat: false, fall: -0.2, glow: 2, parent: g }); } },
  stage: { sky: sky('#2a0610', '#5c0e1c', '#a02830', { fill: '#f0c0b0' }), build(V, g) { ground(V, g, ['#8a4a30', '#7a4028', '#9a5638'], { w: 26, d: 18, tile: 1.4 }); V.blocks(Array.from({ length: 28 }, (_, i) => ({ p: [(i - 13.5) * 0.9, 7, -6.5 + (i % 2) * 0.35], s: [0.9, 14, 0.5], c: i % 2 ? '#9e0f18' : '#7c0a12' })), { parent: g }); kit.lights(V, { a: [-6, 0.2, 4], b: [6, 0.2, 4], sag: 0, n: 13, parent: g }); } },
  snow: { sky: sky('#a9bfdb', '#d3deea', '#eef2f6', { p: 0.9, fill: '#ffffff', fog: [18, 80] }), words: maroon, build(V, g) { ground(V, g, SNOW, { bump: 0.12 }); for (const s of [-1, 1]) kit.tree(V, { at: [s * 7, 0, -7], leaves: ['#f4f8ff', '#dfe8f4', '#cddaec'], seed: 7 + s, parent: g }); V.drift({ box: [22, 13, 18], n: 200, colors: ['#ffffff', '#f2f7ff'], flat: false, fall: 1.2, parent: g }); } },
  rose: { sky: sky('#3a1a5c', '#a04a8c', '#f0a0a8', { fill: '#f0c8e0' }), build(V, g) { ground(V, g, ['#8a5a8c', '#7a4c80', '#9a6a98']); kit.hills(V, { radius: 44, layers: ['#a04a7c', '#6a2f6a'], h: 9, parent: g }); V.drift({ box: [18, 12, 14], n: 150, parent: g }); V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); } },
  sea: { sky: sky('#2a5fae', '#f0a890', '#ffd9a0', { p: 0.95, fill: '#ffe4d0' }), words: maroon, build(V, g) { kit.floor(V, { w: 14, d: 7, at: [0, 0, 2], tile: 1.4, colors: ['#b98352', '#a87446', '#c89260'], parent: g }); kit.water(V, { at: [0, -0.5, -34], w: 150, d: 64, color: '#2a6a9a', glint: '#ffe2b0', parent: g }); } },
  street: { sky: sky('#1c1640', '#5a3a78', '#e08a68', { fill: '#e8c0c0' }), build(V, g) { ground(V, g, ['#5d5470', '#6b6080', '#544b66']); row(V, g, 0); for (const s of [-1, 1]) { V.blocks([{ p: [s * 4.6, 2.4, -4], s: [0.2, 4.8, 0.2], c: '#2b2f55' }, { p: [s * 4.6, 4.9, -4], s: 0.6, c: '#ffe0a0', glow: 1.6 }], { parent: g }); } V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); } },
  road: { sky: sky('#5b7fd0', '#f0a08c', '#ffd890', { p: 0.95, fill: '#ffe4d0' }), words: maroon, build(V, g) { ground(V, g, ['#d9a566', '#cf9858', '#e2b478'], { d: 60 }); kit.hills(V, { radius: 44, layers: ['#c07a6a', '#9a5a5a'], h: 9, parent: g }); } },
  rain: { sky: sky('#1a2230', '#3c4a5e', '#7c8a98', { fog: [18, 80] }), build(V, g) { ground(V, g, ['#4c5a6e', '#566478', '#445062']); V.drift({ box: [20, 13, 14], n: 260, colors: ['#a8d4ff'], size: 0.05, stretch: 7, flat: false, fall: 9, sway: 0, glow: 0.5, parent: g }); V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); } },
  sky: { sky: sky('#3f86d8', '#9cc8ec', '#f4e6dc', { p: 1, fill: '#f0f4ff' }), words: maroon, build(V, g) { kit.clouds(V, { n: 18, at: [0, 5, -40], box: [80, 26, 14], parent: g }); const it = []; for (let i = 0; i < 90; i++) { const x = ((i * 37) % 60) - 30, z = -((i * 23) % 34) + 4, h = 1 + (i % 3) * 0.6; it.push({ p: [x, -9 + h / 2, z], s: [2, h, 2], c: ['#e8d3b0', '#d9b48c', '#c79a72'][i % 3] }, { p: [x, -9 + h + 0.2, z], s: [2.3, 0.4, 2.3], c: i % 2 ? '#c4523a' : '#a8402e' }); } V.blocks(it, { parent: g }); kit.floor(V, { w: 9, d: 7, at: [0, 0, 0], tile: 1.1, colors: ['#c4d2e8', '#b8c8e0', '#cdd9ec'], bump: 0.16, parent: g }); kit.floor(V, { w: 90, d: 60, at: [0, -9, -10], tile: 5, colors: GRASS, parent: g }); } },
  void: { sky: sky('#f2efe8', '#f4f1ea', '#f7f5f0', { p: 0.6, sun: '#fff0dc', fill: '#e4e8f4', fog: [40, 160] }), words: navy, build(V, g) { ground(V, g, ['#e4dfd2', '#dfd9cb', '#e9e4d8'], { gap: 0.01, bump: 0.01 }); } },
  room: { sky: sky('#1c3038', '#34545a', '#a87848', { p: 0.85, sun: '#ffd8a8', fill: '#f0d8c0' }), build(V, g) { ground(V, g, ['#9a5c34', '#8a5030', '#a8683c'], { tile: 1.4 }); kit.wall(V, { at: [0, 0, -7], w: 26, h: 13, colors: ['#3f6f68', '#477a72', '#38645e'], parent: g }); for (const s of [-1, 1]) V.blocks([{ p: [s * 4.8, 4.4, -6.2], s: [2.1, 2.7, 0.2], c: '#ffd890', glow: 0.8 }, { p: [s * 4.8, 4.4, -6.05], s: [0.14, 2.7, 0.2], c: '#7a4420' }, { p: [s * 4.8, 4.4, -6.05], s: [2.1, 0.14, 0.2], c: '#7a4420' }], { parent: g }); V.lamp([0, 2.4, 7.5], { power: 11, parent: g }); } },
};
const BEAMS = { dusk: 0.1, meadow: 0.12, stage: 0.16, rose: 0.12, sea: 0.12, road: 0.13, room: 0.14, sky: 0.1 }; // soft light shafts, by place
const shades = (hex) => [0, 0.12, -0.08].map((l) => '#' + new THREE.Color(hex).offsetHSL(0, 0, l).getHexString());
const AROUND = new Set(['cage', 'free']), WIDE = new Set(['wave', 'crowd', 'road', 'city', 'sleep', 'embrace', 'song']), GLOWRING = { you: ['#ffb0c8', [1]], me: ['#8ec0ff', [0]], us: ['#ffd98a', [0, 1]] };

export default {
  duration: P.at(-1).leave + 2.5, fps: 30,
  build(V) {
    const X = stage(V, P, { skies: S.map((s) => PLACE[s.place].sky) });
    const letters = (w) => [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(w)].length;
    P.forEach((s, k) => {
      const d = S[k], place = PLACE[d.place], swap = V.duration - 0.45, g = V.set(X.from(k), k === last && last ? swap : X.end(k), X.W[k]), side = k % 2 ? 1 : -1;
      if (k !== last || !last) place.build(V, X.W[k]);
      if (BEAMS[d.place] && (k !== last || !last)) kit.beams(V, { at: [-side * 6, 15, -5.4], tilt: side * 0.45, spread: 0.6, n: 5, length: 20, width: 2, power: BEAMS[d.place], parent: X.W[k] });
      const tone = d.tint ? shades(d.tint) : undefined;
      if (tone && k !== last && X.W[k].userData.floor) V.paint(X.W[k].userData.floor, { t: d.tintWord === undefined ? -1 : s.words[d.tintWord].t, dur: 1.3, until: k ? 1e9 : X.end(k), from: [0, 0, 0], colors: tone.map((c) => '#' + new THREE.Color(c).lerp(new THREE.Color('#f4efe4'), 0.3).getHexString()) });
      const things = d.things.filter((x) => !GLOWRING[x.thing]).map((x) => ({ ...x, t: s.words[x.word].t })).sort((a, b) => a.t - b.t);
      const around = things.some((x) => AROUND.has(x.thing)), wide = things.some((x) => WIDE.has(x.thing)), lone = !things.length;
      // where the pair stands: inside or in front of big things, on one side of the rest
      const spots = around || wide || lone ? [-0.95, 0.95] : [side * 1.4 - 0.78, side * 1.4 + 0.78], main = around || wide ? [0, 0, -3] : [-side * 1.6, 0, -2.2], size = wide ? 1.1 : 0.82;
      const start = [{ t: 0, pos: [spots[0], 0, 0], yaw: around || wide || lone ? 0.45 : side > 0 ? -0.35 : 0.4, pose: d.him, mood: d.mood }], hers = [{ t: 0, pos: [spots[1], 0, 0.1], yaw: around || wide || lone ? -0.45 : side > 0 ? -0.45 : 0.3, pose: d.her, mood: d.herMood }];
      const act = s.words[d.main?.word ?? 0].t; // they notice the thing when it is sung
      for (const a of [start, hers]) if (act - s.arrive > 0.5) { a.unshift({ ...a[0], pose: 'idle' }); a[1] = { ...a[1], t: act }; }
      actor(V, { ...HIM, parent: g }).play(start); actor(V, { ...HER, parent: g }).play(hers);
      // the video ends on the first picture again: the opening, as it stood before its first word, takes over while the camera is high up
      if (!k && last) {
        const open = V.set(swap, 1e9, X.W[0]); actor(V, { ...HIM, parent: open }).play([{ ...start[0], t: 0 }]); actor(V, { ...HER, parent: open }).play([{ ...hers[0], t: 0 }]);
        for (const x of things.filter((y) => AROUND.has(y.thing))) { const o = new THREE.Group(); open.add(o); const f = MAKE[x.thing](V, o, x); V.on((t) => { o.rotation.set(0, 0, 0); f(t - V.duration - x.t, t - V.duration); }); }
      }
      for (const x of d.things) if (GLOWRING[x.thing]) for (const i of GLOWRING[x.thing][1]) { const r = new THREE.Group(); g.add(r); const f = ring(V, r, spots[i], GLOWRING[x.thing][0]), t0 = s.words[x.word].t; V.on((t) => { r.visible = t >= t0; f(t - t0, t); }); }
      const solo = things.filter((x) => !AROUND.has(x.thing));
      things.forEach((x) => {
        const o = new THREE.Group(); g.add(o); const update = x.blocks ? (V.blocks(x.blocks, { parent: o }), (dt, t) => { o.rotation.y += Math.sin(t * 1.5) * 0.15; }) : MAKE[x.thing](V, o, { ...x, tint: d.tint });
        if (x.thing === 'flower') kit.bloom(V, { t: x.t, n: 260, at: [0, 0, -2], r: 11, from: [main[0], 0], size: 0.95, ...(tone && { colors: tone }), keep: (a, b) => b < 1.5 && Math.hypot(a - spots[0], b - 2) > 1.4 && Math.hypot(a - spots[1], b - 2) > 1.4 && Math.hypot(a - main[0], b) > 1, parent: g });
        const inside = AROUND.has(x.thing), n = solo.indexOf(x), star = x.word === d.main.word && x.thing === d.main.thing, after = solo.slice(n + 1).find((y) => y.t >= x.t && y.word === d.main.word)?.t ?? Infinity;
        // the main picture keeps the big spot; others wait above the pair or at its foot
        const next = star ? Infinity : after, quick = !inside && !star && (around || next === Infinity || next - x.t < 0.45), spare = solo.filter((y) => y.word !== d.main.word).indexOf(x), small = around ? 0.27 : 0.36, shelf = around ? [(n % 2 ? 1 : -1) * 2.5, n > 1 ? 1.5 : 0, 2.6] : [...(s.words.length > 3 ? [] : [[side * 1.4, 3.7, -0.9]]), [-side * 2.3, 0, 1], [side * 2.3, 0, 1.4], [side * 1.4, 3.4, -2.4]][Math.max(0, spare) % 3];
        V.on((t) => {
          const dt = t - x.t; o.visible = dt > -0.06 || inside; if (!o.visible) return;
          const pop = inside ? 1 : ease.back(clamp((dt + 0.06) / 0.3, 0.001)), away = inside ? 0 : quick ? 1 : ease.io(clamp((t - next + 0.05) / 0.35)), z = (inside ? 1 : size) * (1 - away) + small * away;
          o.position.set(...(inside ? [0, 0, 0] : main).map((v, i) => v + (shelf[i] - v) * away)); o.rotation.set(0, 0, 0); o.scale.setScalar(z * pop); update?.(dt, t);
        });
        if (!x.blocks && x.thing !== 'cage') V.burst({ t: x.t, pos: inside ? [0, 3, 0] : [main[0], 2.4, main[2] + 0.8], n: inside ? 160 : 34, colors: tone ?? ['#fff1d6', '#f2b84b', '#e8467c'], size: 0.1, speed: inside ? 7 : 4, glow: 0.4, parent: g });
      });
      const n = s.words.length, rows = n <= 2 ? s.words.map((_, i) => [i]) : n === 3 ? [[0, 1], [2]] : n === 4 ? [[0, 1], [2, 3]] : [[0, 1], [2], [3, 4]];
      const hero = d.hero ?? s.words.reduce((b, w, i) => (letters(w.w) > letters(s.words[b].w) ? i : b), n - 1), widest = Math.max(...rows.map((r) => r.reduce((a, i) => a + letters(s.words[i].w) * (i === hero ? 1.35 : 1), 0)));
      const fit = Math.min(5.6, widest * 0.95 + 0.6), front = around ? 0.7 : 1; // words float in front of the bars
      X.say(k, rows.map((r) => r.map((i) => i + s.first)), { [hero + s.first]: { color: place.words ? PAL.red : k % 2 ? PAL.gold : PAL.coral, scale: 1.35, in: 'drop' }, ...Object.fromEntries(s.words.flatMap((w, i) => (colorFor(w.w) ? [[i + s.first, { color: colorFor(w.w), scale: i === hero ? 1.35 : 1.1, glow: 0.5 }]] : []))) }, { pos: around ? [0, rows.length === 1 ? 6.0 : 6.7, 3.4] : [0, rows.length === 1 ? 6.9 : 7.9, -1.2], width: fit * front, leading: 1.02, ...(around && { glow: 0.25 }), ...place.words });
      const shots = [{ pos: [0.8 * side, 2.2, 12.4], look: [0, 4.6, -1], fov: 55, roll: side * 0.03 }, { pos: [-2.6 * side, 1.5, 11.8], look: [0, 4.7, -1], fov: 56, roll: -side * 0.03 }, { pos: [0.4 * side, 6.4, 12.6], look: [0, 3.9, -1], fov: 55 }, { pos: [-0.5 * side, 2.6, 11.2], look: [0, 4.8, -1], fov: 58 }].map((q) => ({ push: 0.4, drift: [-q.pos[0] * 0.2, 0, 0], ...q }));
      X.cam(k, k ? [shots[k % 4], shots[(k + 1) % 4]] : [{ pos: [0, 6, 20], look: [0, 4, -2], push: 0.9, fov: 52 }, { t: Math.max(0.9, s.words[0].t - 0.15), whip: 0.35, ...shots[0] }]);
    });
    X.done({ loopWhip: 0.9, loopVia: [0, 16, 0] });
  },
};
