in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT; uniform vec4 uP;
vec4 t(float x, float y) { return textureLod(uT, vUV + vec2(x, y) * uP.xy, 0.); }
void main() { oC = (t(0., 0.) * 4. + (t(-1.2, 0.) + t(1.2, 0.) + t(0., -1.2) + t(0., 1.2)) * 2. + t(-1.2, -1.2) + t(1.2, -1.2) + t(-1.2, 1.2) + t(1.2, 1.2)) / 16.; }
