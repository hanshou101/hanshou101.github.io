// 浅景深：按弥散圆大小在圆盘上取样，焦内的东西不往外渗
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
