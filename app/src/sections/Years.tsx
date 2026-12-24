import { useMemo, useRef, useState, type PointerEvent } from "react";
import still from "../assets/plates/years.webp";
import { Rope } from "../components/Rope";
import { handoff, knots } from "../data/lineage";
import { quotes } from "../data/quotes";
import { section } from "../data/site";
import { counts, era1, heatStart } from "../data/telemetry";
import { dayAt } from "../lib/time";
import { dayHeight, density } from "../scenes/terrain";
import { useFlatten, VIEW } from "../scenes/useFlatten";
import "../styles/years.css";

const n = (x: number) => x.toLocaleString("en-US");
const frac = (iso: string) => { const y = +iso.slice(0, 4), a = Date.UTC(y, 0, 1); return y + (Date.parse(iso + "T00:00:00Z") - a) / (Date.UTC(y + 1, 0, 1) - a); };
const X = (y: number) => ((y - 2018) / 9) * 100;
const WEEKS = 293, L0 = frac(heatStart), L1 = L0 + (WEEKS * 7) / 365.25, max = Math.max(...counts), s = density(counts);
const level = (c: number) => (c > 9 ? 3 : c > 5 ? 2 : c > 2 ? 1 : 0);
// 每年一组、每档一条路径：桌面整条铺开，手机按年取用，格子与年份严格对应
const heat: Record<number, string[]> = Object.fromEntries(era1.byYear.map((y) => [y.year, ["", "", "", ""]]));
counts.forEach((c, i) => { if (c) heat[+dayAt(heatStart, i).slice(0, 4)][level(c)] += `M${Math.floor(i / 7)} ${i % 7}h.9v.9h-.9z`; });
const at = (iso: string) => Math.round((Date.parse(iso + "T00:00:00Z") - Date.parse(heatStart + "T00:00:00Z")) / 864e5);
const top = (i: number) => ((VIEW.mid + VIEW.half - dayHeight(counts[i], max, s[i])) / (VIEW.half * 2)) * 100;
const { marks } = era1;
const groups = [["2018", (k: number) => k < 2019], ["2020", (k: number) => k > 2019 && k < 2021], ["2026", (k: number) => k > 2025]] as const;

/** 量年：首屏那座山放平，就是 5.6 年的提交图 */
export function Years() {
  const pin = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), hill = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [day, setDay] = useState(-1), meta = section("years");
  useFlatten(pin, stage, hill, canvas);
  const upTo = useMemo(() => { if (day < 0) return 0; const y = dayAt(heatStart, day).slice(0, 4); let sum = 0; for (let i = day; i >= 0 && dayAt(heatStart, i).startsWith(y); i--) sum += counts[i]; return sum; }, [day]);
  const point = (e: PointerEvent<HTMLElement>) => {
    const b = hill.current!.getBoundingClientRect(), wk = Math.floor(((e.clientX - b.left) / b.width) * WEEKS);
    if (wk < 0 || wk >= WEEKS) return;
    const week = counts.slice(wk * 7, wk * 7 + 7); // 指在哪一周，就报那周提交最多的一天
    setDay(wk * 7 + week.indexOf(Math.max(...week)));
  };
  return (
    <section id="years" data-sec="years" data-tone="dark" className="years" aria-labelledby="years-title">
      <svg width="0" height="0" className="defs" aria-hidden="true"><defs><g id="heat">{era1.byYear.map(({ year }) => <g key={year} id={`heat-${year}`}>{heat[year].map((d, i) => d && <path key={i} className={`h${i}`} d={d} />)}</g>)}</g></defs></svg>
      <blockquote className="years-quote"><p>{quotes.climber.text}</p></blockquote>
      <div className="years-pin" ref={pin}>
        <div className="years-stage" ref={stage}>
          <canvas ref={canvas} aria-hidden="true" />
          <i className="ground" data-tone="light" style={{ top: "50%", bottom: 0 }} />
          <div className="years-text">
            <p className="sec-clock"><span>{meta.clock}</span> {meta.light}</p>
            <h2 id="years-title">开头那座山，<br />不是插画。</h2>
            <p className="lede">2020 年冬天到 2026 年夏天，我在同一个日课仓里提交了 {n(era1.commits)} 次。{era1.activeDays} 个有提交的日子各成一峰，堆成了它。</p>
          </div>
          <output className="years-read num" aria-live="off">
            {day < 0 ? <><b>{n(era1.commits)} 次</b><span>{n(era1.spanDays)} 天里，{era1.activeDays} 天有提交<br />约隔一天一次</span></> : <><b>{counts[day]} 次</b><span>{dayAt(heatStart, day).replaceAll("-", ".")}<br />当年累计 {n(upTo)} 次</span></>}
          </output>
          <figure className="years-fig" onPointerMove={point} onPointerLeave={() => setDay(-1)}>
            <div className="hill" ref={hill} style={{ left: `${X(L0)}%`, width: `${X(L1) - X(L0)}%` }}>
              <img src={still} alt={`${n(era1.commits)} 次提交堆成的山脉立面图，2022 年最高`} width={2160} height={940} loading="lazy" />
              {marks.peaks.map((d, i) => { const k = at(d); return <p key={d} className="peak" style={{ left: `${((Math.floor(k / 7) + 0.5) / WEEKS) * 100}%`, top: `${top(k)}%` }}><b>{d.replaceAll("-", ".")}</b><span>{i ? "又一个 18 次，双峰并列" : "一天 18 次，全程最高"}</span></p>; })}
              {day >= 0 && <i className="hair" style={{ left: `${((Math.floor(day / 7) + 0.5) / WEEKS) * 100}%` }} />}
            </div>
            <div className="axis">
              {Array.from({ length: 9 }, (_, i) => 2018 + i).map((y) => { const d = era1.byYear.find((v) => v.year === y); return <div key={y} className={d?.peak ? "yr top" : "yr"}><span>{y}</span>{d && <><b className="num">{d.n}</b><em>{d.note}{d.partial && `（${d.partial}）`}</em></>}</div>; })}
              <svg className="heat" viewBox={`0 0 ${WEEKS} 7`} preserveAspectRatio="none" style={{ left: `${X(L0)}%`, width: `${X(L1) - X(L0)}%` }} role="img" aria-label="逐日提交格，颜色越深次数越多"><use href="#heat" /></svg>
              <input type="range" min={0} max={counts.length - 1} value={day < 0 ? at(marks.peaks[0]) : day} onChange={(e) => setDay(+e.target.value)} aria-label="逐日查看提交次数" aria-valuetext={day < 0 ? undefined : `${dayAt(heatStart, day)}，${counts[day]} 次`} style={{ left: `${X(L0)}%`, width: `${X(L1) - X(L0)}%` }} />
            </div>
            <div className="ropewrap" aria-hidden="true"><Rope knots={knots.map((k) => k.at)} end={900} /><i className="lampend" style={{ left: `${X(handoff.at)}%` }} /></div>
          </figure>
        </div>
      </div>
      <ul className="yrows" aria-label="逐年提交格">
        {era1.byYear.map((y) => { const w0 = Math.floor((Date.UTC(y.year, 0, 1) - Date.parse(heatStart + "T00:00:00Z")) / 6048e5); return <li key={y.year}><p><span>{y.year}</span><b className="num">{y.n}</b><span>{y.note}{y.partial && `（${y.partial}）`}</span></p><svg viewBox={`${w0} 0 54 7`} preserveAspectRatio="none" aria-hidden="true"><use href={`#heat-${y.year}`} /></svg></li>; })}
      </ul>
      <div className="years-after" data-tone="light">
        <p className="heat-key"><span>每天提交</span><i className="h0" />1–2<i className="h1" />3–5<i className="h2" />6–9<i className="h3" />10 次以上<span>山高看前后四周的疏密，峰尖看当天次数，高度是示意；准数以格子和下表为准。</span></p>
        <blockquote className="first-knot"><p>{knots[0].text}</p><cite>{knots[0].when}，第一个绳结 {knots[0].name}</cite></blockquote>
        <h3>一根绳，两股拧成</h3>
        <p className="strands"><b className="s-light">明线</b>是我把人生反复写成仓库，八年九个。<b className="s-dark">暗线</b>是日课仓，{n(era1.spanDays)} 天里提交 {n(era1.commits)} 次，攒下 {era1.tools} 个自建的渗透全流程工具，{era1.files} 个文件。</p>
        <div className="knots">
          {groups.map(([y, f]) => (
            <section key={y}><h4>{y}</h4><ul>{knots.filter((k) => f(k.at)).map((k) => <li key={k.name}><b>{k.url ? <a href={k.url} target="_blank" rel="noopener noreferrer">{k.name}</a> : k.name}</b><span>{k.when !== y && <time>{k.when}　</time>}{k === knots[0] ? "上面那句话，就是它的自述。" : k.text}</span></li>)}</ul></section>
          ))}
        </div>
        <p className="handoff"><i aria-hidden="true" /><b>{handoff.when}</b>{handoff.text}<a href="#night">看那座夜里的山 ↓</a></p>
        <details className="exact"><summary>看准数</summary>
          <table><thead><tr><th scope="col">年</th><th scope="col">提交</th><th scope="col">有提交的天数</th><th scope="col">在做什么</th></tr></thead><tbody>{era1.byYear.map((y) => <tr key={y.year}><th scope="row">{y.year}{y.partial && <small>{y.partial}</small>}</th><td>{n(y.n)}</td><td>{y.days}</td><td>{y.note}</td></tr>)}</tbody></table>
          <ul><li>首次提交 {era1.from}，末次 {era1.to}，相距 {n(era1.spanDays)} 天，约 {era1.years} 年</li><li>最长连续 {marks.streak.days} 天：{marks.streak.from} 到 {marks.streak.to}</li><li>最长空档 {marks.gap.days} 天：{marks.gap.from} 到 {marks.gap.to}</li><li>单周最多 {marks.week.n} 次：{marks.week.from} 起的那一周</li></ul>
        </details>
      </div>
    </section>
  );
}
