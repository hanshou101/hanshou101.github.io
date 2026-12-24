import { useEffect, useRef, useState } from "react";
import { strokeLine, strokeName, strokeShapes } from "../data/works";

const W = 5, H = 7;
const best = [0, 2, 2, 0, 2]; // 穷举得出的消行最多的落法
const INK = ["", "#FBEFDC", "#F2B8A2", "#FFD27A", "#A9D4C6", "#E8957F"];
const NOTES = [261.63, 293.66, 329.63, 392, 440]; // 宫商角徵羽，一列一根弦
type Board = number[][];
const empty = (): Board => Array.from({ length: H }, () => Array(W).fill(0));
const shapeOf = (n: number) => strokeShapes[n % 7];
const width = (cells: [number, number][]) => Math.max(...cells.map((c) => c[0])) + 1;
const landing = (b: Board, cells: [number, number][], x: number) => {
  let y = -1;
  while (cells.every(([a, d]) => y + 1 + d < H && !b[y + 1 + d]?.[x + a])) y++;
  return y;
};

/** 数笔画，除以七取余，余几落哪块。规则与线上版本一致，不带旋转 */
export function StrokeTetris() {
  const [board, setBoard] = useState(empty), [i, setI] = useState(0), [x, setX] = useState(0), [rows, setRows] = useState(0);
  const [auto, setAuto] = useState(false), [sound, setSound] = useState(false), [hum, setHum] = useState<number[]>([]);
  const audio = useRef<AudioContext | null>(null);
  const over = i >= strokeLine.length, [ch, n] = strokeLine[Math.min(i, strokeLine.length - 1)], shape = shapeOf(n);
  const y = over ? -1 : landing(board, shape.cells, x), left = board.flat().filter(Boolean).length;

  const pluck = (cols: number[]) => {
    if (!sound) return;
    const ac = (audio.current ??= new AudioContext());
    cols.forEach((c, k) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + k * 0.05;
      o.type = "triangle"; o.frequency.value = NOTES[c];
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.15);
    });
  };
  const drop = (at = x) => {
    if (over) return;
    const to = landing(board, shape.cells, at), next = board.map((r) => [...r]);
    if (to < 0) return;
    shape.cells.forEach(([a, d]) => { next[to + d][at + a] = i + 1; });
    const keep = next.filter((r) => !r.every(Boolean)), cleared = H - keep.length;
    while (keep.length < H) keep.unshift(Array(W).fill(0));
    const cols = cleared ? [0, 1, 2, 3, 4] : [...new Set(shape.cells.map(([a]) => a + at))];
    setBoard(keep); setRows(rows + cleared); setI(i + 1); setX(0); setHum(cols); pluck(cols);
  };
  const reset = () => { setBoard(empty()); setI(0); setX(0); setRows(0); setHum([]); };
  useEffect(() => {
    if (!auto) return;
    if (over) { setAuto(false); return; }
    const t = setTimeout(() => { if (x < best[i]) setX(x + 1); else drop(best[i]); }, x < best[i] ? 170 : 420);
    return () => clearTimeout(t);
  });
  useEffect(() => { if (!hum.length) return; const t = setTimeout(() => setHum([]), 700); return () => clearTimeout(t); }, [hum]);
  const move = (d: number) => setX((v) => Math.min(W - width(shape.cells), Math.max(0, v + d)));

  return (
    <div className="demo tetris">
      <h4>落一句诗</h4>
      <div className="tetris-in">
        <svg viewBox={`0 0 ${W * 20} ${H * 20}`} role="img" aria-label={`5 列棋盘，已落 ${i} 个字，消了 ${rows} 行`}>
          {NOTES.map((_, c) => <path key={c} className={hum.includes(c) ? "string hum" : "string"} d={`M${c * 20 + 10} 0V${H * 20}`} />)}
          {board.flatMap((r, a) => r.map((v, c) => v ? <rect key={`${a}-${c}`} x={c * 20 + 0.75} y={a * 20 + 0.75} width="18.5" height="18.5" fill={INK[v]} /> : null))}
          {!over && y >= 0 && shape.cells.map(([a, d], k) => <rect key={k} x={(x + a) * 20 + 1.5} y={(y + d) * 20 + 1.5} width="17" height="17" className="ghost" />)}
          {!over && shape.cells.map(([a, d], k) => <rect key={k} x={(x + a) * 20 + 0.75} y={d * 20 + 0.75} width="18.5" height="18.5" fill={INK[i + 1]} opacity={y > 1 ? 1 : 0} />)}
        </svg>
        <div>
          <p className="verse" aria-hidden="true">{strokeLine.map(([c], k) => <span key={c} data-at={k === i ? "" : undefined} data-done={k < i ? "" : undefined}>{c}</span>)}</p>
          <p role="status">{over ? `五个字落 20 格，消 ${rows} 行，剩 ${left} 格，除以 5 正好余 0。对上了。` : `「${ch}」${n} 画，余 ${n % 7}，落「${shape.name}」`}</p>
          <div className="pad">
            <button type="button" onClick={() => move(-1)} disabled={over || auto} aria-label="左移">←</button>
            <button type="button" onClick={() => drop()} disabled={over || auto}>落</button>
            <button type="button" onClick={() => move(1)} disabled={over || auto} aria-label="右移">→</button>
          </div>
          <div className="pad">
            <button type="button" onClick={() => { if (over || i) reset(); setAuto(!over && !i); }}>{over || i ? "重来" : "替我落"}</button>
            <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>弦音{sound ? "开" : "关"}</button>
          </div>
        </div>
      </div>
      <p className="sign">按同一条规则，我的名字是
        <b>{strokeName.map(([c, s]) => { const k = shapeOf(s); return <span key={c}><svg viewBox="0 0 40 40" aria-hidden="true">{k.cells.map(([a, d], q) => <rect key={q} x={a * 10 + 0.5} y={d * 10 + 0.5} width="9" height="9" fill="currentColor" />)}</svg>{c}</span>; })}</b>
      </p>
    </div>
  );
}
