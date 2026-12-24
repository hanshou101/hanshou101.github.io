import { type GL, type Caps, Prog, tex2D, target, freeTarget, type Target, mesh, draw, type Mesh } from '../gl/gl';
import { type V3, type M4, persp, lookAt, mul, invert, ident, norm, sub } from '../gl/math';

export interface Light { C: V3; U: V3; V: V3; I: V3; on: number; lat: number; grad: number }
export interface World {
  time: number; dt: number;
  cam: { pos: V3; tgt: V3; fov: number; sx: number; sy: number; roll: number };
  expo: number; ambT: V3; ambB: V3; shSoft: number; shTgt: V3; shR: number;
  bgT: V3; bgB: V3; bgG: V3; bgGr: number; bgP: V3; bgFade: number;
  L: Light[]; fire: number; fireTemp: number; planeY: number;
  fl: { wheel: number; kiln: number; cyc: number; wood: number; R: number; spin: number; refl: number; wet: number; col: V3; cont: [number, number, number, number] };
  gobo: [number, number, number, number]; seat: [number, number, number, number]; cups: Float32Array; cloud: number;
  bloom: number; vig: number; grain: number; ca: number; con: number; sat: number; black: number; tint: V3; fade: [number, number, number, number];
  sunD: V3; sunC: V3; sunK: number; sunX: number;
  dof: number; focus: number; spin: number; vel: number; fly: number; aud: number;
}
export const light = (C: V3, U: V3, V: V3, I: V3, on = 1, lat = 0, grad = 1): Light => ({ C, U, V, I, on, lat, grad });
export function defaults(): World {
  return {
    time: 0, dt: 0.016, cam: { pos: [0, 2, 12], tgt: [0, 1.7, 0], fov: 0.45, sx: 0, sy: 0, roll: 0 },
    expo: 1, ambT: [0, 0, 0], ambB: [0, 0, 0], shSoft: 0.03, shTgt: [0, 1.4, 0], shR: 3.2,
    bgT: [0, 0, 0], bgB: [0, 0, 0], bgG: [0, 0, 0], bgGr: 0.1, bgP: [0, 0, -1], bgFade: 12,
    L: [0, 1, 2, 3].map(() => light([0, 5, 0], [1, 0, 0], [0, 0, 1], [0, 0, 0], 0)),
    fire: 0, fireTemp: 0, planeY: 0,
    fl: { wheel: 0, kiln: 0, cyc: 0, wood: 0, R: 1.55, spin: 0, refl: 0.6, wet: 1, col: [0.5, 0.5, 0.5], cont: [0, 0, 0.5, 0.8] },
    gobo: [0, 0, 0, 0], seat: [0, 0, 0, 0], cups: new Float32Array(32), cloud: 0, bloom: 0.05, vig: 0.6, grain: 0.02, ca: 0.0, con: 1.15, sat: 1.1, black: 0, tint: [1, 1, 1], fade: [0, 0, 0, 0],
    sunD: [-0.6, 0.6, 0.3], sunC: [1, 1, 1], sunK: 0, sunX: 0, dof: 0, focus: 10, spin: 0, vel: 0, fly: 0, aud: 0,
  };
}
export type Pass = 'main' | 'refl' | 'shadow';
export interface Drawer {
  opaque(pass: Pass): void;                      // 实体
  volume?(half: Target): boolean;                // 半分辨率体积光（火、雾），返回是否画了东西
  additive?(): void;                             // 粒子与光线，叠加到已解析的 HDR 上
}
const FS = 200;
export class Engine {
  frame = new Float32Array(FS); ubo: WebGLBuffer;
  w = 0; h = 0; scale = 1; msaa = 4;
  ms: WebGLFramebuffer | null = null; msC: WebGLRenderbuffer | null = null; msD: WebGLRenderbuffer | null = null;
  scene!: Target; post!: Target; refl!: Target; half!: Target; halfB!: Target; bloom: Target[] = [];
  shadowTex: WebGLTexture; shadowFbo: WebGLFramebuffer; shadowS: WebGLSampler; rawS: WebGLSampler; shRes = 1536;
  noise3: WebGLTexture; leaf: WebGLTexture;
  P: Record<string, Prog> = {};
  floor: Mesh; vp: M4 = ident(); view: M4 = ident(); proj: M4 = ident(); ivp: M4 = ident(); svp: M4 = ident();
  progs: Prog[] = [];
  constructor(public gl: GL, public caps: Caps) {
    this.ubo = gl.createBuffer()!; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, FS * 4, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.shRes = caps.mobile ? 1024 : 1536; this.msaa = caps.msaa;
    const st = tex2D(gl, { w: this.shRes, h: this.shRes, ifmt: gl.DEPTH_COMPONENT24, fmt: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT, min: gl.NEAREST, mag: gl.NEAREST });
    this.shadowTex = st; this.shadowFbo = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    const smp = (cmp: boolean) => { const s = gl.createSampler()!; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, cmp ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, cmp ? gl.LINEAR : gl.NEAREST]] as const) gl.samplerParameteri(s, k, v); if (cmp) { gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } return s; };
    this.shadowS = smp(true); this.rawS = smp(false);
    gl.bindSampler(8, this.shadowS); gl.bindSampler(9, this.rawS);
    this.noise3 = gl.createTexture()!;
    const q = 60; this.floor = mesh(gl, [{ loc: 0, size: 2, data: new Float32Array([-q, -q, q, -q, -q, q, q, q]) }], undefined, gl.TRIANGLE_STRIP);
    this.add('bg', 'full.vert', 'bg.frag'); this.add('floor', 'floor.vert', 'floor.frag');
    this.add('down', 'full.vert', 'down.frag'); this.add('up', 'full.vert', 'up.frag'); this.add('final', 'full.vert', 'final.frag'); this.add('copy', 'full.vert', 'copy.frag'); this.add('upvol', 'full.vert', 'upvol.frag');
    this.leaf = this.buildLeaf(); this.add('dofa', 'full.vert', 'dofa.frag'); this.add('dof', 'full.vert', 'dof.frag'); this.add('dofb', 'full.vert', 'dofb.frag'); this.buildNoise();
  }
  /** 窗外那丛竹子的影子。 */
  private buildLeaf() {
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const leaf = (px: number, py: number, a: number, l: number) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.save(); x.translate(px + ox, py + oy); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.32, -l * 0.115, l, 0); x.quadraticCurveTo(l * 0.32, l * 0.115, 0, 0); x.fill(); x.restore(); } };
    for (let i = 0; i < 13; i++) { const px = r() * N, py = r() * N, b = 0.9 + r() * 0.9; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(b) * 90, py - Math.sin(b) * 90); x.stroke(); const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) leaf(px, py, b + (k - (n - 1) / 2) * 0.42 + (r() - 0.5) * 0.2, 52 + r() * 48); }
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t;
  }
  add(name: string, v: string, f: string, d: Record<string, string | number> = {}) { const p = new Prog(this.gl, name, v, f, d); this.P[name] = p; this.progs.push(p); return p; }
  /** 0..1 的编译进度 */
  poll() { let n = 0; for (const p of this.progs) if (p.poll(this.caps.par)) n++; return n / this.progs.length; }
  private buildNoise() {
    const gl = this.gl, N = 64, p = new Prog(gl, 'gen3d', 'full.vert', 'gen3d.frag');
    gl.bindTexture(gl.TEXTURE_3D, this.noise3); gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, N, N, N);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); p.use();
    for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.noise3, 0, z); p.f('uZ', (z + 0.5) / N); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindTexture(gl.TEXTURE_3D, this.noise3); gl.generateMipmap(gl.TEXTURE_3D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]] as const) gl.texParameteri(gl.TEXTURE_3D, k, v);
    gl.deleteFramebuffer(f);
  }
  resize(w: number, h: number) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === this.w && h === this.h) return;
    const gl = this.gl; this.w = w; this.h = h;
    if (this.ms) { gl.deleteFramebuffer(this.ms); gl.deleteRenderbuffer(this.msC); gl.deleteRenderbuffer(this.msD); this.ms = null; }
    for (const t of [this.scene, this.post, this.refl, this.half, this.halfB, ...this.bloom]) freeTarget(gl, t);
    if (this.msaa > 1) {
      this.ms = gl.createFramebuffer(); this.msC = gl.createRenderbuffer(); this.msD = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.msaa, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msC);
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.msD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.msaa, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msD);
    }
    this.scene = target(gl, w, h, gl.RGBA16F, { depthTex: true });
    this.post = target(gl, w, h, gl.RGBA16F);
    this.refl = target(gl, w / 2, h / 2, gl.RGBA16F, { depthRb: true, mips: true });
    this.half = target(gl, w / 2, h / 2, gl.RGBA16F); this.halfB = target(gl, w / 2, h / 2, gl.RGBA16F);
    this.bloom = []; let bw = w / 2, bh = h / 2; const fmt = gl.R11F_G11F_B10F;
    for (let i = 0; i < 7 && Math.min(bw, bh) > 4; i++) { this.bloom.push(target(gl, bw, bh, fmt)); bw /= 2; bh /= 2; }
  }
  private upload(W: World, vp: M4, view: M4, proj: M4, ivp: M4, cam: V3, mir: number) {
    const f = this.frame; f.set(vp, 0); f.set(view, 16); f.set(proj, 32); f.set(ivp, 48); f.set(this.svp, 64);
    let o = 80; const v4 = (a: ArrayLike<number>, w: number) => { f[o++] = a[0]; f[o++] = a[1]; f[o++] = a[2]; f[o++] = w; };
    v4(cam, W.time % 3600); f[o++] = this.w; f[o++] = this.h; f[o++] = 1 / this.w; f[o++] = 1 / this.h;
    v4(W.ambT, W.expo); v4(W.ambB, W.shSoft); v4(W.bgT, 0); v4(W.bgB, 0); v4(W.bgG, W.bgGr); v4(norm(W.bgP), W.bgFade);
    for (const l of W.L) v4(l.C, 1); for (const l of W.L) v4(l.U, l.lat); for (const l of W.L) v4(l.V, l.grad); for (const l of W.L) v4([l.I[0] * l.on, l.I[1] * l.on, l.I[2] * l.on], l.on > 0.0005 ? 1 : 0);
    v4([mir, W.planeY, W.fire], W.fireTemp); v4([W.spin, W.aud, W.vel], 1); v4(norm(W.sunD), W.sunX); v4(W.sunC, W.sunK);
    const gl = this.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, f);
  }
  common(p: Prog) { const gl = this.gl; p.t('uN3', 7, this.noise3, gl.TEXTURE_3D); p.t('uShadow', 8, this.shadowTex); p.t('uShadowRaw', 9, this.shadowTex); p.t('uLeaf', 11, this.leaf); return p; }
  tri() { this.gl.bindVertexArray(null); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  render(W: World, d: Drawer, canvasW: number, canvasH: number, dry = false) {
    const gl = this.gl, asp = this.w / this.h, c = W.cam;
    const up: V3 = [Math.sin(c.roll), Math.cos(c.roll), 0];
    this.view = lookAt(c.pos, c.tgt, up); this.proj = persp(c.fov, asp, 0.05, 90, c.sx, c.sy); mul(this.proj, this.view, this.vp); invert(this.vp, this.ivp);
    // ---- 阴影
    const K = W.L[0]; const ld = sub(K.C, W.shTgt), dist = Math.hypot(...ld);
    const sv = lookAt(K.C, W.shTgt, Math.abs(ld[1]) > dist * 0.98 ? [0, 0, 1] : [0, 1, 0]), sp = persp(2 * Math.atan(W.shR / dist), 1, Math.max(0.3, dist - W.shR * 2.2), dist + W.shR * 2.6); mul(sp, sv, this.svp);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    this.upload(W, this.svp, sv, sp, this.ivp, K.C, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo); gl.viewport(0, 0, this.shRes, this.shRes); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    if (K.on > 0.001) d.opaque('shadow');
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // ---- 倒影
    const Y = W.planeY, mir = ident(); mir[5] = -1; mir[13] = 2 * Y;
    const rv = mul(this.vp, mir), rpos: V3 = [c.pos[0], 2 * Y - c.pos[1], c.pos[2]];
    if (W.fl.refl > 0.001) {
      this.upload(W, rv, this.view, this.proj, this.ivp, rpos, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.refl.fbo); gl.viewport(0, 0, this.refl.w, this.refl.h); gl.clearColor(W.bgB[0] * W.expo, W.bgB[1] * W.expo, W.bgB[2] * W.expo, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      d.opaque('refl'); gl.bindTexture(gl.TEXTURE_2D, this.refl.tex); gl.generateMipmap(gl.TEXTURE_2D);
    }
    // ---- 主画面
    this.upload(W, this.vp, this.view, this.proj, this.ivp, c.pos, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms ?? this.scene.fbo); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); this.common(this.P.bg.use()).f4('uCl', W.cloud, W.time, 0, 0); this.tri(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (W.fl.wheel + W.fl.kiln + W.fl.cyc + W.fl.wood > 0.002) {
      const p = this.common(this.P.floor.use()), F = W.fl;
      p.t('uRefl', 0, this.refl.tex); p.f4('uFW', F.wheel, F.kiln, F.cyc, F.wood).f4('uFP', F.R, F.spin, F.refl, F.wet).f4('uCont', ...F.cont).v3('uFlC', F.col).f4('uGoboP', ...W.gobo).f4('uSeat', ...W.seat).f4v('uCups', W.cups);
      if (this.goboTex) p.t('uGobo', 1, this.goboTex); else p.t('uGobo', 1, this.refl.tex);
      draw(gl, this.floor);
    }
    d.opaque('main');
    if (this.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.fbo);
      gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    // ---- 体积（半分辨率）
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    if (d.volume) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.half.fbo); gl.viewport(0, 0, this.half.w, this.half.h);
      if (d.volume(this.half)) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fbo); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.P.upvol.use().t('uT', 0, this.half.tex).f4('uP', 1 / this.half.w, 1 / this.half.h, 0, 0); this.tri(); gl.disable(gl.BLEND); }
    }
    if (d.additive) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fbo); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); d.additive(); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); }
    const dofOn = W.dof > 0.001;
    if (dofOn) { // 半幅三步：打包 → 取圆盘 → 抹匀，结果落在 halfB
      const A = this.halfB, B = this.half; const go = (t: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, t.w, t.h); };
      go(A); this.P.dofa.use().t('uT', 0, this.scene.tex).t('uD', 1, this.scene.depth as WebGLTexture).f4('uL', W.focus, W.dof, 0.05, 90); this.tri();
      go(B); this.P.dof.use().t('uT', 0, A.tex).f4('uP', 0, 0, asp, 0.030); this.tri();
      go(A); this.P.dofb.use().t('uT', 0, B.tex).f4('uP', 1 / B.w, 1 / B.h, 0, 0); this.tri();
    }
    // ---- 泛光
    const B = this.bloom; let pt: Target = this.scene; const dn = this.P.down.use();
    for (let i = 0; i < B.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i].fbo); gl.viewport(0, 0, B[i].w, B[i].h); dn.t('uT', 0, pt.tex).f4('uP', 1 / pt.w, 1 / pt.h, i === 0 ? 1 : 0, 0); this.tri(); pt = B[i]; }
    const u = this.P.up.use(); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = B.length - 1; i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, B[i - 1].fbo); gl.viewport(0, 0, B[i - 1].w, B[i - 1].h); u.t('uT', 0, B[i].tex).f4('uP', 1 / B[i].w, 1 / B[i].h, 0.62, 0); this.tri(); }
    gl.disable(gl.BLEND);
    if (dry) return;
    // ---- 出片
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvasW, canvasH);
    this.P.final.use().t('uT', 0, this.scene.tex).t('uB', 1, B[0].tex).f4('uG', W.bloom, W.vig, W.grain, W.ca).f4('uG2', W.con, W.sat, W.black, 0).v3('uTint', W.tint).f4('uFade', ...W.fade).t('uDof', 2, this.halfB.tex).t('uD', 3, this.scene.depth as WebGLTexture).f4('uL', W.focus, W.dof, 0.05, 90).f('uDk', dofOn ? 1 : 0); this.tri();
  }
  goboTex: WebGLTexture | null = null;
}
