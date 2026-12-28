// Runs the scene's own JS and sends each sub-frame's positions, colours and lights to Rust. Draws nothing.
import * as THREE from 'three';
import { Studio, RIM } from 'voxel';
const fail = (e) => fetch('/error', { method: 'POST', body: String(e?.stack || e) });
addEventListener('error', (e) => fail(e.error || e.message)); addEventListener('unhandledrejection', (e) => fail(e.reason));
const job = await (await fetch('/job')).json(), me = +new URLSearchParams(location.search).get('w'), CHUNK = 30, no = (why) => { throw new Error('the fast renderer cannot draw this scene yet: ' + why); }, LAMPS = 64;
const { default: scene } = await import('/project/' + job.scene), V = new Studio({ scale: job.scale, quality: job.quality, wide: scene.wide, duration: scene.duration, fps: scene.fps ?? 30 });
await scene.build(V); V.finish();
const post = (u, body) => fetch(u, { method: 'POST', body }).then((r) => { if (!r.ok) throw new Error(u); });
if (me === job.workers) await post('/warn', JSON.stringify(V.audit()));
else {
  const first = Math.round((job.from ?? 0) * V.fps), total = Math.round((job.to ?? scene.duration) * V.fps) - first, ms = [], beams = [], boxes = new Map(); // boxes: copies of a block, drawn from 16 numbers each. Everything else goes over as loose triangles
  V.scene.traverse((o) => {
    if ((o.isLight && !o.isPointLight && ![V.sun, V.dome, V.amb].includes(o)) || o.isSprite || o.isPoints || o.isLine) no(o.type);
    if (!o.isMesh || o === V.sky) return;
    const m = o.material, g = o.geometry, G = g.parameters;
    if (m.isShaderMaterial && m.uniforms.k && m.uniforms.c && g.type === 'PlaneGeometry') return beams.push(o);
    if (o.isSkinnedMesh || o.morphTargetInfluences?.length || Array.isArray(m) || !(m.isMeshPhongMaterial || m.isMeshBasicMaterial) || m.transparent || m.side === 1 || !m.depthTest || !m.depthWrite || m.wireframe) no(`${g.type} with ${m.type}`);
    if (m.isMeshPhongMaterial && (m.shininess !== 30 || m.specular.getHex() !== 0x4a4a4a || !String(m.onBeforeCompile).includes('rim'))) no('a material that is not satin()');
const block = o.isInstancedMesh && g.type === 'BoxGeometry' && !m.map && m.side === 0 && g.attributes.position.count === 24 && Math.abs(g.attributes.position.getX(0) - G.width / 2) < 1e-6 && Math.abs(g.attributes.position.getY(0) - G.height / 2) < 1e-6; if (block) boxes.set(o, [G.width, G.height, G.depth]); else if (o.isInstancedMesh && (m.map || o.instanceColor || o.count * g.attributes.position.count > 20000)) no('many copies of a shape that is not a block');
    if (m.map && (m.side || !m.map.flipY || m.map.repeat.x !== 1 || m.map.repeat.y !== 1 || m.map.offset.x || m.map.offset.y || m.color.r !== m.color.g || m.color.g !== m.color.b)) no('an unusual texture');
    ms.push(o);
  });
  const corners = (o) => (o.geometry.index ?? o.geometry.attributes.position).count * (o.isInstancedMesh ? o.instanceMatrix.count : 1);
  if (V.W % 4 || V.H % 4) no('this picture size'); const id = new Map(ms.map((o, k) => [o, k])), start = new Map(); let ni = 0, nv = 0;
  for (const o of ms) if (boxes.has(o)) { start.set(o, ni); ni += o.instanceMatrix.count; } else { start.set(o, nv); nv += corners(o); }
  const inst = (b, f, u, o) => { const a = b.instanceMatrix.array, c = b.instanceColor?.array, m = b.material.color, k = id.get(b), n = b.instanceMatrix.count, D = [...boxes.get(b), 1]; for (let i = 0; i < n; i++) { const q = i * 16; for (let r = 0; r < 3; r++) for (let l = 0; l < 4; l++) f[o++] = i < b.count ? a[q + l * 4 + r] * D[l] : 0; f[o++] = m.r * (c ? c[i * 3] : 1); f[o++] = m.g * (c ? c[i * 3 + 1] : 1); f[o++] = m.b * (c ? c[i * 3 + 2] : 1); u[o++] = k; } return o; };
  // a patch or cloth as loose corners: place, normal, colour (or place on the board), owner
  const patch = (p, f, u, o) => { if (p.isInstancedMesh) return copies(p, f, u, o); const g = p.geometry.attributes, ix = p.geometry.index?.array, n = (p.geometry.index ?? g.position).count, P = g.position.array, N = g.normal.array, c = p.material.color, vc = p.material.vertexColors && g.color?.array, uv = p.material.map && g.uv.array, k = id.get(p); for (let j = 0; j < n; j++) { const i = ix ? ix[j] : j, q = i * 3; f[o++] = P[q]; f[o++] = P[q + 1]; f[o++] = P[q + 2]; f[o++] = N[q]; f[o++] = N[q + 1]; f[o++] = N[q + 2]; if (uv) { f[o++] = uv[i * 2]; f[o++] = 1 - uv[i * 2 + 1]; f[o++] = 0; } else { f[o++] = c.r * (vc ? vc[q] : 1); f[o++] = c.g * (vc ? vc[q + 1] : 1); f[o++] = c.b * (vc ? vc[q + 2] : 1); } u[o++] = k; } return o; };
  const copies = (b, f, u, o) => { const g = b.geometry.attributes, ix = b.geometry.index?.array, n = (b.geometry.index ?? g.position).count, c = b.material.color, k = id.get(b), A = b.instanceMatrix.array; for (let i = 0; i < b.instanceMatrix.count; i++) { const e = i * 16, on = i < b.count ? 1 : 0, s = [0, 1, 2].map((l) => A[e + l * 4] ** 2 + A[e + l * 4 + 1] ** 2 + A[e + l * 4 + 2] ** 2 || 1); for (let j = 0; j < n; j++) { const q = (ix ? ix[j] : j) * 3, P = g.position.array, N = g.normal.array; for (let r = 0; r < 3; r++) f[o++] = on * (A[e + r] * P[q] + A[e + 4 + r] * P[q + 1] + A[e + 8 + r] * P[q + 2] + A[e + 12 + r]); for (let r = 0; r < 3; r++) f[o++] = (A[e + r] * N[q]) / s[0] + (A[e + 4 + r] * N[q + 1]) / s[1] + (A[e + 8 + r] * N[q + 2]) / s[2]; f[o++] = c.r; f[o++] = c.g; f[o++] = c.b; u[o++] = k; } } return o; };
  const size = (b) => (boxes.has(b) ? b.instanceMatrix.count * 16 : corners(b) * 10), look = (b) => { const m = b.material, e = m.emissive; return m.color.r + m.color.g * 3 + m.color.b * 7 + (e ? (e.r + e.g * 3 + e.b * 7) * m.emissiveIntensity * 11 : 0) + (b.castShadow ? 1e3 : 0) + (b.receiveShadow ? 2e3 : 0) + (m.map ? m.map.version * 1e4 : 0); }, was = ms.map(look), built = ms.map((b) => b.geometry.attributes.position.version);
  if (me === 0) {
    const B = new ArrayBuffer((8 + ms.length * 8 + ni * 16 + nv * 10) * 4), F = new Float32Array(B), U = new Uint32Array(B), maps = ms.filter((m) => m.material.map); U.set([ms.length, ni, nv, total, V.W, V.H, V.fps, maps.length]); let o = 8;
    for (const m of ms) { const a = m.material, lit = a.isMeshPhongMaterial; if (lit) F.set(a.emissive.toArray().map((x) => x * a.emissiveIntensity), o); U[o + 3] = (lit ? 1 : 0) | (a.fog ? 2 : 0) | (m.receiveShadow ? 4 : 0) | (m.castShadow ? 8 : 0) | (boxes.has(m) ? 0 : 16) | (a.side === 2 ? 32 : 0) | (a.map ? 64 : 0); U[o + 4] = start.get(m); U[o + 5] = size(m) / (boxes.has(m) ? 16 : 10); F[o + 6] = a.color.r; o += 8; }
    for (const b of ms) if (boxes.has(b)) o = inst(b, F, U, o);
    for (const p of ms) if (!boxes.has(p)) o = patch(p, F, U, o);
    const boards = maps.flatMap((m) => { const im = m.material.map.image, c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return [new Uint32Array([id.get(m), c.width, c.height]), x.getImageData(0, 0, c.width, c.height).data]; });
    await post('/meta', new Blob([B, ...boards]));
  }
  let parts = [], N = 0; const last = new Map(), w = new THREE.Vector3(), w2 = new THREE.Vector3(), vp = new THREE.Matrix4(), ivp = new THREE.Matrix4(), ver = (b) => (b.isInstancedMesh ? `${b.instanceMatrix.version}/${b.instanceColor?.version}/${b.count}` : b.geometry.attributes.position.version);
  const vis = [], shafts = [], lamps = [];
  const walk = (o, parent) => { if (!o.visible) return; if (o.matrixAutoUpdate) o.updateMatrix(); if (parent) o.matrixWorld.multiplyMatrices(parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); if (o.isMesh) { if (id.has(o)) vis.push(o); else if (o !== V.sky) shafts.push(o); } else if (o.isPointLight) lamps.push(o); for (const c of o.children) walk(c, o); };
  const rows = (e, f, o) => { for (let r = 0; r < 3; r++) for (let l = 0; l < 4; l++) f[o++] = e[l * 4 + r]; return o; };
  V.post.render = () => {}; V.renderer.clear = () => {}; V.renderer.setRenderTarget = () => {};
  V.renderer.render = (sc, cam) => {
    if (sc !== V.scene) return;
    N++; vis.length = shafts.length = lamps.length = 0; walk(sc); cam.updateMatrixWorld(); for (const l of [V.sun, V.dome]) l.shadow.updateMatrices(l, cam);
    if (lamps.length > LAMPS) no(lamps.length + ' lamps at once'); for (const b of vis) { const k = id.get(b); if (look(b) !== was[k]) no('a block whose material changes'); if (b.matrixWorld.determinant() < 0) no('a mirrored object'); }
    const a = new Float32Array(116 + LAMPS * 8); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); a.set(vp.elements, 0); a.set(V.sun.shadow.matrix.elements, 16); a.set(V.dome.shadow.matrix.elements, 32);
    w.setFromMatrixPosition(cam.matrixWorld).toArray(a, 48); const v = cam.matrixWorldInverse.elements; a.set([-v[2], -v[6], -v[10], -v[14]], 52);
    [V.sun, V.dome].forEach((l, i) => { w.setFromMatrixPosition(l.matrixWorld).sub(w2.setFromMatrixPosition(l.target.matrixWorld)).normalize().toArray(a, 56 + i * 8); a.set([l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity], 60 + i * 8); });
    const m = V.amb, f = sc.fog, s = V.sky.material.uniforms; a.set([m.color.r * m.intensity, m.color.g * m.intensity, m.color.b * m.intensity], 72); RIM.value.toArray(a, 76); a[79] = V.H; a.set([f.color.r, f.color.g, f.color.b, f.near, f.far, lamps.length], 80); s.a.value.toArray(a, 88); s.b.value.toArray(a, 92); s.c.value.toArray(a, 96); a.set(ivp.copy(vp).invert().elements, 100);
    lamps.forEach((q, i) => { const o = 116 + i * 8; w.setFromMatrixPosition(q.matrixWorld).toArray(a, o); a.set([q.distance || 1e6, q.color.r * q.intensity, q.color.g * q.intensity, q.color.b * q.intensity, q.decay], o + 3); });
    const ch = vis.filter((b) => last.get(b) !== ver(b) && (b.isInstancedMesh || ver(b) !== built[id.get(b)])), D = new ArrayBuffer((3 + vis.length * 13 + shafts.length * 16 + ch.reduce((x, b) => x + 1 + size(b), 0)) * 4), df = new Float32Array(D), du = new Uint32Array(D); let z = 0;
    du[z++] = vis.length; for (const b of vis) du[z++] = id.get(b); for (const b of vis) z = rows(b.matrixWorld.elements, df, z);
    du[z++] = shafts.length; for (const b of shafts) { z = rows(b.matrixWorld.elements, df, z); b.material.uniforms.c.value.toArray(df, z); df[z + 3] = b.material.uniforms.k.value; z += 4; }
    du[z++] = ch.length; for (const b of ch) { last.set(b, ver(b)); du[z++] = id.get(b); z = boxes.has(b) ? inst(b, df, du, z) : patch(b, df, du, z); }
    parts.push(a, D);
  };
  // spoken captions: only the letters, sent when they change
  let capWas; const g2 = V.g2, pic = g2 && g2.drawImage.bind(g2); if (g2) g2.drawImage = (im, ...r) => (im === V.canvas ? g2.clearRect(0, 0, V.W, V.H) : pic(im, ...r));
  const caption = (t) => { const c = V.caps?.groups.find((q) => t >= q.t && t < q.end); if (!c) return [new Uint32Array([0])]; const key = c.t + '/' + Math.min(1, (t - c.t) / 0.12); if (key === capWas) return [new Uint32Array([1])]; capWas = key; const r = Math.ceil(V.caps.size * (Math.min(V.W, V.H) / 1080) * 1.5), y = Math.max(0, Math.round(V.H * V.caps.y) - r), h = Math.min(V.H, y + r * 2) - y; return [new Uint32Array([2, y, h]), g2.getImageData(0, y, V.W, h).data]; };
  const g = V.grade.uniforms, flying = []; 
  // Scenes may leave things behind (a tilt set in one shot and never undone), so every browser lives through the same moments as a single one would: the audit's, then each frame it does not draw.
  if (!job.noAudit) { const R = THREE.Raycaster.prototype, real = R.intersectObjects; R.intersectObjects = () => []; V.audit(); R.intersectObjects = real; }
  let lived = 0; const live = (to) => { for (; lived < to; lived++) { const t = (first + lived + 0.29) / V.fps; V.fns.forEach((f) => f(t)); } };
  for (let c = me; c * CHUNK < total; c += job.workers) {
    live(c * CHUNK); lived = Math.min(total, (c + 1) * CHUNK);
    last.clear(); capWas = undefined;
    for (let k = c * CHUNK; k < Math.min(total, (c + 1) * CHUNK); k++) {
      parts = []; N = 0; const t = (first + k) / V.fps; V.render(t);
      const b = new Blob([new Uint32Array([N]), ...parts, new Float32Array([V.bloom.strength, g.sat.value, ...g.keep.value.toArray(), g.vig.value, g.pure.value, g.vivid.value, g.lift.value]), ...caption(t)]);
      flying.push(post('/f/' + k, b)); if (flying.length > 3) await flying.shift();
    }
  }
  await Promise.all(flying);
}
