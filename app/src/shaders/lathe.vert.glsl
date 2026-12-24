#include "frame"
layout(location = 0) in vec2 aUV;      // x 角度 0..1, y 母线参数 0..1
uniform sampler2D uProf;               // 每行一条母线：半径 高度 面(0外1内) 弧长
uniform vec4 uRow;                     // 行A 行B 混合 -
uniform mat4 uModel;
uniform vec4 uPoly;                    // 棱数A 棱度A 棱数B 棱度B
uniform vec4 uWob;                     // 偏心幅度 相位 椭圆 -
out vec3 vP; out vec3 vN; out vec4 vT; out vec3 vO; out vec3 vTu; // vT: 角度 母线参数 面 弧长; vO: 器物坐标
vec4 prow(float v, float row) {
  float x = v * 511.; float i = floor(x); int r = int(row);
  return mix(texelFetch(uProf, ivec2(int(i), r), 0), texelFetch(uProf, ivec2(min(int(i) + 1, 511), r), 0), x - i);
}
vec4 prof(float v) { v = sat(v); vec4 a = prow(v, uRow.x); return uRow.z > 0. ? mix(a, prow(v, uRow.y), uRow.z) : a; }
float poly(float th, float n, float k) {
  if (k <= 0. || n < 3.) return 1.;
  float s = TAU / n, a = mod(th + s * .5, s) - s * .5;
  float e = cos(PI / n) / cos(a);
  e = -log(exp(-e * 70.) + exp(-.975 * 70.)) / 70.;   // 棱角磨圆一点，才挂得住高光
  return mix(1., e * 1.03, k);
}
vec3 pos(float u, float v, vec4 q) {
  float th = u * TAU;
  float m = mix(poly(th, uPoly.x, uPoly.y), poly(th, uPoly.z, uPoly.w), uRow.z);
  float r = q.x * m;
  float h = q.y;
  r *= 1. + uWob.z * cos(2. * th + uWob.y) * h * .02;
  vec3 p = vec3(cos(th) * r, h, sin(th) * r);
  p.xz += uWob.x * h * vec2(cos(uWob.y), sin(uWob.y));
  return p;
}
void main() {
  float u = aUV.x, v = aUV.y;
  vec4 q = prof(v);
  vec3 p = pos(u, v, q);
  const float ev = 1. / 511.;
  vec3 dv = pos(u, v + ev, prof(v + ev)) - pos(u, v - ev, prof(v - ev));
  vec3 du = pos(u + .002, v, q) - pos(u - .002, v, q);
  if (q.x < .004) du = vec3(-sin(u * TAU), 0., cos(u * TAU)) * .01;
  vec3 n = normalize(cross(dv, du));
  vO = p;
  vec4 w = uModel * vec4(p, 1.);
  vP = w.xyz; vN = mat3(uModel) * n; vTu = mat3(uModel) * normalize(du);
  vT = vec4(u, v, q.z, q.w);
  gl_Position = uVP * w;
}
