import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import still from "../assets/plates/night.webp";
import { section } from "../data/site";
import { era2, hours } from "../data/telemetry";
import { beijingHour } from "../lib/time";
import { canPaint } from "../scenes/build";
import { HOUR_SCALE, HOUR_ZERO } from "../scenes/terrain";
import { NVIEW, skyAt, useNight } from "../scenes/useNight";
import "../styles/night.css";

const n = (x: number) => x.toLocaleString("en-US"), pad = (h: number) => String(h).padStart(2, "0");
const noon = (h: number) => (h + 12) % 24; // 钟点 ↔ 从正午数起的格子
const watch: Record<number, string> = { 19: "一更", 21: "二更", 23: "三更", 1: "四更", 3: "五更" };
const top = (h: number) => ((NVIEW.mid + NVIEW.half - (HOUR_ZERO + (HOUR_SCALE * hours[h]) / 224)) / (NVIEW.half * 2)) * 100;
const maxMonth = Math.max(...era2.monthly.map((m) => m.n));

/** 量夜：2,067 盏灯，一盏一单。拖时尺换钟点，天色跟着换墨 */
export function Night() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), raf = useRef(0);
  const [k, setK] = useState(noon(23)), [mine, setMine] = useState(-1), [playing, setPlaying] = useState(false), [ready, setReady] = useState(false);
  const h = noon(k), meta = section("night"), scene = useNight(box, canvas, k, () => setReady(true));
  const sky = (hour: number) => { const { a, b, t } = skyAt(hour); for (const x of ["dawn", "day", "dusk"]) stage.current?.style.setProperty(`--${x}`, String((a === x ? 1 - t : 0) + (b === x ? t : 0))); };
  const stop = () => { cancelAnimationFrame(raf.current); setPlaying(false); };
  const pick = (v: number) => { stop(); setMine(-1); setK(v); };
  useEffect(() => { const now = beijingHour(); setMine(now); setK(noon(now)); }, []);
  useEffect(() => { if (playing) return; sky(h); scene.current?.paint(h, k); }, [h, k, playing, ready, scene]);
  const play = () => {
    if (!scene.current) return;
    cancelAnimationFrame(raf.current); setMine(-1); setPlaying(true);
    const t0 = performance.now(), from = 7, to = 19.4; // 19 点走到次日 7 点
    const tick = (t: number) => {
      const now = from + (to - from) * Math.min(1, (t - t0) / 8000), hour = (now + 12) % 24;
      sky(hour); scene.current?.paint(hour, Math.floor(now), now); setK(Math.min(23, Math.floor(now)));
      if (now < to) raf.current = requestAnimationFrame(tick);
      else { setPlaying(false); setK(noon(3)); }
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => {
    if (!ready || !box.current || !canPaint()) return;
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.7 });
    io.observe(box.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const point = (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== "mouse" || playing) return; const b = box.current!.getBoundingClientRect(), v = Math.floor(((e.clientX - b.left) / b.width) * 24); if (v >= 0 && v < 24 && v !== k) pick(v); };
  return (
    <section id="night" data-sec="night" data-tone="dark" className="night" aria-labelledby="night-title">
      <div className="night-stage" ref={stage}>
        <i className="sky dawn" /><i className="sky day" /><i className="sky dusk" />
        <div className="night-top">
          <div>
            <p className="sec-clock"><span>{meta.clock}</span> {meta.light}</p>
            <h2 id="night-title">{meta.title}</h2>
            <p className="lede">2026 年 8 月起，活换了一种干法。山上每一盏灯都是一单真实任务，一共 {n(era2.tasks)} 盏，按派出的钟点排好。</p>
          </div>
          <output className="night-read num" aria-live={playing ? "off" : "polite"}><span>{mine >= 0 ? `现在是北京时间 ${h} 点` : `${pad(h)}:00 这个钟头`}</span><b>{hours[h]} 单</b><span>{mine >= 0 ? "近五个月，这个钟点派出过这么多" : `占全天 ${((hours[h] / era2.tasks) * 100).toFixed(1)}%`}</span></output>
        </div>
        <figure className="night-fig" onPointerMove={point}>
          <div className="nhill" ref={box}>
            <img src={still} alt={`24 小时任务山脉：23 点 ${hours[23]} 单最高，3 点 ${hours[3]} 单其次`} width={2592} height={940} loading="lazy" />
            <canvas ref={canvas} aria-hidden="true" />
            {/* 准线立在当前这座峰上，只高出峰顶一小截，不会穿过旁边的字；23 点和 3 点头上已有标注，不出头 */}
            <i className="nhair" style={{ left: `${((k + 0.5) / 24) * 100}%`, top: `calc(${top(h).toFixed(2)}% - var(--pole))`, "--pole": h === 23 || h === 3 ? "0px" : "22px" } as CSSProperties} />
            <p className="npeak" style={{ left: `${((noon(23) + 0.5) / 24) * 100}%`, top: `${top(23)}%` }}><b>23:00 人交棒</b><span>{era2.handoff.n} 单，全天最高</span></p>
            <p className="npeak" style={{ left: `${((noon(3) + 0.5) / 24) * 100}%`, top: `${top(3)}%` }}><b>03:00 没有人</b><span>{era2.unattended.n} 单，全天第二高</span></p>
          </div>
          <div className="naxis">
            {Array.from({ length: 24 }, (_, i) => noon(i)).map((x, i) => <span key={x} data-on={i === k ? "" : undefined} data-near={Math.abs(i - k) === 1 ? "" : undefined} className={x === 23 || x === 3 ? "hot" : undefined}><i style={{ height: 6 + (hours[x] / 224) * 24 }} /><em>{pad(x)}</em>{watch[x] && <small>{watch[x]}</small>}</span>)}
            <input type="range" min={0} max={23} value={k} onChange={(e) => pick(+e.target.value)} aria-label="拖动时尺换钟点" aria-valuetext={`${h} 点，${hours[h]} 单`} />
          </div>
          <figcaption>一盏灯一单，灯的位置只表示数量，不表示几分几秒。{ready && <button type="button" onClick={play} disabled={playing}>{playing ? "正在走这一夜" : "再走一夜"}</button>}</figcaption>
        </figure>
      </div>
      <div className="night-more">
        <div><h3>交出去的，收得回来</h3><i className="meter"><i style={{ width: `${era2.closureRate}%` }} /></i><p>{n(era2.tasks)} 单里，{n(era2.closed)} 单已完成或在评审，{era2.closureRate}%。</p></div>
        <div><h3>每月派出多少</h3><ul className="months">{era2.monthly.map((m) => <li key={m.month}><b className="num">{m.n}</b><i style={{ height: `${(m.n / maxMonth) * 84}px` }} /><span>{m.month}</span></li>)}</ul><p>12 月{era2.monthly[4].partial}。最忙的一周是 {era2.weekPeak.week}，{era2.weekPeak.n} 单。</p></div>
        <div><h3>后半夜谁在干活</h3><dl className="versus"><dt>我的编队</dt><dd><i style={{ width: `${era2.smallHours.pct * 5}%` }} />{era2.smallHours.pct}%</dd><dt>小开的后台</dt><dd><i className="dimmer" style={{ width: `${era2.peerSmallHoursPct * 5}%` }} />{era2.peerSmallHoursPct.toFixed(1)}%</dd></dl><p>说的是凌晨 {era2.smallHours.label}，我这边 {era2.smallHours.n} 单。小开会睡觉，我的编队不用。把 {era2.night.label}都算上，占 {era2.night.pct}%。</p></div>
      </div>
      <details className="night-exact"><summary>看准数</summary><ol className="num">{hours.map((v, i) => <li key={i}><span>{pad(i)} 点</span><b>{v}</b></li>)}</ol><p>统计从 {era2.from} 到 {era2.to}，北京时间，合计 {n(era2.tasks)} 单。</p></details>
    </section>
  );
}
