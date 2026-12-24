// 山的画法：套色木版。原生 WebGL2，不依赖任何库。
// 先把高度与法线一次性烘进贴图，之后每帧只采样，按需重画。
import { LX, LZ, TD, TW } from "./terrain";
import type { Camera, Ink, V3 } from "./inks";

const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float rdg(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*vn(p)-1.));p=p*2.1+9.2;a*=.5;}return s;}`;
const L = `const vec2 L=vec2(${LX.toFixed(2)},${LZ.toFixed(2)});`;

const QUAD = `#version 300 es
layout(location=0)in vec2 a;out vec2 u;void main(){u=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
const BAKE = `#version 300 es
precision highp float;in vec2 u;layout(location=0)out vec4 A;layout(location=1)out vec4 B;uniform sampler2D T;${NOISE}${L}
float H(vec2 p){vec2 q=p+(vec2(fbm(p*1.7),fbm(p*1.7+31.))-.5)*.34;float h=texture(T,q/L+.5).r,e=smoothstep(0.,.5,h);
return h+e*(rdg(p*2.3)-.55)*.34+e*(rdg(p*6.5+4.)-.5)*.08;}
void main(){vec2 p=(u-.5)*L;float e=.012,f=.06;
vec2 g=vec2(H(p-vec2(e,0))-H(p+vec2(e,0)),H(p-vec2(0,e))-H(p+vec2(0,e)))/(2.*e);
vec2 G=vec2(H(p-vec2(f,0))-H(p+vec2(f,0)),H(p-vec2(0,f))-H(p+vec2(0,f)))/(2.*f);
A=vec4(H(p),fbm(p*vec2(.8,2.)+3.),0,1);B=vec4(g,G);}`;
const VS = `#version 300 es
precision highp float;layout(location=0)in vec2 a;uniform mat4 M;uniform sampler2D T;out vec3 W;${L}
void main(){vec2 p=(a-.5)*L;W=vec3(p.x,texture(T,a).r,p.y);gl_Position=M*vec4(W,1.);}`;
// plate：0 全部；1 石青满版；2 灰紫；3 霞；4 雪
const FS = `#version 300 es
precision highp float;in vec3 W;out vec4 o;uniform sampler2D T,U;uniform vec3 eye,sun,paper,lit,mid,dark,far;uniform float mist0,mist1,snow,plate,haze;${NOISE}${L}
float streak(float s,float h){return vn(vec2(s*24.,h*2.1))*.7+vn(vec2(s*50.,h*4.4+9.))*.3;}
void main(){vec2 p=W.xz,uv=p/L+.5;vec4 A=texture(T,uv),B=texture(U,uv);float h=A.r;
vec3 n=normalize(vec3(B.x,1.,B.y)),N=normalize(vec3(B.z,1.,B.w));
float l=dot(normalize(mix(N,n,.42)),sun);
// 刀痕顺着坡走：朝前的坡面按横向位置分缕，朝侧的坡面按纵向位置分缕
float k=N.z*N.z/(N.x*N.x+N.z*N.z+1e-4),cut=mix(streak(p.y+N.x*.12,h),streak(p.x+N.z*.12+31.,h),smoothstep(.25,.75,k));
float tone=l*.95+.10+(cut-.5)*.42,w=fwidth(tone)*.6+.003;
float a1=smoothstep(.315-w,.315+w,tone),a2=smoothstep(.615-w,.615+w,tone);
float s=h+(cut-.5)*.95+(N.y-.62)*.9,ws=fwidth(s)*.6+.004,sn=smoothstep(snow-ws,snow+ws,s);
vec3 c;float cov=1.;
if(plate<.5){c=mix(mix(dark,mid,max(a1,sn*.8)),lit,a2);c=mix(c,paper,sn*a1);}
else if(plate<1.5)c=dark;
else if(plate<2.5){c=mid;cov=max(a1,sn*.8);}
else if(plate<3.5){c=lit;cov=a2;}
else{c=paper;cov=sn*a1;}
float m=smoothstep(mist1,mist0,h+(A.g-.5)*.55),d=clamp((length(W-eye)-8.)/24.,0.,1.);
c=mix(c,far,d*haze);
float edge=smoothstep(.5,.42,abs(p.y/L.y))*smoothstep(.5,.488,abs(p.x/L.x));
float al=(1.-smoothstep(.08,.94,m))*edge*cov;
o=vec4(c*al,al);}`;
const LAMP_VS = `#version 300 es
layout(location=0)in vec4 a;uniform mat4 M;uniform float size,now,pick;out float r;out float on;out float dim;
void main(){gl_Position=M*vec4(a.xyz,1.);r=fract(sin(dot(a.xy,vec2(12.9,78.2)))*43758.5);on=step(a.w,now);float me=step(abs(floor(a.w)-pick),.5);dim=pick<0.?1.:mix(.42,1.,me);gl_PointSize=size*(.82+.42*r)*(pick<0.?1.:mix(.86,1.35,me));}`;
const LAMP_FS = `#version 300 es
precision highp float;in float r;in float on;in float dim;out vec4 o;void main(){float d=length(gl_PointCoord-.5);if(d>.5||on<.5)discard;
float c=1.-smoothstep(.22,.27,d),al=mix(.55,1.,c)*dim;o=vec4(mix(vec3(1.,.80,.42),vec3(1.,.94,.78),c)*al,al);}`;

const rgb = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
const norm = (a: V3): V3 => { const l = Math.hypot(...a); return a.map((v) => v / l) as V3; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function viewMatrix(cam: Camera, aspect: number): number[] {
  const z = norm(cam.eye.map((v, i) => v - cam.to[i]) as V3), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, cam.eye), -dot(y, cam.eye), -dot(z, cam.eye), 1];
  let P: number[];
  if (cam.half) {
    const hh = cam.half / aspect / (cam.stretch ?? 1), n = 0.1, f = 60;
    P = [1 / cam.half, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  } else {
    const t = 1 / Math.tan(((cam.fov ?? 35) * Math.PI) / 360), dist = Math.hypot(...cam.eye.map((v, i) => v - cam.to[i]));
    const n = Math.max(0.1, dist - 26), f = dist + 40;
    P = [t / aspect, 0, 0, 0, 0, t * (cam.stretch ?? 1), 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0];
  }
  const M: number[] = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) M.push(P[r] * V[c * 4] + P[4 + r] * V[c * 4 + 1] + P[8 + r] * V[c * 4 + 2] + P[12 + r] * V[c * 4 + 3]);
  return M;
}

export type DrawOptions = { camera: Camera; ink: Ink; plate?: number; haze?: number; lampSize?: number; now?: number; pick?: number };
export type Mountain = {
  setTerrain(h: Float32Array): void;
  /** 每盏灯四个数：x、y、z、点亮时刻 */
  setLamps(data: Float32Array): void;
  draw(o: DrawOptions): void;
  dispose(): void;
};

/** 建一座山。拿不到 WebGL2 或半浮点贴图时返回 null，由调用方继续显示静态图 */
export function createMountain(canvas: HTMLCanvasElement, detail = 1): Mountain | null {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  gl.getExtension("OES_texture_float_linear");

  const program = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const bake = program(QUAD, BAKE), hill = program(VS, FS), lamp = program(LAMP_VS, LAMP_FS);
  if (!bake || !hill || !lamp) return null;

  const texture = () => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const raw = texture(), BW = 4096 * detail, BH = 1408 * detail;
  const baked = [texture(), texture()];
  for (const t of baked) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, BW, BH, 0, gl.RGBA, gl.HALF_FLOAT, null);
  }
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  baked.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const quad = gl.createBuffer(), grid = gl.createBuffer(), index = gl.createBuffer(), lamps = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const GX = Math.round(1200 * Math.min(detail, 1.6)), GZ = Math.round(360 * Math.min(detail, 1.6));
  const v = new Float32Array((GX + 1) * (GZ + 1) * 2), ix = new Uint32Array(GX * GZ * 6);
  let q = 0;
  for (let j = 0; j <= GZ; j++) for (let i = 0; i <= GX; i++) { v[q++] = i / GX; v[q++] = j / GZ; }
  q = 0;
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const a = j * (GX + 1) + i, b = a + GX + 1;
    ix.set([a, b, a + 1, a + 1, b, b + 1], q);
    q += 6;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, grid);
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  let lampCount = 0;
  const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

  return {
    setTerrain(h) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, raw);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, TW, TD, 0, gl.RED, gl.FLOAT, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, BW, BH);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(bake);
      gl.uniform1i(U(bake, "T"), 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    setLamps(data) {
      lampCount = data.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, lamps);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    },
    draw({ camera, ink, plate = 0, haze = 0.55, lampSize = 0, now = 99, pick = -1 }) {
      const M = viewMatrix(camera, canvas.width / canvas.height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, plate ? gl.ZERO : gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(hill);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, baked[0]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, baked[1]);
      gl.uniform1i(U(hill, "T"), 0);
      gl.uniform1i(U(hill, "U"), 1);
      gl.uniformMatrix4fv(U(hill, "M"), false, M);
      gl.uniform3fv(U(hill, "eye"), camera.eye);
      gl.uniform3fv(U(hill, "sun"), norm(ink.sun));
      for (const n of ["paper", "lit", "mid", "dark", "far"] as const) gl.uniform3fv(U(hill, n), rgb(ink[n]));
      gl.uniform1f(U(hill, "mist0"), ink.mist[0]);
      gl.uniform1f(U(hill, "mist1"), ink.mist[1]);
      gl.uniform1f(U(hill, "snow"), ink.snow);
      gl.uniform1f(U(hill, "plate"), plate);
      gl.uniform1f(U(hill, "haze"), camera.half ? 0 : haze);
      gl.bindBuffer(gl.ARRAY_BUFFER, grid);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0);
      if (!lampCount || !lampSize) return;
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(lamp);
      gl.uniformMatrix4fv(U(lamp, "M"), false, M);
      gl.uniform1f(U(lamp, "size"), lampSize);
      gl.uniform1f(U(lamp, "now"), now);
      gl.uniform1f(U(lamp, "pick"), pick);
      gl.bindBuffer(gl.ARRAY_BUFFER, lamps);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, lampCount);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
