// Block people: 3.3 heads tall, cube head, pixel-relief face, jointed arms and legs, layered Indian clothes, lagging cloth.
import { THREE, patchBox, ease, clamp, lerp } from 'voxel';
const TAU = Math.PI * 2, PX = 1 / 32;

// Poses: aL/aR = [forward, outward, elbow], lL/lR = [forward, knee] in radians. L is the actor's left. Missing joints rest at 0.
const POSES = {
  idle: (t) => ({ aL: [0.05, 0.08, 0.12], aR: [0.05, 0.08, 0.12], bob: Math.sin(t * 2.1) * 0.012, hr: Math.sin(t * 1.1) * 0.03 }),
  walk: (t) => gait(t * 1.75, 0.6, 0.55),
  run: (t) => ({ ...gait(t * 2.7, 1.0, 1.0), lean: 0.28 }),
  hold: (t) => ({ aL: [0.95, -0.35, 0.9], aR: [0.95, -0.35, 0.9], bob: Math.sin(t * 2.1) * 0.012, hp: 0.08 }),
  reach: (t) => ({ aL: [1.25, 0.05, 0.15], aR: [0.35, 0.1, 0.4], lL: [0.35, 0.1], lR: [-0.3, 0.1], lean: 0.14, bob: Math.sin(t * 2.4) * 0.01 }),
  offer: (t) => ({ aR: [1.1, -0.1, 0.45], aL: [0.05, 0.08, 0.12], lean: 0.06, bob: Math.sin(t * 2.1) * 0.012 }),
  lift: (t) => ({ aL: [2.7, 0.12, 0.1], aR: [2.7, 0.12, 0.1], hp: -0.35, bob: Math.sin(t * 2.1) * 0.012 }),
  open: (t) => ({ aL: [0.15, 1.35 + Math.sin(t * 2.4) * 0.08, 0.25], aR: [0.15, 1.35 + Math.sin(t * 2.4) * 0.08, 0.25], hp: -0.1 }),
  hug: (t) => ({ aL: [1.15, -0.3, 0.9], aR: [1.15, -0.3, 0.9], lean: 0.12, hr: 0.16, bob: Math.sin(t * 1.8) * 0.012 }),
  shy: (t) => ({ aR: [1.75, -0.25, 1.7], aL: [0.4, -0.2, 0.9], hp: 0.22, hr: 0.14 + Math.sin(t * 1.4) * 0.03, tw: 0.12 }),
  wave: (t) => ({ aR: [0.3, 2.5, 0.5 + Math.sin(t * 11) * 0.35], aL: [0.05, 0.08, 0.12], hr: -0.08 }),
  pedal: (t) => { const s = Math.sin(t * 7), k = Math.cos(t * 7); return { lL: [1.15 + s * 0.32, 1.15 - k * 0.3], lR: [1.15 - s * 0.32, 1.15 + k * 0.3], aL: [1.0, 0.1, 0.25], aR: [1.0, 0.1, 0.25], lean: 0.2, hp: -0.12, bob: Math.abs(s) * 0.02 }; },
  ride: (t) => ({ lL: [1.35, 1.2], lR: [1.35, 1.2], aL: [0.9, -0.2, 0.5], aR: [0.9, -0.2, 0.5], lean: 0.08, bob: Math.sin(t * 7) * 0.02, stir: 1 }),
  sit: (t) => ({ lL: [1.5, 1.5], lR: [1.45, 1.35], aL: [0.45, 0.1, 0.4], aR: [0.45, 0.1, 0.4], y: -0.95, bob: Math.sin(t * 2) * 0.01 }),
  warm: (t) => ({ aL: [1.0, -0.12, 0.3 + Math.sin(t * 6) * 0.05], aR: [1.0, -0.12, 0.3 - Math.sin(t * 6) * 0.05], lean: 0.12, hp: 0.1, bob: Math.sin(t * 2.1) * 0.012 }),
  shiver: (t) => ({ aL: [0.95, -0.45, 1.5], aR: [0.95, -0.45, 1.5], lean: 0.12, hp: 0.12, hr: Math.sin(t * 46) * 0.025, tw: Math.sin(t * 41) * 0.03, lL: [0.12, 0.25], lR: [0.12, 0.25], y: -0.04 }),
  lie: (t) => ({ rx: -Math.PI / 2, y: 0.32, aL: [0.1, 1.2, 0.1], aR: [0.1, 1.3, 0.1], lL: [0.1, 0.1], lR: [0.25, 0.4], bob: Math.sin(t * 3) * 0.02 }),
  dance: (t) => { const s = Math.sin(t * 5.2); return { aL: [1.6 + s * 0.4, 0.9, 0.8], aR: [1.6 - s * 0.4, 0.9, 0.8], lL: [Math.max(0, s) * 0.5, Math.max(0, s) * 0.7], lR: [Math.max(0, -s) * 0.5, Math.max(0, -s) * 0.7], tw: s * 0.25, hr: s * 0.12, bob: Math.abs(s) * 0.06 }; },
};
export const POSE_NAMES = Object.keys(POSES);
function gait(c, leg, arm) {
  const s = Math.sin(c * TAU), k = Math.cos(c * TAU);
  return { lL: [s * leg, clamp(k) * leg * 1.1], lR: [-s * leg, clamp(-k) * leg * 1.1], aL: [-s * arm, 0.08, 0.25 + arm * 0.3], aR: [s * arm, 0.08, 0.25 + arm * 0.3], bob: Math.abs(k) * 0.07 * leg, tw: s * 0.09, hr: s * 0.03, stir: leg };
}
const Z = { rx: 0, lean: 0, tw: 0, hy: 0, hp: 0, hr: 0, y: 0, bob: 0, stir: 0, aL: [0, 0, 0], aR: [0, 0, 0], lL: [0, 0], lR: [0, 0] };

/**
 * actor(V, {who:'her'|'him', outfit:'kurta'|'saree'|'lehenga'|'vest'|'sherwani', main, accent, trim, sleeve, legs, shoe, skin, hair, hairstyle:'long'|'bun'|'short'|'cap', glasses, bindi, flower})
 * .play([{t, pos, yaw, pose, mood, gaze}]) - position glides to the next key; pose and yaw blend in over 0.28 s.
 * cut: true on a key = jump there instead of gliding; time it to the middle of a camera whip (shot.t - whip / 2).
 * mood: smile | laugh | happy (closed-eye smile) | calm | sad. gaze -1..1 moves the pupils.
 * Without cloth: false she wears a trailing dupatta; cloth: true gives him a muffler tail in the accent colour.
 * .cloth is the dupatta / muffler group (set .visible to put it on or take it off).
 * .hand.L / .hand.R are groups: parent a prop to them.
 */
export function actor(V, o = {}) {
  const her = (o.who ?? 'her') === 'her';
  const c = { outfit: her ? 'kurta' : 'vest', main: her ? '#d98a12' : '#1f7a68', accent: '#c4171f', trim: '#f2c14e', sleeve: her ? undefined : '#e9e4da', legs: her ? '#e9dfcf' : '#5a4636', shoe: her ? '#a3171c' : '#3a2016', skin: '#a8673f', hair: '#2b1d18', hairstyle: her ? 'long' : 'short', bindi: her, ...o };
  c.sleeve ??= c.main;
  const root = new THREE.Group(); (o.parent ?? V.scene).add(root);
  const J = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const add = (parent, w, h, d, col, x, y, z, opt) => { const m = patchBox(w, h, d, col, opt); m.position.set(x, y, z); parent.add(m); return m; };
  const hips = J(root, 0, 1.08, 0), chest = J(hips, 0, 0, 0), head = J(chest, 0, 1.1, 0);

  // torso and garment
  add(chest, 0.94, 1.02, 0.52, c.outfit === 'vest' ? c.sleeve : c.main, 0, 0.52, 0);
  add(chest, 0.36, 0.16, 0.36, c.skin, 0, 1.06, 0);
  const skirt = J(hips, 0, 0.06, 0);
  if (c.outfit === 'vest') {
    for (const s of [-1, 1]) add(chest, 0.35, 0.98, 0.6, c.main, s * 0.31, 0.5, 0, { seed: 3 + s });
    add(chest, 0.96, 0.98, 0.1, c.main, 0, 0.5, -0.26);
    add(chest, 0.52, 0.14, 0.56, c.sleeve, 0, 1.0, 0.02);
    for (let i = 0; i < 3; i++) add(chest, 0.05, 0.05, 0.04, c.trim, 0.09, 0.3 + i * 0.22, 0.28);
    add(hips, 0.9, 0.2, 0.5, c.legs, 0, -0.03, 0);
  } else if (c.outfit === 'sherwani') {
    add(skirt, 1.0, 0.62, 0.58, c.main, 0, -0.28, 0, { taper: 1.06 });
    add(chest, 0.24, 1.0, 0.05, c.accent, 0, 0.52, 0.27);
    for (let i = 0; i < 4; i++) add(chest, 0.06, 0.06, 0.05, c.trim, 0.16, 0.2 + i * 0.22, 0.28);
  } else {
    const long = c.outfit !== 'kurta', h = long ? 1.0 : 0.62;
    add(skirt, 0.98, h, 0.58, c.main, 0, -h / 2 + 0.06, 0, { taper: long ? 1.24 : 1.1 });
    add(skirt, long ? 1.2 : 1.06, 0.07, long ? 0.73 : 0.64, c.trim, 0, -h + 0.08, 0);
    add(chest, 1.0, 0.3, 0.58, c.accent, 0, 0.9, 0);
    if (c.outfit === 'saree' || c.outfit === 'lehenga') for (let i = 0; i < 9; i++) add(chest, 0.15, 0.13, 0.04, i % 2 ? c.accent : c.trim, 0.36 - i * 0.09, 0.8 - i * 0.09, 0.275);
  }

  // cloth down the back: a chain, each link lags the one above
  const cloth = [];
  if (c.cloth ?? her) { let p = J(chest, 0.24, 0.98, -0.3); for (let i = 0; i < 6; i++) { add(p, 0.44, 0.34, 0.05, c.accent, 0, -0.17, 0, { seed: i }); if (i === 5) add(p, 0.45, 0.06, 0.06, c.trim, 0, -0.31, 0); cloth.push(p); p = J(p, 0, -0.33, 0); } }

  // limbs
  const arm = (s) => {
    const sh = J(chest, s * 0.62, 0.95, 0), el = J(sh, 0, -0.46, 0);
    add(sh, 0.32, 0.56, 0.36, c.sleeve, 0, -0.2, 0, { seed: 5 + s }); add(el, 0.27, 0.3, 0.31, her ? c.skin : c.sleeve, 0, -0.12, 0);
    const hand = J(el, 0, -0.38, 0); add(hand, 0.28, 0.26, 0.32, c.skin, 0, 0, 0);
    if (her) for (let i = 0; i < 3; i++) add(el, 0.32, 0.035, 0.36, i % 2 ? c.trim : c.accent, 0, -0.1 - i * 0.065, 0);
    return { sh, el, hand };
  };
  const leg = (s) => { const hp = J(hips, s * 0.23, 0, 0), kn = J(hp, 0, -0.5, 0); add(hp, 0.4, 0.56, 0.44, c.legs, 0, -0.24, 0); add(kn, 0.38, 0.46, 0.42, c.legs, 0, -0.2, 0); add(kn, 0.41, 0.17, 0.56, c.shoe, 0, -0.49, 0.05); return { hp, kn }; };
  const A = { L: arm(1), R: arm(-1) }, L = { L: leg(1), R: leg(-1) };

  // head
  add(head, 1.0, 0.92, 0.9, c.skin, 0, 0.5, 0, { patch: 0.5, jitter: 0.05 });
  if (c.hairstyle === 'cap') { add(head, 1.1, 0.34, 1.0, c.capColor ?? '#2c211c', 0, 0.98, -0.02); add(head, 0.9, 0.07, 0.4, c.capColor ?? '#2c211c', 0, 0.84, 0.58); add(head, 1.08, 0.5, 0.5, c.hair, 0, 0.62, -0.27); }
  else {
    add(head, 1.08, 0.3, 1.0, c.hair, 0, 0.98, -0.01, { jitter: 0.2 }); add(head, 1.08, 0.72, 0.42, c.hair, 0, 0.58, -0.3, { jitter: 0.2 });
    if (her) { add(head, 0.08, 0.34, 0.86, c.hair, 0.53, 0.74, 0); add(head, 0.08, 0.34, 0.86, c.hair, -0.53, 0.74, 0); add(head, 0.08, 0.25, 0.05, c.trim, 0, 0.98, 0.5); for (const s of [-1, 1]) add(head, 0.07, 0.14, 0.1, c.trim, s * 0.54, 0.24, 0.06); }
    else { const r = [0.12, 0.05, 0.16, 0.08]; r.forEach((h, i) => add(head, 0.27, h, 0.9, c.hair, -0.4 + i * 0.27, 1.12 + h / 2, 0, { seed: i })); }
    if (c.hairstyle === 'long') { add(head, 0.96, 0.9, 0.22, c.hair, 0, 0.02, -0.42, { jitter: 0.2 }); }
    if (c.hairstyle === 'bun') add(head, 0.5, 0.42, 0.34, c.hair, 0, 0.7, -0.64);
  }
  if (c.flower) for (let i = 0; i < 6; i++) add(head, 0.15, 0.15, 0.12, i % 2 ? c.flower : '#fff4e0', 0.56 + (i % 2) * 0.03, 0.62 + (i % 3) * 0.13, -0.2 + Math.floor(i / 3) * 0.14);

  // face: pixel relief on a 32-cell grid. x from centre, y from chin.
  const face = J(head, 0, 0.04, 0.45);
  const paint = (cells, z = 0.02, parent = face) => { const g = J(parent, 0, 0, 0); V.blocks(cells.map(([x, y, w, h, col, dz = 0]) => ({ p: [(x + w / 2) * PX, (y + h / 2) * PX, (z + dz) / 2], s: [w * PX, h * PX, z + dz], c: col })), { parent: g, jitter: 0.02, shadow: false }); return g; };
  const sides = (fn) => [-1, 1].flatMap((s) => fn(s).map(([x, y, w, h, ...r]) => [s < 0 ? -x - w : x, y, w, h, ...r]));
  const K = '#140c0b', BROWN = '#4a2412', RED = '#b3262b', BL = '#d9705f', brow = (x) => 20.5 - ((x - 8.5) / 5) ** 2 * 1.6;
  paint(sides(() => Array.from({ length: 9 }, (_, i) => [4 + i, brow(4 + i), 1, her ? 0.9 : 1.4, K, 0.008])));
  paint([...sides(() => [[10, 6.5, 4.5, 2.6, BL]]), [-1, 9, 2, 2.6, '#955731', 0.02]], 0.012);
  if (c.bindi) paint([[-1, 21, 2, 2, '#e01522', 0.012]]);
  const open = J(face, 0, 0, 0), happy = J(face, 0, 0, 0), shut = J(face, 0, 0, 0);
  paint([...sides(() => [[5, 9.5, 7, 8, '#f6f1ea']])], 0.012, open);
  const pupils = paint([...[-1, 1].flatMap((s) => { const x = s < 0 ? -11 : 6; return [[x, 9.5, 5, 7.6, BROWN, 0], [x + 0.7, 10, 3.6, 6.6, K, 0.003], [x + 0.6, 14, 1.9, 2, '#fff', 0.006], [x + 3, 10.8, 1.2, 1.3, '#fff', 0.006]]; })], 0.018, open);
  paint(sides(() => [[4, 16.6, 1, 1, K], [5, 17.4, 7, 1.2, K], [12, 16.6, 1, 1.2, K], ...(her ? [[13, 17.4, 1, 1, K]] : [])]), 0.032, open);
  paint(sides(() => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => [8 + i, 13.6 - (i * i) / 5.2, 1, 1.5, K])), 0.032, happy);
  paint(sides(() => [[4, 12, 9, 1.2, K]]), 0.032, shut);
  const curve = (n, d, col, y0) => Array.from({ length: n * 2 }, (_, i) => { const x = i - n; return [x, y0 + (((x + 0.5) / n) ** 2) * d, 1, 1.1, col]; });
  const mouths = {
    smile: paint(curve(5, 2.2, RED, 3.6), 0.024), calm: paint([[-2.5, 4.4, 5, 1.1, RED]], 0.024), sad: paint(curve(4, -1.8, RED, 5), 0.024),
    laugh: paint([...Array.from({ length: 14 }, (_, i) => { const x = i - 7, h = 5 * Math.sqrt(1 - ((x + 0.5) / 7.2) ** 2); return [x, 7 - h, 1, h, '#8e1a1f']; }), [-6, 5.6, 12, 1.4, '#fbf6ee', 0.006]], 0.02),
  };
  if (c.glasses) paint([...sides(() => [[3.6, 8.6, 1.2, 10, K], [12.4, 8.6, 1.2, 10, K], [3.6, 8.6, 10, 1.2, K], [3.6, 17.8, 10, 1.4, K]]), [-3.6, 13.6, 7.2, 1.2, K]], 0.075);
  root.traverse((m) => { if (m.isMesh && m.parent?.parent !== face) m.castShadow = m.receiveShadow = true; });

  const phase = her ? 0 : 1.3; let keys = [{ t: 0, pos: [0, 0, 0], yaw: 0, pose: 'idle' }];
  const poseOf = (k, t) => ({ ...Z, ...POSES[k.pose](t + phase) });
  const mix = (a, b, k) => Object.fromEntries(Object.keys(Z).map((n) => [n, lerp(a[n], b[n], k)]));
  V.on((t) => {
    let i = keys.length - 1; while (i > 0 && t < keys[i].t) i--;
    const a = keys[i], b = keys[i + 1]?.cut ? undefined : keys[i + 1], was = a.cut ? undefined : keys[i - 1], k = was ? ease.io(clamp((t - a.t) / 0.28)) : 1;
    const g = b ? clamp((t - a.t) / (b.t - a.t)) : 0, q = /walk|run/.test(a.pose) ? g : ease.io(g);
    const pos = b ? lerp(a.pos, b.pos, q) : a.pos, p = was && k < 1 ? mix(poseOf(was, t), poseOf(a, t), k) : poseOf(a, t);
    let from = was?.yaw ?? a.yaw; const yaw = lerp(from, a.yaw, k);
    root.position.set(pos[0], pos[1] + p.y + p.bob, pos[2]); root.rotation.order = 'YXZ'; root.rotation.x = p.rx; root.rotation.y = yaw + (a.spin ? ease.io(clamp((t - a.t) / a.spin)) * TAU : 0);
    hips.rotation.x = p.lean * 0.4; chest.rotation.set(p.lean * 0.6, p.tw, 0); head.rotation.set(p.hp + (a.tilt ?? 0), p.hy + lerp(was?.turn ?? 0, a.turn ?? 0, k), p.hr);
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const ar = p['a' + s], lg = p['l' + s];
      A[s].sh.rotation.set(-ar[0], 0, sg * ar[1]); A[s].el.rotation.x = -ar[2]; L[s].hp.rotation.x = -lg[0]; L[s].kn.rotation.x = lg[1];
    }
    const speed = b && b.t > a.t ? Math.hypot(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]) / (b.t - a.t) : 0, wind = Math.max(p.stir, clamp(speed / 3)) + (k < 1 ? Math.sin(k * Math.PI) * 0.8 : 0) + 0.12;
    skirt.rotation.x = Math.sin(t * 5 + phase) * 0.035 * wind; skirt.rotation.z = Math.sin(t * 4.1) * 0.025 * wind;
    cloth.forEach((n, j) => { n.rotation.x = (j ? 0.1 : 0.12) * (1 + wind * 1.6) * (j ? 0.75 : 1) + Math.sin(t * 5.5 - j * 0.75) * 0.09 * wind; n.rotation.z = Math.sin(t * 3.1 - j * 0.6) * 0.06 * (0.4 + wind); });
    const mood = a.mood ?? 'smile', bl = (t + phase * 1.7) % 3.1 < 0.12;
    happy.visible = mood === 'happy' || (mood === 'laugh' && !a.eyes); shut.visible = !happy.visible && bl; open.visible = !happy.visible && !bl;
    pupils.position.x = (a.gaze ?? 0) * 1.1 * PX;
    const mo = mood === 'happy' ? 'smile' : mood; for (const n in mouths) mouths[n].visible = n === mo;
  });
  return {
    root, head, cloth: cloth[0], hand: { L: A.L.hand, R: A.R.hand },
    play(ks) {
      V.cuts.push(...ks.filter((k) => k.cut).map((k) => k.t));
      let last = { pos: [0, 0, 0], yaw: 0, pose: 'idle', mood: 'smile' };
      keys = ks.map((k) => { const { spin, turn, tilt, gaze, eyes, cut, ...keep } = last; if (k.pose && !POSES[k.pose]) throw new Error(`unknown pose "${k.pose}" (${POSE_NAMES})`); return (last = { ...keep, ...k }); });
      return this;
    },
  };
}
