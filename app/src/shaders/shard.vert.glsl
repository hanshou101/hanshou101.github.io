#include "frame"
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aU; layout(location = 3) in float aId;
uniform sampler2D uPose; uniform mat4 uModel; uniform vec4 uSh; // x: 0 全部 1 只画补金的三片 2 只画过期的三片
out vec3 vP; out vec3 vN; out vec4 vT; out vec3 vO; out vec3 vTu; flat out vec4 vS;
vec3 qr(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  int k = int(aId + .5); vec4 t = texelFetch(uPose, ivec2(k, 0), 0), q = texelFetch(uPose, ivec2(k, 1), 0), c = texelFetch(uPose, ivec2(k, 2), 0);
  bool ex = c.w > -.5; vec3 p = aP, n = aN;
  if (uSh.x < .5 || uSh.x > 1.5) { p = qr(q, aP - c.xyz) + c.xyz + t.xyz; n = qr(q, aN); }
  if ((uSh.x > .5 && !ex) || (uSh.x < .5 && ex && uSh.y > .5)) p = vec3(0., -99., 0.);
  vec4 w = uModel * vec4(p, 1.); vP = w.xyz; vN = mat3(uModel) * n; vO = aP;
  vec3 tu = normalize(vec3(-aP.z, 0., aP.x) + vec3(1e-5, 0., 0.)); if (uSh.x < .5 || uSh.x > 1.5) tu = qr(q, tu); vTu = mat3(uModel) * tu;
  vT = vec4(aU.x, 0., aU.y > 2.5 ? 0. : aU.y > 1.5 ? 0. : aU.y, 0.); vS = vec4(aU.y, t.w, c.w, uSh.x);
  gl_Position = uVP * w;
}
