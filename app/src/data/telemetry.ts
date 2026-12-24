// 两个时代的遥测数据，全部可核对。量年来自逐日提交记录，量夜来自已脱敏的任务单。
import heat from "./heat.json" with { type: "json" };

export const counts = heat.counts as number[];
export const heatStart = heat.start; // 2020-12-13，周日；首次提交在 12-17

export const era1 = {
  from: "2020-12-17", to: "2026-07-21", spanDays: 2043, years: 5.6,
  commits: 2764, activeDays: 992, tools: 97, files: 546,
  byYear: [
    { year: 2020, n: 10, days: 6, partial: "12 月起", note: "建仓" },
    { year: 2021, n: 460, days: 209, note: "工具与知识归拢" },
    { year: 2022, n: 841, days: 235, peak: true, note: "审计工具链成型，峰值年" },
    { year: 2023, n: 592, days: 208, note: "接进 AI" },
    { year: 2024, n: 555, days: 199, note: "AI 平台化" },
    { year: 2025, n: 277, days: 112, note: "转向表达与可视化" },
    { year: 2026, n: 29, days: 23, partial: "至 7 月", note: "打通驾驶舱与量化" },
  ],
  marks: {
    peaks: ["2022-04-22", "2024-07-10"], peakCount: 18,
    streak: { days: 21, from: "2022-04-06", to: "2022-04-26" },
    gap: { days: 61, from: "2025-07-16", to: "2025-09-14" },
    week: { n: 59, from: "2022-04-17" },
  },
};

export { hours } from "./hours";

export const era2 = {
  from: "2026-08-01", to: "2026-12-24", tasks: 2067, closed: 1679, closureRate: 81.2,
  monthly: [
    { month: "8 月", n: 323 }, { month: "9 月", n: 290 }, { month: "10 月", n: 269 },
    { month: "11 月", n: 577 }, { month: "12 月", n: 608, partial: "截至 24 日" },
  ],
  weekPeak: { week: "2026-W50", n: 226 },
  handoff: { hour: 23, n: 224 }, unattended: { hour: 3, n: 176 },
  smallHours: { label: "02–08 点", n: 350, pct: 16.9 }, night: { label: "22–04 点", pct: 32.6 },
  peerSmallHoursPct: 3.0,
};
