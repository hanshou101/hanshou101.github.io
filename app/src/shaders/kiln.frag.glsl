#include "frame"
#include "noise"
#include "firelight"
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu;
layout(location = 0) out vec4 oC;
uniform vec4 uKl;  // 显影 热 天光 -
float hB(vec2 p) { return h21(p); }
void main() {
  vec3 V = normalize(uCam.xyz - vP), N = normalize(vN);
  if (dot(N, V) < 0. || uMir.x > .5) discard;
  float th = vT.x * 56., arc = vT.w * 4.6;
  float row = floor(arc), off = mod(row, 2.) * .5; vec2 b = vec2(th + off, arc), id = floor(b), f = fract(b);
  float fw = fwidth(arc) + .01; vec2 m = smoothstep(vec2(.0), vec2(.05 + fw, .09 + fw), f) * smoothstep(vec2(.0), vec2(.05 + fw, .09 + fw), 1. - f); float br = m.x * m.y;
  float r = h21(id + 3.), n = fbm3(vP * .42), n2 = fbm3(vP * 1.9);
  vec3 alb = mix(vec3(.19, .115, .075), vec3(.36, .225, .15), r) * (1. + .5 * n + .35 * n2); alb = mix(vec3(.10, .075, .06), alb, br);
  vec3 Tu = normalize(vTu), Tv = normalize(cross(Tu, N));
  vec2 g = (smoothstep(.12, .0, f) - smoothstep(.12, .0, 1. - f)) * .5 + vec2(n2, n) * .22;
  vec3 Nb = normalize(N + Tu * g.x * .7 + Tv * g.y * .7);
  vec3 c = alb * fireLit(vP, -normalize(vec3(vP.x, 0., vP.z)) * -1.) * (.55 + .75 * sat(dot(Nb, normalize(vec3(-vP.x, 1.1 - vP.y, -vP.z))))) * .42 * exp(-max(vP.y - .6, 0.) * .34);
  // 烧透了的窑壁自己也发光
  float heat = uKl.y; c += vec3(1., .19, .022) * heat * heat * (.030 + .055 * r * br + .05 * sat(n)) * (1.15 - .5 * smoothstep(0., 5., vP.y));
  c += alb * uKl.z * (vec3(.30, .38, .46) * (.35 + .65 * sat(Nb.z)));
  c *= smoothstep(0., .42, dot(N, V));
  oC = vec4(c * uKl.x * uAmbT.w, 1.);
}
