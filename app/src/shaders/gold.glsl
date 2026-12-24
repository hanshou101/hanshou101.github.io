// 金：漆上撒的粉，抛过光，但不是镜子
vec3 goldLit(vec3 P, vec3 N, vec3 V, float fine) {
  vec3 q = P * 9.; vec3 Nn = normalize(N + (vec3(n3(q).x, n3(q + .3).y, n3(q + .6).z) * .10 + vec3(n3(q * 4.).y, n3(q * 4. + .5).z, n3(q * 4. + .2).x) * .10) * fine);
  vec3 R = reflect(-V, Nn); float nv = sat(dot(Nn, V)); vec3 f0 = vec3(1., .62, .205), F = f0 + (1. - f0) * pow(1. - nv, 5.);
  vec3 s = vec3(0.), d = vec3(0.);
  for (int i = 0; i < 4; i++) { if (uLI[i].w <= 0.) continue; s += rectSpec(P, R, .30, i) * .55 + rectSpec(P, R, .62, i) * .55; d += uLI[i].rgb * rectDiffuse(P, Nn, i, .25); }
  return F * (s * .62 + ambient(R) * 1.5) + vec3(.50, .245, .055) * (d + ambient(Nn)) * .62;
}
