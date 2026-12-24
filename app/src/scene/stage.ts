import { type GL, type Caps, Prog, tex2D, mesh, draw, target, type Mesh, type Target } from '../gl/gl';
import { type V3, type M4, trs, clamp, mix, sstep, invert, xform } from '../gl/math';
import { Engine, type World, type Drawer, type Pass, defaults } from './engine';
import { PN, writeProfile, type Shape, type P2 } from './profile';
import { counts, genR, VASE_H, VASE_R, TOTAL_DAYS, HOURS } from '../data/data';
import { Shards } from './shards';
import { CUPS, SEAT, WARES, STARS, Board, goatArt, verseArt } from './wares';

const ROWS = 24;
export interface GlazeMat { absorb: V3; thick: number; body: V3; rough: number; crack: [number, number, number, number]; groove: number; spot: number; rim: number; foot: number; scat: V3; wrap: number; mott: V3; mottAmt: number; crackScale: number }
export const TIANQING: GlazeMat = { absorb: [0.735, 0.340, 0.345], thick: 0.56, body: [0.66, 0.645, 0.61], rough: 0.125, crack: [0.55, 0.35, 0, 0.55], groove: 1, spot: 0, rim: 0.85, foot: 1, scat: [0.016, 0.029, 0.031], wrap: 0.42, mott: [0, 0, 0], mottAmt: 0, crackScale: 1 };
export const MISE: GlazeMat = { absorb: [0.70, 0.45, 0.86], thick: 0.66, body: [0.60, 0.575, 0.53], rough: 0.10, crack: [0, 0, 0, 0], groove: 0, spot: 0, rim: 0.3, foot: 0.6, scat: [0.020, 0.026, 0.010], wrap: 0.4, mott: [0, 0, 0], mottAmt: 0, crackScale: 1 };
const gm = (a: V3, thick: number, body: V3, rough: number, o: Partial<GlazeMat> = {}): GlazeMat => ({ absorb: a, thick, body, rough, crack: [0, 0, 0, 0], groove: 0, spot: 0, rim: 0.12, foot: 0.8, scat: [0.012, 0.012, 0.012], wrap: 0.35, mott: [0, 0, 0], mottAmt: 0, crackScale: 0.6, ...o });
/** 橘釉 玳瑁 梅子青 油滴 紫金，各随其人。 */
export const CUPM: GlazeMat[] = [
  gm([0.10, 0.92, 2.6], 0.62, [0.80, 0.72, 0.62], 0.10, { rim: 0 }),
  gm([0.42, 1.15, 2.7], 0.50, [0.72, 0.62, 0.46], 0.09, { mott: [0.050, 0.020, 0.010], mottAmt: 0.92 }),
  gm([1.10, 0.40, 0.70], 0.70, [0.64, 0.63, 0.56], 0.085, { crack: [0.5, 0.3, 1, 0.35] }),
  gm([4.2, 4.6, 4.2], 0.9, [0.30, 0.27, 0.27], 0.075, { mott: [0.42, 0.45, 0.50], mottAmt: 1.85, rim: 0.5 }),
  gm([0.92, 1.52, 1.10], 1.02, [0.52, 0.45, 0.46], 0.11, { rim: 0.3, spot: 0.5 }),
];
export const YOU_GLAZE: Record<string, GlazeMat> = {
  tianqing: { ...TIANQING, groove: 0, thick: 0.46, crack: [0.4, 0.25, 1, 0.4], foot: 0.8, crackScale: 0.55 },
  mise: { ...MISE, thick: 0.6, foot: 0.8 },
  yuebai: gm([0.46, 0.225, 0.165], 0.56, [0.74, 0.735, 0.715], 0.11, { rim: 0.1 }),
  jihong: gm([0.30, 2.5, 2.2], 0.74, [0.70, 0.55, 0.50], 0.085, { rim: 0 }),
  yaobian: gm([3.3, 2.9, 2.0], 0.82, [0.30, 0.31, 0.36], 0.065, { mott: [0.016, 0.045, 0.165], mottAmt: 0.72, rim: 0.45 }),
};
export class Stage implements Drawer {
  E: Engine; W: World = defaults(); gl: GL;
  prof = new Float32Array(PN * 4 * ROWS); profTex: WebGLTexture; dayTex: WebGLTexture; crackTex: WebGLTexture; ampTex: WebGLTexture; ampB: WebGLTexture;
  /** 同一个旋转网格的三档：带棱的和窑壁用 lathe，圆器用 latheMid，影子、倒影、茶汤和远处的盏用 latheLo。三角形小过像素时，多重采样会成倍地重复着色。 */
  lathe: Mesh; latheMid: Mesh; latheLo: Mesh; quad: Mesh; far = false;
  clay = { on: 1, top: 1, wet: 1, coat: -9, lipY: VASE_H, spin: 0, wob: 0, mark: [0, 0.006, 0, 0] as [number, number, number, number], touch: [0, 0.1, 0] as [number, number, number], heat: 0, hot: [0, 0, 0] as V3 };
  vase = { on: 0, spin: 0, heat: 0, hot: [0, 0, 0] as V3, mat: { ...TIANQING } as GlazeMat, mark: [0, 0.006, 0, 0] as [number, number, number, number], ring: [0, 0, 0, 0] as [number, number, number, number], pos: [0, 0, 0] as V3, tilt: 0, scale: 1 };
  kiln = { on: 0, heat: 0, day: 0, door: 0, hole: 0.55, holeY: 1.75, doorZ: 5.2, flame: 0, height: 3.1, turb: 1, hour: 23, hi: 0, grow: 1 };
  ember = { n: 0, size: 0.03, k: 1, speed: 1 }; dust = { n: 0, size: 0.012, k: 0 };
  /** 换器：a→b，k 变形进度，cut 分界线高度。索引 -1 是主瓶。 */
  ware = { on: 0, a: 0, b: 0, k: 0, cut: 0, dir: 0, glow: 0, spin: 0, pos: [0, 0, 0] as V3, tilt: 0 };
  sh!: Shards; shard = { on: 0, t: 0, back: 0, gaps: [0, 0, 0, 0], flow: new Float32Array(4), glow: new Float32Array(4), crack: new Float32Array(4), patch: 0, hl: 0, spin: 0, pos: [0, 0, 0] as V3 };
  /** 开场与访客成器时用的光线母线。 */
  lines = { on: 0, row: 1, raw: 0, draw: 1, up: 1, spin: 0, step: 0.05, n: 1, w: 2.2, k: 1, H: VASE_H, org: [0, 0, 0] as V3, sx: 1.75, sy: 1.2, cx: 0, cy: 1.2, ink: [1, 0.55, 0.22] as V3 };
  intro = { t: 0 }; clayCut = [0, 0, 0] as V3;
  tea = { on: 0, lift: new Float32Array(6), ripple: new Float32Array(6), spin: new Float32Array(6), steam: 0, level: 1 };
  /** 访客自己的那只盏。 */
  you = { on: 0, rise: 9, k: 1, spin: 0, lift: 0, flip: 0, wet: 1, cut: -9, glow: 0, mark: 0, h: 0.52, r: 0.42, mat: { ...TIANQING, groove: 0, thick: 0.46, crack: [0, 0, 0, 0], foot: 0.8, crackScale: 0.6 } as GlazeMat, foot: 0.2, pos: [SEAT[0], 0, SEAT[1]] as V3, tea: 0 };
  signTex: WebGLTexture; youLip = 0.5; cupLip: number[] = [];
  zoe = 0; zoeBase = 0; faceOff = 0;
  radar = { sweep: 0, lit: 1, dim: -1, dimK: 0, found: -1, pulse: 0 };
  board: Board; nights = { n: 0, k: 0 }; layers = { e: 0 }; omni = { face: -1, k: 0, all: 0 };
  artC: WebGLTexture; artG: WebGLTexture; stars = STARS.slice(); fontReady = false;
  dent = new Float32Array(200); portraitShot = false;
  constructor(gl: GL, caps: Caps) {
    this.gl = gl; this.E = new Engine(gl, caps);
    this.profTex = tex2D(gl, { w: PN, h: ROWS, ifmt: gl.RGBA32F, fmt: gl.RGBA, type: gl.FLOAT, min: gl.NEAREST, mag: gl.NEAREST });
    const d = new Float32Array(2048); for (let i = 0; i < counts.length; i++) d[i] = counts[i];
    this.dayTex = tex2D(gl, { w: 2048, h: 1, ifmt: gl.R16F, fmt: gl.RED, type: gl.FLOAT, data: d, mips: true });
    this.ampTex = tex2D(gl, { w: 24, h: 1, ifmt: gl.R16F, fmt: gl.RED, type: gl.FLOAT, min: gl.NEAREST, mag: gl.NEAREST });
    this.ampB = tex2D(gl, { w: 64, h: 1, ifmt: gl.RG16F, fmt: gl.RG, type: gl.FLOAT, wrapS: gl.REPEAT });
    const grid = (A: number, B: number) => {
      const uv = new Float32Array((A + 1) * (B + 1) * 2), ix = new Uint32Array(A * B * 6); let k = 0;
      for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { uv[k++] = i / A; uv[k++] = j / B; } k = 0;
      for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, e = c + 1; ix[k++] = a; ix[k++] = c; ix[k++] = b; ix[k++] = b; ix[k++] = c; ix[k++] = e; }
      return mesh(gl, [{ loc: 0, size: 2, data: uv }], ix);
    };
this.lathe = caps.mobile ? grid(128, 300) : grid(192, 420); this.latheMid = caps.mobile ? grid(96, 160) : grid(128, 220); this.latheLo = grid(64, 100);
    this.quad = mesh(gl, [{ loc: 0, size: 2, data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]) }], undefined, gl.TRIANGLE_STRIP);
    const E = this.E; for (let i = 1; i <= 5; i++) E.add('w' + i, 'lathe.vert', 'ware.frag', { KIND: i });
    E.add('clay', 'lathe.vert', 'clay.frag'); E.add('depth', 'lathe.vert', 'depth.frag'); E.add('glaze', 'lathe.vert', 'glaze.frag'); E.add('kiln', 'lathe.vert', 'kiln.frag'); E.add('door', 'lathe.vert', 'door.frag'); E.add('fire', 'full.vert', 'fire.frag'); E.add('spark', 'spark.vert', 'spark.frag'); E.add('shard', 'shard.vert', 'glaze.frag', { SHARD: 1 }); E.add('shardD', 'shard.vert', 'depth.frag'); E.add('seam', 'seam.vert', 'seam.frag'); E.add('gen', 'gen.vert', 'gen.frag'); E.add('tea', 'lathe.vert', 'tea.frag'); E.add('steam', 'steam.vert', 'steam.frag');
    this.signTex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.signTex); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, 512, 512); this.artParams(gl.CLAMP_TO_EDGE);
    this.sh = new Shards(gl);
    // 开片网
    const N = 1024, cp = new Prog(gl, 'crack', 'full.vert', 'crack.frag'); const t = target(gl, N, N, gl.RGBA8, { mips: true, wrap: gl.REPEAT });
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); cp.use(); E.tri(); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D);
    if (caps.anisoExt) gl.texParameterf(gl.TEXTURE_2D, caps.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, caps.aniso); this.crackTex = t.tex; gl.deleteFramebuffer(t.fbo);
    this.staticRows();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.artG = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.artG); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, goatArt()); gl.generateMipmap(gl.TEXTURE_2D); this.artParams(gl.REPEAT);
    this.artC = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.artC); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, 2048, 1024); this.artParams(gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.setYou([0.4, 0.5, 0.35, 0.6, 0.42, 0.5, 0.3, 0.55]);
    this.board = new Board(() => '"Zhuque", "Songti SC", serif'); this.paintVerse();
  }
  private artParams(w: number) { const gl = this.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.E.caps.anisoExt) gl.texParameterf(gl.TEXTURE_2D, this.E.caps.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.E.caps.aniso); }
  private subArt(x: number, cv: HTMLCanvasElement, mip = true) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.artC); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }
  /** 题诗要等字体到位再画一遍。 */
  paintVerse() { const v = verseArt('"Zhuque", "Songti SC", serif'); this.subArt(0, v, false); this.subArt(1024, v, false); this.board.dirty = true; this.subArt(512, this.board.draw(), false); this.subArt(1536, this.board.cv); }
  /** 17 行：每周原始提交数，没有平滑过的样子。 */
  private rawRow() {
    const P = this.prof, src = PN * 4, dst = 17 * PN * 4; for (let k = 0; k < PN; k++) { const x = 51 + (k / (PN - 1)) * 256, i = Math.min(306, Math.floor(x)), f = x - i, at = (o: number) => P[src + i * 4 + o] * (1 - f) + P[src + (i + 1) * 4 + o] * f, y = at(1), w = Math.floor((y / VASE_H) * (TOTAL_DAYS / 7)); let c = 0; for (let d = 0; d < 7; d++) c += counts[w * 7 + d] || 0; const r = w * 7 < counts.length ? VASE_R * Math.sqrt(c / 7 / 2.42) : at(0); P[dst + k * 4] = r; P[dst + k * 4 + 1] = y; } this.upRow(17);
  }
  polyRow(i: number, pts: P2[]) { // 任意折线直接写进一行
    const L = [0]; for (let k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const T = L[L.length - 1]; let j = 0;
    for (let k = 0; k < PN; k++) { const t = (k / (PN - 1)) * T; while (j < pts.length - 2 && L[j + 1] < t) j++; const f = (t - L[j]) / (L[j + 1] - L[j]); this.prof.set([mix(pts[j][0], pts[j + 1][0], f), mix(pts[j][1], pts[j + 1][1], f), 0, t], (i * PN + k) * 4); }
    this.upRow(i);
  }
  upRow(i: number) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.profTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, PN, 1, gl.RGBA, gl.FLOAT, this.prof, i * PN * 4); }
  row(i: number, s: Shape) { const b = writeProfile(this.prof.subarray(i * PN * 4, (i + 1) * PN * 4), s); this.upRow(i); return b; }
  private staticRows() {
    // 1: 成品瓶  2: 窑膛（法线朝里）  3: 窑门
    const full = this.vaseShape(); this.vaseLip = this.row(1, full).lipY;
    const dome: P2[] = []; const R = 5.9, H = 3.6; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI / 2; dome.push([Math.sin(a) * R + 0.001, H + Math.cos(a) * 2.6]); } dome.push([R, 0]); this.polyRow(2, dome);
    CUPS.forEach((c, i) => { this.cupLip[i] = this.row(10 + i, c.shape).lipY; }); this.polyRow(16, [[0, 0], [1, 0]]); this.rawRow();
    WARES.forEach((w, i) => { this.wareLip[i] = this.row(4 + i, w.shape).lipY; });
  }
  private zero4 = new Float32Array(4);
  wareLip: number[] = [];
  vaseLip = VASE_H;
  vaseShape(): Shape { const o: P2[] = [], n = 220; for (let i = 0; i < n; i++) { const y = 0.05 + (VASE_H - 0.05) * (i / (n - 1)); o.push([genR(y / VASE_H), y]); } return { outer: o, th: (y, r) => Math.min(mix(0.07, 0.05, sstep(0, 0.6, y)), r * 0.42), foot: { r: o[0][0] * 0.985, h: 0.05, w: 0.09 }, floorY: 0.2 }; }
  setDoor(R: number) { const d = 0.8; this.polyRow(3, [[R * 1.22, -d], [R, -0.02], [R + 0.03, 0], [Math.max(R * 1.7, R + 0.5), 0], [18, 0]]); }
  buildClay() {
    const c = this.clay, H = VASE_H, top = clamp(c.top, 0.055, 1), yT = Math.max(top * H, 0.3), n = 150, outer: P2[] = [];
    const early = 1 - sstep(0.05, 0.24, top);
    for (let i = 0; i < n; i++) {
      const y = 0.05 + (yT - 0.05) * (i / (n - 1)), t = y / H; let r = genR(t);
      r += early * 0.17 * Math.sqrt(clamp(1 - Math.pow(y / (yT * 1.15), 2)));
      const q = t * (this.dent.length - 1), a = Math.floor(q), f = q - a; r += this.dent[a] * (1 - f) + this.dent[Math.min(this.dent.length - 1, a + 1)] * f;
      const rim = sstep(yT - 0.16, yT, y); r += rim * 0.02 * (1 - sstep(0.9, 1, top)); outer.push([Math.max(0.1, r), y]);
    }
    const thick = mix(0.2, 0.05, sstep(0.05, 0.5, top));
    const th = (y: number, r: number) => Math.min(thick * mix(1.4, 1, sstep(0, 0.6, y)), r * 0.42);
    const b = this.row(0, { outer, th, foot: { r: outer[0][0] * 0.985, h: 0.045, w: 0.09 }, floorY: Math.min(0.2, yT * 0.55) }); c.lipY = b.lipY;
  }
  /** 火口高度与卷积后的火光，按钟头写进贴图。第 i 个火口对应 i+5 点，这样 23 点正对看火孔。 */
  setFlames(grow: number, boost: (h: number) => number) {
    const gl = this.gl, a = new Float32Array(24), b = new Float32Array(128);
    for (let i = 0; i < 24; i++) { const h = (i + 5) % 24; a[i] = (HOURS[h] / 224) * grow * boost(h); }
    for (let j = 0; j < 64; j++) { let s = 0, w = 0, s2 = 0, w2 = 0; for (let i = 0; i < 24; i++) { let d = Math.abs((j + 0.5) / 64 - i / 24); d = Math.min(d, 1 - d); const g = Math.exp(-((d / 0.12) ** 2)), g2 = Math.exp(-((d / 0.028) ** 2)); s += g * a[i]; w += g; s2 += g2 * a[i]; w2 += g2; } b[j * 2] = s / w; b[j * 2 + 1] = s2 / Math.max(w2, 0.3); }
    gl.bindTexture(gl.TEXTURE_2D, this.ampTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 24, 1, gl.RED, gl.FLOAT, a);
    gl.bindTexture(gl.TEXTURE_2D, this.ampB); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 1, gl.RG, gl.FLOAT, b);
  }
  bindLathe(p: Prog, m: M4, a: number, b = a, k = 0, poly: [number, number, number, number] = [0, 0, 0, 0], wob = 0) {
    p.t('uProf', 6, this.profTex).f4('uRow', a, b, k, 0).m4('uModel', m).f4('uPoly', ...poly).f4('uWob', wob, this.W.time * 9, wob * 0.6, 0); return p;
  }
  fireU(p: Prog) { return p.t('uAmpB', 10, this.ampB); }
  glazeU(p: Prog, g: GlazeMat, lipY: number, heat = 0, hot: V3 = [0, 0, 0], occ = 4.2) {
    this.E.common(p); p.t('uDay', 0, this.dayTex).t('uCrack', 1, this.crackTex).f4('uGeo', VASE_H, TOTAL_DAYS / 7, 0.0016, 0.0052)
      .f4('uGA', ...g.absorb, g.thick).f4('uGB', ...g.body, g.rough).f4('uGC', ...g.crack).f4('uGD', g.groove, g.spot, g.rim, g.foot).f4('uGE', ...g.scat, g.wrap).f4('uGF', ...g.mott, g.mottAmt)
      .f4('uGG', lipY, heat, g.crackScale, occ).v3('uHot', hot).f4('uMark', 0, 0.006, 0, 0).f4('uRing', 0, 0, 0, 0).f4('uCut', 0, 0, 0, 0).f4('uFac', -1, 0, 0, 0).f4('uMk', 1, 0, 0, 0).f('uFine', occ < 2 ? 3 : 1).t('uSign', 2, this.signTex); return p;
  }
  private grid(pass: Pass, far = false, edged = false) { return pass !== 'main' || far ? this.latheLo : edged ? this.lathe : this.latheMid; }
  opaque(pass: Pass) {
    const gl = this.gl, E = this.E, c = this.clay, v = this.vase, k = this.kiln, sh = pass === 'shadow';
    if (c.on > 0.001) {
      const p = this.bindLathe(E.P[sh ? 'depth' : 'clay'].use(), trs([0, 0, 0], c.spin), 0, 0, 0, [0, 0, 0, 0], c.wob);
      if (!sh) { E.common(p); this.fireU(p); p.t('uDay', 0, this.dayTex).f4('uGeo', VASE_H, TOTAL_DAYS / 7, 0.0016, 0.0052).f4('uClay', c.wet, c.coat, c.heat, c.lipY).f4('uMark', ...c.mark).f4('uTouch', c.touch[0], c.touch[1], c.touch[2], 0).v3('uHot', c.hot).f4('uCut', ...this.clayCut, 0); }
      draw(gl, this.grid(pass));
    }
    if (v.on > 0.001) {
      const p = this.bindLathe(E.P[sh ? 'depth' : 'glaze'].use(), trs(v.pos, v.spin, v.scale, v.tilt), 1);
      if (!sh) { this.fireU(p); this.glazeU(p, v.mat, this.vaseLip, v.heat, v.hot); p.f4('uMark', ...v.mark).f4('uRing', ...v.ring); }
      draw(gl, this.grid(pass));
    }
    const w = this.ware;
    if (w.on > 0.001) {
      const m = trs(w.pos, w.spin, 1, w.tilt);
      if (w.dir === 0) this.drawWare(w.a, pass, m, [0, 0, 0, 0]);
      else { this.drawWare(w.a, pass, m, [w.cut, -1, w.glow, 0]); this.drawWare(w.b, pass, m, [w.cut, 1, w.glow, 0]); }
    }
    if (this.tea.on > 0.001) for (let i = 0; i < 5; i++) this.drawCup(i, pass);
    if (this.you.on > 0.001) this.drawYou(pass);
    const s = this.shard;
    if (s.on > 0.001) {
      const m = trs(s.pos, s.spin); if (pass === 'main' || s.t > 0) this.sh.pose(s.t, s.back, 0, s.gaps);
      const pt = (q: Prog, mode: number, hide: number) => q.t('uPose', 5, this.sh.tex).m4('uModel', m).f4('uSh', mode, hide, 0, 0), pch = s.patch > 0.001 ? 1 : 0;
      if (sh) { const q = E.P.shardD.use(); pt(q, 0, 0); draw(gl, this.sh.mesh); }
      else {
        const q = E.P.shard.use(); this.glazeU(q, v.mat, this.vaseLip); this.fireU(q); const op = clamp(s.t * 6) * (1 - sstep(0.75, 1, s.back)); q.f4('uPatch', s.patch, 0, op, 0); pt(q, 0, s.back > 0.02 || s.hl > 0 ? 1 : 0); draw(gl, this.sh.mesh);
        if ((s.back > 0.02 || s.hl > 0) && s.t > 0) { pt(q, 2, 0); q.f4('uPatch', s.patch, s.hl, 1, 0); draw(gl, this.sh.mesh); }
        if (pch) { pt(q, 1, 0); draw(gl, this.sh.mesh); }
        const cr = s.crack; if (cr[0] + cr[1] + cr[2] + cr[3] > 0 && s.t <= 0) { const g = E.common(E.P.seam.use()); g.m4('uModel', m).f4v('uFlow', cr).f4v('uGlow', this.zero4).f('uDark', 1).f('uThin', 0.0015); draw(gl, this.sh.seams); }
        const fl = s.flow; if (fl[0] + fl[1] + fl[2] + fl[3] > 0) { const g = E.common(E.P.seam.use()); g.m4('uModel', m).f4v('uFlow', fl).f4v('uGlow', s.glow).f('uDark', 0).f('uThin', 0); draw(gl, this.sh.seams); }
      }
    }
    if (pass === 'main' && k.on > 0.001) { const p = this.bindLathe(E.P.kiln.use(), trs([0, 0, 0]), 2); E.common(p); this.fireU(p); p.f4('uKl', k.on, k.heat, k.day, 0); draw(gl, this.lathe); }
    if (pass === 'main' && k.door > 0.001) { this.setDoor(k.hole); const p = this.bindLathe(E.P.door.use(), trs([0, k.holeY, k.doorZ], 0, 1, Math.PI / 2), 3); E.common(p); this.fireU(p); p.f4('uDo', k.hole, k.door, k.doorZ, k.holeY); draw(gl, this.lathe); }
  }
  private drawCup(i: number, pass: Pass) {
    const gl = this.gl, E = this.E, c = CUPS[i], T = this.tea, sh = pass === 'shadow', y = T.lift[i], m = trs([c.pos[0], y, c.pos[1]], T.spin[i]);
    const p = this.bindLathe(E.P[sh ? 'depth' : 'glaze'].use(), m, 10 + i); if (!sh) { this.glazeU(p, CUPM[i], this.cupLip[i], 0, [0, 0, 0], 1.5); this.fireU(p); } draw(gl, this.grid(pass, this.far));
    if (pass === 'main' && T.level > 0.01) this.drawTea(c.pos[0], y + 0.10 + (c.tea - 0.10) * T.level, c.pos[1], c.r * (0.62 + 0.38 * T.level), T.ripple[i]);
  }
  private drawTea(x: number, y: number, z: number, r: number, rip: number) { const p = this.bindLathe(this.E.P.tea.use(), trs([x, y, z], 0, r), 16); this.E.common(p); p.f4('uTe', 1, rip, 0, r).f3('uTeC', 0.20, 0.74, 2.3); draw(this.gl, this.latheLo); }
  youMatrix(): M4 { const u = this.you; const c = u.h * 0.5, f = -u.flip * 1.76; const m = trs([0, 0, 0], u.spin, u.k, f); const cy = c - (m[5] * c), cz = -(m[6] * c); m[12] = u.pos[0]; m[13] = u.pos[1] + u.lift + cy; m[14] = u.pos[2] + cz; return m; }
  private drawYou(pass: Pass) {
    const gl = this.gl, E = this.E, u = this.you, sh = pass === 'shadow', m = this.youMatrix();
    if (sh) { const g = clamp(u.rise / 0.6, 0.02, 1); m[4] *= g; m[5] *= g; m[6] *= g; this.bindLathe(E.P.depth.use(), m, 15); draw(gl, this.latheLo); return; } // 影子跟着泥一起长高
    const both = u.cut > -1 && u.cut < 1.2;
    if (u.cut >= 1.2 || both) { const p = this.bindLathe(E.P.clay.use(), m, 15, 15, 0, [0, 0, 0, 0], 0); E.common(p); this.fireU(p); p.t('uDay', 0, this.dayTex).f4('uGeo', 0.6, 11, 0.0024, 0.004).f4('uClay', u.wet, -9, 0, this.youLip).f4('uMark', 0, 0.01, 0, 0).f4('uTouch', 0, 1, 0, 0).f3('uHot', 0, 0, 0).f4('uCut', both ? u.cut : u.rise, both ? -1 : u.rise < 1 ? -1 : 0, both ? u.glow : 0.7, 0); draw(gl, this.grid(pass, this.far)); }
    if (u.cut < 1.2) { const p = this.bindLathe(E.P.glaze.use(), m, 15); this.glazeU(p, u.mat, this.youLip, 0, [0, 0, 0], 1.5); this.fireU(p); p.f4('uCut', u.cut, both ? 1 : 0, u.glow, 0).f4('uMk', u.foot - 0.040, u.mark, 0, 0); draw(gl, this.grid(pass, this.far)); if (pass === 'main' && u.tea > 0.01 && u.flip < 0.01) this.drawTea(u.pos[0], u.lift + 0.10 + (u.h * 0.72 - 0.10) * u.tea, u.pos[2], u.r * 0.86, 0); }
  }
  /** 停留曲线（0..1，自足至口）变成盏的外壁。 */
  setYou(line: number[], grow = 1) {
    const h = this.you.h * Math.max(0.24, grow), o: P2[] = [], n = 90, m = line.length - 1;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = t * m, a = Math.floor(x), f = x - a, v = line[a] * (1 - f) + line[Math.min(m, a + 1)] * f; const base = 0.262 + 0.150 * Math.pow(t, 0.55) + 0.035 * t; const e = sstep(0, 0.14, t); o.push([base * (1 + (v - 0.42) * 0.62 * e), 0.045 + (h - 0.045) * t]); }
    this.you.r = o[Math.round(n * 0.72)][0]; this.you.foot = o[0][0] * 0.96;
    this.youLip = this.row(15, { outer: o, th: (y, r) => Math.min(0.027 * (1 + 0.9 * Math.exp(-(y - 0.09) * 12)), r * 0.4), foot: { r: this.you.foot, h: 0.045, w: 0.026 }, floorY: Math.min(0.09, h * 0.5) }).lipY;
  }
  you2d(o: V3, d: V3): [number, number] | null { // 视线打到盏底，换成画布坐标
    const m = invert(this.youMatrix()), a = xform(m, o), b = xform(m, [o[0] + d[0], o[1] + d[1], o[2] + d[2]]); const dy = b[1] - a[1]; if (Math.abs(dy) < 1e-5) return null; const t = (0.03 - a[1]) / dy; if (t < 0) return null; const R = this.you.foot - 0.040, x = (a[0] + (b[0] - a[0]) * t) / R, z = (a[2] + (b[2] - a[2]) * t) / R; return [x * 0.5 + 0.5, 0.5 - z * 0.5];
  }
  setSign(cv: HTMLCanvasElement) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.signTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); }
  private lipOf = (i: number) => (i < 0 ? this.vaseLip : this.wareLip[i]);
  private rowOf = (i: number) => (i < 0 ? 1 : 4 + i);
  /** 画一件器物。i = -1 主瓶，0..5 六件。几何永远是 a→b 的插值，材质按 i 选。 */
  drawWare(i: number, pass: Pass, m: M4, cut: [number, number, number, number]) {
    const gl = this.gl, E = this.E, w = this.ware, sh = pass === 'shadow', pa = w.a < 0 ? [0, 0] : WARES[w.a].poly, pb = w.b < 0 ? [0, 0] : WARES[w.b].poly;
    const lip = mix(this.lipOf(w.a), this.lipOf(w.b), w.k), poly: [number, number, number, number] = [pa[0] || pb[0], pa[1], pb[0] || pa[0], pb[1]];
    const edged = pa[1] > 0 || pb[1] > 0, geo = (p: Prog) => this.bindLathe(p, m, this.rowOf(w.a), this.rowOf(w.b), w.k, poly);
    if (sh) { if (cut[1] > 0) return; geo(E.P.depth.use()); draw(gl, this.latheLo); return; }
    if (i < 0 || i === 5) {
      const p = geo(E.P.glaze.use()), g = i < 0 ? this.vase.mat : MISE; this.glazeU(p, g, lip); this.fireU(p); p.f4('uCut', ...cut).f4('uFac', this.omni.face, i === 5 ? this.omni.k : 0, i === 5 ? this.omni.all : 0, i === 5 ? 8 : 0); draw(gl, this.grid(pass, false, edged)); return;
    }
    const p = geo(E.P['w' + (i + 1)].use()); E.common(p); p.f4('uCut', ...cut).f4('uGG', lip, 0, 0, 1); const t = this.W.time, r = this.radar;
    if (i === 0) { this.stars.set(STARS); if (r.dim >= 0) this.stars[r.dim * 4 + 2] *= 1 - 0.93 * r.dimK; p.f4('uA', r.sweep, r.lit, r.found, r.pulse).f4('uB2', 1.31, 0, 0, 0).f4v('uSt', this.stars); p.t('uArt', 1, this.artG); }
    if (i === 1) { if (this.board.dirty) this.subArt(512, this.board.draw()); p.f4('uA', 0.34, 1.72, 0, 0).f4('uB2', 2.2, 0.26, 0, 0).t('uArt', 1, this.artC); }
    if (i === 2) p.f4('uA', 1.28, 0.84, 0, 0).f4('uB2', 5.5, 0.86, 0.86, 2.3).t('uArt', 1, this.artG);
    if (i === 4) p.f4('uA', this.nights.n, this.nights.k, 0.42, 0.225).f4('uB2', 1.49, 0, 0, 0).t('uArt', 1, this.artG);
    if (i !== 3) { draw(gl, this.grid(pass, false, edged)); return; }
    const e = this.layers.e; p.t('uArt', 1, this.artG).f4('uB2', 1.2, 0, 0, 0);
    for (let l = 0; l < 3; l++) { if (l && pass !== 'main') break; const s = 1 + l * (0.004 + 0.17 * e), mm = trs([w.pos[0], w.pos[1] - (s - 1) * 1.15 * e, w.pos[2]], w.spin + l * 0.16 * e, s, w.tilt); p.m4('uModel', mm).f4('uA', l, e, t, l ? 0.10 * e : 0); draw(gl, this.grid(pass, false, edged)); }
  }
  volume(half: Target) {
    const k = this.kiln; if (k.flame <= 0.002) return false; const E = this.E, p = E.common(E.P.fire.use());
    p.t('uDepth', 0, E.scene.depth as WebGLTexture).t('uAmp', 1, this.ampTex).f4('uFi', k.flame, k.height, k.turb, k.hour - 5).f4('uFj', 2.45, 0, k.hi, E.caps.mobile ? 26 : 44); E.tri(); return true;
  }
  additive() {
    const gl = this.gl, e = this.ember, d = this.dust; const p = this.E.P.spark; const l = this.lines;
    if (l.on > 0.001) { const q = this.E.P.gen.use(); gl.bindVertexArray(null); q.t('uProf', 6, this.profTex).f4('uL0', l.row, l.row === 1 ? 17 : l.row, l.raw, l.n).f4('uL1', l.draw, l.up, l.spin, l.step).f4('uL2', l.sx, l.sy, l.cx, l.cy).f4('uL3', l.w * this.E.scale, l.k * l.on, l.H, 0).v3('uOrg', l.org).v3('uInk', l.ink); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 1536, Math.max(1, Math.round(l.n))); }
    if (e.n > 0.5) { p.use().f4('uSk', 0, Math.round(e.n), e.size, e.k).f4('uSl', this.kiln.hour - 5, 2.45, e.speed, 0); draw(gl, this.quad, Math.round(e.n)); }
    if (this.tea.steam > 0.001) { const q = this.E.common(this.E.P.steam.use()); CUPS.forEach((c, i) => { q.f4('uSt4', c.pos[0], this.tea.lift[i] + c.tea, c.pos[1], this.tea.steam * (0.75 + 0.25 * Math.sin(i * 2.3))); draw(gl, this.quad); }); }
    if (d.n > 0.5 && d.k > 0.001) { p.use().f4('uSk', 1, d.n, d.size, d.k).f4('uSl', 0, this.W.focus, 1, 0); draw(gl, this.quad, d.n); }
  }
}
