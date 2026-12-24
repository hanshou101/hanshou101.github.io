import { useState } from "react";
import { hekayaRoutes } from "../data/works";
import { Shot } from "../components/Shot";

/** 八条路由的胶片条：点一格换大图，再点进实机 */
export function FilmStrip({ base }: { base: string }) {
  const [at, setAt] = useState(2), r = hekayaRoutes[at];
  return (
    <div className="film">
      <a className="film-big" href={base + r.path} target="_blank" rel="noopener noreferrer">
        <Shot name={r.shot} alt={`HekayaTV ${r.label}实机画面`} w={1120} h={700} />
        <span><b>{r.label}</b>{r.desc}<i>打开这一页 ↗</i></span>
      </a>
      <div className="film-strip" role="group" aria-label="八条路由">
        {hekayaRoutes.map((x, i) => (
          <button key={x.shot} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><Shot name={`${x.shot}-s`} full={x.shot} alt="" w={240} h={150} /><span>{x.label}</span></button>
        ))}
      </div>
    </div>
  );
}
