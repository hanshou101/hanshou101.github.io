layout(std140) uniform Frame {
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
