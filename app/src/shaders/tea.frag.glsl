#include "frame"
#include "noise"
#include "light"
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu; layout(location = 0) out vec4 oC;
uniform vec4 uTe; // 半径 涟漪 热 -
uniform vec3 uTeC;
void main() {
  if (uMir.x > .5) discard; vec3 V = normalize(uCam.xyz - vP); float r = length(vO.xz), t = uCam.w;
  vec2 d = r > 1e-4 ? vO.xz / r : vec2(1., 0.); float w = cos(r * 62. - t * 9.) * exp(-r * 3.) * uTe.y * .10; vec2 a = vec2(n3(vec3(vO.xz * 1.4, t * .05)).x, n3(vec3(vO.xz * 1.4 + .5, t * .05)).y) * .010;
  float men = smoothstep(uTe.x - .045, uTe.x, r); vec3 N = normalize(vec3(d.x * (w - men * .55) + a.x, 1., d.y * (w - men * .55) + a.y));
  float F = fres(sat(dot(N, V)), .022); vec3 R = reflect(-V, N); float sh = shadowKey(vP + vec3(0., .03, 0.), vec3(0., 1., 0.), 5.);
  float dep = .22 * (1. - r * r / (uTe.x * uTe.x) * .55); vec3 body = vec3(.62, .60, .55) * exp(-uTeC * dep * 9.);
  vec3 dif = vec3(0.), sp = vec3(0.); for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; float k = i == 0 ? sh : 1.; dif += uLI[i].rgb * rectDiffuse(vP, vec3(0., 1., 0.), i, .1) * k; sp += rectSpec(vP, R, .05, i); }
  vec3 c = body * (dif * .8 + sunLit(vP, vec3(0., 1., 0.), sh, 0.) + ambient(vec3(0., 1., 0.))) + sp * F * 1.3 + sunSpec(vP, R, .09, sh) * F * 2. + envSpec(R, .05) * F * 1.4;
  oC = vec4(c * uAmbT.w, 1.);
}
