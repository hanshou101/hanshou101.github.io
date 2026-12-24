// 四张封面，图都取自文章的核心意象。
import type { ReactNode } from "react";
import type { Essay } from "../data/essays";
import { rnd } from "../scenes/terrain";

const S = "#F4E9DA", X = "#E8705A", D = "#FFD27A", B = "#0F2238", M = "#3E5C80", L = "#7F9BBB";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const Frame = ({ label, children }: { label: string; children: ReactNode }) => <svg className="cover" viewBox="0 0 300 400" role="img" aria-label={label}><rect width="300" height="400" fill={B} />{children}</svg>;
const tree = (x: number, y: number) => `M${x} ${y - 46}l9 17h-5l9 15h-6l9 14h-32l9-14h-6l9-15h-5z`;

export const covers: Record<Essay["motif"], () => ReactNode> = {
  ruler: () => (
    <Frame label="一把竖立的尺，最上面一格没有刻度">
      <path d="M0 400V318l300-54v136z" fill={M} /><path d="M112 400V22h76v378z" fill={S} /><path d="M112 22h76v74h-76z" fill={D} />
      {seq(58).map((i) => <path key={i} d={`M188 ${100 + i * 5.2}h${i % 10 ? (i % 5 ? -20 : -32) : -48}`} stroke={B} strokeWidth={i % 10 ? 1.7 : 3} />)}
      <path d="M112 96h76" stroke={B} strokeWidth="4" />
    </Frame>
  ),
  grove: () => (
    <Frame label="一排排等距的云杉，中间一带成片倒下">
      <path d="M0 0h300v96H0z" fill={M} />
      {seq(7).flatMap((r) => seq(7).map((c) => { const down = r > 2 && r < 6 && c > 1 && c + r < 9, x = 24 + c * 42, y = 88 + r * 50; return <g key={`${r}${c}`} className={down ? "tree fall" : "tree"} style={{ transitionDelay: `${(c + r) * 34}ms` }}><path d={tree(x, y)} fill={down ? X : r % 2 ? L : S} /><path d={`M${x} ${y}v7`} stroke={down ? X : S} strokeWidth="3" /></g>; }))}
    </Frame>
  ),
  leap: () => (
    <Frame label="一串原地起跳的弧线，最高的那一下亮着灯">
      <path d="M0 338h300v62H0z" fill={M} />{seq(30).map((i) => <path key={i} d={`M${i * 10 + 3} 338l${(rnd(i) - 0.5) * 9} -${8 + rnd(i + 5) * 13}`} stroke={L} strokeWidth="2" />)}
      {[[18, 52, 70], [74, 58, 128], [136, 92, 278], [232, 48, 96]].map(([x, w, h], i) => <g key={x}><path d={`M${x} 338Q${x + w / 2} ${338 - h * 2} ${x + w} 338`} fill="none" stroke={i === 2 ? D : S} strokeWidth={i === 2 ? 5 : 3} />{seq(9).map((k) => { const t = (k + 0.5) / 9; return <circle key={k} cx={x + w * t} cy={338 - 4 * h * t * (1 - t)} r={i === 2 ? 6 : 4.4} fill={i === 2 ? D : S} />; })}</g>)}
      <circle cx="182" cy="60" r="13" fill={D} />
    </Frame>
  ),
  orbit: () => (
    <Frame label="一圈圈进动的椭圆轨道，内侧一个空心圆标着不存在">
      <g transform="translate(150 178)">
        {seq(18).map((i) => <ellipse key={i} cx={34 * Math.cos((i * Math.PI) / 9)} cy={34 * Math.sin((i * Math.PI) / 9)} rx="116" ry="82" transform={`rotate(${i * 20} ${34 * Math.cos((i * Math.PI) / 9)} ${34 * Math.sin((i * Math.PI) / 9)})`} fill="none" stroke={i % 6 ? M : S} strokeWidth={i % 6 ? 1.6 : 2.4} />)}
        <circle r="17" fill={D} /><circle cx="40" cy="-32" r="11" fill={B} stroke={X} strokeWidth="3" strokeDasharray="5 4" /><path d="M49 -40 96 -112" stroke={X} strokeWidth="2" />
      </g>
      <text x="204" y="50" fill={X} fontSize="20" fontWeight="600">不存在</text>
    </Frame>
  ),
};
