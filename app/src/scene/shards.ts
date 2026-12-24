// 碎与金缮：把瓶壁按 Voronoi 切成真正有厚度的碎片，烘一段刚体落地，
// 再沿着同一组裂缝铺出金线。滚动只是在读这段烘好的时间，所以往回滚它会复原。
import { type GL, tex2D, mesh, type Mesh } from '../gl/gl';
import { type V3, mulberry, clamp, mix, sstep } from '../gl/math';
import { genR, VASE_H } from '../data/data';

const RHO = 0.62, TAU = Math.PI * 2, LX = TAU * RHO;
type P = [number, number];
export const MAXS = 96;
/** 四次撞击的落点：角度、相对弧长。 */
export const HITS: { a: number; y: number }[] = [{ a: 1.02, y: 2.32 }, { a: 2.02, y: 0.98 }, { a: 1.30, y: 1.62 }, { a: 1.72, y: 2.92 }];
interface Shard { poly: P[]; c: V3; pts: V3[]; group: number; seed: P; }
export class Shards {
  mesh!: Mesh; seams!: Mesh; n = 0; tex: WebGLTexture; data = new Float32Array(MAXS * 4 * 4);
  shards: Shard[] = []; bake!: Float32Array; frames = 300; dt = 1 / 100; expired: number[] = []; private W: { o: V3; i: V3; n: V3; s: number }[] = [];
  sMax = 0; sBase = 0;
  /** 过期三片的落点：横屏散在前景，竖屏靠左竖排、右边留给标签。 */
  portrait = false; private static L: P[] = [[-0.62, 1.75], [0.72, 2.35], [1.95, 1.55]]; private static U: P[] = [[-0.50, 1.72], [-0.45, 2.56], [-0.40, 3.50]];
  constructor(private gl: GL) {
    this.tex = tex2D(gl, { w: MAXS, h: 4, ifmt: gl.RGBA32F, fmt: gl.RGBA, type: gl.FLOAT, min: gl.NEAREST, mag: gl.NEAREST });
    this.wall(); this.cells(); this.simulate(); this.arrange(); this.pose(0, 0, 0);
  }
  /** 瓶壁曲线：自底心到口沿，外点、内点、法线、弧长。 */
  private wall() {
    const n = 260, o: P[] = []; const rf = genR(0.05 / VASE_H) * 0.985;
    for (let i = 0; i < 14; i++) o.push([rf * (i / 13), 0.0]); o.push([rf, 0.02]);
    for (let i = 0; i < n; i++) { const y = 0.05 + (VASE_H - 0.05) * (i / (n - 1)); o.push([genR(y / VASE_H), y]); }
    let s = 0;
    for (let i = 0; i < o.length; i++) {
      const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      if (i) s += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]);
      const y = o[i][1], r = o[i][0], base = y < 0.04, th = Math.min(mix(0.075, 0.052, sstep(0, 0.6, y)), r * 0.42);
      const nx = base ? 0 : ty, ny = base ? -1 : -tx; const ir = base ? r * 0.9 : Math.max(0.012, r - nx * th), iy = base ? 0.16 : Math.max(0.16, y - ny * th);
      this.W.push({ o: [r, y, 0], i: [ir, iy, 0], n: [nx, ny, 0], s });
      if (y >= 0.2 && !this.sBase) this.sBase = s;
    }
    this.sMax = s;
  }
  private at(s: number) { const W = this.W; let a = 0, b = W.length - 1; s = clamp(s, 0, this.sMax); while (b - a > 1) { const m = (a + b) >> 1; W[m].s <= s ? (a = m) : (b = m); } const f = clamp((s - W[a].s) / (W[b].s - W[a].s || 1)); const L = (p: V3, q: V3): V3 => [mix(p[0], q[0], f), mix(p[1], q[1], f), 0]; return { o: L(W[a].o, W[b].o), i: L(W[a].i, W[b].i), n: L(W[a].n, W[b].n) }; }
  sOfY(y: number) { for (const w of this.W) if (w.o[1] >= y && w.o[1] > 0.04) return w.s; return this.sMax; }
  /** 连续的位移场：让裂缝不走直线，两侧用同一个场所以严丝合缝。 */
  private warp(p: P): P { const x = (p[0] / LX) * TAU, y = p[1]; const e = sstep(this.sBase - 0.01, this.sBase + 0.22, y) * (1 - sstep(this.sMax - 0.18, this.sMax, y));
    const f = (a: number, b: number, c: number, d: number) => Math.sin(a * x + b * y + c) * 0.030 + Math.sin(d * x - (b * 2.3) * y + c * 2) * 0.017 + Math.sin(17 * x + 23 * y * (b > 5 ? 1 : -1) + c) * 0.0055 + Math.sin(31 * x - 41 * y + c * 3) * 0.0028; return [p[0] + f(3, 6.1, 1.1, 8) * e, p[1] + f(4, 4.3, 2.7, 7) * e]; }
  private map(p: P) { const q = this.warp(p), a = (q[0] / LX) * TAU, w = this.at(q[1]), c = Math.cos(a), s = Math.sin(a); const R = (v: V3): V3 => [v[0] * c, v[1], v[0] * s]; return { o: R(w.o), i: R(w.i), n: R(w.n), u: a / TAU }; }
  private cells() {
    const rnd = mulberry(20264), seeds: P[] = [], h = HITS.map((k) => [(k.a / TAU) * LX, this.sOfY(k.y)] as P);
    // 撞点附近碎得细，远处碎得大
    let guard = 0; while (seeds.length < 70 && guard++ < 6000) { const p: P = [rnd() * LX, mix(this.sBase + 0.05, this.sMax - 0.02, rnd())]; let near = 9; for (const q of h) { let dx = Math.abs(p[0] - q[0]); dx = Math.min(dx, LX - dx); near = Math.min(near, Math.hypot(dx, p[1] - q[1])); } const r = 0.105 + 0.34 * sstep(0.05, 1.5, near); if (seeds.every((q) => { let dx = Math.abs(p[0] - q[0]); dx = Math.min(dx, LX - dx); return Math.hypot(dx, p[1] - q[1]) > r; })) seeds.push(p); }
    const clip = (poly: P[], a: number, b: number, c: number): P[] => { const o: P[] = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c; if (dp <= 0) o.push(p); if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { const t = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], id: number[] = []; // uv: u, side, -, -
    const seam: { a: P; b: P; g: number }[] = [];
    const G = 0.075; const push = (v: V3, n: V3, u: number, side: number, y: number, k: number) => { pos.push(...v); nor.push(...n); uv.push(u, side, y); id.push(k); };
    const grp = (p: P) => { let best = 9, g = 0; h.forEach((q, k) => { let dx = Math.abs(p[0] - q[0]); dx = Math.min(dx, LX - dx); const d = Math.hypot(dx, p[1] - q[1]); if (d < best) { best = d; g = k; } }); return g; };
    // 0 号是底足，整块留在原地
    const base: P[] = [[0, 0], [LX, 0], [LX, this.sBase], [0, this.sBase]]; const polys: { poly: P[]; seed: P }[] = [{ poly: base, seed: [0, 0] }];
    seeds.forEach((p, i) => { let poly: P[] = [[p[0] - LX / 2, this.sBase], [p[0] + LX / 2, this.sBase], [p[0] + LX / 2, this.sMax], [p[0] - LX / 2, this.sMax]]; seeds.forEach((q0, j) => { for (const o of [-LX, 0, LX]) { if (i === j && o === 0) continue; const q: P = [q0[0] + o, q0[1]], a = q[0] - p[0], b = q[1] - p[1]; poly = clip(poly, a, b, (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2); } }); polys.push({ poly, seed: p }); });
    polys.forEach(({ poly, seed }, k) => {
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.floor(Math.min(...xs) / G), x1 = Math.ceil(Math.max(...xs) / G), y0 = Math.floor(Math.min(...ys) / G), y1 = Math.ceil(Math.max(...ys) / G);
      const E = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; const a = q[1] - p[1], b = p[0] - q[0], l = Math.hypot(a, b) || 1; return [a / l, b / l, (a * p[0] + b * p[1]) / l]; });
      let cx = 0, cy = 0, cz = 0, cn = 0; const hull: V3[] = [];
      for (let gy = y0; gy < y1; gy++) for (let gx = x0; gx < x1; gx++) {
        let c: P[] = poly; c = clip(c, -1, 0, -gx * G); c = clip(c, 1, 0, (gx + 1) * G); c = clip(c, 0, -1, -gy * G); c = clip(c, 0, 1, (gy + 1) * G); if (c.length < 3) continue;
        const m = c.map((p) => this.map(p)); for (const v of m) { cx += v.o[0]; cy += v.o[1]; cz += v.o[2]; cn++; }
        for (let i = 1; i < c.length - 1; i++) { for (const j of [0, i, i + 1]) push(m[j].o, m[j].n, m[j].u, 0, m[j].o[1], k); for (const j of [0, i + 1, i]) push(m[j].i, [-m[j].n[0], -m[j].n[1], -m[j].n[2]], m[j].u, 1, m[j].i[1], k); }
        for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) continue; const ei = E.findIndex((e) => Math.abs(e[0] * p[0] + e[1] * p[1] - e[2]) < 1e-5 && Math.abs(e[0] * q[0] + e[1] * q[1] - e[2]) < 1e-5); if (ei < 0) continue;
          const a = m[i], b = m[(i + 1) % c.length]; const lip = p[1] > this.sMax - 1e-4 && q[1] > this.sMax - 1e-4; const ex: V3 = [b.o[0] - a.o[0], b.o[1] - a.o[1], b.o[2] - a.o[2]], ey: V3 = [a.i[0] - a.o[0], a.i[1] - a.o[1], a.i[2] - a.o[2]]; const nn: V3 = [ex[2] * ey[1] - ex[1] * ey[2], ex[0] * ey[2] - ex[2] * ey[0], ex[1] * ey[0] - ex[0] * ey[1]]; const l = -(Math.hypot(...nn) || 1); const N: V3 = lip ? [0, 1, 0] : [nn[0] / l, nn[1] / l, nn[2] / l]; const sd = lip ? 3 : 2;
          for (const [v, u, y] of [[a.o, a.u, a.o[1]], [b.o, b.u, b.o[1]], [b.i, b.u, b.i[1]], [a.o, a.u, a.o[1]], [b.i, b.u, b.i[1]], [a.i, a.u, a.i[1]]] as [V3, number, number][]) push(v, N, u, sd, y, k); }
      }
      for (const p of poly) { const m = this.map(p); hull.push(m.o, m.i); } this.shards.push({ poly, c: [cx / cn, cy / cn, cz / cn], pts: hull, group: grp(seed), seed });
      if (k) for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (a[1] > this.sMax - 1e-4 && b[1] > this.sMax - 1e-4) continue; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01) continue; const key = (p: P) => { let x = ((p[0] % LX) + LX) % LX; if (x > LX - 1e-3) x = 0; return [x, p[1]] as P; }; const A = key(a), B = key(b); if (seam.some((s) => { const q = key(s.a), r = key(s.b); return (Math.hypot(q[0] - A[0], q[1] - A[1]) < 2e-3 && Math.hypot(r[0] - B[0], r[1] - B[1]) < 2e-3) || (Math.hypot(q[0] - B[0], q[1] - B[1]) < 2e-3 && Math.hypot(r[0] - A[0], r[1] - A[1]) < 2e-3); })) continue; seam.push({ a, b, g: 0 }); }
    });
    this.n = polys.length;
    this.mesh = mesh(this.gl, [{ loc: 0, size: 3, data: new Float32Array(pos) }, { loc: 1, size: 3, data: new Float32Array(nor) }, { loc: 2, size: 3, data: new Float32Array(uv) }, { loc: 3, size: 1, data: new Float32Array(id) }]);
    this.buildSeams(seam, h);
    // 三片过期的：正面、够大、互相离得开
    const face = this.shards.map((s, i) => ({ i, s })).filter(({ i, s }) => i > 0 && s.c[2] > 0.25 && Math.abs(s.c[0]) < 0.62 && s.c[1] > 0.5); const area = (p: P[]) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2; face.sort((a, b) => area(b.s.poly) - area(a.s.poly));
    for (const f of face) { if (this.expired.length >= 3) break; if (area(f.s.poly) < 0.42 && this.expired.every((e) => { const c = this.shards[e].c; return Math.hypot(c[0] - f.s.c[0], c[1] - f.s.c[1], c[2] - f.s.c[2]) > 0.72; })) this.expired.push(f.i); }
  }
  private buildSeams(seam: { a: P; b: P }[], h: P[]) {
    // 金从四个撞点往外流：节点图上跑一遍最短路
    const nodes: P[] = []; const nid = (p: P) => { const x = ((p[0] % LX) + LX) % LX; for (let i = 0; i < nodes.length; i++) { let dx = Math.abs(nodes[i][0] - x); dx = Math.min(dx, LX - dx); if (dx < 3e-3 && Math.abs(nodes[i][1] - p[1]) < 3e-3) return i; } nodes.push([x, p[1]]); return nodes.length - 1; };
    const E = seam.map((s) => ({ ...s, i: nid(s.a), j: nid(s.b), l: Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]) })); const dist = nodes.map(() => 1e9), gr = nodes.map(() => 0);
    h.forEach((q, g) => { let b = 0, bd = 9; nodes.forEach((n, i) => { let dx = Math.abs(n[0] - q[0]); dx = Math.min(dx, LX - dx); const d = Math.hypot(dx, n[1] - q[1]); if (d < bd) { bd = d; b = i; } }); dist[b] = 0; gr[b] = g; });
    for (let it = 0; it < 80; it++) { let ch = false; for (const e of E) { if (dist[e.i] + e.l < dist[e.j] - 1e-6) { dist[e.j] = dist[e.i] + e.l; gr[e.j] = gr[e.i]; ch = true; } if (dist[e.j] + e.l < dist[e.i] - 1e-6) { dist[e.i] = dist[e.j] + e.l; gr[e.i] = gr[e.j]; ch = true; } } if (!ch) break; }
    const mx = [0, 0, 0, 0]; dist.forEach((d, i) => { if (d < 1e8) mx[gr[i]] = Math.max(mx[gr[i]], d); });
    const pos: number[] = [], nor: number[] = [], pr: number[] = [], ix: number[] = []; let base = 0; const rnd = mulberry(5);
    for (const e of E) {
      const n = Math.max(3, Math.ceil(e.l / 0.022)), rev = dist[e.i] > dist[e.j], g = rev ? gr[e.j] : gr[e.i], d0 = Math.min(dist[e.i], dist[e.j]); const w0 = 0.0095 + rnd() * 0.0055, ph = rnd() * 9;
      const at = (t: number) => this.map([mix(e.a[0], e.b[0], t), mix(e.a[1], e.b[1], t)]);
      for (let k = 0; k <= n; k++) {
        const t = k / n, m = at(t), m2 = at(Math.min(1, t + 0.01)), m1 = at(Math.max(0, t - 0.01)); let tx = m2.o[0] - m1.o[0], ty = m2.o[1] - m1.o[1], tz = m2.o[2] - m1.o[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        const N = m.n, bx = ty * N[2] - tz * N[1], by = tz * N[0] - tx * N[2], bz = tx * N[1] - ty * N[0]; const end = Math.min(t, 1 - t) * n; const w = w0 * (1 + 0.38 * Math.sin(ph + t * e.l * 21) + 0.2 * Math.sin(ph * 2 + t * e.l * 53)) * (end < 1 ? 1.35 : 1); const f = (d0 + (rev ? 1 - t : t) * e.l) / (mx[g] || 1);
        for (let q = 0; q < 5; q++) { const a = (q / 4 - 0.5) * Math.PI, c = Math.sin(a) * w, u = Math.cos(a) * w * 0.52 - 0.0015; pos.push(m.o[0] + bx * c + N[0] * u, m.o[1] + by * c + N[1] * u, m.o[2] + bz * c + N[2] * u); const ca = Math.cos(a), sa = Math.sin(a); nor.push(N[0] * ca + bx * sa, N[1] * ca + by * sa, N[2] * ca + bz * sa); pr.push(f, g, q / 4); }
        if (k < n) for (let q = 0; q < 4; q++) { const a = base + k * 5 + q; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
      }
      base += (n + 1) * 5;
    }
    this.seams = mesh(this.gl, [{ loc: 0, size: 3, data: new Float32Array(pos) }, { loc: 1, size: 3, data: new Float32Array(nor) }, { loc: 2, size: 3, data: new Float32Array(pr) }], new Uint32Array(ix));
  }
  private simulate() {
    const N = this.n, F = this.frames, B = (this.bake = new Float32Array(N * F * 7)), rnd = mulberry(77), hit: V3 = [Math.cos(HITS[3].a) * 0.4, 2.2, Math.sin(HITS[3].a) * 0.4];
    for (let k = 0; k < N; k++) {
      const s = this.shards[k]; let p: V3 = [0, 0, 0], q = [0, 0, 0, 1]; const d: V3 = [s.c[0] - hit[0] * 0.25, s.c[1] - hit[1], s.c[2] - hit[2] * 0.25], l = Math.hypot(...d) || 1; const rad = Math.hypot(s.c[0], s.c[2]) || 1, pw = 0.9 + rnd() * 1.1; const hy = s.c[1] / VASE_H;
      let v: V3 = [(s.c[0] / rad) * pw * (0.55 + 0.75 * hy) + (d[0] / l) * 0.3, (d[1] / l) * 0.5 + 0.5 + rnd() * 1.1 * hy, (s.c[2] / rad) * pw * (0.55 + 0.75 * hy) + 0.15], w: V3 = [(rnd() - 0.5) * 7, (rnd() - 0.5) * 5, (rnd() - 0.5) * 7]; const e = this.expired.indexOf(k);
      if (e >= 0) { v = [(e - 1) * 0.62 - s.c[0] * 0.25, 0.5 + 0.2 * e, 0.95 - 0.2 * Math.abs(e - 1)]; w = [2.2 + e, 0.4, (e - 1) * 1.2]; }
      if (k === 0) { v = [0, 0, 0]; w = [0, 0, 0]; }
      const rot = (a: V3): V3 => { const [x, y, z, ww] = q, ix = ww * a[0] + y * a[2] - z * a[1], iy = ww * a[1] + z * a[0] - x * a[2], iz = ww * a[2] + x * a[1] - y * a[0], iw = -x * a[0] - y * a[1] - z * a[2]; return [ix * ww - iw * x - iy * z + iz * y, iy * ww - iw * y - iz * x + ix * z, iz * ww - iw * z - ix * y + iy * x]; };
      const L = s.pts.map((a) => [a[0] - s.c[0], a[1] - s.c[1], a[2] - s.c[2]] as V3); const I = 0.028 + 0.05 * Math.max(...L.map((a) => Math.hypot(...a))) ** 2; const sub = 4, h = this.dt / sub;
      for (let f = 0; f < F; f++) {
        const o = (k * F + f) * 7; B.set([p[0], p[1], p[2], q[0], q[1], q[2], q[3]], o); if (k === 0) continue;
        for (let u = 0; u < sub; u++) {
          v[1] -= 9.8 * 0.62 * h; for (let i = 0; i < 3; i++) p[i] += v[i] * h;
          const dq = [w[0] * h * 0.5, w[1] * h * 0.5, w[2] * h * 0.5], [x, y, z, ww] = q; q = [x + dq[0] * ww + dq[1] * z - dq[2] * y, y + dq[1] * ww + dq[2] * x - dq[0] * z, z + dq[2] * ww + dq[0] * y - dq[1] * x, ww - dq[0] * x - dq[1] * y - dq[2] * z]; const n = Math.hypot(...q); q = q.map((a) => a / n);
          let deep = 0; for (const a of L) { const r = rot(a), yy = s.c[1] + p[1] + r[1]; if (yy < 0) { deep = Math.min(deep, yy); const vy = v[1] + w[2] * r[0] - w[0] * r[2], vx = v[0] + w[1] * r[2] - w[2] * r[1], vz = v[2] + w[0] * r[1] - w[1] * r[0]; const j = Math.max(0, -vy * 1.22) * 0.32, fx = -vx * 0.10, fz = -vz * 0.10; v[1] += j; v[0] += fx; v[2] += fz; const t: V3 = [r[1] * fz - r[2] * j, r[2] * fx - r[0] * fz, r[0] * j - r[1] * fx]; for (let i = 0; i < 3; i++) w[i] += (t[i] * 0.045) / I; } }
          if (deep < 0) { p[1] -= deep * 0.75; for (let i = 0; i < 3; i++) w[i] *= 0.982; v[0] *= 0.988; v[2] *= 0.988; if (f > F * 0.6) for (let i = 0; i < 3; i++) { w[i] *= 0.93; v[i] *= 0.95; } } const wl = Math.hypot(...w); if (wl > 14) for (let i = 0; i < 3; i++) w[i] *= 14 / wl;
        }
      }
    }
  }
  /** 落地后摆一摆：过期的三片摊到看得见的地方，写字的那块地面腾空。 */
  private arrange() {
    const F = this.frames, B = this.bake; for (let k = 1; k < this.n; k++) {
      const e = this.expired.indexOf(k), s = this.shards[k], l = (k * F + F - 1) * 7, fx = s.c[0] + B[l], fz = s.c[2] + B[l + 2]; let tx = fx, tz = fz;
      if (e >= 0) { tx = Shards.L[e][0]; tz = Shards.L[e][1]; } else { if (fz > 1.0 && fx > -3 && fx < 2.9) tz = 1.0 - (fz - 1.0) * 0.55; if (fx > 1.2 && fz > 0.4) tx = fx + 0.7; if (fx < -0.4 && fz > 0.6) tx = fx - 0.5; }
      for (let f = 0; f < F; f++) { const u = sstep(0.12, 0.85, f / F), o = (k * F + f) * 7; B[o] += (tx - fx) * u; B[o + 2] += (tz - fz) * u; }
    }
  }
  /** t 秒的碎裂状态；back 0..1 复位；gap 裂开的缝。每片的位姿写进贴图。 */
  pose(t: number, back: number, gap: number, gaps?: number[]) {
    const D = this.data, F = this.frames, B = this.bake, f = clamp(t / this.dt, 0, F - 1.001), i0 = Math.floor(f), ff = f - i0;
    for (let k = 0; k < this.n; k++) {
      const s = this.shards[k], a = (k * F + i0) * 7, b = a + 7; let px = mix(B[a], B[b], ff), py = mix(B[a + 1], B[b + 1], ff), pz = mix(B[a + 2], B[b + 2], ff); let q = [0, 1, 2, 3].map((j) => mix(B[a + 3 + j], B[b + 3 + j], ff));
      if (this.portrait) { const e = this.expired.indexOf(k); if (e >= 0) { const u = sstep(0.12, 0.85, f / F); px += (Shards.U[e][0] - Shards.L[e][0]) * u; pz += (Shards.U[e][1] - Shards.L[e][1]) * u; } }
      if (back > 0 && k) { const ex = this.expired.includes(k); const d = (s.c[1] / VASE_H) * 0.52 + ((k * 0.618) % 1) * 0.10; let e = clamp((back - d) / 0.36); e = e * e * e * (e * (e * 6 - 15) + 10); if (ex) e = 0; const arc = Math.sin(Math.PI * e) * (0.35 + 0.25 * ((k * 0.37) % 1)), rr = Math.hypot(s.c[0], s.c[2]) || 1; px = px * (1 - e) + (s.c[0] / rr) * arc; pz = pz * (1 - e) + (s.c[2] / rr) * arc; py = py * (1 - e) + arc * 0.3; const sg = q[3] < 0 ? -1 : 1; q = [q[0] * sg * (1 - e), q[1] * sg * (1 - e), q[2] * sg * (1 - e), mix(q[3] * sg, 1, e)]; }
      const l = Math.hypot(...q) || 1, g = (gaps ? gaps[s.group] : gap) * (t > 0 ? 0 : 1); if (g > 0 && k) { px += s.c[0] * g * 0.012 * (0.4 + ((k * 0.73) % 1)); pz += s.c[2] * g * 0.012 * (0.4 + ((k * 0.73) % 1)); py += (((k * 0.31) % 1) - 0.5) * g * 0.004; }
      const o = k * 4, W = MAXS * 4; D[o] = px; D[o + 1] = py; D[o + 2] = pz; D[o + 3] = s.group; D[W + o] = q[0] / l; D[W + o + 1] = q[1] / l; D[W + o + 2] = q[2] / l; D[W + o + 3] = q[3] / l; D[2 * W + o] = s.c[0]; D[2 * W + o + 1] = s.c[1]; D[2 * W + o + 2] = s.c[2]; D[2 * W + o + 3] = this.expired.indexOf(k);
    }
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAXS, 4, gl.RGBA, gl.FLOAT, D);
  }
  /** 第 k 片此刻的轮廓点（世界坐标），标签照着它的投影让位。 */
  extent(k: number): V3[] {
    const D = this.data, o = k * 4, W = MAXS * 4, s = this.shards[k], x = D[W + o], y = D[W + o + 1], z = D[W + o + 2], w = D[W + o + 3];
    return s.pts.map((p) => { const a = p[0] - s.c[0], b = p[1] - s.c[1], c = p[2] - s.c[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
      return [s.c[0] + D[o] + a + w * tx + y * tz - z * ty, s.c[1] + D[o + 1] + b + w * ty + z * tx - x * tz, s.c[2] + D[o + 2] + c + w * tz + x * ty - y * tx]; });
  }
}
