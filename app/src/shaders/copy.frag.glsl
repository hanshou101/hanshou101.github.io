in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT;
void main() { oC = textureLod(uT, vUV, 0.); }
