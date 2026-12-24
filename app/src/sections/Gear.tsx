import { coBuild, repoGroups } from "../data/repos";
import "../styles/gear.css";
import { Section } from "./Section";

/** 装备清单：13 个原创仓一张老实的表，P2PCLI 单独一块，写明共创身份 */
export function Gear() {
  return (
    <Section id="gear" lede="13 个开源仓，都是自己写的。点哪一行，就去哪个仓。">
      <div className="gear">
        <div className="gear-row gear-cols" aria-hidden="true"><span>仓名</span><span>做什么</span><span>语言</span><span>最近推送</span><span>星</span></div>
        {repoGroups.map((g) => (
          <section key={g.title} className="gear-group" data-zero={g.repos[0].zero ? "" : undefined}>
            <h3>{g.title}</h3>
            <ul>
              {g.repos.map((r) => (
                <li key={r.name}>
                  <a className="gear-row" href={r.url} target="_blank" rel="noopener noreferrer">
                    <b>{r.name}</b>
                    <span className="what">{r.what}{r.zero && <em className="zero">{r.zero} 归零</em>}</span>
                    <span className="lang">{r.lang}</span>
                    <time dateTime={r.pushed}>{r.pushed.replaceAll("-", ".")}</time>
                    <span className="stars">{r.stars ? <>{r.stars}<i className="vh"> 颗星</i><i aria-hidden="true">★</i></> : null}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <aside className="cobuild" data-tone="dark" aria-labelledby="cobuild-title">
        <div>
          <h3 id="cobuild-title">{coBuild.title}</h3>
          <p>{coBuild.lede}</p>
          <a className="btn" href={coBuild.url} target="_blank" rel="noopener noreferrer">去 {coBuild.owner} 的 {coBuild.name} ↗</a>
        </div>
        <div className="cobuild-side">
          <p className="merged"><span className="ticks" aria-hidden="true">{Array.from({ length: coBuild.merged }, (_, i) => <i key={i} />)}</span>{coBuild.merged} 个 PR 已合入</p>
          <ul>{coBuild.waves.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      </aside>
    </Section>
  );
}
