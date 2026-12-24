#include "frame"
#include "noise"
in vec2 vQ; in float vI; layout(location = 0) out vec4 oC;
void main() {
  float t = uCam.w, y = vQ.y; vec2 p = vec2(vQ.x - .5, y); float w0 = n3(vec3(p.x * .4, y * .35 - t * .10, vI * 3.1)).x; p.x += w0 * .42 * y + n3(vec3(p.x, y * .9 - t * .22, .4)).y * .12 * y;
  float wd = .055 + .16 * y; float b = exp(-p.x * p.x / (wd * wd)); float f = smoothstep(-.25, .75, n3(vec3(p.x * 1.6, y * .75 - t * .24, .2 + vI)).x + .5 * n3(vec3(p.x * 3.6, y * 1.7 - t * .42, .6)).y + .1);
  float a = b * f * smoothstep(0., .10, y) * smoothstep(1., .35, y) * vI; oC = vec4((uSunC.rgb * uSunC.w * .030 + uLI[0].rgb * .012 + .02) * a * uAmbT.w, 0.);
}
