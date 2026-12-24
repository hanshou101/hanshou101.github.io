import { useState } from "react";

const planes = [["sky", "天空"], ["hills", "远山"], ["tree", "樱花"]] as const;
/** 拆层小样：把一张实拍图拆成三层推开，示意展馆里的 2.5D 图层舞台 */
export function Layers() {
  const [k, set] = useState(0);
  return (
    <div className="demo layers">
      <h4>把画面拆开看</h4>
      <div className="stage" style={{ "--k": k / 100 } as React.CSSProperties} aria-hidden="true">
        {planes.map(([id, label], i) => <div key={id} className={`plane ${id}`} style={{ "--z": i } as React.CSSProperties}><span>{label}</span></div>)}
      </div>
      <label>拆开<input type="range" min="0" max="100" value={k} onChange={(e) => set(+e.target.value)} aria-label="拆开图层的程度" /></label>
      <p>用一张实拍图示意。真正的分层，展馆里每一层都能拖。</p>
    </div>
  );
}
