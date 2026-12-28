struct P { a: vec4f, keep: vec4f, g: vec4f, off: array<vec4f, 12> }; // a: strength/centre weight, sat, dir ; g: vig pure vivid lift
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var s: sampler;
@group(0) @binding(2) var t0: texture_2d<f32>;
@group(0) @binding(3) var t1: texture_2d<f32>;
@group(0) @binding(4) var t2: texture_2d<f32>;
@group(0) @binding(5) var t3: texture_2d<f32>;
@group(0) @binding(6) var t4: texture_2d<f32>;
struct Q { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> Q { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Q(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0), q); }
@group(0) @binding(7) var ta: texture_2d_array<f32>;
@fragment fn add(i: Q) -> @location(0) vec4f { var c = vec3f(0.0); for (var k = 0; k < i32(p.a.y); k++) { c += min(textureLoad(ta, vec2i(i.pos.xy), k, 0).rgb, vec3f(12.0)); } return vec4f(c, p.a.y) * p.a.x; }
@fragment fn copy(i: Q) -> @location(0) vec4f { return textureLoad(t0, vec2i(i.pos.xy), 0); }
const L = vec3f(0.2126, 0.7152, 0.0722);
@fragment fn bright(i: Q) -> @location(0) vec4f { let c = textureSampleLevel(t0, s, i.uv, 0.0); let v = max(dot(c.rgb, L), max(c.r, max(c.g, c.b)) * 0.62); return c * smoothstep(0.72, 1.42, v); }
@fragment fn blur(i: Q) -> @location(0) vec4f { var c = textureSampleLevel(t0, s, i.uv, 0.0).rgb * p.a.x; for (var k = 0; k < i32(p.a.y); k++) { let o = p.off[k]; let d = p.a.zw * o.x; c += (textureSampleLevel(t0, s, i.uv + d, 0.0).rgb + textureSampleLevel(t0, s, i.uv - d, 0.0).rgb) * o.y; } return vec4f(c, 1.0); }
fn bf(f: f32) -> f32 { return mix(f, 1.2 - f, 0.7); }
@fragment fn comp(i: Q) -> @location(0) vec4f { return vec4f(3.0 * p.a.x * (bf(1.0) * textureSampleLevel(t0, s, i.uv, 0.0).rgb + bf(0.8) * textureSampleLevel(t1, s, i.uv, 0.0).rgb + bf(0.6) * textureSampleLevel(t2, s, i.uv, 0.0).rgb + bf(0.4) * textureSampleLevel(t3, s, i.uv, 0.0).rgb + bf(0.2) * textureSampleLevel(t4, s, i.uv, 0.0).rgb), 1.0); }
@fragment fn grade(i: Q) -> @location(0) vec4f {
  let sat = p.a.y; let keep = p.keep.rgb; let vig = p.g.x; let pure = p.g.y;
  var c = (textureLoad(t0, vec2i(i.pos.xy), 0).rgb + textureSampleLevel(t1, s, i.uv, 0.0).rgb) * p.g.w; let l = dot(c, L); let hi = max(c.r, max(c.g, c.b)); let lo = min(c.r, min(c.g, c.b));
  c = max(mix(vec3f(l), c, 1.0 + p.g.z * lo / (hi + 1e-4)), vec3f(0.0)); let d = c - l; let k = keep - dot(keep, L);
  let same = smoothstep(0.7, 0.93, dot(d, k) / (length(d) * length(k) + 1e-5)) * smoothstep(pure, pure + 0.28, length(d) / (l + 0.05));
  c = mix(vec3f(l) * vec3f(1.02, 1.0, 0.97), c, max(sat, same)); let q = (i.uv - 0.5) * vec2f(0.85, 1.0); c *= 1.0 - vig * smoothstep(0.12, 0.55, dot(q, q) * 1.6);
  let over = max(c - 0.72, vec3f(0.0)); c = saturate(min(c, vec3f(0.72)) + 0.28 * (1.0 - exp(-over / 0.42)));
  return vec4f(select(pow(c, vec3f(0.41666)) * 1.055 - 0.055, c * 12.92, c <= vec3f(0.0031308)), 1.0);
}
@fragment fn cap(i: Q) -> @location(0) vec4f { if (i.pos.y < p.a.x || i.pos.y >= p.a.y) { discard; } return textureLoad(t0, vec2i(i.pos.xy), 0); }
