#include "frame"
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
