// Set pieces, all made from V.blocks. Copy the pattern for anything a song needs: list cubes, jitter them, done.
import { THREE, rng, clamp } from 'voxel';
const TAU = Math.PI * 2;

export function floor(V, { w = 24, d = 24, at = [0, 0, 0], tile = 2, colors = ['#d9b48c', '#c79a72', '#b9855f', '#e2c29c'], gap = 0.04, bump = 0.05, seed = 1, ...o } = {}) {
  const r = rng(seed), it = [];
  for (let x = -w / 2; x < w / 2; x += tile) for (let z = -d / 2; z < d / 2; z += tile) it.push({ p: [at[0] + x + tile / 2, at[1] - 0.5 + r() * bump, at[2] + z + tile / 2], s: [tile - gap, 1, tile - gap], c: r.pick(colors) });
  it.push({ p: [at[0], at[1] - 0.6, at[2]], s: [w, 1, d], c: '#4a2c1e' });
  return V.blocks(it, o);
}
/** Brick wall in the XY plane; hole(x,y) => true leaves an opening. Bricks poke out by random depths. */
export function wall(V, { w = 12, h = 8, at = [0, 0, 0], depth = 1.2, brick = [0.9, 0.45], colors = ['#c08a6c', '#b67d62', '#cd9a7a', '#aa7059', '#c49080'], hole, bump = 0.14, seed = 2, ...o } = {}) {
  const r = rng(seed), it = [], [bw, bh] = brick;
  for (let y = 0, j = 0; y < h - 0.01; y += bh, j++) for (let x = -w / 2 - (j % 2 ? bw / 2 : 0); x < w / 2; x += bw) {
    const a = Math.max(x, -w / 2), b = Math.min(x + bw, w / 2), cx = (a + b) / 2, cy = y + bh / 2;
    if (b - a < 0.05 || hole?.(cx, cy)) continue;
    it.push({ p: [at[0] + cx, at[1] + cy, at[2]], s: [b - a - 0.015, bh - 0.015, depth + r() * bump], c: r.pick(colors) });
  }
  return V.blocks(it, o);
}
/** Haveli gate: brick mass, stepped arch, parapet, corner chhatris, two lamps. The big flat top band is where words go. */
export function gate(V, { at = [0, 0, 0], w = 11, h = 9, arch = [4.4, 5.6], depth = 2, colors, trim = '#d9a060', ...o } = {}) {
  const [aw, ah] = arch, g = new THREE.Group(); (o.parent ?? V.scene).add(g); g.position.set(...at);
  const top = (x) => ah - 1.5 + 1.5 * Math.sqrt(clamp(1 - (x / (aw / 2)) ** 2)), it = [];
  wall(V, { w, h, depth, colors, parent: g, hole: (x, y) => Math.abs(x) < aw / 2 && y < top(x) });
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI, x = -Math.cos(a) * (aw / 2 + 0.12), y = ah - 1.5 + Math.sin(a) * 1.62; it.push({ p: [x, y, 0], s: [0.62, 0.5, depth + 0.5], c: trim, r: [0, 0, 0] }); }
  for (const s of [-1, 1]) {
    it.push({ p: [s * (aw / 2 + 0.12), (ah - 1.5) / 2, 0], s: [0.5, ah - 1.5, depth + 0.4], c: '#cf9a6a' }, { p: [s * (w / 2 - 0.9), 0.35, 0.1], s: [2.2, 0.7, depth + 0.7], c: '#c08a66' });
    const lx = s * (aw / 2 + 1.6);
    it.push({ p: [lx, 2.9, depth / 2 + 0.1], s: [0.95, 1.9, 0.16], c: '#5a2e1c' }, { p: [lx, 2.2, depth / 2 + 0.32], s: [0.5, 0.12, 0.4], c: '#8a4a22' }, { p: [lx, 2.5, depth / 2 + 0.34], s: [0.2, 0.44, 0.2], c: '#ffd9a0', glow: 3 });
    V.lamp([lx, 2.6, depth / 2 + 0.9], { parent: g, power: 9, dist: 9 });
    it.push({ p: [s * (w / 2 - 0.9), h + 1.25, 0], s: [2.3, 0.22, depth + 0.7], c: trim }, { p: [s * (w / 2 - 0.9), h + 1.5, 0], s: [1.5, 0.35, depth], c: trim });
    for (const q of [-0.7, 0.7]) it.push({ p: [s * (w / 2 - 0.9) + q, h + 0.75, 0.6], s: [0.2, 0.9, 0.2], c: trim });
  }
  it.push({ p: [0, h + 0.12, 0], s: [w + 0.7, 0.32, depth + 0.8], c: trim }, { p: [0, h - 3.02, depth / 2 + 0.12], s: [w, 0.16, 0.3], c: '#cf9a6a' });
  for (let x = -w / 2 + 2.4; x < w / 2 - 2.2; x += 0.62) it.push({ p: [x, h + 0.5, 0.5], s: [0.36, 0.5, 0.5], c: '#c98b5a' });
  V.blocks(it, { parent: g });
  return g;
}
/** Tree: brown trunk boxes under a canopy of large loose cubes. Blossom = pass pinks as leaves. */
export function tree(V, { at = [0, 0, 0], h = 4, r: rad = 2.2, n = 110, leaves = ['#3f8f3a', '#4fa544', '#2f7431', '#67b552'], trunk = '#7a4c30', seed = 4, ...o } = {}) {
  const r = rng(seed), it = [];
  for (let i = 0; i < 6; i++) it.push({ p: [at[0] + (r() - 0.5) * 0.18, at[1] + ((i + 0.5) * h) / 6, at[2] + (r() - 0.5) * 0.18], s: [0.55 - i * 0.04, h / 6 + 0.02, 0.55 - i * 0.04], c: trunk });
  for (let i = 0; i < 4; i++) { const a = r() * TAU; it.push({ p: [at[0] + Math.cos(a) * 0.7, at[1] + h * 0.88, at[2] + Math.sin(a) * 0.7], s: [0.22, 1.5, 0.22], r: [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8], c: trunk }); }
  for (let i = 0; i < n; i++) { const a = r() * TAU, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), k = rad * (0.55 + r() * 0.45); it.push({ p: [at[0] + Math.cos(a) * q * k, at[1] + h + rad * 0.35 + z * k * 0.62, at[2] + Math.sin(a) * q * k], s: r.range(0.35, 0.85) * rad * 0.45, c: r.pick(leaves) }); }
  return V.blocks(it, { jitter: 0.12, ...o });
}
/** Town house facing +z, warm lit windows. */
export function house(V, { at = [0, 0, 0], yaw = 0, w = 5, h = 6, d = 5, color = '#8a5a6e', lit = 0.7, seed = 5, parent = V.scene } = {}) {
  const r = rng(seed), it = [], g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; parent.add(g);
  for (let y = 0; y < h; y += 1) for (let x = -w / 2; x < w / 2 - 0.01; x += 1.25) it.push({ p: [x + 0.625, y + 0.5, 0], s: [1.245, 0.995, d + r() * 0.06], c: color });
  it.push({ p: [0, h + 0.12, 0], s: [w + 0.4, 0.3, d + 0.4], c: '#c99a6a' });
  for (let fl = 0; fl < Math.floor(h / 2.4); fl++) for (let x = -w / 2 + 1; x < w / 2 - 0.4; x += 1.5) {
    const y = 1.5 + fl * 2.4, on = r() < lit;
    it.push({ p: [x, y, d / 2 + 0.05], s: [0.95, 1.35, 0.16], c: '#d8b083' }, on ? { p: [x, y, d / 2 + 0.1], s: [0.7, 1.1, 0.14], c: '#ffcf8c', glow: 1.25 } : { p: [x, y, d / 2 + 0.1], s: [0.7, 1.1, 0.14], c: r.pick(['#2d5f73', '#a03038', '#3a7a4a']) }, { p: [x, y - 0.75, d / 2 + 0.22], s: [1.05, 0.12, 0.36], c: '#b98452' });
    if (r() < 0.5) for (let i = 0; i < 5; i++) it.push({ p: [x - 0.4 + i * 0.2, y - 0.6, d / 2 + 0.28], s: [0.2, r.range(0.14, 0.3), 0.2], c: r.pick(['#3f8f3a', '#2f7431', '#e8567f']) });
  }
  V.blocks(it, { parent: g });
  return g;
}
/** Layered silhouette ridges around the horizon. */
export function hills(V, { at = [0, 0, 0], radius = 120, layers = ['#7a4a63', '#5b3a5c'], h = 14, seed = 6, arc = TAU, ...o } = {}) {
  const r = rng(seed), it = [];
  layers.forEach((c, l) => { const R = radius * (1 - l * 0.14), n = Math.round((R * arc) / 5); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 - arc / 2 + (i / n) * arc, y = h * (1 - l * 0.3) * (0.45 + 0.3 * Math.sin(i * 0.31 + l * 2) + 0.25 * Math.sin(i * 0.13 + 1) + r() * 0.12); it.push({ p: [at[0] + Math.cos(a) * R, at[1] + y / 2 - 1, at[2] + Math.sin(a) * R], s: [5.6, y + 2, 5.6], r: [0, -a, 0], c }); } });
  return V.blocks(it, { shadow: false, ...o });
}
/** Dark water with drifting glitter bars under the light source. */
export function water(V, { at = [0, 0, 0], w = 120, d = 80, color = '#2a3f66', glint = '#ffd29a', n = 240, spread = 0.18, power = 1.6, parent = V.scene, seed = 7 } = {}) {
  const r = rng(seed); V.blocks([{ p: [at[0], at[1] - 0.5, at[2]], s: [w, 1, d], c: color }], { parent });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(glint).multiplyScalar(power) }), n), M = new THREE.Matrix4(); parent.add(mesh); mesh.frustumCulled = false;
  const ps = Array.from({ length: n }, () => { const z = r(); return { x: (r() + r() - 1) * w * spread * (0.4 + z), z: (z - 0.5) * d, l: r.range(0.4, 2.6) * (0.5 + z), a: r() * TAU, f: Math.round(r.range(0.5, 1.5) * V.duration) }; });
  V.on((t) => { ps.forEach((p, i) => { const k = clamp(0.5 + 0.7 * Math.sin(p.a + (p.f * TAU * t) / V.duration)); M.makeScale(p.l * k, k > 0.05 ? 1 : 0, 1).setPosition(at[0] + p.x, at[1] + 0.03, at[2] + p.z); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; });
  return mesh;
}
/** Pixel disc: sun or full moon; cut > 0 bites a crescent out of it. Faces +z. */
export function disc(V, { at, r: R = 6, cells = 26, color = '#ffd7a0', glow = 1.3, cut = 0, parent = V.scene } = {}) {
  const u = (2 * R) / cells, it = [];
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const x = (i + 0.5) * u - R, y = (j + 0.5) * u - R; if (Math.hypot(x, y) < R && !(cut && Math.hypot(x - R * cut, y - R * cut * 0.5) < R * 0.86)) it.push({ p: [x, y, 0], s: [u * 1.01, u * 1.01, u], c: color, glow }); }
  const g = V.blocks(it, { parent, jitter: 0.06 }); g.position.set(...at); return g;
}
export function stars(V, { n = 420, radius = 320, size = 0.9, color = '#e6ecff', from = 0.08, parent = V.scene, seed = 8 } = {}) {
  const r = rng(seed), it = Array.from({ length: n }, () => { const a = r() * TAU, y = from + r() * (0.98 - from), q = Math.sqrt(1 - y * y); return { p: [Math.cos(a) * q * radius, y * radius, Math.sin(a) * q * radius], s: size * r.range(0.4, 1.4), c: color, glow: r.range(0.6, 1.6) }; });
  const g = V.blocks(it, { parent }); g.traverse((m) => m.material && (m.material.fog = false)); return g;
}
/** Sagging string of bulbs between two points. */
export function lights(V, { a, b, n = 22, sag = 1, colors = ['#ffdca0'], size = 0.13, glow = 2.4, parent = V.scene } = {}) {
  const it = []; for (let i = 0; i <= n; i++) { const k = i / n, p = a.map((v, j) => v + (b[j] - v) * k); p[1] -= 4 * sag * k * (1 - k); it.push({ p, s: size, c: colors[i % colors.length], glow }); }
  return V.blocks(it, { parent, jitter: 0 });
}
export function flowers(V, { at = [0, 0, 0], w = 10, d = 10, n = 160, colors = ['#f0567f', '#ffd257', '#fff', '#c17ae0'], keep = () => true, seed = 10, ...o } = {}) {
  const r = rng(seed), it = []; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * d, h = r.range(0.2, 0.6); if (!keep(x, z)) continue; it.push({ p: [at[0] + x, at[1] + h / 2, at[2] + z], s: [0.06, h, 0.06], c: '#3f8f3a' }, { p: [at[0] + x, at[1] + h, at[2] + z], s: [0.24, 0.12, 0.24], c: r.pick(colors) }); }
  return V.blocks(it, o);
}
export function clouds(V, { n = 14, at = [0, 40, -80], box = [180, 14, 60], color = '#fff', seed = 12, ...o } = {}) {
  const r = rng(seed), it = []; for (let i = 0; i < n; i++) { const c = [at[0] + (r() - 0.5) * box[0], at[1] + (r() - 0.5) * box[1], at[2] + (r() - 0.5) * box[2]]; for (let j = 0; j < 5; j++) it.push({ p: [c[0] + (j - 2) * 2.4, c[1] + r() * 1.2, c[2] + r() * 2], s: [3.4, r.range(1, 2.6), 3], c: color }); }
  return V.blocks(it, { shadow: false, ...o });
}
/** Glowing voxel heart; returns a group, so parent it to a hand or animate it. */
export function heart(V, { at = [0, 0, 0], size = 1, color = '#ff3b4e', glow = 1.5, parent = V.scene } = {}) {
  const it = [], N = 9, u = size / N; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (let k = -3; k <= 3; k++) { const x = i / 7, y = j / 7, z = k / 5; if ((x * x + y * y + z * z - 1) ** 3 - x * x * y ** 3 < 0 && Math.abs(i) + Math.abs(j) + Math.abs(k) > 2) it.push({ p: [i * u * 0.6, j * u * 0.6, k * u * 0.6], s: u * 0.6, c: color, glow }); }
  const g = V.blocks(it, { parent, jitter: 0.25 }); g.position.set(...at); return g;
}
/** Hanging lantern: frame, glowing core, its own light. */
export function lantern(V, { at = [0, 0, 0], size = 0.5, color = '#ffd08a', power = 4, parent = V.scene } = {}) {
  const s = size, it = [{ p: [0, 0, 0], s: [s * 0.55, s * 0.75, s * 0.55], c: color, glow: 1.8 }, { p: [0, s * 0.5, 0], s: [s, s * 0.14, s], c: '#d9a441' }, { p: [0, -s * 0.5, 0], s: [s, s * 0.14, s], c: '#d9a441' }, { p: [0, s * 0.72, 0], s: [s * 0.3, s * 0.3, s * 0.1], c: '#d9a441' }];
  for (const x of [-1, 1]) for (const z of [-1, 1]) it.push({ p: [x * s * 0.42, 0, z * s * 0.42], s: [s * 0.1, s, s * 0.1], c: '#d9a441' });
  const g = V.blocks(it, { parent }); g.position.set(...at); g.light = V.lamp([0, 0, 0], { parent: g, power, dist: 10, color: '#ffb35c' }); return g;
}
