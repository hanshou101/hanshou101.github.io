#include "frame"
#include "noise"
#include "light"
uniform vec4 uCl; // 云量 时间 -
in vec2 vUV; layout(location = 0) out vec4 oC;
void main() {
  vec4 a = uIVP * vec4(vUV * 2. - 1., 1., 1.);
  vec3 d = normalize(a.xyz / a.w - uCam.xyz);
  vec3 c = bgColor(d);
  if (uCl.x > 0.) {
    vec2 p = vec2(d.x / (abs(d.z) + .35), d.y * 1.9 / (abs(d.z) + .35)) * 1.05 + vec2(uCl.y * .006, 0.);
    float w = fbm3(vec3(p * .38, uCl.y * .004)), n = fbm3(vec3(p * vec2(.62, 1.15) + w * .55, .3 + uCl.y * .003)) + .35 * fbm3(vec3(p * 2.3 + w, .7));
    float m = smoothstep(-.20, .52, n + .10 - abs(d.y - .02) * .35), e = smoothstep(.0, .5, n - .1);
    c = mix(c, uBgB.rgb * 1.20 + vec3(.05, .042, .03), m * uCl.x * .62); c = mix(c, uBgT.rgb * .84, e * uCl.x * .16);
  }
  if (uSunC.w > 0. && d.z < -.05) { vec3 W = uCam.xyz + d * ((-6.2 - uCam.z) / d.z); c += c * sunWall(W) * .85; }
  oC = vec4(c * uAmbT.w, 1.);
}
