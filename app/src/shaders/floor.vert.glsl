#include "frame"
layout(location = 0) in vec2 aP;
out vec3 vP;
void main() { vP = vec3(aP.x, uMir.y, aP.y); gl_Position = uVP * vec4(vP, 1.); }
