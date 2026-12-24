#include "frame"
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
