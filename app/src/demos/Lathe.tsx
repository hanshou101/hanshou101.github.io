import { useRef, useState } from "react";

type P = [number, number];
const C = "#A9D4C6", S = "#F3EBDD", F = "#2B7568", X = "#E8705A";
/** 一条母线：r 是离轴距离，t 从底到口。belly 管肚子，lip 管口沿 */
const radius = (t: number, belly: number, lip: number) => 0.34 + belly * Math.sin(Math.PI * Math.min(1, t * 1.18)) * (1 - t * 0.35) + lip * t ** 4 - 0.1 * (1 - t) ** 6;
const profile = (from: number, to: number, belly: number, lip: number) => Array.from({ length: 25 }, (_, i) => { const t = from + ((to - from) * i) / 24; return [radius(t, belly, lip), t] as P; });

/** 《一叠青》：拖母线，注子、温碗、盏一起变 */
export function Lathe() {
  const [belly, setB] = useState(0.52), [lip, setL] = useState(0.16), svg = useRef<SVGSVGElement>(null), drag = useRef(false);
  const vessel = (cx: number, base: number, w: number, h: number, a: number, b: number) => {
    const p = profile(a, b, belly, lip).map(([r, t]) => [r * w, base - ((t - a) / (b - a)) * h] as P), top = p[24][0];
    const path = (k: number) => p.map(([r, y]) => `${(cx + r * k).toFixed(1)} ${y.toFixed(1)}`);
    return (
      <g key={cx}>
        <path d={`M${path(1).join("L")}L${path(-1).reverse().join("L")}Z`} fill={C} /><path d={`M${path(-0.62).join("L")}L${path(-0.36).reverse().join("L")}Z`} fill={S} />
        <path d={`M${path(1).join("L")}L${path(0.55).reverse().join("L")}Z`} fill="#7FB3A4" /><ellipse cx={cx} cy={base - h} rx={top} ry={top * 0.17} fill={F} />
      </g>
    );
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !svg.current) return;
    const m = svg.current.getScreenCTM(); if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    setB(Math.min(0.85, Math.max(0.12, (q.x - 70) / 128 - 0.36)));
  };
  const hx = 70 + radius(0.42, belly, lip) * 128, hy = 262 - 0.42 * 220;
  return (
    <div className="lathe">
      <svg ref={svg} viewBox="0 0 860 300" role="img" aria-label="一条母线转出三件器：注子、温碗、盏" onPointerMove={move} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
        <rect width="860" height="300" fill="#123F39" />
        <path d="M70 22v248" stroke={F} strokeWidth="2" /><path d={`M${profile(0, 1, belly, lip).map(([r, t]) => `${70 + r * 128} ${262 - t * 220}`).join("L")}`} fill="none" stroke={S} strokeWidth="5" />
        <circle className="grip" cx={hx} cy={hy} r="13" fill={X} onPointerDown={(e) => { drag.current = true; e.preventDefault(); }} />
        {vessel(372, 262, 82, 216, 0, 1)}<path d="M426 118c52-6 40 66-4 74" fill="none" stroke={C} strokeWidth="10" /><path d="M314 150 268 84l-9 5 40 92z" fill={C} />
        {vessel(588, 262, 122, 112, 0, 0.58)}{vessel(766, 262, 74, 62, 0, 0.5)}
        <g fill={S} fontSize="17"><text x="96" y="290">母线</text><text x="355" y="290">注子</text><text x="571" y="290">温碗</text><text x="758" y="290">盏</text></g>
      </svg>
      <div className="lathe-ctl">
        <label>肚<input type="range" min="12" max="85" value={belly * 100} onChange={(e) => setB(+e.target.value / 100)} aria-label="母线的肚子" /></label>
        <label>口<input type="range" min="-12" max="46" value={lip * 100} onChange={(e) => setL(+e.target.value / 100)} aria-label="母线的口沿" /></label>
      </div>
    </div>
  );
}
