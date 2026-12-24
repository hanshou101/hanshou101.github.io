import { site } from "../data/site";

/** 北京时间的小时数 */
export const beijingHour = (d = new Date()) => (d.getUTCHours() + 8) % 24;
/** 过期多少天；没过期返回 0 */
export function overdueDays(now = new Date()) {
  const end = Date.parse(site.expiresOn + "T23:59:59+08:00");
  return Math.max(0, Math.ceil((now.getTime() - end) / 864e5));
}
/** 留言时间：北京时间的年月日 */
export function beijingDate(iso: string) {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? "" : new Date(t + 288e5).toISOString().slice(0, 10).replaceAll("-", ".");
}
/** 量年：第 i 天的日期 */
export const dayAt = (start: string, i: number) => new Date(Date.parse(start + "T00:00:00Z") + i * 864e5).toISOString().slice(0, 10);
