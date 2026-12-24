// 山的几何。每个有提交的日子是一座峰，山面取各峰坡面的最大值。
// 纯函数、无 DOM 依赖：浏览器 Worker 与拍版画的脚本共用同一份。

export const LX = 29.3; // 293 周，每周 0.1
export const LZ = 10;
export const TW = 1536;
export const TD = 448;

export type Peak = [x: number, z: number, h: number, seed: number];

/** 由序号决定的伪随机数，保证每次堆出来的山一模一样 */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 前后四周提交数的高斯加权平均，归一到 0–1 */
export function density(counts: number[]) {
  const s = counts.map((_, i) => {
    let sum = 0, w = 0;
    for (let k = -28; k <= 28; k++) {
      const c = counts[i + k];
      if (c === undefined) continue;
      const g = Math.exp((-k * k) / 242);
      sum += c * g;
      w += g;
    }
    return sum / w;
  });
  const max = Math.max(...s);
  return s.map((v) => v / max);
}

/** 某一天的峰高：山势看前后四周的密度 s，峰尖看当天次数 */
export const dayHeight = (c: number, max: number, s: number) => 0.25 + 1.55 * s ** 0.9 + 1.25 * (c / max) ** 0.8 * (0.45 + 0.55 * s);
/** 量年：横轴是周 */
export function yearPeaks(counts: number[]): Peak[] {
  const s = density(counts), max = Math.max(...counts), out: Peak[] = [];
  counts.forEach((c, i) => {
    if (!c) return;
    const x = ((Math.floor(i / 7) + 0.5) / 293) * LX - LX / 2;
    const z = ((i % 7) - 3) * 0.16 + (rnd(i) - 0.5) * 0.22;
    out.push([x, z, dayHeight(c, max, s[i]), i]);
  });
  return out;
}

/** 量夜：正午在两端，子夜居中。高度与任务数成正比，0.35 处就是零线（雾面） */
export const HOUR_ZERO = 0.35;
export const HOUR_SCALE = 2.75;
export const hourX = (h: number) => ((((h + 12) % 24) + 0.5) / 24) * LX - LX / 2;
export function hourPeaks(hours: number[]): Peak[] {
  const max = Math.max(...hours), out: Peak[] = [];
  hours.forEach((n, h) => {
    const y = HOUR_ZERO + (HOUR_SCALE * n) / max;
    out.push([hourX(h), 0, y, h * 7 + 3]);
    for (let k = 0; k < 5; k++)
      out.push([hourX(h) + (rnd(h * 31 + k) - 0.5) * 0.95, (rnd(h * 17 + k) - 0.5) * 1.7, y * (0.34 + 0.36 * rnd(h * 13 + k)), h * 50 + k]);
  });
  return out;
}

/** 把一组峰融成一张高度图。steep 越大山越陡 */
export function raise(peaks: Peak[], steep = 1.02): Float32Array {
  const H = new Float32Array(TW * TD);
  for (const [x, z, h, i] of peaks) {
    const sl = steep + 0.35 * rnd(i + 9), am = 0.2 + 0.16 * rnd(i + 7);
    const k = 3 + Math.floor(rnd(i + 5) * 3), ph = rnd(i + 2) * 6.283;
    // 影响半径取到坡面必定降到零以下为止，否则山脚会留下一圈梳齿状断崖
    const R = (h / (sl * (1 - 1.45 * am))) ** 1.087;
    const x0 = Math.max(0, Math.floor(((x - R) / LX + 0.5) * TW)), x1 = Math.min(TW - 1, Math.ceil(((x + R) / LX + 0.5) * TW));
    const z0 = Math.max(0, Math.floor(((z - R) / LZ + 0.5) * TD)), z1 = Math.min(TD - 1, Math.ceil(((z + R) / LZ + 0.5) * TD));
    for (let b = z0; b <= z1; b++) {
      const dz = ((b + 0.5) / TD - 0.5) * LZ - z;
      for (let a = x0; a <= x1; a++) {
        const dx = ((a + 0.5) / TW - 0.5) * LX - x, d = Math.hypot(dx, dz);
        const reach = h - sl * d ** 0.92 * (1 - 1.45 * am);
        const q = b * TW + a;
        if (reach <= H[q]) continue; // 最好情况都比现有山面低，不必细算
        const th = Math.atan2(dz, dx);
        const y = h - sl * d ** 0.92 * (1 + am * Math.cos(k * th + ph) + am * 0.45 * Math.cos((2 * k + 1) * th - ph * 2));
        if (y > H[q]) H[q] = y;
      }
    }
  }
  return H;
}
