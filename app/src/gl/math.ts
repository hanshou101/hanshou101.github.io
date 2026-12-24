export type V3 = [number, number, number];
export type M4 = Float32Array;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lstep = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const easeOut = (t: number, p = 3) => 1 - Math.pow(1 - clamp(t), p);
export const easeIn = (t: number, p = 3) => Math.pow(clamp(t), p);
export const easeIO = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const ident = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mul(a: M4, b: M4, o: M4 = new Float32Array(16)): M4 {
  const r = o === a || o === b ? new Float32Array(16) : o;
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3];
  if (r !== o) o.set(r); return o;
}
export function persp(fovY: number, asp: number, n: number, f: number, sx = 0, sy = 0): M4 {
  const t = 1 / Math.tan(fovY / 2), m = new Float32Array(16);
  m[0] = t / asp; m[5] = t; m[8] = -sx; m[9] = -sy; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m;
}
export function lookAt(e: V3, c: V3, u: V3 = [0, 1, 0]): M4 {
  const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
}
export function invert(m: M4, o: M4 = new Float32Array(16)): M4 {
  const a = m, b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6],
    b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  const r = [
    (a[5] * b11 - a[6] * b10 + a[7] * b09) * d, (a[2] * b10 - a[1] * b11 - a[3] * b09) * d, (a[13] * b05 - a[14] * b04 + a[15] * b03) * d, (a[10] * b04 - a[9] * b05 - a[11] * b03) * d,
    (a[6] * b08 - a[4] * b11 - a[7] * b07) * d, (a[0] * b11 - a[2] * b08 + a[3] * b07) * d, (a[14] * b02 - a[12] * b05 - a[15] * b01) * d, (a[8] * b05 - a[10] * b02 + a[11] * b01) * d,
    (a[4] * b10 - a[5] * b08 + a[7] * b06) * d, (a[1] * b08 - a[0] * b10 - a[3] * b06) * d, (a[12] * b04 - a[13] * b02 + a[15] * b00) * d, (a[9] * b02 - a[8] * b04 - a[11] * b00) * d,
    (a[5] * b07 - a[4] * b09 - a[6] * b06) * d, (a[0] * b09 - a[1] * b07 + a[2] * b06) * d, (a[13] * b01 - a[12] * b03 - a[14] * b00) * d, (a[8] * b03 - a[9] * b01 + a[10] * b00) * d];
  o.set(r); return o;
}
export function trs(t: V3, ry = 0, s = 1, rx = 0, rz = 0): M4 {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  // T * Rx * Rz * Ry * S : 先自转，再倾倒
  const m = ident();
  const R = [
    cz * cy, cx * sz * cy + sx * sy, sx * sz * cy - cx * sy,
    -sz, cx * cz, sx * cz,
    cz * sy, cx * sz * sy - sx * cy, sx * sz * sy + cx * cy];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] = R[c * 3 + r] * s;
  m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; return m;
}
export const xform = (m: M4, p: V3): [number, number, number, number] => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
export function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** 关键帧：在 [s, v] 表之间平滑插值。 */
export type Key = [number, number] | [number, number, 'lin' | 'in' | 'out' | 'hold'];
export function K(s: number, keys: Key[]): number {
  if (s <= keys[0][0]) return keys[0][1];
  const n = keys.length; if (s >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (s > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1]; let t = (s - a[0]) / (b[0] - a[0]);
  const e = a[2]; if (e === 'hold') t = 0; else if (e === 'in') t = t * t; else if (e === 'out') t = 1 - (1 - t) * (1 - t); else if (e !== 'lin') t = t * t * (3 - 2 * t);
  return a[1] + (b[1] - a[1]) * t;
}
export type Key3 = [number, V3] | [number, V3, 'lin' | 'in' | 'out' | 'hold'];
export function K3(s: number, keys: Key3[]): V3 {
  if (s <= keys[0][0]) return keys[0][1];
  const n = keys.length; if (s >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (s > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1]; let t = (s - a[0]) / (b[0] - a[0]);
  const e = a[2]; if (e === 'hold') t = 0; else if (e === 'in') t = t * t; else if (e === 'out') t = 1 - (1 - t) * (1 - t); else if (e !== 'lin') t = t * t * (3 - 2 * t);
  return mix3(a[1], b[1], t);
}
