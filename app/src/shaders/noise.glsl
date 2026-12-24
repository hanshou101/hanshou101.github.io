uniform sampler3D uN3;  // 可平铺三维噪声 rgba
uniform sampler2D uN2;  // 可平铺二维噪声 rgba
vec4 n3(vec3 p) { return textureLod(uN3, p, 0.) * 2. - 1.; }
float fbm3(vec3 p) { return n3(p).x * .55 + n3(p * 2.13 + .37).y * .28 + n3(p * 4.41 + .71).z * .17; }
