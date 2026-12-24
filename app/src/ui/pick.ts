// 屏幕点到器物：视线与车旋面求交，再换算成那一天。
import type { Stage } from '../scene/stage';
import { type V3, sub, norm, invert, xform } from '../gl/math';
import { PN } from '../scene/profile';
import { VASE_H, TOTAL_DAYS, HAND_DAYS, counts } from '../data/data';
const inv = new Float32Array(16);
export function ray(st: Stage, nx: number, ny: number): { o: V3; d: V3 } { invert(st.E.vp, inv); const a = xform(inv, [nx, ny, 1]); const p: V3 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], o = st.W.cam.pos; return { o, d: norm(sub(p, o)) }; }
export function project(st: Stage, p: V3, w: number, h: number): [number, number, number] { const a = xform(st.E.vp, p); return [(a[0] / a[3] * 0.5 + 0.5) * w, (0.5 - a[1] / a[3] * 0.5) * h, a[3]]; }
/** 外壁半径：从母线贴图的 CPU 副本里查。 */
export function radius(st: Stage, row: number, y: number) { const P = st.prof, b = row * PN * 4; let lo = 51, hi = 307; if (y <= P[b + lo * 4 + 1]) return P[b + lo * 4]; if (y >= P[b + hi * 4 + 1]) return -1; while (hi - lo > 1) { const m = (lo + hi) >> 1; P[b + m * 4 + 1] <= y ? (lo = m) : (hi = m); } const y0 = P[b + lo * 4 + 1], y1 = P[b + hi * 4 + 1], f = (y - y0) / (y1 - y0 || 1); return P[b + lo * 4] * (1 - f) + P[b + hi * 4] * f; }
export function hitLathe(st: Stage, row: number, nx: number, ny: number, spin: number): { p: V3; u: number } | null {
  const { o, d } = ray(st, nx, ny); const A = d[0] * d[0] + d[2] * d[2], B = o[0] * d[0] + o[2] * d[2], C = o[0] * o[0] + o[2] * o[2] - 1.7 * 1.7, D = B * B - A * C; if (D < 0) return null; const s = Math.sqrt(D), t0 = Math.max(0, (-B - s) / A), t1 = (-B + s) / A; let pt = t0;
  const inside = (t: number) => { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (y < 0) return false; const r = radius(st, row, y); return r > 0 && x * x + z * z < r * r; };
  for (let i = 1; i <= 90; i++) { const t = t0 + ((t1 - t0) * i) / 90; if (inside(t)) { let a = pt, b = t; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; inside(m) ? (b = m) : (a = m); } const p: V3 = [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b]; let u = (Math.atan2(p[2], p[0]) + spin) / (Math.PI * 2); u -= Math.floor(u); return { p, u }; } pt = t; }
  return null;
}
export function dayAt(u: number, y: number): { d: number; n: number } | null { const w = (y / VASE_H) * (TOTAL_DAYS / 7), n = Math.floor(w - u), d = Math.floor((n + u) * 7); return d >= 4 && d < HAND_DAYS ? { d, n: counts[d] } : null; }
