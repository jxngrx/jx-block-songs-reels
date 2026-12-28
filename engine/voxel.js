// Voxel lyric-video engine. Everything is a pure function of t (seconds), so any frame renders alone and motion blur
// is real: each output frame averages many sub-frames that jitter time, pixel, sun and sky direction at once.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export { THREE };

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : a + (b - a) * k);
export const ease = {
  linear: (x) => x,
  out: (x) => 1 - (1 - x) ** 3,
  in: (x) => x ** 3,
  io: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2),
  whip: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (14 * x - 8) * (1 - (1 - 2 * x) ** 4) : 1 - 2 ** (6 - 14 * x) * (1 - (2 * x - 1) ** 4)),
  back: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
};
/** Keyframes: kf(t, [[0,a],[1,b,'whip']]) - the ease named on a key shapes the move INTO it. Values: number or array. */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b, e = 'io'] = keys[i];
    return lerp(a, b, ease[e]((t - t0) / (t1 - t0)));
  }
  return keys.at(-1)[1];
}
export function rng(seed = 1) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.pick = (a) => a[Math.floor(r() * a.length)];
  return r;
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const TAU = Math.PI * 2, BOX = new THREE.BoxGeometry(1, 1, 1);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3();
const compose = (p, r, s) => M.compose(P.set(...p), Q.setFromEuler(EU.set(...r)), Array.isArray(s) ? SC.set(...s) : SC.setScalar(s));

/** Self-lit pieces get no sun, so a plain multiplier under 1 would make them darker than their neighbours. */
const shine = (glow) => (glow ? Math.max(glow, 0.7 + 0.3 * glow) : 1);
export const RIM = { value: new THREE.Color() };
/** Satin blocks: a soft highlight from every light, tinted by the block so black hair stays black, and a faint sky-coloured edge where a face turns away. */
export const satin = (o = {}) => { const m = new THREE.MeshPhongMaterial({ shininess: 30, specular: '#4a4a4a', ...o }); m.onBeforeCompile = (s) => { s.uniforms.rim = RIM; s.fragmentShader = 'uniform vec3 rim;\n' + s.fragmentShader.replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularColor *= diffuseColor.rgb;').replace('#include <opaque_fragment>', 'outgoingLight += rim * (0.25 + diffuseColor.rgb) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>'); }; return m; };
// Last look before the screen, in linear light: highlights roll off instead of clipping, colour can be held back, edges fall away.
const GRADE = { uniforms: { tDiffuse: { value: null }, sat: { value: 1 }, keep: { value: new THREE.Color('#1f5fe0') }, vig: { value: 0.2 }, pure: { value: 0.12 }, vivid: { value: 0.35 }, lift: { value: 1.1 } }, // lift: overall brightness; vivid: extra colour for dull tones only, so gold and red keep their shading; pure: how strong a colour must be to survive sat 0; 1.9 keeps a vivid red but not skin, wood or pink
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig,pure,vivid,lift;uniform vec3 keep;varying vec2 u;const vec3 L=vec3(.2126,.7152,.0722);
  void main(){vec3 c=texture2D(tDiffuse,u).rgb*lift;float l=dot(c,L);float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));c=max(mix(vec3(l),c,1.+vivid*lo/(hi+1e-4)),0.);vec3 d=c-l,k=keep-dot(keep,L);
  float same=smoothstep(.7,.93,dot(d,k)/(length(d)*length(k)+1e-5))*smoothstep(pure,pure+.28,length(d)/(l+.05));
  c=mix(vec3(l)*vec3(1.02,1.,.97),c,max(sat,same));
  vec2 q=(u-.5)*vec2(.85,1.);c*=1.-vig*smoothstep(.12,.55,dot(q,q)*1.6);
  vec3 over=max(c-.72,0.);c=min(c,.72)+.28*(1.-exp(-over/.42));gl_FragColor=vec4(c,1.);}` };

/** Box whose faces are split into patches of slightly different brightness: the hand-laid look of the style. */
export function patchBox(w, h, d, color, { patch = 0.5, jitter = 0.09, taper = 1, seed = 7 } = {}) {
  const n = (x) => Math.max(1, Math.round(x / patch)), r = rng(seed + w * 31 + h * 17 + d * 7);
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = lerp(taper, 1, p.getY(i) / h + 0.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const c = new Float32Array(p.count * 3);
  for (let q = 0; q < p.count; q += 6) c.fill(1 + (r() * 2 - 1) * jitter, q * 3, (q + 6) * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, satin({ color, vertexColors: true }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------- Devanagari / Latin text to voxels ----------
const FONT = '"Baloo 2","Mukta","Noto Sans Devanagari","Kohinoor Devanagari","Nirmala UI",sans-serif';
const wordCache = new Map();
/** Rasterise a word into cells {x,y} on a grid of `res` cells per em; the browser does conjunct and matra shaping. */
export function wordCells(text, res = 22, weight = 800) {
  const key = text + res + weight;
  if (wordCache.has(key)) return wordCache.get(key);
  const k = 8, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), font = `${weight} ${res * k}px ${FONT}`;
  g.font = font;
  const m = g.measureText(text), pad = 2, x0 = Math.ceil(m.actualBoundingBoxLeft / k) + pad;
  const up = Math.ceil(m.actualBoundingBoxAscent / k) + pad, down = Math.ceil(m.actualBoundingBoxDescent / k) + pad;
  const W = Math.ceil(m.actualBoundingBoxRight / k) + x0 + pad, H = up + down;
  cv.width = W * k; cv.height = H * k;
  g.font = font; g.lineJoin = 'round'; g.lineWidth = res * k * 0.05; g.strokeText(text, x0 * k, up * k); g.fillText(text, x0 * k, up * k);
  const px = g.getImageData(0, 0, W * k, H * k).data, cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0;
    for (let j = 0; j < k; j += 2) for (let i = 0; i < k; i += 2) a += px[((y * k + j) * W * k + x * k + i) * 4 + 3];
    if (a / (255 * (k / 2) ** 2) > 0.46) cells.push([x, up - y - 1]);
  }
  if (!cells.length) throw new Error(`no voxels for "${text}": missing font?`);
  const minX = Math.min(...cells.map((c) => c[0])), w = Math.max(...cells.map((c) => c[0])) - minX + 1;
  const out = { cells: cells.map(([x, y]) => [x - minX, y]), w, res };
  wordCache.set(key, out);
  return out;
}

export const PAL = { cream: '#f6dcae', white: '#f4f1ea', red: '#d3202c', pink: '#e8285f', gold: '#f2b84b', maroon: '#8e1420', navy: '#2b2f55', coral: '#ef6a4d', blue: '#2f6fc4', leaf: '#8fd04a' };

// ---------- studio ----------
export class Studio {
  constructor({ duration, fps = 30, scale = 1, quality = 1 }) {
    Object.assign(this, { duration, fps, quality, W: Math.round(540 * scale) * 2, H: Math.round(960 * scale) * 2 });
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(1); r.setSize(this.W, this.H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.LinearToneMapping; // filmic curves crush the dusk blues; hex colours should come out as written
    this.canvas = r.domElement;
    const rt = (o = {}) => new THREE.WebGLRenderTarget(this.W, this.H, { type: THREE.HalfFloatType, ...o });
    this.sub = rt(); this.acc = rt({ type: THREE.FloatType, depthBuffer: false });
    this.add = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { t: { value: this.sub.texture }, k: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      // clamp stops one HDR lamp pixel from smearing into fireflies
      fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.))*k,k);}',
    }));
    this.post = new EffectComposer(r, rt());
    this.bloom = new UnrealBloomPass(new THREE.Vector2(this.W, this.H), 0.36, 0.7, 0.72);
    // Glow is picked by the strongest channel as well as by brightness, so a red heart glows red, not only white things; the wide knee makes a haze, not a halo.
    const pick = this.bloom.materialHighPassFilter; pick.uniforms.smoothWidth.value = 0.7;
    pick.fragmentShader = pick.fragmentShader.replace(/float v = [^;]+;/, 'float v = max(luminance(texel.xyz), max(texel.r, max(texel.g, texel.b)) * 0.62);');
    this.post.addPass(new TexturePass(this.acc.texture)); this.post.addPass(this.bloom); this.post.addPass((this.grade = new ShaderPass(GRADE))); this.post.addPass(new OutputPass());

    const s = (this.scene = new THREE.Scene());
    this.camera = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 900);
    s.fog = new THREE.Fog('#000', 60, 400);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,b,c;varying vec3 d;void main(){float h=normalize(d).y;gl_FragColor=vec4(mix(mix(c,b,smoothstep(-.02,.16,h)),a,smoothstep(.12,.5,h)),1.);}',
    }));
    this.sky.renderOrder = -1; this.sky.frustumCulled = false;
    const light = (size) => { const l = new THREE.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 2; s.add(l, l.target); return l; };
    this.sun = light(3072); this.dome = light(1536); this.amb = new THREE.AmbientLight('#fff', 0.4);
    s.add(this.sky, this.amb);
    this.fns = []; this.shots = []; this.envs = []; this.words = []; this.cuts = [];
  }

  /** Per-sub-frame callback for anything custom: V.on((t) => mesh.rotation.y = t). */
  on(fn) { this.fns.push(fn); return fn; }
  /** Group that exists only between two times: keep off-screen sets out of the render. */
  set(from = -1, to = 1e9, parent = this.scene) { const g = new THREE.Group(); parent.add(g); this.on((t) => (g.visible = t >= from && t <= to)); return g; }

  // ---------- static world ----------
  /** The one primitive. items: {p:[x,y,z], s:[w,h,d]|n, c:'#hex', r:[x,y,z], glow:n}. Any glow is self-lit and casts no shadow; > 1 blooms, below 1 is a soft shine that is never duller than the plain colour looks. */
  blocks(items, { parent = this.scene, jitter = 0.08, seed = 3, shadow = true } = {}) {
    const g = new THREE.Group(), r = rng(seed), col = new THREE.Color();
    for (const glow of [false, true]) {
      const list = items.filter((i) => !!i.glow === glow);
      if (!list.length) continue;
      const m = new THREE.InstancedMesh(BOX, glow ? new THREE.MeshBasicMaterial() : satin(), list.length);
      list.forEach((b, i) => {
        m.setMatrixAt(i, compose(b.p, b.r ?? [0, 0, 0], b.s ?? 1));
        m.setColorAt(i, col.set(b.c).multiplyScalar(shine(b.glow) * (1 + (r() * 2 - 1) * jitter)));
      });
      m.castShadow = shadow && !glow; m.receiveShadow = !glow; m.computeBoundingSphere(); g.add(m);
    }
    parent.add(g);
    return g;
  }
  /** A colour that spreads: every block of `group` turns to one of `colors`, starting nearest to `from` (group space) at t and reaching the far side after dur; at `until` the old colours are back. */
  paint(group, { t, dur = 0.9, until = 1e9, from = [0, 0, 0], colors, jitter = 0.1, seed = 21 }) {
    const r = rng(seed), ms = []; group.traverse((m) => m.isInstancedMesh && m.instanceColor && ms.push(m));
    const sets = ms.map((m) => { const p = new THREE.Vector3(), n = m.count, was = m.instanceColor.array.slice(), to = new Float32Array(n * 3), wait = []; for (let i = 0; i < n; i++) { m.getMatrixAt(i, M); p.setFromMatrixPosition(M); wait.push(Math.hypot(p.x - from[0], p.y - from[1], p.z - from[2])); new THREE.Color(r.pick(colors)).multiplyScalar(1 + (r() * 2 - 1) * jitter).toArray(to, i * 3); } const far = Math.max(...wait); return { m, was, to, wait: wait.map((d) => (d / far) * 0.75 + r() * 0.1), k: -1 }; });
    this.on((T) => { const k = T > until ? 0 : clamp((T - t) / dur, 0, 1); for (const s of sets) { if (s.k === k) continue; const a = s.m.instanceColor.array; for (let i = 0; i < s.wait.length; i++) { const q = k === 1 ? 1 : clamp((k - s.wait[i]) / 0.15); if (k === 0 && s.k <= 0) break; for (let j = i * 3; j < i * 3 + 3; j++) a[j] = s.was[j] + (s.to[j] - s.was[j]) * q; } s.k = k; s.m.instanceColor.needsUpdate = true; } });
    return group;
  }
  lamp(p, { color = '#ffb35c', power = 12, dist = 14, parent = this.scene } = {}) { const l = new THREE.PointLight(color, power, dist, 1.8); l.position.set(...p); parent.add(l); return l; }

  // ---------- words ----------
  /**
   * One lyric word made of cubes. t = sung onset; the word starts forming `lead` seconds before it so it reads ON the syllable.
   * in: fly (cubes stream from `from`), drop (slams down), pop (left-to-right wipe), rise (grows up), turn (flips open)
   * out: scatter (breaks into drifting cubes), shrink, fall. pos = centre of the word's baseline; size = em height in world units.
   */
  word(text, { t, out = this.duration, pos = [0, 0, 0], rot = [0, 0, 0], size = 1, color = PAL.cream, depth = 2, in: enter = 'fly', exit = 'scatter', from, lead = 0.16, glow = 0.35, gap = 0, res = 22, align = 0.5, parent = this.scene, seed = 5, colors } = {}) {
    if (!(t >= 0)) throw new Error(`word "${text}" needs a start time t`);
    const { cells, w } = wordCells(text, res), u = size / res, r = rng(seed + text.length * 13 + Math.round(t * 97));
    const mat = satin({ color: colors ? '#fff' : color, emissive: colors ? '#000' : color, emissiveIntensity: glow });
    const mesh = new THREE.InstancedMesh(BOX, mat, cells.length), col = new THREE.Color();
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.position.set(...pos); mesh.rotation.set(...rot); parent.add(mesh);
    const src = from ? from.map((v, i) => v - pos[i]) : [0, -size * 0.9, size * 0.6];
    const vox = cells.map(([x, y], i) => {
      mesh.setColorAt(i, colors ? col.set(r.pick(colors)) : col.setScalar(1 + (r() * 2 - 1) * 0.07));
      return { p: [(x + 0.5 - w * align) * u, (y + 0.5) * u, 0], k: x / w, a: r() * TAU, j: [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], d: r() };
    });
    const t0 = t - lead, dur = { fly: 0.5, drop: 0.3, pop: 0.34, rise: 0.4, turn: 0.2 }[enter], S = u * (1 - gap);
    if (!dur) throw new Error(`unknown word entrance "${enter}"`);
    this.words.push({ text, t, out, mesh, vox });
    let state = '';
    this.on((T) => {
      mesh.visible = T >= t0 && T < out + 0.8;
      if (!mesh.visible) { state = ''; return; }
      const moving = T < t0 + dur + 0.4 || T > out;
      if (!moving && state === 'rest') return;
      state = moving ? 'move' : 'rest';
      const e = T - t0, x = T - out;
      vox.forEach((v, i) => {
        let p = v.p, s = S, rr = 0;
        if (enter === 'fly') {
          const k = clamp((e - v.k * 0.16 - v.d * 0.08) / 0.26), q = ease.out(k), arc = Math.sin(k * Math.PI) * size * 0.22;
          p = [lerp(src[0], v.p[0], q) + v.j[0] * (1 - q) * size * 0.5, lerp(src[1], v.p[1], q) + v.j[1] * (1 - q) * size * 0.5 + arc, lerp(src[2], 0, q) + v.j[2] * (1 - q) * size * 0.6];
          s = S * (k <= 0 ? 0 : lerp(0.45, 1, q)); rr = (1 - q) * 4 * v.j[0];
        } else if (enter === 'drop') {
          const k = clamp((e - v.k * 0.05) / 0.2), b = e - 0.2 - v.k * 0.05;
          p = [v.p[0], v.p[1] + (1 - k * k) * size * 4 + (b > 0 ? Math.exp(-b * 14) * Math.sin(b * 34) * size * 0.1 : 0), 0]; s = k <= 0 ? 0 : S;
        } else if (enter === 'pop') { const k = clamp((e - v.k * 0.18) / 0.16); s = S * ease.back(k); p = [v.p[0], v.p[1], (1 - k) * size * 0.4]; }
        else if (enter === 'rise') { const k = ease.back(clamp((e - v.k * 0.12) / 0.28)); p = [v.p[0], v.p[1] * k - (1 - k) * size * 0.6, 0]; s = k <= 0.02 ? 0 : S; }
        else { const k = ease.back(clamp(e / 0.2)), c = Math.cos((1 - k) * Math.PI / 2); p = [v.p[0], v.p[1] * c, v.p[1] * (1 - c)]; s = S * clamp(k, 0.05, 1.1); }
        if (x > 0) {
          if (exit === 'shrink') { const k = 1 - clamp(x / 0.14); p = p.map((c) => c * lerp(0.4, 1, k)); s *= k; }
          else if (exit === 'fall') { const g = Math.max(0, x - v.d * 0.15); p = [p[0] + v.j[0] * g * size, p[1] - 14 * g * g + g * v.d * 2, p[2] + v.j[2] * g * size]; rr = g * 6 * v.j[1]; s *= 1 - clamp((x - 0.4) / 0.4); }
          else { const g = clamp((x - v.k * 0.12) / 0.68), q = ease.out(g) * size; p = [p[0] + (v.j[0] * 0.9 + 0.35) * q, p[1] + (v.j[1] * 0.7 + 0.25) * q, p[2] + v.j[2] * q]; s *= 1 - ease.in(g) * 0.999; rr = g * 5 * v.j[1]; }
        }
        mesh.setMatrixAt(i, compose(p, [rr, rr * 0.7, 0], [s, s, s * depth]));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    return mesh;
  }
  /** Lay out one phrase as rows; each word keeps its own time. rows: [[{w,t,color,scale,in,...}], ...]. pos = centre of the top row's baseline. width: size the phrase so its longest row is this wide. */
  line(rows, { pos, width, size = 1, leading = 1.15, space = 0.32, rot = [0, 0, 0], parent = this.scene, ...common }) {
    const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g);
    const unit = (row) => row.reduce((a, q) => a + (wordCells(q.w).w / 22) * (q.scale ?? 1), 0) + space * (row.length - 1);
    if (width) size = width / Math.max(...rows.map(unit));
    let y = 0;
    rows.forEach((row, ri) => {
      const em = row.map((q) => size * (q.scale ?? 1)), wid = row.map((q, i) => (wordCells(q.w).w / 22) * em[i]);
      if (ri) y -= Math.max(...em) * leading;
      let x = -(wid.reduce((a, b) => a + b, 0) + space * size * (row.length - 1)) / 2;
      row.forEach(({ w, scale, dx = 0, dy = 0, ...q }, i) => { this.word(w, { ...common, ...q, size: em[i], pos: [x + wid[i] / 2 + dx, y + dy, 0], parent: g }); x += wid[i] + space * size; });
    });
    return g;
  }

  // ---------- particles ----------
  /** Looping weather in a box: petals, dust, fireflies, snow, rain. Periodic over the whole video so the loop is seamless. */
  drift({ box, at = [0, 0, 0], n = 200, colors = ['#f4a6c0', '#fff'], size = 0.08, flat = true, fall = 0.6, sway = 0.5, glow = 0, parent = this.scene, seed = 9, stretch = 1 }) {
    const r = rng(seed), mat = glow ? new THREE.MeshBasicMaterial() : satin(), mesh = new THREE.InstancedMesh(BOX, mat, n), col = new THREE.Color();
    mesh.frustumCulled = false; mesh.castShadow = false; parent.add(mesh);
    const D = this.duration, ps = Array.from({ length: n }, (_, i) => {
      mesh.setColorAt(i, col.set(r.pick(colors)).multiplyScalar(shine(glow)));
      const cyc = Math.max(fall ? 1 : 0, Math.round((Math.abs(fall) * r.range(0.6, 1.4) * D) / box[1])) * Math.sign(fall);
      return { o: [r(), r(), r()], cyc, w: Math.round(r.range(1, 4) * D / 6) || 1, a: r() * TAU, s: r.range(0.6, 1.4) * size, spin: Math.round(r.range(-3, 3) * D / 4) };
    });
    this.on((t) => {
      for (let p = mesh; p; p = p.parent) if (!p.visible) return;
      mesh.updateWorldMatrix(true, false);
      const T = t / D, eye = mesh.worldToLocal(new THREE.Vector3(...this.camAt(t).pos)).toArray();
      ps.forEach((q, i) => {
        const y = (((q.o[1] - q.cyc * T) % 1) + 1) % 1, ph = q.a + q.w * TAU * T, edge = Math.min(1, y * 8, (1 - y) * 8);
        const tw = q.a + q.spin * TAU * T, p = [at[0] + (q.o[0] - 0.5) * box[0] + Math.sin(ph) * sway, at[1] + y * box[1], at[2] + (q.o[2] - 0.5) * box[2] + Math.cos(ph) * sway];
        const s = q.s * edge * clamp((Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) - 1.5) / 3); // nothing drifts into the lens
        mesh.setMatrixAt(i, compose(p, [tw, ph, tw * 0.6], [s, s * stretch, s * (flat ? 0.25 : 1)]));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    return mesh;
  }
  /** One-shot explosion of cubes at time t: word impacts, heart bursts, transitions through a wall. */
  burst({ t, pos, n = 90, colors = ['#ffd9a0'], size = 0.09, speed = 4, life = 1.1, gravity = 5, glow = 0, up = 0.4, parent = this.scene, seed = 11 }) {
    const r = rng(seed), mesh = new THREE.InstancedMesh(BOX, glow ? new THREE.MeshBasicMaterial() : satin(), n), col = new THREE.Color();
    mesh.frustumCulled = false; parent.add(mesh);
    const ps = Array.from({ length: n }, (_, i) => { mesh.setColorAt(i, col.set(r.pick(colors)).multiplyScalar(shine(glow))); const a = r() * TAU, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), v = speed * r.range(0.35, 1); return { v: [Math.cos(a) * q * v, (z + up) * v, Math.sin(a) * q * v], l: life * r.range(0.6, 1), s: size * r.range(0.5, 1.5) }; });
    this.on((T) => {
      const e = T - t; mesh.visible = e >= 0 && e < life; if (!mesh.visible) return;
      const k = (1 - Math.exp(-2.2 * e)) / 2.2;
      ps.forEach((p, i) => mesh.setMatrixAt(i, compose([pos[0] + p.v[0] * k, pos[1] + p.v[1] * k - gravity * e * e * 0.5, pos[2] + p.v[2] * k], [e * p.v[0] * 2, e * p.v[1] * 2, 0], p.s * Math.max(0, 1 - (e / p.l) ** 3))));
      mesh.instanceMatrix.needsUpdate = true;
    });
    return mesh;
  }

  // ---------- camera and light ----------
  /**
   * shots: [{t, pos, look, fov, roll, drift:[x,y,z]/s, push, track:[x,y,z]/s, whip}] - the camera ARRIVES at t, having left the last shot `whip` seconds earlier.
   * via:[x,y,z] bows the path (e.g. down through an arch instead of through its bricks). ease: 'whip' (default) | 'io' for a slow glide.
   * track moves camera and look point together: ride along with something at that speed.
   * drift / push keep it alive between moves (push = units/s toward the look point). loop: true returns to shot 0 at the end.
   */
  camera_(shots, { loop = true, loopWhip = 0.7, loopVia } = {}) {
    const need = shots.every((s) => s.t >= 0 && s.pos && s.look);
    if (!need || shots[0].t !== 0) throw new Error('shots need t, pos, look, and the first must be at t = 0');
    this.shots = shots.map((s) => ({ fov: 50, roll: 0, drift: [0, 0, 0], track: [0, 0, 0], push: 0, whip: 0.3, ...s }));
    if (loop) this.shots.push({ ...this.shots[0], t: this.duration, whip: loopWhip, via: loopVia });
    this.shots.forEach((s, i, a) => { if (i && s.t - s.whip < a[i - 1].t - 1e-6) throw new Error(`shot at ${s.t}s starts its whip before the previous shot (${a[i - 1].t}s) arrives`); });
  }
  camAt(t) {
    const S = this.shots; let i = S.length - 1; while (i > 0 && t < S[i].t) i--;
    const held = (s, T) => { const e = Math.max(0, T - s.t), d = s.look.map((v, k) => v - s.pos[k]), L = Math.hypot(...d) || 1; return { pos: s.pos.map((v, k) => v + (s.drift[k] + s.track[k]) * e + (d[k] / L) * s.push * e), look: s.look.map((v, k) => v + s.track[k] * e), fov: s.fov, roll: s.roll }; };
    let c = held(S[i], t); const n = S[i + 1];
    if (n && t > n.t - n.whip) { const k = ease[n.ease ?? 'whip']((t - n.t + n.whip) / n.whip); c = { pos: lerp(c.pos, n.pos, k), look: lerp(c.look, n.look, k), fov: lerp(c.fov, n.fov, k), roll: lerp(c.roll, n.roll, k) }; if (n.via) c.pos = c.pos.map((v, a) => v + n.via[a] * Math.sin(k * Math.PI)); }
    else if (i && S[i].t < this.duration) { const e = t - S[i].t, a = Math.exp(-e * 8) * Math.sin(e * 13) * 0.035; c.pos = c.pos.map((v, k) => v + clamp(S[i].pos[k] - S[i - 1].pos[k], -8, 8) * a); }
    const w = (TAU * t) / this.duration, q = Math.max(1, Math.round(this.duration / 5)), h = 0.022 * Math.hypot(...c.look.map((v, k) => v - c.pos[k])) ** 0.7; // hand-held, periodic
    c.pos = [c.pos[0] + h * Math.sin(w * q), c.pos[1] + h * 0.7 * Math.sin(w * (q + 1)), c.pos[2]];
    return c;
  }
  /** Sky and light keys: {t, top, mid, low, sun:{dir,color,power}, sky:{color,power}, amb, fog:[near,far], fogColor, bloom, sat, keep}. sat below 1 drains every colour except those close to `keep`. Blends between keys. */
  env(keys) {
    const c3 = (h) => new THREE.Color(h).toArray();
    this.envs = keys.map((k) => ({ t: k.t, v: [...c3(k.top), ...c3(k.mid), ...c3(k.low), ...c3(k.sun.color), ...c3(k.sky.color), ...c3(k.fogColor ?? k.low), k.sun.power, k.sky.power, k.amb ?? 0.35, ...(k.fog ?? [60, 400]), ...new THREE.Vector3(...k.sun.dir).normalize().toArray(), k.bloom ?? 0.36, k.sat ?? 1, ...c3(k.keep ?? '#1f5fe0')], ease: k.ease }));
  }

  finish() {
    if (!this.shots.length) throw new Error('scene has no camera: call V.camera_([...])');
    if (!this.envs.length) throw new Error('scene has no light: call V.env([...])');
  }

  /** Lyric legibility: is each word inside the frame and unblocked just after it lands, and halfway through its life? */
  audit() {
    const out = this.cuts.filter((t) => !this.shots.some((s, i) => i && Math.abs((t - s.t) / s.whip + 0.5) < 0.16)).map((t) => `actor cut at ${t}s is visible: put it at the middle of a camera whip`);
    const ray = new THREE.Raycaster(), v = new THREE.Vector3(), solid = [];
    this.scene.traverse((o) => { if (o.isMesh && o !== this.sky && !(o.isInstancedMesh && o.frustumCulled === false)) solid.push(o); });
    const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const w of this.words) for (const t of new Set([w.t + 0.35, Math.min((w.t + 0.35 + w.out) / 2, w.t + 1.2)])) {
      if (t >= w.out) { out.push(`"${w.text}" @${w.t}s: on screen under 0.35 s`); break; }
      this.fns.forEach((f) => f(t));
      const c = this.camAt(t), cam = this.camera; cam.clearViewOffset(); cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.lookAt(...c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); this.scene.updateMatrixWorld(true);
      const pts = w.vox.filter((_, i) => i % Math.ceil(w.vox.length / 16) === 0).map((q) => new THREE.Vector3(...q.p).applyMatrix4(w.mesh.matrixWorld));
      const off = pts.filter((q) => { v.copy(q).project(cam); return Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.92 || v.z > 1; }).length / pts.length;
      const vis = solid.filter(seen), hid = pts.filter((q) => { v.copy(q).sub(cam.position); const d = v.length(); ray.set(cam.position, v.normalize()); ray.far = d - 0.3; return ray.intersectObjects(vis, false).length; }).length / pts.length;
      const y = pts.map((q) => v.copy(q).project(cam).y), h = ((Math.max(...y) - Math.min(...y)) / 2) * 100;
      if (off > 0.05) out.push(`"${w.text}" at ${t.toFixed(2)}s: ${Math.round(off * 100)}% outside the frame`);
      if (hid > 0.12) out.push(`"${w.text}" at ${t.toFixed(2)}s: ${Math.round(hid * 100)}% hidden behind something`);
      if (h < 2.2) out.push(`"${w.text}" at ${t.toFixed(2)}s: only ${h.toFixed(1)}% of frame height, too small for a phone`);
    }
    return out;
  }

  render(t) {
    const shutter = 0.6 / this.fps, a = this.camAt(t - shutter / 2), b = this.camAt(t + shutter / 2), dist = Math.hypot(...a.look.map((v, k) => v - a.pos[k]));
    const dir = (c) => new THREE.Vector3(...c.look).sub(new THREE.Vector3(...c.pos)).normalize();
    const px = (Math.hypot(...a.pos.map((v, k) => v - b.pos[k])) / Math.max(1.5, dist) + dir(a).distanceTo(dir(b)) + Math.abs(a.roll - b.roll)) * this.H;
    const N = Math.round(clamp(px / 7, 16 * this.quality, 48)); // fast whips need more sub-frames or the blur shows as steps
    const r = this.renderer, cam = this.camera;
    r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear(); r.autoClear = true;
    for (let i = 0; i < N; i++) {
      const T = t + ((i + 0.5) / N - 0.5) * shutter;
      this.fns.forEach((f) => f(T));
      const c = this.camAt(T), at = (this.shots.findLast((s) => s.t <= t) ?? this.shots[0]);
      const h2 = halton(i + 1, 2), h3 = halton(i + 1, 3), h5 = halton(i + 1, 5), h7 = halton(i + 1, 7);
      cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.lookAt(...c.look);
      const ap = (at.aperture ?? 0.004) * dist * Math.sqrt(h5); // lens jitter around the look point = depth of field
      cam.translateX(Math.cos(h7 * TAU) * ap); cam.translateY(Math.sin(h7 * TAU) * ap); cam.lookAt(...c.look);
      cam.setViewOffset(this.W, this.H, h2 - 0.5, h3 - 0.5, this.W, this.H);
      const E = kf(T, this.envs.map((k) => [k.t, k.v, k.ease]));
      this.sky.material.uniforms.a.value.fromArray(E, 0); this.sky.material.uniforms.b.value.fromArray(E, 3); this.sky.material.uniforms.c.value.fromArray(E, 6); this.sky.position.copy(cam.position);
      this.scene.fog.color.fromArray(E, 15); [this.scene.fog.near, this.scene.fog.far] = [E[21], E[22]];
      this.sun.color.fromArray(E, 9); this.sun.intensity = E[18] * Math.PI; this.dome.color.fromArray(E, 12); this.dome.intensity = E[19] * Math.PI; this.amb.color.fromArray(E, 12); this.amb.intensity = E[20] * Math.PI;
      this.bloom.strength = E[26]; this.grade.uniforms.sat.value = E[27]; this.grade.uniforms.keep.value.fromArray(E, 28); RIM.value.fromArray(E, 12).multiplyScalar(E[19] * 0.55);
      const S = at.shadow ?? clamp(dist * 1.6, 10, 45);
      for (const [l, d] of [[this.sun, [E[23] + (h5 - 0.5) * 0.05, E[24] + (h7 - 0.5) * 0.05, E[25] + (h3 - 0.5) * 0.05]], [this.dome, [Math.cos(h2 * TAU) * Math.sqrt(1 - h3 * 0.85), Math.sqrt(0.12 + h3 * 0.85), Math.sin(h2 * TAU) * Math.sqrt(1 - h3 * 0.85)]]]) {
        l.target.position.set(...c.look); l.position.set(...c.look).addScaledVector(new THREE.Vector3(...d).normalize(), 90);
        const o = l.shadow.camera; if (o.right !== S) { Object.assign(o, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 200 }); o.updateProjectionMatrix(); }
      }
      r.setRenderTarget(this.sub); r.render(this.scene, cam);
      this.add.material.uniforms.k.value = 1 / N; r.autoClear = false; r.setRenderTarget(this.acc); this.add.render(r); r.autoClear = true;
    }
    r.setRenderTarget(null); this.post.render();
  }
}
