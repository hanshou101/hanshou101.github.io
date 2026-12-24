// 把取样噪点抹匀：只在同样虚的邻居之间平均
in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT; uniform vec4 uP;
void main() { vec4 c = textureLod(uT, vUV, 0.); vec4 a = c; float w = 1.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; vec4 s = textureLod(uT, vUV + vec2(i, j) * uP.xy * (1. + c.a * 1.6), 0.); float k = smoothstep(.0, .25, s.a) * smoothstep(.0, .2, c.a + s.a); a += s * k; w += k; } oC = a / w; }
