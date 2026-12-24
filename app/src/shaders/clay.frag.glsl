#include "frame"
#include "noise"
#include "light"
#include "groove"
#include "firelight"
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu;
layout(location = 0) out vec4 oC;
uniform vec4 uClay;   // x 湿 y 釉浆高度 z 热 w 口沿高度
uniform vec4 uMark;   // x 标记高度 y 宽 z 强度 w 手指强度
uniform vec4 uTouch;  // x 指位高度 y 宽 z 强度 w -
uniform vec3 uHot;    // 炽热色
uniform vec4 uCut;
void main() {
  if (uMir.x > .5 && vP.y < uMir.y + .002) discard;
  float cw = .05 * n3(vec3(vT.x * 2., .3, uCam.w * .1)).x + .025 * n3(vec3(vT.x * 6., .8, .2)).y, cdd = (vO.y + cw - uCut.x) * uCut.y; if (uCut.y != 0. && cdd < 0.) discard;
  vec3 V = normalize(uCam.xyz - vP);
  vec3 N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  vec3 Tu = normalize(vTu), Tv = normalize(cross(Tu, N));
  float u = vT.x, y = vO.y, side = vT.z;
  float dist = length(uCam.xyz - vP);
  // ---- 指纹螺旋
  float ww = y / uGeo.x * uGeo.y;
  float fw = max(length(vec2(dFdx(ww), dFdy(ww))), 1e-4);
  vec2 fade = vec2(1. - smoothstep(.18, .62, fw), 1. - smoothstep(.9, 3., fw));
  float wet = uClay.x;
  float h = 0.; vec2 g = vec2(0.);
  float ev = max(.0012, fw * .35 * uGeo.x / uGeo.y), eu = .0025;
  if (side < .5) {
    h = grooveH(u, y, fade);
    g.x = (grooveH(u + eu, y, fade) - grooveH(u - eu, y, fade)) / (2. * eu * TAU * max(length(vO.xz), .08));
    g.y = (grooveH(u, y + ev, fade) - grooveH(u, y - ev, fade)) / (2. * ev);
  } else {
    float s = y * 26. - u; h = .5 + .5 * sin(s * TAU); g.y = cos(s * TAU) * .10;
  }
  // 泥的细颗粒与水膜
  vec3 q = vec3(cos(u * TAU), sin(u * TAU), 0.) * .35; q.z = y * .9;
  vec4 na = n3(q * 1.3 + .1), nb = n3(vec3(u * 3., y * 5.5, .3)), nc = n3(vec3(u * 11., y * 23., .8));
  float grain = fbm3(vec3(vO.xz * 7., y * 7.));
  g += vec2(nb.y, na.z) * .035 * (1. - .5 * wet) + vec2(nc.x, nc.y) * .018;
  float px = 1. - smoothstep(4., 16., dist);
  g += vec2(n3(vO * 21.).x, n3(vO * 21. + .5).y) * .10 * px * mix(1.2, .25, wet);
  vec3 Np = normalize(N - (Tu * g.x + Tv * g.y * abs(Tv.y)) * 1.);
  vec3 Nc = normalize(mix(N, Np, mix(.4, .82, wet)));
  // ---- 颜色
  vec3 cWet = mix(vec3(.300, .262, .222), vec3(.392, .350, .302), sat(h * 26.) * .7 + na.x * .2);
  vec3 cDry = mix(vec3(.530, .480, .425), vec3(.610, .565, .510), sat(h * 26.) + na.x * .3 + grain * .5);
  vec3 alb = mix(cDry, cWet, wet);
  alb *= 1. + .10 * nb.x * wet + .05 * grain;
  float rough = mix(.92, mix(.235, .33, sat(.5 + na.y)), wet);
  float f0 = mix(.02, .045, wet), sk = mix(.25, 2.1, wet);
  // 釉浆：一道湿线往上走
  float coat = 0.;
  if (uClay.y > -1.) {
    float line = uClay.y + .05 * n3(vec3(u * 2., .2, .6)).x + .02 * n3(vec3(u * 7., .5, .1)).y;
    coat = smoothstep(.012, -.012, y - line) ;
    float edge = exp(-abs(y - line + .02) * 26.) * step(y, line + .02);
    vec3 cg = vec3(.70, .655, .60) * (1. + .05 * na.x + .03 * grain);
    alb = mix(alb, cg, coat); rough = mix(rough, mix(.80, .20, edge), coat); sk = mix(sk, mix(.35, 1.8, edge), coat); f0 = mix(f0, .04, coat);
    Np = normalize(mix(Np, N, coat * .55)); Nc = normalize(mix(Nc, N, coat * .6));
  }
  // ---- 遮蔽
  float in_ = side;
  float depth = max(uClay.w - y, 0.);
  float ao = mix(1., exp(-depth * 5.2) * .9 + .02, in_);
  ao *= mix(.45, 1., smoothstep(-.02, .42, y)) ;
  float cav = 1. - .45 * sat(1. - h * 60.) * fade.x * (1. - in_);
  // ---- 光
  vec3 R = reflect(-V, Np), Rc = reflect(-V, Nc);
  float nv = sat(dot(Np, V)), nvc = sat(dot(Nc, V));
  float sh = shadowKey(vP, N, 0.);
  vec3 dif = vec3(0.), spc = vec3(0.);
  for (int i = 0; i < 4; i++) {
    if (uLI[i].w <= 0.) continue;
    float s = i == 0 ? sh : 1.;
    float inn = mix(1., smoothstep(.0, 1., exp(-depth * 3.)), in_);
    dif += uLI[i].rgb * rectDiffuse(vP, Np, i, .06) * s * inn;
    spc += rectSpec(vP, Rc, rough, i) * mix(.35, 1., s) * inn;
  }
  vec3 c = alb * (dif + ambient(Np) * ao) * cav;
  float F = fres(nvc, f0);
  c += (spc * F + envSpec(Rc, rough) * F * ao) * sk;
  // 逆光下湿泥边缘那圈亮
  c += alb * uLI[1].rgb * uLI[1].w * pow(1. - nv, 4.) * .05 * wet * ao;
  // ---- 指尖
  if (uTouch.z > 0.) { float t = exp(-pow((y - uTouch.x) / uTouch.y, 2.)) * uTouch.z * (1. - in_); c += alb * vec3(1., .72, .46) * t * .55; }
  // ---- 标记线：正在讲的那一周
  if (uMark.z > 0.) {
    float d0 = abs(y - uMark.x);
    float lw = max(uMark.y, fwidth(y) * .9);
    float ln = smoothstep(lw, lw * .3, d0) * (1. - in_);
    c += vec3(1., .47, .15) * uMark.z * (ln * 2.2 + exp(-d0 * 34.) * .10);
  }
  if (uMir.z > 0.) {
    float melt = smoothstep(.35, .8, uClay.z), rr = mix(.7, .16, melt); vec3 Rm = reflect(-V, normalize(mix(Np, N, melt * .7)));
    c += alb * fireLit(vP, Np) * ao; c += fireRefl(vP, Rm, rr) * (fres(sat(dot(N, V)), .046) * 1.4 + .015) * mix(.10, 1., melt) * (1. - in_);
  }
  c += uHot * (.50 + .30 * smoothstep(3.7, 1.2, y) + .34 * n3(vO * .42 + vec3(0., -uCam.w * .06, 0.)).x + .62 * pow(1. - nv, 2.2)) * mix(1., .55, in_);
  if (uCut.y != 0.) c += vec3(1., .44, .11) * exp(-cdd * 24.) * uCut.z * 3.;
  oC = vec4(c * uAmbT.w, 1.);
}
