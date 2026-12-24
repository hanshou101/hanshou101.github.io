var de=Object.assign({"../shaders/bg.frag.glsl":`#include "frame"
#include "noise"
#include "light"
uniform vec4 uCl; // 云量 时间 -
in vec2 vUV; layout(location = 0) out vec4 oC;
void main() {
  vec4 a = uIVP * vec4(vUV * 2. - 1., 1., 1.);
  vec3 d = normalize(a.xyz / a.w - uCam.xyz);
  vec3 c = bgColor(d);
  if (uCl.x > 0.) {
    vec2 p = vec2(d.x / (abs(d.z) + .35), d.y * 1.9 / (abs(d.z) + .35)) * 1.05 + vec2(uCl.y * .006, 0.);
    float w = fbm3(vec3(p * .38, uCl.y * .004)), n = fbm3(vec3(p * vec2(.62, 1.15) + w * .55, .3 + uCl.y * .003)) + .35 * fbm3(vec3(p * 2.3 + w, .7));
    float m = smoothstep(-.20, .52, n + .10 - abs(d.y - .02) * .35), e = smoothstep(.0, .5, n - .1);
    c = mix(c, uBgB.rgb * 1.20 + vec3(.05, .042, .03), m * uCl.x * .62); c = mix(c, uBgT.rgb * .84, e * uCl.x * .16);
  }
  if (uSunC.w > 0. && d.z < -.05) { vec3 W = uCam.xyz + d * ((-6.2 - uCam.z) / d.z); c += c * sunWall(W) * .85; }
  oC = vec4(c * uAmbT.w, 1.);
}
`,"../shaders/clay.frag.glsl":`#include "frame"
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
`,"../shaders/copy.frag.glsl":`in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT;
void main() { oC = textureLod(uT, vUV, 0.); }
`,"../shaders/crack.frag.glsl":`#define sat(x) clamp(x, 0., 1.)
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

`,"../shaders/depth.frag.glsl":`void main() {}
`,"../shaders/dof.frag.glsl":`// 浅景深：按弥散圆大小在圆盘上取样，焦内的东西不往外渗
in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT; uniform vec4 uP; // P: - - 宽高比 最大半径
float cz(float s) { return clamp(abs(s) - .10, 0., 1.); }
float ig(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec4 s = textureLod(uT, vUV, 0.); float c0 = cz(s.a), w = 1., mc = c0, a0 = ig(gl_FragCoord.xy) * 6.2832, R = uP.w; vec3 acc = s.rgb;
  for (int i = 0; i < 24; i++) {
    float r = sqrt((float(i) + .5) / 24.), a = a0 + float(i) * 2.39996; vec4 t = textureLod(uT, vUV + vec2(cos(a) / uP.z, sin(a)) * r * R, 0.); float c = cz(t.a);
    float k = t.a < s.a - .012 ? c : c0, m = smoothstep(r - .12, r + .12, min(k, c)), hl = 1. + .35 * smoothstep(1.2, 4., max(t.r, max(t.g, t.b))); acc += t.rgb * m * hl; w += m * hl; mc = max(mc, c * m * .9);
  }
  oC = vec4(acc / w, max(c0, mc * .85));
}
`,"../shaders/dofa.frag.glsl":`// 景深第一步：缩到半幅，顺手把带符号的弥散量放进 a（越远越大，所以也能当深度比前后）
in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT, uD; uniform vec4 uL; // L: 对焦距离 光圈 near far
void main() { float n = uL.z, f = uL.w, z = 2. * n * f / (f + n - (textureLod(uD, vUV, 0.).r * 2. - 1.) * (f - n)); oC = vec4(min(textureLod(uT, vUV, 0.).rgb, vec3(12.)), (1. / uL.x - 1. / z) * uL.y); }
`,"../shaders/dofb.frag.glsl":`// 把取样噪点抹匀：只在同样虚的邻居之间平均
in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT; uniform vec4 uP;
void main() { vec4 c = textureLod(uT, vUV, 0.); vec4 a = c; float w = 1.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; vec4 s = textureLod(uT, vUV + vec2(i, j) * uP.xy * (1. + c.a * 1.6), 0.); float k = smoothstep(.0, .25, s.a) * smoothstep(.0, .2, c.a + s.a); a += s * k; w += k; } oC = a / w; }
`,"../shaders/door.frag.glsl":`// 封好的窑门，只留一个看火孔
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
`,"../shaders/down.frag.glsl":`in vec2 vUV; layout(location = 0) out vec4 oC;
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
`,"../shaders/final.frag.glsl":`#include "frame"
in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uT, uB, uDof, uD; uniform float uDk; uniform vec4 uL; // L 与 dof.frag 同
uniform vec4 uG;    // 泛光 暗角 颗粒 色散
uniform vec4 uG2;   // 对比 饱和 黑位 -
uniform vec3 uTint; uniform vec4 uFade; // 叠色 rgb, a
// AgX 色调映射（Wrensch 拟合）：火能自然过渡到白热，不会跳色
vec3 agx(vec3 v) {
  const mat3 A = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  v = A * max(v, 0.);
  v = clamp(log2(max(v, 1e-10)), -12.47393, 4.026069); v = (v + 12.47393) / 16.5;
  vec3 x2 = v * v, x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + .4298 * x2 + .1191 * v - .00232;
}
vec3 agxEotf(vec3 v) {
  const mat3 B = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  return max(B * v, 0.);
}
float zAt(vec2 p) { float z = textureLod(uD, p, 0.).r, n = uL.z, f = uL.w; return 2. * n * f / (f + n - (z * 2. - 1.) * (f - n)); }
float cz(float z) { return clamp(abs(1. / uL.x - 1. / z) * uL.y - .10, 0., 1.); }
float coc(vec2 p) { return cz(zAt(p)); }
void main() {
  vec2 d = vUV - .5; vec2 asp = vec2(uRes.x * uRes.w, 1.);
  float r2 = dot(d * asp, d * asp);
  vec2 ca = d * uG.w * r2;
  vec3 c = vec3(textureLod(uT, vUV - ca, 0.).r, textureLod(uT, vUV, 0.).g, textureLod(uT, vUV + ca, 0.).b);
  if (uDk > 0.) { // 弥散圆按全分辨率深度自己算：物体压着背景的那一圈像素跟着前面的物体走，保住多重采样抹平的边。半分辨率那张只在前景虚影漫过来时才听它的
    vec4 q = textureLod(uDof, vUV, 0.); float c0 = coc(vUV), a = c0, lo = c0, hi = c0;
    for (int i = 0; i < 4; i++) { float k = coc(vUV + (vec2(i & 1, i >> 1) * 4. - 2.) * uRes.zw); lo = min(lo, k); hi = max(hi, k); }
    if (hi - lo > .03 || q.a - hi > .02) { // 附近有深浅交界才细看
      float mn = 9., mx = -1., zn = 0., zx = 0.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float z = zAt(vUV + vec2(i, j) * uRes.zw), k = cz(z); if (k < mn) { mn = k; zn = z; } if (k > mx) { mx = k; zx = z; } }
      if (zn < zx) a = mix(c0, mn, smoothstep(.04, .2, mx - mn));
      for (int i = 0; i < 8; i++) mx = max(mx, coc(vUV + round(vec2(cos(float(i) * .7854), sin(float(i) * .7854)) * 3.) * uRes.zw));
      a = mix(a, q.a, smoothstep(.02, .10, q.a - mx));
    }
    c = mix(c, q.rgb, smoothstep(.05, .30, a));
  }
  vec3 b = textureLod(uB, vUV, 0.).rgb;
  c = mix(c, b, uG.x);
  c *= mix(1., smoothstep(1.25, .18, sqrt(r2) * 1.12), uG.y);
  c *= uTint;
  vec3 o = agx(c);
  // AgX 之后的调性：略提对比与饱和
  float l = dot(o, vec3(.2126, .7152, .0722));
  o = pow(max(o, 0.), vec3(uG2.x)); o = l * 0. + mix(vec3(dot(o, vec3(.2126, .7152, .0722))), o, uG2.y);
  o = agxEotf(o);
  o = max(o - uG2.z, 0.) / (1. - uG2.z);
  float g = h21(gl_FragCoord.xy + fract(uCam.w * 7.13) * 311.) + h21(gl_FragCoord.xy + fract(uCam.w * 3.77) * 173. + 9.) - 1.;
  float lu = dot(o, vec3(.333));
  o += g * uG.z * (.35 + .65 * (1. - lu)) ;
  o = mix(o, uFade.rgb, uFade.a);
  oC = vec4(o, 1.);
}
`,"../shaders/fire.frag.glsl":`// 二十四个火口，一个钟头一个；火苗高度就是那个钟头派出去的单数。
#include "frame"
#include "noise"
in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uDepth;
uniform sampler2D uAmp;      // 24×1
uniform vec4 uFi;            // 强度 高度 湍流 当前钟头
uniform vec4 uFj;            // 半径 - 当前加亮 步数
float amp(float i) { return texelFetch(uAmp, ivec2(int(mod(i, 24.)), 0), 0).r; }
void main() {
  vec2 nd = vUV * 2. - 1.; vec4 a = uIVP * vec4(nd, 1., 1.); vec3 ro = uCam.xyz, rd = normalize(a.xyz / a.w - ro);
  float z = textureLod(uDepth, vUV, 0.).r; vec4 pz = uIVP * vec4(nd, z * 2. - 1., 1.); float tz = z >= 1. ? 1e3 : length(pz.xyz / pz.w - ro);
  float R = uFj.x + 1.7, yt = 5.2;
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - R * R, D = B * B - A * C;
  vec3 col = vec3(0.); float tr = 1.;
  if (D > 0. && uFi.x > 0.) {
    D = sqrt(D); float t0 = max((-B - D) / A, 0.05), t1 = min((-B + D) / A, tz);
    float ta = (0. - ro.y) / rd.y, tb = (yt - ro.y) / rd.y; if (abs(rd.y) > 1e-4) { t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb)); }
    if (t1 > t0) {
      float n = uFj.w, dt = (t1 - t0) / n, tm = uCam.w;
      float t = t0 + dt * ign(gl_FragCoord.xy + fract(tm * 9.7) * 61.);
      for (float i = 0.; i < n; i++, t += dt) {
        vec3 p = ro + rd * t; float r = length(p.xz), y = p.y;
        float haze = exp(-abs(r - uFj.x) * 1.7) * exp(-y * .85) * smoothstep(R, R - .9, r);
        col += tr * vec3(1., .235, .040) * haze * .0052 * dt;
        if (abs(r - uFj.x) > 1.05) continue;
        float th = atan(p.z, p.x);
        vec3 q = vec3(p.x, p.y, p.z);
        // 三层湍流：大火舌、中卷、细丝，越往上跑得越快
        vec4 w0 = n3(vec3(q.x * .21, y * .13 - tm * .33, q.z * .21) + .31);
        float k = uFi.z * smoothstep(0., 1.5, y) ;
        vec3 q1 = q + vec3(w0.x, 0., w0.y) * .62 * k;
        vec4 w1 = n3(vec3(q1.x * .55, y * .30 - tm * .92, q1.z * .55));
        vec4 w2 = n3(vec3(q1.x * 1.35, y * .62 - tm * 1.75, q1.z * 1.35) + w1.xyz * .16);
        float hh = atan(q1.z, q1.x) / TAU * 24. + w1.z * .42 * smoothstep(0., .8, y);
        float rr = length(q1.xz) + w1.y * .16 * k;
        float id = floor(hh + .5), am = 0., cur = 0.;
        for (float j = -1.; j <= 1.; j++) { float e = hh - (id + j), g = exp(-e * e * 9.5), v = amp(id + j); am += v * g; cur += g * exp(-pow(mod(id + j - uFi.w + 12., 24.) - 12., 2.) * 1.8); }
        float H = .10 + am * uFi.y, yn = y / H; if (yn > 1.7) continue;
        float r0 = uFj.x - .34 * smoothstep(0., 2.2, y);
        float wd = .085 + .10 * am + .10 * smoothstep(0., 1.6, y);
        float e = (rr - r0) / wd;
        float body = 1. - yn;
        float d = body * 1.05 + (w1.x * .62 + w2.x * .42) * smoothstep(-.05, .55, yn) - e * e * .34;
        float dens = smoothstep(.02, .55, d) * smoothstep(-.02, .10, y);
        if (dens < .003) continue;
        float lic = .42 + .85 * smoothstep(-.42, .55, w2.y + w1.w * .35 - .1);          // 火丝明暗
        float T = sat(d * .72 + .18 - e * e * .10) * lic;
        vec3 c = mix(vec3(.92, .125, .012), vec3(1.25, .44, .060), smoothstep(.10, .48, T));
        c = mix(c, vec3(1.45, .92, .36), smoothstep(.46, .98, T));
        c *= (.35 + 2.1 * T * T + .9 * T) * (1. + uFj.z * cur * .9);
        float ex = dens * dt * 3.4; float al = 1. - exp(-ex);
        col += tr * c * al * 1.55; tr *= 1. - al * .62;
      }
      col *= uFi.x * 1.75;
    }
  }
  oC = vec4(col * uAmbT.w, 0.);
}
`,"../shaders/firelight.glsl":`// 火光照到器物和窑壁上：火口高度按方位角卷积后查表
uniform sampler2D uAmpB;    // 64×1, r 宽卷积 g 窄卷积
// 温度到颜色：八百度樱红，一千度橙，一千三发白
vec3 hotC(float t) { t = clamp(t, 0., 1.15); float r = 2.5 * pow(smoothstep(.08, 1., t), 1.35) + .25 * smoothstep(.1, .4, t); return r * vec3(1., mix(.045, .425, smoothstep(.08, 1., t)), .095 * t * t * t); }
vec3 fireLit(vec3 P, vec3 N) {
  if (uMir.z <= 0.) return vec3(0.);
  float t = uCam.w, a = atan(N.z, N.x) / TAU;
  vec2 am = texture(uAmpB, vec2(a, .5)).rg;
  float fl = 1. + .20 * n3(vec3(a * 2., P.y * .22 - t * .55, t * .21)).x + .10 * n3(vec3(a * 5., P.y * .5 - t * 1.3, .4)).y;
  float v = mix(1., .42, smoothstep(0., 3.4, P.y)) * (.80 - .32 * N.y);
  vec3 c = mix(vec3(1., .26, .045), vec3(1., .46, .13), sat(uMir.w));
  return c * uMir.z * (am.r * 1.5 + .10) * v * fl;
}
vec3 fireRefl(vec3 P, vec3 R, float rough) {
  if (uMir.z <= 0.) return vec3(0.);
  float t = uCam.w, a = atan(R.z, R.x) / TAU;
  float am = mix(texture(uAmpB, vec2(a, .5)).g, texture(uAmpB, vec2(a, .5)).r, sat(rough * 2.5));
  float el = R.y / max(length(R.xz), .15) * 1.4 + P.y * .35;
  float n = n3(vec3(a * 6., el * .5 - t * 1.1, t * .3)).x, n2 = n3(vec3(a * 14., el * 1.1 - t * 1.9, .7)).y;
  float H = .25 + am * 3.2; float m = smoothstep(H, H * .25, el + (n * .9 + n2 * .4) * mix(1., .3, sat(rough * 2.))) * smoothstep(-.7, .1, el);
  float st = mix(.55 + .9 * smoothstep(-.2, .7, n2 + n), 1., sat(rough * 2.));
  vec3 c = mix(vec3(1., .30, .05), vec3(1., .72, .32), m * st);
  return c * m * st * uMir.z * 6.5 * (.25 + am);
}
`,"../shaders/floor.frag.glsl":`#include "frame"
#include "noise"
#include "light"
in vec3 vP;
layout(location = 0) out vec4 oC;
uniform sampler2D uRefl;
uniform vec4 uFW;    // 陶轮 窑板 无影台 木案
uniform vec4 uFP;    // x 轮半径 y 自转角 z 反射强度 w 湿
uniform vec4 uCont;  // 接触阴影：xz 中心, 半径, 强度
uniform vec3 uFlC;   // 台面色
uniform sampler2D uGobo; uniform vec4 uGoboP; uniform vec4 uSeat; uniform vec4 uCups[8]; // 杯痕；每只盏的接触阴影
vec3 bgWall(vec3 d) { vec3 c = bgColor(d); if (uSunC.w > 0. && d.z < -.05) { vec3 W = uCam.xyz + d * ((-6.2 - uCam.z) / d.z); c += c * sunWall(W) * .85; } return c; }
float disc(float r, float R, float w) { return smoothstep(R + w, R - w, r); }
void main() {
  vec3 V = normalize(uCam.xyz - vP);
  vec2 p = vP.xz; float r = length(p), th = atan(p.y, p.x);
  float dist = length(uCam.xyz - vP);
  vec3 dir = -V;
  vec3 bg = bgColor(dir);
  vec3 N = vec3(0., 1., 0.);
  float sh = uFW.w > .999 && p.y < -3.02 ? 1. : shadowKey(vP, N, 3.);
  float cont = 1. - uCont.w * exp(-max(length(p - uCont.xy) - uCont.z, 0.) * 7.5) * .92;
  vec2 suv = gl_FragCoord.xy * uRes.zw;
  vec3 c = vec3(0.);
  float wall = 0.;
  // ---- 陶轮
  if (uFW.x > .001) {
    float R = uFP.x, a = th + uFP.y;
    vec2 pr = vec2(cos(a), sin(a)) * r;
    float w = fwidth(r) + .002;
    float on = disc(r, R, w);
    float sw = r * 13. - a / TAU;                                 // 泥浆的螺旋
    float s1 = n3(vec3(pr * .55, .2)).x, s2 = n3(vec3(pr * 2.1 + s1 * .1, .6)).y;
    float ring = .5 + .5 * sin(sw * TAU + s1 * 3.);
    float slip = smoothstep(.15, .75, .62 - r * .42 / R + s1 * .35 + s2 * .18 + ring * .12) ;
    float groove = pow(abs(fract(r * 9.) - .5) * 2., 24.);
    vec3 metal = vec3(.050, .047, .045) * (1. + .5 * n3(vec3(r * 22., a * .15, .4)).x);
    vec3 alb = mix(metal, vec3(.26, .212, .168), slip * .82) * (1. - .55 * groove);
    float rough = mix(.30, .20, slip);
    vec2 gr = vec2(cos(sw * TAU + s1 * 3.) * .05 * slip + s2 * .035, 0.);
    vec3 Nr = normalize(vec3(cos(th) * gr.x, 1., sin(th) * gr.x));
    // 盘沿一圈倒角
    float bev = smoothstep(R - .05, R, r);
    Nr = normalize(mix(Nr, normalize(vec3(cos(th), .9, sin(th))), bev));
    vec3 Rr = reflect(-V, Nr); float nv = sat(dot(Nr, V)), F = fres(nv, .05);
    vec3 dif = vec3(0.), sp = vec3(0.);
    for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; float s = i == 0 ? sh : 1.; dif += uLI[i].rgb * rectDiffuse(vP, Nr, i, 0.) * s; sp += rectSpec(vP, Rr, rough, i) * mix(.25, 1., s); }
    vec3 k = alb * (dif + ambient(Nr)) * cont;
    vec2 ru = suv + Nr.xz * vec2(.9, .5) * .05;
    vec3 rf = textureLod(uRefl, ru, 1.3 + 1.6 * (1. - slip) + s1 * .5).rgb / max(uAmbT.w, .001);
    k += (sp * 1.5 + rf * uFP.z * 5.) * F * (cont * .5 + .5);
    c += uFW.x * mix(bg, k, on);
    wall = max(wall, (1. - on) * uFW.x);
  }
  // ---- 窑板
  if (uFW.y > .001) {
    float n = fbm3(vec3(p * .7, .3)), n2 = fbm3(vec3(p * 3.1, .7));
    vec3 alb = vec3(.23, .165, .125) * (1. + .5 * n + .3 * n2);
    vec3 dif = vec3(0.); for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; dif += uLI[i].rgb * rectDiffuse(vP, N, i, 0.) * (i == 0 ? sh : 1.); }
    vec3 k = alb * (dif + ambient(N)) * cont;
    float heat = uMir.z;
    k += vec3(1., .22, .035) * heat * (.10 + .16 * sat(n + .4)) * exp(-abs(r - 2.45) * .9) * cont;
    c += uFW.y * k;
  }
  // ---- 无影台
  if (uFW.z > .001) {
    vec3 dif = vec3(0.); vec3 Rr = reflect(-V, N); vec3 sp = vec3(0.);
    for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; dif += uLI[i].rgb * rectDiffuse(vP, N, i, 0.) * (i == 0 ? sh : 1.); }
    float ref = 0.; float ls = dot(dif + ambient(N), vec3(.3333));
    float shade = mix(.62, 1., sh) * cont;
    vec3 k = mix(uFlC * (dif + ambient(N)) * cont, bg * shade, .55);
    float F = fres(sat(V.y), .04);
    vec3 rf = textureLod(uRefl, suv, uFP.w).rgb / max(uAmbT.w, .001);
    k = mix(k, rf, sat(F * uFP.z * 2.4));
    float fade = smoothstep(uBgP.w * .22, uBgP.w, length(p - uCont.xy));
    if (uGoboP.w > 0.) { // 碗里的灯从七十六个眼里漏出来，在案上排成四圈
      float g = 0.; const vec4 ry = vec4(.5325, .7575, .9825, 1.2075), rr = vec4(1.075, 1.24, 1.345, 1.425);
      for (int k = 0; k < 4; k++) {
        float yl = uGoboP.y, rho = yl * rr[k] / max(yl - ry[k], .02), m = float(k);
        float row = m, cu = (atan(p.y, p.x) + uFP.y) / TAU * 19. + mod(row, 2.) * .5; float fx = (fract(cu) - .5) * TAU * r / 19., fy = r - rho; float sg = mod(row, 2.) * 2. - 1., an = .62 * sg;
        float mag = rho / rr[k]; vec2 w = vec2(fx, -fy / (mag * 1.25)) ; w.x /= mag; w = mat2(cos(an), -sin(an), sin(an), cos(an)) * w; float e = length(w * vec2(1. / .034, 1. / .076));
        float idx = row * 19. + mod(floor(cu), 19.), ord = mod(idx * 37., 76.); float on = smoothstep(ord, ord + .8, uGoboP.z);
        g += smoothstep(1.35 + .22 * mag, .35, e) * on * exp(-rho * .29) * (1. / (1. + mag * mag * .22));
      }
      k += vec3(1., .56, .22) * (g * 1.25 + .030 * exp(-max(r - .5, 0.) * .9) * sat(uGoboP.z / 76.)) * uGoboP.w;
    }
    c += uFW.z * mix(k, bg, fade);
  }
  // ---- 木案
  float deskOn = smoothstep(-3.012, -2.988, p.y); // 案沿以外是墙
  if (uFW.w > .001 && deskOn < .999) c += uFW.w * bgWall(-V) * (1. - deskOn);
  if (uFW.w > .001 && deskOn > .001) {
    vec2 q = p * vec2(.32, 1.); float pl = floor(p.y / 1.35 + .37); q.x += h11(pl + 3.) * 7.;
    float gx = n3(vec3(q.x * .20, q.y * 1.7, pl * .21)).x, g2 = n3(vec3(q.x * .55, q.y * 9., .3 + pl * .1)).y, g3 = n3(vec3(q.x * 1.6, q.y * 31., .8)).z;
    float ringw = sin((q.y * 5. + gx * 2.6) * TAU) * .5 + .5;
    vec3 alb = mix(vec3(.245, .150, .086), vec3(.400, .265, .160), sat(.45 + gx * .4 + g2 * .35 + ringw * .18));
    alb *= 1. + .16 * g3; float seam = abs(fract(p.y / 1.35 + .37) - .5); alb *= mix(.35, 1., smoothstep(.4965, .488, seam));
    vec3 Nr = normalize(vec3(g2 * .012, 1., g3 * .02 + g2 * .02));
    for (int i = 0; i < 8; i++) if (uCups[i].w > 0.) { float dc = length(p - uCups[i].xy) - uCups[i].z; cont *= 1. - uCups[i].w * .80 * exp(-max(dc, 0.) * 15.); }
    if (uSeat.w > 0.) { float dr = length(p - uSeat.xy) + .008 * n3(vec3(p * 2., .3)).x, e = smoothstep(.030, .0, abs(dr - uSeat.z)) * (.55 + .6 * n3(vec3(p * 3., .7)).y + .2); alb *= 1. - .52 * sat(e) * uSeat.w; }
    vec3 Rr = reflect(-V, Nr); float F = fres(sat(dot(Nr, V)), .04);
    vec3 dif = vec3(0.), sp = vec3(0.);
    for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; float s = i == 0 ? sh : 1.;
      dif += uLI[i].rgb * rectDiffuse(vP, Nr, i, 0.) * s; sp += rectSpec(vP, Rr, .34, i) * mix(.3, 1., s); }
    vec3 sun = sunLit(vP, Nr, sh, 0.);
    vec3 k = alb * (dif + sun + ambient(N)) * cont;
    vec3 rf = textureLod(uRefl, suv + Nr.xz * .25, 2.4).rgb / max(uAmbT.w, .001); rf *= min(1., 1.1 / max(dot(rf, vec3(.3333)), .001)); // 木头不是镜子，日光点到此为止
    k += (sp * .7 + sunSpec(vP, Rr, .42, sh) * .5 + rf * uFP.z) * F;
    k += vec3(.9, .8, .65) * smoothstep(.05, .0, abs(p.y + 2.98)) * .05 * uSunC.w; c += uFW.w * k * deskOn;
  }
  oC = vec4(c * uAmbT.w, 1.);
}
`,"../shaders/floor.vert.glsl":`#include "frame"
layout(location = 0) in vec2 aP;
out vec3 vP;
void main() { vP = vec3(aP.x, uMir.y, aP.y); gl_Position = uVP * vec4(vP, 1.); }
`,"../shaders/frame.glsl":`layout(std140) uniform Frame {
  mat4 uVP; mat4 uView; mat4 uProj; mat4 uIVP; mat4 uSVP;
  vec4 uCam;    // xyz 机位, w 时间
  vec4 uRes;    // 宽 高 1/宽 1/高
  vec4 uAmbT;   // 上半环境光, w 曝光
  vec4 uAmbB;   // 下半环境光, w 阴影软度
  vec4 uBgT;    // 背景上
  vec4 uBgB;    // 背景下
  vec4 uBgG;    // 背景光晕色, w 半径
  vec4 uBgP;    // 光晕方向, w 地面融合距离
  vec4 uLC[4];  // 面光中心
  vec4 uLU[4];  // 半边 U, w 窗棂
  vec4 uLV[4];  // 半边 V, w 渐变
  vec4 uLI[4];  // 辐亮度 rgb, w 开关
  vec4 uMir;    // x: 是否镜像, y: 镜面高度, z: 火光强度, w: 火色温
  vec4 uFx;     // x: 转速, y: 声音能量, z: 滚动能量, w: 质量
  vec4 uSunD;   // 日光方向, w 窗影偏移
  vec4 uSunC;   // 日光色, w 开关
};
#define TAU 6.28318530718
#define PI 3.14159265359
#define sat(x) clamp(x, 0., 1.)
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 h31(float p) { vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec3 bgColor(vec3 d) {
  vec3 c = mix(uBgB.rgb, uBgT.rgb, smoothstep(-.25, .75, d.y));
  float g = max(dot(d, uBgP.xyz), 0.);
  return c + uBgG.rgb * exp((g - 1.) / max(uBgG.w, .001));
}
`,"../shaders/full.vert.glsl":`out vec2 vUV;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vUV = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }
`,"../shaders/gen.frag.glsl":`#include "frame"
in float vT; in float vE; in float vA; layout(location = 0) out vec4 oC; uniform vec4 uL3; uniform vec3 uInk;
void main() { float e = 1. - vE * vE; float a = e * e * vA * uL3.y; if (a < .0005) discard; oC = vec4(uInk * a * uAmbT.w, 0.); }
`,"../shaders/gen.vert.glsl":`// 母线：先是一条折线图，竖起来，再绕轴转。没有顶点缓冲，全由编号算出来。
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
`,"../shaders/gen3d.frag.glsl":`in vec2 vUV; layout(location = 0) out vec4 oC; uniform float uZ;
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
`,"../shaders/glaze.frag.glsl":`#include "frame"
#include "noise"
#include "light"
#include "groove"
#include "glaze"
#include "firelight"
#ifdef SHARD
#include "gold"
flat in vec4 vS; uniform vec4 uPatch; // 补金进度 高亮
#endif
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu;
layout(location = 0) out vec4 oC;
uniform vec4 uGG;   // x 口沿高度 y 热 z 裂纹密度 w 光带位置
uniform vec4 uMark;
uniform float uFine; uniform vec4 uMk; uniform sampler2D uSign; // 底款：半径 显影
uniform vec4 uCut; uniform vec4 uFac; // 换器线；八棱：点亮的面 亮度 全亮 -
uniform vec4 uRing; // 敲击：高度 半径 强度 相位
void main() {
  if (uMir.x > .5 && vP.y < uMir.y + .002) discard;
  float cw = .05 * n3(vec3(vT.x * 2., .3, uCam.w * .1)).x + .025 * n3(vec3(vT.x * 6., .8, .2)).y, cdd = (vO.y + cw - uCut.x) * uCut.y; if (uCut.y != 0. && cdd < 0.) discard;
  vec3 V = normalize(uCam.xyz - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  vec3 Tu = normalize(vTu), Tv = normalize(cross(Tu, N));
  float u = vT.x, y = vO.y, side = vT.z; float depth = max(uGG.x - y, 0.);
  // ---- 釉面起伏与积釉
  vec3 q = vec3(cos(u * TAU) * .30, y * .28, sin(u * TAU) * .30);
  q *= uFine; vec4 n0 = n3(q + .2), n1 = n3(q * 3.1 + .4);
  float fw = max(length(vec2(dFdx(y), dFdy(y))) / uGeo.x * uGeo.y, 1e-4);
  vec2 fade = vec2(1. - smoothstep(.16, .55, fw), 1. - smoothstep(.9, 3., fw)) * uGD.x * step(side, .5);
  float h = 0.; vec2 g = vec2(0.);
  if (uGD.x > 0. && side < .5) {
    float ev = max(.0014, fw * .35 * uGeo.x / uGeo.y);
    h = grooveH(u, y, fade); g.y = (grooveH(u, y + ev, fade) - grooveH(u, y - ev, fade)) / (2. * ev);
  }
  vec2 wv = vec2(n1.x, n1.y) * .014 + vec2(n0.z, n0.x) * .012;
  vec3 Nc = normalize(N - Tu * wv.x - Tv * (wv.y + g.y * .055 * abs(Tv.y)));
  vec3 Nd = normalize(N - Tv * g.y * .30 * abs(Tv.y));
  float pool = n0.x * .10 + n1.z * .06 + (uGD.x > 0. ? (.0045 - h) * 42. : 0.) - smoothstep(.5, 1., abs(N.y)) * .06;
  float lipT = smoothstep(.0, .11, depth) * step(.02, 1.);      // 口沿釉薄
  float edge = side > .001 && side < .999 ? 1. : 0.;
  float d = uGA.w * max(.12, (1. + pool * 1.6)) * mix(.34, 1., lipT) * mix(1., .55, edge);
  if (uFac.w > 0.) { float s8 = TAU / uFac.w, fa = abs(mod(u * TAU + s8 * .5, s8) - s8 * .5) / (s8 * .5); d *= mix(1., .30, smoothstep(.80, 1., fa)) * mix(1.18, 1., smoothstep(0., .8, fa)); } // 出筋：棱上釉薄，透出一线白
  vec3 T = exp(-uGA.rgb * d * 2.);
  vec3 body = uGB.rgb * (1. + .04 * n1.x);
  vec3 alb = body * T + uGE.rgb * (1. - exp(-d * 1.6));
  // 紫口：釉薄处露出含铁的胎
  alb = mix(alb, vec3(.205, .128, .098), uGD.z * (1. - smoothstep(.0, .055, depth)) * (.72 + .28 * n1.y));
  // 斑
  if (uGF.w > 1.) { // 油滴
    vec2 gs = vec2(u * 34., y * 13.5); vec2 is = floor(gs); float o = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 cc = is + vec2(i, j); vec2 rr = h22(vec2(mod(cc.x, 34.), cc.y) + 3.); float rad = .10 + .34 * rr.y * rr.y; o = max(o, smoothstep(rad, rad * .55, length(cc + rr - gs))); } alb = mix(alb, uGF.rgb * (1. + .3 * n1.z), o * (uGF.w - 1.));
  } else if (uGF.w > 0.) { float m = smoothstep(.02, .42, n3(q * 2.2 + .7).x + .5 * n3(q * 5.1).y + .06); alb = mix(alb, uGF.rgb * (1. + .3 * n1.z), m * uGF.w); }
  if (uGD.y > 0.) { float sp = smoothstep(.76, .94, n3(q * 13.).w) ; alb = mix(alb, vec3(.09, .05, .03), sp * uGD.y); }
  // ---- 开片
  vec2 cu = vec2(u * 2., y / 2.3) * uGG.z + vec2(.0, .13), cd; vec4 ck = vec4(0.);
  if (uGC.z > 0.) {
    ck = crackle(cu, uGC.z, uGC.xy, cd);
    vec3 par = normalize(vec3(dot(V, Tu), dot(V, Tv), dot(V, N)));
    float under = texture(uCrack, cu - par.xy / max(par.z, .3) * .006).r; under = smoothstep(.10, .0, under) * smoothstep(texture(uCrack, cu).b, 1., uGC.z) * .16 * uGC.x;
    alb *= 1. - under;
    alb = mix(alb, vec3(.075, .055, .040), ck.x * uGC.w); alb = mix(alb, vec3(.46, .34, .18), ck.y * uGC.w * .55);
  }
  // ---- 铁足：圈足不挂釉
  float dk = uMk.y > 0. ? smoothstep(.047 + fwidth(vT.y), .047 - fwidth(vT.y), vT.y) : 0.;
  float bare = uGD.w * smoothstep(.052, .038, y) * step(side, .5) * (1. - dk);
  alb = mix(alb, vec3(.125, .088, .068) * (1. + .4 * n1.x), bare);
  float rough = mix(uGB.w, .82, bare), sk = mix(1., .12, bare);
  if (dk > 0.) { // 盏底：白釉上写青花
    vec2 su = vec2(vO.x, -vO.z) / uMk.x * .5 + .5; vec3 w = texture(uSign, su + vec2(n1.x, n1.y) * .002).rgb; float ink = w.r * (.86 + .3 * n1.z); alb = mix(alb, mix(vec3(.72, .735, .725) * exp(-vec3(5.4, 3.3, .95) * ink * uMk.y), vec3(.60, .055, .03), w.g * .9 * uMk.y), dk); rough = mix(rough, .09, dk); sk = mix(sk, 1., dk);
  }
  // ---- 遮蔽与光
  float in_ = smoothstep(0., 1., side);
  float ao = mix(1., exp(-depth * uGG.w) * .92 + .03, in_) * mix(.5, 1., smoothstep(-.02, .5, y));
  float inn = mix(1., smoothstep(0., 1., exp(-depth * uGG.w * .62)), in_);
#ifdef SHARD
  ao = mix(ao, .85, in_ * uPatch.z); inn = mix(inn, 1., uPatch.z); if (side > .5) alb = mix(alb, vec3(.44, .47, .44) * (1. + .12 * n1.x), .72 * uPatch.z);
#endif
  vec3 R = reflect(-V, Nc); float nv = sat(dot(Nc, V)), F = fres(nv, .046);
  float sh = shadowKey(vP, N, 0.);
  vec3 dif = vec3(0.), spc = vec3(0.), haze = vec3(0.), crk = vec3(0.);
  vec3 Nk = normalize(Nc + (Tu * cd.x + Tv * cd.y) * .55), Rk = reflect(-V, Nk);
  for (int i = 0; i < 4; i++) {
    if (uLI[i].w <= 0.) continue; float s = i == 0 ? sh : 1.;
    vec3 L = uLI[i].rgb;
    // 分通道环绕：明暗交界处透出一点釉里的颜色
    float d0 = rectDiffuse(vP, Nd, i, .02), d1 = rectDiffuse(vP, N, i, .42);
    dif += L * mix(vec3(d0), vec3(d1), uGE.w * vec3(.55, .85, .80)) * mix(s, 1., uGE.w * .22) * inn;
    spc += rectSpec(vP, R, rough, i) * mix(.45, 1., s) * inn;
    haze += rectSpec(vP, R, .52, i) * mix(.4, 1., s) * inn;
    if (uGC.z > 0.) crk += rectSpec(vP, Rk, .42, i);
  }
  dif += sunLit(vP, Nd, sh, uGE.w * .35) * inn;
  vec3 c = alb * (dif + ambient(Nd) * ao);
  spc += sunSpec(vP, R, max(rough, .10), sh);
  c += (spc * F + haze * F * .28 + envSpec(R, rough) * F * ao) * sk * 1.25;
  c += crk * (ck.x + ck.y * .7) * .045 * (1. - bare);
  if (uMir.z > 0. || uGG.y > 0.) {
    // 炽热：烧透时通体匀亮；一降温就分出先后，口沿和底足先暗，边缘先暗，肚子和瓶膛里还红着
    float hn = n3(vO * .42 + vec3(0., -uCam.w * .06, 0.)).x, top = smoothstep(3.7, 1.2, y), cool = 1. - uMir.w, core = smoothstep(-.15, .8, y) * smoothstep(3.75, 2.1, y);
    float tp = uMir.w + cool * smoothstep(0., .28, uMir.w) * (.34 * core - .30 * (1. - core) - .42 * pow(1. - nv, 1.4) + .15 * hn + .30 * in_);
    vec3 glow = hotC(tp) * (.50 + .30 * top + .34 * hn + .62 * pow(1. - nv, 2.2) * uMir.w * uMir.w) * mix(1., .55, in_);
    c = mix(c, alb * fireLit(vP, Nd) * ao, sat(uGG.y * 1.3)) + glow;
    c += fireRefl(vP, R, .15) * (F * 1.4 + .015) * (1. - in_) * (1. - bare);
  }
  if (uMark.z > 0.) { float d0 = abs(y - uMark.x), lw = max(uMark.y, fwidth(y) * .9); c += vec3(1., .50, .18) * uMark.z * smoothstep(lw, lw * .3, d0) * (1. - in_) * 1.6; }
  if (uRing.z > 0.) { float r = abs(abs(y - uRing.x) - uRing.y); c += alb * vec3(.8, 1., .95) * uRing.z * exp(-r * r * 260.) * .8; }
  if (uFac.y + uFac.z > 0.) {
    float s8 = TAU / 8., th = u * TAU, fi = mod(floor((th + s8 * .5) / s8), 8.), fa = abs(mod(th + s8 * .5, s8) - s8 * .5) / (s8 * .5);
    float e = smoothstep(.93, .99, fa), in8 = 1. - in_; float on = fi == uFac.x ? uFac.y : 0.;
    c += alb * vec3(1.25, 1.45, .75) * on * in8 * (1.3 * (1. - e)) + vec3(.95, 1., .62) * e * in8 * (uFac.z * .10 + on * .5);
  }
  if (uCut.y != 0.) c += vec3(1., .44, .11) * exp(-cdd * 24.) * uCut.z * 3.;
#ifdef SHARD
  if (vS.w > .5 && vS.w < 1.5) { // 缺的三片，整片用金补上：从边缘往里漫
    vec3 cn = vec3(0.); float k = n3(vO * 1.3).x * .5 + .5; if (k > uPatch.x * 1.25) discard; c = goldLit(vP, N, V, 1.6) + vec3(3., 1.1, .2) * smoothstep(.10, .0, uPatch.x * 1.25 - k) * step(uPatch.x, .98);
  } else if (vS.x > 1.5 && vS.x < 2.5) { // 断口：灰白的胎
    vec3 dn = normalize(N + vec3(n1.x, n3(vO * 14.).y, n1.z) * .5); vec3 dl = vec3(0.); for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; dl += uLI[i].rgb * rectDiffuse(vP, dn, i, .1) * (i == 0 ? sh : 1.); }
    c = vec3(.47, .435, .385) * (1. + .25 * n3(vO * 9.).x) * (dl + ambient(dn));
  }
  if (vS.z > -.5 && vS.w > 1.5) c += alb * uPatch.y * .55 + vec3(1., .5, .2) * uPatch.y * (pow(1. - nv, 2.5) * 1.5 + .05);
#endif
  oC = vec4(c * uAmbT.w, 1.);
}
`,"../shaders/glaze.glsl":`// 釉：胎上盖一层有厚度的玻璃。颜色来自光在釉里走一个来回被吸掉多少。
uniform sampler2D uCrack;
uniform vec4 uGA;  // 吸收 rgb, 厚度
uniform vec4 uGB;  // 胎色 rgb, 粗糙
uniform vec4 uGC;  // 粗片 细片 开片进度 裂线深浅
uniform vec4 uGD;  // 胎上刻痕 铁斑 紫口 铁足
uniform vec4 uGE;  // 釉内散射 rgb, 透光
uniform vec4 uGF;  // 斑色 rgb, 量
struct Glz { vec3 alb; vec3 Nd; vec3 Nc; float rough; float f0; vec3 crackT; float crackM; float bare; };
vec4 crackle(vec2 uv, float grow, vec2 amt, out vec2 dir) {
  vec4 c = texture(uCrack, uv);
  vec2 d = c.rg * c.rg / vec2(14., 34.);
  float fw = max(length(dFdx(uv)), length(dFdy(uv)));
  vec2 lw = vec2(.0011, .00065) + fw * vec2(.65, .5);
  vec2 open = smoothstep(c.ba, c.ba + .06, vec2(grow * 1.08, grow * 1.35 - .32));
  vec2 k = smoothstep(lw, lw * .15, d) * open * amt * min(vec2(1.), vec2(.0011, .00065) * 1.9 / lw + .25);
  float e = 1. / 1024.; float dx = texture(uCrack, uv + vec2(e, 0.)).r - texture(uCrack, uv - vec2(e, 0.)).r, dy = texture(uCrack, uv + vec2(0., e)).r - texture(uCrack, uv - vec2(0., e)).r;
  dir = vec2(dx, dy) / max(length(vec2(dx, dy)), 1e-4);
  return vec4(k, d);
}
`,"../shaders/gold.glsl":`// 金：漆上撒的粉，抛过光，但不是镜子
vec3 goldLit(vec3 P, vec3 N, vec3 V, float fine) {
  vec3 q = P * 9.; vec3 Nn = normalize(N + (vec3(n3(q).x, n3(q + .3).y, n3(q + .6).z) * .10 + vec3(n3(q * 4.).y, n3(q * 4. + .5).z, n3(q * 4. + .2).x) * .10) * fine);
  vec3 R = reflect(-V, Nn); float nv = sat(dot(Nn, V)); vec3 f0 = vec3(1., .62, .205), F = f0 + (1. - f0) * pow(1. - nv, 5.);
  vec3 s = vec3(0.), d = vec3(0.);
  for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; s += rectSpec(P, R, .30, i) * .55 + rectSpec(P, R, .62, i) * .55; d += uLI[i].rgb * rectDiffuse(P, Nn, i, .25); }
  return F * (s * .62 + ambient(R) * 1.5) + vec3(.50, .245, .055) * (d + ambient(Nn)) * .62;
}
`,"../shaders/groove.glsl":`// 瓶身是一条连续的螺旋：转一圈是一周，每一天都有自己的角度和高度。
uniform sampler2D uDay;     // 每天的提交数，2048×1，带 mip
uniform vec4 uGeo;          // x 总高 y 总天数/7 z 细纹幅度 w 粗纹幅度
float dayCount(float d, float lod) { return textureLod(uDay, vec2((d + .5) / 2048., .5), lod).r; }
// 返回高度场；u 角度 0..1，y 高度
float grooveH(float u, float y, vec2 fade) {
  float w = y / uGeo.x * uGeo.y;
  float s = w - u, n = floor(s), f = s - n;
  float d = (n + u) * 7.;
  float a = 0.;
  if (d > 0. && d < 2047.) {
    float c = dayCount(d, 0.);
    float b = sin(PI * f);
    a += fade.x * uGeo.z * b * (.16 + .84 * sqrt(c / 7.));
  }
  // 粗纹：手往上提的节奏，五周一道，深浅跟着那段时间走
  float s5 = w / 5. - u, n5 = floor(s5), f5 = s5 - n5;
  float c5 = dayCount(clamp((n5 + u) * 35., 0., 2046.), 5.);
  float b5 = .5 - .5 * cos(TAU * f5);
  a += fade.y * uGeo.w * b5 * (.18 + .82 * sqrt(c5 / 3.2));
  return a;
}
`,"../shaders/kiln.frag.glsl":`#include "frame"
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
`,"../shaders/lathe.vert.glsl":`#include "frame"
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
`,"../shaders/light.glsl":`uniform sampler2DShadow uShadow;
uniform sampler2D uShadowRaw;

// ---- 矩形面光的漫反射：对四条边做解析积分，不是近似点光
vec3 edgeI(vec3 a, vec3 b) {
  float x = dot(a, b), y = abs(x);
  float v = (.8543985 + (.4965155 + .0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y);
  float ts = x > 0. ? v : .5 * inversesqrt(max(1. - x * x, 1e-7)) - v;
  return cross(a, b) * ts;
}
float rectDiffuse(vec3 P, vec3 N, int i, float wrap) {
  vec3 C = uLC[i].xyz - P, U = uLU[i].xyz, V = uLV[i].xyz;
  vec3 a = normalize(C - U - V), b = normalize(C + U - V), c = normalize(C + U + V), d = normalize(C - U + V);
  vec3 F = edgeI(a, b) + edgeI(b, c) + edgeI(c, d) + edgeI(d, a);
  if (dot(F, C) < 0.) F = -F;
  float l = length(F), z = dot(F, N);
  z = (z + wrap * l) / (1. + wrap);
  return max((l * l + z) / (l + 1.), 0.);
}
// ---- 软箱的镜面像：反射线与灯面求交，按粗糙度把边缘化开
float sbox(vec2 q, vec2 b) { vec2 m = smoothstep(1. + b, 1. - b, abs(q)); return m.x * m.y; }
vec3 rectSpec(vec3 P, vec3 R, float rough, int i) {
  vec3 C = uLC[i].xyz - P, U = uLU[i].xyz, V = uLV[i].xyz;
  vec3 n = cross(U, V); float nl = length(n); n /= nl;
  float dn = dot(R, n), t = dot(C, n) / (abs(dn) < 1e-4 ? 1e-4 : dn);
  if (t <= 0.) return vec3(0);
  vec3 X = R * t - C;
  float lu = length(U), lv = length(V);
  vec2 q = vec2(dot(X, U) / (lu * lu), dot(X, V) / (lv * lv));
  float bw = rough * rough * t * 2.2 + .012 * t;
  vec2 b = min(bw / vec2(lu, lv), vec2(6.));
  float e = sbox(q, b);
  float grad = mix(1., .35 + .65 * exp(-dot(q, q) * 1.1) * 1.5, uLV[i].w);
  // 窗棂：倒影里能看出这是一扇窗
  float lat = uLU[i].w;
  if (lat > 0.) {
    vec2 w = vec2(.055) + b * .6;
    float gx = abs(q.x), gy = abs(abs(q.y) - .34);
    float bar = max(smoothstep(w.x, w.x * .35, gx) / (1. + b.x * 7.), smoothstep(w.y * .7, w.y * .2, gy) / (1. + b.y * 7.));
    grad *= 1. - lat * bar;
  }
  return uLI[i].rgb * e * grad;
}
float shadowKey(vec3 P, vec3 N, float px) {
  vec4 h = uSVP * vec4(P + N * .026, 1.);
  vec3 s = h.xyz / h.w * .5 + .5;
  if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1. || s.z > 1.) return 1.;
  float a0 = ign(gl_FragCoord.xy + px) * TAU;
  float blk = 0., cnt = 0.; float R = uAmbB.w;
  for (int i = 0; i < 7; i++) {
    float a = a0 + float(i) * 2.39996, r = sqrt((float(i) + .5) / 7.) * R;
    float d = texture(uShadowRaw, s.xy + vec2(cos(a), sin(a)) * r).r;
    if (d < s.z - .0004) { blk += d; cnt += 1.; }
  }
  if (cnt < .5) { // 贴地的薄影常常搜不到遮挡：用小核再确认四下，免得和邻居一明一暗出麻点
    float v4 = 0.; for (int i = 0; i < 4; i++) { float a = a0 + float(i) * 1.5708, r = R * .055; v4 += texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a)) * r, s.z - .0006 - r * .012)); }
    return v4 * .25;
  }
  float pen = clamp((s.z - blk / cnt) * 9., .06, 1.) * R;
  float v = 0.;
  for (int i = 0; i < 12; i++) {
    float a = a0 * 1.7 + float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.) * pen;
    v += texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a)) * r, s.z - .0005 - r * .012));
  }
  return v / 12.;
}
float fres(float c, float f0) { float x = 1. - sat(c); float x2 = x * x; return f0 + (1. - f0) * x2 * x2 * x; }
vec3 ambient(vec3 N) { return mix(uAmbB.rgb, uAmbT.rgb, N.y * .5 + .5); }
vec3 envSpec(vec3 R, float rough) { vec3 a = mix(uAmbB.rgb, uAmbT.rgb, smoothstep(-.4 - rough, .6 + rough, R.y)); return a; }

uniform sampler2D uLeaf;
// 早上的太阳：穿过一扇木格窗和窗外的竹子
float sunGobo(vec3 P, float wall) {
  vec3 L = uSunD.xyz, X = normalize(cross(vec3(0., 1., 0.), L)), Z = cross(L, X); vec2 q = vec2(dot(P, X), dot(P, Z)) + vec2(uSunD.w, 0.);
  vec2 g = q * vec2(.36, .30) + vec2(.18, .34), f = abs(fract(g) - .5); vec2 w = vec2(.036, .030); vec2 s = vec2(.022);
  float pane = smoothstep(.5 - w.x + s.x, .5 - w.x - s.x, f.x) * smoothstep(.5 - w.y + s.y, .5 - w.y - s.y, f.y);
  float out_ = 1.;
  float t = uCam.w; vec2 sw = vec2(sin(t * .55 + q.y * .6) + .4 * sin(t * 1.37 + q.x), sin(t * .43) * .4) * .035;
  float l1 = textureLod(uLeaf, q * .155 + sw * .5 + vec2(.1, .2), 2.2).r, l2 = textureLod(uLeaf, q * .23 - sw * .8 + vec2(.63, .4), 1.2).r;
  return pane * out_ * (1. - .88 * l1) * (1. - .80 * l2);
}
float goboK = -1.; float goboOf(vec3 P) { if (goboK < 0.) goboK = sunGobo(P, 0.); return goboK; } // 同一个像素的漫射和高光共用一份窗影
vec3 sunWall(vec3 P) { return uSunC.rgb * uSunC.w * max(uSunD.z, 0.) * sunGobo(P, 1.); }
vec3 sunLit(vec3 P, vec3 N, float sh, float wrap) {
  if (uSunC.w <= 0.) return vec3(0.);
  float nl = (dot(N, uSunD.xyz) + wrap) / (1. + wrap); if (nl <= 0. || sh <= 0.) return vec3(0.); return uSunC.rgb * uSunC.w * nl * sh * goboOf(P);
}
vec3 sunSpec(vec3 P, vec3 R, float rough, float sh) {
  if (uSunC.w <= 0.) return vec3(0.);
  float d = max(dot(R, uSunD.xyz), 0.), a = max(rough * rough, .0025); float p = 2. / (a * a) - 2., k = pow(d, p) * (p + 2.) * .125 * min(1., .02 / a + .15) * sh; if (k < .0005) return vec3(0.); return uSunC.rgb * uSunC.w * k * goboOf(P);
}
`,"../shaders/noise.glsl":`uniform sampler3D uN3;  // 可平铺三维噪声 rgba
uniform sampler2D uN2;  // 可平铺二维噪声 rgba
vec4 n3(vec3 p) { return textureLod(uN3, p, 0.) * 2. - 1.; }
float fbm3(vec3 p) { return n3(p).x * .55 + n3(p * 2.13 + .37).y * .28 + n3(p * 4.41 + .71).z * .17; }
`,"../shaders/seam.frag.glsl":`#include "frame"
#include "noise"
#include "light"
#include "gold"
in vec3 vP; in vec3 vN; in vec3 vU; layout(location = 0) out vec4 oC;
uniform vec4 uFlow, uGlow; uniform float uDark;
void main() {
  if (uMir.x > .5 && vP.y < uMir.y + .002) discard;
  int g = int(vU.y + .5); float f = uFlow[g] * 1.06, d = f - vU.x; if (d < 0.) discard;
  vec3 V = normalize(uCam.xyz - vP), N = normalize(vN); vec3 c;
  if (uDark > .5) { float e = abs(vU.z - .5) * 2.; if (e > .16 + .20 * smoothstep(-.3, .5, n3(vP * 3.).x)) discard; c = vec3(.030, .024, .020); }
  else { c = goldLit(vP, N, V, 1.); float hot = exp(-d * 26.) * step(uFlow[g], .985); c += vec3(3.4, 1.35, .28) * hot; c += vec3(1., .46, .10) * uGlow[g] * (.55 + .45 * sin(vU.x * 26. - uCam.w * 3.)); }
  oC = vec4(c * uAmbT.w, 1.);
}
`,"../shaders/seam.vert.glsl":`#include "frame"
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aU;
uniform mat4 uModel; uniform vec4 uFlow; uniform float uThin; out vec3 vP; out vec3 vN; out vec3 vU;
void main() { vec4 w = uModel * vec4(aP + aN * uThin, 1.); vP = w.xyz; vN = mat3(uModel) * aN; vU = aU; gl_Position = uVP * w;
  vec4 q = uVP * vec4(w.xyz + normalize(uCam.xyz - w.xyz) * .025, 1.); gl_Position.z = q.z / q.w * gl_Position.w; } // 朝机位让出两毫米半：写死在 NDC 里的话，机位一远就会透过前面的盏
`,"../shaders/shard.vert.glsl":`#include "frame"
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aU; layout(location = 3) in float aId;
uniform sampler2D uPose; uniform mat4 uModel; uniform vec4 uSh; // x: 0 全部 1 只画补金的三片 2 只画过期的三片
out vec3 vP; out vec3 vN; out vec4 vT; out vec3 vO; out vec3 vTu; flat out vec4 vS;
vec3 qr(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  int k = int(aId + .5); vec4 t = texelFetch(uPose, ivec2(k, 0), 0), q = texelFetch(uPose, ivec2(k, 1), 0), c = texelFetch(uPose, ivec2(k, 2), 0);
  bool ex = c.w > -.5; vec3 p = aP, n = aN;
  if (uSh.x < .5 || uSh.x > 1.5) { p = qr(q, aP - c.xyz) + c.xyz + t.xyz; n = qr(q, aN); }
  if ((uSh.x > .5 && !ex) || (uSh.x < .5 && ex && uSh.y > .5)) p = vec3(0., -99., 0.);
  vec4 w = uModel * vec4(p, 1.); vP = w.xyz; vN = mat3(uModel) * n; vO = aP;
  vec3 tu = normalize(vec3(-aP.z, 0., aP.x) + vec3(1e-5, 0., 0.)); if (uSh.x < .5 || uSh.x > 1.5) tu = qr(q, tu); vTu = mat3(uModel) * tu;
  vT = vec4(aU.x, 0., aU.y > 2.5 ? 0. : aU.y > 1.5 ? 0. : aU.y, 0.); vS = vec4(aU.y, t.w, c.w, uSh.x);
  gl_Position = uVP * w;
}
`,"../shaders/spark.frag.glsl":`in vec2 vQ; in vec4 vC; layout(location = 0) out vec4 oC;
void main() { float d = dot(vQ, vQ); float a = exp(-d * 3.4) - .034; if (a <= 0.) discard; oC = vec4(vC.rgb * a, 0.); }
`,"../shaders/spark.vert.glsl":`// 无状态粒子：位置只由编号和时间决定，往回滚也对得上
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
`,"../shaders/steam.frag.glsl":`#include "frame"
#include "noise"
in vec2 vQ; in float vI; layout(location = 0) out vec4 oC;
void main() {
  float t = uCam.w, y = vQ.y; vec2 p = vec2(vQ.x - .5, y); float w0 = n3(vec3(p.x * .4, y * .35 - t * .10, vI * 3.1)).x; p.x += w0 * .42 * y + n3(vec3(p.x, y * .9 - t * .22, .4)).y * .12 * y;
  float wd = .055 + .16 * y; float b = exp(-p.x * p.x / (wd * wd)); float f = smoothstep(-.25, .75, n3(vec3(p.x * 1.6, y * .75 - t * .24, .2 + vI)).x + .5 * n3(vec3(p.x * 3.6, y * 1.7 - t * .42, .6)).y + .1);
  float a = b * f * smoothstep(0., .10, y) * smoothstep(1., .35, y) * vI; oC = vec4((uSunC.rgb * uSunC.w * .030 + uLI[0].rgb * .012 + .02) * a * uAmbT.w, 0.);
}
`,"../shaders/steam.vert.glsl":`#include "frame"
layout(location = 0) in vec2 aQ; uniform vec4 uSt4; out vec2 vQ; out float vI; // 位置 xyz, 强度
void main() { vec3 fw = normalize(uCam.xyz - uSt4.xyz), rt = normalize(cross(vec3(0., 1., 0.), fw)); vQ = aQ * .5 + .5; vec3 p = uSt4.xyz + rt * aQ.x * .42 + vec3(0., 1., 0.) * (vQ.y * 1.35); vI = uSt4.w; gl_Position = uVP * vec4(p, 1.); }
`,"../shaders/tea.frag.glsl":`#include "frame"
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
`,"../shaders/up.frag.glsl":`in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uT; uniform vec4 uP;
vec3 t(float x, float y) { return textureLod(uT, vUV + vec2(x, y) * uP.xy, 0.).rgb; }
void main() {
  vec3 o = t(0., 0.) * 4. + (t(-1., 0.) + t(1., 0.) + t(0., -1.) + t(0., 1.)) * 2. + t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.);
  oC = vec4(o / 16., uP.z);
}
`,"../shaders/upvol.frag.glsl":`in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT; uniform vec4 uP;
vec4 t(float x, float y) { return textureLod(uT, vUV + vec2(x, y) * uP.xy, 0.); }
void main() { oC = (t(0., 0.) * 4. + (t(-1.2, 0.) + t(1.2, 0.) + t(0., -1.2) + t(0., 1.2)) * 2. + t(-1.2, -1.2) + t(1.2, -1.2) + t(-1.2, 1.2) + t(1.2, 1.2)) / 16.; }
`,"../shaders/ware.frag.glsl":`// 出窑六件里的五件（第六件八棱瓶用通用釉）。KIND: 1 曜变天目 2 青花诗文 3 孔雀蓝走马杯 4 粉彩天球瓶 5 玲珑碗
#include "frame"
#include "noise"
#include "light"
in vec3 vP; in vec3 vN; in vec4 vT; in vec3 vO; in vec3 vTu;
layout(location = 0) out vec4 oC;
uniform vec4 uCut;    // 换器时的一道线：高度 方向 亮度 -
uniform vec4 uGG;     // 口沿高 - - 显影
uniform vec4 uA, uB2; // 各件自己的参数
uniform sampler2D uArt;
uniform vec4 uSt[17]; // 天目：角度 半径 亮度 大小
vec3 V, N, Tu, Tv; float U, Y, side, nv;
struct M { vec3 alb; vec3 Nd; vec3 Nc; float rough; float f0; float sk; vec3 em; float ao; float wrap; vec3 tint; };
vec3 lit(M m) {
  vec3 R = reflect(-V, m.Nc); float F = fres(sat(dot(m.Nc, V)), m.f0); float sh = shadowKey(vP, N, 0.);
  vec3 d = vec3(0.), s = vec3(0.), z = vec3(0.);
  for (int i = 0; i < 4; i++) {
    if (uLI[i].w <= 0.) continue; float k = i == 0 ? sh : 1.;
    d += uLI[i].rgb * mix(rectDiffuse(vP, m.Nd, i, .02), rectDiffuse(vP, N, i, .45), m.wrap) * mix(k, 1., m.wrap * .3);
    s += rectSpec(vP, R, m.rough, i) * mix(.45, 1., k); z += rectSpec(vP, R, .5, i) * mix(.4, 1., k);
  }
  return m.alb * (d + ambient(m.Nd) * m.ao) + ((s + z * .25) * F * m.ao + envSpec(R, m.rough) * F * m.ao) * m.sk * m.tint + m.em;
}
float h1(float x) { return h11(x + 3.7); }
#if KIND == 1
// 薄膜干涉：膜厚随离斑心的距离变，视角一动颜色就跑
vec3 film(float t) { return .5 + .5 * cos(TAU * (t * vec3(1., 1.23, 1.52) + vec3(.02, .08, .20))); }
#endif
#if KIND == 3
float khatam(vec2 p, float w) { // 八角星与十字
  vec2 q = abs(fract(p) - .5); float a = max(q.x, q.y), b = (q.x + q.y) * .70711; float st = min(a, b) - .272;
  float l1 = smoothstep(w, w * .2, abs(st)); float ci = smoothstep(w, w * .2, abs(length(q) - .13));
  vec2 e = min(q, .5 - q); float ln = smoothstep(w * .8, w * .1, min(q.x, q.y)) * step(.272, min(a, b)); return max(max(l1, ci * .8), ln);
}
#endif
void main() {
  if (uMir.x > .5 && vP.y < uMir.y + .002) discard;
  float cw = .05 * n3(vec3(vT.x * 2., .3, uCam.w * .1)).x + .025 * n3(vec3(vT.x * 6., .8, .2)).y;
  float cd = (vO.y + cw - uCut.x) * uCut.y; if (uCut.y != 0. && cd < 0.) discard;
  V = normalize(uCam.xyz - vP); N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  Tu = normalize(vTu); Tv = normalize(cross(Tu, N)); U = vT.x; Y = vO.y; side = vT.z; nv = sat(dot(N, V));
  float depth = max(uGG.x - Y, 0.), in_ = smoothstep(0., 1., side); vec3 q = vec3(cos(U * TAU), Y, sin(U * TAU));
  vec4 n0 = n3(q * .28 + .1), n1 = n3(q * .9 + .3), n2 = n3(q * 2.7 + .6);
  vec2 wv = n1.xy * .013 + n0.zx * .010;
  M m; m.Nc = normalize(N - Tu * wv.x - Tv * wv.y); m.Nd = N; m.rough = .10; m.f0 = .046; m.sk = 1.25; m.em = vec3(0.); m.wrap = .3; m.tint = vec3(1.);
  m.ao = mix(.45, 1., smoothstep(-.02, .45, Y)); m.alb = vec3(.6);
  float bare = smoothstep(.05, .036, Y) * step(side, .5);
#if KIND == 1
  // ---- 曜变天目：黑釉盏里十七颗星。uA: 扫描角 圈亮 找到的星 找到脉冲
  float r = length(vO.xz) / uB2.x, a = atan(vO.z, vO.x);
  float fur = n3(vec3(U * 26., Y * .5, .2)).x * .6 + n3(vec3(U * 61., Y * .9, .6)).y * .4;
  vec3 rust = vec3(.21, .072, .022);
  m.alb = mix(vec3(.0065, .0058, .0075), rust, sat((.16 - depth) * 5.4 + fur * .8) * .62 * smoothstep(.55, .0, depth));
  float tear = smoothstep(.10, .24, Y - .10 * n3(vec3(U * 4., .2, .9)).x); if (side < .5) { m.alb = mix(vec3(.115, .078, .055) * (1. + .5 * n2.x), m.alb, tear); m.sk *= mix(.1, 1., tear); m.rough = mix(.8, m.rough, tear); }
  m.rough = mix(m.rough, .085, in_); m.sk = 1.35 * mix(1., m.sk / 1.25, 1. - in_);
  if (side > .5) {
    float da = mod(a - uA.x, TAU), sw = exp(-da * 1.15) * smoothstep(0., .02, da), lead = exp(-min(da, TAU - da) * 60.);
    vec3 L = normalize(uLC[0].xyz - vP), H = normalize(L + V); float gl = pow(sat(dot(N, H)), 7.);
    vec3 irr = vec3(0.); float core = 0.;
    // 小斑：密密的一层底光
    vec2 g = vO.xz * 7.5; vec2 ig = floor(g); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = ig + vec2(i, j); vec2 rr = h22(c + 4.); vec2 o = (c + rr) - g; float s = .07 + .24 * pow(h21(c + 9.), 2.); float d = length(o) / s; float dens = smoothstep(.06, .60, n3(vec3(c * .021, .4)).x + .42); vec3 fk = film(d * .4 + nv * .8 + rr.x); irr += mix(vec3(fk.b), fk, .3) * vec3(.20, .55, 1.35) * (exp(-d * d * .8) * .16 + exp(-d * d * 7.) * .22) * dens; }
    for (int i = 0; i < 17; i++) {
      vec2 c = vec2(cos(uSt[i].x), sin(uSt[i].x)) * uSt[i].y * uB2.x; vec2 o = vO.xz - c; float wob = 1. + .22 * n3(vec3(o * 1.6, float(i) * .13)).x; float d = length(o) / uSt[i].w * wob;
      if (d > 4.5) continue;
      float dm = mod(uSt[i].x - uA.x, TAU), hit = exp(-mod(uA.x - uSt[i].x, TAU) * .85);
      float br = uSt[i].z * (.34 + 1.75 * hit);
      vec3 fl = film(d * .27 + nv * .75 + float(i) * .11); vec3 ha = mix(vec3(fl.b), fl, .38) * mix(vec3(.14, .62, 1.60), vec3(.36, .16, 1.25), smoothstep(1., 2.7, d));
      float spk = .55 + .9 * smoothstep(-.2, .5, n3(vec3(vO.xz * 6.5, float(i) * .31)).x);
      irr += ha * (exp(-pow(abs(d - 1.05), 1.5) * 1.15) * 1.15 + exp(-d * .78) * .30 * spk) * br;
      core += (exp(-d * d * 4.4) * .95 + exp(-pow(d - .62, 2.) * 40.) * .10) * br * (.7 + .3 * spk);
      if (float(i) == uA.z) { float pr = abs(d - uA.w * 6.); irr += vec3(1., .62, .22) * exp(-pr * pr * 7.) * (1. - uA.w) * 5.; }
    }
    m.em += irr * (.20 + 1.35 * gl + sw * .50) * uA.y + vec3(.95, .97, 1.) * core * (.25 + gl) * uA.y;
    float ring = 0.; for (float k = 1.; k < 4.; k++) ring += smoothstep(.006 + fwidth(r), .0, abs(r - k * .29)); m.em += vec3(.12, .42, .95) * ring * (.035 + .20 * sw) * uA.y;
    m.em += vec3(.16, .50, 1.2) * (sw * .055 + lead * .75) * smoothstep(1., .9, r) * uA.y;
    m.ao *= .6 + .4 * exp(-depth * 1.2);
  }
#elif KIND == 2
  // ---- 青花诗文方瓶：四面，正面是五列棋盘
  float s4 = TAU / 4., th = U * TAU, fa = mod(th + s4 * .5, s4) - s4 * .5; float face = mod(floor((th + s4 * .5) / s4), 4.);
  float xf = tan(fa) ; vec2 art = vec2((face + .5 - xf * .5) * .25, sat((Y - uA.x) / uA.y));
  vec2 bl = vec2(n2.x, n2.y) * .0009; vec3 t = vec3(0.); if (side < .5 && Y > uA.x - .02) t = texture(uArt, art + bl).rgb * .6 + texture(uArt, art + bl * -2.5, 1.5).rgb * .4;
  t *= smoothstep(1., .975, (Y - uA.x) / uA.y); float co = t.r; co *= 1. + .34 * n1.z + .30 * smoothstep(.62, .95, n3(q * 5.).w);
  // 肩、足两道青花边饰
  float bd = 0.; { float w = .008 + fwidth(Y); bd += smoothstep(w, w * .3, abs(Y - uB2.x)) + smoothstep(w, w * .3, abs(Y - uB2.x - .045)) * .7 + smoothstep(w, w * .3, abs(Y - uB2.y)) + smoothstep(w, w * .3, abs(Y - uB2.y + .04)) * .7 + smoothstep(w, w * .3, depth - .05) * 1.; }
  co = max(co, bd * .8 * (1. - in_));
  vec3 body = vec3(.745, .755, .745); m.alb = body * exp(-vec3(5.0, 2.95, .82) * co) ; m.alb = mix(m.alb, vec3(.62, .060, .035), t.g * .92); m.wrap = .42; m.rough = .085;
#elif KIND == 3
  // ---- 孔雀蓝走马杯：五只羊，转起来就跳。uA: 带下沿 带高 金 - 
  float d = .62 * (1. + .22 * n0.x + .12 * n1.y) * mix(.35, 1., smoothstep(0., .07, depth)); vec3 T = exp(-vec3(3.4, .62, .42) * d * 1.7);
  m.alb = vec3(.80, .78, .72) * T + vec3(0., .012, .016); float gold = 0., ink = 0.;
  if (side < .5) {
    float v = (Y - uA.x) / uA.y; float asp = uB2.x;
    if (v > 0. && v < 1.) { vec4 tx = texture(uArt, vec2(1. - U, v)); ink = tx.r; gold = max(gold, tx.g); }
    float w = .035; float vb = (Y - (uA.x + uA.y + .035)) / (asp * uA.y); 
    float cells = 40.; vec2 kp = vec2(U * cells, (Y - uB2.y) * cells / (TAU * uB2.z)); float fw = fwidth(kp.y); float kb = khatam(kp, w + fw * .7);
    float up = smoothstep(uB2.w, uB2.w + .004, Y) * smoothstep(uGG.x - .035, uGG.x - .04, Y); float lo = smoothstep(uA.x - .03, uA.x - .034, Y) * smoothstep(uB2.y, uB2.y + .004, Y);
    gold = max(gold, kb * max(up, lo));
    float lw = .0045 + fwidth(Y); for (int k = 0; k < 2; k++) { float yy = k == 0 ? uA.x - .018 : uA.x + uA.y + .018; gold = max(gold, smoothstep(lw, lw * .3, abs(Y - yy))); }
    gold = max(gold, smoothstep(.03, .025, depth));
    m.alb = mix(m.alb, vec3(.030, .020, .016), ink * .94);
  } else { m.alb = mix(m.alb, vec3(.72, .70, .64) * exp(-vec3(1.6, .3, .2) * .4), .6); m.ao *= .35 + .65 * exp(-depth * 2.); gold = smoothstep(.03, .025, depth); }
  m.rough = mix(.09, .30, gold); m.alb = mix(m.alb, vec3(.42, .235, .062), gold); m.f0 = mix(.046, .72, gold); m.tint = mix(vec3(1.), vec3(1., .70, .30), gold); m.wrap = .3 * (1. - gold); m.sk = mix(1.25, 1.15, gold);
#elif KIND == 4
  // ---- 粉彩天球瓶：一层天、一层山、一层花。uA: 第几层 拆开 时间 亮
  float X = fract(U - .25 + .5) - .5; float v = Y; vec2 p = vec2(-X * TAU * uB2.x, v); float lay = uA.x, tm = uA.z; float mask = 1.; vec3 c = vec3(.78); float px = fwidth(p.y) * 1.2;
  if (lay < .5) {
    float gy = sat((v - .75) / 2.3); c = mix(vec3(.66, .83, .90), vec3(.050, .235, .640), pow(gy, .80));
    // 三朵大云：先堆出团块，再按受光面着色
    float w1 = n3(vec3(p * .33, .15)).x, w2 = n3(vec3(p * .9 + 2., .4)).y, w3 = n3(vec3(p * 2.4 + 5., .7)).z;
    float fld = -1., top = 0.;
    for (int k = 0; k < 9; k++) { float fk = float(k), g = floor(fk / 3.); vec2 ctr = vec2(-2.0 + g * 2.05 + tm * .012, 1.42 + .42 * sin(g * 2.4 + .6)); ctr.x = mod(ctr.x + 3.77, 7.54) - 3.77; vec2 o = p - ctr - vec2((mod(fk, 3.) - 1.) * .40, h1(fk + 3.) * .24 - .06 + (mod(fk, 3.) == 1. ? .16 : 0.)); float R = .30 + .16 * h1(fk); float dd = 1. - length(o * vec2(.86, 1.12)) / R; if (dd > fld) { fld = dd; top = o.y / R; } }
    float n = w1 * .55 + w2 * .48 + w3 * .30; float cm = smoothstep(-.10, .06, fld + n * .52); float flat_ = smoothstep(-.9, -.35, top + n * .3); cm *= flat_;
    float lt = sat(.50 + top * .40 + n * .75); vec3 cc = mix(vec3(.42, .56, .76), vec3(.90, .915, .92), smoothstep(.12, .72, lt)); c = mix(c, cc, cm);
    float ci = smoothstep(.12, .62, n3(vec3(p.x * .16 + .3, p.y * .95, .3)).x + n3(vec3(p.x * .5, p.y * 2.6, .6)).y * .4) * smoothstep(1.9, 2.4, v); c = mix(c, vec3(.86, .90, .93), ci * .5);
    c = mix(c, vec3(.93, .93, .89), smoothstep(1.22, .80, v) * .60);
    c = mix(vec3(.80, .80, .775), c, smoothstep(.16, .30, v) * smoothstep(uGG.x - .06, uGG.x - .55, v));
  } else if (lay < 1.5) {
    mask = 0.;
    for (int k = 0; k < 5; k++) {
      float fk = float(k); float hh = 1.22 - fk * .155 + (.20 - fk * .022) * n3(vec3(p.x * (.13 + fk * .035) + fk * .3, fk * .37, .3)).x + .055 * n3(vec3(p.x * (.55 + fk * .2), fk * .2, .8)).y + (k > 2 ? .02 * n3(vec3(p.x * 4.5, .2, fk * .3)).z : 0.);
      float e = smoothstep(px, -px, v - hh); vec3 hc = mix(vec3(.40, .605, .740), vec3(.175, .420, .225), smoothstep(0., 3.4, fk)); hc = mix(hc, vec3(.40, .58, .20), smoothstep(3.2, 4., fk));
      hc *= .90 + .38 * n3(vec3(p * vec2(.8, 2.1), fk * .3)).x + .16 * n3(vec3(p * vec2(3.1, 6.), fk * .3)).y; hc = mix(hc, vec3(.76, .86, .87), smoothstep(.0, .42, hh - v) * (.50 - fk * .10)); c = mix(c, hc, e); mask = max(mask, e);
    }
    // 草坡上的碎花
    vec2 g = p * 11.; vec2 ig = floor(g); vec2 rr = h22(ig + 3.); float fd = length(fract(g) - .25 - .5 * rr); float fo = smoothstep(.16, .08, fd) * step(.62, rr.x) * smoothstep(.72, .52, v); c = mix(c, rr.y > .5 ? vec3(.96, .74, .80) : vec3(.96, .95, .90), fo);
    mask *= smoothstep(.17, .25, v + .03 * n1.x);
  } else {
    mask = 0.; vec2 o = p - vec2(.30, .50); o.x += .05 * sin(o.y * 1.3);
    float tr = 9.;
    { float bx = o.x - .13 * sin(o.y * 2.1); float wd = mix(.140, .055, sat(o.y / .85)) + .13 * exp(-max(o.y + .06, 0.) * 8.5) * (.8 + .5 * n3(vec3(o.x * 3.2, .4, .2)).x); tr = max(abs(bx) - wd, -o.y - .055 - .05 * n3(vec3(p.x * 5.5, .3, .9)).y); tr = max(tr, o.y - .92); }
    for (int k = 0; k < 7; k++) { float fk = float(k); float y0 = .40 + fk * .085, sg = mod(fk, 2.) * 2. - 1.; vec2 s = vec2(.13 * sin(y0 * 2.1), y0), e = s + vec2(sg * (.62 + .22 * h1(fk)), .30 + .30 * h1(fk + 5.)); vec2 pa = o - s, ba = e - s; float h = sat(dot(pa, ba) / dot(ba, ba)); pa.y += .13 * sin(h * PI); tr = min(tr, length(pa - ba * h) - mix(.052, .010, h)); }
    float trm = smoothstep(px, -px, tr); vec3 tc = mix(vec3(.105, .050, .042), vec3(.30, .185, .150), sat(.42 - o.x * 1.9 + n2.x * .7 + n3(vec3(o * vec2(5., 1.), .3)).x * .5)); c = tc; mask = trm;
    float best = -1., shade = 0.;
    for (int k = 0; k < 22; k++) {
      float fk = float(k); float ang = fk * 2.39996, rad = sqrt((fk + .5) / 22.); vec2 e = vec2(cos(ang) * rad * 1.10, 1.12 + sin(ang) * rad * .50 - .16 * rad * rad); float R = .235 + .12 * h1(fk + 40.);
      vec2 dl = o - e; float n = n3(vec3(o * 1.15, fk * .17)).x * .42 + n3(vec3(o * 3.4, fk * .3)).y * .30; float b = 1. - length(dl * vec2(.95, 1.12)) / R + n;
      if (b > .02) { float s2 = sat(.50 + dl.y / R * .55 - dl.x / R * .30 + n * .55 - .22 * (1. - e.y)); shade = mix(shade, s2, smoothstep(.02, .20, b)); best = max(best, b); }
    }
    float cm = smoothstep(.02, .02 + px * 14. + .05, best);
    float fl = 0.; for (int L = 0; L < 2; L++) { vec2 g = o * (L == 0 ? 13. : 24.) + float(L) * 3.7; vec2 ig = floor(g); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 cc = ig + vec2(i, j); vec2 rr = h22(cc + 7. + float(L) * 5.); vec2 oo = cc + rr - g; float an = atan(oo.y, oo.x) * 2.5 + rr.x * 9.; float pr = length(oo) * (1.12 + .34 * abs(cos(an))); fl = max(fl, smoothstep(.66, .40, pr) * (.35 + .65 * rr.y) * (L == 0 ? 1. : .75)); } }
    vec3 pk = mix(vec3(.545, .165, .290), vec3(.900, .500, .600), smoothstep(.05, .55, shade)); pk = mix(pk, vec3(.985, .800, .840), smoothstep(.45, .95, shade + fl * .30)); pk = mix(pk, vec3(1., .945, .94), fl * smoothstep(.35, .9, shade) * .80);
    c = mix(c, pk, cm); mask = max(mask, cm);
    vec2 pg = vec2(p.x + tm * .07, p.y - tm * .025) * 2.3; vec2 pi_ = floor(pg); vec2 pr2 = h22(pi_ + 31.); float ca = pr2.x * 6. + tm * .4; vec2 po = (fract(pg) - .22 - .56 * pr2) * mat2(cos(ca), sin(ca), -sin(ca), cos(ca)); float pe = smoothstep(.085, .06, length(po * vec2(1., 1.8))) * step(.46, pr2.y) * smoothstep(.55, .8, v) * smoothstep(2.6, 2.2, v); c = mix(c, vec3(.975, .70, .77), pe); mask = max(mask, pe);
  }
  if (side > .5) { if (lay > .5) discard; c = vec3(.76, .77, .75); m.ao *= .3 + .7 * exp(-depth * 3.); }
  if (lay > .5) { if (mask < ign(gl_FragCoord.xy) * .8 + .1) discard; }
  m.alb = c * .88; m.wrap = .38; m.rough = .10; m.Nc = normalize(m.Nc - (Tu * n2.x + Tv * n2.y) * .03 * step(.5, lay));
  m.em += m.alb * uA.w; bare = 0.;
#elif KIND == 5
  // ---- 玲珑碗：七十六个米粒大的眼。uA: 亮了几个 灯强 行起 行距  uB2: 碗口半径 - 
  float rows = 4., cols = 19.; float ry = (Y - uA.z) / uA.w; float row = floor(ry); float hole = 0., rim = 0., lt = 0.;
  if (row >= 0. && row < rows) {
    float cu = U * cols + mod(row, 2.) * .5; float col = floor(cu); vec2 f = vec2(fract(cu) - .5, fract(ry) - .5); float rr = length(vO.xz);
    vec2 w = vec2(f.x * TAU * rr / cols, f.y * uA.w); float sg = mod(row, 2.) * 2. - 1.; float an = .62 * sg; w = mat2(cos(an), -sin(an), sin(an), cos(an)) * w;
    float e = length(w * vec2(1. / .030, 1. / .072)); float px = clamp(max(fwidth(ry) * uA.w / .040, fwidth(U * TAU * rr > 0. ? Y : 0.) / .040), .01, .6); hole = smoothstep(1. + px, 1. - px, e); rim = exp(-pow((e - 1.12) * 5., 2.));
    float idx = row * cols + mod(col, cols); float ord = mod(idx * 37., 76.); lt = smoothstep(ord, ord + .8, uA.x);
  }
  m.alb = vec3(.735, .728, .70); m.wrap = .55; m.rough = .08;
  float through = uA.y; vec3 lamp = vec3(1., .54, .205);
  float wall = exp(-abs(Y - uA.z - uA.w * 2.) * .75); 
  m.em += lamp * through * (.055 + .028 * n1.x) * wall * (1. - in_) ; m.em += lamp * through * in_ * .55 * exp(-depth * .35) * (.7 + .3 * sat(dot(N, normalize(vec3(-vP.x, .8, -vP.z)))));
  m.alb *= 1. - .32 * rim; m.alb = mix(m.alb, vec3(.30, .36, .35), hole * .75);
  m.em += mix(vec3(1., .62, .26), vec3(1., .86, .60), sat(nv)) * hole * lt * (4.2 + 3. * pow(nv, 3.)); m.em += lamp * rim * lt * .42;
  // 口沿一线青花
  float bl = smoothstep(.006, .002, abs(depth - .045)) + smoothstep(.004, .001, abs(depth - .07)); m.alb = mix(m.alb, vec3(.05, .13, .42), bl * .8);
#endif
  m.alb = mix(m.alb, vec3(.42, .37, .31) * (1. + .3 * n2.x), bare * (KIND == 1 ? 0. : 1.)); m.sk *= 1. - .85 * bare;
  vec3 c0 = lit(m);
  if (uCut.y != 0.) c0 += vec3(1., .44, .11) * exp(-cd * 24.) * uCut.z * 3.;
  oC = vec4(c0 * uAmbT.w, 1.);
}
`}),ut=e=>{let t=de[`../shaders/${e}.glsl`];if(t===void 0)throw Error(`shader not found: `+e);return t.replace(/^[ \t]*#include "([^"]+)"[ \t]*$/gm,(e,t)=>ut(t))},nn=class{gl;name;p;ready=!1;failed=!1;vs;fs;loc=new Map;constructor(e,t,n,r,i={}){this.gl=e,this.name=t;let a=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
`+Object.entries(i).map(([e,t])=>`#define ${e} ${t}
`).join(``),o=(t,n)=>{let r=e.createShader(t);return e.shaderSource(r,a+ut(n)),e.compileShader(r),r};this.vs=o(e.VERTEX_SHADER,n),this.fs=o(e.FRAGMENT_SHADER,r),this.p=e.createProgram(),e.attachShader(this.p,this.vs),e.attachShader(this.p,this.fs),e.linkProgram(this.p)}poll(e){return this.ready||this.failed?!0:e&&!this.gl.getProgramParameter(this.p,e.COMPLETION_STATUS_KHR)?!1:(this.finish(),!0)}finish(){if(this.ready||this.failed)return;let e=this.gl;if(!e.getProgramParameter(this.p,e.LINK_STATUS)){this.failed=!0,e.isContextLost()||console.warn(`[shader ${this.name}]`,e.getShaderInfoLog(this.vs),e.getShaderInfoLog(this.fs),e.getProgramInfoLog(this.p));return}let t=e.getUniformBlockIndex(this.p,`Frame`);t!==e.INVALID_INDEX&&e.uniformBlockBinding(this.p,t,0),e.deleteShader(this.vs),e.deleteShader(this.fs),this.ready=!0}use(){return this.finish(),this.gl.useProgram(this.p),this}l(e){let t=this.loc.get(e);return t===void 0&&(t=this.gl.getUniformLocation(this.p,e),this.loc.set(e,t)),t}i(e,t){return this.gl.uniform1i(this.l(e),t),this}f(e,t){return this.gl.uniform1f(this.l(e),t),this}f2(e,t,n){return this.gl.uniform2f(this.l(e),t,n),this}f3(e,t,n,r){return this.gl.uniform3f(this.l(e),t,n,r),this}v3(e,t){return this.gl.uniform3f(this.l(e),t[0],t[1],t[2]),this}f4(e,t,n,r,i){return this.gl.uniform4f(this.l(e),t,n,r,i),this}fv(e,t){return this.gl.uniform1fv(this.l(e),t),this}f4v(e,t){return this.gl.uniform4fv(this.l(e),t),this}m4(e,t){return this.gl.uniformMatrix4fv(this.l(e),!1,t),this}t(e,t,n,r=3553){let i=this.gl;return i.activeTexture(i.TEXTURE0+t),i.bindTexture(r,n),i.uniform1i(this.l(e),t),this}};function ar(e,t){let n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n);let r=t.mips?Math.floor(Math.log2(Math.max(t.w,t.h)))+1:1;return e.texStorage2D(e.TEXTURE_2D,r,t.ifmt,t.w,t.h),t.data&&e.texSubImage2D(e.TEXTURE_2D,0,0,0,t.w,t.h,t.fmt,t.type,t.data),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t.min??(t.mips?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,t.mag??e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,t.wrapS??e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,t.wrapT??e.CLAMP_TO_EDGE),t.mips&&t.data&&e.generateMipmap(e.TEXTURE_2D),n}function i(e,t,n,r,i={}){t=Math.max(1,Math.round(t)),n=Math.max(1,Math.round(n));let a=r===e.R11F_G11F_B10F?e.RGB:r===e.R16F||r===e.R8?e.RED:r===e.RG16F?e.RG:e.RGBA,o=r===e.RGBA8||r===e.R8?e.UNSIGNED_BYTE:e.HALF_FLOAT,s=i.filter??e.LINEAR,c=ar(e,{w:t,h:n,ifmt:r,fmt:a,type:o,mips:i.mips,min:i.mips?e.LINEAR_MIPMAP_LINEAR:s,mag:s,wrapS:i.wrap,wrapT:i.wrap}),l=e.createFramebuffer(),u;return e.bindFramebuffer(e.FRAMEBUFFER,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),i.depthTex?(u=ar(e,{w:t,h:n,ifmt:e.DEPTH_COMPONENT24,fmt:e.DEPTH_COMPONENT,type:e.UNSIGNED_INT,min:e.NEAREST,mag:e.NEAREST}),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,u,0)):i.depthRb&&(u=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,u),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,t,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,u)),{fbo:l,tex:c,w:t,h:n,depth:u}}function a(e,t){t&&(e.deleteFramebuffer(t.fbo),e.deleteTexture(t.tex),t.depth instanceof WebGLTexture?e.deleteTexture(t.depth):t.depth&&e.deleteRenderbuffer(t.depth))}function o(e,t,n,r=4){let i=e.createVertexArray();e.bindVertexArray(i);let a=[],o=0;for(let n of t){let t=e.createBuffer();a.push(t),e.bindBuffer(e.ARRAY_BUFFER,t),e.bufferData(e.ARRAY_BUFFER,n.data,n.dyn?e.DYNAMIC_DRAW:e.STATIC_DRAW),e.enableVertexAttribArray(n.loc),e.vertexAttribPointer(n.loc,n.size,e.FLOAT,!1,0,0),n.div?e.vertexAttribDivisor(n.loc,n.div):o=n.data.length/n.size}let s=0;if(n){let t=e.createBuffer();e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t),e.bufferData(e.ELEMENT_ARRAY_BUFFER,n,e.STATIC_DRAW),o=n.length,s=n instanceof Uint32Array?e.UNSIGNED_INT:e.UNSIGNED_SHORT}return e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,null),{vao:i,n:o,idx:s,mode:r,bufs:a}}function s(e,t,n=0){e.bindVertexArray(t.vao),t.idx?n?e.drawElementsInstanced(t.mode,t.n,t.idx,0,n):e.drawElements(t.mode,t.n,t.idx,0):n?e.drawArraysInstanced(t.mode,0,t.n,n):e.drawArrays(t.mode,0,t.n)}var c=(e,t=0,n=1)=>e<t?t:e>n?n:e,l=(e,t,n)=>e+(t-e)*n,u=(e,t,n)=>{let r=c((n-e)/(t-e));return r*r*(3-2*r)},d=e=>(e=c(e))<.5?4*e*e*e:1-(-2*e+2)**3/2,f=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],p=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],m=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],h=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},g=(e,t,n)=>[l(e[0],t[0],n),l(e[1],t[1],n),l(e[2],t[2],n)],_=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function v(e,t,n=new Float32Array(16)){let r=n===e||n===t?new Float32Array(16):n;for(let n=0;n<4;n++)for(let i=0;i<4;i++)r[n*4+i]=e[i]*t[n*4]+e[4+i]*t[n*4+1]+e[8+i]*t[n*4+2]+e[12+i]*t[n*4+3];return r!==n&&n.set(r),n}function y(e,t,n,r,i=0,a=0){let o=1/Math.tan(e/2),s=new Float32Array(16);return s[0]=o/t,s[5]=o,s[8]=-i,s[9]=-a,s[10]=(r+n)/(n-r),s[11]=-1,s[14]=2*r*n/(n-r),s}function b(e,t,n=[0,1,0]){let r=h(f(e,t)),i=h(m(n,r)),a=m(r,i);return new Float32Array([i[0],a[0],r[0],0,i[1],a[1],r[1],0,i[2],a[2],r[2],0,-p(i,e),-p(a,e),-p(r,e),1])}function x(e,t=new Float32Array(16)){let n=e[0]*e[5]-e[1]*e[4],r=e[0]*e[6]-e[2]*e[4],i=e[0]*e[7]-e[3]*e[4],a=e[1]*e[6]-e[2]*e[5],o=e[1]*e[7]-e[3]*e[5],s=e[2]*e[7]-e[3]*e[6],c=e[8]*e[13]-e[9]*e[12],l=e[8]*e[14]-e[10]*e[12],u=e[8]*e[15]-e[11]*e[12],d=e[9]*e[14]-e[10]*e[13],f=e[9]*e[15]-e[11]*e[13],p=e[10]*e[15]-e[11]*e[14],m=1/(n*p-r*f+i*d+a*u-o*l+s*c),h=[(e[5]*p-e[6]*f+e[7]*d)*m,(e[2]*f-e[1]*p-e[3]*d)*m,(e[13]*s-e[14]*o+e[15]*a)*m,(e[10]*o-e[9]*s-e[11]*a)*m,(e[6]*u-e[4]*p-e[7]*l)*m,(e[0]*p-e[2]*u+e[3]*l)*m,(e[14]*i-e[12]*s-e[15]*r)*m,(e[8]*s-e[10]*i+e[11]*r)*m,(e[4]*f-e[5]*u+e[7]*c)*m,(e[1]*u-e[0]*f-e[3]*c)*m,(e[12]*o-e[13]*i+e[15]*n)*m,(e[9]*i-e[8]*o-e[11]*n)*m,(e[5]*l-e[4]*d-e[6]*c)*m,(e[0]*d-e[1]*l+e[2]*c)*m,(e[13]*r-e[12]*a-e[14]*n)*m,(e[8]*a-e[9]*r+e[10]*n)*m];return t.set(h),t}function S(e,t=0,n=1,r=0,i=0){let a=Math.cos(t),o=Math.sin(t),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i),d=_(),f=[l*a,s*u*a+c*o,c*u*a-s*o,-u,s*l,c*l,l*o,s*u*o-c*a,c*u*o+s*a];for(let e=0;e<3;e++)for(let t=0;t<3;t++)d[e*4+t]=f[e*3+t]*n;return d[12]=e[0],d[13]=e[1],d[14]=e[2],d}var C=(e,t)=>[e[0]*t[0]+e[4]*t[1]+e[8]*t[2]+e[12],e[1]*t[0]+e[5]*t[1]+e[9]*t[2]+e[13],e[2]*t[0]+e[6]*t[1]+e[10]*t[2]+e[14],e[3]*t[0]+e[7]*t[1]+e[11]*t[2]+e[15]];function w(e){return()=>{e|=0,e=e+0x6d2b79f5|0;let t=Math.imul(e^e>>>15,1|e);return(((t=t+Math.imul(t^t>>>7,61|t)^t)^t>>>14)>>>0)/4294967296}}function T(e,t){if(e<=t[0][0])return t[0][1];let n=t.length;if(e>=t[n-1][0])return t[n-1][1];let r=0;for(;e>t[r+1][0];)r++;let i=t[r],a=t[r+1],o=(e-i[0])/(a[0]-i[0]),s=i[2];return s===`hold`?o=0:s===`in`?o*=o:s===`out`?o=1-(1-o)*(1-o):s!==`lin`&&(o=o*o*(3-2*o)),i[1]+(a[1]-i[1])*o}var E=(e,t,n,r,i=1,a=0,o=1)=>({C:e,U:t,V:n,I:r,on:i,lat:a,grad:o}),D=class{gl;caps;frame=new Float32Array(200);ubo;w=0;h=0;scale=1;msaa=4;ms=null;msC=null;msD=null;scene;post;refl;half;halfB;bloom=[];shadowTex;shadowFbo;shadowS;rawS;shRes=1536;noise3;leaf;P={};floor;vp=_();view=_();proj=_();ivp=_();svp=_();progs=[];constructor(e,t){this.gl=e,this.caps=t,this.ubo=e.createBuffer(),e.bindBuffer(e.UNIFORM_BUFFER,this.ubo),e.bufferData(e.UNIFORM_BUFFER,800,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,0,this.ubo),this.shRes=t.mobile?1024:1536,this.msaa=t.msaa;let n=ar(e,{w:this.shRes,h:this.shRes,ifmt:e.DEPTH_COMPONENT24,fmt:e.DEPTH_COMPONENT,type:e.UNSIGNED_INT,min:e.NEAREST,mag:e.NEAREST});this.shadowTex=n,this.shadowFbo=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.shadowFbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,n,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE);let r=t=>{let n=e.createSampler();for(let[r,i]of[[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_MIN_FILTER,t?e.LINEAR:e.NEAREST],[e.TEXTURE_MAG_FILTER,t?e.LINEAR:e.NEAREST]])e.samplerParameteri(n,r,i);return t&&(e.samplerParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.samplerParameteri(n,e.TEXTURE_COMPARE_FUNC,e.LEQUAL)),n};this.shadowS=r(!0),this.rawS=r(!1),e.bindSampler(8,this.shadowS),e.bindSampler(9,this.rawS),this.noise3=e.createTexture(),this.floor=o(e,[{loc:0,size:2,data:new Float32Array([-60,-60,60,-60,-60,60,60,60])}],void 0,e.TRIANGLE_STRIP),this.add(`bg`,`full.vert`,`bg.frag`),this.add(`floor`,`floor.vert`,`floor.frag`),this.add(`down`,`full.vert`,`down.frag`),this.add(`up`,`full.vert`,`up.frag`),this.add(`final`,`full.vert`,`final.frag`),this.add(`copy`,`full.vert`,`copy.frag`),this.add(`upvol`,`full.vert`,`upvol.frag`),this.leaf=this.buildLeaf(),this.add(`dofa`,`full.vert`,`dofa.frag`),this.add(`dof`,`full.vert`,`dof.frag`),this.add(`dofb`,`full.vert`,`dofb.frag`),this.buildNoise()}buildLeaf(){let e=document.createElement(`canvas`);e.width=e.height=512;let t=e.getContext(`2d`);t.fillStyle=`#000`,t.fillRect(0,0,512,512),t.fillStyle=`#fff`,t.strokeStyle=`#fff`;let n=7,r=()=>(n=n*16807%0x7fffffff)/0x7fffffff,i=(e,n,r,i)=>{for(let a of[-512,0,512])for(let o of[-512,0,512])t.save(),t.translate(e+a,n+o),t.rotate(r),t.beginPath(),t.moveTo(0,0),t.quadraticCurveTo(i*.32,-i*.115,i,0),t.quadraticCurveTo(i*.32,i*.115,0,0),t.fill(),t.restore()};for(let e=0;e<13;e++){let e=r()*512,n=r()*512,a=.9+r()*.9;t.lineWidth=2,t.beginPath(),t.moveTo(e,n),t.lineTo(e-Math.cos(a)*90,n-Math.sin(a)*90),t.stroke();let o=3+Math.floor(r()*3);for(let t=0;t<o;t++)i(e,n,a+(t-(o-1)/2)*.42+(r()-.5)*.2,52+r()*48)}let a=this.gl,o=a.createTexture();return a.bindTexture(a.TEXTURE_2D,o),a.texImage2D(a.TEXTURE_2D,0,a.R8,a.RED,a.UNSIGNED_BYTE,e),a.generateMipmap(a.TEXTURE_2D),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR_MIPMAP_LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.REPEAT),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.REPEAT),o}add(e,t,n,r={}){let i=new nn(this.gl,e,t,n,r);return this.P[e]=i,this.progs.push(i),i}poll(){let e=0;for(let t of this.progs)t.poll(this.caps.par)&&e++;return e/this.progs.length}buildNoise(){let e=this.gl,t=new nn(e,`gen3d`,`full.vert`,`gen3d.frag`);e.bindTexture(e.TEXTURE_3D,this.noise3),e.texStorage3D(e.TEXTURE_3D,7,e.RGBA8,64,64,64);let n=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,n),e.viewport(0,0,64,64),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),t.use();for(let n=0;n<64;n++)e.framebufferTextureLayer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,this.noise3,0,n),t.f(`uZ`,(n+.5)/64),e.drawArrays(e.TRIANGLES,0,3);e.bindTexture(e.TEXTURE_3D,this.noise3),e.generateMipmap(e.TEXTURE_3D);for(let[t,n]of[[e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.REPEAT],[e.TEXTURE_WRAP_T,e.REPEAT],[e.TEXTURE_WRAP_R,e.REPEAT]])e.texParameteri(e.TEXTURE_3D,t,n);e.deleteFramebuffer(n)}resize(e,t){if(e=Math.max(2,Math.round(e)),t=Math.max(2,Math.round(t)),e===this.w&&t===this.h)return;let n=this.gl;this.w=e,this.h=t,this.ms&&=(n.deleteFramebuffer(this.ms),n.deleteRenderbuffer(this.msC),n.deleteRenderbuffer(this.msD),null);for(let e of[this.scene,this.post,this.refl,this.half,this.halfB,...this.bloom])a(n,e);this.msaa>1&&(this.ms=n.createFramebuffer(),this.msC=n.createRenderbuffer(),this.msD=n.createRenderbuffer(),n.bindFramebuffer(n.FRAMEBUFFER,this.ms),n.bindRenderbuffer(n.RENDERBUFFER,this.msC),n.renderbufferStorageMultisample(n.RENDERBUFFER,this.msaa,n.RGBA16F,e,t),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,this.msC),n.bindRenderbuffer(n.RENDERBUFFER,this.msD),n.renderbufferStorageMultisample(n.RENDERBUFFER,this.msaa,n.DEPTH_COMPONENT24,e,t),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.RENDERBUFFER,this.msD)),this.scene=i(n,e,t,n.RGBA16F,{depthTex:!0}),this.post=i(n,e,t,n.RGBA16F),this.refl=i(n,e/2,t/2,n.RGBA16F,{depthRb:!0,mips:!0}),this.half=i(n,e/2,t/2,n.RGBA16F),this.halfB=i(n,e/2,t/2,n.RGBA16F),this.bloom=[];let r=e/2,o=t/2,s=n.R11F_G11F_B10F;for(let e=0;e<7&&Math.min(r,o)>4;e++)this.bloom.push(i(n,r,o,s)),r/=2,o/=2}upload(e,t,n,r,i,a,o){let s=this.frame;s.set(t,0),s.set(n,16),s.set(r,32),s.set(i,48),s.set(this.svp,64);let c=80,l=(e,t)=>{s[c++]=e[0],s[c++]=e[1],s[c++]=e[2],s[c++]=t};l(a,e.time%3600),s[c++]=this.w,s[c++]=this.h,s[c++]=1/this.w,s[c++]=1/this.h,l(e.ambT,e.expo),l(e.ambB,e.shSoft),l(e.bgT,0),l(e.bgB,0),l(e.bgG,e.bgGr),l(h(e.bgP),e.bgFade);for(let t of e.L)l(t.C,1);for(let t of e.L)l(t.U,t.lat);for(let t of e.L)l(t.V,t.grad);for(let t of e.L)l([t.I[0]*t.on,t.I[1]*t.on,t.I[2]*t.on],+(t.on>5e-4));l([o,e.planeY,e.fire],e.fireTemp),l([e.spin,e.aud,e.vel],1),l(h(e.sunD),e.sunX),l(e.sunC,e.sunK);let u=this.gl;u.bindBuffer(u.UNIFORM_BUFFER,this.ubo),u.bufferSubData(u.UNIFORM_BUFFER,0,s)}common(e){let t=this.gl;return e.t(`uN3`,7,this.noise3,t.TEXTURE_3D),e.t(`uShadow`,8,this.shadowTex),e.t(`uShadowRaw`,9,this.shadowTex),e.t(`uLeaf`,11,this.leaf),e}tri(){this.gl.bindVertexArray(null),this.gl.drawArrays(this.gl.TRIANGLES,0,3)}render(e,t,n,r,i=!1){let a=this.gl,o=this.w/this.h,c=e.cam,l=[Math.sin(c.roll),Math.cos(c.roll),0];this.view=b(c.pos,c.tgt,l),this.proj=y(c.fov,o,.05,90,c.sx,c.sy),v(this.proj,this.view,this.vp),x(this.vp,this.ivp);let u=e.L[0],d=f(u.C,e.shTgt),p=Math.hypot(...d),m=b(u.C,e.shTgt,Math.abs(d[1])>p*.98?[0,0,1]:[0,1,0]),h=y(2*Math.atan(e.shR/p),1,Math.max(.3,p-e.shR*2.2),p+e.shR*2.6);v(h,m,this.svp),a.enable(a.DEPTH_TEST),a.depthFunc(a.LEQUAL),a.depthMask(!0),a.disable(a.BLEND),a.disable(a.CULL_FACE),this.upload(e,this.svp,m,h,this.ivp,u.C,0),a.bindFramebuffer(a.FRAMEBUFFER,this.shadowFbo),a.viewport(0,0,this.shRes,this.shRes),a.clear(a.DEPTH_BUFFER_BIT),a.enable(a.POLYGON_OFFSET_FILL),a.polygonOffset(1.5,2),u.on>.001&&t.opaque(`shadow`),a.disable(a.POLYGON_OFFSET_FILL);let g=e.planeY,S=_();S[5]=-1,S[13]=2*g;let C=v(this.vp,S),w=[c.pos[0],2*g-c.pos[1],c.pos[2]];if(e.fl.refl>.001&&(this.upload(e,C,this.view,this.proj,this.ivp,w,1),a.bindFramebuffer(a.FRAMEBUFFER,this.refl.fbo),a.viewport(0,0,this.refl.w,this.refl.h),a.clearColor(e.bgB[0]*e.expo,e.bgB[1]*e.expo,e.bgB[2]*e.expo,1),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),t.opaque(`refl`),a.bindTexture(a.TEXTURE_2D,this.refl.tex),a.generateMipmap(a.TEXTURE_2D)),this.upload(e,this.vp,this.view,this.proj,this.ivp,c.pos,0),a.bindFramebuffer(a.FRAMEBUFFER,this.ms??this.scene.fbo),a.viewport(0,0,this.w,this.h),a.clear(a.DEPTH_BUFFER_BIT),a.disable(a.DEPTH_TEST),a.depthMask(!1),this.common(this.P.bg.use()).f4(`uCl`,e.cloud,e.time,0,0),this.tri(),a.enable(a.DEPTH_TEST),a.depthMask(!0),e.fl.wheel+e.fl.kiln+e.fl.cyc+e.fl.wood>.002){let t=this.common(this.P.floor.use()),n=e.fl;t.t(`uRefl`,0,this.refl.tex),t.f4(`uFW`,n.wheel,n.kiln,n.cyc,n.wood).f4(`uFP`,n.R,n.spin,n.refl,n.wet).f4(`uCont`,...n.cont).v3(`uFlC`,n.col).f4(`uGoboP`,...e.gobo).f4(`uSeat`,...e.seat).f4v(`uCups`,e.cups),this.goboTex?t.t(`uGobo`,1,this.goboTex):t.t(`uGobo`,1,this.refl.tex),s(a,this.floor)}t.opaque(`main`),this.ms&&(a.bindFramebuffer(a.READ_FRAMEBUFFER,this.ms),a.bindFramebuffer(a.DRAW_FRAMEBUFFER,this.scene.fbo),a.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,a.COLOR_BUFFER_BIT,a.NEAREST),a.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,a.DEPTH_BUFFER_BIT,a.NEAREST),a.invalidateFramebuffer(a.READ_FRAMEBUFFER,[a.COLOR_ATTACHMENT0,a.DEPTH_ATTACHMENT])),a.disable(a.DEPTH_TEST),a.depthMask(!1),t.volume&&(a.bindFramebuffer(a.FRAMEBUFFER,this.half.fbo),a.viewport(0,0,this.half.w,this.half.h),t.volume(this.half)&&(a.bindFramebuffer(a.FRAMEBUFFER,this.scene.fbo),a.viewport(0,0,this.w,this.h),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),this.P.upvol.use().t(`uT`,0,this.half.tex).f4(`uP`,1/this.half.w,1/this.half.h,0,0),this.tri(),a.disable(a.BLEND))),t.additive&&(a.bindFramebuffer(a.FRAMEBUFFER,this.scene.fbo),a.viewport(0,0,this.w,this.h),a.enable(a.DEPTH_TEST),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE),t.additive(),a.disable(a.BLEND),a.disable(a.DEPTH_TEST));let T=e.dof>.001;if(T){let t=this.halfB,n=this.half,r=e=>{a.bindFramebuffer(a.FRAMEBUFFER,e.fbo),a.viewport(0,0,e.w,e.h)};r(t),this.P.dofa.use().t(`uT`,0,this.scene.tex).t(`uD`,1,this.scene.depth).f4(`uL`,e.focus,e.dof,.05,90),this.tri(),r(n),this.P.dof.use().t(`uT`,0,t.tex).f4(`uP`,0,0,o,.03),this.tri(),r(t),this.P.dofb.use().t(`uT`,0,n.tex).f4(`uP`,1/n.w,1/n.h,0,0),this.tri()}let E=this.bloom,D=this.scene,O=this.P.down.use();for(let e=0;e<E.length;e++)a.bindFramebuffer(a.FRAMEBUFFER,E[e].fbo),a.viewport(0,0,E[e].w,E[e].h),O.t(`uT`,0,D.tex).f4(`uP`,1/D.w,1/D.h,+(e===0),0),this.tri(),D=E[e];let k=this.P.up.use();a.enable(a.BLEND),a.blendFunc(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA);for(let e=E.length-1;e>0;e--)a.bindFramebuffer(a.FRAMEBUFFER,E[e-1].fbo),a.viewport(0,0,E[e-1].w,E[e-1].h),k.t(`uT`,0,E[e].tex).f4(`uP`,1/E[e].w,1/E[e].h,.62,0),this.tri();a.disable(a.BLEND),i||(a.bindFramebuffer(a.FRAMEBUFFER,null),a.viewport(0,0,n,r),this.P.final.use().t(`uT`,0,this.scene.tex).t(`uB`,1,E[0].tex).f4(`uG`,e.bloom,e.vig,e.grain,e.ca).f4(`uG2`,e.con,e.sat,e.black,0).v3(`uTint`,e.tint).f4(`uFade`,...e.fade).t(`uDof`,2,this.halfB.tex).t(`uD`,3,this.scene.depth).f4(`uL`,e.focus,e.dof,.05,90).f(`uDk`,+!!T),this.tri())}goboTex=null},O=[[0,.05],[.05,.1],[.1,.6],[.6,.665],[.665,.95],[.95,1]];function k(e,t){let n=[0];for(let t=1;t<e.length;t++)n.push(n[t-1]+Math.hypot(e[t][0]-e[t-1][0],e[t][1]-e[t-1][1]));let r=n[n.length-1]||1e-6,i=[],a=0;for(let o=0;o<t;o++){let s=o/(t-1)*r;for(;a<e.length-2&&n[a+1]<s;)a++;let c=Math.min(1,Math.max(0,(s-n[a])/(n[a+1]-n[a]||1e-6)));i.push([e[a][0]+(e[a+1][0]-e[a][0])*c,e[a][1]+(e[a+1][1]-e[a][1])*c])}return i}function ee(e,t=120){let n=[],r=e.length-1;for(let i=0;i<t;i++){let a=i/(t-1)*r,o=Math.min(r-1,Math.floor(a)),s=a-o,c=e[Math.max(0,o-1)],l=e[o],u=e[o+1],d=e[Math.min(r,o+2)],f=(e,t,n,r)=>.5*(2*t+(n-e)*s+(2*e-5*t+4*n-r)*s*s+(3*t-e-3*n+r)*s*s*s);n.push([Math.max(.001,f(c[0],l[0],u[0],d[0])),f(c[1],l[1],u[1],d[1])])}return n}var A=2203,te=2047,j=[.6304,.6306,.631,.6317,.6326,.6337,.635,.6367,.6385,.6407,.6429,.6454,.6482,.6511,.6541,.6575,.6609,.6647,.6685,.6724,.6764,.6805,.6847,.6889,.6932,.6977,.7022,.7068,.7113,.716,.7206,.7254,.7301,.735,.7398,.7447,.7496,.7547,.7597,.7649,.7702,.7754,.7807,.7862,.7917,.7974,.8031,.8091,.8151,.8212,.8275,.834,.8405,.847,.8537,.8604,.8672,.874,.8809,.8878,.8947,.9017,.9086,.9154,.922,.9286,.935,.9412,.9473,.9532,.9589,.9642,.9693,.974,.9783,.9823,.9859,.9891,.992,.9943,.9963,.9979,.999,.9998,1,.9998,.9992,.9982,.9968,.995,.9928,.9903,.9875,.9844,.981,.9774,.9735,.9695,.9653,.9609,.9565,.9519,.9473,.9426,.9379,.9332,.9285,.9239,.9193,.9147,.9103,.9059,.9017,.8975,.8934,.8894,.8855,.8818,.8782,.8746,.8712,.8678,.8646,.8615,.8584,.8554,.8525,.8497,.8468,.8442,.8416,.839,.8365,.834,.8315,.8291,.8268,.8244,.8222,.82,.8177,.8156,.8135,.8114,.8094,.8076,.8058,.804,.8023,.8007,.799,.7976,.7961,.7947,.7933,.7919,.7905,.7892,.7878,.7865,.7852,.7838,.7825,.781,.7795,.778,.7765,.775,.7733,.7717,.77,.7682,.7665,.7647,.7629,.7612,.7592,.7574,.7557,.754,.7523,.7508,.7493,.7478,.7464,.7453,.7441,.743,.7423,.7417,.7414,.7412,.7412,.7415,.7418,.7426,.7435,.7447,.7461,.7478,.7497,.7518,.7541,.7566,.7593,.7623,.7653,.7683,.7715,.7749,.7784,.7819,.7854,.7889,.7924,.7958,.7992,.8025,.8055,.8084,.8112,.8139,.8163,.8185,.8205,.8221,.8235,.8246,.8255,.826,.8262,.826,.8254,.8245,.8232,.8216,.8195,.8171,.8142,.811,.8075,.8035,.7991,.7943,.7891,.7836,.7776,.7713,.7646,.7575,.7501,.7423,.7343,.7259,.7173,.7083,.6991,.6896,.68,.6701,.6601,.6499,.6396,.6291,.6186,.608,.5973,.5867,.576,.5654,.5548,.5443,.5338,.5235,.5133,.5033,.4932,.4835,.474,.4649,.456,.4474,.4389,.4306,.4227,.4151,.4078,.4006,.3938,.3872,.3809,.3747,.3687,.3629,.3574,.352,.3468,.3417,.3366,.3317,.3268,.3221,.3174,.3128,.3083,.3038,.2992,.2947,.2902,.2857,.2811,.2766,.272,.2675,.2629,.2583,.2537,.249,.2444,.2398,.2351,.2305,.2259,.2213,.2167,.2121,.2076,.2031,.1989,.195,.1917,.1891,.1877,.1878,.1897,.1935,.1996,.2079,.2184,.231,.2454,.2616,.2795,.2989,.3199,.3424,.3662,.3909,.4162,.4415,.4661,.4892,.5104,.5292,.5453,.5588,.57,.5792,.5872,.5944],M=[68,66,68,176,28,27,22,29,40,83,118,137,96,80,123,96,103,71,64,87,83,107,71,224],N=Uint8Array.from(`00001010000003021200221243000210224240022000000000100200000000000100321010001000212200300000321210000000001510011611112111042222000203244610000010002102010010110010200000110066120130630042321130121330310321200100010531112400300022112031101301220112111033004410100000001152007254431123104124462000000000033035143312311033532200000113302023022220051312224120001103214002001201001001102312000212132222050200001000001110000002022219113140215332001010241181944315552021220600573a962308942d576475727f6i44610211664023228251715142143210162253b974f2423305570081141024112294131108622381001108c23000031000010100000010100182020000000c6110223100000000001000007212011110600002000300010375411603021001300094979c8660000000001000323011741221211002200001100003003511000278295686630000000020110021110111001114610050230728853416346021282000011003211012010000200100027210011001110053130000000000112244364a320001e8334000011100000010000000111200020101100000000000012000009374053523121124000100003015012317150122001001a122302541503421012301000000110113004233430040404324610122021018210003156100004333100122100000020001210a100220211300300320000120220301110200212234011100201010660810000150000001611300212914234000001831300020211010120010000002022100000000011000000000000500000000000001000000000011000000001230200001001103400131107ib62f31000211g04000010121011001004942122582217411200412000022311112004624203110403201000200434102622300450030000310422204210001021035510556161102429100004643017212141152112150000022135304562511013120030000003025254319311101210101100104020510006536144031020043322012220128043100030000000010040021001001000101110000000010010001000402104103500000000000700100001010000000000100000000000000000000000000000000000000000000000000000000000003000000101000010000001000002000100000000200023000000000000000000000010200100000043703000012000000000000000000000000001212301112100000000000000000000000000000000000000000000000000000000001100000000000000000000000000000000110000000000000000000000010000100000000000100001000001000001000000000001000002000000000001`,e=>parseInt(e,36)),ne=Date.parse(`2020-12-13T00:00:00Z`),re=e=>new Date(ne+e*864e5),ie=e=>`${e.getUTCFullYear()} 年 ${e.getUTCMonth()+1} 月 ${e.getUTCDate()} 日`,P=3.6,ae=.79,oe=e=>{let t=Math.min(.99999,Math.max(0,e))*(j.length-1),n=Math.floor(t),r=t-n;return(j[n]*(1-r)+j[n+1]*r)*ae},se=(()=>{let e=new Uint16Array(N.length+1);for(let t=0;t<N.length;t++)e[t+1]=e[t]+N[t];return e})(),ce=Math.PI*2,F=ce*.62,le=[{a:1.02,y:2.32},{a:2.02,y:.98},{a:1.3,y:1.62},{a:1.72,y:2.92}],ue=class e{gl;mesh;seams;n=0;tex;data=new Float32Array(1536);shards=[];bake;frames=300;dt=.01;expired=[];W=[];sMax=0;sBase=0;portrait=!1;static L=[[-.62,1.75],[.72,2.35],[1.95,1.55]];static U=[[-.5,1.72],[-.45,2.56],[-.4,3.5]];constructor(e){this.gl=e,this.tex=ar(e,{w:96,h:4,ifmt:e.RGBA32F,fmt:e.RGBA,type:e.FLOAT,min:e.NEAREST,mag:e.NEAREST}),this.wall(),this.cells(),this.simulate(),this.arrange(),this.pose(0,0,0)}wall(){let e=[],t=oe(.05/P)*.985;for(let n=0;n<14;n++)e.push([n/13*t,0]);e.push([t,.02]);for(let t=0;t<260;t++){let n=.05+(P-.05)*(t/259);e.push([oe(n/P),n])}let n=0;for(let t=0;t<e.length;t++){let r=e[Math.max(0,t-1)],i=e[Math.min(e.length-1,t+1)],a=i[0]-r[0],o=i[1]-r[1],s=Math.hypot(a,o)||1;a/=s,o/=s,t&&(n+=Math.hypot(e[t][0]-e[t-1][0],e[t][1]-e[t-1][1]));let c=e[t][1],d=e[t][0],f=c<.04,p=Math.min(l(.075,.052,u(0,.6,c)),d*.42),m=f?0:o,h=f?-1:-a,g=f?d*.9:Math.max(.012,d-m*p),_=f?.16:Math.max(.16,c-h*p);this.W.push({o:[d,c,0],i:[g,_,0],n:[m,h,0],s:n}),c>=.2&&!this.sBase&&(this.sBase=n)}this.sMax=n}at(e){let t=this.W,n=0,r=t.length-1;for(e=c(e,0,this.sMax);r-n>1;){let i=n+r>>1;t[i].s<=e?n=i:r=i}let i=c((e-t[n].s)/(t[r].s-t[n].s||1)),a=(e,t)=>[l(e[0],t[0],i),l(e[1],t[1],i),0];return{o:a(t[n].o,t[r].o),i:a(t[n].i,t[r].i),n:a(t[n].n,t[r].n)}}sOfY(e){for(let t of this.W)if(t.o[1]>=e&&t.o[1]>.04)return t.s;return this.sMax}warp(e){let t=e[0]/F*ce,n=e[1],r=u(this.sBase-.01,this.sBase+.22,n)*(1-u(this.sMax-.18,this.sMax,n)),i=(e,r,i,a)=>Math.sin(e*t+r*n+i)*.03+Math.sin(a*t-r*2.3*n+i*2)*.017+Math.sin(17*t+23*n*(r>5?1:-1)+i)*.0055+Math.sin(31*t-41*n+i*3)*.0028;return[e[0]+i(3,6.1,1.1,8)*r,e[1]+i(4,4.3,2.7,7)*r]}map(e){let t=this.warp(e),n=t[0]/F*ce,r=this.at(t[1]),i=Math.cos(n),a=Math.sin(n),o=e=>[e[0]*i,e[1],e[0]*a];return{o:o(r.o),i:o(r.i),n:o(r.n),u:n/ce}}cells(){let e=w(20264),t=[],n=le.map(e=>[e.a/ce*F,this.sOfY(e.y)]),r=0;for(;t.length<70&&r++<6e3;){let r=[e()*F,l(this.sBase+.05,this.sMax-.02,e())],i=9;for(let e of n){let t=Math.abs(r[0]-e[0]);t=Math.min(t,F-t),i=Math.min(i,Math.hypot(t,r[1]-e[1]))}let a=.105+.34*u(.05,1.5,i);t.every(e=>{let t=Math.abs(r[0]-e[0]);return t=Math.min(t,F-t),Math.hypot(t,r[1]-e[1])>a})&&t.push(r)}let i=(e,t,n,r)=>{let i=[];for(let a=0;a<e.length;a++){let o=e[a],s=e[(a+1)%e.length],c=t*o[0]+n*o[1]-r,l=t*s[0]+n*s[1]-r;if(c<=0&&i.push(o),c<0&&l>0||c>0&&l<0){let e=c/(c-l);i.push([o[0]+(s[0]-o[0])*e,o[1]+(s[1]-o[1])*e])}}return i},a=[],s=[],c=[],d=[],f=[],p=.075,m=(e,t,n,r,i,o)=>{a.push(...e),s.push(...t),c.push(n,r,i),d.push(o)},h=e=>{let t=9,r=0;return n.forEach((n,i)=>{let a=Math.abs(e[0]-n[0]);a=Math.min(a,F-a);let o=Math.hypot(a,e[1]-n[1]);o<t&&(t=o,r=i)}),r},g=[{poly:[[0,0],[F,0],[F,this.sBase],[0,this.sBase]],seed:[0,0]}];t.forEach((e,n)=>{let r=[[e[0]-F/2,this.sBase],[e[0]+F/2,this.sBase],[e[0]+F/2,this.sMax],[e[0]-F/2,this.sMax]];t.forEach((t,a)=>{for(let o of[-F,0,F]){if(n===a&&o===0)continue;let s=[t[0]+o,t[1]],c=s[0]-e[0],l=s[1]-e[1];r=i(r,c,l,(s[0]**2+s[1]**2-e[0]**2-e[1]**2)/2)}}),g.push({poly:r,seed:e})}),g.forEach(({poly:e,seed:t},n)=>{let r=e.map(e=>e[0]),a=e.map(e=>e[1]),o=Math.floor(Math.min(...r)/p),s=Math.ceil(Math.max(...r)/p),c=Math.floor(Math.min(...a)/p),l=Math.ceil(Math.max(...a)/p),u=e.map((t,n)=>{let r=e[(n+1)%e.length],i=r[1]-t[1],a=t[0]-r[0],o=Math.hypot(i,a)||1;return[i/o,a/o,(i*t[0]+a*t[1])/o]}),d=0,g=0,_=0,v=0,y=[];for(let t=c;t<l;t++)for(let r=o;r<s;r++){let a=e;if(a=i(a,-1,0,-r*p),a=i(a,1,0,(r+1)*p),a=i(a,0,-1,-t*p),a=i(a,0,1,(t+1)*p),a.length<3)continue;let o=a.map(e=>this.map(e));for(let e of o)d+=e.o[0],g+=e.o[1],_+=e.o[2],v++;for(let e=1;e<a.length-1;e++){for(let t of[0,e,e+1])m(o[t].o,o[t].n,o[t].u,0,o[t].o[1],n);for(let t of[0,e+1,e])m(o[t].i,[-o[t].n[0],-o[t].n[1],-o[t].n[2]],o[t].u,1,o[t].i[1],n)}for(let e=0;e<a.length;e++){let t=a[e],r=a[(e+1)%a.length];if(Math.hypot(t[0]-r[0],t[1]-r[1])<1e-6||u.findIndex(e=>Math.abs(e[0]*t[0]+e[1]*t[1]-e[2])<1e-5&&Math.abs(e[0]*r[0]+e[1]*r[1]-e[2])<1e-5)<0)continue;let i=o[e],s=o[(e+1)%a.length],c=t[1]>this.sMax-1e-4&&r[1]>this.sMax-1e-4,l=[s.o[0]-i.o[0],s.o[1]-i.o[1],s.o[2]-i.o[2]],d=[i.i[0]-i.o[0],i.i[1]-i.o[1],i.i[2]-i.o[2]],f=[l[2]*d[1]-l[1]*d[2],l[0]*d[2]-l[2]*d[0],l[1]*d[0]-l[0]*d[1]],p=-(Math.hypot(...f)||1),h=c?[0,1,0]:[f[0]/p,f[1]/p,f[2]/p],g=c?3:2;for(let[e,t,r]of[[i.o,i.u,i.o[1]],[s.o,s.u,s.o[1]],[s.i,s.u,s.i[1]],[i.o,i.u,i.o[1]],[s.i,s.u,s.i[1]],[i.i,i.u,i.i[1]]])m(e,h,t,g,r,n)}}for(let t of e){let e=this.map(t);y.push(e.o,e.i)}if(this.shards.push({poly:e,c:[d/v,g/v,_/v],pts:y,group:h(t),seed:t}),n)for(let t=0;t<e.length;t++){let n=e[t],r=e[(t+1)%e.length];if(n[1]>this.sMax-1e-4&&r[1]>this.sMax-1e-4||Math.hypot(n[0]-r[0],n[1]-r[1])<.01)continue;let i=e=>{let t=(e[0]%F+F)%F;return t>F-.001&&(t=0),[t,e[1]]},a=i(n),o=i(r);f.some(e=>{let t=i(e.a),n=i(e.b);return Math.hypot(t[0]-a[0],t[1]-a[1])<.002&&Math.hypot(n[0]-o[0],n[1]-o[1])<.002||Math.hypot(t[0]-o[0],t[1]-o[1])<.002&&Math.hypot(n[0]-a[0],n[1]-a[1])<.002})||f.push({a:n,b:r,g:0})}}),this.n=g.length,this.mesh=o(this.gl,[{loc:0,size:3,data:new Float32Array(a)},{loc:1,size:3,data:new Float32Array(s)},{loc:2,size:3,data:new Float32Array(c)},{loc:3,size:1,data:new Float32Array(d)}]),this.buildSeams(f,n);let _=this.shards.map((e,t)=>({i:t,s:e})).filter(({i:e,s:t})=>e>0&&t.c[2]>.25&&Math.abs(t.c[0])<.62&&t.c[1]>.5),v=e=>Math.abs(e.reduce((t,n,r)=>{let i=e[(r+1)%e.length];return t+n[0]*i[1]-i[0]*n[1]},0))/2;_.sort((e,t)=>v(t.s.poly)-v(e.s.poly));for(let e of _){if(this.expired.length>=3)break;v(e.s.poly)<.42&&this.expired.every(t=>{let n=this.shards[t].c;return Math.hypot(n[0]-e.s.c[0],n[1]-e.s.c[1],n[2]-e.s.c[2])>.72})&&this.expired.push(e.i)}}buildSeams(e,t){let n=[],r=e=>{let t=(e[0]%F+F)%F;for(let r=0;r<n.length;r++){let i=Math.abs(n[r][0]-t);if((i=Math.min(i,F-i))<.003&&Math.abs(n[r][1]-e[1])<.003)return r}return n.push([t,e[1]]),n.length-1},i=e.map(e=>({...e,i:r(e.a),j:r(e.b),l:Math.hypot(e.a[0]-e.b[0],e.a[1]-e.b[1])})),a=n.map(()=>1e9),s=n.map(()=>0);t.forEach((e,t)=>{let r=0,i=9;n.forEach((t,n)=>{let a=Math.abs(t[0]-e[0]);a=Math.min(a,F-a);let o=Math.hypot(a,t[1]-e[1]);o<i&&(i=o,r=n)}),a[r]=0,s[r]=t});for(let e=0;e<80;e++){let e=!1;for(let t of i)a[t.i]+t.l<a[t.j]-1e-6&&(a[t.j]=a[t.i]+t.l,s[t.j]=s[t.i],e=!0),a[t.j]+t.l<a[t.i]-1e-6&&(a[t.i]=a[t.j]+t.l,s[t.i]=s[t.j],e=!0);if(!e)break}let c=[0,0,0,0];a.forEach((e,t)=>{e<1e8&&(c[s[t]]=Math.max(c[s[t]],e))});let u=[],d=[],f=[],p=[],m=0,h=w(5);for(let e of i){let t=Math.max(3,Math.ceil(e.l/.022)),n=a[e.i]>a[e.j],r=n?s[e.j]:s[e.i],i=Math.min(a[e.i],a[e.j]),o=.0095+h()*.0055,g=h()*9,_=t=>this.map([l(e.a[0],e.b[0],t),l(e.a[1],e.b[1],t)]);for(let a=0;a<=t;a++){let s=a/t,l=_(s),h=_(Math.min(1,s+.01)),v=_(Math.max(0,s-.01)),y=h.o[0]-v.o[0],b=h.o[1]-v.o[1],x=h.o[2]-v.o[2],S=Math.hypot(y,b,x)||1;y/=S,b/=S,x/=S;let C=l.n,w=b*C[2]-x*C[1],T=x*C[0]-y*C[2],E=y*C[1]-b*C[0],D=Math.min(s,1-s)*t,O=o*(1+.38*Math.sin(g+s*e.l*21)+.2*Math.sin(g*2+s*e.l*53))*(D<1?1.35:1),k=(i+(n?1-s:s)*e.l)/(c[r]||1);for(let e=0;e<5;e++){let t=(e/4-.5)*Math.PI,n=Math.sin(t)*O,i=Math.cos(t)*O*.52-.0015;u.push(l.o[0]+w*n+C[0]*i,l.o[1]+T*n+C[1]*i,l.o[2]+E*n+C[2]*i);let a=Math.cos(t),o=Math.sin(t);d.push(C[0]*a+w*o,C[1]*a+T*o,C[2]*a+E*o),f.push(k,r,e/4)}if(a<t)for(let e=0;e<4;e++){let t=m+a*5+e;p.push(t,t+5,t+1,t+1,t+5,t+6)}}m+=(t+1)*5}this.seams=o(this.gl,[{loc:0,size:3,data:new Float32Array(u)},{loc:1,size:3,data:new Float32Array(d)},{loc:2,size:3,data:new Float32Array(f)}],new Uint32Array(p))}simulate(){let e=this.n,t=this.frames,n=this.bake=new Float32Array(e*t*7),r=w(77),i=[Math.cos(le[3].a)*.4,2.2,Math.sin(le[3].a)*.4];for(let a=0;a<e;a++){let e=this.shards[a],o=[0,0,0],s=[0,0,0,1],c=[e.c[0]-i[0]*.25,e.c[1]-i[1],e.c[2]-i[2]*.25],l=Math.hypot(...c)||1,u=Math.hypot(e.c[0],e.c[2])||1,d=.9+r()*1.1,f=e.c[1]/P,p=[e.c[0]/u*d*(.55+.75*f)+c[0]/l*.3,c[1]/l*.5+.5+r()*1.1*f,e.c[2]/u*d*(.55+.75*f)+.15],m=[(r()-.5)*7,(r()-.5)*5,(r()-.5)*7],h=this.expired.indexOf(a);h>=0&&(p=[(h-1)*.62-e.c[0]*.25,.5+.2*h,.95-.2*Math.abs(h-1)],m=[2.2+h,.4,(h-1)*1.2]),a===0&&(p=[0,0,0],m=[0,0,0]);let g=e=>{let[t,n,r,i]=s,a=i*e[0]+n*e[2]-r*e[1],o=i*e[1]+r*e[0]-t*e[2],c=i*e[2]+t*e[1]-n*e[0],l=-t*e[0]-n*e[1]-r*e[2];return[a*i-l*t-o*r+c*n,o*i-l*n-c*t+a*r,c*i-l*r-a*n+o*t]},_=e.pts.map(t=>[t[0]-e.c[0],t[1]-e.c[1],t[2]-e.c[2]]),v=.028+.05*Math.max(..._.map(e=>Math.hypot(...e)))**2,y=this.dt/4;for(let r=0;r<t;r++){let i=(a*t+r)*7;if(n.set([o[0],o[1],o[2],s[0],s[1],s[2],s[3]],i),a!==0)for(let n=0;n<4;n++){p[1]-=9.8*.62*y;for(let e=0;e<3;e++)o[e]+=p[e]*y;let n=[m[0]*y*.5,m[1]*y*.5,m[2]*y*.5],[i,a,c,l]=s;s=[i+n[0]*l+n[1]*c-n[2]*a,a+n[1]*l+n[2]*i-n[0]*c,c+n[2]*l+n[0]*a-n[1]*i,l-n[0]*i-n[1]*a-n[2]*c];let u=Math.hypot(...s);s=s.map(e=>e/u);let d=0;for(let t of _){let n=g(t),r=e.c[1]+o[1]+n[1];if(r<0){d=Math.min(d,r);let e=p[1]+m[2]*n[0]-m[0]*n[2],t=p[0]+m[1]*n[2]-m[2]*n[1],i=p[2]+m[0]*n[1]-m[1]*n[0],a=Math.max(0,-e*1.22)*.32,o=-t*.1,s=-i*.1;p[1]+=a,p[0]+=o,p[2]+=s;let c=[n[1]*s-n[2]*a,n[2]*o-n[0]*s,n[0]*a-n[1]*o];for(let e=0;e<3;e++)m[e]+=c[e]*.045/v}}if(d<0){o[1]-=d*.75;for(let e=0;e<3;e++)m[e]*=.982;if(p[0]*=.988,p[2]*=.988,r>t*.6)for(let e=0;e<3;e++)m[e]*=.93,p[e]*=.95}let f=Math.hypot(...m);if(f>14)for(let e=0;e<3;e++)m[e]*=14/f}}}}arrange(){let t=this.frames,n=this.bake;for(let r=1;r<this.n;r++){let i=this.expired.indexOf(r),a=this.shards[r],o=(r*t+t-1)*7,s=a.c[0]+n[o],c=a.c[2]+n[o+2],l=s,d=c;i>=0?(l=e.L[i][0],d=e.L[i][1]):(c>1&&s>-3&&s<2.9&&(d=1-(c-1)*.55),s>1.2&&c>.4&&(l=s+.7),s<-.4&&c>.6&&(l=s-.5));for(let e=0;e<t;e++){let i=u(.12,.85,e/t),a=(r*t+e)*7;n[a]+=(l-s)*i,n[a+2]+=(d-c)*i}}}pose(t,n,r,i){let a=this.data,o=this.frames,s=this.bake,d=c(t/this.dt,0,o-1.001),f=Math.floor(d),p=d-f;for(let m=0;m<this.n;m++){let h=this.shards[m],g=(m*o+f)*7,_=g+7,v=l(s[g],s[_],p),y=l(s[g+1],s[_+1],p),b=l(s[g+2],s[_+2],p),x=[0,1,2,3].map(e=>l(s[g+3+e],s[_+3+e],p));if(this.portrait){let t=this.expired.indexOf(m);if(t>=0){let n=u(.12,.85,d/o);v+=(e.U[t][0]-e.L[t][0])*n,b+=(e.U[t][1]-e.L[t][1])*n}}if(n>0&&m){let e=this.expired.includes(m),t=c((n-(h.c[1]/P*.52+m*.618%1*.1))/.36);t=t*t*t*(t*(t*6-15)+10),e&&(t=0);let r=Math.sin(Math.PI*t)*(.35+.25*(m*.37%1)),i=Math.hypot(h.c[0],h.c[2])||1;v=v*(1-t)+h.c[0]/i*r,b=b*(1-t)+h.c[2]/i*r,y=y*(1-t)+r*.3;let a=x[3]<0?-1:1;x=[x[0]*a*(1-t),x[1]*a*(1-t),x[2]*a*(1-t),l(x[3]*a,1,t)]}let S=Math.hypot(...x)||1,C=(i?i[h.group]:r)*(t>0?0:1);C>0&&m&&(v+=h.c[0]*C*.012*(.4+m*.73%1),b+=h.c[2]*C*.012*(.4+m*.73%1),y+=(m*.31%1-.5)*C*.004);let w=m*4;a[w]=v,a[w+1]=y,a[w+2]=b,a[w+3]=h.group,a[384+w]=x[0]/S,a[384+w+1]=x[1]/S,a[384+w+2]=x[2]/S,a[384+w+3]=x[3]/S,a[768+w]=h.c[0],a[768+w+1]=h.c[1],a[768+w+2]=h.c[2],a[768+w+3]=this.expired.indexOf(m)}let m=this.gl;m.bindTexture(m.TEXTURE_2D,this.tex),m.texSubImage2D(m.TEXTURE_2D,0,0,0,96,4,m.RGBA,m.FLOAT,a)}extent(e){let t=this.data,n=e*4,r=this.shards[e],i=t[384+n],a=t[384+n+1],o=t[384+n+2],s=t[384+n+3];return r.pts.map(e=>{let c=e[0]-r.c[0],l=e[1]-r.c[1],u=e[2]-r.c[2],d=2*(a*u-o*l),f=2*(o*c-i*u),p=2*(i*l-a*c);return[r.c[0]+t[n]+c+s*d+a*p-o*f,r.c[1]+t[n+1]+l+s*f+o*d-i*p,r.c[2]+t[n+2]+u+s*p+i*f-a*d]})}},e=(e,t,n,r,i=[0,0],a=160)=>({shape:{outer:ee(e,a),th:(e,t)=>Math.min(n*(1+.6*Math.exp(-(e-r)*5)),t*.4),foot:t,floorY:r},poly:i,lip:0}),et=[e([[.43,.1],[.56,.14],[.88,.36],[1.16,.66],[1.29,.88],[1.3,.98],[1.345,1.08]],{r:.42,h:.1,w:.07},.055,.17),e([[.6,.06],[.76,.13],[.83,.3],[.86,.9],[.87,1.55],[.84,2.1],[.68,2.36],[.43,2.52],[.35,2.68],[.345,2.92],[.44,3.1]],{r:.59,h:.06,w:.08},.06,.16,[4,1]),e([[.45,.04],[.4,.09],[.25,.2],[.17,.4],[.19,.58],[.42,.78],[.67,1.06],[.8,1.5],[.885,2.05],[.985,2.62]],{r:.45,h:.04,w:.1},.045,.74),e([[.42,.06],[.6,.13],[.97,.46],[1.2,1.02],[1.19,1.58],[.95,2.1],[.58,2.42],[.37,2.62],[.315,2.92],[.32,3.28],[.365,3.42]],{r:.41,h:.06,w:.07},.05,.16),e([[.47,.1],[.62,.15],[.96,.38],[1.23,.74],[1.4,1.12],[1.49,1.46]],{r:.46,h:.1,w:.06},.034,.18),e([[.48,.06],[.62,.17],[.88,.56],[.95,1],[.82,1.46],[.53,1.8],[.32,2.04],[.245,2.4],[.23,2.96],[.25,3.26],[.31,3.4]],{r:.47,h:.06,w:.08},.05,.16,[8,1])],tt=(()=>{let e=w(17),t=new Float32Array(68);for(let n=0;n<17;n++)t[n*4]=n*2.39996+.5+(e()-.5)*.35,t[n*4+1]=.2+.62*Math.sqrt((n+.6)/17)+(e()-.5)*.05,t[n*4+2]=.85+e()*.4,t[n*4+3]=.05+e()*.032;return t})(),nt=[{x:.33,y:.775,a:0,l:[.14,-.16,.12,-.14],n:0},{x:.335,y:.8,a:-.1,l:[.62,.34,-.42,-.62],n:-.08},{x:.385,y:.6,a:-.6,l:[.95,.62,-.7,-1.05],n:-.12},{x:.455,y:.515,a:-.5,l:[.5,.12,-.45,-.85],n:.16},{x:.385,y:.665,a:.2,l:[-.25,-.6,.62,.3],n:.05}];function rt(e,t,n,r){e.save(),e.translate(t.x*n,t.y*r),e.rotate(t.a);let i=r*.375;e.scale(i,i),e.fillStyle=`#f00`,e.strokeStyle=`#f00`,e.lineCap=`round`,e.lineJoin=`round`;let a=(t,n,r,i)=>{let a=t+Math.sin(r)*.27,o=n+Math.cos(r)*.27,s=r+(i?-.42:.34)*Math.sign(r||1)*Math.min(1,Math.abs(r)*1.6),c=a+Math.sin(s)*.27,l=o+Math.cos(s)*.27;e.beginPath();let u=Math.cos(r),d=-Math.sin(r);e.moveTo(t-u*.075,n-d*.075),e.quadraticCurveTo(a-u*.03,o-d*.03,c-.014,l),e.lineTo(c+.03,l+.012),e.quadraticCurveTo(a+u*.026,o+d*.026,t+u*.075,n+d*.075),e.closePath(),e.fill()};a(-.37,.02,t.l[0],!0),a(-.27,.03,t.l[1],!0),a(.3,0,t.l[2],!1),a(.4,-.02,t.l[3],!1),e.beginPath(),e.moveTo(-.5,-.12),e.bezierCurveTo(-.34,-.27,-.06,-.2,.08,-.15),e.bezierCurveTo(.24,-.11,.34,-.2,.47,-.24),e.lineTo(.5,.02),e.bezierCurveTo(.38,.13,.24,.1,.08,.005),e.bezierCurveTo(-.08,-.04,-.2,.1,-.34,.12),e.bezierCurveTo(-.5,.12,-.56,0,-.5,-.12),e.fill(),e.beginPath(),e.moveTo(-.5,-.1),e.quadraticCurveTo(-.58,-.2,-.55,-.31),e.quadraticCurveTo(-.5,-.22,-.43,-.17),e.fill(),e.save(),e.translate(.42,-.14),e.rotate(t.n),e.beginPath(),e.moveTo(-.08,-.05),e.quadraticCurveTo(.06,-.24,.1,-.4),e.lineTo(.17,-.45),e.quadraticCurveTo(.29,-.42,.37,-.32),e.quadraticCurveTo(.36,-.28,.3,-.29),e.quadraticCurveTo(.23,-.29,.205,-.25),e.quadraticCurveTo(.16,-.08,.09,.12),e.closePath(),e.fill(),e.beginPath(),e.moveTo(.26,-.29),e.quadraticCurveTo(.27,-.21,.23,-.16),e.quadraticCurveTo(.21,-.23,.215,-.28),e.fill(),e.beginPath(),e.moveTo(.12,-.42),e.bezierCurveTo(.06,-.86,-.42,-.94,-.62,-.52),e.bezierCurveTo(-.4,-.8,-.06,-.74,.05,-.38),e.closePath(),e.fill(),e.beginPath(),e.moveTo(.17,-.45),e.bezierCurveTo(.14,-.98,-.38,-1.12,-.66,-.74),e.bezierCurveTo(-.36,-.98,.04,-.86,.1,-.43),e.closePath(),e.fill(),e.restore(),e.restore()}function it(e,t,n,r,i){e.save(),e.translate(t*n,r),e.fillStyle=`#f00`,e.strokeStyle=`#f00`,e.lineCap=`round`,e.beginPath(),e.moveTo(-r*.03,0),e.quadraticCurveTo(-r*.012,-r*.4,-r*.004,-r*.86),e.lineTo(r*.006,-r*.86),e.quadraticCurveTo(r*.014,-r*.4,r*.03,0),e.fill();for(let t=0;t<6;t++)for(let n of[-1,1]){if(n<0&&t===4&&i>0)continue;let a=-r*(.26+t*.115),o=r*(.235-t*.022);e.lineWidth=r*.011,e.beginPath(),e.moveTo(0,a),e.quadraticCurveTo(n*o*.55,a-o*.1,n*o,a-o*.62),e.stroke();for(let t=1;t<=4;t++){let i=t/4,s=n*o*(1.1*i-.1*i*i),c=a-o*(.62*i*i+0*i);e.save(),e.translate(s,c),e.rotate(n*(.7-i*.35)),e.beginPath(),e.ellipse(0,-r*.026,r*.0115,r*.031,0,0,7),e.fill(),e.restore()}}e.beginPath(),e.ellipse(0,-r*.9,r*.013,r*.045,0,0,7),e.fill(),e.restore()}var at={1:[`###`,`#..`],2:[`###`,`.#.`],3:[`###`,`..#`],4:[`.##`,`##.`],5:[`##`,`##`],6:[`##.`,`.##`],0:[`#`,`#`,`#`,`#`]},ot={1:`一左`,2:`一中`,3:`一右`,4:`二左`,5:`二中`,6:`二右`,0:`四竖`},st=e=>Array.from({length:e[0].length},(t,n)=>Array.from({length:e.length},(t,r)=>e[e.length-1-r][n]).join(``)),ct=[{ch:`诗`,n:8,id:1,rot:0,col:0,y:0,cl:[]},{ch:`酒`,n:10,id:3,rot:2,col:0,y:2,cl:[]},{ch:`趁`,n:12,id:5,rot:0,col:1,y:3,cl:[]},{ch:`年`,n:6,id:6,rot:1,col:3,y:0,cl:[1]},{ch:`华`,n:6,id:6,rot:1,col:3,y:1,cl:[1,2]}],lt=class{font;cv=document.createElement(`canvas`);c;rows=[];next=0;fall=null;flash=0;flashRows=[];dirty=!0;settle=0;onLand=null;onClear=null;constructor(e){this.font=e,this.cv.width=512,this.cv.height=1024,this.c=this.cv.getContext(`2d`)}reset(){this.rows=[],this.next=0,this.fall=null,this.flash=0,this.dirty=!0}drop(){if(this.fall||this.flash>0||this.next>=ct.length)return!1;let e=ct[this.next++],t=at[e.id];for(let n=0;n<e.rot;n++)t=st(t);let n=[];return t.forEach((r,i)=>[...r].forEach((r,a)=>{r===`#`&&n.push([e.col+a,t.length-1-i])})),this.fall={d:e,y:11,v:0,cells:n},this.dirty=!0,!0}tick(e){if(this.fall){let t=this.fall;if(t.v+=e*34,t.y-=t.v*e,t.y<=t.d.y){t.y=t.d.y;let e=t.cells[Math.floor(t.cells.length/2)];for(let[n,r]of t.cells){for(;this.rows.length<=r+t.d.y;)this.rows.push([null,null,null,null,null]);this.rows[r+t.d.y][n]={ch:t.d.ch,main:n===e[0]&&r===e[1],seed:n*7+r*13+t.d.n,y:0}}this.fall=null,this.onLand?.(t.d),t.d.cl.length&&(this.flash=1,this.flashRows=t.d.cl)}this.dirty=!0}else if(this.flash>0){if(this.flash-=e*2.4,this.flash<=0){let e=this.flashRows.length;this.rows=this.rows.filter((e,t)=>!this.flashRows.includes(t)),this.flashRows=[],this.onClear?.(e)}this.dirty=!0}}draw(){let e=this.c;e.globalCompositeOperation=`source-over`,e.fillStyle=`#000`,e.fillRect(0,0,512,1024),e.globalCompositeOperation=`lighter`,e.strokeStyle=`rgba(255,0,0,.30)`,e.lineWidth=2;for(let t=0;t<=5;t++)e.setLineDash([3,13]),e.beginPath(),e.moveTo(51+t*82,950),e.lineTo(51+t*82,60),e.stroke();e.setLineDash([]),e.strokeStyle=`rgba(255,0,0,.95)`,e.lineWidth=7,e.beginPath(),e.moveTo(35,956),e.quadraticCurveTo(256,962,477,955),e.stroke();let t=(t,n,r,i)=>{let a=51+t*82,o=950-(n+1)*82,s=w(r.seed*91+7),c=()=>(s()-.5)*7;e.globalAlpha=i,e.beginPath(),e.moveTo(a+6+c(),o+6+c()),e.lineTo(a+82-6+c(),o+6+c()),e.lineTo(a+82-6+c(),o+82-6+c()),e.lineTo(a+6+c(),o+82-6+c()),e.closePath();let l=e.createLinearGradient(a,o,a+82*(.4+s()*.6),o+82);l.addColorStop(0,`rgba(255,0,0,.62)`),l.addColorStop(.55,`rgba(255,0,0,.36)`),l.addColorStop(1,`rgba(255,0,0,.70)`),e.fillStyle=l,e.fill(),e.strokeStyle=`rgba(255,0,0,.75)`,e.lineWidth=4.5,e.stroke(),r.main&&(e.globalCompositeOperation=`source-over`,e.fillStyle=`#000`,e.globalAlpha=i*.92,e.beginPath(),e.arc(a+41,o+41,29.52,0,7),e.fill(),e.globalCompositeOperation=`lighter`,e.globalAlpha=i,e.fillStyle=`#f00`,e.font=`52px ${this.font()}`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(r.ch,a+41,o+41+3)),e.globalAlpha=1};if(this.rows.forEach((e,n)=>e.forEach((e,r)=>e&&t(r,n,e,this.flashRows.includes(n)?Math.max(0,.5+.5*Math.cos(this.flash*12))*Math.min(1,this.flash*2):1))),this.fall)for(let[e,n]of this.fall.cells){let r=this.fall.cells[Math.floor(this.fall.cells.length/2)];t(e,n+this.fall.y,{ch:this.fall.d.ch,main:e===r[0]&&n===r[1],seed:e*7+n*13+this.fall.d.n,y:0},1)}return this.dirty=!1,this.cv}},t=(e,t,n,r,i)=>({shape:{outer:ee(e,90),th:(e,t)=>Math.min(.026*(1+.9*Math.exp(-(e-.09)*12)),t*.4),foot:{r:t,h:e[0][1],w:.035},floorY:.085},tea:n,r,pos:[-3.05+i*1.04,1.52+.17*Math.cos(i*1.9)],lip:0}),I=[t([[.215,.045],[.335,.1],[.425,.235],[.455,.4],[.465,.515]],.21,.375,.432,0),t([[.2,.045],[.325,.09],[.4,.21],[.412,.35],[.492,.5]],.195,.355,.395,1),t([[.155,.055],[.205,.078],[.36,.262],[.545,.452]],.15,.325,.405,2),t([[.315,.035],[.378,.075],[.398,.22],[.398,.4],[.405,.555]],.31,.405,.37,3),t([[.225,.045],[.39,.115],[.485,.265],[.45,.43],[.392,.535]],.22,.375,.445,4)],L=[3.1,1.5],dt=24,en={absorb:[.735,.34,.345],thick:.56,body:[.66,.645,.61],rough:.125,crack:[.55,.35,0,.55],groove:1,spot:0,rim:.85,foot:1,scat:[.016,.029,.031],wrap:.42,mott:[0,0,0],mottAmt:0,crackScale:1},tn={absorb:[.7,.45,.86],thick:.66,body:[.6,.575,.53],rough:.1,crack:[0,0,0,0],groove:0,spot:0,rim:.3,foot:.6,scat:[.02,.026,.01],wrap:.4,mott:[0,0,0],mottAmt:0,crackScale:1},n=(e,t,n,r,i={})=>({absorb:e,thick:t,body:n,rough:r,crack:[0,0,0,0],groove:0,spot:0,rim:.12,foot:.8,scat:[.012,.012,.012],wrap:.35,mott:[0,0,0],mottAmt:0,crackScale:.6,...i}),rn=[n([.1,.92,2.6],.62,[.8,.72,.62],.1,{rim:0}),n([.42,1.15,2.7],.5,[.72,.62,.46],.09,{mott:[.05,.02,.01],mottAmt:.92}),n([1.1,.4,.7],.7,[.64,.63,.56],.085,{crack:[.5,.3,1,.35]}),n([4.2,4.6,4.2],.9,[.3,.27,.27],.075,{mott:[.42,.45,.5],mottAmt:1.85,rim:.5}),n([.92,1.52,1.1],1.02,[.52,.45,.46],.11,{rim:.3,spot:.5})],an={tianqing:{...en,groove:0,thick:.46,crack:[.4,.25,1,.4],foot:.8,crackScale:.55},mise:{...tn,thick:.6,foot:.8},yuebai:n([.46,.225,.165],.56,[.74,.735,.715],.11,{rim:.1}),jihong:n([.3,2.5,2.2],.74,[.7,.55,.5],.085,{rim:0}),yaobian:n([3.3,2.9,2],.82,[.3,.31,.36],.065,{mott:[.016,.045,.165],mottAmt:.72,rim:.45})},on=class{E;W={time:0,dt:.016,cam:{pos:[0,2,12],tgt:[0,1.7,0],fov:.45,sx:0,sy:0,roll:0},expo:1,ambT:[0,0,0],ambB:[0,0,0],shSoft:.03,shTgt:[0,1.4,0],shR:3.2,bgT:[0,0,0],bgB:[0,0,0],bgG:[0,0,0],bgGr:.1,bgP:[0,0,-1],bgFade:12,L:[0,1,2,3].map(()=>E([0,5,0],[1,0,0],[0,0,1],[0,0,0],0)),fire:0,fireTemp:0,planeY:0,fl:{wheel:0,kiln:0,cyc:0,wood:0,R:1.55,spin:0,refl:.6,wet:1,col:[.5,.5,.5],cont:[0,0,.5,.8]},gobo:[0,0,0,0],seat:[0,0,0,0],cups:new Float32Array(32),cloud:0,bloom:.05,vig:.6,grain:.02,ca:0,con:1.15,sat:1.1,black:0,tint:[1,1,1],fade:[0,0,0,0],sunD:[-.6,.6,.3],sunC:[1,1,1],sunK:0,sunX:0,dof:0,focus:10,spin:0,vel:0,fly:0,aud:0};gl;prof=new Float32Array(2048*dt);profTex;dayTex;crackTex;ampTex;ampB;lathe;latheMid;latheLo;quad;far=!1;clay={on:1,top:1,wet:1,coat:-9,lipY:P,spin:0,wob:0,mark:[0,.006,0,0],touch:[0,.1,0],heat:0,hot:[0,0,0]};vase={on:0,spin:0,heat:0,hot:[0,0,0],mat:{...en},mark:[0,.006,0,0],ring:[0,0,0,0],pos:[0,0,0],tilt:0,scale:1};kiln={on:0,heat:0,day:0,door:0,hole:.55,holeY:1.75,doorZ:5.2,flame:0,height:3.1,turb:1,hour:23,hi:0,grow:1};ember={n:0,size:.03,k:1,speed:1};dust={n:0,size:.012,k:0};ware={on:0,a:0,b:0,k:0,cut:0,dir:0,glow:0,spin:0,pos:[0,0,0],tilt:0};sh;shard={on:0,t:0,back:0,gaps:[0,0,0,0],flow:new Float32Array(4),glow:new Float32Array(4),crack:new Float32Array(4),patch:0,hl:0,spin:0,pos:[0,0,0]};lines={on:0,row:1,raw:0,draw:1,up:1,spin:0,step:.05,n:1,w:2.2,k:1,H:P,org:[0,0,0],sx:1.75,sy:1.2,cx:0,cy:1.2,ink:[1,.55,.22]};intro={t:0};clayCut=[0,0,0];tea={on:0,lift:new Float32Array(6),ripple:new Float32Array(6),spin:new Float32Array(6),steam:0,level:1};you={on:0,rise:9,k:1,spin:0,lift:0,flip:0,wet:1,cut:-9,glow:0,mark:0,h:.52,r:.42,mat:{...en,groove:0,thick:.46,crack:[0,0,0,0],foot:.8,crackScale:.6},foot:.2,pos:[L[0],0,L[1]],tea:0};signTex;youLip=.5;cupLip=[];zoe=0;zoeBase=0;faceOff=0;radar={sweep:0,lit:1,dim:-1,dimK:0,found:-1,pulse:0};board;nights={n:0,k:0};layers={e:0};omni={face:-1,k:0,all:0};artC;artG;stars=tt.slice();fontReady=!1;dent=new Float32Array(200);portraitShot=!1;constructor(e,t){this.gl=e,this.E=new D(e,t),this.profTex=ar(e,{w:512,h:dt,ifmt:e.RGBA32F,fmt:e.RGBA,type:e.FLOAT,min:e.NEAREST,mag:e.NEAREST});let n=new Float32Array(2048);for(let e=0;e<N.length;e++)n[e]=N[e];this.dayTex=ar(e,{w:2048,h:1,ifmt:e.R16F,fmt:e.RED,type:e.FLOAT,data:n,mips:!0}),this.ampTex=ar(e,{w:24,h:1,ifmt:e.R16F,fmt:e.RED,type:e.FLOAT,min:e.NEAREST,mag:e.NEAREST}),this.ampB=ar(e,{w:64,h:1,ifmt:e.RG16F,fmt:e.RG,type:e.FLOAT,wrapS:e.REPEAT});let r=(t,n)=>{let r=new Float32Array((t+1)*(n+1)*2),i=new Uint32Array(t*n*6),a=0;for(let e=0;e<=n;e++)for(let i=0;i<=t;i++)r[a++]=i/t,r[a++]=e/n;a=0;for(let e=0;e<n;e++)for(let n=0;n<t;n++){let r=e*(t+1)+n,o=r+1,s=r+t+1,c=s+1;i[a++]=r,i[a++]=s,i[a++]=o,i[a++]=o,i[a++]=s,i[a++]=c}return o(e,[{loc:0,size:2,data:r}],i)};this.lathe=t.mobile?r(128,300):r(192,420),this.latheMid=t.mobile?r(96,160):r(128,220),this.latheLo=r(64,100),this.quad=o(e,[{loc:0,size:2,data:new Float32Array([-1,-1,1,-1,-1,1,1,1])}],void 0,e.TRIANGLE_STRIP);let a=this.E;for(let e=1;e<=5;e++)a.add(`w`+e,`lathe.vert`,`ware.frag`,{KIND:e});a.add(`clay`,`lathe.vert`,`clay.frag`),a.add(`depth`,`lathe.vert`,`depth.frag`),a.add(`glaze`,`lathe.vert`,`glaze.frag`),a.add(`kiln`,`lathe.vert`,`kiln.frag`),a.add(`door`,`lathe.vert`,`door.frag`),a.add(`fire`,`full.vert`,`fire.frag`),a.add(`spark`,`spark.vert`,`spark.frag`),a.add(`shard`,`shard.vert`,`glaze.frag`,{SHARD:1}),a.add(`shardD`,`shard.vert`,`depth.frag`),a.add(`seam`,`seam.vert`,`seam.frag`),a.add(`gen`,`gen.vert`,`gen.frag`),a.add(`tea`,`lathe.vert`,`tea.frag`),a.add(`steam`,`steam.vert`,`steam.frag`),this.signTex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.signTex),e.texStorage2D(e.TEXTURE_2D,10,e.RGBA8,512,512),this.artParams(e.CLAMP_TO_EDGE),this.sh=new ue(e);let s=1024,c=new nn(e,`crack`,`full.vert`,`crack.frag`),l=i(e,s,s,e.RGBA8,{mips:!0,wrap:e.REPEAT});e.bindFramebuffer(e.FRAMEBUFFER,l.fbo),e.viewport(0,0,s,s),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),c.use(),a.tri(),e.bindTexture(e.TEXTURE_2D,l.tex),e.generateMipmap(e.TEXTURE_2D),t.anisoExt&&e.texParameterf(e.TEXTURE_2D,t.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,t.aniso),this.crackTex=l.tex,e.deleteFramebuffer(l.fbo),this.staticRows(),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),this.artG=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.artG),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,function(){let e=document.createElement(`canvas`);e.width=2560,e.height=512;let t=e.getContext(`2d`);t.fillStyle=`#000`,t.fillRect(0,0,2560,512);for(let e=0;e<5;e++)t.save(),t.beginPath(),t.translate(e*512,0),it(t,.83,512,512,+(e===3)),rt(t,nt[e],512,512),t.fillStyle=`#f00`,t.fillRect(0,503,513,9),t.restore();return e}()),e.generateMipmap(e.TEXTURE_2D),this.artParams(e.REPEAT),this.artC=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.artC),e.texStorage2D(e.TEXTURE_2D,8,e.RGBA8,2048,1024),this.artParams(e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),this.setYou([.4,.5,.35,.6,.42,.5,.3,.55]),this.board=new lt(()=>`"Zhuque", "Songti SC", serif`),this.paintVerse()}artParams(e){let t=this.gl;t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),this.E.caps.anisoExt&&t.texParameterf(t.TEXTURE_2D,this.E.caps.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,this.E.caps.aniso)}subArt(e,t,n=!0){let r=this.gl;r.bindTexture(r.TEXTURE_2D,this.artC),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!0),r.texSubImage2D(r.TEXTURE_2D,0,e,0,r.RGBA,r.UNSIGNED_BYTE,t),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),n&&r.generateMipmap(r.TEXTURE_2D)}paintVerse(){let e=function(e){let t=document.createElement(`canvas`);t.width=512,t.height=1024;let n=t.getContext(`2d`);return n.fillStyle=`#000`,n.fillRect(0,0,512,1024),n.globalCompositeOperation=`lighter`,n.fillStyle=`#f00`,n.textAlign=`center`,n.textBaseline=`middle`,n.font=`132px ${e}`,[...`诗酒趁年华`].forEach((e,t)=>n.fillText(e,300,150+t*158)),n.font=`44px ${e}`,[...`且将新火试新茶`].forEach((e,t)=>n.fillText(e,128,128+t*58)),n.fillStyle=`#0f0`,n.fillRect(92,640,74,118),n.globalCompositeOperation=`destination-out`,n.fillStyle=`#000`,n.font=`50px ${e}`,n.fillText(`崇`,129,672),n.fillText(`文`,129,726),n.globalCompositeOperation=`destination-over`,n.fillStyle=`#000`,n.fillRect(0,0,512,1024),t}(`"Zhuque", "Songti SC", serif`);this.subArt(0,e,!1),this.subArt(1024,e,!1),this.board.dirty=!0,this.subArt(512,this.board.draw(),!1),this.subArt(1536,this.board.cv)}rawRow(){let e=this.prof;for(let t=0;t<512;t++){let n=51+t/511*256,r=Math.min(306,Math.floor(n)),i=n-r,a=t=>e[2048+r*4+t]*(1-i)+e[2048+(r+1)*4+t]*i,o=a(1),s=Math.floor(o/P*(A/7)),c=0;for(let e=0;e<7;e++)c+=N[s*7+e]||0;let l=s*7<N.length?ae*Math.sqrt(c/7/2.42):a(0);e[34816+t*4]=l,e[34816+t*4+1]=o}this.upRow(17)}polyRow(e,t){let n=[0];for(let e=1;e<t.length;e++)n.push(n[e-1]+Math.hypot(t[e][0]-t[e-1][0],t[e][1]-t[e-1][1]));let r=n[n.length-1],i=0;for(let a=0;a<512;a++){let o=a/511*r;for(;i<t.length-2&&n[i+1]<o;)i++;let s=(o-n[i])/(n[i+1]-n[i]);this.prof.set([l(t[i][0],t[i+1][0],s),l(t[i][1],t[i+1][1],s),0,o],(e*512+a)*4)}this.upRow(e)}upRow(e){let t=this.gl;t.bindTexture(t.TEXTURE_2D,this.profTex),t.texSubImage2D(t.TEXTURE_2D,0,0,e,512,1,t.RGBA,t.FLOAT,this.prof,e*512*4)}row(e,t){let n=function(e,t){let n=t.outer,r=n.length,i=n[r-1],a=n[Math.max(0,r-4)],o=[];for(let e=r-1;e>=0;e--){let i=n[e],a=n[Math.max(0,e-1)],s=n[Math.min(r-1,e+1)],c=s[0]-a[0],l=s[1]-a[1],u=Math.hypot(c,l)||1;c/=u,l/=u;let d=t.th(i[1],i[0]),f=Math.max(.012,i[0]-l*d),p=i[1]+c*d;if(p<t.floorY)break;o.length&&p>o[o.length-1][1]+1e-4||o.push([f,p])}o.length<2&&o.push([Math.max(.02,i[0]-.05),t.floorY]);let s=o[0],c=(i[0]+s[0])/2,l=(i[1]+s[1])/2,u=(i[0]-s[0])/2,d=(i[1]-s[1])/2,f=Math.hypot(u,d),p=-d/(f||1),m=u/(f||1);p*(i[0]-a[0])+m*(i[1]-a[1])<0&&(p=-p,m=-m);let h=[];for(let e=0;e<=12;e++){let t=e/12*Math.PI;h.push([c+u*Math.cos(t)+p*f*Math.sin(t),l+d*Math.cos(t)+m*f*Math.sin(t)])}let g=t.foot,_=g.h*.72,v=o[o.length-1],y=Math.min(v[0]*.6,.16),b=[];for(let e=0;e<=8;e++){let t=e/8*Math.PI/2;b.push([v[0]-y*(1-Math.cos(t))-1e-4*e,+v[1]+y*.35*(1-Math.sin(t))-y*.35])}b.push([0,v[1]-y*.35]);let x=[[[0,_],[g.r-g.w-.02,_],[g.r-g.w,_*.75]],[[g.r-g.w,_*.75],[g.r-g.w+.006,.006],[g.r-g.w+.014,0],[g.r-.012,0],[g.r,.012],n[0]],n,h,o,b],S=0,C=0,w=_;for(let t=0;t<6;t++){let n=Math.round(O[t][0]*511),r=Math.round(O[t][1]*511),i=k(x[t],r-n+1);for(let a=n;a<=r;a++){let[o,s]=i[a-n];S+=Math.hypot(o-C,s-w),C=o,w=s;let c=a*4;e[c]=o,e[c+1]=s,e[c+2]=t===3?(a-n)/(r-n):+(t>3),e[c+3]=S}}return{lipY:l+m*f,top:i[1]}}(this.prof.subarray(e*512*4,(e+1)*512*4),t);return this.upRow(e),n}staticRows(){let e=this.vaseShape();this.vaseLip=this.row(1,e).lipY;let t=[];for(let e=0;e<=30;e++){let n=e/30*Math.PI/2;t.push([Math.sin(n)*5.9+.001,3.6+Math.cos(n)*2.6])}t.push([5.9,0]),this.polyRow(2,t),I.forEach((e,t)=>{this.cupLip[t]=this.row(10+t,e.shape).lipY}),this.polyRow(16,[[0,0],[1,0]]),this.rawRow(),et.forEach((e,t)=>{this.wareLip[t]=this.row(4+t,e.shape).lipY})}zero4=new Float32Array(4);wareLip=[];vaseLip=P;vaseShape(){let e=[];for(let t=0;t<220;t++){let n=.05+(P-.05)*(t/219);e.push([oe(n/P),n])}return{outer:e,th:(e,t)=>Math.min(l(.07,.05,u(0,.6,e)),t*.42),foot:{r:e[0][0]*.985,h:.05,w:.09},floorY:.2}}setDoor(e){this.polyRow(3,[[e*1.22,-.8],[e,-.02],[e+.03,0],[Math.max(e*1.7,e+.5),0],[18,0]])}buildClay(){let e=this.clay,t=P,n=c(e.top,.055,1),r=Math.max(n*t,.3),i=[],a=1-u(.05,.24,n);for(let e=0;e<150;e++){let o=.05+(r-.05)*(e/149),s=o/t,l=oe(s);l+=a*.17*Math.sqrt(c(1-(o/(r*1.15))**2));let d=s*(this.dent.length-1),f=Math.floor(d),p=d-f;l+=this.dent[f]*(1-p)+this.dent[Math.min(this.dent.length-1,f+1)]*p;let m=u(r-.16,r,o);l+=m*.02*(1-u(.9,1,n)),i.push([Math.max(.1,l),o])}let o=l(.2,.05,u(.05,.5,n));e.lipY=this.row(0,{outer:i,th:(e,t)=>Math.min(o*l(1.4,1,u(0,.6,e)),t*.42),foot:{r:i[0][0]*.985,h:.045,w:.09},floorY:Math.min(.2,r*.55)}).lipY}setFlames(e,t){let n=this.gl,r=new Float32Array(24),i=new Float32Array(128);for(let n=0;n<24;n++){let i=(n+5)%24;r[n]=M[i]/224*e*t(i)}for(let e=0;e<64;e++){let t=0,n=0,a=0,o=0;for(let i=0;i<24;i++){let s=Math.abs((e+.5)/64-i/24);s=Math.min(s,1-s);let c=Math.exp(-((s/.12)**2)),l=Math.exp(-((s/.028)**2));t+=c*r[i],n+=c,a+=l*r[i],o+=l}i[e*2]=t/n,i[e*2+1]=a/Math.max(o,.3)}n.bindTexture(n.TEXTURE_2D,this.ampTex),n.texSubImage2D(n.TEXTURE_2D,0,0,0,24,1,n.RED,n.FLOAT,r),n.bindTexture(n.TEXTURE_2D,this.ampB),n.texSubImage2D(n.TEXTURE_2D,0,0,0,64,1,n.RG,n.FLOAT,i)}bindLathe(e,t,n,r=n,i=0,a=[0,0,0,0],o=0){return e.t(`uProf`,6,this.profTex).f4(`uRow`,n,r,i,0).m4(`uModel`,t).f4(`uPoly`,...a).f4(`uWob`,o,this.W.time*9,o*.6,0),e}fireU(e){return e.t(`uAmpB`,10,this.ampB)}glazeU(e,t,n,r=0,i=[0,0,0],a=4.2){return this.E.common(e),e.t(`uDay`,0,this.dayTex).t(`uCrack`,1,this.crackTex).f4(`uGeo`,P,A/7,.0016,.0052).f4(`uGA`,...t.absorb,t.thick).f4(`uGB`,...t.body,t.rough).f4(`uGC`,...t.crack).f4(`uGD`,t.groove,t.spot,t.rim,t.foot).f4(`uGE`,...t.scat,t.wrap).f4(`uGF`,...t.mott,t.mottAmt).f4(`uGG`,n,r,t.crackScale,a).v3(`uHot`,i).f4(`uMark`,0,.006,0,0).f4(`uRing`,0,0,0,0).f4(`uCut`,0,0,0,0).f4(`uFac`,-1,0,0,0).f4(`uMk`,1,0,0,0).f(`uFine`,a<2?3:1).t(`uSign`,2,this.signTex),e}grid(e,t=!1,n=!1){return e!==`main`||t?this.latheLo:n?this.lathe:this.latheMid}opaque(e){let t=this.gl,n=this.E,r=this.clay,i=this.vase,a=this.kiln,o=e===`shadow`;if(r.on>.001){let i=this.bindLathe(n.P[o?`depth`:`clay`].use(),S([0,0,0],r.spin),0,0,0,[0,0,0,0],r.wob);o||(n.common(i),this.fireU(i),i.t(`uDay`,0,this.dayTex).f4(`uGeo`,P,A/7,.0016,.0052).f4(`uClay`,r.wet,r.coat,r.heat,r.lipY).f4(`uMark`,...r.mark).f4(`uTouch`,r.touch[0],r.touch[1],r.touch[2],0).v3(`uHot`,r.hot).f4(`uCut`,...this.clayCut,0)),s(t,this.grid(e))}if(i.on>.001){let r=this.bindLathe(n.P[o?`depth`:`glaze`].use(),S(i.pos,i.spin,i.scale,i.tilt),1);o||(this.fireU(r),this.glazeU(r,i.mat,this.vaseLip,i.heat,i.hot),r.f4(`uMark`,...i.mark).f4(`uRing`,...i.ring)),s(t,this.grid(e))}let l=this.ware;if(l.on>.001){let t=S(l.pos,l.spin,1,l.tilt);l.dir===0?this.drawWare(l.a,e,t,[0,0,0,0]):(this.drawWare(l.a,e,t,[l.cut,-1,l.glow,0]),this.drawWare(l.b,e,t,[l.cut,1,l.glow,0]))}if(this.tea.on>.001)for(let t=0;t<5;t++)this.drawCup(t,e);this.you.on>.001&&this.drawYou(e);let d=this.shard;if(d.on>.001){let r=S(d.pos,d.spin);(e===`main`||d.t>0)&&this.sh.pose(d.t,d.back,0,d.gaps);let a=(e,t,n)=>e.t(`uPose`,5,this.sh.tex).m4(`uModel`,r).f4(`uSh`,t,n,0,0),l=+(d.patch>.001);if(o)a(n.P.shardD.use(),0,0),s(t,this.sh.mesh);else{let e=n.P.shard.use();this.glazeU(e,i.mat,this.vaseLip),this.fireU(e);let o=c(d.t*6)*(1-u(.75,1,d.back));e.f4(`uPatch`,d.patch,0,o,0),a(e,0,+(d.back>.02||d.hl>0)),s(t,this.sh.mesh),(d.back>.02||d.hl>0)&&d.t>0&&(a(e,2,0),e.f4(`uPatch`,d.patch,d.hl,1,0),s(t,this.sh.mesh)),l&&(a(e,1,0),s(t,this.sh.mesh));let f=d.crack;f[0]+f[1]+f[2]+f[3]>0&&d.t<=0&&(n.common(n.P.seam.use()).m4(`uModel`,r).f4v(`uFlow`,f).f4v(`uGlow`,this.zero4).f(`uDark`,1).f(`uThin`,.0015),s(t,this.sh.seams));let p=d.flow;p[0]+p[1]+p[2]+p[3]>0&&(n.common(n.P.seam.use()).m4(`uModel`,r).f4v(`uFlow`,p).f4v(`uGlow`,d.glow).f(`uDark`,0).f(`uThin`,0),s(t,this.sh.seams))}}if(e===`main`&&a.on>.001){let e=this.bindLathe(n.P.kiln.use(),S([0,0,0]),2);n.common(e),this.fireU(e),e.f4(`uKl`,a.on,a.heat,a.day,0),s(t,this.lathe)}if(e===`main`&&a.door>.001){this.setDoor(a.hole);let e=this.bindLathe(n.P.door.use(),S([0,a.holeY,a.doorZ],0,1,Math.PI/2),3);n.common(e),this.fireU(e),e.f4(`uDo`,a.hole,a.door,a.doorZ,a.holeY),s(t,this.lathe)}}drawCup(e,t){let n=this.gl,r=this.E,i=I[e],a=this.tea,o=t===`shadow`,c=a.lift[e],l=S([i.pos[0],c,i.pos[1]],a.spin[e]),u=this.bindLathe(r.P[o?`depth`:`glaze`].use(),l,10+e);o||(this.glazeU(u,rn[e],this.cupLip[e],0,[0,0,0],1.5),this.fireU(u)),s(n,this.grid(t,this.far)),t===`main`&&a.level>.01&&this.drawTea(i.pos[0],c+.1+(i.tea-.1)*a.level,i.pos[1],i.r*(.62+.38*a.level),a.ripple[e])}drawTea(e,t,n,r,i){let a=this.bindLathe(this.E.P.tea.use(),S([e,t,n],0,r),16);this.E.common(a),a.f4(`uTe`,1,i,0,r).f3(`uTeC`,.2,.74,2.3),s(this.gl,this.latheLo)}youMatrix(){let e=this.you,t=e.h*.5,n=-e.flip*1.76,r=S([0,0,0],e.spin,e.k,n),i=t-r[5]*t,a=-(r[6]*t);return r[12]=e.pos[0],r[13]=e.pos[1]+e.lift+i,r[14]=e.pos[2]+a,r}drawYou(e){let t=this.gl,n=this.E,r=this.you,i=e===`shadow`,a=this.youMatrix();if(i){let e=c(r.rise/.6,.02,1);a[4]*=e,a[5]*=e,a[6]*=e,this.bindLathe(n.P.depth.use(),a,15),s(t,this.latheLo);return}let o=r.cut>-1&&r.cut<1.2;if(r.cut>=1.2||o){let i=this.bindLathe(n.P.clay.use(),a,15,15,0,[0,0,0,0],0);n.common(i),this.fireU(i),i.t(`uDay`,0,this.dayTex).f4(`uGeo`,.6,11,.0024,.004).f4(`uClay`,r.wet,-9,0,this.youLip).f4(`uMark`,0,.01,0,0).f4(`uTouch`,0,1,0,0).f3(`uHot`,0,0,0).f4(`uCut`,o?r.cut:r.rise,o||r.rise<1?-1:0,o?r.glow:.7,0),s(t,this.grid(e,this.far))}if(r.cut<1.2){let i=this.bindLathe(n.P.glaze.use(),a,15);this.glazeU(i,r.mat,this.youLip,0,[0,0,0],1.5),this.fireU(i),i.f4(`uCut`,r.cut,+!!o,r.glow,0).f4(`uMk`,r.foot-.04,r.mark,0,0),s(t,this.grid(e,this.far)),e===`main`&&r.tea>.01&&r.flip<.01&&this.drawTea(r.pos[0],r.lift+.1+(r.h*.72-.1)*r.tea,r.pos[2],r.r*.86,0)}}setYou(e,t=1){let n=this.you.h*Math.max(.24,t),r=[],i=e.length-1;for(let t=0;t<90;t++){let a=t/89,o=a*i,s=Math.floor(o),c=o-s,l=e[s]*(1-c)+e[Math.min(i,s+1)]*c,d=.262+.15*a**.55+.035*a,f=u(0,.14,a);r.push([d*(1+(l-.42)*.62*f),.045+(n-.045)*a])}this.you.r=r[65][0],this.you.foot=r[0][0]*.96,this.youLip=this.row(15,{outer:r,th:(e,t)=>Math.min(.027*(1+.9*Math.exp(-(e-.09)*12)),t*.4),foot:{r:this.you.foot,h:.045,w:.026},floorY:Math.min(.09,n*.5)}).lipY}you2d(e,t){let n=x(this.youMatrix()),r=C(n,e),i=C(n,[e[0]+t[0],e[1]+t[1],e[2]+t[2]]),a=i[1]-r[1];if(Math.abs(a)<1e-5)return null;let o=(.03-r[1])/a;if(o<0)return null;let s=this.you.foot-.04,c=(r[0]+(i[0]-r[0])*o)/s,l=(r[2]+(i[2]-r[2])*o)/s;return[c*.5+.5,.5-l*.5]}setSign(e){let t=this.gl;t.bindTexture(t.TEXTURE_2D,this.signTex),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,e),t.generateMipmap(t.TEXTURE_2D)}lipOf=e=>e<0?this.vaseLip:this.wareLip[e];rowOf=e=>e<0?1:4+e;drawWare(e,t,n,r){let i=this.gl,a=this.E,o=this.ware,c=t===`shadow`,u=o.a<0?[0,0]:et[o.a].poly,d=o.b<0?[0,0]:et[o.b].poly,f=l(this.lipOf(o.a),this.lipOf(o.b),o.k),p=[u[0]||d[0],u[1],d[0]||u[0],d[1]],m=u[1]>0||d[1]>0,h=e=>this.bindLathe(e,n,this.rowOf(o.a),this.rowOf(o.b),o.k,p);if(c){if(r[1]>0)return;h(a.P.depth.use()),s(i,this.latheLo);return}if(e<0||e===5){let n=h(a.P.glaze.use()),o=e<0?this.vase.mat:tn;this.glazeU(n,o,f),this.fireU(n),n.f4(`uCut`,...r).f4(`uFac`,this.omni.face,e===5?this.omni.k:0,e===5?this.omni.all:0,e===5?8:0),s(i,this.grid(t,!1,m));return}let g=h(a.P[`w`+(e+1)].use());a.common(g),g.f4(`uCut`,...r).f4(`uGG`,f,0,0,1);let _=this.W.time,v=this.radar;if(e===0&&(this.stars.set(tt),v.dim>=0&&(this.stars[v.dim*4+2]*=1-.93*v.dimK),g.f4(`uA`,v.sweep,v.lit,v.found,v.pulse).f4(`uB2`,1.31,0,0,0).f4v(`uSt`,this.stars),g.t(`uArt`,1,this.artG)),e===1&&(this.board.dirty&&this.subArt(512,this.board.draw()),g.f4(`uA`,.34,1.72,0,0).f4(`uB2`,2.2,.26,0,0).t(`uArt`,1,this.artC)),e===2&&g.f4(`uA`,1.28,.84,0,0).f4(`uB2`,5.5,.86,.86,2.3).t(`uArt`,1,this.artG),e===4&&g.f4(`uA`,this.nights.n,this.nights.k,.42,.225).f4(`uB2`,1.49,0,0,0).t(`uArt`,1,this.artG),e!==3){s(i,this.grid(t,!1,m));return}let y=this.layers.e;g.t(`uArt`,1,this.artG).f4(`uB2`,1.2,0,0,0);for(let e=0;e<3&&!(e&&t!==`main`);e++){let n=1+e*(.004+.17*y),r=S([o.pos[0],o.pos[1]-(n-1)*1.15*y,o.pos[2]],o.spin+e*.16*y,n,o.tilt);g.m4(`uModel`,r).f4(`uA`,e,y,_,e?.1*y:0),s(i,this.grid(t,!1,m))}}volume(e){let t=this.kiln;if(t.flame<=.002)return!1;let n=this.E;return n.common(n.P.fire.use()).t(`uDepth`,0,n.scene.depth).t(`uAmp`,1,this.ampTex).f4(`uFi`,t.flame,t.height,t.turb,t.hour-5).f4(`uFj`,2.45,0,t.hi,n.caps.mobile?26:44),n.tri(),!0}additive(){let e=this.gl,t=this.ember,n=this.dust,r=this.E.P.spark,i=this.lines;if(i.on>.001){let t=this.E.P.gen.use();e.bindVertexArray(null),t.t(`uProf`,6,this.profTex).f4(`uL0`,i.row,i.row===1?17:i.row,i.raw,i.n).f4(`uL1`,i.draw,i.up,i.spin,i.step).f4(`uL2`,i.sx,i.sy,i.cx,i.cy).f4(`uL3`,i.w*this.E.scale,i.k*i.on,i.H,0).v3(`uOrg`,i.org).v3(`uInk`,i.ink),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,1536,Math.max(1,Math.round(i.n)))}if(t.n>.5&&(r.use().f4(`uSk`,0,Math.round(t.n),t.size,t.k).f4(`uSl`,this.kiln.hour-5,2.45,t.speed,0),s(e,this.quad,Math.round(t.n))),this.tea.steam>.001){let t=this.E.common(this.E.P.steam.use());I.forEach((n,r)=>{t.f4(`uSt4`,n.pos[0],this.tea.lift[r]+n.tea,n.pos[1],this.tea.steam*(.75+.25*Math.sin(r*2.3))),s(e,this.quad)})}n.n>.5&&n.k>.001&&(r.use().f4(`uSk`,1,n.n,n.size,n.k).f4(`uSl`,0,this.W.focus,1,0),s(e,this.quad,n.n))}},sn=e=>{e=c(e,0,1.15);let t=2.5*u(.08,1,e)**1.35+.25*u(.1,.4,e);return[t,t*l(.045,.425,u(.08,1,e)),t*.095*e*e*e]},cn=e=>T(e,[[3,23],[3.2,23,`lin`],[3.32,24,`lin`],[3.42,25,`lin`],[3.52,26,`lin`],[3.6,27],[3.74,27],[3.82,28,`lin`],[3.9,29,`lin`],[3.98,30]]),ln=e=>{let t=Math.floor(e),n=e-t;return l(M[(t%24+24)%24],M[(t+1)%24],u(0,1,n))};function un(e,t,n){let r=e.W,i=e.clay,a=e.vase,o=e.kiln,s=n<.8;r.time,e.omni.all=0,e.layers.e=0,e.nights.k=0,r.gobo=[0,0,0,0];let f=te/A;i.top=t<1?T(t,[[0,1],[.26,1],[.94,.055,`out`]]):T(t,[[1,.055],[1.06,.06,`lin`],[1.84,f,`lin`],[1.95,1]]);let p=cn(t),m=T(t,[[2.95,0],[3.2,.3],[3.5,.74],[3.6,1],[3.74,1],[3.86,.62],[3.945,.33],[3.982,.05],[4,0]]),h=T(t,[[3.2,0],[3.44,1]]),_=T(t,[[3.5,0],[3.64,1],[3.8,1],[3.98,0]]),v=u(4.1,4.62,t),y=u(4.42,4.85,t);i.spin+=r.dt*(2.2*(1-u(2,2.4,t))+r.fly*(1-.6*u(2,2.6,t))),a.spin=i.spin,t>2.4&&(a.spin=i.spin+=r.dt*.1),i.wet=T(t,[[0,1],[2.02,1],[2.3,0]]),i.coat=t<2.12?-9:T(t,[[2.12,-.2],[2.52,4.2,`lin`]]),i.heat=m,i.hot=sn(m),i.on=+(t<3.66),a.on=1-i.on,a.heat=0,a.hot=sn(m),a.heat=m>0?Math.min(1,m*1.6)*.82:0,i.wob=T(t,[[.24,0],[.9,.012],[1.2,.004],[1.9,.0015],[2,0]]),a.mat={...en,crack:[.55,.35,T(t,[[4.5,0],[5,1,`lin`]]),.55]};let b=Math.max(i.top*P,.3),x=T(t,[[.34,0],[1,1],[1.8,1],[1.98,0]]),S=Math.PI/2+T(t,[[3.36,0],[3.6,2],[3.76,2],[3.98,3]])/24*Math.PI*2,C=s?l(13.6,10.4,x):l(12.5,6.6,x),w=l(1.62,s?b*.5:b*.8-.06,x),D=l(2.5,s?b*.5+2.9:b*.8+1.75,x),O=s?.52:.365,k=s?T(t,[[1.72,0],[1.86,1],[2.02,1],[2.14,0]]):0;C+=k*2.5;let ee=l(12.5,6.4,h);t>2.4&&(C=ee,w=l(T(t,[[2.4,1.62],[2.95,1.75]]),1.75,h),D=l(l(2.5,1.95,u(2.4,2.95,t)),1.7,h),O=l(O,s?1.05:.7,h)),C=l(C,8.8,_),D=l(D,5.9,_),w=l(w,1.35,_),t>3.98&&(u(3.98,4.12,t),C=12.5,D=2.2,w=1.7,O=s?.52:.365);let j=t>3.98?Math.PI/2:S;r.cam.pos=[Math.cos(j)*C,D,Math.sin(j)*C],r.cam.tgt=[0,w,0],r.cam.fov=O;let M=T(t,[[0,1],[.7,1],[.86,1.26],[1.1,1.2],[1.32,1],[2.45,1],[2.9,.92],[3.2,.92],[3.42,.62],[3.98,.62],[4,0],[4.42,0],[4.57,1.02]]);r.cam.sx=s?0:.36*M,r.cam.sy=s?T(t,[[0,.24],[.9,.32],[1.8,.32],[2,.24],[2.6,.2],[3.3,.24],[3.5,.22],[4,.16],[4.5,.24]])+k*.1:0;let N=1-u(2.35,2.75,t);r.expo=1,r.ambT=[.018*N,.021*N,.027*N],r.ambB=[.012*N,.0095*N,.0075*N],r.bgT=[.0035*N,.0036*N,.0042*N],r.bgB=[.006*N,.0052*N,.0046*N],r.bgG=[.03*N,.024*N,.02*N],r.bgGr=.012,r.bgP=[.02,-.02,-1],r.L[0]=E([-4.4,3.4,1.7],[.42,0,1],[.3,2.6,-.1],[13,12.6,12.2],N),r.L[1]=E([3.9,2.6,-3.4],[.22,0,.2],[0,2.6,0],[30,17,8.6],N),r.L[2]=E([.8,7.5,1],[1.8,0,0],[0,0,1.6],[.35,.4,.5],N),r.L[3]=E([0,5,0],[1,0,0],[0,0,1],[0,0,0],0),r.shSoft=.035,r.shR=3.1,r.shTgt=[0,1.5,0],Object.assign(r.fl,{wheel:1-u(2.5,2.8,t),kiln:u(2.5,2.8,t)*(1-u(3.98,4.06,t)),cyc:0,wood:0,spin:i.spin,refl:.8,R:1.5}),r.fl.cont=[0,0,.5,.75];let ne=T(t,[[2.55,0],[2.95,.75],[3.2,1],[3.45,.85],[3.6,1.25],[3.74,1.25],[3.86,.5],[3.98,0]]);o.on=u(2.5,2.7,t)*(1-u(3.96,4.02,t)),o.heat=m,o.flame=ne,o.hour=p,o.hi=T(t,[[3.4,0],[3.6,.8],[3.76,.8],[3.9,.4]]),e.setFlames(T(t,[[2.55,.1],[2.95,.8],[3.4,.9],[3.6,1],[3.76,1],[3.96,.15]])*(1+.16*r.aud),()=>1),r.fire=ne*.95,r.fireTemp=m,o.door=t>2.5?u(2.6,2.9,t):0,o.hole=T(t,[[2.5,9],[2.62,5],[2.92,.62]]),o.doorZ=T(t,[[3.2,5.2,`in`],[3.38,14]]),o.door=t<2.5||o.doorZ>C-.06?0:Math.max(o.door,.002);let re=t>2.8&&t<3.98?Math.round(ln(p)):0;if(e.ember.n=re,e.ember.k=Math.min(1,ne*1.2),e.ember.size=.03,e.ember.speed=1,t>3.98){let e=[.93,1,1.05],n=T(t,[[4.08,.006],[4.2,.035],[4.45,.25],[4.75,1.5]]);r.L[0]=E([T(t,[[4.08,-4.6],[4.45,-3.6],[4.8,-3.9]]),3+T(t,[[4.38,0],[4.52,.6]]),T(t,[[4.08,-1.6],[4.45,1.4],[4.8,3.2]])],[.55*n,0,.8*n],[.1,3,0],[T(t,[[4.08,0],[4.18,26],[4.75,8.2]]),0,0],+(t>4.081),u(4.55,4.8,t));let i=r.L[0].I[0];r.L[0].I=[i*e[0],i*e[1],i*e[2]],r.L[1]=E([4.4,3.1,-2.6],[.25,0,.5],[0,2.5,0],[7,7.6,8.4],u(4.3,4.6,t)),r.L[2]=E([0,7.5,.6],[2.6,0,0],[0,0,2.2],[1.7,1.9,2.05],y),r.bgT=g([.001,.0012,.0015],[.17,.262,.29],y),r.bgB=g([.0015,.0016,.002],[.5,.578,.565],y),r.bgG=g([.004,.005,.006],[.16,.15,.13],y),r.bgGr=l(.02,.1,y),r.bgP=[-.25,.12,-1],r.ambT=g([.002,.0024,.003],[.155,.185,.198],y),r.ambB=g([.001,.001,.0012],[.13,.138,.128],y),r.fl.kiln=1-u(3.98,4,t),r.fl.wheel=0,r.fl.cyc=u(3.98,4,t),r.fl.col=[.62,.66,.64],r.fl.refl=.5,r.bgFade=9,r.shSoft=.05}r.planeY=0,r.cloud=t>3.98?y:0,r.bloom=.06+(.1+.05*r.aud)*c(ne),r.vig=l(.55,.28,y),r.grain=l(.035,.018,y),r.con=l(1.2,1.12,y),r.sat=l(1.15,.92,y),e.dust.n=t<2.6?160:t>4.1?220:0,e.dust.k=t<2.6?N:(1-y)*v,r.focus=C,function(e,t,n){let r=e.W,i=e.lines,a=e.intro.t,o=+(a<5.3&&t<1.2),s=(e,t)=>u(e,t,a);if(!o)return i.on=0,e.clayCut=[0,0,0],1;let f=d(c((a-1.62)/.95)),p=Math.max(0,a-2.42);Object.assign(i,{on:1-s(3.7,4.7),row:1,H:P,org:[0,0,0],raw:1-s(1.5,2.5),draw:d(c((a-.05)/1.6)),up:f,sx:n?.8:1.72,sy:n?.75:1.05,cx:0,cy:n?1.3:1.05,w:l(2.6,1.5,s(2.4,3.2)),n:Math.round(l(1,84,s(2.42,3.3))),step:l(.004,.0748,s(2.42,3.5)),spin:5.2*p*p*.55+p*.8,k:l(1.15,.26,s(2.5,3.4)),ink:[1,.5,.17]}),e.clayCut=[l(-.25,4.3,s(2.85,4.05)),-1,1-s(3.6,4.1)],a>4.2&&(e.clayCut=[0,0,0]);let m=s(2.9,4.5);r.cam.sx*=s(1.5,2.7),r.cam.sy*=s(1.5,2.7);for(let e of r.L)e.on*=m;for(let e of[r.ambT,r.ambB,r.bgT,r.bgB,r.bgG])for(let t=0;t<3;t++)e[t]*=.12+.88*m;return e.dust.k*=m,r.bloom=.1,m}(e,t,s),t>=4.87&&t<11.13?function(e,t,n){let r=e.W,i=e.ware,a=n<.8,o=r.time,s=t-5;e.vase.on=0,e.clay.on=0,i.on=1;let d=Math.round(s),f=(s-d)/tr,p=c(Math.floor(s),0,5);if(Math.abs(f)<1&&d<=6){let e=(f+1)/2;i.a=d-1,i.b=d>5?-1:d,i.k=u(.12,.88,e),i.dir=1,i.cut=l(3.9,-.3,u(.05,.95,e)),i.glow=+Math.sin(Math.PI*c(e))}else i.a=i.b=p,i.k=0,i.dir=0,i.glow=0;let m=Math.abs(f)<1?u(-.9,.9,f):f<0?0:1,h=dn[c(d-1,0,5)],g=dn[c(d,0,5)],_=Math.abs(s-d)<=.13&&d>0&&d<6?er(h,g,m):dn[p],v=s-p,y=_.d,b=_.py,x=_.y,S=p===5?u(.3,.58,v)*(1-u(.86,.98,v)):0,C=l(1,.1,S),w=[11.8,14.6,12.8,14.9,12.9,14.6],D=Math.abs(s-d)<=.13&&d>0&&d<6?l(w[d-1],w[d],m):w[p];if(a){let e=D/y;b=x+(b-x)*e,y=D}let O=e=>e%2==0?1:-1,k=Math.abs(s-d)<=.13&&d>0&&d<6?l(O(d-1),O(d),m):O(p);y=l(y,9.5,S),b=l(b,a?17.5:11.6,S),x=l(x,1.2,S),r.cam.pos=[0,b,y*C],r.cam.tgt=[0,x,0],r.cam.fov=a?.52:_.fov,r.cam.sx=a?0:(.36+.03*S)*k,r.cam.sy=a?T(t,[[4.87,.24],[5.1,.42],[10.9,.42],[11.13,.2]]):0,i.pos=[0,0,0],i.tilt=0;let ee=Math.abs(f)<1.3?Math.exp(-f*f*1.4):0;r.bgT=_.bt,r.bgB=_.bb,r.bgG=_.bg,r.bgGr=.06,r.bgP=[k*.1,-.03,-1],r.ambT=_.at,r.ambB=_.ab,r.cloud=_.cloud,r.bgFade=9,r.L[0]=E(_.kc,_.ku,_.kv,_.k,1,_.lat),r.L[1]=E([4.2,2.6,-2.8],[.26,0,.4],[0,2.4,0],_.r),r.L[2]=E([0,7.6,.4],[2.4,0,0],[0,0,2],_.top),r.L[3]=E([0,5,0],[1,0,0],[0,0,1],[0,0,0],0),Object.assign(r.fl,{wheel:0,kiln:0,cyc:1,wood:0,refl:.55,col:_.fl}),r.fl.cont=[0,0,.45,.7],r.shTgt=[0,1.2,0],r.shSoft=.045,r.vig=_.vig,r.sat=_.sat,r.bloom=.06,r.grain=.022,r.con=1.15,r.fire=0,e.kiln.on=e.kiln.door=e.kiln.flame=0,e.ember.n=0,e.dust.n=0;let A=[.1,0,0,.12,.05,.1][p];if(p===2&&ee<.05)e.zoe+=r.dt*(6.4+r.vel*10),i.spin=Math.floor(e.zoe)*(Math.PI*2/5)+e.zoeBase;else if((p===1||p===3)&&ee<.05){e.faceOff=p===1?0:-.25;let t=Math.round((i.spin-e.faceOff)/(Math.PI*2))*Math.PI*2+e.faceOff+Math.sin(o*.35)*(p===1?.22:.4);i.spin+=(t-i.spin)*(1-Math.exp(-r.dt*3.2))}else if(p===5&&S>.02){let e=Math.PI/4,t=Math.round(i.spin/e)*e;i.spin+=(t-i.spin)*(1-Math.exp(-r.dt*6))}else i.spin+=r.dt*(A+ee*9+r.fly*.7),e.zoeBase=i.spin,e.zoe=0;e.radar.sweep=o*1.15,e.nights.k=p===4?u(.36,.44,v)*(1-u(.82,.885,v)):0,e.nights.n=p===4?T(v,[[.42,0],[.8,76,`lin`]]):0,r.gobo=[0,1.62,e.nights.n,e.nights.k],r.fl.spin=i.spin,e.layers.e=p===3?u(.34,.6,v)*(1-u(.8,.9,v)):0,e.omni.all=S}(e,t,n):(e.ware.on=0,e.ware.dir=0),t>=11.13?function(e,t,n){let r=e.W,i=e.shard,a=n<.8,o=r.time;e.vase.on=0,e.clay.on=0,i.on=1,e.sh.portrait=a;let s=nr.map(e=>t-e);i.t=T(t,[[11.74,0],[11.8,.3,`lin`],[12.02,.46,`lin`],[12.26,2.96]]),i.back=T(t,[[12.92,0],[13.42,1,`lin`]]),i.gaps=s.map(e=>T(e,[[0,0],[.012,1],[.05,.8]]));for(let e=0;e<4;e++)i.crack[e]=t<11.76?T(s[e],[[0,0],[.05,e===3?1:.62,`out`]]):0,i.flow[e]=T(t,[[13.34+e*.13,0],[13.5+e*.13,1,`lin`]]),i.glow[e]=T(t,[[13.36+e*.14,0],[13.42+e*.14,1],[13.5+e*.14,1],[13.56+e*.14,0]])*.5;i.patch=T(t,[[13.3,0],[13.46,1,`lin`]]),i.hl=T(t,[[12.24,0],[12.4,1],[12.86,1],[12.96,0]])*(.75+.25*Math.sin(o*2)),t<11.74?i.spin+=r.dt*(.1+r.fly*.35):t<13.3?i.spin+=(Math.round(i.spin/(Math.PI*2))*Math.PI*2-i.spin)*(1-Math.exp(-r.dt*9)):i.spin+=r.dt*(.05+r.fly*.25);let c=s.reduce((e,t,n)=>e+(t>0&&t<.03?(1-t/.03)*(n===3?1:.5):0),0),d=Math.sin(o*71)*c*.05,f=Math.cos(o*83)*c*.05,p=T(t,[[11.8,0],[12.25,1],[12.92,1],[13.35,0]]),m=T(t,[[13.4,0],[13.56,1]]),h=l(11.6,7.2,p),g=l(2.3,4.7,p),_=l(1.72,.12,p),v=l(0,1.05,p),y=l(.34,0,p);h=l(h,a?11.2:7.6,m),g=l(g,2,m),a&&(h=l(h,13.2,(1-p)*(1-m))),_=l(_,T(t,[[13.42,2.15],[13.56,1.2],[13.7,1.75],[13.84,2.45]]),m),y=l(y,.36,u(12.94,13.12,t)),r.cam.pos=[d,g+f,h+v*.6],r.cam.tgt=[d,_+f,v],r.cam.fov=a?.52:.365,r.cam.sx=a?0:y,r.cam.sy=a?l(l(.2,.26,p),.34,m):0;let b=T(t,[[11.1,1],[11.7,.75],[11.8,1],[12.3,1],[13,.8],[13.5,1]]);r.bgT=[.0075,.01,.0125],r.bgB=[.019,.0235,.026],r.bgG=[.03,.034,.034],r.bgGr=.05,r.bgP=[.12,-.02,-1],r.ambT=[.022,.028,.034],r.ambB=[.02,.019,.017],r.bgFade=9,r.cloud=0,r.L[0]=E([-3.9,4.4,2.7],[.5,0,.9],[.5,1.9,0],[10.5*b,10.2*b,9.6*b]),r.L[1]=E([4.1,2.7,-2.7],[.24,0,.36],[0,2.4,0],[15,10.4,6.4]),r.L[2]=E([0,7.4,.4],[2.2,0,0],[0,0,1.9],[.7,.75,.8]),r.L[3]=E([0,5,0],[1,0,0],[0,0,1],[0,0,0],0),Object.assign(r.fl,{wheel:0,kiln:0,cyc:1,wood:0,refl:.55,col:[.135,.15,.155]}),r.fl.cont=[0,0,.45,.7*(i.t>0?1-u(0,.5,i.t)+i.back:1)],r.shTgt=[0,1,.4],r.shR=3.6,r.shSoft=.04,r.vig=.55,r.sat=1.08,r.bloom=.07,r.grain=.028,r.con=1.18,r.fire=0,r.gobo=[0,0,0,0],e.vase.mat={...en,crack:[.55,.35,1,.55]},e.kiln.on=e.kiln.door=e.kiln.flame=0,e.ember.n=0,e.dust.n=160,e.dust.k=.8}(e,t,n):e.shard.on=0,t>=13.86?function(e,t,n){let r=e.W,i=n<.8;r.time;let a=e.shard,o=e.tea,s=e.you,d=u(13.9,14.06,t);e.shard.on=1,a.t=0,a.back=1,a.patch=1,a.hl=0;for(let e=0;e<4;e++)a.flow[e]=1,a.glow[e]*=1-d;o.on=+(t>13.98),o.steam=u(14.08,14.2,t)*.9,o.level=u(14.06,14.18,t),r.seat=[L[0],L[1],.235,o.on*(1-u(15.12,15.2,t))];let f=u(13.86,13.98,t),p=u(14,14.2,t),m=u(17,17.42,t),h=l(2.2*Math.max(1,n/1.7),i?.86:1.04,m),_=i?.85*m:0;I.forEach((e,t)=>{e.pos[0]=L[0]-(5-t)*h,e.pos[1]=ir[t]+(t&1)*_}),s.pos[2]=L[1]+_;let v=T(t,[...I.flatMap((e,t)=>[[rr(t)-.03,e.pos[0]],[rr(t)+.044,e.pos[0]]]),[14.9,L[0]]]),y=T(t,[[14,1],[14.17,0]]),b=[0,2,7.6],x=[0,2.45,0];b=g(b,i?[.3,3.2,9.4]:[.3,3.1,5.6],f),x=g(x,[0,3.35,0],f);let S=i?4.7:3.9,C=[v+.15,1.62,1.5+S],w=[v,.3,1.5];b=g(b,g([-.4,2.5,9.6],C,1-y),p),x=g(x,g([-.4,1.15,0],w,1-y),p);let D=u(15.02,15.2,t),O=T(t,[[15.8,0],[16.02,1],[16.92,1],[17.12,0]]),k=u(17,17.42,t);b=g(b,[L[0]+.05,1.18,L[1]+(i?4.3:3.5)],D),x=g(x,[L[0],.32,L[1]],D),b=g(b,[L[0],1.3,L[1]+(i?4.5:2.9)],O),x=g(x,[L[0],.92,L[1]],O),b=g(b,i?[.98,4.6,26.6]:[1,2.75,14.6],k),x=g(x,i?[.98,1.3,.4]:[1,1.42,0],k),r.cam.pos=b,r.cam.tgt=x,r.cam.fov=i?l(.52,.46,p):.365;let ee=l(.36,l(.3,.34,D),p)*(1-k);r.cam.sx=i?0:ee+k*.15,r.cam.sy=i?l(l(.34,.24,p),.4,O)*(1-k)+k*.46:k*.06;let A=e.lines,te=u(15,15.05,t)*(1-u(15.28,15.36,t));if(te>0){let e=u(15,15.12,t);Object.assign(A,{on:te,row:15,H:s.h+.02,org:[L[0]+(1-e)*1.6,0+(1-e)*.25,L[1]],raw:0,draw:1,up:1,w:l(2.6,1.5,e),n:Math.round(l(1,70,u(15.09,15.2,t))),step:l(.004,.0898,u(15.09,15.22,t)),spin:A.spin+r.dt*l(1.5,16,u(15.05,15.2,t)),k:l(1.3,.34,u(15.1,15.2,t)),ink:[1,.42,.12]})}s.on=+(t>15.12),s.rise=T(t,[[15.13,-.12],[15.3,.95,`lin`],[15.31,9,`hold`]]),s.lift=O*.62+0,s.flip=O,s.cut=T(t,[[15.46,1.25],[15.6,-1.2]]),s.glow=Math.sin(Math.PI*c((t-15.46)/.14)),s.wet=1,s.mark=1,s.tea=u(17.14,17.26,t),O<.02?s.spin+=r.dt*(T(t,[[15.12,13],[15.46,9],[15.66,.4]])+r.vel*3):s.spin+=(Math.round(s.spin/(Math.PI*2))*Math.PI*2-s.spin)*(1-Math.exp(-r.dt*8));for(let e=0;e<5;e++){let n=Math.exp(-(((t-rr(e))/.045)**2));o.lift[e]+=(n*0-o.lift[e])*.1,o.ripple[e]*=Math.exp(-r.dt*1.4),r.cups.set([I[e].pos[0],I[e].pos[1],I[e].shape.foot.r,o.on],e*4)}r.cups.set([L[0],s.pos[2],s.foot,s.on*(1-O)*c(s.rise/.25)],20),r.cups.set([0,0,.47,1],24);let j=(e,t)=>g(e,t,d);r.bgT=j(r.bgT,[.245,.225,.195]),r.bgB=j(r.bgB,[.35,.318,.27]),r.bgG=j(r.bgG,[.05,.045,.035]),r.ambT=j(r.ambT,[.12,.128,.14]),r.ambB=j(r.ambB,[.085,.068,.052]),r.sunD=[-.62,.5,.44],r.sunC=[4.6,3.75,2.75],r.sunK=d,r.sunX=-.15+T(t,[[14,.5],[17,-.3]]);let M=[-6.2,5,4.4];r.L[0]=E([l(r.L[0].C[0],M[0],d),l(r.L[0].C[1],M[1],d),l(r.L[0].C[2],M[2],d)],[.9,0,1.3],[.7,1.4,.3],j(r.L[0].I,[3.7,3.9,4.2]),1,.9*d),r.L[1]=E([4.6,2.9,-2.2],[.3,0,.6],[0,1.9,0],j(r.L[1].I,[2.6,2.5,2.4])),r.L[2]=E([0,7.4,.8],[2.4,0,0],[0,0,2],j(r.L[2].I,[.75,.8,.9])),r.shTgt=[l(l(0,v,p),.9,k),.7,.8],r.shR=l(4.1,3.4,p*(1-k)),r.shSoft=l(.04,.016,d),Object.assign(r.fl,{cyc:1-d,wood:d,refl:.55}),r.fl.cont[3]*=1-d,r.vig=l(.55,.34,d),r.sat=l(1.08,1.06,d),r.con=l(1.18,1.14,d),r.grain=l(.028,.02,d),r.bloom=.07,e.dust.n=200,e.dust.k=.5+d*1.4,e.vase.mat={...en,crack:[.55,.35,1,.55]},r.focus=Math.hypot(b[0]-x[0],b[1]-x[1],b[2]-x[2]),r.dof=6.5*p*(1-u(0,.6,k)),e.far=k>.35}(e,t,n):(e.tea.on=0,e.tea.steam=0,e.you.on=0,r.sunK=0,r.seat[3]=0,r.dof=0,r.cups.fill(0)),i.on&&e.buildClay()}var dn=[{d:6.2,y:.42,py:4.9,fov:.4,bt:[.0018,.0028,.0062],bb:[.004,.0068,.0145],bg:[.012,.024,.055],at:[.008,.012,.022],ab:[.004,.006,.01],kc:[-2.6,5.2,-2.6],ku:[.9,0,.5],kv:[0,.7,.9],k:[5.2,6,7.6],r:[1.1,1.9,4.2],top:[.12,.18,.34],fl:[.022,.032,.055],vig:.6,sat:1.15,lat:0,cloud:0},{d:11.4,y:1.55,py:2.1,fov:.365,bt:[.375,.325,.245],bb:[.585,.52,.41],bg:[.05,.045,.03],at:[.235,.235,.225],ab:[.17,.155,.13],kc:[-4.4,4.4,4.2],ku:[1.3,0,1.1],kv:[.5,1.8,0],k:[8.2,8,7.6],r:[3.4,3.4,3.5],top:[.9,.9,.88],fl:[.56,.5,.4],vig:.25,sat:1.05,lat:.85,cloud:0},{d:9.6,y:1.4,py:2.35,fov:.365,bt:[.115,.042,.016],bb:[.4,.175,.062],bg:[.18,.085,.03],at:[.1,.07,.05],ab:[.14,.075,.035],kc:[-4.2,4.6,2.8],ku:[.6,0,1],kv:[.4,2,0],k:[11.5,10.2,8.6],r:[13,7.6,3.6],top:[.5,.45,.4],fl:[.52,.27,.115],vig:.5,sat:1.15,lat:0,cloud:0},{d:11.6,y:1.62,py:2,fov:.365,bt:[.075,.255,.6],bb:[.46,.68,.84],bg:[.14,.12,.1],at:[.2,.24,.29],ab:[.17,.19,.17],kc:[-4.4,4.6,3.4],ku:[1.1,0,1.2],kv:[.5,1.9,0],k:[6.6,6.3,5.8],r:[4.4,4.5,4.8],top:[.9,.95,1],fl:[.58,.68,.72],vig:.25,sat:1.1,lat:0,cloud:1},{d:8.2,y:.66,py:2.7,fov:.4,bt:[.0042,.003,.0036],bb:[.0085,.0058,.005],bg:[.016,.01,.007],at:[.01,.01,.014],ab:[.008,.006,.005],kc:[-4.2,4.2,1.2],ku:[.5,0,.8],kv:[.4,1.8,0],k:[2.1,2.3,2.9],r:[.9,1.1,1.5],top:[.05,.05,.07],fl:[.16,.13,.11],vig:.6,sat:1.1,lat:0,cloud:0},{d:11.4,y:1.62,py:2.4,fov:.365,bt:[.115,.145,.085],bb:[.345,.385,.265],bg:[.1,.1,.06],at:[.12,.14,.11],ab:[.11,.12,.085],kc:[-4.3,4,3],ku:[.6,0,.9],kv:[.4,2.2,0],k:[9.6,9.4,8.8],r:[7.5,7.6,6.6],top:[.6,.64,.55],fl:[.4,.44,.31],vig:.35,sat:1.05,lat:0,cloud:0}],er=(e,t,n)=>{let r={};for(let i in e){let a=e[i],o=t[i];r[i]=Array.isArray(a)?g(a,o,n):l(a,o,n)}return r},tr=.13,nr=[11.27,11.42,11.57,11.74],rr=e=>14.2+e*.135,ir=I.map(e=>e.pos[1]),r=class{secs=[...document.querySelectorAll(`section[data-s]`)];top=[];hgt=[];beats=[];y=0;S=0;target=0;vel=0;fly=0;dir=1;vh=1;auto=!1;cut=0;jumping=!1;ly=0;carry=0;onAuto=()=>{};plain=!1;idle=0;constructor(){this.secs.forEach((e,t)=>e.querySelectorAll(`.beat`).forEach(e=>this.beats.push({el:e,pin:e.querySelector(`.pin`),sec:t,p:parseFloat(getComputedStyle(e).getPropertyValue(`--p`))||0,a:0,hold:0,live:!1,o:-1,f:e.classList.contains(`last`)?.08:e.classList.contains(`foot`)?.1:e.classList.contains(`hit`)?.115:e.classList.contains(`friend`)||e.classList.contains(`year`)?.17:.235}))),addEventListener(`resize`,()=>this.measure()),this.measure(),this.y=this.ly=scrollY,this.S=this.target=this.sOf(this.y);let e=()=>this.setAuto(!1);addEventListener(`wheel`,e,{passive:!0}),addEventListener(`touchstart`,e,{passive:!0}),addEventListener(`keydown`,t=>{[`ArrowDown`,`ArrowUp`,`PageDown`,`PageUp`,`Home`,`End`].includes(t.key)&&e()}),document.addEventListener(`click`,e=>{let t=e.target.closest?.(`a[href^="#"]`);if(!t||t.classList.contains(`skip`)||this.plain)return;let n=document.querySelector(t.getAttribute(`href`));n&&(e.preventDefault(),this.go(n.id))})}measure(){this.vh=innerHeight;let e=scrollY;this.secs.forEach((t,n)=>{let r=t.getBoundingClientRect();this.top[n]=r.top+e,this.hgt[n]=r.height});for(let e of this.beats)e.a=this.top[e.sec]+e.p*this.hgt[e.sec],e.hold=Math.max(0,e.el.offsetHeight-e.pin.offsetHeight)}sOf(e){let t=this.secs.length,n=0;for(;n<t-1&&e>=this.top[n+1];)n++;let r=n===t-1?this.vh:0;return n+c((e-this.top[n])/Math.max(1,this.hgt[n]-r),0,.99999)}yOf(e){let t=c(Math.floor(e),0,this.secs.length-1),n=t===this.secs.length-1?this.vh:0;return this.top[t]+(e-t)*(this.hgt[t]-n)}go(e){let t=this.secs.findIndex(t=>t.id===e);if(t<0)return;let n=this.beats.find(e=>e.sec===t&&e.p>.02),r=t===0?0:n?n.a+2:this.top[t]+2;this.setAuto(!1),Math.abs(r-scrollY)<this.vh*1.2?scrollTo({top:r,behavior:`smooth`}):(this.jumping=!0,setTimeout(()=>{scrollTo(0,r),this.S=this.target=this.sOf(r),this.ly=this.y=r,this.jumping=!1},230))}setAuto(e){e!==this.auto&&(this.auto=e,this.carry=0,this.onAuto(e))}tick(e){if(this.auto){this.carry+=e*this.vh*.142;let t=Math.floor(this.carry);t&&(this.carry-=t,scrollBy(0,t)),scrollY+this.vh>=document.documentElement.scrollHeight-2&&this.setAuto(!1)}this.y=scrollY;let t=this.y-this.ly;this.ly=this.y;let n=t/this.vh/Math.max(e,.004);this.vel+=(Math.min(1,Math.abs(n)/2.6)-this.vel)*(1-Math.exp(-e*(Math.abs(n)>.02?9:2.6))),t?(this.dir=Math.sign(t),this.idle=0):this.idle+=e,this.fly+=t/this.vh*5.2,this.fly*=Math.exp(-e*1.35),this.fly=c(this.fly,-15,22),this.cut+=(+!!this.jumping-this.cut)*(1-Math.exp(-e*(this.jumping?22:4.2))),this.target=this.sOf(this.y);let r=this.target-this.S;if(this.S+=r*(1-Math.exp(-e*8.5)),Math.abs(r)<1e-5&&(this.S=this.target),!this.plain)for(let e of this.beats){let t=this.vh*e.f,n=t*.2,r=this.y<e.a?e.a-this.y:this.y>e.a+e.hold?this.y-e.a-e.hold:0,i=r<t;if(i!==e.live&&(e.live=i,e.el.classList.toggle(`live`,i),e.el.inert=!i),!i){e.o=0;continue}let a=Math.round((1-u(n,t,r))*200)/200;a!==e.o&&(e.o=a,e.pin.style.setProperty(`--o`,String(a)),e.pin.style.setProperty(`--d`,this.y<e.a?`1`:`-1`))}}},or=class{dwell=new Float32Array(60);total=0;frozen=null;path=document.querySelector(`#wheel path`);dot=document.querySelector(`#wheel circle`);t=0;t0=Date.now();add(e,t){if(this.total+=t,e>=15)return;let n=c(Math.floor(e/15*60),0,59);this.dwell[n]=Math.min(60,this.dwell[n]+t)}curve(){let e=Array.from(this.dwell,e=>1-Math.exp(-e/4.2)).slice();for(let t=0;t<3;t++)e=e.map((t,n)=>(e[Math.max(0,n-1)]+2*t+e[Math.min(59,n+1)])/4);return e}shape(){let e=this.curve();for(let t=0;t<5;t++)e=e.map((t,n)=>(e[Math.max(0,n-1)]+2*t+e[Math.min(59,n+1)])/4);let t=Math.min(...e),n=Math.max(...e),r=n-t>.05?1/Math.max(.35,n-t):0;return e.map(e=>c(r?(e-t)*r*.86+.06:.42))}draw(e,t,n,r){if(this.t+=t,this.t<.045)return;this.t=0;let i=this.curve(),a=Math.min(60,e/15*60),o=r*.52,s=r-9,l=`M${s} 0`,u=e=>s-(i[c(e,0,59)]||0)*o,d=e=>e/60*(15/18)*n;for(let e=0;e<Math.floor(a);e++){let t=d(e+.5),n=d(e+1.5);l+=`Q${u(e).toFixed(1)} ${t.toFixed(1)} ${((u(e)+u(e+1))/2).toFixed(1)} ${((t+n)/2).toFixed(1)}`}let f=Math.min(1,e/18)*n;e>15&&(l+=`L${s} ${f.toFixed(1)}`),this.path.setAttribute(`d`,l);let p=l.match(/([\d.-]+) ([\d.-]+)$/);p&&(this.dot.setAttribute(`cx`,p[1]),this.dot.setAttribute(`cy`,p[2]))}get minutes(){let e=Math.max(1,Math.round((Date.now()-this.t0)/1e3));return e<60?`${e} 秒`:e<3600?`${Math.floor(e/60)} 分 ${e%60} 秒`:`${Math.floor(e/3600)} 小时 ${Math.floor(e%3600/60)} 分`}},sr=new Float32Array(16);function cr(e,t,n){x(e.E.vp,sr);let r=C(sr,[t,n,1]),i=[r[0]/r[3],r[1]/r[3],r[2]/r[3]],a=e.W.cam.pos;return{o:a,d:h(f(i,a))}}function R(e,t,n,r){let i=C(e.E.vp,t);return[(i[0]/i[3]*.5+.5)*n,(.5-i[1]/i[3]*.5)*r,i[3]]}function lr(e,t,n,r,i){let{o:a,d:o}=cr(e,n,r),s=o[0]*o[0]+o[2]*o[2],c=a[0]*o[0]+a[2]*o[2],l=a[0]*a[0]+a[2]*a[2]-1.7*1.7,u=c*c-s*l;if(u<0)return null;let d=Math.sqrt(u),f=Math.max(0,(-c-d)/s),p=(-c+d)/s,m=f,h=n=>{let r=a[0]+o[0]*n,i=a[1]+o[1]*n,s=a[2]+o[2]*n;if(i<0)return!1;let c=function(e,t,n){let r=e.prof,i=t*512*4,a=51,o=307;if(n<=r[i+a*4+1])return r[i+a*4];if(n>=r[i+o*4+1])return-1;for(;o-a>1;){let e=a+o>>1;r[i+e*4+1]<=n?a=e:o=e}let s=r[i+a*4+1],c=r[i+o*4+1],l=(n-s)/(c-s||1);return r[i+a*4]*(1-l)+r[i+o*4]*l}(e,t,i);return c>0&&r*r+s*s<c*c};for(let e=1;e<=90;e++){let t=f+(p-f)*e/90;if(h(t)){let e=m,n=t;for(let t=0;t<9;t++){let t=(e+n)/2;h(t)?n=t:e=t}let r=[a[0]+o[0]*n,a[1]+o[1]*n,a[2]+o[2]*n],s=(Math.atan2(r[2],r[0])+i)/(Math.PI*2);return s-=Math.floor(s),{p:r,u:s}}m=t}return null}function ur(e,t){let n=t*512*4,r=t=>[e[n+t*4],e[n+t*4+1]],i=0,a=0;for(let t=0;t<512;t++)i=Math.max(i,e[n+t*4+1]),a=Math.max(a,e[n+t*4]);let o=60/Math.max(i,a*1.1),s=e=>(a*o+e*o).toFixed(1),c=e=>((i-e)*o).toFixed(1),l=``,u=``;for(let e=0;e<512;e+=3){let[t,n]=r(e);l+=`${e?`L`:`M`}${s(-t)} ${c(n)}`}for(let e=25;e<330;e+=3){let[t,n]=r(e);u+=`${e>25?`L`:`M`}${s(t)} ${c(n)}`}let d=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);d.setAttribute(`viewBox`,`0 0 ${(a*2*o).toFixed(1)} ${(i*o).toFixed(1)}`),d.setAttribute(`aria-hidden`,`true`);let[f]=r(25);return d.innerHTML=`<path class="cut" d="${l}Z"/><path d="${u}M${s(0)} 0V${c(0)}M${s(0)} ${c(0)}H${s(f)}M${s(0)} ${c(i*.995)}H${s(r(318)[0])}"/>`,d}var dr=[{id:`ruler`,short:`从「最强解题手」到「造尺者」`,hit:`奈特`,year:`1921`,title:`从「最强解题手」到「造尺者」：为什么凡是能写出评分表的赛道，超额利润都正在归零`,field:`制度经济学 × 经济社会学 × 资本定价权`,date:`2026-12-23`,min:9},{id:`legibility`,short:`清晰化的陷阱`,hit:`斯科特`,year:`1998`,title:`清晰化的陷阱：为什么把系统看得越清楚、把小火掐得越死，崩溃反而来得越猛？`,field:`政治人类学 × 森林生态学 × 控制论`,date:`2026-12-23`,min:11},{id:`cheapness`,short:`廉价的诅咒`,hit:`扎哈维`,year:`1975`,title:`廉价的诅咒：为什么当生产成本跌向零，“丝滑与省力”反而正在摧毁信任？`,field:`演化生物学 × 信息经济学 × 战略博弈论`,date:`2026-12-23`,min:10},{id:`belt`,short:`保护带的幻觉`,hit:`拉卡托斯`,year:`1970`,title:`保护带的幻觉：为什么证据越齐、复盘越细，聪明人反而越难察觉前提已死？`,field:`科学哲学 × 情报分析学 × 认知心理学`,date:`2026-12-24`,min:10}],ei=(function(){let e=typeof document<`u`&&document.createElement(`link`).relList;return e&&e.supports&&e.supports(`modulepreload`)?`modulepreload`:`preload`})(),ti={},ni={},ri=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},ii=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return ri(ti,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?ni[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:ei,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete ni[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(ni[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},ai=(e,t)=>`<a href="https://${e}" target="_blank" rel="noopener noreferrer">${t}</a>`,z=e=>ai(`github.com/hanshou101/`+e,e),B=(e,t,n=``)=>`<li><b>${e}</b><span>${t}</span>${n?`<em>${n}</em>`:``}</li>`,V=(e,t,n)=>`<section><h3>${e}${t?`<small>${t}</small>`:``}</h3>${n}</section>`,oi=null,si={open:()=>{},close:()=>{}};function ci(e){oi=document.activeElement,e.hidden=!1,e.scrollTop=0,document.documentElement.style.overflow=`hidden`,document.querySelector(`main`).inert=!0,document.getElementById(`hud`).inert=!0,si.open(),e.querySelector(`.close`).addEventListener(`click`,()=>li(e),{once:!0}),e.querySelector(`.close`).focus({preventScroll:!0})}function li(e){e.hidden=!0,document.documentElement.style.overflow=``,document.querySelector(`main`).inert=!1,document.getElementById(`hud`).inert=!1,si.close(),oi?.focus({preventScroll:!0})}async function ui(e){let t=document.getElementById(`reader`),n=dr[e],r=dr[(e+1)%dr.length],{HTML:i}=await ii(async()=>{let{HTML:e}=await import(`./articles-DAF9YwVv.js`);return{HTML:e}},[],import.meta.url),a=i[e].match(/<h2[^>]*>二、个人自省<\/h2>([\s\S]*?)<hr>/)?.[1]??``;t.innerHTML=`<button class="close" type="button">合上</button><article class="in"><header><h1>${n.title}</h1><p>${n.field}　${n.date.replace(/-/g,`.`)}　约 ${n.min} 分钟</p></header>${a?`<aside class="self"><h2>先说我自己</h2>${a}</aside>`:``}${i[e]}<button class="next" type="button"><small>下一道金线</small>${r.short}</button></article>`,t.querySelector(`.next`).addEventListener(`click`,()=>void ui((e+1)%dr.length)),t.hidden?ci(t):(t.scrollTop=0,t.querySelector(`.close`).addEventListener(`click`,()=>li(t),{once:!0}),t.querySelector(`.close`).focus({preventScroll:!0}))}var di=`https://site-api.geeksuper.top`,ea=!1,ta=!1,na=0,ra=null,ia=new Map;function aa(e,t=!1,n,r=7e3){if(ea&&!t||!navigator.onLine)return Promise.resolve(null);ra||(ra=new Worker(new URL(new URL(`api.worker-U-nQS0VW.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),ra.onmessage=e=>{let t=ia.get(e.data.id);ia.delete(e.data.id),ea=!e.data.r,ta||=!!e.data.r,t?.(e.data.r)},ra.onerror=e=>{e.preventDefault(),ea=!0,ia.forEach(e=>e(null)),ia.clear()});let i=++na;return new Promise(a=>{ia.set(i,a),ra.postMessage({id:i,url:di+e,post:t,body:n,ms:r})})}var oa=()=>aa(`/api/guestbook?limit=30&offset=0`),sa=e=>{!ta||ea||!navigator.onLine||e<3||fetch(di+`/api/stay`,{method:`POST`,headers:{"Content-Type":`application/json`},body:JSON.stringify({seconds:Math.min(3600,Math.round(e))}),keepalive:!0,credentials:`omit`}).catch(()=>{})},H=e=>document.querySelector(e),ca=document.documentElement,U=H(`#gl`),la=matchMedia(`(prefers-reduced-motion: reduce)`).matches,ua=matchMedia(`(pointer: coarse)`).matches;document.getElementById(`depot-open`).addEventListener(`click`,function(){let e=document.getElementById(`depot`);e.firstElementChild||(e.innerHTML=`<button class="close" type="button">关上</button><div class="in"><h2>库房</h2><p>没摆上台面的都在这儿，按来路登记。哪件是自己做的，哪件是接手养着的，哪件是跟人合作的，分开写。</p>
${V(`在线的`,`点开就能用`,`<ul>${B(ai(`anti-ota-bench.vercel.app/`,`降智雷达`),`三轨防背题的每日统考、粘贴验伤、鸽巢矩阵与沃森四卡的本地真值、双模型对打，外加 17 个查降智的站`,`2026.12`)}${B(ai(`hanshou101.github.io/biluo/`,`笔落方块`),`古诗词 × 俄罗斯方块。练习、标准、盲算、心算四档，还有闭着眼听的「游心」`,`2026.11`)}${B(ai(`hanshou101.github.io/hekaya/`,`HekayaTV`),`面向中东、北非、拉美的 AI 短剧全流程工作台`,`2026.07`)}${B(ai(`wind-passes-by-code2video.vercel.app/`,`风经过的地方`),`代码动画的互动解剖展馆。原提示词与动画代码：LINUX DO #3349216 · Cat3795（周同学）；源码解析、本机复现与展馆：严崇文`,`共同署名`)}</ul>`)}
${V(`自己的开源`,``,`<ul>${B(z(`omni-assistant-win`),`万能助手，Windows 原生的跨软件超级面板`,`Rust`)}${B(z(`Obsidian_PublicGitHubShare_InsteadOf_FeiShu`),`分形上下文的方法论，用公开仓库代替飞书分享文档`,`Python`)}${B(z(`proof-before-pay`),`没有交付凭证就不付款的应付代理，PayPal AI Hackathon`,`TypeScript`)}${B(z(`dinner-tower`),`按上菜时间倒排每道菜，Amazon Alexa+ Hackathon`,`TypeScript`)}${B(z(`echo-mcp-apps-sim`),`在网页里模拟 Echo Show，用来测 MCP 服务`,`TypeScript`)}${B(z(`codex-fast-patch-kit`),`macOS 版 Codex.app 的 fast 模式研究。2026.08 已归零，仓库留着`,`4 ★`)}</ul>`)}
${V(`接手养着的`,`原作另有其人，我在维护这几个分支`,`<ul>${B(z(`Easy-Git-Maintained`),`在 Obsidian 里管版本，独立维护版`)}${B(z(`obsidian-git-Maintained`),`深修了安卓后台断网和 Capacitor 时序`)}${B(z(`note-refactor-Maintained`),`拆分笔记，换成现代的 Vite 构建`)}</ul>`)}
${V(`合作的`,`我是共创者，作者是 Forrest`,`<ul>${B(ai(`github.com/ILoveBingLu/P2PCLI`,`P2PCLI`),`端到端加密的远控与跨机开发工具。远控系统键、IPv6 双层体检、自建与好友中继、文件树拖放、九平台 CI 试打包，三波打磨，公开合入 16 个 PR（2026-12-24 查）`)}</ul>`)}
${V(`同一个念头，捏了九遍`,`2018 到 2026，九个仓库，都想把人生写成一套能跑的系统`,`<ul>${B(`YCW-s_Auto_Life_Game`,`把人生的抉择全部汇聚为一个主干的游戏，若人在则游戏在，人的更新对应版本的更新`,`2018`)}${B(`YCW-s_Life_Before_2018.04.02`,`记录一些快速成长的三观`,`2018`)}${B(`The_Game_Of_Life`,`关于生命的游戏`,`2018`)}${B(`MyStepByStepLife`,`一步又一步，似蜗牛`,`2020`)}${B(`memorial`,`人生、思想、经历，备忘录`,`2020`)}${B(`life-task-system`,`人生任务系统`,`2026`)}${B(`dao-logos-site`,`循环道统`,`2026`)}${B(`all-human-company-site`,`全人公司`,`2026`)}${B(`《知元纪》`,`不是一个文档库，是一套在跑的人生操作系统。驾驶舱不是比喻，仪表盘是自己写的，还配了六款自研的 Obsidian 插件`,`2026`)}</ul>`)}
${V(`还在窑里`,`都没做完，只说做到哪儿`,`<ul>${B(`跨机多代理协同`,`多台 Mac、Windows 和云节点编成一队。开工先灌上下文，收工必须真机验真`)}${B(`《棋逢对手》`,`13×13 围棋。KataGo 超人主网配人类先验双网，默认让你七成半险胜；真下出大勺子，照样反杀`)}${B(`ICPC × 华为 2026 全球算法挑战赛`,`演化了 12 代 C++ 多智能体路由求解器。6,607 人里第 880 名，没进奖牌线`)}${B(`《千里目 · AI 脉搏》`,`浏览器新标签页里的资讯雷达，分栏随便拖，资讯源可插拔`)}${B(`多市场量化`,`WorldQuant 挖了一百多轮因子，现在做 A 股、港股、美股的形态选股台。量化小学生，如实说`)}${B(`离线审计工具链`,`零依赖的离线初审，报告自动对账；另一头在云端 L4 上自托管开源模型，实测 64.5 tok/s`)}${B(`AI 视频工坊与三臂盲评`,`Blender 光影短片、纯代码音画；同一道题三种写法盲着评，长出一部实验小说《重生 AI 前夜》`)}${B(`《大衍》`,`用 Common Lisp 搭一个修仙版的矮人要塞，等它自己涌现故事`,`原型`)}${B(`摄像头体感健身 RPG`,`MediaPipe 姿态识别，什么都不用穿戴，对着电脑练`,`原型`)}</ul>`)}
${V(`清台`,`94 条赛道：工业与文创 36，软硬件黑客松 22，AIGC 14，量子算法 5 条以上。下面是最跨界的十件`,`<ul>${B(`《魔数》`,`invsqrt 量子电路压到 258 比特、7,193 个 Toffoli，总成本 −7.35%，3,133,452 组输入在官方验证器上全部通过`,`Kaggle · Google Quantum AI`)}${B(`《25°》`,`全球 22 城高温夜的数据故事`,`The Pudding Cup 2026`)}${B(`《一叠青》`,`一人份温茶器，注子、温碗、盏，三件由同一条母线转出来`,`2026 芜湖繁昌窑`)}${B(`《望楼》`,`中山南路刘胜裕总行历史建筑的光影投影叙事`,`2026 海丝泉州`)}${B(`《潮耳》`,`便宜到可以密集布设的沿海声学浮标`,`「越来越好」国际设计大赛 BDA`)}${B(`《冰裂纹》`,`1080P 漫画风叙事漫剧`,`咪咕 · 南通崇川`)}${B(`《赋格 FUGUE》`,`「蛰变」复调协奏，女包三件系列`,`第二十七届真皮标志杯`)}${B(`《它不跑》`,`18 张牌，装进钱包的恐怖博弈桌游`,`Button Shy Games`)}${B(`《总机》`,`一部关于断线的生成式短片`,`第三届 Artefact AI Film Festival`)}${B(`Proof Before Pay 与 Dinner Tower`,`一个管付款凭证，一个管上菜时间，都开源了`,`PayPal · Amazon Alexa+`)}</ul>`)}
${V(`古法的底子`,`没有 AI 兜底的那些年`,`<dl><div><dt>十五场护网重保</dt><dd>国家级、省市级都有，至今未丢一分，其中一次任裁判组</dd></div><div><dt>十一个行业代码审计项目</dt><dd>股份制银行、央企数科总部、省级农信、头部手机厂商</dd></div><div><dt>交易所核心系统</dt><dd>二进制与协议层的安全测试</dd></div><div><dt>自建 CodeQL 规则库</dt><dd>和四代审计工具链：正则、AST、AST 加 QL、AI</dd></div></dl>`)}
${V(`摔不碎的四样`,``,`<dl><div><dt>审美与评审权</dt><dd>AI 吐出来的东西，一眼看得出是好是坏</dd></div><div><dt>演进斜率</dt><dd>每三个月重算一次资产折旧表，换武器要快</dd></div><div><dt>活体作品</dt><dd>不用形容词，点开就能跑</dd></div><div><dt>不可压缩的时间</dt><dd>八年九仓，五年半的隔日手写提交</dd></div></dl>`)}
${V(`哥俩聊 AI`,`和拍档一起孵的小工作室，还早`,`<ul>${B(`内容`,`用大白话拆前沿模型，做创意整活，也替大家避坑`,`抖音 78107616007　小红书 94475045940`)}${B(`顺手自研`,`给远端协作做的频道协同，还有视频逐秒画笔批注的审片台：在画面上直接框，意见喂给 AI 接着改`)}</ul>`)}
</div>`),ci(e)}),document.querySelectorAll(`[data-read]`).forEach(e=>e.addEventListener(`click`,()=>void ui(+e.dataset.read))),addEventListener(`keydown`,e=>{let t=[...document.querySelectorAll(`.sheet`)].find(e=>!e.hidden);if(t&&(e.key===`Escape`&&li(t),e.key===`Tab`)){let n=[...t.querySelectorAll(`a[href],button`)];if(!n.length)return;let r=n[0],i=n[n.length-1];e.shiftKey&&document.activeElement===r?(e.preventDefault(),i.focus()):!e.shiftKey&&document.activeElement===i&&(e.preventDefault(),r.focus())}});var W=new r,da=new or,eo=!1;si.open=()=>{eo=!0,W.setAuto(!1),G?.duck(!0)},si.close=()=>{eo=!1,G?.duck(!1)};var G=null,K=(e,t=1,n=0)=>G?.hit(e,t,n),to=function(e){let t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`high-performance`});if(!t||!(t.getExtension(`EXT_color_buffer_float`)||t.getExtension(`EXT_color_buffer_half_float`)))return null;let n=!!t.getExtension(`OES_texture_float_linear`);t.getExtension(`EXT_float_blend`);let r=t.getInternalformatParameter(t.RENDERBUFFER,t.RGBA16F,t.SAMPLES),i=r&&r.length?r[0]:0,a=t.getExtension(`EXT_texture_filter_anisotropic`),o=matchMedia(`(pointer: coarse)`).matches&&Math.min(screen.width,screen.height)<820;return{gl:t,caps:{msaaMax:i,msaa:Math.min(4,i),f32linear:n,par:t.getExtension(`KHR_parallel_shader_compile`),timer:t.getExtension(`EXT_disjoint_timer_query_webgl2`),anisoExt:a,aniso:a?Math.min(8,t.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1,maxTex:t.getParameter(t.MAX_TEXTURE_SIZE),mobile:o}}}(U),q=null,J=1,no=1,Y=1,X=1;function ro(){W.plain=!0,ca.classList.add(`plain`,`lit`),document.querySelectorAll(`.beat`).forEach(e=>e.inert=!1)}if(!to)ro();else try{q=new on(to.gl,to.caps)}catch(e){console.warn(e),ro()}function io(){Y=U.clientWidth||innerWidth,X=U.clientHeight||innerHeight;let e=to?.caps.mobile?115e4:275e4;no=Math.min(devicePixelRatio||1,2,Math.sqrt(e/(Y*X))),J=Math.min(J||no,no),ao()}function ao(){q&&(U.width=Math.round(Y*J),U.height=Math.round(X*J),q.E.scale=J,q.E.resize(U.width,U.height))}if(U.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),q=null,ro()}),U.addEventListener(`webglcontextrestored`,()=>location.reload()),J=9,io(),addEventListener(`resize`,()=>{let e=J/no;io(),J=Math.min(no,no*e),ao()}),document.fonts?.ready.then(()=>{q?.paintVerse(),oc(),W.measure()}),q){let e=[4,5,6,7,8,9];document.querySelectorAll(`.work .ware`).forEach((t,n)=>t.prepend(ur(q.prof,e[n]))),document.querySelectorAll(`.friend .ware`).forEach((e,t)=>e.prepend(ur(q.prof,10+t)))}var Z={x:-1,y:-1,nx:-9,ny:-9,on:!1,touch:!1,down:!1},oo=e=>{Z.x=e.clientX,Z.y=e.clientY,Z.nx=e.clientX/Y*2-1,Z.ny=1-e.clientY/X*2,Z.on=!0,Z.touch=e.pointerType===`touch`};addEventListener(`pointermove`,e=>{oo(e),ic&&function(e){for(let t of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){let e=cr(q,t.clientX/Y*2-1,1-t.clientY/X*2),n=q.you2d(e.o,e.d);n&&sc(n)}}(e)},{passive:!0}),document.addEventListener(`pointerleave`,()=>{Z.on=!1}),addEventListener(`blur`,()=>{Z.on=!1});var so=e=>!!e.target.closest?.(`a,button,input,textarea,.sheet,#guests`),co=[0,0,0];addEventListener(`pointerdown`,e=>{oo(e),so(e)||(Z.down=!0,co=[e.clientX,e.clientY,performance.now()],W.S>15.98&&W.S<16.98&&function(e){let t=cr(q,Z.nx,Z.ny),n=q.you2d(t.o,t.d);!n||Math.hypot(n[0]-.5,n[1]-.5)>.5||(ic=!0,e.pointerType===`touch`&&(ca.style.touchAction=`none`),rc.push([]),sc(n))}(e))}),addEventListener(`pointerup`,e=>{Z.down=!1,ic?(ic=!1,ca.style.touchAction=``):so(e)||(Math.hypot(e.clientX-co[0],e.clientY-co[1])<9&&performance.now()-co[2]<450&&(oo(e),function(){if(!q)return;let e=W.S;if(e<2.3&&q.clay.on){let e=lr(q,0,Z.nx,Z.ny,q.clay.spin);e&&(K(`clay`,1,e.p[1]/P),Z.touch&&is(e.p[1],-.07))}else if(e>4.3&&e<4.92){let e=lr(q,1,Z.nx,Z.ny,q.vase.spin);e&&(rs=0,q.vase.ring=[e.p[1],0,1,0],K(`bell`,1,e.p[1]/P))}else if(e>5.1&&e<5.9)(function(){let e=q.radar;if(Q.state!==1)return;let t=-1,n=Y<700?40:52;for(let e=0;e<17;e++){let r=R(q,ss(e),Y,X),i=Math.hypot(r[0]-Z.x,r[1]-Z.y);i<n&&(n=i,t=e)}t<0||(t===e.dim?(Q.state=2,Q.t=0,e.found=t,K(`star`,1,1),as.textContent=`抓到了。眼力不错，来看火吧。`):(K(`star`,.6,0),as.textContent=`这颗好好的。看扫过去的时候，哪颗不亮。`))})();else if(e>6.1&&e<6.9)lr(q,5,Z.nx,Z.ny,q.ware.spin)&&(us=!0,tc());else if(e>=5&&e<11){let t=Math.floor(e);lr(q,4+t-5,Z.nx,Z.ny,q.ware.spin)&&K(`bell`,.9,.2+t*3%5/5)}else if(e>13.3&&e<14)K(`bell`,.8,.4);else if(e>14.08&&e<17.99){for(let e=0;e<5;e++)if(ns([I[e].pos[0],.28,I[e].pos[1]],Y<700?60:90)){q.tea.ripple[e]=1,K(`cup`,1,e);return}}}()),Z.touch&&setTimeout(()=>Z.on=!1,900))}),addEventListener(`pointercancel`,()=>{Z.down=!1,Z.on=!1,ic=!1});var lo=H(`#tip`),uo=!1,es=(e,t,n)=>{lo.innerHTML=e;let r=lo.offsetWidth;lo.style.transform=`translate(${c(t+18,8,Y-r-12)}px, ${c(n-44,8,X-60)}px)`,uo||=(lo.classList.add(`on`),!0)},ts=()=>{uo&&=(lo.classList.remove(`on`),!1)},ns=(e,t)=>{let n=R(q,e,Y,X);return n[2]>0&&Math.hypot(n[0]-Z.x,n[1]-Z.y)<t},rs=9,is=(e,t,n=.055)=>{let r=q.dent,i=r.length;for(let a=0;a<i;a++){let o=Math.exp(-(((a/(i-1)-e/P)/n)**2)),s=Math.exp(-(((a/(i-1)-e/P)/(n*2.3))**2));r[a]+=t*(o-.33*s)}},Q={t:0,state:0},as=H(`#play-radar span`),os=as.textContent,ss=e=>{let t=q,n=t.prof,r=tt[e*4+1]*1.31,i=.2;for(let e=341;e<486;e++)if(n[8192+e*4]<=r){i=n[8192+e*4+1];break}let a=tt[e*4]-t.ware.spin;return[Math.cos(a)*r,i,Math.sin(a)*r]},cs=H(`#play-biluo .chars`),ls=H(`#play-biluo .res`),us=!1,ds=ls.textContent;function ec(){q?.board.reset(),cs.querySelectorAll(`.done`).forEach(e=>e.classList.remove(`done`)),ls.textContent=ds}function tc(){let e=q.board;if(e.next>=ct.length&&!e.fall&&e.flash<=0)return ec(),!1;let t=ct[e.next];return e.drop()?(cs.children[e.next-1].classList.add(`done`),ls.textContent=`「${t.ch}」${t.n} 画，除以七余 ${t.n%7}，落「${ot[t.id]}」。`,!0):!1}ct.forEach((e,t)=>{let n=document.createElement(`button`);n.type=`button`,n.textContent=e.ch,n.setAttribute(`aria-label`,`${e.ch}，${e.n} 画`),n.addEventListener(`click`,()=>{if(!q)return;us=!0;let e=q.board,n=()=>{for(let t=0;t<4&&(e.fall||e.flash>0);t++)e.tick(9)};for(n(),t<e.next&&ec();e.next<t&&tc();)n();tc()}),cs.append(n)}),q&&(q.board.onLand=e=>K(`block`,1,e.id/6),q.board.onClear=e=>{K(`clear`,1,e),e>1&&(ls.textContent=`最后一个字落下，连消两行。诗酒趁年华。`)});var nc=document.createElement(`canvas`);nc.width=nc.height=512;var $=nc.getContext(`2d`,{willReadFrequently:!1}),rc=[],ic=!1,ac=H(`#gb`);function oc(){$.globalCompositeOperation=`source-over`,$.fillStyle=`#000`,$.fillRect(0,0,512,512),$.globalCompositeOperation=`lighter`,$.strokeStyle=`#f00`,$.fillStyle=`#f00`,$.lineCap=$.lineJoin=`round`;for(let[e,t]of[[236,7],[217,4]])$.lineWidth=t,$.beginPath(),$.arc(256,256,e,0,7),$.stroke();if(rc.length)for(let e of rc){for(let t=1;t<e.length;t++)$.lineWidth=e[t][2],$.beginPath(),$.moveTo(e[t-1][0],e[t-1][1]),$.lineTo(e[t][0],e[t][1]),$.stroke();e.length===1&&($.beginPath(),$.arc(e[0][0],e[0][1],6,0,7),$.fill())}else{let e=[...ac.elements.namedItem(`nickname`).value.trim()||`丙午`].slice(0,6),t=e.length,n=t>3,r=t<=1?230:t<=2?150:t===3?116:t===4?128:104;if($.font=`${r}px "Zhuque", "Songti SC", serif`,$.textAlign=`center`,$.textBaseline=`middle`,e.every(e=>e.charCodeAt(0)<256)){let t=120,n=e.join(``);for($.font=`${t}px "Zhuque", serif`;$.measureText(n).width>340&&t>20;)t-=6,$.font=`${t}px "Zhuque", serif`;$.fillText(n,256,262)}else e.forEach((e,i)=>{let a=n?Math.ceil(t/2):t,o=n?Math.floor(i/a):0,s=i-o*a;$.fillText(e,n?256+(o?-1:1)*r*.56:256,262+(s-(a-1)/2)*r*1.06)})}q?.setSign(nc)}function sc(e){let t=rc[rc.length-1],n=e[0]*512,r=e[1]*512;if(Math.hypot(n-256,r-256)>205)return;let i=t[t.length-1],a=i?Math.hypot(n-i[0],r-i[1]):0;if(i&&a<1.5)return;let o=c(17-a*.42,5,17);t.push([n,r,i?i[2]*.7+o*.3:11]),oc(),K(`write`,.6)}document.addEventListener(`touchmove`,e=>{ic&&e.preventDefault()},{passive:!1}),H(`#sig-clear`).addEventListener(`click`,()=>{rc.length=0,oc()}),ac.elements.namedItem(`nickname`)&&ac.elements.namedItem(`nickname`).addEventListener(`input`,()=>{rc.length||oc()});var cc=H(`#gb-state`),lc=!1,uc=function(e){return e>=5&&e<10?{key:`tianqing`,name:`天青`,say:`清早来的，给你上了天青。`}:e>=10&&e<14?{key:`mise`,name:`秘色`,say:`晌午来的，给你上了秘色。`}:e>=14&&e<18?{key:`yuebai`,name:`月白`,say:`下午来的，给你上了月白。`}:e>=18&&e<22?{key:`jihong`,name:`霁红`,say:`傍晚来的，给你上了霁红。`}:{key:`yaobian`,name:`乌金`,say:`夜里来的，给你上了乌金，底下泛一点蓝。`}}(new Date().getHours());async function dc(e=!1){if(lc&&!e)return;lc=!0;let t=await oa();if(!t?.items?.length)return;let n=H(`#guests ul`);n.textContent=``;for(let e of t.items){let t=document.createElement(`li`),r=document.createElement(`i`),i=document.createElement(`p`),a=document.createElement(`small`),o=e.nickname||`过路人`;r.textContent=[...o][0];let s=!1;try{s=!!e.website&&/^https?:$/.test(new URL(e.website).protocol)}catch{}if(s){let t=document.createElement(`a`);t.href=e.website,t.target=`_blank`,t.rel=`noopener noreferrer`,t.textContent=o,a.append(t)}else a.textContent=o;let c=new Date(e.createdAt);isNaN(+c)||a.append(`　${c.getFullYear()}.${c.getMonth()+1}.${c.getDate()}`),i.append(e.message,a),t.append(r,i),n.append(t)}H(`#guests`).hidden=!1}async function el(){if(!q)return;let e=q,t=1080,n=document.createElement(`canvas`);n.width=t,n.height=1440;let r=n.getContext(`2d`);r.fillStyle=`#e9e3d6`,r.fillRect(0,0,t,1440);let i=e.W.dt;e.W.dt=0,U.width=t,U.height=t,e.E.resize(t,t),e.portraitShot=!0,un(e,15.76,1),e.W.cam.sx=0,e.W.cam.sy=0,e.E.render(e.W,e,t,t),e.portraitShot=!1,r.drawImage(U,0,0,t,t,0,0,t,t),r.fillStyle=`#e9e3d6`,r.fillRect(0,960,t,480),r.save(),r.beginPath(),r.arc(850,1190,132,0,7),r.clip(),un(e,16.5,1),e.W.cam.sx=0,e.W.cam.sy=0;let a=e.youMatrix(),o=e.you.foot-.03;e.E.render(e.W,e,t,t);let s=R(e,[a[12]+a[4]*.02,a[13]+a[5]*.02,a[14]+a[6]*.02],t,t),c=R(e,[a[12]+a[0]*o,a[13]+a[1]*o,a[14]+a[2]*o],t,t),l=Math.hypot(c[0]-s[0],c[1]-s[1])*1.06;r.drawImage(U,s[0]-l,s[1]-l,l*2,l*2,718,1058,264,264),r.restore(),e.W.dt=i,ao(),r.fillStyle=`#1d1a16`,r.textBaseline=`alphabetic`,r.font=`62px "Zhuque", serif`,r.fillText(`我转了 ${da.minutes}，`,76,1092),r.fillText(`拉成了这只盏。`,76,1176);let u=new Date;r.font=`30px "Zhuque", serif`,r.fillStyle=`#4a443c`,r.fillText(`${uc.name}盏　${u.getFullYear()}.${u.getMonth()+1}.${u.getDate()}　丙午第三窑`,78,1250),r.fillText(`严崇文 · 新火　hanshou101.github.io`,78,1300),n.toBlob(e=>{if(!e)return;let t=URL.createObjectURL(e),n=document.createElement(`a`);n.href=t,n.download=`新火-我的盏.png`,n.click(),setTimeout(()=>URL.revokeObjectURL(t),4e3),cc.textContent=`包好了，拿稳。`,K(`cup`,.8,2)},`image/png`)}H(`#glaze-note`).textContent=uc.say,ac.addEventListener(`submit`,async e=>{e.preventDefault();let t=e=>ac.elements.namedItem(e).value.trim(),n=t(`message`);if([...n].length<2){cc.textContent=`再多写一个字吧，两个字起。`,ac.elements.namedItem(`message`).focus();return}let r=t(`website`);r&&!/^https?:\/\//i.test(r)&&(r=`https://`+r);let i=ac.querySelector(`.pri`);i.disabled=!0,cc.textContent=`正在入窑。`;let a=await(e=>aa(`/api/guestbook`,!0,e))({nickname:t(`nickname`),message:n,website:r,tag:uc.name+`盏`,hp:t(`hp`)});i.disabled=!1,a?.ok?(cc.textContent=`烧好了，留在这一窑了。`,K(`cup`,1,5),ac.elements.namedItem(`message`).value=``,dc(!0)):cc.textContent=a?a.error||`没收下，过一会儿再试。`:`这会儿连不上，话先替你留在框里。`}),H(`#take`).addEventListener(`click`,()=>void el()),H(`#tel`).addEventListener(`click`,e=>{let t=e.currentTarget,n=[12,29,25,42,80,48,65,82,92,88,70].map((e,t)=>(e-5-t*3)/7).join(``),r=document.createElement(`a`);r.href=`tel:+86`+n,r.textContent=`${n.slice(0,3)} ${n.slice(3,7)} ${n.slice(7)}`,t.replaceWith(r),r.focus()});var tl=H(`#stats`),nl=e=>{e&&typeof e.views==`number`&&(tl.textContent=`${e.views.toLocaleString(`en-US`)} 人来看过窑，添了 ${e.likes.toLocaleString(`en-US`)} 把火`)},rl=H(`#like`),il=0;rl.addEventListener(`click`,async()=>{il=1,K(`fire`,1);let e=await aa(`/api/like`,!0);e?(nl(e),rl.querySelector(`span`).textContent=e.ok===!1||e.remainingLikesToday===0?`今天添满了，明天再来`:`再添一把`,rl.classList.toggle(`out`,e.remainingLikesToday===0)):rl.querySelector(`span`).textContent=`火收到了`}),setTimeout(()=>void aa(`/api/stats?visit=1`).then(nl),2600);var al=!1;addEventListener(`visibilitychange`,()=>{document.visibilityState===`hidden`&&!al&&(al=!0,sa(da.total))});var ol=H(`#btn-sound`),sl=H(`#btn-auto`);ol.addEventListener(`click`,async()=>{G||(ol.disabled=!0,G=(await ii(async()=>{let{createSound:e}=await import(`./engine-BLgwtWcF.js`);return{createSound:e}},[],import.meta.url)).createSound(),ol.disabled=!1);let e=await G.toggle();ol.setAttribute(`aria-pressed`,String(e)),ol.querySelector(`em`).textContent=e?`开`:`关`}),sl.addEventListener(`click`,()=>W.setAuto(!W.auto)),W.onAuto=e=>{sl.setAttribute(`aria-pressed`,String(e)),sl.querySelector(`span`).textContent=e?`停一停`:`自己转`},addEventListener(`keydown`,e=>{e.code===`Space`&&!e.target.closest(`input,textarea,button,a,.sheet`)&&(e.preventDefault(),W.setAuto(!W.auto))}),ua&&(sl.title=``);var cl=H(`#lead path`),ll=H(`#lead circle`),ul=H(`#readout b`),dl=H(`#readout span`),eu=H(`#readout`),tu=W.beats.filter(e=>e.el.dataset.lead),nu=H(`#tag23`),ru=H(`#tag03`),iu=[...document.querySelectorAll(`.shard-tag`)],au=[...document.querySelectorAll(`#radial li`)],ou=[...document.querySelectorAll(`#wheel li a`)],su=H(`#wheel-note`),cu=H(`#wheel`),lu=H(`#end`),uu=H(`meta[name=theme-color]`),du=H(`#intro`),ed=H(`#intro b`),td=H(`#intro span`),nd=ou.map(e=>W.secs.findIndex(t=>`#`+t.id===e.getAttribute(`href`))),rd=H(`#n-year`),id=H(`#n-count`),ad=``,od=-1,sd=0,cd=performance.now(),ld=!1,ud=!1,dd=!1,ef=0,tf=(e,t,n,r)=>{e.style.opacity=r.toFixed(2),r>.004&&(e.style.transform=`translate(${t.toFixed(1)}px,${n.toFixed(1)}px)`)},nf=e=>e<4.6?`dark`:e<4.985?`light`:e<11?Math.floor(e)%2==0?`light`:`dark`:e<13.985?`dark`:`light`;addEventListener(`pointerover`,e=>{ld=so(e)});var rf=[.1,2.7,3.1,3.7,4.6,5.02,6.02,7.02,8.7,9.6,10.6,11.6,12.4,13.6,14.5,15.25,15.52,16.5],af=0,of=-1,sf=new WeakMap;addEventListener(`resize`,()=>ou.length&&tu.forEach(e=>{let t=e.el.querySelector(`.yr, h2`);sf.delete(t)}));var cf=[],lf=2,uf=[...nr.map((e,t)=>[e,()=>K(t===3?`shatter`:`strike`,1,t)]),...I.map((e,t)=>[rr(t),()=>{K(`cup`,.75,t),q&&(q.tea.ripple[t]=.8)}]),...[0,1,2,3].map(e=>[13.36+e*.14,()=>K(`gold`,.8,e)]),[2.9,()=>K(`brick`,1)],[4.1,()=>K(`door`,1)],[15.47,()=>K(`glaze`,1)],...[1,2,3,4,5].map(e=>[4.5+e*.075,()=>K(`crackle`,1,e/5)])];function df(e){requestAnimationFrame(df);let t=e-cd,n=Math.min(.05,t/1e3);cd=e,W.tick(n);let r=W.S;if(!eo&&document.visibilityState===`visible`&&(W.idle<25&&da.add(r,n),da.draw(r,n,cu.clientHeight,cu.clientWidth)),!q){ca.classList.add(`lit`);return}if(eo)return;let i=q;if(!dd){if(i.E.poll()<1)return;if(af<rf.length){let e=performance.now();for(;af<rf.length&&performance.now()-e<24;)i.W.dt=0,un(i,rf[af++],Y/X),i.E.render(i.W,i,U.width,U.height,!0);return}i.clay.spin=0,dd=!0,ca.classList.add(`ready`),(la||r>.3)&&(i.intro.t=99)}if(i.intro.t+=n*(W.y>W.vh*.04&&i.intro.t<4.7?3.2:1),i.intro.t>2.85&&!ca.classList.contains(`lit`)&&(ca.classList.add(`lit`),setTimeout(()=>{G?.on||ol.classList.add(`call`)},3800)),i.W.time+=n,i.W.dt=n,i.W.vel=W.vel,i.W.aud+=((G?.level()??0)-i.W.aud)*.22,i.W.fly=la?W.fly*.3:W.fly,!ud&&r>14.93&&(ud=!0,i.setYou(da.shape()),i.you.mat=an[uc.key]),ud&&r<14.6&&(ud=!1),r>15.45&&ef<=15.45&&(H(`#stay`).textContent=da.minutes),r>17&&ef<=17&&(H(`#stay2`).textContent=da.minutes),r>13.5&&dc(),i.intro.t<3){let e=c((i.intro.t-.05)/1.6),t=e<.5?4*e*e*e:1-(-2*e+2)**3/2,n=Math.min(te-1,Math.floor(t*(A-1))),r=re(Math.max(4,n));ed.textContent=se[n+1].toLocaleString(`en-US`),td.textContent=`次提交　${r.getUTCFullYear()}.${String(r.getUTCMonth()+1).padStart(2,`0`)}.${String(r.getUTCDate()).padStart(2,`0`)}`,du.style.opacity=(u(.05,.4,i.intro.t)*(1-u(1.75,2.25,i.intro.t))).toFixed(2)}else du.style.opacity!==`0`&&(du.style.opacity=`0`);if(r!==ef)for(let[e,t]of uf)ef<e&&r>=e&&r-ef<.5&&t();ef=r,function(e,t){let n=q.dent,r=n.length,i=q.clay,a=Math.exp(-e/1.9);for(let e=0;e<r;e++)n[e]*=a;let o=0;if(Z.on&&!Z.touch&&t<2.02&&q.intro.t>4.3&&!ld){let{o:t,d:a}=cr(q,Z.nx,Z.ny),s=-t[2]/a[2],l=t[0]+a[0]*s,u=t[1]+a[1]*s,d=Math.max(i.top*P,.3);if(u>.12&&u<d-.02){let t=oe(u/P),a=Math.abs(l);if(a<t*1.34){let s=a>t*.6?c(a,t*.68,t*1.24)-t:-.052,l=u/P,d=1-Math.exp(-e*7);for(let e=0;e<r;e++){let t=(e/(r-1)-l)/.05;if(Math.abs(t)>3.2)continue;let i=Math.exp(-t*t);n[e]+=(s*i-n[e])*d*i}o=1,i.touch[0]=u}}}i.touch[1]=.09,i.touch[2]+=(o-i.touch[2])*(1-Math.exp(-e*8)),o&&K(`rub`,i.touch[2]*(.35+Math.min(1,Math.abs(W.fly)/6)))}(n,r),function(e,t){let n=q.radar;if(t<5.12||t>5.92)Q.state&&(Q.state=0,Q.t=0,n.dim=-1,n.dimK=0,n.found=-1,as.textContent=os);else{if(Q.t+=e,Q.state===0&&Q.t>.9){Q.state=1,Q.t=0;let e=[...Array(17).keys()].filter(e=>tt[e*4+1]>.32&&tt[e*4+1]<.78);n.dim=e[Math.floor(Math.random()*e.length)],n.found=-1}Q.state===1&&(n.dimK=u(0,1.6,Q.t)),Q.state===2&&(n.pulse=c(Q.t/1.5),n.dimK=1-u(.1,.9,Q.t),Q.t>5.5&&(Q.state=0,Q.t=0,n.found=-1,n.pulse=0,as.textContent=`又有一颗暗了。它们从来不打招呼。`))}}(n,r),function(e,t){let n=q.board;if(t<5.95||t>7.05)n.next&&(ec(),us=!1);else{if(!us){let e=c(Math.floor((t-6.24)/.088)+1,0,ct.length);n.next<e&&tc()}n.tick(e)}}(n,r),rs+=n,i.vase.ring[1]=rs*2.2,i.vase.ring[2]=Math.exp(-rs*2.4)*+(rs<3),il*=Math.exp(-n*.8),sd<9&&r>.9&&r<3?(sd+=n,su.classList.toggle(`on`,sd>.6&&sd<7.5)):sd>0&&sd<9&&r>=3&&su.classList.remove(`on`),un(i,r,Y/X),i.W.expo*=1+il*.1,W.cut>.002?i.W.fade=[.043,.039,.035,W.cut]:i.W.fade=[0,0,0,0],function(e){let t=q,n=Y>820,r=nf(e);r!==ad&&(ad=r,ca.dataset.tone=r,uu.content=r===`dark`?`#0b0a09`:`#cfc8ba`);let i=tu.find(e=>e.o>.02);if(t.clay.mark[2]*=.86,i&&e<2){let e=+i.el.dataset.lead,r=e*P,a=t.clay.top>e-.012?i.o:0;if(t.clay.mark[0]=r,t.clay.mark[2]=a*.8,n){let n=i.el.querySelector(`.yr, h2`),o=n.getBoundingClientRect(),s=R(t,[+-oe(e),r,0],Y,X),c=o.left+Math.min(o.width,n.classList.contains(`yr`)?1e4:o.width)*0+(n.classList.contains(`yr`),function(e){let t=sf.get(e);if(t===void 0){let n=document.createRange();n.selectNodeContents(e),t=Math.max(...[...n.getClientRects()].map(e=>e.width),0),sf.set(e,t)}return t}(n))+18,l=o.top+o.height*.52;cl.setAttribute(`d`,`M${c} ${l}H${Math.max(c+10,s[0]-70)}L${s[0]} ${s[1]}`),ll.setAttribute(`cx`,String(s[0])),ll.setAttribute(`cy`,String(s[1])),cl.style.opacity=ll.style.opacity=String(a)}}else cl.style.opacity=ll.style.opacity=`0`;let a=0;if(e>1.05&&e<1.99){ul.textContent=se[Math.min(te-1,Math.max(0,Math.floor(t.clay.top*A)))+1].toLocaleString(`en-US`)+(t.clay.top,``);let n=re(Math.min(A-1,Math.floor(t.clay.top*(A-1))));dl.textContent=`次提交　${n.getUTCFullYear()}.${String(n.getUTCMonth()+1).padStart(2,`0`)}.${String(n.getUTCDate()).padStart(2,`0`)}`,a=u(1.05,1.1,e)*(1-u(1.94,1.99,e))}else if(e>3.02&&e<3.97){let t=Math.floor(cn(e)+.02)%24;ul.textContent=String(t).padStart(2,`0`)+`:00`,dl.textContent=`这个钟头 ${M[t]} 单`,a=u(3.3,3.36,e)*(1-u(3.93,3.97,e))}eu.style.opacity=a.toFixed(2);let o=u(3.555,3.6,e)*(1-u(3.75,3.79,e));for(let[e,n]of[[nu,23],[ru,3]]){let r=(n-5+24)%24/24*Math.PI*2,i=R(t,[Math.cos(r)*2.35,.35+M[n]/224*2.75,Math.sin(r)*2.35],Y,X);tf(e,i[0]-(n===23?e.offsetWidth+8:-8),i[1]-40,o)}let s=u(12.28,12.42,e)*(1-u(12.86,12.95,e));if(s<=0)iu.forEach(e=>{e.style.opacity!==`0`&&(e.style.opacity=`0`,e.classList.remove(`live`))});else{let e=iu.map((e,n)=>{let r=[1e9,1e9,-1e9,-1e9];for(let e of t.sh.extent(t.sh.expired[n]??1)){let n=R(t,e,Y,X);r[0]=Math.min(r[0],n[0]),r[1]=Math.min(r[1],n[1]),r[2]=Math.max(r[2],n[0]),r[3]=Math.max(r[3],n[1])}return r}),r=Math.max(...e.map(e=>e[2]))+16;iu.forEach((t,i)=>{let a=e[i],o=t.offsetWidth,c=n&&a[2]+22+o>Y-70;t.classList.toggle(`left`,c),tf(t,n?c?a[0]-22-o:a[2]+22:Math.min(r,Y-o-24),(a[1]+a[3])/2-t.offsetHeight/2,s),t.classList.toggle(`live`,s>.6)})}let l=t.omni.all,d=l>.02?R(t,[0,1,0],Y,X):null,f=-1;if(d&&l>.6&&Z.on&&Math.hypot(Z.x-d[0],Z.y-d[1])<Math.min(Y,X)*.46&&Math.hypot(Z.x-d[0],Z.y-d[1])>26&&(f=(Math.round((Math.atan2(Z.y-d[1],Z.x-d[0])+Math.PI/2)/(Math.PI/4))%8+8)%8),f!==of&&(f>=0&&K(`tick`,.7,f/8),of=f),au.forEach((e,r)=>{let i=-Math.PI/2+r*Math.PI/4,a=n?1.36:1.24,o=d?R(t,[Math.cos(i)*a,.9,Math.sin(i)*a],Y,X):[0,0];tf(e,c(o[0]-e.offsetWidth*(.5-Math.cos(i)*.5),10,Y-e.offsetWidth-(n?8:24)),o[1]-e.offsetHeight*(.5-Math.sin(i)*.35),l*(l>.5?1:.6)),e.classList.toggle(`on`,r===f)}),f>=0){let e=-Math.PI/2+f*Math.PI/4+t.ware.spin;t.omni.face=(Math.round(e/(Math.PI/4))%8+8)%8}if(t.omni.k+=(+(f>=0)-t.omni.k)*.18,e>9&&e<10){rd.textContent=e>9.4?`2024`:`1976`;let n=Math.round(t.nights.n);id.textContent!==String(n)&&(id.textContent=String(n),n>0&&n%2==0&&K(`drop`,.5,n/76))}let p=-1;for(let t=0;t<nd.length;t++)e>=nd[t]-.02&&(p=t);p!==od&&(ou[od]?.classList.remove(`now`),ou[p]?.classList.add(`now`),od=p);let m=1-u(15,15.06,e);cu.style.setProperty(`opacity`,dd?m.toFixed(2):`0`),cu.style.transform=e>14.98?`translateX(${(-u(14.98,15.06,e)*Y*.22).toFixed(0)}px)`:``,cu.inert=m<.1,lu.style.setProperty(`--fo`,u(17.4,17.62,e).toFixed(2))}(r),function(e){let t=q,n=``;if(!Z.on||ld||Z.touch&&!Z.down){ts(),document.body.style.cursor=``;return}let r=e<2.05&&t.clay.on&&t.intro.t>4.7,i=e>4.55&&e<4.87;if(r||i){let e=lr(t,+!r,Z.nx,Z.ny,r?t.clay.spin:t.vase.spin),i=e&&function(e,t){let n=t/P*(A/7),r=Math.floor(n-e),i=Math.floor((r+e)*7);return i>=4&&i<2047?{d:i,n:N[i]}:null}(e.u,e.p[1]);e&&i?(es(`${ie(re(i.d))}　${i.n?`提交 <b>${i.n}</b> 次`:`这天没提交`}`,Z.x,Z.y),(r?t.clay.mark:t.vase.mark).splice(0,3,e.p[1],.006,.7),n=r?`grab`:`pointer`):(ts(),e&&e.p[1]>2047/2203*3.6&&es(`口沿：代理接手之后，按每月单数画`,Z.x,Z.y))}else ts();if(i||(t.vase.mark[2]*=.85),e>5.12&&e<5.9&&Q.state===1)for(let e=0;e<17;e++)ns(ss(e),30)&&(n=`pointer`);if(e>14.08&&e<17.9&&I.forEach((e,t)=>{ns([e.pos[0],.28,e.pos[1]],80)&&(n=`pointer`)}),e>16&&e<16.95){let e=cr(t,Z.nx,Z.ny),r=t.you2d(e.o,e.d);r&&Math.hypot(r[0]-.5,r[1]-.5)<.44&&(n=`crosshair`)}document.body.style.cursor=n}(r),i.E.render(i.W,i,U.width,U.height),G?.update(r,n,{vel:W.vel,fly:W.fly,hour:cn(r),intro:i.intro.t}),function(e){if(e>250||(cf.push(e),cf.length<50))return;let t=cf.filter(e=>e>21).length;cf.length=0,lf>0?lf--:t>8&&J>no*.45&&(J=Math.max(no*.45,J*(t>25?.8:.9)),lf=1,ao())}(t)}oc(),requestAnimationFrame(df);export{u as i,T as n,c as r,M as t};