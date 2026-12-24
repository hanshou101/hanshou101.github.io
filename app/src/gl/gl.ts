// WebGL2 小工具：上下文、程序、贴图、帧缓冲。没有第三方图形库。
export type GL = WebGL2RenderingContext;
export interface Caps { msaa: number; msaaMax: number; f32linear: boolean; par: any; timer: any; aniso: number; anisoExt: any; maxTex: number; mobile: boolean }

export function initGL(canvas: HTMLCanvasElement): { gl: GL; caps: Caps } | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as GL | null;
  if (!gl) return null;
  const cb = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  if (!cb) return null;
  const f32linear = !!gl.getExtension('OES_texture_float_linear');
  gl.getExtension('EXT_float_blend');
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null;
  const msaaMax = samples && samples.length ? samples[0] : 0;
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
  const mobile = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  return {
    gl,
    caps: {
      msaaMax, msaa: Math.min(4, msaaMax), f32linear,
      par: gl.getExtension('KHR_parallel_shader_compile'),
      timer: gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      anisoExt, aniso: anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1,
      maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE), mobile,
    },
  };
}

const chunks = import.meta.glob('../shaders/*.glsl', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const src = (n: string): string => {
  const s = chunks[`../shaders/${n}.glsl`];
  if (s === undefined) throw new Error('shader not found: ' + n);
  return s.replace(/^[ \t]*#include "([^"]+)"[ \t]*$/gm, (_, m) => src(m));
};

export class Prog {
  p: WebGLProgram; ready = false; failed = false;
  private vs: WebGLShader; private fs: WebGLShader;
  private loc = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: GL, public name: string, vert: string, frag: string, defs: Record<string, string | number> = {}) {
    const head = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\nprecision highp sampler2DShadow;\n' + Object.entries(defs).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    const mk = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, head + src(s)); gl.compileShader(o); return o; };
    this.vs = mk(gl.VERTEX_SHADER, vert); this.fs = mk(gl.FRAGMENT_SHADER, frag);
    this.p = gl.createProgram()!; gl.attachShader(this.p, this.vs); gl.attachShader(this.p, this.fs); gl.linkProgram(this.p);
  }
  /** 并行编译完成了吗？没有扩展时直接收尾。 */
  poll(par: any): boolean {
    if (this.ready || this.failed) return true;
    if (par && !this.gl.getProgramParameter(this.p, par.COMPLETION_STATUS_KHR)) return false;
    this.finish(); return true;
  }
  finish() {
    if (this.ready || this.failed) return;
    const gl = this.gl;
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) {
      this.failed = true;
      if (!gl.isContextLost()) console.warn(`[shader ${this.name}]`, gl.getShaderInfoLog(this.vs), gl.getShaderInfoLog(this.fs), gl.getProgramInfoLog(this.p));
      return;
    }
    const ub = gl.getUniformBlockIndex(this.p, 'Frame');
    if (ub !== gl.INVALID_INDEX) gl.uniformBlockBinding(this.p, ub, 0);
    gl.deleteShader(this.vs); gl.deleteShader(this.fs); this.ready = true;
  }
  use() { this.finish(); this.gl.useProgram(this.p); return this; }
  l(n: string) { let v = this.loc.get(n); if (v === undefined) { v = this.gl.getUniformLocation(this.p, n); this.loc.set(n, v); } return v; }
  i(n: string, x: number) { this.gl.uniform1i(this.l(n), x); return this; }
  f(n: string, x: number) { this.gl.uniform1f(this.l(n), x); return this; }
  f2(n: string, x: number, y: number) { this.gl.uniform2f(this.l(n), x, y); return this; }
  f3(n: string, x: number, y: number, z: number) { this.gl.uniform3f(this.l(n), x, y, z); return this; }
  v3(n: string, v: ArrayLike<number>) { this.gl.uniform3f(this.l(n), v[0], v[1], v[2]); return this; }
  f4(n: string, x: number, y: number, z: number, w: number) { this.gl.uniform4f(this.l(n), x, y, z, w); return this; }
  fv(n: string, v: Float32Array) { this.gl.uniform1fv(this.l(n), v); return this; }
  f4v(n: string, v: Float32Array) { this.gl.uniform4fv(this.l(n), v); return this; }
  m4(n: string, m: Float32Array) { this.gl.uniformMatrix4fv(this.l(n), false, m); return this; }
  t(n: string, unit: number, tex: WebGLTexture | null, target = 0x0de1) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, tex); gl.uniform1i(this.l(n), unit); return this; }
}

export interface TexOpt { w: number; h: number; ifmt: number; fmt: number; type: number; data?: ArrayBufferView | null; min?: number; mag?: number; wrapS?: number; wrapT?: number; mips?: boolean }
export function tex2D(gl: GL, o: TexOpt): WebGLTexture {
  const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
  const levels = o.mips ? Math.floor(Math.log2(Math.max(o.w, o.h))) + 1 : 1;
  gl.texStorage2D(gl.TEXTURE_2D, levels, o.ifmt, o.w, o.h);
  if (o.data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, o.w, o.h, o.fmt, o.type, o.data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.min ?? (o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.mag ?? gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrapS ?? gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrapT ?? gl.CLAMP_TO_EDGE);
  if (o.mips && o.data) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

export interface Target { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number; depth?: WebGLTexture | WebGLRenderbuffer }
export function target(gl: GL, w: number, h: number, ifmt: number, opt: { depthTex?: boolean; depthRb?: boolean; mips?: boolean; filter?: number; wrap?: number } = {}): Target {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const fmt = ifmt === gl.R11F_G11F_B10F ? gl.RGB : ifmt === gl.R16F || ifmt === gl.R8 ? gl.RED : ifmt === gl.RG16F ? gl.RG : gl.RGBA;
  const type = ifmt === gl.RGBA8 || ifmt === gl.R8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT;
  const f = opt.filter ?? gl.LINEAR;
  const tex = tex2D(gl, { w, h, ifmt, fmt, type, mips: opt.mips, min: opt.mips ? gl.LINEAR_MIPMAP_LINEAR : f, mag: f, wrapS: opt.wrap, wrapT: opt.wrap });
  const fbo = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let depth: any;
  if (opt.depthTex) {
    depth = tex2D(gl, { w, h, ifmt: gl.DEPTH_COMPONENT24, fmt: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, min: gl.NEAREST, mag: gl.NEAREST });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  } else if (opt.depthRb) {
    depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  return { fbo, tex, w, h, depth };
}
export function freeTarget(gl: GL, t?: Target | null) { if (!t) return; gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex); if (t.depth instanceof WebGLTexture) gl.deleteTexture(t.depth); else if (t.depth) gl.deleteRenderbuffer(t.depth); }

export interface Mesh { vao: WebGLVertexArrayObject; n: number; idx: number; mode: number; inst?: number }
export function mesh(gl: GL, attrs: { loc: number; size: number; data: ArrayBufferView; div?: number; dyn?: boolean }[], index?: Uint16Array | Uint32Array, mode = 4): Mesh & { bufs: WebGLBuffer[] } {
  const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); const bufs: WebGLBuffer[] = [];
  let n = 0;
  for (const a of attrs) {
    const b = gl.createBuffer()!; bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.data, a.dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(a.loc); gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, 0, 0);
    if (a.div) gl.vertexAttribDivisor(a.loc, a.div); else n = (a.data as any).length / a.size;
  }
  let idx = 0;
  if (index) { const b = gl.createBuffer()!; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); n = index.length; idx = index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  return { vao, n, idx, mode, bufs };
}
export function draw(gl: GL, m: Mesh, inst = 0) {
  gl.bindVertexArray(m.vao);
  if (m.idx) inst ? gl.drawElementsInstanced(m.mode, m.n, m.idx, 0, inst) : gl.drawElements(m.mode, m.n, m.idx, 0);
  else inst ? gl.drawArraysInstanced(m.mode, 0, m.n, inst) : gl.drawArrays(m.mode, 0, m.n);
}
