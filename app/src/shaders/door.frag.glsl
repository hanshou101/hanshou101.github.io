// 封好的窑门，只留一个看火孔
#include "frame"
#include "noise"
#include "firelight"
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu;
layout(location = 0) out vec4 oC;
uniform vec4 uDo; // 孔半径 亮度 门z 显影
void main() {
  if (uMir.x > .5) discard;
  vec2 p = vP.xy - vec2(0., uDo.w); float r = length(p), a = atan(p.y, p.x);
  float R = uDo.x; vec3 N = vec3(0., 0., 1.); float br, id; vec2 g;
  float n = fbm3(vP * .7), n2 = fbm3(vP * 2.7 + .3), n4 = n3(vP * 6.).x;
  if (r < R * 1.66) { float k = a / TAU * 15.; vec2 f = vec2(fract(k), (r - R) / (R * .66)); id = h11(floor(k) + 7.); vec2 m = smoothstep(vec2(0.), vec2(.07, .06), f) * smoothstep(vec2(0.), vec2(.07, .06), 1. - f); br = m.x * m.y; g = (smoothstep(.16, 0., f) - smoothstep(.16, 0., 1. - f)); g = g.x * vec2(-sin(a), cos(a)) + g.y * vec2(cos(a), sin(a)); }
  else { vec2 b = vec2(p.x * 1.55, p.y * 4.0); float row = floor(b.y); b.x += mod(row, 2.) * .5 + h11(row) * .08; vec2 f = fract(b); id = h21(floor(b) + 1.7); vec2 m = smoothstep(vec2(0.), vec2(.035, .085), f) * smoothstep(vec2(0.), vec2(.035, .085), 1. - f); br = m.x * m.y; g = smoothstep(vec2(.08, .2), vec2(0.), f) - smoothstep(vec2(.08, .2), vec2(0.), 1. - f); }
  vec3 alb = mix(vec3(.13, .098, .078), vec3(.235, .16, .115), id) * (1. + .55 * n + .45 * n2 + .2 * n4); alb = mix(vec3(.062, .05, .043), alb, br);
  g = -g * .55 + vec2(n2, n4) * .35;
  vec3 c;
  float fl = 1. + .22 * n3(vec3(uCam.w * .23, .3, .1)).x + .12 * n3(vec3(uCam.w * .9, .7, .2)).y;
  if (vP.z < uDo.z - .004) { // 孔壁
    float d = uDo.z - vP.z; float s = .5 + .5 * n; c = vec3(1., .30, .055) * uDo.y * fl * (.10 + 1.15 * smoothstep(0., .75, d)) * (.45 + .55 * s) * mix(.65, 1.2, sat(-p.y / R * .5 + .5));
  } else {
    vec3 Nb = normalize(vec3(g, 1.));
    vec3 toH = vec3(-p, .16) ; float dh = max(r - R, 0.);
    float lit = sat(dot(Nb, normalize(toH))) * exp(-dh * 2.6) * 1.1 + .16 * exp(-dh * 1.05);
    c = alb * vec3(1., .33, .075) * uDo.y * fl * lit * 1.6;
    float moon = sat(dot(Nb, normalize(vec3(-.62, .58, .42)))); c += alb * vec3(.050, .066, .098) * moon * 1.05;
  }
  oC = vec4(c * uAmbT.w, 1.);
}
