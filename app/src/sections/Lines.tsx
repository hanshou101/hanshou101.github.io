import { lineFigures } from "../components/LineFigures";
import { plugins } from "../data/lineage";
import { lines } from "../data/lines";
import { quotes } from "../data/quotes";
import "../styles/lines.css";
import { Section } from "./Section";

/** 九条半公开主线：标题与一句话常显，细节点开；前两条放大 */
export function Lines() {
  return (
    <Section id="lines" lede="九条主线，都还没做完，所以只说做到哪了。名字能说的说名字，不能说的，一个字都不漏。">
      <ol className="lines">
        {lines.map((l) => (
          <li key={l.id} className={l.big ? "line big" : "line"} id={`line-${l.id}`}>
            <div className="line-text">
              <h3>{l.name}{l.lab && <span className="proto">原型</span>}</h3>
              <p className="one">{l.one}</p>
              {l.quote?.includes("cockpit") && <blockquote><p>{quotes.cockpit.text}</p></blockquote>}
              <details open={l.big}><summary>{l.big ? "怎么做的" : "看做到哪了"}</summary><div>{l.body.map((b) => <p key={b}>{b}</p>)}{l.id === "meta" && <><p>{plugins}</p><blockquote><p>{quotes.entropy.text}</p><cite>{quotes.entropy.from}</cite></blockquote></>}</div></details>
            </div>
            <div className="line-fig">{lineFigures[l.id]()}</div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
