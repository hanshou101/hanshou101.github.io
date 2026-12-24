import { useEffect } from "react";
import { Expiry } from "../components/Expiry";
import { sections, site } from "../data/site";
import { trackStay } from "../lib/api";
import { useStats } from "../lib/stats";
import { Range } from "./Hero";

/** 页脚：山又亮了。底色接回首屏的雾，一天首尾相接 */
export function Footer() {
  const { data } = useStats();
  useEffect(() => trackStay(), []);
  return (
    <footer className="foot" data-tone="light">
      {/* 右缘从上到下：深天、粉天、暗山、浅雾。天和暗山登记成深底，其余随页脚算浅底；数字照着配图量的，换图要重量 */}
      <i className="ground" data-tone="dark" style={{ top: 0, height: "41%" }} />
      <div className="foot-range" aria-hidden="true"><Range lazy /><i className="ground" data-tone="dark" style={{ top: "calc(30% + 10.2vw)", height: "9.1vw" }} /></div>
      <div className="foot-in">
        <p className="foot-id"><b>{site.name} · {site.nick}</b> —— {site.roles.join(" · ")}（{site.rolesNote}）</p>
        <nav id="map" aria-label="全部段落">
          {sections.slice(1).map((s) => <a key={s.id} href={`#${s.id}`}>{s.nav}</a>)}
          <a href="/llms.txt">给机器读的版本</a>
        </nav>
        <p><Expiry />{site.showColophon && <> · {site.colophon}</>}</p>
        {data && data.views > 0 && <p className="num">来过 {data.views.toLocaleString("en-US")} 人次{data.avgStaySec > 0 && `，平均停留 ${data.avgStaySec} 秒`}</p>}
      </div>
    </footer>
  );
}
