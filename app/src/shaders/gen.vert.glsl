// 母线：先是一条折线图，竖起来，再绕轴转。没有顶点缓冲，全由编号算出来。
#include "frame"
uniform sampler2D uProf;
uniform vec4 uL0; // 行 原始行 原始量 条数
uniform vec4 uL1; // 画到哪 竖起(0..1) 自转 条间角
uniform vec4 uL2; // 时间轴缩放 数值缩放 图心x 图心y
uniform vec4 uL3; // 线宽px 强度 高 -
uniform vec3 uOrg;
out float vT; out float vE; out float vA;
vec3 at(float t, float ang) {
  float x = 51. + t * 256.; int i = int(floor(x)); float f = x - float(i); vec4 a = mix(texelFetch(uProf, ivec2(i, int(uL0.x)), 0), texelFetch(uProf, ivec2(min(i + 1, 307), int(uL0.x)), 0), f);
  float xr = t * 511.; int ir = int(floor(xr)); float raw = uL0.z > 0. ? mix(texelFetch(uProf, ivec2(ir, int(uL0.y)), 0).x, texelFetch(uProf, ivec2(min(ir + 1, 511), int(uL0.y)), 0).x, xr - float(ir)) : a.x;
  float r = mix(a.x, raw, uL0.z), H = uL3.z, k = uL1.y; float A = (a.y - H * .5) * mix(uL2.x, 1., k), B = r * mix(uL2.y, 1., k);
  float ph = k * 1.57079633; vec2 p = vec2(A * cos(ph) - B * sin(ph), A * sin(ph) + B * cos(ph)) + mix(uL2.zw, vec2(0., H * .5), k);
  return uOrg + vec3(p.x * cos(ang), p.y, p.x * sin(ang));
}
void main() {
  const float N = 767.; int id = gl_VertexID; float t = float(id / 2) / N, sd = float(id & 1) * 2. - 1.; float n = float(gl_InstanceID), ang = uL1.z - n * uL1.w;
  float tt = min(t, uL1.x); vec4 c0 = uVP * vec4(at(tt, ang), 1.), c1 = uVP * vec4(at(min(tt + 1. / N, 1.), ang), 1.), cm = uVP * vec4(at(max(tt - 1. / N, 0.), ang), 1.);
  vec2 asp = vec2(uRes.x * uRes.w, 1.); vec2 d = (c1.xy / c1.w - cm.xy / cm.w) * asp; float L = length(d); vec2 nr = L > 1e-6 ? vec2(-d.y, d.x) / L : vec2(0., 1.);
  float head = exp(-(uL1.x - tt) * 40.) * step(uL1.x, .999); float w = uL3.x * uRes.w * (1. + head * 1.6);
  gl_Position = vec4(c0.xy + nr / asp * sd * w * c0.w, c0.z - .0006 * c0.w, c0.w);
  vT = tt; vE = sd; vA = (uL0.w < 1.5 ? 1. : exp(-n / uL0.w * 2.6)) * (1. + head * 5.);
}
