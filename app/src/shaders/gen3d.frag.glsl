in vec2 vUV; layout(location = 0) out vec4 oC; uniform float uZ;
vec3 hh(vec3 p, float s) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))) + s; return -1. + 2. * fract(sin(p) * 43758.5453123); }
float gn(vec3 p, float per, float s) {
  p *= per; vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); float r[8];
  for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)); r[k] = dot(hh(mod(i + o, per), s), f - o); }
  return mix(mix(mix(r[0], r[1], u.x), mix(r[2], r[3], u.x), u.y), mix(mix(r[4], r[5], u.x), mix(r[6], r[7], u.x), u.y), u.z);
}
float wl(vec3 p, float per, float s) {
  p *= per; vec3 i = floor(p), f = p - i; float d = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z); vec3 q = o + (hh(mod(i + o, per), s) * .5 + .5) - f; d = min(d, dot(q, q)); }
  return 1. - sqrt(d);
}
void main() {
  vec3 p = vec3(vUV, uZ);
  float a = gn(p, 4., 0.) * .72 + gn(p, 8., 3.) * .36, b = gn(p, 5., 11.) * .72 + gn(p, 10., 13.) * .36, c = gn(p, 8., 23.) * .75 + gn(p, 16., 29.) * .3;
  float w = wl(p, 4., 41.) * .625 + wl(p, 8., 43.) * .25 + wl(p, 16., 47.) * .125;
  oC = vec4(.5 + a * .75, .5 + b * .75, .5 + c * .75, w);
}
