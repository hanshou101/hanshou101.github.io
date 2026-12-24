// 登山灯路：每单任务一盏灯，沿「之」字形路线排上山。位置只表示数量，不表示分钟。
import { HOUR_SCALE, HOUR_ZERO, hourX, rnd } from "./terrain";

export function lampRoute(hours: number[]): Float32Array {
  const max = Math.max(...hours), out: number[] = [];
  hours.forEach((n, h) => {
    const top = HOUR_ZERO + (HOUR_SCALE * n) / max, turns = 1.5 + n / 48;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, half = (1 - t) * (0.1 + (0.42 * n) / 224), ph = (t * turns) % 1;
      const zig = ph < 0.5 ? ph * 4 - 1 : 3 - ph * 4;
      // 第四个数是点亮时刻：以正午为 0，向后数的小时
      out.push(hourX(h) + zig * half + (rnd(h * 997 + j) - 0.5) * 0.03, HOUR_ZERO * 0.6 + (top - HOUR_ZERO * 0.6) * t * 0.985, 4.9, ((h + 12) % 24) + t);
    }
  });
  return new Float32Array(out);
}
