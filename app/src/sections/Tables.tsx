import { prints } from "../components/Prints";
import { quotes } from "../data/quotes";
import { tableGroups, tableWorks } from "../data/tables";
import { Lathe } from "../demos/Lathe";
import "../styles/tables.css";
import { Section } from "./Section";

const total = tableGroups.reduce((a, g) => a + g.n, 0);
/** 清台：94 条赛道按组摆开，下面挑十件，每件配一幅代码刻的小版画 */
export function Tables() {
  return (
    <Section id="tables" lede={`跨进 ${total} 条赛道，从工业设计一路打到量子算法。下面是最跨界的十件。`}>
      <div className="rack">
        {tableGroups.map((g) => (
          <figure key={g.label}><div className="balls" aria-hidden="true">{Array.from({ length: g.n }, (_, i) => <i key={i} />)}</div><figcaption><b>{g.n}</b>{g.label}</figcaption></figure>
        ))}
      </div>
      <blockquote className="tables-quote"><p>{quotes.pits.text}</p><cite>{quotes.pits.from}</cite></blockquote>
      <ul className="prints">
        {tableWorks.map((t) => (
          <li key={t.id} className={t.big ? "print big" : "print"}>
            <div className="print-art">{t.id === "qing" ? <Lathe /> : prints[t.id]()}</div>
            <h3>{t.name}</h3>
            <p className="print-line">{t.line}</p>
            <p className="print-event">{t.event}</p>
            <details><summary>看细节</summary><ul>{t.facts.map((x) => <li key={x}>{x}</li>)}{t.links?.map((l) => <li key={l.u}><a href={l.u} target="_blank" rel="noopener noreferrer">{l.t} ↗</a></li>)}</ul></details>
          </li>
        ))}
      </ul>
      <p className="prints-note">十幅小版画都是本站用代码刻的示意，不是作品实拍。《一叠青》那幅可以拖母线。</p>
    </Section>
  );
}
