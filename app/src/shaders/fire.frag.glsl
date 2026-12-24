// 二十四个火口，一个钟头一个；火苗高度就是那个钟头派出去的单数。
#include "frame"
#include "noise"
in vec2 vUV; layout(location = 0) out vec4 oC;
uniform sampler2D uDepth;
uniform sampler2D uAmp;      // 24×1
uniform vec4 uFi;            // 强度 高度 湍流 当前钟头
uniform vec4 uFj;            // 半径 - 当前加亮 步数
float amp(float i) { return texelFetch(uAmp, ivec2(int(mod(i, 24.)), 0), 0).r; }
void main() {
  vec2 nd = vUV * 2. - 1.; vec4 a = uIVP * vec4(nd, 1., 1.); vec3 ro = uCam.xyz, rd = normalize(a.xyz / a.w - ro);
  float z = textureLod(uDepth, vUV, 0.).r; vec4 pz = uIVP * vec4(nd, z * 2. - 1., 1.); float tz = z >= 1. ? 1e3 : length(pz.xyz / pz.w - ro);
  float R = uFj.x + 1.7, yt = 5.2;
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - R * R, D = B * B - A * C;
  vec3 col = vec3(0.); float tr = 1.;
  if (D > 0. && uFi.x > 0.) {
    D = sqrt(D); float t0 = max((-B - D) / A, 0.05), t1 = min((-B + D) / A, tz);
    float ta = (0. - ro.y) / rd.y, tb = (yt - ro.y) / rd.y; if (abs(rd.y) > 1e-4) { t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb)); }
    if (t1 > t0) {
      float n = uFj.w, dt = (t1 - t0) / n, tm = uCam.w;
      float t = t0 + dt * ign(gl_FragCoord.xy + fract(tm * 9.7) * 61.);
      for (float i = 0.; i < n; i++, t += dt) {
        vec3 p = ro + rd * t; float r = length(p.xz), y = p.y;
        float haze = exp(-abs(r - uFj.x) * 1.7) * exp(-y * .85) * smoothstep(R, R - .9, r);
        col += tr * vec3(1., .235, .040) * haze * .0052 * dt;
        if (abs(r - uFj.x) > 1.05) continue;
        float th = atan(p.z, p.x);
        vec3 q = vec3(p.x, p.y, p.z);
        // 三层湍流：大火舌、中卷、细丝，越往上跑得越快
        vec4 w0 = n3(vec3(q.x * .21, y * .13 - tm * .33, q.z * .21) + .31);
        float k = uFi.z * smoothstep(0., 1.5, y) ;
        vec3 q1 = q + vec3(w0.x, 0., w0.y) * .62 * k;
        vec4 w1 = n3(vec3(q1.x * .55, y * .30 - tm * .92, q1.z * .55));
        vec4 w2 = n3(vec3(q1.x * 1.35, y * .62 - tm * 1.75, q1.z * 1.35) + w1.xyz * .16);
        float hh = atan(q1.z, q1.x) / TAU * 24. + w1.z * .42 * smoothstep(0., .8, y);
        float rr = length(q1.xz) + w1.y * .16 * k;
        float id = floor(hh + .5), am = 0., cur = 0.;
        for (float j = -1.; j <= 1.; j++) { float e = hh - (id + j), g = exp(-e * e * 9.5), v = amp(id + j); am += v * g; cur += g * exp(-pow(mod(id + j - uFi.w + 12., 24.) - 12., 2.) * 1.8); }
        float H = .10 + am * uFi.y, yn = y / H; if (yn > 1.7) continue;
        float r0 = uFj.x - .34 * smoothstep(0., 2.2, y);
        float wd = .085 + .10 * am + .10 * smoothstep(0., 1.6, y);
        float e = (rr - r0) / wd;
        float body = 1. - yn;
        float d = body * 1.05 + (w1.x * .62 + w2.x * .42) * smoothstep(-.05, .55, yn) - e * e * .34;
        float dens = smoothstep(.02, .55, d) * smoothstep(-.02, .10, y);
        if (dens < .003) continue;
        float lic = .42 + .85 * smoothstep(-.42, .55, w2.y + w1.w * .35 - .1);          // 火丝明暗
        float T = sat(d * .72 + .18 - e * e * .10) * lic;
        vec3 c = mix(vec3(.92, .125, .012), vec3(1.25, .44, .060), smoothstep(.10, .48, T));
        c = mix(c, vec3(1.45, .92, .36), smoothstep(.46, .98, T));
        c *= (.35 + 2.1 * T * T + .9 * T) * (1. + uFj.z * cur * .9);
        float ex = dens * dt * 3.4; float al = 1. - exp(-ex);
        col += tr * c * al * 1.55; tr *= 1. - al * .62;
      }
      col *= uFi.x * 1.75;
    }
  }
  oC = vec4(col * uAmbT.w, 0.);
}
