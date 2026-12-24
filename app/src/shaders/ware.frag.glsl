// 出窑六件里的五件（第六件八棱瓶用通用釉）。KIND: 1 曜变天目 2 青花诗文 3 孔雀蓝走马杯 4 粉彩天球瓶 5 玲珑碗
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
