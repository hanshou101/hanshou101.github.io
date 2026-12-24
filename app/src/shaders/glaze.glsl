// 釉：胎上盖一层有厚度的玻璃。颜色来自光在釉里走一个来回被吸掉多少。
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
