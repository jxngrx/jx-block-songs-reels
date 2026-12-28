@group(0) @binding(0) var t: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> o: array<u32>;
override W: u32 = 1080u; override H: u32 = 1920u;
fn px(x: u32, y: u32) -> vec3f { return textureLoad(t, vec2u(x, y), 0).rgb; }
fn yy(c: vec3f) -> u32 { return u32(round(16.0 + 219.0 * dot(c, vec3f(0.2126, 0.7152, 0.0722)))); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) { // 4x2 pixels each
  let x = g.x * 4u; let y = g.y * 2u; if (x >= W || y >= H) { return; }
  var c: array<vec3f, 8>; for (var i = 0u; i < 8u; i++) { c[i] = px(x + i % 4u, y + i / 4u); }
  o[(y * W + x) / 4u] = yy(c[0]) | (yy(c[1]) << 8u) | (yy(c[2]) << 16u) | (yy(c[3]) << 24u);
  o[((y + 1u) * W + x) / 4u] = yy(c[4]) | (yy(c[5]) << 8u) | (yy(c[6]) << 16u) | (yy(c[7]) << 24u);
  var r = 0u; for (var i = 0u; i < 2u; i++) { let a = (c[i*2u] + c[i*2u+1u] + c[i*2u+4u] + c[i*2u+5u]) * 0.25; let l = dot(a, vec3f(0.2126, 0.7152, 0.0722)); r |= (u32(round(128.0 + 224.0 * (a.b - l) / 1.8556)) | (u32(round(128.0 + 224.0 * (a.r - l) / 1.5748)) << 8u)) << (i * 16u); }
  o[(W * H + (y / 2u) * W + x) / 4u] = r;
}
