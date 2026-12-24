// 景深第一步：缩到半幅，顺手把带符号的弥散量放进 a（越远越大，所以也能当深度比前后）
in vec2 vUV; layout(location = 0) out vec4 oC; uniform sampler2D uT, uD; uniform vec4 uL; // L: 对焦距离 光圈 near far
void main() { float n = uL.z, f = uL.w, z = 2. * n * f / (f + n - (textureLod(uD, vUV, 0.).r * 2. - 1.) * (f - n)); oC = vec4(min(textureLod(uT, vUV, 0.).rgb, vec3(12.)), (1. / uL.x - 1. / z) * uL.y); }
