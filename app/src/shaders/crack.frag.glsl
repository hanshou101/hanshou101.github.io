#define sat(x) clamp(x, 0., 1.)
// 开片网：两层可平铺的 Voronoi 边。r 粗裂距离 g 细裂距离 b/a 每条边自己的开裂时刻
in vec2 vUV; layout(location = 0) out vec4 oC;
vec2 hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, float per) { p *= per; vec2 i = floor(p), f = p - i, u = f * f * (3. - 2. * f); float a = hh(mod(i, per)).x, b = hh(mod(i + vec2(1, 0), per)).x, c = hh(mod(i + vec2(0, 1), per)).x, d = hh(mod(i + vec2(1), per)).x; return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) - .5; }
vec2 vor(vec2 x, float per, float s) {
  x *= per; vec2 n = floor(x), f = x - n, mg, mr; float md = 9.; vec2 ma;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = hh(mod(n + g, per) + s) * .86 + .07, r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; ma = mod(n + g, per); } }
  md = 9.; vec2 mb = vec2(0.);
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), o = hh(mod(n + g, per) + s) * .86 + .07, r = g + o - f; if (dot(mr - r, mr - r) > 1e-5) { float d = dot(.5 * (mr + r), normalize(r - mr)); if (d < md) { md = d; mb = mod(n + g, per); } } }
  float id = hh(ma + s).x + hh(mb + s).x; return vec2(md / per, fract(id * 7.13));
}
void main() {
  vec2 p = vUV;
  vec2 w = vec2(vn(p, 9.), vn(p + .37, 9.)) * .035 + vec2(vn(p + .11, 27.), vn(p + .71, 27.)) * .012;
  vec2 a = vor(p + w, 8., 3.), b = vor(p + w * .8 + .013, 23., 17.);
  oC = vec4(sqrt(sat(a.x * 14.)), sqrt(sat(b.x * 34.)), a.y, b.y);
}

