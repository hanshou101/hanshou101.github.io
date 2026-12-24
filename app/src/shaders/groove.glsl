// 瓶身是一条连续的螺旋：转一圈是一周，每一天都有自己的角度和高度。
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
