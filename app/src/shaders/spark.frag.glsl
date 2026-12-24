in vec2 vQ; in vec4 vC; layout(location = 0) out vec4 oC;
void main() { float d = dot(vQ, vQ); float a = exp(-d * 3.4) - .034; if (a <= 0.) discard; oC = vec4(vC.rgb * a, 0.); }
