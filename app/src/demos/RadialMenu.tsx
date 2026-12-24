import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

// 动作名与顺序取自万能助手 v0.2.5 源码里的默认盘面，从正上方起顺时针
const slots = [
  ["↑", "Google AI", "选中的字，直接交给 Google AI"], ["↗", "补充提问", "补一句自己的疑问，带着选字一起问"],
  ["→", "不贰过", "先查查这个坑，以前踩过没有"], ["↘", "收件箱", "丢进《知元纪》的收件箱"],
  ["↓", "双引擎", "两个引擎同时答，并排对照"], ["↙", "纯网页", "只要网页结果，不要 AI 摘要"],
  ["←", "吸框贴图", "自动吸住窗口边框，截完钉在屏幕上"], ["↖", "更多", "展开完整的大面板"],
] as const;
const HOLD = 260, DEAD = 26, R = 118, r = 34;
const pt = (deg: number, k: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(Math.cos(a) * k).toFixed(1)} ${(Math.sin(a) * k).toFixed(1)}`; };

/** 八方向轮盘：按住 260 毫秒弹出，拖向哪边松手就发哪个，回到中心松手算取消 */
export function RadialMenu() {
  const pad = useRef<HTMLDivElement>(null), timer = useRef(0), open = useRef(false);
  const [at, setAt] = useState<[number, number] | null>(null), [hot, setHot] = useState(-1), [said, setSaid] = useState("");
  const show = (x: number, y: number, h = -1) => { open.current = true; setAt([x, y]); setHot(h); setSaid(""); };
  const hide = () => { clearTimeout(timer.current); open.current = false; setAt(null); setHot(-1); };
  const fire = (i: number) => { setSaid(i < 0 ? "回到中心松手，干净取消，什么都没发生。" : `${slots[i][0]} ${slots[i][1]}：${slots[i][2]}。`); hide(); };
  const local = (e: PointerEvent) => { const b = pad.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b.width, b.height]; };

  const down = (e: PointerEvent) => {
    if (e.button > 2) return;
    const [x, y, w, h] = local(e), clamp = (v: number, m: number) => Math.min(Math.max(v, Math.min(R + 6, m / 2)), Math.max(m - R - 6, m / 2));
    pad.current!.setPointerCapture(e.pointerId);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => show(clamp(x, w), clamp(y, h)), HOLD);
  };
  const move = (e: PointerEvent) => {
    if (!at) return;
    const [x, y] = local(e), dx = x - at[0], dy = y - at[1];
    setHot(Math.hypot(dx, dy) < DEAD ? -1 : Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 45 + 2 + 8) % 8);
  };
  const up = () => { if (open.current) fire(hot); else { hide(); setSaid("按久一点，260 毫秒它才出来。"); } };
  const key = (e: KeyboardEvent) => {
    const turn = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === "Escape" && at) { e.preventDefault(); fire(-1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const b = pad.current!; at ? fire(hot) : show(b.clientWidth / 2, b.clientHeight / 2, 0); }
    else if (turn && at) { e.preventDefault(); setHot((v) => (v + turn + 8) % 8); }
  };
  useEffect(() => {
    // 轮盘弹出后再拖动，不让页面跟着滚
    const el = pad.current, stop = (e: TouchEvent) => { if (open.current && e.cancelable) e.preventDefault(); };
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => { el?.removeEventListener("touchmove", stop); clearTimeout(timer.current); };
  }, []);
  return (
    <div className="demo radial">
      <div ref={pad} className="pad-area" role="application" tabIndex={0} aria-label="八方向轮盘：按住弹出，拖向一边松手。键盘用回车打开、方向键选、回车确认"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={hide} onContextMenu={(e) => e.preventDefault()} onKeyDown={key}>
        <p>在这块地方<b>按住别松</b>，等轮盘弹出来，再拖向任意一边。</p>
        <p className="picked">假装你刚选中了这行字：<mark>为什么越会复盘，越难察觉前提已死</mark></p>
        {at && (
          <svg className="wheel" style={{ left: at[0], top: at[1] }} viewBox={`${-R - 2} ${-R - 2} ${R * 2 + 4} ${R * 2 + 4}`} aria-hidden="true">
            {slots.map(([dir, name], i) => { const a = i * 45, [tx, ty] = pt(a, 80).split(" "); return <g key={name} className={hot === i ? "hot" : ""}><path d={`M${pt(a - 21.6, r)}L${pt(a - 21.6, R)}A${R} ${R} 0 0 1 ${pt(a + 21.6, R)}L${pt(a + 21.6, r)}A${r} ${r} 0 0 0 ${pt(a - 21.6, r)}Z`} /><text x={tx} y={+ty - 3} textAnchor="middle">{dir}</text><text x={tx} y={+ty + 13} textAnchor="middle">{name}</text></g>; })}
            <text y="5" textAnchor="middle">取消</text>
          </svg>
        )}
      </div>
      <p role="status">{said || (hot >= 0 ? `松手就发：${slots[hot][1]}` : "八个动作和真机默认盘面一样。")}</p>
    </div>
  );
}
