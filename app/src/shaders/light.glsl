uniform sampler2DShadow uShadow;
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
