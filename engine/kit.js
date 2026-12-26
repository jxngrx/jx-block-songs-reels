// Set pieces, all made from V.blocks. Copy the pattern for anything a song needs: list cubes, jitter them, done.
import { THREE, rng, clamp, ease, satin } from 'voxel';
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

const BOX = new THREE.BoxGeometry(1, 1, 1), V3 = THREE.Vector3, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new V3(0, 1, 0);
/** Straight bar between two points, as an item for V.blocks. */
export const bar = (a, b, w, c, o = {}) => { const d = new V3(...b).sub(new V3(...a)), e = new THREE.Euler().setFromQuaternion(Q.setFromUnitVectors(UP, d.clone().normalize())); return { p: a.map((v, i) => (v + b[i]) / 2), s: [w, d.length(), w], r: [e.x, e.y, e.z], c, ...o }; };
/** Soft light shafts fanning down from `at`, facing +z. Put them behind the people, 2-3 units in front of the back wall. power 0.1-0.3 soothes, more shouts. */
export function beams(V, { at, n = 6, length = 16, spread = 0.9, tilt = 0, width = 1.5, color = '#ffe2b0', power = 0.18, parent = V.scene, seed = 31 } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(...at); parent.add(g);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;vec3 p=position;p.x*=mix(1.,.35,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;void main(){float x=abs(u.x-.5)*2.;gl_FragColor=vec4(c,k*pow(1.-x,1.6)*smoothstep(0.,.55,u.y)*smoothstep(1.,.8,u.y));}' }));
    const w = width * r.range(0.6, 1.7), a = tilt + (n > 1 ? i / (n - 1) - 0.5 : 0) * spread + r.range(-0.05, 0.05), h = G(g, i * 0.05), f = Math.round(r.range(1, 3) * V.duration / 9) || 1, ph = r() * TAU;
    m.raycast = () => {}; m.scale.set(w, length, 1); m.position.y = -length / 2; h.rotation.z = a; h.add(m);
    V.on((t) => { m.material.uniforms.k.value = power * (0.7 + 0.3 * Math.sin((TAU * f * t) / V.duration + ph)); });
  }
  return g;
}
const G = (parent, z = 0) => { const g = new THREE.Group(); g.position.z = z; parent.add(g); return g; };
/** Flowers that burst out of the ground in a ring spreading from `from`, starting at t. size = height of a tall one. */
export function bloom(V, { t, dur = 1.1, n = 320, at = [0, 0, 0], r: R = 14, from = [0, 0], colors = ['#1f5fe0', '#3f7ff0', '#164bb8', '#6ea2ff'], heart = '#ffd257', size = 1.3, lean = [0.25, 0.75], keep = () => true, parent = V.scene, seed = 32 } = {}) {
  const r = rng(seed), fl = []; while (fl.length < n) { const a = r() * TAU, q = Math.sqrt(r()) * R, x = Math.cos(a) * q, z = Math.sin(a) * q; if (!keep(x, z)) { n--; continue; } fl.push({ x, z, h: size * r.range(0.45, 1), c: r.pick(colors), w: size * r.range(0.2, 0.3), y: r() * TAU, d: Math.hypot(x - from[0], z - from[1]), lean: r.range(...lean), j: r() * 0.12 }); }
  const far = Math.max(...fl.map((f) => f.d)), P = 6, per = P + 4, m = new THREE.InstancedMesh(BOX, satin(), n * per), col = new THREE.Color(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.position.set(...at); parent.add(m);
  fl.forEach((f, i) => { for (let j = 0; j < per; j++) m.setColorAt(i * per + j, col.set(j < P ? f.c : j === P ? heart : '#3f8f4a').multiplyScalar(r.range(0.88, 1.12))); });
  const head = new THREE.Matrix4(), loc = new THREE.Matrix4(), e = new THREE.Euler(), p = new V3(), s = new V3(), set = (i, base, x, y, z, rx, ry, rz, a, b, c) => { loc.compose(p.set(x, y, z), Q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.set(a, b, c)); m.setMatrixAt(i, base ? M.multiplyMatrices(base, loc) : loc); };
  let was = -1;
  V.on((T) => {
    for (let o = m; o; o = o.parent) if (!o.visible) return;
    const k = clamp((T - t) / dur, 0, 1.5); if (k === was) return; was = k;
    fl.forEach((f, i) => {
      const q = clamp((k - (f.d / far) * 0.75 - f.j) / 0.3), g = q <= 0 ? 0 : Math.max(0.001, ease.back(q)), h = f.h * g, w = f.w * g, o = i * per;
      head.compose(new V3(f.x, h, f.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(f.lean, f.y * 0.25 - 0.8, 0, 'YXZ')), new V3(1, 1, 1));
      for (let j = 0; j < P; j++) { const a = (j / P) * TAU; set(o + j, head, Math.sin(a) * w * 0.85, w * 0.12, Math.cos(a) * w * 0.85, -0.35, a, 0, w * 0.8, w * 0.28, w * 1.15); }
      set(o + P, head, 0, w * 0.2, 0, 0, 0, 0, w * 0.62, w * 0.4, w * 0.62); set(o + P + 1, null, f.x, h / 2, f.z, 0, 0, 0, w * 0.24, h, w * 0.24);
      for (const [j, sg] of [[2, 1], [3, -1]]) set(o + P + j, null, f.x + sg * w * 0.6, h * (0.25 + j * 0.06), f.z, 0, f.y, sg * 0.5, w * 1.1, w * 0.14, w * 0.5);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return m;
}
/** Bicycle facing +z, wheels turn with `dist(t)` = distance travelled. Riders: driver at [0, 0.95, -0.1] pose pedal, passenger at [0, 0.95, -1.25] pose ride. */
export function cycle(V, { color = '#1f5fe0', dist = () => 0, parent = V.scene } = {}) {
  const g = G(parent), K = '#23263a', C = '#d9dde6', wheels = [1.65, -1.45].map((z) => { const w = new THREE.Group(); w.position.set(0, 0.78, z); g.add(w); const it = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; it.push({ p: [0, Math.cos(a) * 0.72, Math.sin(a) * 0.72], s: [0.13, 0.13, 0.23], r: [a, 0, 0], c: K }); } for (let i = 0; i < 6; i++) it.push({ p: [0, 0, 0], s: [0.03, 1.36, 0.03], r: [(i / 6) * Math.PI, 0, 0], c: C }); it.push({ p: [0, 0, 0], s: [0.24, 0.2, 0.2], c: C }); V.blocks(it, { parent: w }); return w; });
  V.blocks([bar([0, 0.78, -1.45], [0, 0.85, 0.05], 0.1, color), bar([0, 0.85, 0.05], [0, 1.75, 1.2], 0.13, color), bar([0, 1.75, -0.35], [0, 1.72, 1.2], 0.13, color), bar([0, 0.85, 0.05], [0, 1.95, -0.4], 0.12, color), bar([0, 0.78, -1.45], [0, 1.75, -0.35], 0.1, color), bar([0, 0.78, 1.65], [0, 2.25, 1.1], 0.12, C),
    { p: [0, 2.3, 1.02], s: [1.35, 0.1, 0.1], c: C }, ...[-1, 1].map((s) => ({ p: [s * 0.62, 2.3, 0.9], s: [0.14, 0.14, 0.34], c: K })), { p: [0, 2.0, -0.42], s: [0.42, 0.14, 0.62], c: K }, { p: [0, 1.88, -1.4], s: [0.6, 0.1, 1.05], c: K }, bar([0.2, 0.78, -1.45], [0.2, 1.85, -1.65], 0.07, C), bar([-0.2, 0.78, -1.45], [-0.2, 1.85, -1.65], 0.07, C),
    { p: [0, 1.98, 1.42], s: [0.26, 0.26, 0.2], c: '#fff0c0', glow: 1.8 }, { p: [0, 1.55, 1.75], s: [0.24, 0.07, 0.7], r: [0.35, 0, 0], c: color }, { p: [0, 1.6, -1.5], s: [0.24, 0.07, 0.9], c: color }].map((x) => ({ ...x, c: x.c ?? color })), { parent: g });
  const crank = G(g); crank.position.set(0, 0.85, 0.05); V.blocks([{ p: [0.2, 0.17, 0], s: [0.08, 0.4, 0.1], c: C }, { p: [-0.2, -0.17, 0], s: [0.08, 0.4, 0.1], c: C }, { p: [0.34, 0.36, 0], s: [0.3, 0.07, 0.2], c: K }, { p: [-0.34, -0.36, 0], s: [0.3, 0.07, 0.2], c: K }], { parent: crank });
  V.on((t) => { const a = dist(t) / 0.78; wheels.forEach((w) => (w.rotation.x = a)); crank.rotation.x = a * 0.7; g.rotation.z = Math.sin(a * 0.7) * 0.025; });
  return g;
}
/** Folded paper planes. path(i, k, r) -> [x, y, z] for plane i at its own progress k 0-1; each leaves at t0 + i * every and lives `life` s. */
export function planes(V, { n = 60, t0 = 0, every = 0.03, life = 2.5, size = 0.6, path, color = '#fbf7ee', parent = V.scene } = {}) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.9, 0.62, 0.1, -0.6, 0.06, 0.04, -0.6, 0, 0, 0.9, -0.06, 0.04, -0.6, -0.62, 0.1, -0.6, 0, 0, 0.9, 0.06, 0.04, -0.6, 0, -0.28, -0.55, 0, 0, 0.9, 0, -0.28, -0.55, -0.06, 0.04, -0.6], 3)); geo.computeVertexNormals();
  const m = new THREE.InstancedMesh(geo, satin({ color, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.12 }), n); m.frustumCulled = false; m.castShadow = true; parent.add(m); const o = new THREE.Object3D(), a = new V3();
  V.on((t) => { for (let i = 0; i < n; i++) { const k = (t - t0 - i * every) / life, on = k > 0 && k < 1; o.scale.setScalar(on ? size * Math.min(1, k * 8, (1 - k) * 8) : 0); if (on) { o.position.set(...path(i, k)); a.set(...path(i, k + 0.01)); o.lookAt(a); o.rotateZ(Math.sin(t * 3 + i) * 0.35); } o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
  return m;
}
