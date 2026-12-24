// 访客的母线：在哪儿停得久，线就在哪儿往外鼓。最后它会转成一只盏。
import { clamp } from '../gl/math';
export const BINS = 60, S_END = 15;
export class YouLine {
  dwell = new Float32Array(BINS); total = 0; frozen: number[] | null = null; private path = document.querySelector<SVGPathElement>('#wheel path')!; private dot = document.querySelector<SVGCircleElement>('#wheel circle')!; private t = 0; t0 = Date.now();
  add(S: number, dt: number) { this.total += dt; if (S >= S_END) return; const i = clamp(Math.floor((S / S_END) * BINS), 0, BINS - 1); this.dwell[i] = Math.min(60, this.dwell[i] + dt); }
  /** 归一化后的停留曲线，0..1。滚得飞快的地方也留一点泥。 */
  curve(): number[] {
    const raw = Array.from(this.dwell, (v) => 1 - Math.exp(-v / 4.2)); let c = raw.slice(); for (let k = 0; k < 3; k++) c = c.map((v, i) => (c[Math.max(0, i - 1)] + 2 * v + c[Math.min(BINS - 1, i + 1)]) / 4); return c;
  }
  shape(): number[] { let c = this.curve(); for (let k = 0; k < 5; k++) c = c.map((v, i) => (c[Math.max(0, i - 1)] + 2 * v + c[Math.min(BINS - 1, i + 1)]) / 4); const lo = Math.min(...c), hi = Math.max(...c), k = hi - lo > 0.05 ? 1 / Math.max(0.35, hi - lo) : 0; return c.map((v) => clamp(k ? (v - lo) * k * 0.86 + 0.06 : 0.42)); }
  draw(S: number, dt: number, h: number, w: number) {
    this.t += dt; if (this.t < 0.045) return; this.t = 0; const c = this.curve(), n = Math.min(BINS, (S / S_END) * BINS), amp = w * 0.52, x0 = w - 9; let d = `M${x0} 0`; const X = (i: number) => x0 - (c[clamp(i, 0, BINS - 1)] || 0) * amp; const Y = (i: number) => (i / BINS) * (S_END / 18) * h;
    for (let i = 0; i < Math.floor(n); i++) { const y0 = Y(i + 0.5), y1 = Y(i + 1.5); d += `Q${X(i).toFixed(1)} ${y0.toFixed(1)} ${((X(i) + X(i + 1)) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`; }
    const yt = Math.min(1, S / 18) * h; if (S > S_END) d += `L${x0} ${yt.toFixed(1)}`; this.path.setAttribute('d', d); const m = d.match(/([\d.-]+) ([\d.-]+)$/); if (m) { this.dot.setAttribute('cx', m[1]); this.dot.setAttribute('cy', m[2]); }
  }
  get minutes() { const s = Math.max(1, Math.round((Date.now() - this.t0) / 1000)); return s < 60 ? `${s} 秒` : s < 3600 ? `${Math.floor(s / 60)} 分 ${s % 60} 秒` : `${Math.floor(s / 3600)} 小时 ${Math.floor((s % 3600) / 60)} 分`; }
}
/** 按访客来的钟点上釉。 */
export function glazeByHour(h: number) {
  if (h >= 5 && h < 10) return { key: 'tianqing', name: '天青', say: '清早来的，给你上了天青。' };
  if (h >= 10 && h < 14) return { key: 'mise', name: '秘色', say: '晌午来的，给你上了秘色。' };
  if (h >= 14 && h < 18) return { key: 'yuebai', name: '月白', say: '下午来的，给你上了月白。' };
  if (h >= 18 && h < 22) return { key: 'jihong', name: '霁红', say: '傍晚来的，给你上了霁红。' };
  return { key: 'yaobian', name: '乌金', say: '夜里来的，给你上了乌金，底下泛一点蓝。' };
}
