in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uT; uniform vec4 uP;
vec3 t(float x, float y) { return textureLod(uT, vUV + vec2(x, y) * uP.xy, 0.).rgb; }
void main() {
  vec3 o = t(0., 0.) * 4. + (t(-1., 0.) + t(1., 0.) + t(0., -1.) + t(0., 1.)) * 2. + t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.);
  oC = vec4(o / 16., uP.z);
}
