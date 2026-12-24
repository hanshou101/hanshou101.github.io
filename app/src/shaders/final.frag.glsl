#include "frame"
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
