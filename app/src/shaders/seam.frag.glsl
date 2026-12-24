#include "frame"
#include "noise"
#include "light"
#include "gold"
in vec3 vP; in vec3 vN; in vec3 vU; layout(location = 0) out vec4 oC;
uniform vec4 uFlow, uGlow; uniform float uDark;
void main() {
  if (uMir.x > .5 && vP.y < uMir.y + .002) discard;
  int g = int(vU.y + .5); float f = uFlow[g] * 1.06, d = f - vU.x; if (d < 0.) discard;
  vec3 V = normalize(uCam.xyz - vP), N = normalize(vN); vec3 c;
  if (uDark > .5) { float e = abs(vU.z - .5) * 2.; if (e > .16 + .20 * smoothstep(-.3, .5, n3(vP * 3.).x)) discard; c = vec3(.030, .024, .020); }
  else { c = goldLit(vP, N, V, 1.); float hot = exp(-d * 26.) * step(uFlow[g], .985); c += vec3(3.4, 1.35, .28) * hot; c += vec3(1., .46, .10) * uGlow[g] * (.55 + .45 * sin(vU.x * 26. - uCam.w * 3.)); }
  oC = vec4(c * uAmbT.w, 1.);
}
