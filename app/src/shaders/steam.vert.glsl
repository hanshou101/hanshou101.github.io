#include "frame"
layout(location = 0) in vec2 aQ; uniform vec4 uSt4; out vec2 vQ; out float vI; // 位置 xyz, 强度
void main() { vec3 fw = normalize(uCam.xyz - uSt4.xyz), rt = normalize(cross(vec3(0., 1., 0.), fw)); vQ = aQ * .5 + .5; vec3 p = uSt4.xyz + rt * aQ.x * .42 + vec3(0., 1., 0.) * (vQ.y * 1.35); vI = uSt4.w; gl_Position = uVP * vec4(p, 1.); }
