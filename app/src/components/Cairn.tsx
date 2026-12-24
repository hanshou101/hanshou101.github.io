import { useState } from "react";
import { like } from "../lib/api";
import { setStats, useStats } from "../lib/stats";
import { rnd } from "../scenes/terrain";

const INK = ["#C49AA0", "#8D8AA6", "#E9CFC4", "#6B7397", "#D98F86", "#A9A3B8"], CAP = 66;
/** 石头的形状只由序号决定，所以每个人看到的石堆都一样 */
function stone(i: number, x: number, y: number, w: number) {
  const n = 9, h = w * (0.4 + rnd(i + 5) * 0.14);
  const p = Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283, r = 0.84 + rnd(i * 11 + k) * 0.26; return `${(x + Math.cos(a) * (w / 2) * r).toFixed(1)} ${(y - h / 2 + Math.sin(a) * (h / 2) * r).toFixed(1)}`; });
  return `M${p.join("L")}Z`;
}
/** 从底往上摆：先算出够用的底宽，最后一层没满就空着 */
function pile(n: number) {
  let base = 1;
  while ((base * (base + 1)) / 2 < n) base++;
  const out: { d: string; i: number }[] = [];
  let i = 0;
  for (let row = 0; row < base && i < n; row++) for (let c = 0; c < base - row && i < n; c++, i++) {
    const w = Math.min(64, 330 / base), step = w * 0.93;
    out.push({ i, d: stone(i, 200 + (c - (base - row - 1) / 2) * step + (rnd(i + 90) - 0.5) * 5, 268 - row * w * 0.43, w * (0.95 + rnd(i + 30) * 0.14)) });
  }
  return out;
}

/** 点赞就是给山顶的石堆添一块石头，每人每天三块 */
export function Cairn() {
  const { data, off } = useStats(), [busy, setBusy] = useState(false), [said, setSaid] = useState(""), [fresh, setFresh] = useState(-1);
  const likes = data?.likes ?? 0, left = data?.remainingLikesToday ?? 0, shown = Math.min(likes, CAP);
  const add = async () => {
    setBusy(true);
    const r = await like();
    setBusy(false);
    if (r.ok) { setStats(r.data); setFresh(Math.min(r.data.likes, CAP) - 1); setSaid("放稳了。"); }
    else if (r.why === "limit") { if (data) setStats({ ...data, remainingLikesToday: 0 }); setSaid(""); }
    else { setStats(null, true); setSaid(""); }
  };
  const line = off ? "石堆这会儿连不上，山还在。" : !data ? "正在数石头。" : !left ? "今天的三块都添上了，明天再来。" : `${likes ? `已有 ${likes.toLocaleString("en-US")} 块` : "第一块石头等你放"}，你今天还能添 ${left} 块。`;
  return (
    <div className="cairn">
      <svg viewBox="0 70 400 230" role="img" aria-label={data ? `石堆，一共 ${likes} 块石头` : "山顶的石堆"}>
        <path d="M0 300V272l70-8 80-3 110 1 80 5 60 9v24z" fill="#22395A" />
        {!shown && <path d={stone(3, 200, 268, 72)} fill="none" stroke="#FFF3E8" strokeWidth="2.5" strokeDasharray="7 6" />}
        {pile(shown).map((s) => <path key={s.i} d={s.d} fill={INK[Math.floor(rnd(s.i + 200) * INK.length)]} className={s.i === fresh ? "drop" : undefined} />)}
      </svg>
      <button type="button" className="btn" onClick={add} disabled={busy || off || !left}>添一块石头</button>
      <p role="status">{said} {line}{likes > CAP && ` 图上只画得下 ${CAP} 块，其余压在底下。`}</p>
    </div>
  );
}
