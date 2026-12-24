// 母线：每件器物都是一条线。把它拆成 底→足→外壁→口→内壁→内底 六段，
// 每段占固定的参数区间，这样任意两件器物之间都能互相变形。
export const PN = 512;
export type P2 = [number, number];
const SEG: [number, number][] = [[0, 0.05], [0.05, 0.1], [0.1, 0.6], [0.6, 0.665], [0.665, 0.95], [0.95, 1]];
export interface Shape {
  outer: P2[];               // 外壁，自足上沿到口沿外缘
  th: (y: number, r: number) => number;
  foot: { r: number; h: number; w: number };   // 圈足
  floorY: number;            // 内底高度
}
function resample(pts: P2[], n: number): P2[] {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const T = L[L.length - 1] || 1e-6; const out: P2[] = []; let k = 0;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * T; while (k < pts.length - 2 && L[k + 1] < t) k++;
    const f = Math.min(1, Math.max(0, (t - L[k]) / (L[k + 1] - L[k] || 1e-6)));
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]);
  }
  return out;
}
export interface Built { lipY: number; top: number }
export function writeProfile(out: Float32Array, s: Shape): Built {
  const o = s.outer, n = o.length, a = o[n - 1], b = o[Math.max(0, n - 4)];
  // 内壁：沿法线往里退一个壁厚
  const inner: P2[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const p = o[i], q0 = o[Math.max(0, i - 1)], q1 = o[Math.min(n - 1, i + 1)];
    let tx = q1[0] - q0[0], ty = q1[1] - q0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const th = s.th(p[1], p[0]); const r = Math.max(0.012, p[0] - ty * th), y = p[1] + tx * th;
    if (y < s.floorY) break; if (inner.length && y > inner[inner.length - 1][1] + 1e-4) continue; inner.push([r, y]);
  }
  if (inner.length < 2) inner.push([Math.max(0.02, a[0] - 0.05), s.floorY]);
  const i0 = inner[0], cx = (a[0] + i0[0]) / 2, cy = (a[1] + i0[1]) / 2, dx = (a[0] - i0[0]) / 2, dy = (a[1] - i0[1]) / 2, R = Math.hypot(dx, dy);
  let nx = -dy / (R || 1), ny = dx / (R || 1); if (nx * (a[0] - b[0]) + ny * (a[1] - b[1]) < 0) { nx = -nx; ny = -ny; }
  const lip: P2[] = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; lip.push([cx + dx * Math.cos(t) + nx * R * Math.sin(t), cy + dy * Math.cos(t) + ny * R * Math.sin(t)]); }
  const f = s.foot, rec = f.h * 0.72, last = inner[inner.length - 1];
  // 内底做一个圆角过渡
  const rr = Math.min(last[0] * 0.6, 0.16), bot: P2[] = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; bot.push([last[0] - rr * (1 - Math.cos(t)) - 0.0001 * i, last[1] - 0 + rr * 0.35 * (1 - Math.sin(t)) - rr * 0.35]); }
  bot.push([0, last[1] - rr * 0.35]);
  const segs: P2[][] = [
    [[0, rec], [f.r - f.w - 0.02, rec], [f.r - f.w, rec * 0.75]],
    [[f.r - f.w, rec * 0.75], [f.r - f.w + 0.006, 0.006], [f.r - f.w + 0.014, 0], [f.r - 0.012, 0], [f.r, 0.012], o[0]],
    o, lip, inner, bot];
  let len = 0, pr = 0, py = rec;
  for (let k = 0; k < 6; k++) {
    const i0 = Math.round(SEG[k][0] * (PN - 1)), i1 = Math.round(SEG[k][1] * (PN - 1)); const q = resample(segs[k], i1 - i0 + 1);
    for (let i = i0; i <= i1; i++) {
      const [r, y] = q[i - i0]; len += Math.hypot(r - pr, y - py); pr = r; py = y; const j = i * 4;
      out[j] = r; out[j + 1] = y; out[j + 2] = k === 3 ? (i - i0) / (i1 - i0) : k > 3 ? 1 : 0; out[j + 3] = len;
    }
  }
  return { lipY: cy + ny * R, top: a[1] };
}
/** 用 Catmull–Rom 把少量控制点变成光滑外壁。 */
export function spline(c: P2[], n = 120): P2[] {
  const out: P2[] = [], m = c.length - 1;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * m, k = Math.min(m - 1, Math.floor(t)), f = t - k;
    const p0 = c[Math.max(0, k - 1)], p1 = c[k], p2 = c[k + 1], p3 = c[Math.min(m, k + 2)];
    const q = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (cc - a) * f + (2 * a - 5 * b + 4 * cc - d) * f * f + (3 * b - a - 3 * cc + d) * f * f * f);
    out.push([Math.max(0.001, q(p0[0], p1[0], p2[0], p3[0])), q(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
}
