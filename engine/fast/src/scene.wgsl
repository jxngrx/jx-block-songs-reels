struct U { vp: mat4x4f, sunM: mat4x4f, domeM: mat4x4f, cam: vec4f, vz: vec4f, sunD: vec4f, sunC: vec4f, domeD: vec4f, domeC: vec4f, amb: vec4f, rim: vec4f,
  fogC: vec4f, fogX: vec4f, sa: vec4f, sb: vec4f, sc: vec4f, ivp: mat4x4f, lamps: array<vec4f, 128> };
struct MeshS { e: vec3f, flags: u32, start: u32, count: u32, p0: u32, p1: u32 };
struct Row3 { a: vec4f, b: vec4f, c: vec4f };
struct Inst { m: Row3, col: vec3f, mesh: u32 };
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> mm: array<Row3>;
@group(0) @binding(2) var<storage, read> ms: array<MeshS>;
@group(0) @binding(3) var<storage, read> inst: array<Inst>;
@group(1) @binding(0) var sunT: texture_depth_2d;
@group(1) @binding(1) var domeT: texture_depth_2d;
@group(1) @binding(2) var cmp: sampler_comparison;
fn ap(r: Row3, p: vec3f) -> vec3f { let q = vec4f(p, 1.0); return vec3f(dot(r.a, q), dot(r.b, q), dot(r.c, q)); }
fn cof(r: Row3, n: vec3f) -> vec3f { return vec3f(dot(cross(r.b.xyz, r.c.xyz), n), dot(cross(r.c.xyz, r.a.xyz), n), dot(cross(r.a.xyz, r.b.xyz), n)); }
struct V { p: vec3f, n: vec3f };
fn box(i: u32) -> V {
  let f = i / 4u; let s = select(1.0, -1.0, (f & 1u) == 1u);
  var q = array<vec2f, 4>(vec2f(-.5,-.5), vec2f(.5,-.5), vec2f(.5,.5), vec2f(-.5,.5))[i % 4u]; q.x *= s;
  switch (f / 2u) { case 0u: { return V(vec3f(.5*s, q), vec3f(s,0.,0.)); } case 1u: { return V(vec3f(q.y, .5*s, q.x), vec3f(0.,s,0.)); } default: { return V(vec3f(q, .5*s), vec3f(0.,0.,s)); } }
}
struct O { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) col: vec3f, @location(3) @interpolate(flat) mesh: u32 };
fn out(w: vec3f, n: vec3f, c: vec3f, m: u32) -> O { var p = u.vp * vec4f(w, 1.0); p.z = (p.z + p.w) * 0.5; return O(p, w, n, c, m); }
@vertex fn vs_box(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> O { let b = box(i); let q = &inst[k]; let r = mm[(*q).mesh]; return out(ap(r, ap((*q).m, b.p)), cof(r, cof((*q).m, b.n)), (*q).col, (*q).mesh); }
@vertex fn vs_patch(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) m: u32) -> O { let r = mm[m]; return out(ap(r, p), cof(r, n), c, m); }
struct OT { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) mesh: u32 };
@vertex fn vs_board(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) m: u32) -> OT { let r = mm[m]; let o = out(ap(r, p), cof(r, n), c, m); return OT(o.pos, o.w, o.n, c.xy, m); }
fn sh(w: vec3f, m: u32, M: mat4x4f) -> vec4f { if ((ms[m].flags & 8u) == 0u) { return vec4f(0.0, 0.0, -1.0, 1.0); } let s = M * vec4f(w, 1.0); return vec4f(s.xy * 2.0 - 1.0, s.z, 1.0); }
override DOME: bool = false;
fn lm() -> mat4x4f { if (DOME) { return u.domeM; } return u.sunM; }
@vertex fn sh_box(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f { let q = &inst[k]; return sh(ap(mm[(*q).mesh], ap((*q).m, box(i).p)), (*q).mesh, lm()); }
@vertex fn sh_patch(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) m: u32) -> @builtin(position) vec4f { return sh(ap(mm[m], p), m, lm()); }
const PI = 3.141592653589793;
fn pcf(t: texture_depth_2d, size: f32, M: mat4x4f, w: vec3f, phi: f32) -> f32 {
  let c = (M * vec4f(w, 1.0)).xyz; let z = c.z - 0.0004;
  if (any(c.xy < vec2f(0.0)) || any(c.xy > vec2f(1.0)) || z > 1.0) { return 1.0; }
  var s = 0.0;
  for (var i = 0; i < 5; i++) { let r = sqrt((f32(i) + 0.5) / 5.0); let a = f32(i) * 2.399963229728653 + phi; let q = c.xy + vec2f(cos(a), sin(a)) * r * 2.0 / size; s += textureSampleCompareLevel(t, cmp, vec2f(q.x, 1.0 - q.y), z); }
  return s * 0.2;
}
fn light(d: vec3f, c: vec3f, n: vec3f, v: vec3f, dif: vec3f, sp: vec3f) -> vec3f {
  let ir = saturate(dot(n, d)) * c; let h = normalize(d + v); let nh = saturate(dot(n, h)); let vh = saturate(dot(v, h));
  let fr = exp2((-5.55473 * vh - 6.98316) * vh); let F = sp * (1.0 - fr) + fr;
  return ir * (dif / PI + F * (0.25 * (16.0 / PI) * pow(nh, 30.0)));
}
fn shade(i: O, dif: vec3f, front: bool) -> vec4f {
  let fl = ms[i.mesh].flags; var c = dif;
  if ((fl & 1u) != 0u) {
    var n = normalize(i.n); if ((fl & 32u) != 0u && !front) { n = -n; } let v = normalize(u.cam.xyz - i.w); let sp = vec3f(0.0684781699) * dif;
    var s1 = 1.0; var s2 = 1.0;
    if ((fl & 4u) != 0u) {
      let phi = fract(52.9829189 * fract(dot(vec2f(i.pos.x, u.rim.w - i.pos.y), vec2f(0.06711056, 0.00583715)))) * 2.0 * PI; let w = i.w + n * 0.03;
      s1 = pcf(sunT, 3072.0, u.sunM, w, phi); s2 = pcf(domeT, 1536.0, u.domeM, w, phi);
    }
    c = u.amb.rgb * dif / PI + ms[i.mesh].e + light(u.sunD.xyz, u.sunC.rgb * s1, n, v, dif, sp) + light(u.domeD.xyz, u.domeC.rgb * s2, n, v, dif, sp);
    for (var k = 0; k < i32(u.fogX.y); k++) { let a = u.lamps[k * 2]; let b = u.lamps[k * 2 + 1]; let L = a.xyz - i.w; let d = length(L); if (d >= a.w) { continue; } let q = d / a.w; let f = saturate(1.0 - q * q * q * q); c += light(L / d, b.rgb * (f * f / max(pow(d, b.w), 0.01)), n, v, dif, sp); }
    c += u.rim.rgb * (0.25 + dif) * pow(1.0 - saturate(dot(n, v)), 3.0);
  }
  if ((fl & 2u) != 0u) { c = mix(c, u.fogC.rgb, smoothstep(u.fogC.w, u.fogX.x, dot(u.vz, vec4f(i.w, 1.0)))); }
  return vec4f(c, 1.0);
}
@fragment fn fs(i: O, @builtin(front_facing) f: bool) -> @location(0) vec4f { return shade(i, i.col, f); }
@group(2) @binding(0) var board: texture_2d<f32>;
@group(2) @binding(1) var bs: sampler;
@fragment fn fs_tex(i: OT, @builtin(front_facing) f: bool) -> @location(0) vec4f { let t = textureSample(board, bs, i.uv).rgb * bitcast<f32>(ms[i.mesh].p0); return shade(O(i.pos, i.w, i.n, i.uv.xyy, i.mesh), t, f); }
struct Q { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs_sky(@builtin(vertex_index) i: u32) -> Q { let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0; return Q(vec4f(p, 1.0, 1.0), p); }
@fragment fn fs_sky(i: Q) -> @location(0) vec4f { let a = u.ivp * vec4f(i.uv, 1.0, 1.0); let h = normalize(a.xyz / a.w - u.cam.xyz).y; return vec4f(mix(mix(u.sc.rgb, u.sb.rgb, smoothstep(-0.02, 0.16, h)), u.sa.rgb, smoothstep(0.12, 0.5, h)), 1.0); }
struct B { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f };
@vertex fn vs_beam(@builtin(vertex_index) i: u32, @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f, @location(3) col: vec4f) -> B { let uv = array<vec2f, 6>(vec2f(0.,1.), vec2f(0.,0.), vec2f(1.,1.), vec2f(0.,0.), vec2f(1.,0.), vec2f(1.,1.))[i]; let q = vec4f((uv.x - 0.5) * mix(1.0, 0.35, uv.y), uv.y - 0.5, 0.0, 1.0); var p = u.vp * vec4f(dot(a, q), dot(b, q), dot(c, q), 1.0); p.z = (p.z + p.w) * 0.5; return B(p, uv, col); }
@fragment fn fs_beam(i: B) -> @location(0) vec4f { let x = abs(i.uv.x - 0.5) * 2.0; return vec4f(i.c.rgb, i.c.a * pow(max(1.0 - x, 0.0), 1.6) * smoothstep(0.0, 0.55, i.uv.y) * (1.0 - smoothstep(0.8, 1.0, i.uv.y))); }
