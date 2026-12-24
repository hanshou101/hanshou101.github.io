import { era1 } from "../data/telemetry";

const U = 100, HALF = 25; // 每年 100 单位，每半圈 25 单位
const xs = (y: number) => (y - 2018) * U;
const wave = (a: number, b: number, sign: number) => {
  const n = 8, p = Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return `${x.toFixed(1)} ${(20 + sign * 9 * Math.sin((x / HALF) * Math.PI)).toFixed(1)}`; });
  return `M${p.join("L")}`;
};
const thick = (x: number) => { const y = era1.byYear.find((d) => d.year === Math.floor(2018 + x / U)); return y ? 2.4 + (9 * y.n) / 841 : 0; };

/** 双股绳：亮股是人生仓库，暗股是日课，暗股粗细随每年提交量变 */
export function Rope({ knots, end }: { knots: number[]; end: number }) {
  const from = xs(2020.95), to = xs(2026.55), parts = Array.from({ length: 36 }, (_, i) => [i * HALF - HALF / 2, i * HALF + HALF / 2]);
  return (
    <svg className="rope" viewBox="0 0 900 40" preserveAspectRatio="none" aria-hidden="true">
      {parts.map(([a, b], i) => {
        const x0 = Math.max(0, a), x1 = Math.min(end, b), light = x1 > x0 && <path key="l" d={wave(x0, x1, 1)} className="light" />;
        const d0 = Math.max(from, a), d1 = Math.min(to, b), dark = d1 > d0 && <path key="d" d={wave(d0, d1, -1)} className="dark" style={{ strokeWidth: thick((d0 + d1) / 2) }} />;
        return <g key={i}>{i % 2 ? [light, dark] : [dark, light]}</g>;
      })}
      {knots.map((k) => <ellipse key={k} cx={xs(k)} cy="20" rx="3.4" ry="7.5" className="knot" />)}
    </svg>
  );
}
