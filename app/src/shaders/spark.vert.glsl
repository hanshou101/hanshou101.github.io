// 无状态粒子：位置只由编号和时间决定，往回滚也对得上
#include "frame"
layout(location = 0) in vec2 aQ;
uniform vec4 uSk;    // 种类(0火星 1微尘) 数量 尺寸 强度
uniform vec4 uSl;    // 钟头 火环半径 速度 -
out vec2 vQ; out vec4 vC;
vec3 ember(float id, float t, out float l) {
  vec3 r = h31(id * 1.37 + 3.1), r2 = h31(id * 2.91 + 17.);
  float T = mix(3.2, 7.5, r.x) / uSl.z; l = fract(t / T + r.y);
  float a = (uSl.x + (r.z - .5) * 5.5) / 24. * TAU + l * mix(-1., 1.6, r2.x) ;
  if (r2.z > .55) a = r2.y * TAU + l * .8;
  float R = mix(uSl.y, mix(.95, 2.6, r2.y), smoothstep(0., 1., l)) + .1 * sin(t * 2. + id);
  float y = l * mix(2.8, 5.6, r2.z) + .05;
  vec3 p = vec3(cos(a) * R, y, sin(a) * R);
  float w = l * .55; float q = t * .9;
  p.x += w * (sin(q * 1.7 + id) + .5 * sin(q * 3.9 + id * 1.7 + y * 2.)); p.z += w * (cos(q * 1.4 + id * 2.1) + .5 * sin(q * 4.3 + id * .7 + y * 2.3));
  return p;
}
vec3 dust(float id, float t, out float l) {
  vec3 r = h31(id * 1.13 + 5.), r2 = h31(id * 3.7 + 1.); l = r2.y;
  vec3 p = (r - .5) * vec3(9., 5.2, 6.); p.y += 2.; float q = t * .11;
  p += .5 * vec3(sin(q * (1. + r2.x) + id), sin(q * .8 * (1. + r2.y) + id * 1.3), cos(q * (1. + r2.z) + id * .7)); return p;
}
void main() {
  float id = float(gl_InstanceID), l, l2, t = uCam.w; vec3 r = h31(id * 5.3 + 2.);
  bool em = uSk.x < .5; float dt = .018;
  vec3 p = em ? ember(id, t, l) : dust(id, t, l), p2 = em ? ember(id, t - dt, l2) : p;
  if (em && l2 > l) p2 = p;
  vec4 c = uVP * vec4(p, 1.), c2 = uVP * vec4(p2, 1.);
  vec2 s = c.xy / c.w, s2 = c2.xy / c2.w; vec2 asp = vec2(uRes.x * uRes.w, 1.);
  vec2 d = (s - s2) * asp; float L = length(d); vec2 dir = L > 1e-5 ? d / L : vec2(0., 1.); vec2 nr = vec2(-dir.y, dir.x);
  float sz = uSk.z * mix(.5, 1.5, r.x * r.x) * uProj[1][1] / c.w * .5; sz = max(sz, 1.1 * uRes.w);
  float st = em ? min(L * 1.6, sz * 14.) : 0.;
  vec2 o = nr * aQ.x * sz + dir * (aQ.y * (sz + st * .5) - st * .5);
  gl_Position = vec4(s + o / asp, c.z / c.w, 1.); vQ = aQ;
  if (em) { float f = smoothstep(0., .05, l) * smoothstep(1., .55, l), tw = .7 + .5 * sin(t * mix(6., 19., r.y) + id * 3.); vec3 k = mix(vec3(1., .20, .02), vec3(1., .62, .22), smoothstep(.75, .0, l)); vC = vec4(k * f * tw * uSk.w * 9., 1.) ; }
  else { float tw = .5 + .5 * sin(t * mix(.4, 1.3, r.y) + id * 2.); float bl = smoothstep(.3, 3., abs(c.w - uSl.y)); vC = vec4(uLI[0].rgb * .012 * uSk.w * tw * mix(1., .35, bl), 1.); }
  if (id >= uSk.y) gl_Position = vec4(2., 2., 2., 1.);
}
