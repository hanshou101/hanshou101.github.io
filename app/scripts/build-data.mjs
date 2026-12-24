// 把 materials/raw-data 里的原始记录算成页面要用的母线，写进 src/data/generated.ts。
// 编码规则：每次提交是同样大的一捏泥，所以瓶身某一高度的截面积正比于那段时间的日均提交数，
// 半径取平方根。口沿单独一把尺子，按每月派给代理的任务单数画。
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const heat = JSON.parse(fs.readFileSync(path.join(root, 'materials/raw-data/heat.json'), 'utf8'));
const tel = JSON.parse(fs.readFileSync(path.join(root, 'materials/raw-data/era2-telemetry.json'), 'utf8'));
const c = heat.counts, N = c.length;
const START = new Date(heat.start + 'T00:00:00Z');
const END = new Date('2026-12-24T00:00:00Z');
const TOTAL = Math.round((END - START) / 864e5) + 1;     // 从起笔到 2026-12-24 的天数
const SIG = 120;
const R = Math.ceil(SIG * 3.2);
const kern = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-0.5 * ((i - R) / SIG) ** 2));
const smooth = (i) => { let a = 0, b = 0; for (let j = -R; j <= R; j++) { let m = i + j; if (m < 0) m = -m - 1; const w = kern[j + R]; if (m < N) a += c[m] * w; b += w; } return a / b; };
const g = Array.from({ length: N }, (_, i) => smooth(i));
const gmax = Math.max(...g);
const months = tel.era2_multi_agent_fleet.monthly.map((m) => m.tasks);
const mids = [26, 56, 87, 117, 148];                      // 各月中点距 2026-07-21 的天数
const rate = months.map((t) => t / 30.4), rmax = Math.max(...rate);
const lipRate = (d) => { let s = 0, w = 0; mids.forEach((m, k) => { const q = Math.exp(-0.5 * ((d - m) / 24) ** 2); s += q * rate[k]; w += q; }); return s / w; };
const LIP = 0.6;
let rad = [];
for (let i = 0; i < TOTAL; i++) {
  if (i < N) rad.push(Math.sqrt(g[i] / gmax));
  else { const d = i - N + 1; let t = Math.min(1, d / 120); t = t * t * (3 - 2 * t); rad.push(Math.sqrt(g[N - 1] / gmax) * (1 - t) + t * LIP * Math.sqrt(lipRate(d) / rmax)); }
}
// 只在瓶颈与口沿的接缝处抹平
for (let k = 0; k < 900; k++) { const p = rad.slice(); for (let i = N - 170; i < TOTAL - 1; i++) rad[i] = (p[i - 1] + 2 * p[i] + p[i + 1]) / 4; }
const SAMPLES = 360;
const gen = Array.from({ length: SAMPLES }, (_, i) => { const x = i / (SAMPLES - 1) * (TOTAL - 1), a = Math.floor(x), f = x - a; return +(rad[a] * (1 - f) + rad[Math.min(TOTAL - 1, a + 1)] * f).toFixed(4); });
const years = {}; c.forEach((v, i) => { const y = new Date(+START + i * 864e5).getUTCFullYear(); years[y] ??= [0, 0]; years[y][0] += v; years[y][1] += v > 0; });
const first = c.findIndex((v) => v > 0), last = c.findLastIndex((v) => v > 0);
const out = `// 由 scripts/build-data.mjs 生成，勿手改。
export const START = '${heat.start}';
/** 每天的提交数，一天一个三十六进制字符。 */
export const COUNTS = '${c.map((v) => v.toString(36)).join('')}';
/** 从起笔到 2026-12-24 的总天数，前 ${N} 天是日课，其余是代理接手之后。 */
export const TOTAL_DAYS = ${TOTAL};
export const HAND_DAYS = ${N};
/** 母线：自足至口等距取样的相对半径，最鼓处为 1。 */
export const GEN = [${gen.join(',')}];
export const HOURS = [${tel.era2_multi_agent_fleet.hours_bjt_00_to_23.join(',')}];
export const FACTS = ${JSON.stringify({ commits: c.reduce((a, b) => a + b, 0), active: c.filter((v) => v > 0).length, span: last - first + 1, weeks: Math.ceil(N / 7), years, months, tasks: tel.era2_multi_agent_fleet.total_tasks, done: tel.era2_multi_agent_fleet.done_or_in_review })} as const;
`;
fs.writeFileSync(path.join(root, 'src/data/generated.ts'), out);
console.log(TOTAL, N, 'gen', gen.length, 'min', Math.min(...gen), 'lip', gen.at(-1), JSON.parse(JSON.stringify(years)));
