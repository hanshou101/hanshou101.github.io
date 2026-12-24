// 火光照到器物和窑壁上：火口高度按方位角卷积后查表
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
