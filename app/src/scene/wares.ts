// 六件出窑：母线、棱数、画在器身上的东西。
import { spline, type P2, type Shape } from './profile';
import { mulberry } from '../gl/math';
export interface Ware { shape: Shape; poly: [number, number]; lip: number }
const mk = (c: P2[], foot: { r: number; h: number; w: number }, th: number, floorY: number, poly: [number, number] = [0, 0], n = 160): Ware => ({ shape: { outer: spline(c, n), th: (y, r) => Math.min(th * (1 + 0.6 * Math.exp(-(y - floorY) * 5)), r * 0.4), foot, floorY }, poly, lip: 0 });
export const WARES: Ware[] = [
  mk([[0.43, 0.1], [0.56, 0.14], [0.88, 0.36], [1.16, 0.66], [1.29, 0.88], [1.3, 0.98], [1.345, 1.08]], { r: 0.42, h: 0.1, w: 0.07 }, 0.055, 0.17),
  mk([[0.6, 0.06], [0.76, 0.13], [0.83, 0.3], [0.86, 0.9], [0.87, 1.55], [0.84, 2.1], [0.68, 2.36], [0.43, 2.52], [0.35, 2.68], [0.345, 2.92], [0.44, 3.1]], { r: 0.59, h: 0.06, w: 0.08 }, 0.06, 0.16, [4, 1]),
  mk([[0.45, 0.04], [0.4, 0.09], [0.25, 0.2], [0.17, 0.4], [0.19, 0.58], [0.42, 0.78], [0.67, 1.06], [0.8, 1.5], [0.885, 2.05], [0.985, 2.62]], { r: 0.45, h: 0.04, w: 0.1 }, 0.045, 0.74),
  mk([[0.42, 0.06], [0.6, 0.13], [0.97, 0.46], [1.2, 1.02], [1.19, 1.58], [0.95, 2.1], [0.58, 2.42], [0.37, 2.62], [0.315, 2.92], [0.32, 3.28], [0.365, 3.42]], { r: 0.41, h: 0.06, w: 0.07 }, 0.05, 0.16),
  mk([[0.47, 0.1], [0.62, 0.15], [0.96, 0.38], [1.23, 0.74], [1.4, 1.12], [1.49, 1.46]], { r: 0.46, h: 0.1, w: 0.06 }, 0.034, 0.18),
  mk([[0.48, 0.06], [0.62, 0.17], [0.88, 0.56], [0.95, 1.0], [0.82, 1.46], [0.53, 1.8], [0.32, 2.04], [0.245, 2.4], [0.23, 2.96], [0.25, 3.26], [0.31, 3.4]], { r: 0.47, h: 0.06, w: 0.08 }, 0.05, 0.16, [8, 1]),
];
/** 十七颗星的位置，避开盏心，用黄金角铺开。 */
export const STARS = (() => { const r = mulberry(17), a = new Float32Array(17 * 4); for (let i = 0; i < 17; i++) { a[i * 4] = i * 2.39996 + 0.5 + (r() - 0.5) * 0.35; a[i * 4 + 1] = 0.2 + 0.62 * Math.sqrt((i + 0.6) / 17) + (r() - 0.5) * 0.05; a[i * 4 + 2] = 0.85 + r() * 0.4; a[i * 4 + 3] = 0.05 + r() * 0.032; } return a; })();

// ---- 五只羊。约五千年前的波斯陶杯上就这么画，转起来，羊跳上去吃树叶
type Pose = { x: number; y: number; a: number; l: [number, number, number, number]; n: number };
const POSES: Pose[] = [
  { x: 0.33, y: 0.775, a: 0, l: [0.14, -0.16, 0.12, -0.14], n: 0 },
  { x: 0.335, y: 0.80, a: -0.1, l: [0.62, 0.34, -0.42, -0.62], n: -0.08 },
  { x: 0.385, y: 0.60, a: -0.6, l: [0.95, 0.62, -0.7, -1.05], n: -0.12 },
  { x: 0.455, y: 0.515, a: -0.5, l: [0.5, 0.12, -0.45, -0.85], n: 0.16 },
  { x: 0.385, y: 0.665, a: 0.2, l: [-0.25, -0.6, 0.62, 0.3], n: 0.05 },
];
function goat(c: CanvasRenderingContext2D, p: Pose, W: number, H: number) {
  c.save(); c.translate(p.x * W, p.y * H); c.rotate(p.a); const s = H * 0.375; c.scale(s, s); c.fillStyle = '#f00'; c.strokeStyle = '#f00'; c.lineCap = 'round'; c.lineJoin = 'round';
  // 腿：髋到膝到蹄，一笔由粗到细
  const leg = (hx: number, hy: number, a: number, back: boolean) => { const kx = hx + Math.sin(a) * 0.27, ky = hy + Math.cos(a) * 0.27, b = a + (back ? -0.42 : 0.34) * Math.sign(a || 1) * Math.min(1, Math.abs(a) * 1.6), fx = kx + Math.sin(b) * 0.27, fy = ky + Math.cos(b) * 0.27;
    c.beginPath(); const nx = Math.cos(a), ny = -Math.sin(a); c.moveTo(hx - nx * 0.075, hy - ny * 0.075); c.quadraticCurveTo(kx - nx * 0.03, ky - ny * 0.03, fx - 0.014, fy); c.lineTo(fx + 0.03, fy + 0.012); c.quadraticCurveTo(kx + nx * 0.026, ky + ny * 0.026, hx + nx * 0.075, hy + ny * 0.075); c.closePath(); c.fill(); };
  leg(-0.37, 0.02, p.l[0], true); leg(-0.27, 0.03, p.l[1], true); leg(0.3, 0.0, p.l[2], false); leg(0.4, -0.02, p.l[3], false);
  // 身子：两个弧拧成的沙漏腰
  c.beginPath(); c.moveTo(-0.5, -0.12); c.bezierCurveTo(-0.34, -0.27, -0.06, -0.2, 0.08, -0.15); c.bezierCurveTo(0.24, -0.11, 0.34, -0.2, 0.47, -0.24); c.lineTo(0.5, 0.02); c.bezierCurveTo(0.38, 0.13, 0.24, 0.1, 0.08, 0.005); c.bezierCurveTo(-0.08, -0.04, -0.2, 0.1, -0.34, 0.12); c.bezierCurveTo(-0.5, 0.12, -0.56, 0.0, -0.5, -0.12); c.fill();
  c.beginPath(); c.moveTo(-0.5, -0.1); c.quadraticCurveTo(-0.58, -0.2, -0.55, -0.31); c.quadraticCurveTo(-0.5, -0.22, -0.43, -0.17); c.fill();
  // 颈与头
  c.save(); c.translate(0.42, -0.14); c.rotate(p.n); c.beginPath(); c.moveTo(-0.08, -0.05); c.quadraticCurveTo(0.06, -0.24, 0.1, -0.4); c.lineTo(0.17, -0.45); c.quadraticCurveTo(0.29, -0.42, 0.37, -0.32); c.quadraticCurveTo(0.36, -0.28, 0.3, -0.29); c.quadraticCurveTo(0.23, -0.29, 0.205, -0.25); c.quadraticCurveTo(0.16, -0.08, 0.09, 0.12); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.26, -0.29); c.quadraticCurveTo(0.27, -0.21, 0.23, -0.16); c.quadraticCurveTo(0.21, -0.23, 0.215, -0.28); c.fill();
  // 两弯大角，往后甩过脊背
  c.beginPath(); c.moveTo(0.12, -0.42); c.bezierCurveTo(0.06, -0.86, -0.42, -0.94, -0.62, -0.52); c.bezierCurveTo(-0.4, -0.8, -0.06, -0.74, 0.05, -0.38); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.17, -0.45); c.bezierCurveTo(0.14, -0.98, -0.38, -1.12, -0.66, -0.74); c.bezierCurveTo(-0.36, -0.98, 0.04, -0.86, 0.1, -0.43); c.closePath(); c.fill();
  c.restore(); c.restore();
}
function tree(c: CanvasRenderingContext2D, x: number, W: number, H: number, bite: number) {
  c.save(); c.translate(x * W, H); c.fillStyle = '#f00'; c.strokeStyle = '#f00'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-H * 0.03, 0); c.quadraticCurveTo(-H * 0.012, -H * 0.4, -H * 0.004, -H * 0.86); c.lineTo(H * 0.006, -H * 0.86); c.quadraticCurveTo(H * 0.014, -H * 0.4, H * 0.03, 0); c.fill();
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { if (s < 0 && k === 4 && bite > 0) continue; const y = -H * (0.26 + k * 0.115), L = H * (0.235 - k * 0.022); c.lineWidth = H * 0.011; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(s * L * 0.55, y - L * 0.1, s * L, y - L * 0.62); c.stroke();
    for (let j = 1; j <= 4; j++) { const t = j / 4, px = s * L * (1.1 * t - 0.1 * t * t), py = y - L * (0.62 * t * t + 0.0 * t) ; c.save(); c.translate(px, py); c.rotate(s * (0.7 - t * 0.35)); c.beginPath(); c.ellipse(0, -H * 0.026, H * 0.0115, H * 0.031, 0, 0, 7); c.fill(); c.restore(); } }
  c.beginPath(); c.ellipse(0, -H * 0.9, H * 0.013, H * 0.045, 0, 0, 7); c.fill(); c.restore();
}
export function goatArt(): HTMLCanvasElement {
  const W = 2560, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const w = W / 5;
  for (let i = 0; i < 5; i++) { c.save(); c.beginPath(); c.translate(i * w, 0); tree(c, 0.83, w, H, i === 3 ? 1 : 0); goat(c, POSES[i], w, H); c.fillStyle = '#f00'; c.fillRect(0, H - 9, w + 1, 9); c.restore(); }
  return cv;
}

// ---- 诗文方瓶：一句诗按笔画落成方块
export const SHAPES: Record<number, string[]> = { 1: ['###', '#..'], 2: ['###', '.#.'], 3: ['###', '..#'], 4: ['.##', '##.'], 5: ['##', '##'], 6: ['##.', '.##'], 0: ['#', '#', '#', '#'] };
export const NAMES: Record<number, string> = { 1: '一左', 2: '一中', 3: '一右', 4: '二左', 5: '二中', 6: '二右', 0: '四竖' };
const rot = (g: string[]) => Array.from({ length: g[0].length }, (_, r) => Array.from({ length: g.length }, (_, c) => g[g.length - 1 - c][r]).join(''));
export interface Drop { ch: string; n: number; id: number; rot: number; col: number; y: number; cl: number[] }
/** 这一组落法是穷举出来的：最后一个字落下，连消两行。 */
export const LINE: Drop[] = [
  { ch: '诗', n: 8, id: 1, rot: 0, col: 0, y: 0, cl: [] }, { ch: '酒', n: 10, id: 3, rot: 2, col: 0, y: 2, cl: [] }, { ch: '趁', n: 12, id: 5, rot: 0, col: 1, y: 3, cl: [] },
  { ch: '年', n: 6, id: 6, rot: 1, col: 3, y: 0, cl: [1] }, { ch: '华', n: 6, id: 6, rot: 1, col: 3, y: 1, cl: [1, 2] }];
interface Cell { ch: string; main: boolean; seed: number; y: number }
export class Board {
  cv = document.createElement('canvas'); c: CanvasRenderingContext2D; rows: (Cell | null)[][] = []; next = 0; fall: { d: Drop; y: number; v: number; cells: [number, number][] } | null = null; flash = 0; flashRows: number[] = []; dirty = true; settle = 0;
  onLand: ((d: Drop) => void) | null = null; onClear: ((n: number) => void) | null = null;
  constructor(private font: () => string) { this.cv.width = 512; this.cv.height = 1024; this.c = this.cv.getContext('2d')!; }
  reset() { this.rows = []; this.next = 0; this.fall = null; this.flash = 0; this.dirty = true; }
  drop() { if (this.fall || this.flash > 0 || this.next >= LINE.length) return false; const d = LINE[this.next++]; let g = SHAPES[d.id]; for (let i = 0; i < d.rot; i++) g = rot(g); const cells: [number, number][] = []; g.forEach((s, r) => [...s].forEach((x, k) => { if (x === '#') cells.push([d.col + k, g.length - 1 - r]); })); this.fall = { d, y: 11, v: 0, cells }; this.dirty = true; return true; }
  tick(dt: number) {
    if (this.fall) { const f = this.fall; f.v += dt * 34; f.y -= f.v * dt; if (f.y <= f.d.y) { f.y = f.d.y; const mid = f.cells[Math.floor(f.cells.length / 2)]; for (const [x, y] of f.cells) { while (this.rows.length <= y + f.d.y) this.rows.push([null, null, null, null, null]); this.rows[y + f.d.y][x] = { ch: f.d.ch, main: x === mid[0] && y === mid[1], seed: x * 7 + y * 13 + f.d.n, y: 0 }; } this.fall = null; this.onLand?.(f.d); if (f.d.cl.length) { this.flash = 1; this.flashRows = f.d.cl; } } this.dirty = true; }
    else if (this.flash > 0) { this.flash -= dt * 2.4; if (this.flash <= 0) { const n = this.flashRows.length; this.rows = this.rows.filter((_, i) => !this.flashRows.includes(i)); this.flashRows = []; this.onClear?.(n); } this.dirty = true; }
  }
  draw() {
    const c = this.c, W = 512, H = 1024, S = 82, ox = (W - S * 5) / 2, by = H - 74; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(255,0,0,.30)'; c.lineWidth = 2; for (let i = 0; i <= 5; i++) { c.setLineDash([3, 13]); c.beginPath(); c.moveTo(ox + i * S, by); c.lineTo(ox + i * S, 60); c.stroke(); } c.setLineDash([]);
    c.strokeStyle = 'rgba(255,0,0,.95)'; c.lineWidth = 7; c.beginPath(); c.moveTo(ox - 16, by + 6); c.quadraticCurveTo(W / 2, by + 12, ox + S * 5 + 16, by + 5); c.stroke();
    const cell = (x: number, y: number, ce: Cell, a: number) => { const px = ox + x * S, py = by - (y + 1) * S, r = mulberry(ce.seed * 91 + 7), j = () => (r() - 0.5) * 7; c.globalAlpha = a; c.beginPath(); c.moveTo(px + 6 + j(), py + 6 + j()); c.lineTo(px + S - 6 + j(), py + 6 + j()); c.lineTo(px + S - 6 + j(), py + S - 6 + j()); c.lineTo(px + 6 + j(), py + S - 6 + j()); c.closePath(); const g = c.createLinearGradient(px, py, px + S * (0.4 + r() * 0.6), py + S); g.addColorStop(0, 'rgba(255,0,0,.62)'); g.addColorStop(0.55, 'rgba(255,0,0,.36)'); g.addColorStop(1, 'rgba(255,0,0,.70)'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,0,0,.75)'; c.lineWidth = 4.5; c.stroke(); if (ce.main) { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.globalAlpha = a * 0.92; c.beginPath(); c.arc(px + S / 2, py + S / 2, S * 0.36, 0, 7); c.fill(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = '#f00'; c.font = `52px ${this.font()}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ce.ch, px + S / 2, py + S / 2 + 3); } c.globalAlpha = 1; };
    this.rows.forEach((row, y) => row.forEach((ce, x) => ce && cell(x, y, ce, this.flashRows.includes(y) ? Math.max(0, 0.5 + 0.5 * Math.cos(this.flash * 12)) * Math.min(1, this.flash * 2) : 1)));
    if (this.fall) for (const [x, y] of this.fall.cells) { const mid = this.fall.cells[Math.floor(this.fall.cells.length / 2)]; cell(x, y + this.fall.y, { ch: this.fall.d.ch, main: x === mid[0] && y === mid[1], seed: x * 7 + y * 13 + this.fall.d.n, y: 0 }, 1); }
    this.dirty = false; return this.cv;
  }
}
/** 方瓶侧面的题诗与印。 */
export function verseArt(font: string): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024; const c = cv.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, 512, 1024); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#f00'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `132px ${font}`; [...'诗酒趁年华'].forEach((ch, i) => c.fillText(ch, 300, 150 + i * 158)); c.font = `44px ${font}`; [...'且将新火试新茶'].forEach((ch, i) => c.fillText(ch, 128, 128 + i * 58));
  c.fillStyle = '#0f0'; c.fillRect(92, 640, 74, 118); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.font = `50px ${font}`; c.fillText('崇', 129, 672); c.fillText('文', 129, 726); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#000'; c.fillRect(0, 0, 512, 1024); return cv;
}

// ---- 五位朋友的五只盏，外加给访客留的第六只
export interface CupDef { shape: Shape; tea: number; r: number; pos: [number, number]; lip: number }
const cup = (c: P2[], fr: number, tea: number, r: number, i: number): CupDef => ({ shape: { outer: spline(c, 90), th: (y, q) => Math.min(0.026 * (1 + 0.9 * Math.exp(-(y - 0.09) * 12)), q * 0.4), foot: { r: fr, h: c[0][1], w: 0.035 }, floorY: 0.085 }, tea, r, pos: [-3.05 + i * 1.04, 1.52 + 0.17 * Math.cos(i * 1.9)], lip: 0 });
export const CUPS: CupDef[] = [
  cup([[0.215, 0.045], [0.335, 0.1], [0.425, 0.235], [0.455, 0.4], [0.465, 0.515]], 0.21, 0.375, 0.432, 0),
  cup([[0.2, 0.045], [0.325, 0.09], [0.4, 0.21], [0.412, 0.35], [0.492, 0.5]], 0.195, 0.355, 0.395, 1),
  cup([[0.155, 0.055], [0.205, 0.078], [0.36, 0.262], [0.545, 0.452]], 0.15, 0.325, 0.405, 2),
  cup([[0.315, 0.035], [0.378, 0.075], [0.398, 0.22], [0.398, 0.4], [0.405, 0.555]], 0.31, 0.405, 0.37, 3),
  cup([[0.225, 0.045], [0.39, 0.115], [0.485, 0.265], [0.45, 0.43], [0.392, 0.535]], 0.22, 0.375, 0.445, 4),
];
export const SEAT: [number, number] = [3.1, 1.5];
