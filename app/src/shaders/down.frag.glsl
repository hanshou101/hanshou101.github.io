in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uT; uniform vec4 uP; // 1/w 1/h 首级 -
vec3 t(vec2 o) { return textureLod(uT, vUV + o * uP.xy, 0.).rgb; }
float w(vec3 c) { return 1. / (1. + max(c.r, max(c.g, c.b)) * .5); }
void main() {
  vec3 a = t(vec2(-2, 2)), b = t(vec2(0, 2)), c = t(vec2(2, 2)), d = t(vec2(-2, 0)), e = t(vec2(0)), f = t(vec2(2, 0)), g = t(vec2(-2, -2)), h = t(vec2(0, -2)), i = t(vec2(2, -2)),
       j = t(vec2(-1, 1)), k = t(vec2(1, 1)), l = t(vec2(-1, -1)), m = t(vec2(1, -1));
  vec3 q0 = (j + k + l + m) * .25, q1 = (a + b + d + e) * .25, q2 = (b + c + e + f) * .25, q3 = (d + e + g + h) * .25, q4 = (e + f + h + i) * .25;
  vec3 o;
  if (uP.z > .5) { float w0 = w(q0) * .5, w1 = w(q1) * .125, w2 = w(q2) * .125, w3 = w(q3) * .125, w4 = w(q4) * .125; o = (q0 * w0 + q1 * w1 + q2 * w2 + q3 * w3 + q4 * w4) / (w0 + w1 + w2 + w3 + w4); o = min(o, vec3(60.)); }
  else o = q0 * .5 + (q1 + q2 + q3 + q4) * .125;
  oC = vec4(max(o, 0.), 1.);
}
