import { useState } from "react";
import { duo, friends } from "../data/friends";
import { copy } from "../lib/clipboard";
import "../styles/ropeteam.css";
import { Section } from "./Section";

// 六个人站在山脊上的位置：最后一个是我
const spots: [number, number][] = [[1196, 74], [980, 112], [762, 150], [548, 178], [336, 212], [116, 252]];
const Climber = ({ at, lamp, on }: { at: [number, number]; lamp: string; on: boolean }) => (
  <g transform={`translate(${at[0]} ${at[1]})`}><g className="man">
    <path d="M10-64 124-92v66z" fill={lamp} opacity={on ? 0.62 : 0.2} />
    <path d="M-7-26-13 0M5-26l9 25" stroke="#0C1B2E" strokeWidth="7" strokeLinecap="round" /><path d="M-11-54h20l4 30h-25z" fill="#0C1B2E" /><path d="M-23-54h13v24h-13z" fill="#1D3350" />
    <path d="M8-46 25-34 27-6" fill="none" stroke="#0C1B2E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="1" cy="-64" r="9.5" fill="#0C1B2E" /><circle cx="9" cy="-66" r={on ? 7 : 5} fill={lamp} />
  </g></g>
);
function Account({ k, v }: { k: string; v: string }) {
  const [done, set] = useState("");
  return <button type="button" onClick={async () => { set((await copy(v)) ? "已复制" : "长按数字可选中"); setTimeout(() => set(""), 2200); }}>{k} <span className="num sel">{v}</span><em role="status">{done || "点击复制"}</em></button>;
}

/** 五友记：一根绳上六个人，五盏灯取自各自站点的主色 */
export function Rope() {
  const [at, setAt] = useState(0);
  return (
    <Section id="rope" lede="登山的人会把自己拴在同一根绳上。下面五位，是推着我往前走的人；每盏头灯，用的是各自站点的颜色。">
      <div className="team">
        <div className="ridge">
          <svg viewBox="0 0 1296 330" aria-hidden="true">
            <path d="M-400 330V290L0 268 70 258 116 252 190 238 262 226 336 212 420 200 486 186 548 178 640 168 700 156 762 150 850 136 916 122 980 112 1066 98 1130 84 1196 74 1296 52 1700 -30V330Z" fill="#16293F" /><path d="M-400 330V326L0 300 336 262 700 214 1000 170 1296 118 1700 40V330Z" fill="#0F2036" />
            <g className="ropes">{spots.slice(0, -1).map((s, i) => { const b = spots[i + 1], tight = i === at || i === at - 1, sag = tight ? 6 : 40; return <path key={i} d={`M${s[0]} ${s[1] - 38}Q${(s[0] + b[0]) / 2} ${(s[1] + b[1]) / 2 - 38 + sag} ${b[0]} ${b[1] - 38}`} fill="none" stroke={tight ? "#F4E9DA" : "#7F93AA"} strokeWidth={tight ? 3.4 : 2.2} />; })}</g>
            {spots.map((s, i) => <Climber key={i} at={s} lamp={friends[i]?.lamp ?? "#FFD27A"} on={i === at || i === 5} />)}
          </svg>
          {friends.map((f, i) => <button key={f.id} type="button" className="mate" aria-pressed={at === i} aria-controls={`tie-${f.id}`} style={{ left: `${(spots[i][0] / 1296) * 100}%`, top: `${((spots[i][1] + 14) / 330) * 100}%` }} onClick={() => setAt(i)} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)}>{f.name.replace(/ (ALSKai|· Cortex)$/, "")}</button>)}
          <span className="mate me" style={{ left: `${(116 / 1296) * 100}%`, top: `${(266 / 330) * 100}%` }}>我</span>
        </div>
        {friends.map((f, i) => (
          <article key={f.id} id={`tie-${f.id}`} className="tie" data-on={at === i ? "" : undefined} style={{ "--lamp": f.lamp } as React.CSSProperties}>
            <div><h3>{f.name}</h3><p>{f.who}</p><a href={f.url} target="_blank" rel="noopener noreferrer">{f.host} ↗</a></div>
            <p className="story">{f.tie}</p>
          </article>
        ))}
      </div>
      <aside className="duo" aria-labelledby="duo-title">
        <header><h3 id="duo-title">{duo.name}</h3><p>{duo.state}。{duo.lede}</p></header>
        <dl>{duo.lines.map((l) => <div key={l.t}><dt>{l.t}</dt><dd>{l.d}</dd></div>)}</dl>
        <p className="accounts">{duo.accounts.map((a) => <Account key={a.k} {...a} />)}</p>
      </aside>
    </Section>
  );
}
