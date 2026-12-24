#include "frame"
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aU;
uniform mat4 uModel; uniform vec4 uFlow; uniform float uThin; out vec3 vP; out vec3 vN; out vec3 vU;
void main() { vec4 w = uModel * vec4(aP + aN * uThin, 1.); vP = w.xyz; vN = mat3(uModel) * aN; vU = aU; gl_Position = uVP * w;
  vec4 q = uVP * vec4(w.xyz + normalize(uCam.xyz - w.xyz) * .025, 1.); gl_Position.z = q.z / q.w * gl_Position.w; } // 朝机位让出两毫米半：写死在 NDC 里的话，机位一远就会透过前面的盏
