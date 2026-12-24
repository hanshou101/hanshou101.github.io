// 九条主线的小示意。标「示意」的都是现画的，不冒充产品界面；CF2291 与算力速度用的是真数。
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cockpit } from "../data/lineage";
import { useCalm, useNear } from "../lib/motion";
import { rnd } from "../scenes/terrain";

const S = "#F4E9DA", D = "#FFD27A", A = "#7FA3B3", M = "#3F6A7D", X = "#E8705A";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const Box = ({ note, children }: { note?: string; children: ReactNode }) => <div className="figbox">{children}{note && <p className="fignote">{note}</p>}</div>;

function Fleet() {
  const lanes = ["Mac", "Windows", "云节点"], steps = ["开工", "干活", "真机验真", "收工"], run = "M70 60H150C190 60 190 120 230 120H300C345 120 345 180 390 180H440C480 180 480 60 520 60H600";
  return (
    <Box note="示意：一单活在几台机器之间交棒">
      <svg className="fleet" viewBox="0 0 640 236" role="img" aria-label="接力示意：开工注入上下文，几台机器接着干，真机验真后收工">
        {lanes.map((l, i) => <g key={l}><path d={`M70 ${60 + i * 60}H620`} stroke={M} strokeWidth="2" /><text className="lane" x="0" y={65 + i * 60} fill={A} fontSize="14">{l}</text></g>)}
        {steps.map((s, i) => { const x = 110 + i * 155; return <g key={s}><path d={`M${x} 34V206`} stroke={M} strokeWidth="1.5" /><text x={x} y="24" fill={S} fontSize="16" fontWeight="600" textAnchor="middle">{s}</text></g>; })}
        <path d={run} fill="none" stroke={A} strokeWidth="3" /><path d={run} fill="none" stroke={D} strokeWidth="6" className="baton" pathLength="100" />
        <path d="M70 216H620" stroke={X} strokeWidth="3" /><text className="lane" x="70" y="234" fill={A} fontSize="13">记忆硬隔离：内部的事，一个字都不出这条线</text>
      </svg>
    </Box>
  );
}
function Rival() {
  const [lv, setLv] = useState(46), [blunder, setB] = useState(false), W = 300, H = 170;
  const you = seq(25).map((i) => lv + (rnd(i + 3) - 0.5) * 13 - (blunder && i > 15 ? (i - 15) * 5.2 : 0)), it = you.map((v, i) => (blunder && i > 15 ? Math.min(96, lv + 6 + (i - 15) * 5) : v + 4 + 3 * rnd(i + 60)));
  const path = (a: number[]) => "M" + a.map((v, i) => `${(i * W) / 24} ${(H - 8 - (Math.max(3, v) / 100) * (H - 16)).toFixed(1)}`).join("L");
  return (
    <Box note="示意：真正的对局在 Apple M4 上跑">
      <div className="rival">
        <svg viewBox="0 0 200 200" role="img" aria-label="13 路棋盘上的一盘残局"><rect width="200" height="200" fill="#C49A5E" />
          <path d={seq(13).map((i) => `M16 ${16 + i * 14}H184M${16 + i * 14} 16V184`).join("")} stroke="#5A3F1C" strokeWidth="1" />
          <path d={stones(1)} stroke="#14181D" strokeWidth="12.8" strokeLinecap="round" /><path d={stones(0)} stroke="#F7F3EA" strokeWidth="12.8" strokeLinecap="round" />
        </svg>
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="它的水平始终比你高一点点"><path d={path(it)} fill="none" stroke={D} strokeWidth="4" /><path d={path(you)} fill="none" stroke={S} strokeWidth="3" /></svg>
          <p className="key"><i style={{ background: S }} />你<i style={{ background: D }} />它</p>
          <label>你的棋力<input type="range" min="14" max="82" value={lv} onChange={(e) => { setLv(+e.target.value); setB(false); }} /></label>
          <button type="button" aria-pressed={blunder} onClick={() => setB(!blunder)}>{blunder ? "悔一步" : "下个大勺子"}</button>
          <p role="status">{blunder ? "它没有手软，直接反杀。" : "你强它就强，永远只多一口气。"}</p>
        </div>
      </div>
    </Box>
  );
}
const ticks = (a: number, b: number) => seq(b - a).map((i) => `M${(6 + (a + i) * 3.2).toFixed(1)} 42V70`).join("");
const stones = (odd: number) => seq(46).filter((i) => i % 2 === odd).map((i) => `M${16 + Math.floor(rnd(i * 3 + 1) * 13) * 14} ${16 + Math.floor(rnd(i * 7 + 2) * 13) * 14}h0`).join("");
const Rank = () => (
  <Box><svg viewBox="0 0 330 96" role="img" aria-label="6,607 人排成一条线，第 880 名在前 13.3% 处">
    <path d={ticks(0, 13)} stroke={S} strokeWidth="1.8" /><path d={ticks(14, 100)} stroke={M} strokeWidth="1.8" /><path d="M47.6 26V70" stroke={D} strokeWidth="4" />
    <text x="56" y="20" fill={S} fontSize="15" fontWeight="600">第 880 名</text><text x="4" y="90" fill={A} fontSize="12">第 1 名</text><text x="326" y="90" fill={A} fontSize="12" textAnchor="end">第 6,607 名</text>
  </svg></Box>
);
const Cockpit = () => <Box><ol className="gauges">{cockpit.map((c, i) => <li key={c}><i style={{ height: 14 + ((i * 5) % 4) * 6 }} />{c}</li>)}</ol></Box>;
function Panes() {
  const [w, setW] = useState([34, 33]), box = useRef<HTMLDivElement>(null), grab = useRef(-1);
  const set = (i: number, v: number) => setW((p) => { const q = [...p]; if (i) q[1] = Math.min(82 - p[0], Math.max(16, v - p[0])); else { const s = p[0] + p[1]; q[0] = Math.min(s - 16, Math.max(16, v)); q[1] = s - q[0]; } return q; });
  const move = (e: PointerEvent) => { if (grab.current < 0) return; const b = box.current!.getBoundingClientRect(); set(grab.current, ((e.clientX - b.left) / b.width) * 100); };
  const key = (e: KeyboardEvent, i: number) => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { e.preventDefault(); set(i, (i ? w[0] + w[1] : w[0]) + d); } };
  return (
    <Box note="示意：分栏可以拖"><div className="panes" ref={box} onPointerMove={move} onPointerUp={() => { grab.current = -1; }} onPointerCancel={() => { grab.current = -1; }}>
      {["资讯", "透视", "盘后"].map((t, i) => <div key={t} style={{ width: `${i < 2 ? w[i] : 100 - w[0] - w[1]}%` }}><b>{t}</b>{seq(4).map((r) => <i key={r} style={{ width: `${52 + rnd(i * 9 + r) * 44}%` }} />)}</div>)}
      {[0, 1].map((i) => <button key={i} type="button" role="separator" aria-orientation="vertical" aria-valuenow={Math.round(i ? w[0] + w[1] : w[0])} aria-label={`第 ${i + 1} 条分栏线`} style={{ left: `${i ? w[0] + w[1] : w[0]}%` }} onKeyDown={(e) => key(e, i)} onPointerDown={(e) => { grab.current = i; e.currentTarget.parentElement!.setPointerCapture(e.pointerId); }} />)}
    </div></Box>
  );
}
const bars = (() => { let p = 12; return seq(34).map((i) => { const o = p, c = p * (1 + (rnd(i + 11) - 0.38) * 0.24), hi = Math.max(o, c) * (1 + rnd(i + 70) * 0.05), lo = Math.min(o, c) * (1 - rnd(i + 90) * 0.05); p = c; return { o, c, hi, lo }; }); })();
function Candles() {
  const [log, set] = useState(true), top = Math.max(...bars.map((b) => b.hi)) * 1.05, low = Math.min(...bars.map((b) => b.lo)) * 0.94;
  const y = (v: number) => 128 - (log ? Math.log(v / low) / Math.log(top / low) : (v - low) / (top - low)) * 118;
  return (
    <Box note="示意走势，不是真实行情"><svg viewBox="0 0 330 134" role="img" aria-label={`K 线示意，当前是${log ? "对数" : "普通"}坐标`}>
      {[10, 20, 40, 80].filter((v) => v > low && v < top).map((v) => <g key={v}><path d={`M26 ${y(v)}H330`} stroke={M} strokeWidth="1" /><text x="0" y={y(v) + 4} fill={A} fontSize="12">{v}</text></g>)}
      {bars.map((b, i) => { const x = 32 + i * 8.8, up = b.c >= b.o; return <g key={i} stroke={up ? X : A} fill={up ? X : A}><path d={`M${x} ${y(b.hi)}V${y(b.lo)}`} strokeWidth="1.4" /><rect x={x - 2.8} y={Math.min(y(b.o), y(b.c))} width="5.6" height={Math.max(1.2, Math.abs(y(b.o) - y(b.c)))} stroke="none" /></g>; })}
    </svg><button type="button" onClick={() => set(!log)}>换成{log ? "普通" : "对数"}坐标</button></Box>
  );
}
const TOKENS = "云端|一张| L4|，|模型|整个|住进|显存|，|这|行字|就是|按|它|的|真实|速度|往外|吐|的|。|每秒| |64|.|5| |个|词元|，|够|一支|小|队伍|边|聊|边|干|，|也|够|你|看|清|每个|字|是|怎么|冒|出来|的|。|不|快|，|但|便宜|，|而且|是|自己|的|。".split("|");
function Speed() {
  const [n, setN] = useState(TOKENS.length), raf = useRef(0), calm = useCalm();
  const go = () => { cancelAnimationFrame(raf.current); const t0 = performance.now(), tick = (t: number) => { const k = Math.min(TOKENS.length, Math.floor(((t - t0) / 1000) * 64.5)); setN(k); if (k < TOKENS.length) raf.current = requestAnimationFrame(tick); }; raf.current = requestAnimationFrame(tick); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return <Box note="这段字按每秒 64.5 个词元的真实节拍打出"><p className="speed"><span>{TOKENS.slice(0, n).join("")}</span><span className="todo" aria-hidden="true">{TOKENS.slice(n).join("")}</span></p>{!calm && <button type="button" onClick={go}>按真实速度再打一遍</button>}</Box>;
}
const drafts = [["门没锁。他在门口站了很久，久到对面的狗都不叫了。", "人写的"], ["这不仅是一扇门，更是一座通往内心深处的桥梁。", "AI 直出"], ["门轴响了一声，她把钥匙又攥紧了些。", "AI 过了体裁量表"]];
function Blind() {
  const [open, set] = useState<number[]>([]);
  return <Box note="示意样稿，是本站现写的"><ul className="blind">{drafts.map(([t, who], i) => <li key={who}><button type="button" aria-expanded={open.includes(i)} onClick={() => set((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))}><b>{"甲乙丙"[i]}</b><span>{t}</span><em>{open.includes(i) ? who : "点开看是谁写的"}</em></button></li>)}</ul></Box>;
}
const MAP = ["^^^♠♠^^^^^≈≈≈^^^^♠♠^^^^", "^♠....^^≈≈≈≈.♠....♠^^", "♠..┌──┐..≈≈....†...♠^", "^..│丹│...≈≈.........^", "♠..└┄┄┘....≈≈..☯....♠", "^...........≈≈.....♠^^", "^^♠..†...♠...≈≈≈..^^^", "^^^^♠♠^^^^♠♠^^≈≈≈^^^^^"].map((r) => [...r]);
function Lab() {
  const [ref, near] = useNear<HTMLDivElement>("0px", false), calm = useCalm(), [at, setAt] = useState<[number, number]>([10, 4]);
  useEffect(() => {
    if (!near || calm) return;
    let k = 0;
    const id = setInterval(() => setAt(([x, y]) => { const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(rnd(++k + x * 7 + y * 3) * 4)]; return MAP[y + dy]?.[x + dx] === "." ? [x + dx, y + dy] : [x, y]; }), 520);
    return () => clearInterval(id);
  }, [near, calm]);
  return (
    <div ref={ref}><Box note="两个都是原型，画面是示意"><div className="lab">
      <pre aria-label="《大衍》的字符地图，一个小人在山谷里走">{MAP.map((r, y) => <span key={y}>{r.map((c, x) => (x === at[0] && y === at[1] ? <b key={x}>@</b> : c))}{"\n"}</span>)}</pre>
      <svg viewBox="0 0 120 150" role="img" aria-label="骨架线跟着人做深蹲"><g className="squat" fill="none" stroke={D} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><g className="up"><circle cx="60" cy="24" r="11" /><path d="M60 37v42M60 50 34 66M60 50l26 16M60 79 44 108l-2 32M60 79l16 29 2 32" /></g><g className="down"><circle cx="54" cy="52" r="11" /><path d="M56 65l10 36M58 76 26 74M59 80 28 82M66 101 38 106l4 34M66 101l22 8-10 31" /></g></g><path d="M8 144h104" stroke={M} strokeWidth="3" /></svg>
    </div></Box></div>
  );
}
export const lineFigures: Record<string, () => ReactNode> = { fleet: () => <Fleet />, rival: () => <Rival />, cf: () => <Rank />, meta: () => <Cockpit />, eye: () => <Panes />, quant: () => <Candles />, sdl: () => <Speed />, film: () => <Blind />, lab: () => <Lab /> };
