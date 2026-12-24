// 十幅小版画，全部用代码刻，墨色只用石绿段的几种。示意图，不是作品实拍。
import type { ReactNode } from "react";
import { rnd } from "../scenes/terrain";

type P = [number, number];

const G = "#123F39", F = "#2B7568", C = "#A9D4C6", S = "#F3EBDD", X = "#E8705A", D = "#FFD27A";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
/** 一串同色圆点、圆圈各并成一条路径，省节点 */
const dots = (p: P[]) => p.map(([x, y]) => `M${x} ${y}h0`).join("");
const rings = (p: P[], r: number) => p.map(([x, y]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`).join("");
const Plate = ({ w = 400, ground = G, label, children }: { w?: number; ground?: string; label: string; children: ReactNode }) => (
  <svg viewBox={`0 0 ${w} 300`} role="img" aria-label={`示意图：${label}`} preserveAspectRatio="xMidYMid slice"><rect width={w} height="300" fill={ground} />{children}</svg>
);

/** 冰裂纹：把多边形一刀一刀随机劈开，正是传统冰裂窗格的做法 */
function crackle(poly: P[], depth: number, seed: number, out: P[][]) {
  const area = Math.abs(poly.reduce((a, p, i) => a + p[0] * poly[(i + 1) % poly.length][1] - p[1] * poly[(i + 1) % poly.length][0], 0)) / 2;
  if (!depth || area < 700) { out.push(poly); return; }
  const n = poly.length, len = poly.map((p, i) => Math.hypot(p[0] - poly[(i + 1) % n][0], p[1] - poly[(i + 1) % n][1]));
  const a = len.indexOf(Math.max(...len));
  let b = a, far = -1;
  seq(n).forEach((i) => { const d = Math.min((i - a + n) % n, (a - i + n) % n); if (i !== a && len[i] * d > far) { far = len[i] * d; b = i; } });
  const cut = (i: number, t: number): P => { const p = poly[i], q = poly[(i + 1) % n]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  const p1 = cut(a, 0.3 + 0.4 * rnd(seed)), p2 = cut(b, 0.3 + 0.4 * rnd(seed + 1));
  const walk = (from: number, to: number) => { const r: P[] = []; for (let i = (from + 1) % n; ; i = (i + 1) % n) { r.push(poly[i]); if (i === to) return r; } };
  crackle([p1, ...walk(a, b), p2], depth - 1, seed * 2 + 3, out);
  crackle([p2, ...walk(b, a), p1], depth - 1, seed * 2 + 11, out);
}
const ice: P[][] = [];
crackle([[0, 0], [400, 0], [400, 300], [0, 300]], 7, 5, ice);

const gates = seq(86).map((i) => { const a = Math.floor(rnd(i * 7 + 1) * 12), b = a + 1 + Math.floor(rnd(i * 5) * 3); return [18 + Math.floor(rnd(i + 3) * 24) * 17, 24 + a * 18, 24 + b * 18]; });
const nights = seq(76).map((i): P => [34 + (i % 8) * 19, 34 + Math.floor(i / 8) * 21]);
const motif = [3, 4, 5, 3, 6, 5, 4, 2, 3, 1];
export const prints: Record<string, () => ReactNode> = {
  mo: () => (
    <Plate w={860} label="左边铺满的量子线路，到右边被压得又短又薄">
      {seq(15).map((i) => { const y = 24 + i * 18, z = 150 + (i - 7) * 5.4; return <path key={i} d={`M0 ${y}H430C520 ${y} 520 ${z} 600 ${z}H860`} fill="none" stroke={i % 5 === 2 ? X : F} strokeWidth="2" />; })}
      <path d={gates.map(([x, a, b]) => `M${x} ${a}V${b}`).join("")} stroke={C} strokeWidth="2" /><path d={dots(gates.map(([x, a]) => [x, a]))} stroke={C} strokeWidth="6.8" strokeLinecap="round" />
      <path d={rings(gates.map(([x, , b]) => [x, b]), 6) + gates.map(([x, , b]) => `M${x - 6} ${b}h12`).join("")} fill={G} stroke={C} strokeWidth="2" />
      <path d={seq(15).map((i) => `M${628 + (i % 8) * 27} ${(150 + (((i * 5) % 11) - 6) * 5.4).toFixed(1)}v${16 + (i % 3) * 5}`).join("")} stroke={D} strokeWidth="4" />
    </Plate>
  ),
  deg: () => (
    <Plate label="开罗：1976 年 0 夜，2024 年 76 夜">
      <path d={rings(nights, 5.5)} fill="none" stroke={F} strokeWidth="2" /><path d={dots(nights.map(([x, y]) => [x + 200, y]))} stroke={X} strokeWidth="14.8" strokeLinecap="round" />
      <g fill={S} fontSize="20" fontWeight="600"><text x="28" y="276">1976 · 0 夜</text><text x="228" y="276">2024 · 76 夜</text></g>
    </Plate>
  ),
  wang: () => (
    <Plate label="骑楼立面上打着一束光">
      <path d="M0 300V214h400v86z" fill="#0C2F2B" />
      <path d="M92 40h216v232H92z" fill={F} /><path d="M80 40h240V26H80zM80 118h240v8H80zM80 192h240v8H80z" fill={C} />
      {seq(2).flatMap((r) => seq(5).map((c) => <path key={`${r}${c}`} d={`M${103 + c * 41} ${112 + r * 74}v-34a15 15 0 0 1 30 0v34z`} fill={(r * 5 + c) % 3 === 1 ? D : G} />))}
      {seq(3).map((c) => <path key={c} d={`M${102 + c * 68} 272v-42a28 28 0 0 1 56 0v42z`} fill={G} />)}
      <path d="M0 292 238 26h82v174z" fill={D} opacity=".34" /><circle cx="6" cy="286" r="9" fill={D} />
    </Plate>
  ),
  chao: () => (
    <Plate label="浮标在浪里听声">
      {seq(6).map((i) => <circle key={i} cx="200" cy="128" r={34 + i * 27} fill="none" stroke={i % 2 ? F : C} strokeWidth={4.4 - i * 0.5} />)}
      <path d="M0 176h400v124H0z" fill={G} />
      {seq(7).map((r) => <path key={r} d={`M-10 ${184 + r * 18}${seq(11).map((c) => `q10 ${r % 2 ? 9 : -9} 20 0t20 0`).join("")}`} fill="none" stroke={r % 3 === 1 ? C : F} strokeWidth="3" />)}
      <path d="M182 78h36l20 104h-76z" fill={X} /><path d="M176 112h48l5 24h-58z" fill={S} /><path d="M196 44h8v34h-8z" fill={S} /><circle cx="200" cy="40" r="9" fill={D} />
    </Plate>
  ),
  bing: () => (
    <Plate label="釉面开片的裂纹">
      {[C, "#93C4B5", "#BCDFD3", "#7FB3A4"].map((ink, k) => <path key={ink} d={ice.filter((_, i) => Math.floor(rnd(i + 40) * 4) === k).map((p) => `M${p.map((q) => q.map(Math.round).join(" ")).join("L")}Z`).join("")} fill={ink} stroke={G} strokeWidth="2" strokeLinejoin="round" />)}
    </Plate>
  ),
  fugue: () => (
    <Plate label="同一段旋律，三个声部先后进来">
      {seq(5).map((i) => <path key={i} d={`M0 ${50 + i * 50}h400`} stroke={F} strokeWidth="1.5" />)}
      {[[C, 0, 0], [X, 74, 78], [S, 148, 148]].map(([ink, dx, dy], v) => motif.map((n, i) => <rect key={`${v}${i}`} x={14 + (dx as number) + i * 30} y={18 + (dy as number) + (6 - n) * 13} width={i % 3 ? 26 : 40} height="11" fill={ink as string} />))}
    </Plate>
  ),
  runs: () => (
    <Plate label="十八张牌，有一张是黑的">
      {seq(18).map((i) => { const x = 27 + (i % 6) * 59, y = 24 + Math.floor(i / 6) * 88, me = i === 10; return <g key={i} transform={`rotate(${(rnd(i + 2) - 0.5) * 7} ${x + 25} ${y + 38})`}><rect x={x} y={y} width="50" height="76" fill={me ? "#071F1C" : i % 5 === 2 ? C : S} />{me ? <><circle cx={x + 17} cy={y + 32} r="4" fill={X} /><circle cx={x + 33} cy={y + 32} r="4" fill={X} /></> : <path d={`M${x + 25} ${y + 22}l11 16-11 16-11-16z`} fill={F} />}</g>; })}
    </Plate>
  ),
  zong: () => (
    <Plate label="电话总机，有一根线没插上">
      <path d="M26 24h348v158H26z" fill={F} />
      {seq(24).map((i) => <circle key={i} cx={56 + (i % 8) * 41} cy={56 + Math.floor(i / 8) * 47} r="10" fill={G} stroke={C} strokeWidth="3" />)}
      {[[56, 56, 138, 150], [179, 103, 302, 56], [220, 150, 343, 103]].map(([a, b, c, d], i) => <g key={i}><path d={`M${a} ${b}C${a} ${b + 170} ${c} ${d + 170} ${c} ${d}`} fill="none" stroke={[S, C, D][i]} strokeWidth="6" /><circle cx={a} cy={b} r="6.5" fill={S} /><circle cx={c} cy={d} r="6.5" fill={S} /></g>)}
      <path d="M97 56C97 250 210 232 262 262" fill="none" stroke={X} strokeWidth="6" /><circle cx="97" cy="56" r="6.5" fill={X} /><path d="m258 252 34 14-5 13-34-13z" fill={X} />
    </Plate>
  ),
  proof: () => (
    <Plate label="钉住的付款单；同时上桌的几道菜">
      <path d="M34 40h128v214l-16-12-16 12-16-12-16 12-16-12-16 12-16-12-16 12z" fill={S} transform="rotate(-4 98 146)" />
      <g transform="rotate(-4 98 146)" fill={F}><path d="M52 84h92v9H52zM52 108h66v9H52zM52 132h80v9H52zM52 186h92v14H52z" /></g><circle cx="98" cy="50" r="12" fill={X} />
      {[126, 88, 150, 60, 108, 40].map((w, i) => <rect key={i} x={356 - w} y={42 + i * 34} width={w} height="21" fill={i === 2 ? D : C} />)}<path d="M356 26v232" stroke={S} strokeWidth="4" />
    </Plate>
  ),
};
