#include "frame"
in float vT; in float vE; in float vA; layout(location = 0) out vec4 oC; uniform vec4 uL3; uniform vec3 uInk;
void main() { float e = 1. - vE * vE; float a = e * e * vA * uL3.y; if (a < .0005) discard; oC = vec4(uInk * a * uAmbT.w, 0.); }
