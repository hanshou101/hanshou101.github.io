import { START, COUNTS, GEN, HAND_DAYS, TOTAL_DAYS, HOURS, FACTS } from './generated';
export { GEN, HAND_DAYS, TOTAL_DAYS, HOURS, FACTS };
export const counts = Uint8Array.from(COUNTS, (c) => parseInt(c, 36));
const t0 = Date.parse(START + 'T00:00:00Z');
export const dayDate = (d: number) => new Date(t0 + d * 864e5);
export const dayOf = (iso: string) => Math.round((Date.parse(iso + 'T00:00:00Z') - t0) / 864e5);
export const ymd = (d: Date) => `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
export const VASE_H = 3.6, VASE_R = 0.79;
/** 母线在相对高度 t（0..1）处的半径。 */
export const genR = (t: number) => { const x = Math.min(0.99999, Math.max(0, t)) * (GEN.length - 1), i = Math.floor(x), f = x - i; return (GEN[i] * (1 - f) + GEN[i + 1] * f) * VASE_R; };
/** 某一天对应的瓶身高度。 */
export const dayY = (d: number) => (d / TOTAL_DAYS) * VASE_H;
export const cum = (() => { const a = new Uint16Array(counts.length + 1); for (let i = 0; i < counts.length; i++) a[i + 1] = a[i] + counts[i]; return a; })();
